# Subtask 10 — Add daily database backups to S3 and the deploy docs

Phase 1+ · SDD: [Architecture](../SDD.md#architecture)

#### Context

Client data needs off-VPS backups before it goes in, and the new deploy needs documenting.

#### What to implement

- `backup` container in Compose (`postgres:18` + `aws-cli`, cron or sleep loop): daily `pg_dump | gzip` → `s3://$S3_BUCKET/backups/thera-<date>.sql.gz`.
- README note on the S3 lifecycle rule (expire after 30 days).
- `docs/DEPLOY.md`: all env vars, deploy steps, restore procedure, one-time restore test.

#### Where

`docker-compose.yml`, `deploy/backup.sh`, `docs/DEPLOY.md`, `.env.example`, `README.md`.

#### Acceptance criteria

- [ ] A manual run puts a gzipped dump in S3.
- [ ] Restoring it into an empty database recreates every table and row.
- [ ] `.env.example` lists every new variable, with no secrets.

#### Out of scope

CI-driven deploys.

#### Depends on

Subtask 2 — Scaffold `apps/api`, `packages/contracts`, Postgres and the web proxies

#### Technical notes

`set -euo pipefail`; a failed upload must exit non-zero. IAM user scoped to `PutObject` on `backups/*`.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
