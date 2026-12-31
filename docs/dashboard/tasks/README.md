# Thera Dashboard v1 — subtasks

Ordered by dependency. One ticket per phase recommended. Design: [`../SDD.md`](../SDD.md).

| #   | Phase | Subtask                                                                     | Depends on |
| --- | ----- | --------------------------------------------------------------------------- | ---------- |
| 1   | 0     | [Split the repo into a pnpm monorepo](./01-monorepo-split.md)               | —          |
| 2   | 1     | [Scaffold API, contracts, Postgres, web proxies](./02-api-scaffold.md)      | 1          |
| 3   | 1     | [Owner Google auth + protect /dashboard](./03-owner-auth.md)                | 2          |
| 10  | 1     | [Daily DB backups to S3 + deploy docs](./10-backups-deploy-docs.md)         | 2          |
| 4   | 2     | [Client/page schemas, routers, template seeding](./04-clients-pages-api.md) | 3          |
| 5   | 2     | [Dashboard shell, client list, sidebar](./05-dashboard-shell.md)            | 4          |
| 6   | 2     | [BlockNote editor, autosave, S3 uploads](./06-editor-uploads.md)            | 5          |
| 7   | 3     | [Kanban + My tasks](./07-kanban.md)                                         | 4          |
| 8   | 4     | [Client access OTP + read-only portal](./08-client-access-portal.md)        | 6          |
| 9   | 5     | [GitHub App linking + stats](./09-github-stats.md)                          | 5          |
