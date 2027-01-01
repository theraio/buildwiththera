import { requireMcpAuth } from "@better-auth/mcp";
import {
  McpServer,
  WebStandardStreamableHTTPServerTransport,
} from "@modelcontextprotocol/server";
import { upsertLeadInputSchema } from "@thera/contracts/leads";
import { SERVICES } from "@thera/contracts/services";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { isOwnerEmail } from "../auth/utils/owner.ts";
import type { Auth } from "../auth/types.ts";
import type { Database } from "../db/client.ts";
import { user } from "../db/schemas/auth.ts";
import { getLeadHandles, upsertLead } from "../leads/utils.ts";
import {
  MCP_ERROR_CODE,
  MCP_FORBIDDEN_MESSAGE,
  MCP_SERVER_INFO,
  MCP_TOOL_DESCRIPTIONS,
  MCP_TOOLS,
} from "./constants.ts";

/** A tool result as JSON text for the model plus the same data as `structuredContent`. */
function result<Data extends Record<string, unknown>>(data: Data) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data) }],
    structuredContent: data,
  };
}

/**
 * Builds a stateless MCP server with the lead tools; create one per request.
 * Authentication is the caller's job: every tool writes or reads owner data.
 *
 * @param db - The database the tools read and write.
 */
export function createMcpServer(db: Database): McpServer {
  const server = new McpServer(MCP_SERVER_INFO);

  server.registerTool(
    MCP_TOOLS.upsertLead,
    {
      description: MCP_TOOL_DESCRIPTIONS.upsertLead,
      inputSchema: upsertLeadInputSchema,
    },
    async (input) => result(await upsertLead(db, input)),
  );

  server.registerTool(
    MCP_TOOLS.listLeads,
    { description: MCP_TOOL_DESCRIPTIONS.listLeads },
    async () => result({ leads: await getLeadHandles(db) }),
  );

  server.registerTool(
    MCP_TOOLS.listServices,
    { description: MCP_TOOL_DESCRIPTIONS.listServices },
    () => result({ services: SERVICES }),
  );

  return server;
}

/** A JSON-RPC error body, the shape `requireMcpAuth` answers its 401 with. */
function rpcError(message: string, status: number) {
  return Response.json(
    { jsonrpc: "2.0", error: { code: MCP_ERROR_CODE, message }, id: null },
    { status },
  );
}

/**
 * Builds the `POST /mcp` handler. `requireMcpAuth` verifies the bearer token (signature, expiry,
 * issuer, audience = `resource`, `azp`), and a 401 carries the `WWW-Authenticate`
 * `resource_metadata` pointer. A valid signature isn't enough: the signing keys are shared by
 * every OAuth client and resource, so the token's `sub` must also be the owner's user (403 for
 * anyone else, and for a token with no user, like a client-credentials one).
 *
 * @param db - The database the tools use, and where the token's user is read.
 * @param auth - The Better Auth instance that issued the tokens.
 * @param ownerEmail - `OWNER_EMAIL`, lowercased, or `null` (then nobody is the owner).
 * @param resource - The URL the tokens are bound to (`getMcpResource`).
 * @param allowedOrigins - Origins a browser may call from; a request without `Origin` always passes.
 * @returns A handler for a Fetch `Request`.
 */
export function createMcpHandler(
  db: Database,
  auth: Auth,
  ownerEmail: string | null,
  resource: string,
  allowedOrigins: readonly string[],
): (request: Request) => Promise<Response> {
  return requireMcpAuth(
    auth,
    async (request, claims) => {
      // DNS-rebinding guard from the MCP spec: only when the header is there, since server-side
      // clients (claude.ai) don't send one.
      const origin = request.headers.get("origin");
      if (origin !== null && !allowedOrigins.includes(origin)) {
        return rpcError(MCP_FORBIDDEN_MESSAGE, 403);
      }

      const userId = z.uuid().safeParse(claims.sub);
      const [owner] = userId.success
        ? await db
            .select({ email: user.email })
            .from(user)
            .where(eq(user.id, userId.data))
        : [];
      if (!owner || !isOwnerEmail(owner.email, ownerEmail)) {
        return rpcError(MCP_FORBIDDEN_MESSAGE, 403);
      }

      const server = createMcpServer(db);
      // Stateless: a fresh server and transport per request, answered as plain JSON.
      const transport = new WebStandardStreamableHTTPServerTransport({
        enableJsonResponse: true,
      });
      await server.connect(transport);
      try {
        return await transport.handleRequest(request);
      } finally {
        await server.close();
      }
    },
    { resource },
  );
}
