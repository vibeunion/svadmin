import { describe, expect, test } from 'bun:test';
import { createMCPServer, MCP_APP_CSP, MCP_APP_MIME_TYPE } from './index';

const mockRows = [
  {
    id: '101',
    title: 'Quarterly Settlement </script><img src=x onerror=alert(1)>',
    status: 'approved',
    apiSecret: 'sk-live-do-not-leak',
    passwordHash: 'argon2id$secret',
  },
  {
    id: '102',
    title: 'Pending Reconciliation',
    status: 'pending',
    apiSecret: 'sk-live-second',
    passwordHash: 'argon2id$secret2',
  },
];

const mockProvider = {
  getApiUrl: () => 'http://localhost:3000/api',
  getList: async () => ({ data: mockRows, total: mockRows.length }),
  getOne: async ({ id }: { id: string | number }) => {
    const hit = mockRows.find((r) => r.id === String(id));
    if (!hit) throw new Error('Not found');
    return { data: hit };
  },
  create: async ({ variables }: { variables: unknown }) => ({ data: { id: '103', ...(variables as object) } }),
  update: async ({ id, variables }: { id: string | number; variables: unknown }) => ({ data: { id, ...(variables as object) } }),
  deleteOne: async ({ id }: { id: string | number }) => ({ data: { id } }),
};

describe('SEP-1865 MCP-Apps (ui://) sandbox views in @svadmin/mcp', () => {
  const server = createMCPServer({
    dataProvider: mockProvider as Parameters<typeof createMCPServer>[0]['dataProvider'],
    resources: ['settlements'],
    resourceDefinitions: [
      {
        name: 'settlements',
        label: 'Settlements',
        fields: [
          { key: 'id', label: 'ID', type: 'text' },
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'status', label: 'Status', type: 'select' },
          { key: 'passwordHash', label: 'Password', type: 'password' },
        ],
      },
    ],
    mcpApps: { enabled: true, exposeRenderTool: true, brandTitle: 'SVAdmin Enterprise' },
  });

  test('advertises mcp-apps capability, lists ui:// resources & templates, and exposes opt-in svadmin_renderView', async () => {
    const initRes = await server.handleRequest({ jsonrpc: '2.0', id: 1, method: 'initialize' });
    const capabilities = (initRes.result as { capabilities: Record<string, unknown> }).capabilities;
    expect(capabilities['resources']).toEqual({ listChanged: false });
    expect(capabilities['experimental']).toEqual({ 'mcp-apps': { version: '2026-01', scheme: 'ui' } });

    expect(server.getTools().some((t) => t.name === 'svadmin_renderView')).toBe(true);

    const listRes = await server.handleRequest({ jsonrpc: '2.0', id: 2, method: 'resources/list' });
    const resources = (listRes.result as { resources: Array<{ uri: string; mimeType: string }> }).resources;
    expect(resources.map((r) => r.uri)).toEqual([
      'ui://svadmin/diagnostics',
      'ui://svadmin/resources/settlements/list',
    ]);
    expect(resources[0]?.mimeType).toBe(MCP_APP_MIME_TYPE);

    const tplRes = await server.handleRequest({ jsonrpc: '2.0', id: 3, method: 'resources/templates/list' });
    const templates = (tplRes.result as { resourceTemplates: Array<{ uriTemplate: string }> }).resourceTemplates;
    expect(templates.map((t) => t.uriTemplate)).toContain('ui://svadmin/resources/{resource}/audit');
  });

  test('links tools/call result via _meta.ui.resourceUri and serves CSP-hardened, XSS-safe, redacted modern HTML', async () => {
    const callRes = await server.handleRequest({
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'svadmin_getList', arguments: { resource: 'settlements', page: 1, pageSize: 10 } },
    });
    expect(callRes.error).toBeUndefined();

    const callResult = callRes.result as {
      content: Array<{ type: string; text: string }>;
      _meta?: { ui?: { resourceUri: string } };
    };
    const snapshotUri = callResult._meta?.ui?.resourceUri;
    expect(snapshotUri).toMatch(/^ui:\/\/svadmin\/snapshots\/settlements-list-\d+$/);

    const readRes = await server.handleRequest({
      jsonrpc: '2.0',
      id: 5,
      method: 'resources/read',
      params: { uri: snapshotUri },
    });
    expect(readRes.error).toBeUndefined();
    const contents = (readRes.result as { contents: Array<{ uri: string; mimeType: string; text: string }> }).contents;
    const firstContent = contents[0];
    if (!firstContent) throw new Error('Expected resource content');
    const html = firstContent.text;

    expect(firstContent.mimeType).toBe(MCP_APP_MIME_TYPE);
    expect(html).toContain(MCP_APP_CSP);
    expect(html).toContain('--sv-canvas: #F7F8FA;');
    expect(html).toContain('SVAdmin Enterprise · Settlements');

    expect(html).not.toContain('argon2id$secret');
    expect(html).not.toContain('sk-live-do-not-leak');
    expect(html).toContain('[REDACTED]');
    expect(html).not.toContain('</script><img');
    expect(html).toContain('\\u003c/script\\u003e\\u003cimg');
  });

  test('supports direct audit-timeline view and blocks unauthorized resource URIs', async () => {
    const viewCall = await server.handleRequest({
      jsonrpc: '2.0',
      id: 6,
      method: 'tools/call',
      params: {
        name: 'svadmin_renderView',
        arguments: { view: 'audit-timeline', resource: 'settlements', title: 'Settlement Audit Trail' },
      },
    });
    const uri = (viewCall.result as { _meta: { ui: { resourceUri: string } } })._meta.ui.resourceUri;
    const timelineDoc = await server.handleRequest({
      jsonrpc: '2.0',
      id: 7,
      method: 'resources/read',
      params: { uri },
    });
    const firstTimeline = (timelineDoc.result as { contents: Array<{ text: string }> }).contents[0];
    if (!firstTimeline) throw new Error('Expected timeline HTML');
    const html = firstTimeline.text;
    expect(html).toContain('data-svadmin-mcp-view="audit-timeline"');
    expect(html).toContain('Settlement Audit Trail');

    const denied = await server.handleRequest({
      jsonrpc: '2.0',
      id: 8,
      method: 'resources/read',
      params: { uri: 'ui://svadmin/resources/payroll/list' },
    });
    expect(denied.error).toBeDefined();
    expect(denied.error?.message).toContain('Unauthorized resource access');
  });
});
