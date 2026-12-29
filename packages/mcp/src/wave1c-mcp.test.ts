import { describe, expect, test } from 'bun:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import type { Transport } from '@modelcontextprotocol/sdk/shared/transport.js';
import { ErrorCode, type JSONRPCMessage } from '@modelcontextprotocol/sdk/types.js';
import {
  LATEST_PROTOCOL_VERSION,
  SUPPORTED_PROTOCOL_VERSIONS,
  createMCPServer,
  createStandaloneDesignSystemSDKServer,
  handleStandaloneDesignSystemJsonRpc,
  runStandaloneDesignSystemStdioServer,
  scanAgentReadiness,
  scanVibeGovernance,
  type MCPNotification,
  type MCPRequest,
} from './index';

/**
 * 构建一对纯内存 MCP SDK `Transport`，用于真实驱动 `@modelcontextprotocol/sdk` Client <-> Server 端到端握手与调用。
 */
function createLinkedTransports(): { clientTransport: Transport; serverTransport: Transport } {
  let clientPeer: Transport | null = null;
  let serverPeer: Transport | null = null;

  const clientTransport: Transport = {
    async start() {},
    async send(message: JSONRPCMessage) {
      queueMicrotask(() => {
        serverPeer?.onmessage?.(message);
      });
    },
    async close() {
      serverPeer?.onclose?.();
    },
  };

  const serverTransport: Transport = {
    async start() {},
    async send(message: JSONRPCMessage) {
      queueMicrotask(() => {
        clientPeer?.onmessage?.(message);
      });
    },
    async close() {
      clientPeer?.onclose?.();
    },
  };

  clientPeer = clientTransport;
  serverPeer = serverTransport;
  return { clientTransport, serverTransport };
}

function createMockServer() {
  const rows = [
    { id: '1', title: 'Alpha', views: 10 },
    { id: '2', title: 'Beta', views: 50 },
    { id: '3', title: 'Gamma', views: 30 },
  ];
  let lastGetListParams: unknown = null;

  const server = createMCPServer({
    resources: ['posts', 'users'],
    dataProvider: {
      getList: async (params) => {
        lastGetListParams = params;
        const sorted = [...rows];
        const firstSorter = params.sorters?.[0];
        if (firstSorter) {
          const dir = firstSorter.order === 'desc' ? -1 : 1;
          sorted.sort((a, b) => {
            const av = a[firstSorter.field as keyof typeof a];
            const bv = b[firstSorter.field as keyof typeof b];
            return av < bv ? -1 * dir : av > bv ? 1 * dir : 0;
          });
        }
        const current = params.pagination?.current ?? 1;
        const pageSize = params.pagination?.pageSize ?? 10;
        const start = (current - 1) * pageSize;
        return { data: sorted.slice(start, start + pageSize), total: rows.length };
      },
      getOne: async ({ id }) => {
        const hit = rows.find((r) => r.id === String(id));
        if (!hit) throw new Error(`Not found: ${String(id)}`);
        return { data: hit };
      },
      create: async ({ variables }) => ({ data: { id: '4', ...(variables as object) } }),
      update: async ({ id, variables }) => ({ data: { id: String(id), ...(variables as object) } }),
      deleteOne: async ({ id }) => ({ data: { id: String(id) } }),
      getApiUrl: () => 'http://localhost:3000/api',
    },
  });

  return { server, getLastListParams: () => lastGetListParams };
}

describe('Wave 1C — MCP protocol negotiation, notification conformance, TypeBox validation & SDK integration', () => {
  test('negotiates MCP protocolVersion (2025-11-25, 2024-11-05, unknown fallback, legacy omitted default)', async () => {
    const { server } = createMockServer();
    expect(SUPPORTED_PROTOCOL_VERSIONS).toContain('2025-11-25');
    expect(SUPPORTED_PROTOCOL_VERSIONS).toContain('2024-11-05');

    for (const version of ['2025-11-25', '2024-11-05'] as const) {
      const res = await server.handleRequest({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: version },
      });
      expect(res.error).toBeUndefined();
      expect((res.result as { protocolVersion: string }).protocolVersion).toBe(version);

      const dsRes = handleStandaloneDesignSystemJsonRpc({
        jsonrpc: '2.0',
        id: 2,
        method: 'initialize',
        params: { protocolVersion: version },
      });
      expect(dsRes).not.toBeNull();
      expect(((dsRes?.['result']) as { protocolVersion: string }).protocolVersion).toBe(version);
    }

    const futureRes = await server.handleRequest({
      jsonrpc: '2.0',
      id: 3,
      method: 'initialize',
      params: { protocolVersion: '2099-01-01' },
    });
    expect((futureRes.result as { protocolVersion: string }).protocolVersion).toBe(
      LATEST_PROTOCOL_VERSION,
    );
  });

  test('JSON-RPC 2.0 notifications (id === undefined) never emit -32601 or any response', async () => {
    const { server } = createMockServer();

    const notifications: MCPNotification[] = [
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 42 } },
      { jsonrpc: '2.0', method: 'notifications/custom_unrecognized_event', params: { foo: 'bar' } },
    ];

    for (const note of notifications) {
      const mainOut = await server.handleRequest(note);
      expect(mainOut).toBeNull();

      const dsOut = handleStandaloneDesignSystemJsonRpc({ jsonrpc: '2.0', method: note.method, ...(note.params ? { params: note.params } : {}) });
      expect(dsOut).toBeNull();
    }
  });

  test('validates tools/call arguments with TypeBox and returns -32602 InvalidParams on violations', async () => {
    const { server } = createMockServer();

    const cases: Array<{ label: string; request: MCPRequest }> = [
      {
        label: 'missing required id in svadmin_getOne',
        request: {
          jsonrpc: '2.0',
          id: 10,
          method: 'tools/call',
          params: { name: 'svadmin_getOne', arguments: { resource: 'posts' } },
        },
      },
      {
        label: 'wrong type for id in svadmin_getOne',
        request: {
          jsonrpc: '2.0',
          id: 11,
          method: 'tools/call',
          params: { name: 'svadmin_getOne', arguments: { resource: 'posts', id: 999 } },
        },
      },
      {
        label: 'unknown extra property rejected by additionalProperties: false',
        request: {
          jsonrpc: '2.0',
          id: 12,
          method: 'tools/call',
          params: {
            name: 'svadmin_getOne',
            arguments: { resource: 'posts', id: '1', injectedProp: true },
          },
        },
      },
      {
        label: 'unwhitelisted resource rejected by enum schema',
        request: {
          jsonrpc: '2.0',
          id: 13,
          method: 'tools/call',
          params: { name: 'svadmin_getList', arguments: { resource: 'internal_secrets' } },
        },
      },
      {
        label: 'non-object arguments array rejected',
        request: {
          jsonrpc: '2.0',
          id: 14,
          method: 'tools/call',
          params: { name: 'svadmin_getDiagnostics', arguments: ['invalid'] },
        },
      },
    ];

    for (const item of cases) {
      const res = await server.handleRequest(item.request);
      expect(res.error?.code).toBe(ErrorCode.InvalidParams);
    }

    const dsBad = handleStandaloneDesignSystemJsonRpc({
      jsonrpc: '2.0',
      id: 15,
      method: 'tools/call',
      params: { name: 'svadmin_design_search', arguments: { limit: 'ten' } },
    });
    expect((dsBad?.['error'] as { code?: number } | undefined)?.code).toBe(ErrorCode.InvalidParams);
  });

  test('enforces bounded pageSize (1..1000 integer) and sortOrder (asc | desc) on svadmin_getList & svadmin_queryRecords', async () => {
    const { server, getLastListParams } = createMockServer();

    for (const toolName of ['svadmin_getList', 'svadmin_queryRecords'] as const) {
      for (const badArgs of [
        { resource: 'posts', pageSize: 0 },
        { resource: 'posts', pageSize: -5 },
        { resource: 'posts', pageSize: 1.5 },
        { resource: 'posts', pageSize: 1001 },
        { resource: 'posts', sortField: 'views', sortOrder: 'descending' },
        { resource: 'posts', page: 0 },
      ]) {
        const res = await server.handleRequest({
          jsonrpc: '2.0',
          id: 20,
          method: 'tools/call',
          params: { name: toolName, arguments: badArgs },
        });
        expect(res.error?.code).toBe(ErrorCode.InvalidParams);
      }

      const validRes = await server.handleRequest({
        jsonrpc: '2.0',
        id: 21,
        method: 'tools/call',
        params: {
          name: toolName,
          arguments: {
            resource: 'posts',
            page: 1,
            pageSize: 2,
            sortField: 'views',
            sortOrder: 'desc',
          },
        },
      });
      expect(validRes.error).toBeUndefined();
      expect(getLastListParams()).toEqual({
        resource: 'posts',
        pagination: { current: 1, pageSize: 2 },
        sorters: [{ field: 'views', order: 'desc' }],
      });
    }
  });

  test('connects real @modelcontextprotocol/sdk Client to createSDKServer() and createStandaloneDesignSystemSDKServer()', async () => {
    const { server } = createMockServer();
    const sdkServer = server.createSDKServer();
    const pair1 = createLinkedTransports();
    const client1 = new Client({ name: 'wave1c-test-client', version: '1.0.0' });

    await Promise.all([
      sdkServer.connect(pair1.serverTransport),
      client1.connect(pair1.clientTransport),
    ]);

    const listed = await client1.listTools();
    expect(listed.tools.some((t) => t.name === 'svadmin_getList')).toBe(true);

    const okCall = await client1.callTool({
      name: 'svadmin_queryRecords',
      arguments: { resource: 'posts', pageSize: 2, sortField: 'views', sortOrder: 'desc' },
    });
    const firstBlock = (okCall.content as Array<{ type: string; text: string }>)[0];
    expect(firstBlock?.text).toContain('"Beta"');

    await expect(
      client1.callTool({
        name: 'svadmin_queryRecords',
        arguments: { resource: 'posts', pageSize: 5000 },
      }),
    ).rejects.toThrow();

    await client1.close();

    const dsSdkServer = createStandaloneDesignSystemSDKServer('1.2.3');
    const pair2 = createLinkedTransports();
    const client2 = new Client({ name: 'wave1c-ds-client', version: '1.0.0' });
    await Promise.all([
      dsSdkServer.connect(pair2.serverTransport),
      client2.connect(pair2.clientTransport),
    ]);

    const dsTools = await client2.listTools();
    expect(dsTools.tools.length).toBeGreaterThanOrEqual(8);
    await client2.close();
  });

  test('bounds stdin frame buffer in runStandaloneDesignSystemStdioServer to prevent OOM and recovers on next line', async () => {
    const listeners = new Map<string, (chunk?: string) => void>();
    const writtenLines: string[] = [];

    const serverPromise = runStandaloneDesignSystemStdioServer('1.0.0', {
      maxFrameBytes: 512,
      stdin: {
        setEncoding: () => {},
        on: (event, listener) => {
          listeners.set(event, listener);
        },
      },
      stdout: {
        write: (chunk: string) => {
          for (const line of chunk.split('\n')) {
            if (line.trim()) writtenLines.push(line.trim());
          }
        },
      },
    });

    const onData = listeners.get('data');
    const onEnd = listeners.get('end');
    expect(onData).toBeDefined();
    expect(onEnd).toBeDefined();

    // 1. 连续灌入无换行超大帧（10 * 200 = 2000 字节 > 512 字节上限），验证仅发射一次 -32600 且后续分片 O(1) 丢弃
    for (let i = 0; i < 10; i += 1) {
      onData?.('A'.repeat(200));
    }
    expect(writtenLines).toHaveLength(1);
    const firstErr = JSON.parse(writtenLines[0] ?? '{}') as {
      error?: { code: number; message: string };
    };
    expect(firstErr.error?.code).toBe(ErrorCode.InvalidRequest);

    // 2. 结束超长帧并紧接发送未知 Notification（无 id，必须保持静默）与合法 ping 请求
    onData?.(
      '\n{"jsonrpc":"2.0","method":"notifications/initialized"}\n{"jsonrpc":"2.0","id":77,"method":"ping"}\n',
    );
    onEnd?.();
    await serverPromise;

    expect(writtenLines).toHaveLength(2);
    const pingReply = JSON.parse(writtenLines[1] ?? '{}') as {
      id: number;
      result?: Record<string, unknown>;
    };
    expect(pingReply.id).toBe(77);
    expect(pingReply.result).toEqual({});
  });
});

describe('Wave 1C — Acorn AST & multiline Svelte markup governance scanner', () => {
  test('catches bare/window/globalThis/self fetch and axios calls via AST without false positives on strings, template literals, comments, or custom methods', () => {
    const cleanSource = `
      <script lang="ts">
        interface CustomFetcher<T> {
          fetch(path: string): Promise<T>;
        }
        // Mentioning fetch('/api/ignore') and axios.get('/api/ignore') in comments is fine
        const singleLineMsg = "Never invoke fetch('/api/orders') or window.fetch('/api') directly";
        const multiLineDoc = \`
          Architectural rule:
          Do NOT call fetch('/api/users')
          Do NOT call globalThis.fetch('/api/users')
          Do NOT call axios.post('/api/users')
        \`;
        const customClient: CustomFetcher<string[]> = {
          async fetch(endpoint: string) {
            return [endpoint];
          }
        };
        async function loadViaCustomAdapter() {
          return await customClient.fetch('/safe');
        }
      </script>
      <p>{singleLineMsg}</p>
    `;
    const cleanReport = scanVibeGovernance([{ path: 'src/CleanView.svelte', content: cleanSource }], {
      strict: true,
      checkAgentSemantics: true,
    });
    expect(cleanReport.passed).toBe(true);
    expect(cleanReport.violations).toHaveLength(0);

    const dirtyTsSource = [
      'export async function badCalls<T extends Record<string, unknown>>(payload: T) {',
      "  await fetch('/api/v1');",
      "  await window.fetch('/api/v2');",
      "  await globalThis.fetch('/api/v3');",
      "  await self.fetch('/api/v4');",
      "  await axios('/api/v5');",
      "  await axios.post('/api/v6', payload);",
      "  await axios.delete('/api/v7');",
      '}',
    ].join('\n');

    const dirtyReport = scanVibeGovernance([{ path: 'src/bad-calls.ts', content: dirtyTsSource }], {
      strict: true,
    });
    expect(dirtyReport.passed).toBe(false);
    expect(
      dirtyReport.violations.filter((v) => v.rule === 'no-unmanaged-fetch').map((v) => v.line),
    ).toEqual([2, 3, 4, 5, 6, 7, 8]);
  });

  test('catches multiline <div onclick> and <span on:click> while ignoring HTML comments, semantic roles, and {#snippet} string literals', () => {
    const svelteSource = [
      '<script lang="ts">',
      '  function handleClick() {}',
      '  const rawSnippetExample = `<div onclick="notRealMarkup()">example</div>`;',
      '</script>',
      '<!-- <div onclick={handleClick}>commented out prototype</div> -->',
      '{#snippet codePreview(label: string)}',
      '  <code>{"<div onclick={noop}>string inside snippet</div>"}</code>',
      '{/snippet}',
      '<div',
      '  class="card interactive"',
      '  onclick={handleClick}',
      '>',
      '  Card body',
      '</div>',
      '<span',
      '  class="chip"',
      '  on:click={handleClick}',
      '>Chip</span>',
      '<div',
      '  role="button"',
      '  tabindex="0"',
      '  onclick={handleClick}',
      '>Accessible custom button</div>',
    ].join('\n');

    const report = scanAgentReadiness([{ path: 'src/MultilineMarkup.svelte', content: svelteSource }], {
      strict: true,
    });
    expect(report.passed).toBe(false);
    const clickViolations = report.violations.filter((v) => v.rule === 'agent-control-semantics');
    expect(clickViolations.map((v) => v.line)).toEqual([9, 15]);
  });

  test('honours @vibe-escape: <reason> strictly on the same line or immediately preceding comment-only line', () => {
    const source = [
      '<script lang="ts">',
      '  // @vibe-escape: binary blob download endpoint outside DataProvider',
      "  const okPrevLine = fetch('/api/export.csv');",
      "  const okSameLine = window.fetch('/api/health'); // @vibe-escape: unauthenticated health probe",
      '  // @vibe-escape: reason separated by blank line must NOT suppress below',
      '',
      "  const notSuppressedAfterBlank = globalThis.fetch('/api/leak');",
      '  // @vibe-escape:',
      "  const emptyReasonStrict = self.fetch('/api/empty-reason');",
      '</script>',
      '<!-- @vibe-escape: legacy canvas overlay handles pointer focus internally -->',
      '<div',
      '  class="canvas-hit"',
      '  onclick={() => {}}',
      '></div>',
    ].join('\n');

    const report = scanVibeGovernance([{ path: 'src/EscapeRules.svelte', content: source }], {
      strict: true,
      checkAgentSemantics: true,
    });
    expect(report.passed).toBe(false);
    expect(report.violations.map((v) => ({ line: v.line, rule: v.rule }))).toEqual([
      { line: 7, rule: 'no-unmanaged-fetch' },
      { line: 8, rule: 'escape-hatch-discipline' },
      { line: 9, rule: 'no-unmanaged-fetch' },
    ]);
  });
});
