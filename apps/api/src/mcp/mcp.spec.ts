import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/server";
import { SERVICES } from "@thera/contracts/services";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../db/client.ts";
import { lead } from "../db/schemas/lead.ts";
import { createTestDatabase } from "../db/test-database.ts";
import { createMcpServer } from "./mcp.ts";

let db: Database;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());
beforeEach(async () => {
  await db.delete(lead);
});

type ToolResult = {
  isError?: boolean;
  content: { type: string; text: string }[];
  structuredContent?: Record<string, unknown>;
};

let nextId = 0;

/** One stateless request, the way the HTTP route serves it: a fresh server and transport per call. */
async function rpc<Result>(method: string, params: object = {}) {
  const server = createMcpServer(db);
  const transport = new WebStandardStreamableHTTPServerTransport({
    enableJsonResponse: true,
  });
  await server.connect(transport);

  const response = await transport.handleRequest(
    new Request("http://localhost/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: ++nextId, method, params }),
    }),
  );
  const body = (await response.json()) as {
    result?: Result;
    error?: { message: string };
  };
  await server.close();
  return body;
}

async function callTool(name: string, args: object = {}) {
  const { result } = await rpc<ToolResult>("tools/call", {
    name,
    arguments: args,
  });
  if (!result) throw new Error("No result");
  return result;
}

const source = { label: "IG", url: "https://instagram.com/acme" };

describe("MCP server", () => {
  it("initializes", async () => {
    const { result } = await rpc<{ serverInfo: { name: string } }>(
      "initialize",
      {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "spec", version: "1" },
      },
    );

    expect(result?.serverInfo.name).toBe("thera-leads");
  });

  it("lists the three tools with input JSON Schemas a client can read", async () => {
    const { result } = await rpc<{
      tools: {
        name: string;
        description: string;
        inputSchema: {
          type: string;
          required?: string[];
          properties?: Record<string, { type?: string; enum?: string[] }>;
        };
      }[];
    }>("tools/list");

    const tools = result?.tools ?? [];
    expect(tools.map(({ name }) => name).sort()).toEqual([
      "list_leads",
      "list_services",
      "upsert_lead",
    ]);
    const upsert = tools.find(({ name }) => name === "upsert_lead");
    expect(upsert?.description).toContain("list_leads");
    expect(upsert?.inputSchema.type).toBe("object");
    expect(upsert?.inputSchema.required).toEqual(
      expect.arrayContaining(["instagramHandle", "name"]),
    );
    expect(upsert?.inputSchema.properties?.instagramHandle?.type).toBe(
      "string",
    );
  });

  it("upsert_lead creates a lead, then refreshes it and merges sources", async () => {
    const created = await callTool("upsert_lead", {
      instagramHandle: "@Acme.Shop",
      name: "Acme",
      sells: "Shoes",
      sources: [source],
    });
    expect(created.isError).toBeFalsy();
    expect(created.structuredContent).toMatchObject({
      instagramHandle: "acme.shop",
      status: "new",
      created: true,
    });
    expect(JSON.parse(created.content[0].text)).toEqual(
      created.structuredContent,
    );

    const refreshed = await callTool("upsert_lead", {
      instagramHandle: "acme.shop",
      name: "Acme",
      sells: "Boots",
      sources: [source, { label: "Web", url: "https://acme.test" }],
    });
    expect(refreshed.structuredContent).toMatchObject({ created: false });

    const rows = await db.select().from(lead);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ sells: "Boots" });
    expect(rows[0].sources.map(({ url }) => url)).toEqual([
      source.url,
      "https://acme.test",
    ]);
  });

  it("upsert_lead answers validation failures as tool errors with the contract keys", async () => {
    const badHandle = await callTool("upsert_lead", {
      instagramHandle: "not a handle",
      name: "Acme",
    });
    expect(badHandle.isError).toBe(true);
    expect(badHandle.content[0].text).toContain("leads.handleInvalid");

    const badUrl = await callTool("upsert_lead", {
      instagramHandle: "acme",
      name: "Acme",
      sources: [{ label: "XSS", url: "javascript:alert(1)" }],
    });
    expect(badUrl.isError).toBe(true);
    expect(badUrl.content[0].text).toContain("leads.sourcesInvalid");
    expect(await db.select().from(lead)).toHaveLength(0);
  });

  it("upsert_lead leaves a deleted lead alone and flags it", async () => {
    const { structuredContent } = await callTool("upsert_lead", {
      instagramHandle: "gone",
      name: "Gone",
      sells: "Shoes",
    });
    await db
      .update(lead)
      .set({ deletedAt: new Date() })
      .where(eq(lead.id, structuredContent?.id as string));

    const again = await callTool("upsert_lead", {
      instagramHandle: "gone",
      name: "Gone",
      sells: "Boots",
    });

    expect(again.structuredContent).toMatchObject({
      created: false,
      deleted: true,
    });
    expect((await db.select().from(lead))[0].sells).toBe("Shoes");
  });

  it("list_leads returns the handle and status of the leads that aren't deleted", async () => {
    await callTool("upsert_lead", { instagramHandle: "one", name: "One" });
    await callTool("upsert_lead", { instagramHandle: "two", name: "Two" });
    await db
      .update(lead)
      .set({ deletedAt: new Date() })
      .where(eq(lead.instagramHandle, "two"));

    const { structuredContent } = await callTool("list_leads");

    expect(structuredContent).toEqual({
      leads: [{ instagramHandle: "one", status: "new" }],
    });
  });

  it("list_services returns the services catalog", async () => {
    const { structuredContent, content } = await callTool("list_services");

    expect(structuredContent).toEqual({ services: SERVICES });
    expect(JSON.parse(content[0].text)).toEqual({ services: SERVICES });
  });
});
