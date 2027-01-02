# Deploying Thera

The stack runs on one VPS with Docker Compose: `web`, `api`, `migrate`, `db` (Postgres 18) and `backup`. The web sits behind alfred's Caddy, which terminates TLS for `buildwiththera.com` and reaches the web as `thera-web:3000` over alfred's `live` Docker network. Deploys are manual (no CI).

## Environment variables

They all live in one `.env` at the repo root (copy `.env.example`). Compose hands each service only the variables listed here for it.

| Variable                                                                        | Service(s)               | Notes                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POSTGRES_PASSWORD`                                                             | db, api, migrate, backup | Required, no default. Only applied when the database is first created.                                                                                                                                                                                                                                                                       |
| `POSTGRES_USER`                                                                 | db, api, migrate, backup | Default `postgres`. Same caveat as the password.                                                                                                                                                                                                                                                                                             |
| `POSTGRES_DB`                                                                   | db, api, migrate, backup | Default `thera`.                                                                                                                                                                                                                                                                                                                             |
| `DB_PORT`                                                                       | db                       | Host loopback port for local tools (`127.0.0.1:<port>`). Default `5432`.                                                                                                                                                                                                                                                                     |
| `DATABASE_POOL_MAX`                                                             | api                      | Default `10`.                                                                                                                                                                                                                                                                                                                                |
| `BETTER_AUTH_SECRET`                                                            | api                      | At least 32 characters (`openssl rand -base64 32`). The API refuses to start in production without it.                                                                                                                                                                                                                                       |
| `BETTER_AUTH_URL`                                                               | api                      | Public https origin of the web: `https://buildwiththera.com`.                                                                                                                                                                                                                                                                                |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`                                      | api                      | Google OAuth client.                                                                                                                                                                                                                                                                                                                         |
| `OWNER_EMAIL`                                                                   | api                      | The only Google account allowed to sign in.                                                                                                                                                                                                                                                                                                  |
| `SMTP_URL`, `EMAIL_FROM`                                                        | api                      | Client portal sign-in codes. `SMTP_URL` is `smtps://resend:<RESEND_API_KEY>@smtp.resend.com:465`; `EMAIL_FROM` must use a domain verified in Resend. The API refuses to start in production without them. Local only: `EMAIL_LOG_TO_CONSOLE=1` prints emails (codes included) to the API logs when `SMTP_URL` is unset; never in production. |
| `NEXT_PUBLIC_APP_URL`                                                           | web                      | Baked in at build time: rebuild after changing it.                                                                                                                                                                                                                                                                                           |
| `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | web                      | Build-time and runtime. Unset means telemetry/analytics stay off.                                                                                                                                                                                                                                                                            |
| `SENTRY_ORG`, `SENTRY_PROJECT`                                                  | web                      | Build time (source map upload).                                                                                                                                                                                                                                                                                                              |
| `SENTRY_AUTH_TOKEN`                                                             | web                      | Build-time secret, never in the image.                                                                                                                                                                                                                                                                                                       |
| `RESEND_API_KEY`, `CONTACT_EMAIL_TO`, `CONTACT_EMAIL_FROM`                      | web                      | Contact form. Without them the form shows an error.                                                                                                                                                                                                                                                                                          |
| `S3_BUCKET`                                                                     | backup, api              | Backup: empty disables backups (the container logs it and exits 0). API: required in production.                                                                                                                                                                                                                                             |
| `S3_REGION`                                                                     | backup, api              | Region of the bucket. Backup defaults to `us-east-1` if empty; the API requires it in production.                                                                                                                                                                                                                                            |
| `BACKUP_AWS_ACCESS_KEY_ID`, `BACKUP_AWS_SECRET_ACCESS_KEY`                      | backup                   | Backup IAM user keys (below). Passed to the container as `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`.                                                                                                                                                                                                                                      |
| `UPLOADS_AWS_ACCESS_KEY_ID`, `UPLOADS_AWS_SECRET_ACCESS_KEY`                    | api                      | Uploads IAM user keys (below). The API refuses to start in production without them.                                                                                                                                                                                                                                                          |
| `AWS_ENDPOINT_URL`                                                              | `pnpm dev:api` only      | Optional: an S3-compatible server (moto, MinIO) for local testing. Not passed to the container, and the API ignores it (with a warning) when `NODE_ENV=production`.                                                                                                                                                                          |
| `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`                                       | api                      | The GitHub App's id and PEM private key (`\n`-escaped on one line works). The API refuses to start in production without them. See "GitHub App" below.                                                                                                                                                                                       |
| `BACKUP_INTERVAL_SECONDS`                                                       | backup                   | Time between backups. Default `86400` (daily).                                                                                                                                                                                                                                                                                               |
| `LIVE_NETWORK`                                                                  | compose                  | Name of alfred's external network. Default `alfred-assistant_live`.                                                                                                                                                                                                                                                                          |

Set by Compose itself, not from `.env`: `DATABASE_URL` (api, migrate; built from `POSTGRES_*`) and `API_URL` (web; `http://thera-api:3001`). A host-style `DATABASE_URL` or `API_URL` in `.env` is for `pnpm dev:api` only and doesn't reach the containers.

## First-time VPS setup

1. Alfred must already be running (it owns the `live` network and Caddy).
2. Clone the repo, then `cp .env.example .env`.
3. Create the database volume once. It is external, so `docker compose down -v` can never delete the data:
   ```bash
   docker volume create thera_db-data
   ```
4. In `.env`, set a strong `POSTGRES_PASSWORD` (it can't be changed later by editing `.env`; it's stored in the volume) and `BETTER_AUTH_SECRET`.
5. Google OAuth: in Google Cloud, create an OAuth client (type Web) and add `https://buildwiththera.com/api/auth/callback/google` as an authorized redirect URI (`<BETTER_AUTH_URL>/api/auth/callback/google`). Put the client ID and secret in `.env`, plus `BETTER_AUTH_URL` and `OWNER_EMAIL`.
6. Client portal email: in Resend, verify the sending domain (the DNS records must be live, or Resend rejects the mail), create an API key, and set `SMTP_URL=smtps://resend:<API key>@smtp.resend.com:465` and `EMAIL_FROM` (an address on that domain) in `.env`. The API refuses to start in production without them. Clients sign in at `https://buildwiththera.com/c/<slug>` with a 6-digit code (valid 10 minutes, 3 attempts) sent only to emails the owner added under the client's Settings > Client access. To test locally without sending anything, leave `SMTP_URL` unset and set `EMAIL_LOG_TO_CONSOLE=1` for the API: it prints each email, code included, to its logs. Never set it in production (the API refuses to start with it). Without it and without `SMTP_URL`, emails are silently dropped.
7. S3:
   - Create a private bucket (block all public access) and note its name and region.
   - Turn **versioning on** (required): it keeps an overwritten or deleted dump recoverable. Keep SSE-S3 default encryption on (it is the default for new buckets).
   - Lifecycle rules (bucket > Management):
     - Prefix `backups/`: expire current versions after 30 days, and permanently delete noncurrent versions (for example 1 day after they become noncurrent).
     - Whole bucket: abort incomplete multipart uploads after 7 days.
   - Optional bucket policy denying plain HTTP:
     ```json
     {
       "Version": "2012-10-17",
       "Statement": [
         {
           "Effect": "Deny",
           "Principal": "*",
           "Action": "s3:*",
           "Resource": ["arn:aws:s3:::BUCKET", "arn:aws:s3:::BUCKET/*"],
           "Condition": { "Bool": { "aws:SecureTransport": "false" } }
         }
       ]
     }
     ```
   - Create **two IAM users**, each with an access key and only its own policy (replace `BUCKET`):
     - Backup user (`BACKUP_AWS_*`): can write dumps, but not read, list or delete them.
       ```json
       {
         "Version": "2012-10-17",
         "Statement": [
           {
             "Effect": "Allow",
             "Action": "s3:PutObject",
             "Resource": "arn:aws:s3:::BUCKET/backups/*"
           }
         ]
       }
       ```
     - Uploads user (`UPLOADS_AWS_*`), used by the API only: it stores the owner's uploads (`POST /upload`) and presigns 5-minute read links (`file.url`). It has no delete or list permission, so removing a client or page leaves its objects in S3; clean them from the console if needed.
       ```json
       {
         "Version": "2012-10-17",
         "Statement": [
           {
             "Effect": "Allow",
             "Action": ["s3:PutObject", "s3:GetObject"],
             "Resource": "arn:aws:s3:::BUCKET/uploads/*"
           }
         ]
       }
       ```
   - Put `S3_BUCKET`, `S3_REGION`, `BACKUP_AWS_ACCESS_KEY_ID`, `BACKUP_AWS_SECRET_ACCESS_KEY`, `UPLOADS_AWS_ACCESS_KEY_ID` and `UPLOADS_AWS_SECRET_ACCESS_KEY` in `.env`. Without the S3 and uploads variables the API won't start in production. Outside production (`pnpm dev:api`) they're optional: when any is unset, uploads are disabled and `POST /upload` and `file.url` answer `503` (`files.uploadsDisabled`).
8. Create the GitHub App (below) and put `GITHUB_APP_ID` and `GITHUB_APP_PRIVATE_KEY` in `.env`. Without them the API won't start in production.
9. Make sure alfred's Caddy sets `X-Forwarded-For` for the upstream (its `reverse_proxy` does by default). The web forwards the rightmost `X-Forwarded-For` entry to the API, which keys its rate limiting on it; without the header every client shares one bucket.
10. Deploy (below), then sign in at `https://buildwiththera.com/dashboard` with `OWNER_EMAIL`.

## GitHub App

The dashboard's GitHub page reads statistics (commits, pull requests, issues) through a GitHub App with read-only access. It needs no webhooks and never writes.

1. On GitHub, go to Settings > Developer settings > GitHub Apps > New GitHub App (use the organization's settings if the repositories belong to one).
2. Name it, set any Homepage URL (`https://buildwiththera.com`), and **untick Webhook > Active**.
3. Repository permissions, all **Read-only**: **Metadata**, **Contents**, **Pull requests**, **Issues**. Leave everything else at "No access".
4. "Where can this GitHub App be installed?": **Only on this account** is enough.
5. Create the App, then note its **App ID** (`GITHUB_APP_ID`) and, under "Private keys", **Generate a private key**: a `.pem` file downloads.
6. Install the App (the App's page > Install App) on every account or organization that owns a client's repository, on all repositories or only the ones you'll link.
7. Put the values in `.env`: `GITHUB_APP_ID=123456` and `GITHUB_APP_PRIVATE_KEY` on one line with `\n` for the line breaks (`awk 'NF {printf "%s\\n", $0}' key.pem` prints it). The API turns each `\n` back into a line break. Redeploy.
8. Open a client's GitHub page, **Link repository** and pick a repo. Statistics are read live and cached in memory for an hour per repository; GitHub computes a repo's commit history on the first request, so a new repo can show "computing" for a minute.

Keep the private key out of the repository and logs. To revoke access, delete the key on the App's page or uninstall the App; linked repos then show an error until it is reinstalled or unlinked.

## Deploy

On the VPS, from the repo root, after adding any new variables to `.env`:

```bash
deploy/deploy.sh --check   # optional: only checks .env and the host
deploy/deploy.sh
```

The script:

1. Checks the host (docker, the `thera_db-data` volume, alfred's network) and `.env` (every variable the API needs in production, a 32+ character `BETTER_AUTH_SECRET`, an https `BETTER_AUTH_URL`). It stops before touching anything if one is missing.
2. Fast-forwards `main` (it refuses if the tree has local changes).
3. Builds the images while the current version keeps serving, then starts the new one.
4. Waits for `migrate` to succeed and `api` to be healthy, printing the logs if either fails.
5. Smoke-tests the public origin through Caddy: `/api/health` (200), the two OAuth discovery documents (200), and `POST /api/mcp` without a token (401).

On failure it prints the rollback command (`git checkout <previous> && docker compose up -d --build`). Migrations aren't rolled back, so check them before going back past one. By hand, the deploy is still `git pull && docker compose up -d --build`.

Order is `db` → `migrate` → `api` (healthy) → `web`; `backup` starts after `db` and runs one backup immediately, then every `BACKUP_INTERVAL_SECONDS`. To deploy only part of the stack, name the services, e.g. `docker compose up -d --build web`.

Check the backup:

```bash
docker compose logs backup        # "backup: done (s3://...)" or "backup: FAILED ..."
```

A failed backup is logged with `FAILED` and retried next interval; the container keeps running. Look at the logs after the first deploy and now and then after that.

## Restore

Dumps are plain SQL, gzipped: `s3://<bucket>/backups/thera-<UTC timestamp>.sql.gz`. The backup IAM user can't read them (by design), so download with your own AWS credentials, from the console or your machine. A dump holds all client data: keep it in a private directory and delete every copy when done.

On the VPS, from the repo root (set `F` to the dump name):

```bash
F=thera-20260101T030000Z.sql.gz
umask 077 && D="$(mktemp -d)"                    # private temp dir; the dump is readable by you only

# 1. Get the dump. On your machine: aws s3 cp s3://BUCKET/backups/$F . then scp it to "$D" on the VPS.
aws s3 cp "s3://BUCKET/backups/$F" "$D/"         # or this, if the VPS has your own AWS credentials
gunzip -t "$D/$F"                                # BEFORE touching the live database: a corrupt dump stops here

# 2. Safety copy of the live database, and quiet the stack.
docker compose stop backup web api              # nothing writes (or backs up) during the restore
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "$D/pre-restore.sql.gz"
gunzip -t "$D/pre-restore.sql.gz"

# 3. Replace the database. The dump has no CREATE DATABASE, so restore into an empty one.
docker compose exec -T db sh -c 'dropdb --force -U "$POSTGRES_USER" "$POSTGRES_DB" && createdb -U "$POSTGRES_USER" "$POSTGRES_DB"'
gunzip -c "$D/$F" \
  | docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -q'

# 4. Start again (migrate sees the restored migration history and applies only what's newer).
docker compose up -d

# 5. Delete the local copies once the app is verified. Keep pre-restore.sql.gz until then.
rm -rf "$D"
```

Also delete the copy on your laptop. If the restore fails, `pre-restore.sql.gz` restores the previous state the same way (step 3 with that file). Uploaded files are not in the dump: they live in S3 under `uploads/` (the dump keeps their rows, so links keep working after a restore).

## One-time restore test

Do this once after the first real backup exists, and again if the stack changes. It uses a scratch database, so the live one is untouched (nothing needs to stop, and no safety dump is needed).

- [ ] `docker compose logs backup` shows `backup: done`, and the object is in `s3://BUCKET/backups/` (check with your own credentials).
- [ ] `umask 077 && D="$(mktemp -d)"`, download the dump into `"$D"` and run `gunzip -t` on it.
- [ ] `docker compose exec db createdb -U postgres thera_restore_test` (use your `POSTGRES_USER`).
- [ ] Restore into it: `gunzip -c "$D/<dump>" | docker compose exec -T db psql -U postgres -d thera_restore_test -v ON_ERROR_STOP=1 -q`. It finishes with no errors.
- [ ] Compare against the live database: the same tables (`\dt`) and the same row counts (e.g. `select count(*) from client;` in both).
- [ ] `docker compose exec db dropdb --force -U postgres thera_restore_test`.
- [ ] Delete the local dump copies: `rm -rf "$D"` on the VPS, and the downloaded file on your laptop.
- [ ] Confirm the bucket has versioning on and the lifecycle rules above (console > Management).

## Hardening (optional)

Left out on purpose; add them if the threat model grows.

- A read-only Postgres role for the backup (`pg_read_all_data`), instead of the superuser credentials it uses now.
- Pin images by digest (`postgres:18`, `postgres:18-alpine`, and the base images in the Dockerfiles) so a registry change can't alter what runs.
