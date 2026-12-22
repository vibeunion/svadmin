import { fireEvent, render, screen } from '@testing-library/svelte';
import { Type } from 'typebox';
import { describe, expect, it, vi } from 'vitest';
import { buildGappedLinePath, createChartSyncRegistry, LineChart } from '@svadmin/charts';
import { createChartsSurfaceCatalog } from './charts.js';
import { createRichSurfaceCatalog } from './rich.js';
import OpenUIDevtools from './components/OpenUIDevtools.svelte';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  attachOpenTelemetrySurfaceBridge,
  createCompactOpenUISignatureManifest,
  createFormSubmitReplayGuard,
  createIncrementalOpenUIDeltaLexer,
  createIncrementalOpenUISurfaceStream,
  createSafeSurfaceFileHandle,
  createSurfaceTelemetryBus,
  extractPendingWidgetPropSlots,
  formatW3CTraceparent,
  mergeOpenUIStatements,
  packSurfaceGridOrphanSpans,
  parseReactiveOpenUISurface,
  parseStrictSurfaceDecimal,
  patchOpenUIStatementInPlace,
  routeSurfaceCatalogByIntent,
  updateOpenUIWidgetPropInSource,
  validateAndShapeScopedSurfaceForm,
} from './openui.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = {
  resources: {
    metrics: {
      readFields: ['ts', 'p99', 'rps', 'week', 'cohort', 'retentionPct', 'fromStage', 'toStage', 'sessions', 'service', 'spend', 'team', 'step', 'delta'],
      filterFields: ['ts', 'cohort'],
      maxPageSize: 50,
    },
    orders: {
      readFields: ['id', 'region', 'amount'],
      filterFields: ['region'],
      mutations: {
        create: { allowedFields: ['region', 'amount', 'taxId', 'window'] },
      },
      maxPageSize: 50,
    },
  },
};

describe('Horizon-9 P0 (h9-1..h9-4): O(delta) lexer, ChartSyncGroup, scoped forms & OTel canvas', () => {
  it('h9-1: O(delta) cursor lexer heals unclosed brackets, guards partial $param tails, preserves allowsNull, and seeds $state defaults in BFS GC', () => {
    const lexer = createIncrementalOpenUIDeltaLexer();
    const s1 = lexer.push('root = Surface("ops", "Ops", [src1], [m1])\n');
    expect(s1.completed).toHaveLength(1);

    // Stream an incomplete `$d` tail token (destined to become `$department`)
    const s2 = lexer.push('bf = BindFilter("src1", "region", "eq", $d');
    expect(s2.hasPartialTailParamRef).toBe(true);
    const s3 = lexer.push('epartment)\n');
    expect(s3.hasPartialTailParamRef).toBe(false);
    expect(s3.completed).toHaveLength(2);

    // Unclosed bracket recovery when next line starts a clear `lhs = Callee(` statement
    const richCatalog = createChartsSurfaceCatalog(createRichSurfaceCatalog());
    const stream = createIncrementalOpenUISurfaceStream({
      catalog: richCatalog,
      policy: TEST_POLICY,
    });
    stream.push('root = Surface("ops", "Ops Dashboard", [], [c1, c2]\n'); // missing closing `)`!
    stream.push('c1 = Callout("c1", "Healthy", "All clusters nominal")\n');
    const finalSnap = stream.push('c2 = Callout("c2", "Backup", "Standby active")\n');
    expect(finalSnap.recoveredStatements).toBe(1);
    expect(finalSnap.spec?.widgets.map((w) => w.id)).toEqual(['c1', 'c2']);

    // allowsNull required positional prop check
    const nullableDef = {
      type: 'nullable-threshold-card',
      dataKind: 'none' as const,
      description: 'Card with nullable required ceiling.',
      propsSchema: Type.Object(
        {
          title: Type.String(),
          ceiling: Type.Union([Type.Number(), Type.Null()]),
        },
        { additionalProperties: false },
      ),
    };
    const customCatalog = {
      version: 'test-nullable/v1',
      widgets: [...richCatalog.widgets, nullableDef],
    };
    const sigs = createCompactOpenUISignatureManifest(customCatalog);
    const nullableSig = sigs.find((s) => s.widgetType === 'nullable-threshold-card');
    expect(nullableSig?.positionalProps.find((p) => p.name === 'ceiling')?.allowsNull).toBe(true);

    const parsedNullable = parseReactiveOpenUISurface(
      [
        'root = Surface("s_null", "Nullable Check", [], [n1])',
        'n1 = NullableThresholdCard("n1", "Quota Cap", null)',
      ].join('\n'),
      { catalog: customCatalog, policy: TEST_POLICY },
    );
    expect(parsedNullable.spec.widgets[0]?.props['ceiling']).toBeNull();

    // BFS orphan GC preserves statements referenced inside $state defaults while pruning true orphans
    const merged = mergeOpenUIStatements(
      [
        'root = Surface("s_gc", "GC Check", [], [c_main])',
        '$activeHelper = "c_referenced_by_state"',
        'c_main = Callout("c_main", "Main", "Primary")',
        'c_referenced_by_state = Callout("c_ref", "Referenced", "Kept by $activeHelper")',
        'c_true_orphan = Callout("c_orphan", "Orphan", "Unreachable")',
      ].join('\n'),
      'c_main = Callout("c_main", "Main Updated", "Primary v2")',
      { gcOrphans: true, isStreaming: false },
    );
    expect(merged.garbageCollectedIdentifiers).toEqual(['c_true_orphan']);
    expect(merged.mergedProgram).toContain('c_referenced_by_state');
  });

  it('h9-2: bridges high-density charts to Surface catalog, preserves null line gaps, and syncs crosshairs & Brush across syncId', async () => {
    const fullCatalog = createChartsSurfaceCatalog(createRichSurfaceCatalog());
    const routed = routeSurfaceCatalogByIntent({
      query: '展示留存热力图 heatmap、成本矩形树图 treemap 与流量桑基图 sankey',
      catalog: fullCatalog,
      maxWidgets: 12,
    });
    expect(routed.selectedTypes).toContain('heatmap-chart');
    expect(routed.selectedTypes).toContain('treemap-chart');
    expect(routed.selectedTypes).toContain('sankey-chart');

    // Gapped line path breaks cleanly across null slots instead of drawing through 0
    const gapped = buildGappedLinePath([
      { x: 10, y: 40, valid: true },
      { x: 30, y: 20, valid: true },
      { x: 50, y: 100, valid: false },
      { x: 70, y: 25, valid: true },
      { x: 90, y: 15, valid: true },
    ]);
    expect(gapped.areaPaths).toHaveLength(2);
    expect(gapped.linePath).toBe('M 10 40 L 30 20 M 70 25 L 90 15');

    // Cross-chart sync bus broadcasts hover & enforces minRangePoints >= 2 on brush
    const registry = createChartSyncRegistry({ immediate: true });
    const grp = registry.getGroup('ops-sync');
    grp.publishHover({ sourceId: 'chart-a', activeIndex: 2, activeLabel: '10:10' });
    expect(grp.current.hover?.activeLabel).toBe('10:10');
    // 1-point brush (range [2, 2]) is ignored
    grp.publishBrush({ sourceId: 'chart-a', range: [2, 2] });
    expect(grp.current.brush).toBeNull();
    // >= 2-point brush publishes & resets cleanly
    grp.publishBrush({ sourceId: 'chart-a', range: [1, 3], startLabel: '10:05', endLabel: '10:15' });
    expect(grp.current.brush?.range).toEqual([1, 3]);
    grp.resetBrush('chart-b');
    expect(grp.current.brush?.range).toBeNull();

    // Render LineChart with connectNulls=false and verify null point renders no dot and marks data-null-gaps
    const { container } = render(LineChart, {
      props: {
        data: [
          { label: 'T1', value: 12 },
          { label: 'T2', value: null },
          { label: 'T3', value: 24 },
        ],
        connectNulls: false,
        syncId: 'ops-render-sync',
      },
    });
    expect(container.querySelector('[data-null-gaps="true"]')).not.toBeNull();
    expect(container.querySelectorAll('circle')).toHaveLength(2);
  });

  it('h9-3: isolates multi-form submit payloads, enforces dynamic requiredWhen/visibleWhen, strict decimals, Base64-free file handles, and anti-replay', () => {
    const fields = [
      { name: 'plan', label: 'Account Name', kind: 'select' as const, required: true },
      {
        name: 'taxId',
        label: 'Account Name', // Duplicate label does NOT clobber `plan`!
        kind: 'text' as const,
        visibleWhen: { field: 'plan', operator: 'eq' as const, value: 'enterprise' },
        requiredWhen: { field: 'plan', operator: 'eq' as const, value: 'enterprise' },
      },
      { name: 'seats', label: 'Seats', kind: 'number' as const, min: 1, max: 500 },
      { name: 'window', label: 'Window', kind: 'date-range' as const, startParam: '$start', endParam: '$end' },
      { name: 'contract', label: 'Contract', kind: 'file' as const, accept: '.pdf' },
    ];

    // 1. Starter plan hides `taxId` (does not block submit) AND strips leaked fields from Form B (`cardSecret`)
    const starterCheck = validateAndShapeScopedSurfaceForm({
      widgetId: 'formA',
      fields,
      candidateState: {
        plan: 'starter',
        taxId: '',
        seats: '25',
        window: ['2026-05-01', '2026-05-10'],
        contract: createSafeSurfaceFileHandle({ name: 'msa.pdf', size: 4096, type: 'application/pdf' }),
        cardSecretFromFormB: '4111-2222-3333-4444',
      },
    });
    expect(starterCheck.ok).toBe(true);
    expect(starterCheck.scopedPayload).not.toHaveProperty('cardSecretFromFormB');
    expect(starterCheck.scopedPayload).not.toHaveProperty('taxId');
    expect(starterCheck.scopedPayload['start']).toBe('2026-05-01');
    expect(starterCheck.scopedPayload['end']).toBe('2026-05-10');

    // 2. Enterprise plan activates `taxId` requiredWhen, rejects hex `"0x40"` & whitespace-only strings & Base64 data URIs
    expect(parseStrictSurfaceDecimal('0x40').ok).toBe(false);
    expect(parseStrictSurfaceDecimal('2,50').ok).toBe(false);
    expect(parseStrictSurfaceDecimal('1,250.5').ok).toBe(true);

    const entFail = validateAndShapeScopedSurfaceForm({
      widgetId: 'formA',
      fields,
      candidateState: {
        plan: 'enterprise',
        taxId: '   ',
        seats: '0x40',
        window: ['2026-05-12', '2026-05-01'],
        contract: 'data:application/pdf;base64,JVBERi0xLjQK',
      },
    });
    expect(entFail.ok).toBe(false);
    expect(entFail.scopedErrors['formA::taxId']).toBe('Required');
    expect(entFail.scopedErrors['formA::seats']).toBe('Invalid decimal number');
    expect(entFail.scopedErrors['formA::window']).toContain('End date');
    expect(entFail.scopedErrors['formA::contract']).toContain('Base64');

    // 3. Anti-replay guard throttles rapid clicks (<350ms) & duplicate payloads (<1000ms) while letting wizard steps pass
    let clock = 10_000;
    const guard = createFormSubmitReplayGuard({ now: () => clock });
    expect(guard.tryAcquire({ plan: 'pro' }).allowed).toBe(true);
    clock += 120;
    expect(guard.tryAcquire({ plan: 'enterprise' }).reason).toBe('rapid_click_throttled');
    expect(guard.tryAcquire({ plan: 'enterprise' }, 'step').allowed).toBe(true);
    clock += 400; // 520ms total: different payload succeeds, identical payload within 1000ms blocked
    expect(guard.tryAcquire({ plan: 'pro' }).reason).toBe('duplicate_payload_throttled');
    clock += 600; // 1120ms total: identical payload permitted again
    expect(guard.tryAcquire({ plan: 'pro' }).allowed).toBe(true);
  });

  it('h9-4: packs trailing 12-col grid orphans, computes per-prop pending slots, patches OpenUI source in-place preserving Query/comments, and bridges OTel spans', async () => {
    const richCatalog = createChartsSurfaceCatalog(createRichSurfaceCatalog());

    // 1. 12-column trailing orphan packing: 3 x span-4 (row 1) + 1 x span-4 orphan (row 2) -> expands orphan to span-12
    const packed = packSurfaceGridOrphanSpans([
      { id: 'w1', type: 'callout', props: { title: '1', body: 'a' }, placement: { columnSpan: 4 } },
      { id: 'w2', type: 'callout', props: { title: '2', body: 'b' }, placement: { columnSpan: 4 } },
      { id: 'w3', type: 'callout', props: { title: '3', body: 'c' }, placement: { columnSpan: 4 } },
      { id: 'w4', type: 'callout', props: { title: '4', body: 'd' }, placement: { columnSpan: 4 } },
    ]);
    expect(packed.map((w) => w.placement?.columnSpan)).toEqual([4, 4, 4, 12]);

    // 2. Per-prop pending slot extraction mid-stream
    const propSlots = extractPendingWidgetPropSlots(
      'c1 = Callout("alert_1", "Latency Spike", ',
      richCatalog,
    );
    expect(propSlots?.filledProps).toEqual(['title']);
    expect(propSlots?.pendingProps).toContain('body');

    // 3. Surgical bidirectional span-offset code patching preserves Query(), Mutation(), and comments verbatim
    const originalDsl = [
      '// Keep operator header comment intact',
      'root = Surface("ops", "Ops", [q1], [c1, f1])',
      'q1 = Query("orders", {"region": $region}, {"pageSize": 20})',
      'c1 = Callout("c1", "Old Title", "Body text", "info", null, 4)',
      'f1 = SurfaceForm("f1", "Order Form", [{"name": "region", "label": "Region", "kind": "text"}])',
      'm1 = Mutation("f1", "orders", "create", ["region"])',
    ].join('\n');

    const patched = updateOpenUIWidgetPropInSource({
      programSource: originalDsl,
      widgetId: 'c1',
      catalog: richCatalog,
      propUpdates: { title: 'Updated Live Title' },
      columnSpan: 8,
    });
    expect(patched.ok).toBe(true);
    expect(patched.updatedSource).toContain('// Keep operator header comment intact');
    expect(patched.updatedSource).toContain('q1 = Query("orders", {"region": $region}, {"pageSize": 20})');
    expect(patched.updatedSource).toContain('m1 = Mutation("f1", "orders", "create", ["region"])');
    expect(patched.updatedSource).toContain('"Updated Live Title"');
    expect(patched.updatedSource).toContain(', 8)');

    const stmtPatched = patchOpenUIStatementInPlace(
      patched.updatedSource,
      'c1',
      'c1 = Callout("c1", "Direct Patch", "Body text", "success", null, 12)',
    );
    expect(stmtPatched.ok).toBe(true);
    expect(stmtPatched.updatedSource).toContain('"Direct Patch"');

    // 4. W3C traceparent + OpenTelemetry Tracer adapter
    const tp = formatW3CTraceparent();
    expect(tp.traceparent).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/u);

    const bus = createSurfaceTelemetryBus();
    const endedSpans: Array<{ name: string; attrs: Record<string, unknown>; code?: number }> = [];
    const mockTracer = {
      startSpan: vi.fn((name: string, opts?: { attributes?: Readonly<Record<string, string | number | boolean>> }) => {
        const record: { name: string; attrs: Record<string, unknown>; code?: number } = {
          name,
          attrs: { ...(opts?.attributes ?? {}) },
        };
        endedSpans.push(record);
        return {
          setAttribute(k: string, v: string | number | boolean) {
            record.attrs[k] = v;
          },
          setStatus(s: { code: 1 | 2 }) {
            record.code = s.code;
          },
          end() {},
        };
      }),
    };
    const detach = attachOpenTelemetrySurfaceBridge(mockTracer, bus);
    const timed = bus.startTimedSpan('surface.query', { resource: 'orders', cache_hit: false });
    timed.finish({ status: 'ok', attributes: { row_count: 18 } });
    detach();

    expect(endedSpans).toHaveLength(1);
    expect(endedSpans[0]?.name).toBe('surface.query');
    expect(endedSpans[0]?.attrs['row_count']).toBe(18);
    expect(endedSpans[0]?.code).toBe(1);

    // 5. Render SurfaceRenderer with autoPackOrphans & OpenUIDevtools Code <-> Canvas tab
    const { container } = render(SurfaceRenderer, {
      props: {
        spec: {
          schemaVersion: 'surface/v1',
          catalogVersion: richCatalog.version,
          surfaceId: 'orphan_pack_test',
          title: 'Orphan Pack Surface',
          layout: { type: 'grid', columns: 12 },
          dataSources: [],
          widgets: [
            { id: 'k1', type: 'callout', props: { title: 'A', body: '1' }, placement: { columnSpan: 6 } },
            { id: 'k2', type: 'callout', props: { title: 'B', body: '2' }, placement: { columnSpan: 6 } },
            { id: 'k3', type: 'callout', props: { title: 'C', body: '3' }, placement: { columnSpan: 4 } },
          ],
        },
        policy: TEST_POLICY,
        catalog: richCatalog,
        autoPackOrphans: true,
      },
    });
    expect(container.querySelector('[data-testid="surface-widget-k3"]')?.getAttribute('data-surface-span')).toBe('12');

    render(OpenUIDevtools, {
      props: {
        dsl: [
          'root = Surface("dev_sync", "Dev Sync", [], [c1])',
          'c1 = Callout("c1", "Hello", "Live canvas", "info", null, 6)',
        ].join('\n'),
        policy: TEST_POLICY,
        catalog: richCatalog,
        initialTab: 'live-edit',
      },
    });
    expect(screen.getByTestId('openui-devtools-live-edit')).toBeTruthy();
    await fireEvent.click(screen.getByTestId('openui-devtools-tab-telemetry'));
    expect(screen.getByTestId('openui-devtools-telemetry')).toBeTruthy();
  });
});
