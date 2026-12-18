import { describe, expect, test } from 'bun:test';
import { createMCPServer, deriveMCPToolAnnotations, projectMCPToolSchema, scanAgentReadiness } from './index';

describe('@svadmin/mcp WebMCP annotation alignment and agent readiness governance', () => {
  test('projects WebMCP-compatible tool safety annotations', () => {
    const projectedRead = projectMCPToolSchema({
      name: 'svadmin_getList',
      description: 'List records',
      readOnly: true,
      destructive: false,
      inputSchema: { type: 'object', properties: {} },
    });
    expect(projectedRead.annotations).toEqual({
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      requiresConfirmation: false,
    });

    expect(deriveMCPToolAnnotations({ readOnly: false, destructive: true })).toEqual({
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      requiresConfirmation: true,
    });
  });

  test('detects non-semantic clickable div/span controls when checkAgentSemantics is enabled', async () => {
    const badView = {
      path: 'src/features/orders/Toolbar.svelte',
      content: '<div onclick={submitOrder}>Submit</div>',
    };
    const goodView = {
      path: 'src/features/orders/Toolbar.svelte',
      content: '<button type="button" onclick={submitOrder}>Submit</button>',
    };

    const reportBad = scanAgentReadiness([badView]);
    expect(reportBad.passed).toBe(false);
    expect(reportBad.rulesChecked).toContain('agent-control-semantics');
    expect(reportBad.violations[0]?.rule).toBe('agent-control-semantics');

    const reportGood = scanAgentReadiness([goodView]);
    expect(reportGood.passed).toBe(true);

    const server = createMCPServer({
      dataProvider: {
        getList: async () => ({ data: [], total: 0 }),
        getOne: async () => ({ data: {} }),
        create: async () => ({ data: {} }),
        update: async () => ({ data: {} }),
        deleteOne: async () => ({ data: {} }),
        getApiUrl: () => 'http://localhost/api',
      } as Parameters<typeof createMCPServer>[0]['dataProvider'],
      resources: ['orders'],
    });

    const rpcRes = await server.handleRequest({
      jsonrpc: '2.0',
      id: 9,
      method: 'tools/call',
      params: {
        name: 'svadmin_verifyGovernance',
        arguments: {
          checkAgentSemantics: true,
          files: JSON.stringify([badView]),
        },
      },
    });
    expect(rpcRes.error).toBeUndefined();
    const text = ((rpcRes.result as { content: Array<{ text: string }> }).content[0]?.text) ?? '{}';
    const parsed = JSON.parse(text) as { governancePassed: boolean; rulesChecked: string[] };
    expect(parsed.governancePassed).toBe(false);
    expect(parsed.rulesChecked).toContain('agent-control-semantics');
  });
});
