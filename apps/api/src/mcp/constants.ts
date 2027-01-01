export const MCP_SERVER_INFO = {
  name: "thera-leads",
  version: "1.0.0",
} as const;

export const MCP_TOOLS = {
  upsertLead: "upsert_lead",
  listLeads: "list_leads",
  listServices: "list_services",
} as const;

export const MCP_TOOL_DESCRIPTIONS = {
  upsertLead:
    "Creates a researched Instagram business as a lead, or refreshes the research of the lead with the same handle. " +
    "Call list_leads first and skip the handles it already returns. " +
    "Fields you omit keep their value and null clears them; sources are merged by url. " +
    "Write howWeHelp based on the services from list_services. " +
    "Status and notes are never written here. If the result has deleted: true, the owner removed that lead: leave it alone.",
  listLeads:
    "Lists the Instagram handle and status of every lead. Call it before researching, and skip the handles it returns.",
  listServices:
    "Lists the services the studio offers. Base each lead's howWeHelp on these.",
} as const;

// The JSON-RPC code Better Auth's own 401 uses; the 403 bodies match it.
export const MCP_ERROR_CODE = -32000;
export const MCP_FORBIDDEN_MESSAGE = "Forbidden";
