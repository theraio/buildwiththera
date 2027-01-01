import { McpServer } from "@modelcontextprotocol/server";
import { upsertLeadInputSchema } from "@thera/contracts/leads";
import { SERVICES } from "@thera/contracts/services";
import type { Database } from "../db/client.ts";
import { getLeadHandles, upsertLead } from "../leads/utils.ts";
import {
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
