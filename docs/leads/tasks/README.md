# Leads — subtasks

15 stacked PRs, each based on the previous branch. Design: [`../SDD.md`](../SDD.md).

| #   | Subtask                                                                             | Branch                              | PR  |
| --- | ----------------------------------------------------------------------------------- | ----------------------------------- | --- |
| 1   | [Add the leads contracts and reserve the leads slug](./01-contracts.md)             | `feat/leads-01-contracts`           | #26 |
| 2   | [Create the lead table and the upsert logic](./02-lead-table.md)                    | `feat/leads-02-lead-table`          | #27 |
| 3   | [Expose lead list, get and update over tRPC](./03-lead-router.md)                   | `feat/leads-03-lead-router`         | #28 |
| 4   | [Convert a lead into a client workspace in one transaction](./04-convert-api.md)    | `feat/leads-04-convert-api`         | #29 |
| 5   | [Add a Textarea to the design system](./05-ui-textarea.md)                          | `feat/leads-05-ui-textarea`         | #30 |
| 6   | [Add the leads list page and its nav entry](./06-leads-list.md)                     | `feat/leads-06-leads-list`          | #31 |
| 7   | [Filter leads by status and sort them by income](./07-list-filter-sort.md)          | `feat/leads-07-list-filter-sort`    | #32 |
| 8   | [Add the read-only lead detail page](./08-lead-detail.md)                           | `feat/leads-08-lead-detail`         | #33 |
| 9   | [Edit a lead's status and notes](./09-status-notes.md)                              | `feat/leads-09-status-notes`        | #34 |
| 10  | [Add the create/open client workspace action](./10-convert-action.md)               | `feat/leads-10-convert-action`      | #35 |
| 11  | [Move the offered services into contracts](./11-services-catalog.md)                | `feat/leads-11-services-catalog`    | #36 |
| 12  | [Build the MCP server and its three tools](./12-mcp-tools.md)                       | `feat/leads-12-mcp-tools`           | #37 |
| 13  | [Turn Better Auth into the MCP OAuth authorization server](./13-oauth-server.md)    | `feat/leads-13-oauth-server`        | #38 |
| 14  | [Resume OAuth sign-in and add the owner consent page](./14-oauth-login-consent.md)  | `feat/leads-14-oauth-login-consent` | #39 |
| 15  | [Serve the MCP endpoint behind OAuth, through the web origin](./15-mcp-endpoint.md) | `feat/leads-15-mcp-endpoint`        | #40 |
