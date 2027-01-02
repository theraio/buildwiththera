#!/usr/bin/env bash
# Deploys the latest main to this VPS (see docs/DEPLOY.md).
#
#   deploy/deploy.sh          check .env and the host, pull, build, start, then smoke-test
#   deploy/deploy.sh --check  only the checks: nothing is pulled, built or restarted
#
# The running stack is left untouched until the new images have built.
set -euo pipefail

cd "$(dirname "$0")/.."

ENV_FILE=.env
BRANCH=main
WAIT_SECONDS=180

log() { printf '\n==> %s\n' "$*"; }
fail() { printf '\nERROR: %s\n' "$*" >&2; exit 1; }

# A key's value from .env, without surrounding quotes. Read as text, never sourced: values such as
# the GitHub PEM aren't valid shell.
env_value() {
  local line
  line=$(grep -E "^[[:space:]]*$1=" "$ENV_FILE" | tail -n 1 || true)
  line=${line#*=}
  line=${line%$'\r'}
  line=${line#\"}; line=${line%\"}
  line=${line#\'}; line=${line%\'}
  printf '%s' "$line"
}

preflight() {
  log "Checking the host"
  command -v docker >/dev/null || fail "docker is not installed"
  docker compose version >/dev/null 2>&1 || fail "docker compose is not available"
  command -v curl >/dev/null || fail "curl is not installed"
  [[ -f $ENV_FILE ]] || fail "$ENV_FILE is missing: cp .env.example .env and fill it in"
  docker volume inspect thera_db-data >/dev/null 2>&1 \
    || fail "volume thera_db-data is missing: docker volume create thera_db-data"
  local network
  network=$(env_value LIVE_NETWORK)
  network=${network:-alfred-assistant_live}
  docker network inspect "$network" >/dev/null 2>&1 \
    || fail "network $network is missing: is alfred running?"

  log "Checking $ENV_FILE"
  # Everything the API refuses to start without in production (docs/DEPLOY.md).
  local required=(
    POSTGRES_PASSWORD BETTER_AUTH_SECRET BETTER_AUTH_URL GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET
    OWNER_EMAIL SMTP_URL EMAIL_FROM S3_BUCKET S3_REGION UPLOADS_AWS_ACCESS_KEY_ID
    UPLOADS_AWS_SECRET_ACCESS_KEY GITHUB_APP_ID GITHUB_APP_PRIVATE_KEY
  )
  local missing=() key
  for key in "${required[@]}"; do
    [[ -n $(env_value "$key") ]] || missing+=("$key")
  done
  ((${#missing[@]} == 0)) || fail "set these in $ENV_FILE: ${missing[*]}"

  local secret url
  secret=$(env_value BETTER_AUTH_SECRET)
  ((${#secret} >= 32)) || fail "BETTER_AUTH_SECRET needs at least 32 characters (openssl rand -base64 32)"
  url=$(env_value BETTER_AUTH_URL)
  [[ $url == https://* ]] || fail "BETTER_AUTH_URL must be the public https origin, got: $url"
  [[ -z $(env_value EMAIL_LOG_TO_CONSOLE) ]] || fail "EMAIL_LOG_TO_CONSOLE must be empty in production"
  [[ -n $(env_value BACKUP_AWS_ACCESS_KEY_ID) ]] || echo "warning: BACKUP_AWS_* unset, so database backups are off"

  docker compose config --quiet || fail "docker compose config is invalid"
  echo "ok"
}

pull() {
  log "Pulling $BRANCH"
  [[ -z $(git status --porcelain --untracked-files=no) ]] \
    || fail "the working tree has local changes; commit or stash them first"
  [[ $(git branch --show-current) == "$BRANCH" ]] || fail "not on $BRANCH"
  PREVIOUS=$(git rev-parse --short HEAD)
  git pull --ff-only origin "$BRANCH"
  CURRENT=$(git rev-parse --short HEAD)
  echo "$PREVIOUS -> $CURRENT"
}

# The container id of a service, including exited ones.
container() { docker compose ps -a -q "$1"; }

wait_for_stack() {
  log "Waiting for migrate, api and web"
  local deadline=$((SECONDS + WAIT_SECONDS)) state health code
  while ((SECONDS < deadline)); do
    state=$(docker inspect -f '{{.State.Status}}' "$(container migrate)" 2>/dev/null || true)
    if [[ $state == exited ]]; then
      code=$(docker inspect -f '{{.State.ExitCode}}' "$(container migrate)")
      ((code == 0)) || { docker compose logs --tail 50 migrate; fail "migrations failed"; }
    fi
    health=$(docker inspect -f '{{.State.Health.Status}}' "$(container api)" 2>/dev/null || true)
    [[ $health == unhealthy ]] && { docker compose logs --tail 50 api; fail "api is unhealthy"; }
    state=$(docker inspect -f '{{.State.Status}}' "$(container web)" 2>/dev/null || true)
    if [[ $health == healthy && $state == running ]]; then
      echo "ok"
      return
    fi
    sleep 3
  done
  docker compose ps -a
  docker compose logs --tail 50 migrate api web
  fail "the stack wasn't up after ${WAIT_SECONDS}s"
}

# status of a request to the public origin, i.e. through alfred's Caddy.
status() { curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$@"; }

smoke_test() {
  local origin
  origin=$(env_value BETTER_AUTH_URL)
  origin=${origin%/}
  log "Smoke-testing $origin"
  local checks=(
    "200 GET $origin/api/health"
    "200 GET $origin/.well-known/oauth-protected-resource/api/mcp"
    "200 GET $origin/.well-known/oauth-authorization-server/api/auth"
    "401 POST $origin/api/mcp"
  )
  local check expected method url got failed=0
  for check in "${checks[@]}"; do
    read -r expected method url <<<"$check"
    # Caddy may need a moment to see the new web container.
    for _ in 1 2 3 4 5; do
      got=$(status -X "$method" -H 'content-type: application/json' "$url" || true)
      [[ $got == "$expected" ]] && break
      sleep 3
    done
    if [[ $got == "$expected" ]]; then
      echo "ok    $method $url ($got)"
    else
      echo "FAIL  $method $url (expected $expected, got $got)"
      failed=1
    fi
  done
  ((failed == 0)) || fail "smoke test failed; to roll back: git checkout $PREVIOUS && docker compose up -d --build"
}

main() {
  preflight
  [[ ${1:-} == --check ]] && { log "Checks passed; nothing deployed"; return; }

  pull
  log "Building images (the running stack keeps serving)"
  docker compose build
  log "Starting the new version"
  docker compose up -d --remove-orphans
  wait_for_stack
  smoke_test
  docker image prune -f >/dev/null
  docker compose ps
  log "Deployed $CURRENT (was $PREVIOUS)"
  echo "Backups: docker compose logs backup"
}

main "$@"
