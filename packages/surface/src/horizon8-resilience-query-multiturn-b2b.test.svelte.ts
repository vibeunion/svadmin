import { describe, expect, it, vi } from 'vitest';
import {
  STRICT_SANDBOX_ARTIFACT_CSP,
  buildStrictSandboxArtifactSrcDoc,
  createRichSurfaceCatalog,
  parseSandboxArtifactRpcMessage,
} from './rich.js';
import {
  buildOpenUIMessageEnvelope,
  createOpenUIComputedCall,
  createReactiveQueryPushdownManager,
  createSurfaceWidgetMemoizer,
  evaluateOpenUIValue,
  generateGroupedOpenUISystemPrompt,
  isSurfaceFieldValueEmpty,
  mergeOpenUIStatements,
  parseOpenUIMessageEnvelope,
  rendersSameSurfaceNode,
  resolveIntrinsicWidgetMinHeight,
  routeSurfaceCatalogByIntent,
  sanitizeChartSeriesProps,
  sanitizeUnionNumericSeries,
} from './openui.js';
import type { SurfacePolicy, SurfaceWidget } from './types.js';

const TEST_POLICY: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'region', 'quarter', 'amount', 'status', 'title'],
      filterFields: ['region', 'status'],
      sortFields: ['amount'],
      maxPageSize: 50,
    },
  },
};

describe('Horizon-8 P0 (@svadmin/surface): h8-1..h8-4', () => {
  it('h8-1: rendersSameSurfaceNode ignores transient partial flags, normalizes Dates, and stabilizes sibling widget refs', () => {
    const d1 = new Date('2026-12-22T00:00:00.000Z');
    const d2 = new Date('2026-12-22T00:00:00.000Z');
    expect(
      rendersSameSurfaceNode(
        { id: 'c1', type: 'bar-chart', partial: true, updatedAt: d1, props: { title: 'Sales', span: 6 } },
        { id: 'c1', type: 'bar-chart', partial: false, updatedAt: d2, props: { span: 6, title: 'Sales' } },
      ),
    ).toBe(true);

    const memoizer = createSurfaceWidgetMemoizer();
    const w1: SurfaceWidget = { id: 'kpi1', type: 'metric', props: { label: 'GMV', value: '120k' } };
    const w2Same: SurfaceWidget = { id: 'kpi1', type: 'metric', props: { label: 'GMV', value: '120k' } };
    const w3Changed: SurfaceWidget = { id: 'kpi1', type: 'metric', props: { label: 'GMV', value: '140k' } };

    const first = memoizer.stabilize(w1);
    const second = memoizer.stabilize(w2Same);
    expect(second).toBe(first);
    expect(memoizer.stabilize(w3Changed)).not.toBe(first);
    expect(resolveIntrinsicWidgetMinHeight('bar-chart')).toBe(280);
    expect(resolveIntrinsicWidgetMinHeight('kanban-board')).toBe(360);
  });

  it('h8-1: sanitizeUnionNumericSeries & sanitizeChartSeriesProps coerce mixed invalid array items safely to null', () => {
    const raw = [12, null, 'bad', NaN, Infinity, { point: 1 }, 48.5];
    const res = sanitizeUnionNumericSeries(raw);
    expect(res.sanitized).toEqual([12, null, null, null, null, null, 48.5]);
    expect(res.coercedIndices).toEqual([2, 3, 4, 5]);

    const chartSanitized = sanitizeChartSeriesProps({
      title: 'Revenue',
      series: [{ name: 'Q4', values: [10, 'corrupt', 30] }],
    });
    expect(chartSanitized.coercedCount).toBe(1);
    expect(chartSanitized.props).toEqual({
      title: 'Revenue',
      series: [{ name: 'Q4', values: [10, null, 30] }],
    });
  });

  it('h8-2: createReactiveQueryPushdownManager supports SWR prevCacheKey, search debounce + AbortController cancellation, and waitFor DAG', async () => {
    vi.useFakeTimers();
    try {
      const abortedQueries: string[] = [];
      const calls: Array<{ tool: string; args: Record<string, unknown> }> = [];

      const manager = createReactiveQueryPushdownManager({
        searchDebounceMs: 200,
        executeQuery: async (tool, args, ctx) => {
          calls.push({ tool, args });
          ctx.signal.addEventListener('abort', () => abortedQueries.push(`${ctx.queryId}:${String(args['search'] ?? '')}`));
          await new Promise<void>((resolve, reject) => {
            const t = setTimeout(resolve, 50);
            ctx.signal.addEventListener('abort', () => {
              clearTimeout(t);
              reject(new Error('Aborted'));
            });
          });
          if (tool === 'tenants') {
            return [{ tenantId: 't-100', searchEcho: String(args['search'] ?? '') }];
          }
          return { invoicesFor: args['tenantId'] ?? null };
        },
      });

      // Initial load + chained downstream query waiting on q_tenants
      const p1 = manager.syncQueries([
        { id: 'q_tenants', resourceOrTool: 'tenants', args: { search: 'ac', page: 1 } },
        {
          id: 'q_invoices',
          resourceOrTool: 'invoices',
          waitFor: ['q_tenants'],
          deriveArgs: (_base, upstream) => {
            const list = upstream['q_tenants'] as Array<{ tenantId: string }> | undefined;
            return { tenantId: list?.[0]?.tenantId ?? null };
          },
        },
      ]);
      expect(manager.getSnapshots()['q_invoices']?.status).toBe('waiting');
      await vi.advanceTimersByTimeAsync(120);
      await p1;

      expect(manager.getData('q_tenants')).toEqual([{ tenantId: 't-100', searchEcho: 'ac' }]);
      expect(manager.getData('q_invoices')).toEqual({ invoicesFor: 't-100' });

      // Rapid search typing: 'acm' -> superseded by 'acme' before debounce/flight settles; prior data stays visible (SWR)!
      void manager.syncQueries([
        { id: 'q_tenants', resourceOrTool: 'tenants', args: { search: 'acm', page: 1 } },
      ]);
      expect(manager.getData('q_tenants')).toEqual([{ tenantId: 't-100', searchEcho: 'ac' }]);
      expect(manager.getSnapshots()['q_tenants']?.isRefetching).toBe(true);

      await vi.advanceTimersByTimeAsync(210); // starts 'acm' fetch (50ms duration)
      const p2 = manager.syncQueries([
        { id: 'q_tenants', resourceOrTool: 'tenants', args: { search: 'acme', page: 1 } },
      ]);
      // In-flight 'acm' must be aborted immediately!
      expect(abortedQueries).toContain('q_tenants:acm');

      await vi.advanceTimersByTimeAsync(300);
      await p2;
      expect(manager.getData('q_tenants')).toEqual([{ tenantId: 't-100', searchEcho: 'acme' }]);
      manager.dispose();
    } finally {
      vi.useRealTimers();
    }
  });

  it('h8-2: evaluates @GroupBy, @Pivot, @Top, @MovingAvg, @Cumulative, and O(N+M) @Join natively in OpenUI expressions', () => {
    const sales = [
      { dept: 'Cloud', quarter: 'Q1', amount: 100, ownerId: 'u1' },
      { dept: 'Cloud', quarter: 'Q2', amount: 160, ownerId: 'u1' },
      { dept: 'AI', quarter: 'Q1', amount: 240, ownerId: 'u2' },
    ];
    const owners = [
      { id: 'u1', ownerName: 'Lin' },
      { id: 'u2', ownerName: 'Chen' },
    ];

    const grouped = evaluateOpenUIValue(
      createOpenUIComputedCall('@GroupBy', [sales, 'dept', 'amount', 'sum']),
    );
    expect(grouped).toEqual([
      { dept: 'Cloud', key: 'Cloud', count: 2, value: 260 },
      { dept: 'AI', key: 'AI', count: 1, value: 240 },
    ]);

    const pivoted = evaluateOpenUIValue(
      createOpenUIComputedCall('@Pivot', [sales, 'dept', 'quarter', 'amount', 'sum']),
    );
    expect(pivoted).toEqual([
      { dept: 'Cloud', Q1: 100, Q2: 160 },
      { dept: 'AI', Q1: 240, Q2: 0 },
    ]);

    const top1 = evaluateOpenUIValue(createOpenUIComputedCall('@Top', [sales, 'amount', 1]));
    expect(top1).toEqual([{ dept: 'AI', quarter: 'Q1', amount: 240, ownerId: 'u2' }]);

    const moving = evaluateOpenUIValue(createOpenUIComputedCall('@MovingAvg', [[10, 20, 30, 50], 2]));
    expect(moving).toEqual([10, 15, 25, 40]);

    const cumulative = evaluateOpenUIValue(createOpenUIComputedCall('@Cumulative', [[10, 20, 30]]));
    expect(cumulative).toEqual([10, 30, 60]);

    const joined = evaluateOpenUIValue(
      createOpenUIComputedCall('@Join', [sales, owners, 'ownerId', 'id', 'inner']),
    ) as Array<Record<string, unknown>>;
    expect(joined).toHaveLength(3);
    expect(joined[0]?.['ownerName']).toBe('Lin');
    expect(joined[2]?.['ownerName']).toBe('Chen');
  });

  it('h8-3: mergeOpenUIStatements protects human dirtyBindings, runs BFS orphan GC only when !isStreaming, and serializes Dates safely', () => {
    const base = [
      '$region = Param("string", "APAC", "Region")',
      'src_orders = Source({"id": "src_orders", "type": "resource-list", "resource": "orders"})',
      'old_helper = Metric("old_helper", {"label": "Legacy", "value": "1"}, null, 4)',
      'kpi_main = Metric("kpi_main", {"label": "Revenue", "value": "$1.2M"}, null, 6)',
      'root = Surface("ops", "Ops", [src_orders], [kpi_main, old_helper])',
    ].join('\n');

    const delta = [
      '$region = Param("string", "GLOBAL", "Region")',
      'root = Surface("ops", "Ops v2", [src_orders], [kpi_main])',
    ].join('\n');

    // Mid-stream: GC must NOT prune old_helper yet
    const midStream = mergeOpenUIStatements(base, delta, {
      dirtyBindings: ['$region'],
      gcOrphans: true,
      isStreaming: true,
    });
    expect(midStream.preservedDirtyIdentifiers).toEqual(['$region']);
    expect(midStream.mergedProgram).toContain('"APAC"');
    expect(midStream.garbageCollectedIdentifiers).toEqual([]);
    expect(midStream.mergedProgram).toContain('old_helper = Metric');

    // Post-stream: GC prunes unreferenced old_helper while keeping $region & reachable nodes
    const finished = mergeOpenUIStatements(base, delta, {
      dirtyBindings: ['region'],
      gcOrphans: true,
      isStreaming: false,
    });
    expect(finished.preservedDirtyIdentifiers).toEqual(['$region']);
    expect(finished.garbageCollectedIdentifiers).toEqual(['old_helper']);
    expect(finished.mergedProgram).not.toContain('old_helper = Metric');

    // Date-safe emptiness & envelope serialization
    const validDate = new Date('2026-12-22T12:30:00.000Z');
    expect(isSurfaceFieldValueEmpty(validDate)).toBe(false);
    expect(isSurfaceFieldValueEmpty(new Date('invalid'))).toBe(true);
    expect(isSurfaceFieldValueEmpty({})).toBe(true);

    const env = buildOpenUIMessageEnvelope('```openui\nroot = Surface("s", "S", [], [])\n```', {
      surfaceId: 's',
      paramValues: { cutoff: validDate, region: 'APAC' },
      dirtyBindings: ['$region'],
    });
    const parsedEnv = parseOpenUIMessageEnvelope(env);
    expect(parsedEnv.state?.paramValues['cutoff']).toBe('2026-12-22T12:30:00.000Z');
    expect(parsedEnv.state?.dirtyBindings).toEqual(['$region']);
  });

  it('h8-4: registers kanban-board, comparison-matrix, calendar-schedule, sql-sandbox, and strict-CSP sandbox-artifact in rich catalog & router', () => {
    const catalog = createRichSurfaceCatalog();
    const types = new Set(catalog.widgets.map((w) => w.type));
    for (const expected of ['kanban-board', 'comparison-matrix', 'calendar-schedule', 'sql-sandbox', 'sandbox-artifact']) {
      expect(types.has(expected)).toBe(true);
    }

    const routed = routeSurfaceCatalogByIntent({
      catalog,
      query: 'Show a kanban board of release tasks and a SQL query sandbox with pivot cohort analytics',
      policy: TEST_POLICY,
      maxWidgets: 10,
    });
    expect(routed.selectedTypes).toContain('kanban-board');
    expect(routed.selectedTypes).toContain('sql-sandbox');

    const promptA = generateGroupedOpenUISystemPrompt({
      catalog,
      policy: TEST_POLICY,
      query: 'Build a pivot cohort breakdown',
    });
    const promptB = generateGroupedOpenUISystemPrompt({
      catalog,
      policy: TEST_POLICY,
      query: 'Simple metric view',
    });
    // Static cacheable prefix MUST remain byte-identical regardless of query!
    expect(promptA.staticCacheablePrefix).toBe(promptB.staticCacheablePrefix);
    expect(promptA.dynamicPolicySuffix).toContain('@Pivot');
    expect(promptB.dynamicPolicySuffix).not.toContain('@Pivot');

    const srcDoc = buildStrictSandboxArtifactSrcDoc({
      title: 'Sim',
      html: '<meta http-equiv="Content-Security-Policy" content="default-src *"><button>Go</button>',
      allowedIntents: ['applyScenario'],
    });
    expect(srcDoc).toContain(STRICT_SANDBOX_ARTIFACT_CSP);
    expect(srcDoc).not.toContain('default-src *');

    expect(
      parseSandboxArtifactRpcMessage(
        { jsonrpc: '2.0', method: 'ui/intent', params: { intent: 'applyScenario', payload: { rate: 0.12 } } },
        ['applyScenario'],
      ),
    ).toEqual({ kind: 'intent', intent: 'applyScenario', payload: { rate: 0.12 } });
    expect(
      parseSandboxArtifactRpcMessage(
        { jsonrpc: '2.0', method: 'ui/intent', params: { intent: 'dropDatabase', payload: {} } },
        ['applyScenario'],
      ),
    ).toBeNull();
  });
});
