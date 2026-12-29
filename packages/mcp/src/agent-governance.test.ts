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

  test('prevents file-header @vibe-escape annotations from masking violations later in the file', () => {
    const leakyHeaderView = {
      path: 'src/features/dashboard/Cockpit.svelte',
      content: [
        '<!-- // @vibe-escape: Level 3 Headless / custom operations cockpit composition -->',
        '',
        '<script lang="ts">',
        '  const leaked = await fetch("/api/metrics");',
        '</script>',
        '<div onclick={refresh}>Refresh</div>',
      ].join('\n'),
    };

    const report = scanAgentReadiness([leakyHeaderView], { strict: true });
    expect(report.passed).toBe(false);
    expect(report.violations.map((v) => ({ rule: v.rule, line: v.line }))).toEqual([
      { rule: 'no-unmanaged-fetch', line: 4 },
      { rule: 'agent-control-semantics', line: 6 },
    ]);
  });

  test('aligns svadmin_verifyGovernance defaults with CLI strict and agent-semantics gates and handles comment boundaries', async () => {
    const edgeView = {
      path: 'src/features/orders/Edge.svelte',
      content: [
        '<!-- @vibe-escape: -->',
        '/* note */ fetch("/api/col0");',
        '/* @vibe-escape: inline block escape */ await fetch(uploadUrl);',
        '<div onclick={leak}>Unescaped next line</div>',
        '<!--',
        '  @vibe-escape: multiline html comment escape',
        '-->',
        '<div onclick={intentionalCanvasHitTarget}>Allowed single target</div>',
        'const q = useList({ resource: "orders" }); // migrated from fetch("/api/orders")',
      ].join('\n'),
    };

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
      id: 10,
      method: 'tools/call',
      params: {
        name: 'svadmin_verifyGovernance',
        arguments: {
          files: JSON.stringify([edgeView]),
        },
      },
    });

    expect(rpcRes.error).toBeUndefined();
    const text = ((rpcRes.result as { content: Array<{ text: string }> }).content[0]?.text) ?? '{}';
    const parsed = JSON.parse(text) as {
      governancePassed: boolean;
      strictMode: boolean;
      rulesChecked: string[];
      violations: Array<{ rule: string; line: number }>;
    };

    expect(parsed.strictMode).toBe(true);
    expect(parsed.rulesChecked).toContain('agent-control-semantics');
    expect(parsed.governancePassed).toBe(false);
    expect(parsed.violations.map((v) => ({ rule: v.rule, line: v.line }))).toEqual([
      { rule: 'escape-hatch-discipline', line: 1 },
      { rule: 'no-unmanaged-fetch', line: 2 },
      { rule: 'agent-control-semantics', line: 4 },
    ]);
  });

  test('reviewWritebackSemanticDiffBridge reports tier, formattingOnly, unmanaged fetch, and quoted Mermaid', async () => {
    const { reviewWritebackSemanticDiffBridge } = await import('./devtools-bridge');
    const review = (await reviewWritebackSemanticDiffBridge({
      file: 'OrdersPage.svelte',
      before: '<AutoTable resource="orders" />',
      after: '<AutoTable resource="orders" data-svadmin-component="AutoTable" />',
    })) as {
      formattingOnly: boolean;
      highestTier: string;
      slotAndGroundingChanges: string[];
      unmanagedFetchDetected: boolean;
      mermaidDiagram: string;
    };
    expect(review.formattingOnly).toBe(false);
    expect(review.highestTier).toBe('level-2-slot');
    expect(review.slotAndGroundingChanges).toContain('data-svadmin-component');
    expect(review.unmanagedFetchDetected).toBe(false);
    expect(review.mermaidDiagram).toStartWith('flowchart LR');
  });
});
