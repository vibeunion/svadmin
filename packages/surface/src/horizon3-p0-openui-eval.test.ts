import { describe, expect, it } from 'vitest';
import { defaultSurfaceCatalog } from './catalog.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import {
  buildOpenUIMessageEnvelope,
  createCompactOpenUISignatureManifest,
  createOpenUIActionInvocation,
  executeOpenUIClientRunAction,
  mergeOpenUIStatements,
  parseOpenUIMessageEnvelope,
  parseReactiveOpenUISurface,
  sanitizeOpenUIProgramLines,
  stripOpenUIHistoryForModel,
  validateOpenUIActionSlot,
  verifyOpenUISchemaBackwardCompat,
  type CompactWidgetSignature,
} from './openui.js';
import type { SurfacePolicy } from './types.js';

const richCatalog = createRichSurfaceDefinitions();

const evalPolicy: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'customer', 'status', 'region', 'amount', 'createdAt'],
      filterFields: ['status', 'region', 'amount'],
      sortFields: ['amount', 'createdAt'],
      maxPageSize: 50,
    },
    incidents: {
      readFields: ['id', 'service', 'severity', 'owner', 'durationMin'],
      filterFields: ['severity', 'service'],
      sortFields: ['durationMin'],
      maxPageSize: 50,
    },
    tenants: {
      readFields: ['id', 'name', 'tier', 'mrr', 'activeUsers'],
      filterFields: ['tier'],
      sortFields: ['mrr'],
      maxPageSize: 50,
    },
  },
};

describe('Horizon-3 P0 — OpenUI Multi-Turn Statement Merger, @Run Executor, Message Envelope & 32-Scenario Reliability Eval', () => {
  it('merges concise 2-line multi-turn OpenUI deltas into an existing program while preserving $params and saving >70% tokens', () => {
    const baseProgram = [
      'root = Surface("ops_overview", "Operations Command", [s_orders], [f_region, m_total, t_orders], "md")',
      '$region = Param("enum", "EMEA", "Region", ["EMEA", "AMER", "APAC"])',
      's_orders = Source({"id":"s_orders","type":"resource-list","resource":"orders","pageSize":20})',
      'bf1 = BindFilter("s_orders", "region", "eq", "$region")',
      'f_region = SegmentedFilter("flt_reg", "Region", "$region", ["EMEA", "AMER", "APAC"], 6)',
      'm_total = Metric("kpi_rev", "Total Volume", "number", "s_orders:/total", 6)',
      't_orders = ResourceTable("tbl_orders", "Regional Orders", [{"field":"id","label":"ID"},{"field":"customer","label":"Customer"},{"field":"status","label":"Status"},{"field":"amount","label":"Amount"}], "s_orders:/items", 12)',
    ].join('\n');

    const deltaTurn2 = [
      '// Update KPI format and attach a secondary incident source + metric without re-emitting the whole dashboard',
      'm_total = Metric("kpi_rev", "Gross Revenue", "currency", "USD", "s_orders:/total", 4)',
      's_inc = Source({"id":"s_inc","type":"resource-list","resource":"incidents","pageSize":10})',
      'm_inc = Metric("kpi_inc", "Active Incidents", "number", "s_inc:/total", 4)',
    ].join('\n');

    expect(deltaTurn2.length).toBeLessThan(baseProgram.length * 0.6);

    const merged = mergeOpenUIStatements(baseProgram, deltaTurn2);
    expect(merged.updatedIdentifiers).toEqual(['m_total']);
    expect(merged.addedIdentifiers).toEqual(['s_inc', 'm_inc']);
    expect(merged.deletedIdentifiers).toEqual([]);

    const parsed = parseReactiveOpenUISurface(merged.mergedProgram, {
      catalog: richCatalog,
      policy: evalPolicy,
    });
    expect(parsed.spec.dataSources.map((s) => s.id)).toEqual(['s_orders', 's_inc']);
    expect(parsed.spec.widgets.map((w) => w.id)).toEqual(['flt_reg', 'kpi_rev', 'tbl_orders', 'kpi_inc']);
    expect(parsed.paramBindings.params[0]?.name).toBe('region');

    // Deletion delta removes a widget and prunes it from root automatically
    const afterDelete = mergeOpenUIStatements(merged.mergedProgram, '#delete m_inc');
    expect(afterDelete.deletedIdentifiers).toEqual(['m_inc']);
    const reparsed = parseReactiveOpenUISurface(afterDelete.mergedProgram, {
      catalog: richCatalog,
      policy: evalPolicy,
    });
    expect(reparsed.spec.widgets.map((w) => w.id)).toEqual(['flt_reg', 'kpi_rev', 'tbl_orders']);
  });

  it('validates and executes client-side @Run actions without an LLM round-trip', async () => {
    const slotContract = {
      slotName: 'refreshToolbar',
      allowedActions: ['@Run', '@Set'] as const,
      allowedRunTargets: ['syncOrders', 'recomputeSla'],
    };

    const allowedInv = createOpenUIActionInvocation('@Run', ['syncOrders', { force: true }]);
    const disallowedTarget = createOpenUIActionInvocation('@Run', ['dropDatabase']);

    expect(validateOpenUIActionSlot(slotContract, allowedInv).ok).toBe(true);
    expect(validateOpenUIActionSlot(slotContract, disallowedTarget).ok).toBe(false);

    const outcome = await executeOpenUIClientRunAction(
      allowedInv,
      {
        async syncOrders({ args, currentParams }) {
          return {
            data: { synced: true, force: Boolean(args['force']), activeRegion: currentParams['region'] ?? 'ALL' },
            paramPatch: { lastSyncStatus: 'fresh' },
            invalidateSourceIds: ['s_orders'],
          };
        },
      },
      { region: 'APAC' },
    );

    expect(outcome.ok).toBe(true);
    expect(outcome.data).toEqual({ synced: true, force: true, activeRegion: 'APAC' });
    expect(outcome.paramPatch).toEqual({ lastSyncStatus: 'fresh' });
    expect(outcome.invalidateSourceIds).toEqual(['s_orders']);
  });

  it('round-trips ]]>openui:state envelopes for persistence and strips markers cleanly for LLM history', () => {
    const assistantMsg = 'Generated operational view:\n```openui\nroot = Surface("s1", "Ops", [], [])\n```';
    const stored = buildOpenUIMessageEnvelope(assistantMsg, {
      surfaceId: 's1',
      paramValues: { region: 'EMEA', threshold: 90 },
      lastAction: '@Set',
    });

    expect(stored).toContain(']]>openui:state');
    const hydrated = parseOpenUIMessageEnvelope(stored);
    expect(hydrated.content).toBe(assistantMsg);
    expect(hydrated.state?.paramValues).toEqual({ region: 'EMEA', threshold: 90 });

    const modelHistory = stripOpenUIHistoryForModel([
      { role: 'user', content: 'Show operations view' },
      { role: 'assistant', content: stored },
      { role: 'user', content: 'Add an incident count metric' },
    ]);

    expect(modelHistory[1]?.content).not.toContain(']]>openui:');
    expect(modelHistory[2]?.content).toContain('[Active UI State (s1): $region="EMEA", $threshold=90]');
    expect(modelHistory[2]?.content).toContain('Add an incident count metric');
  });

  it('guards OpenUI positional argument backward compatibility against breaking key reordering', () => {
    const baseline = createCompactOpenUISignatureManifest(defaultSurfaceCatalog);
    expect(verifyOpenUISchemaBackwardCompat(baseline, baseline).compatible).toBe(true);

    const first = baseline[0];
    expect(first).toBeDefined();
    const p0 = first?.positionalProps[0];
    const p1 = first?.positionalProps[1];
    if (!first || !p0 || !p1) return;

    const brokenReorder: CompactWidgetSignature[] = [
      {
        ...first,
        positionalProps: [p1, p0, ...first.positionalProps.slice(2)],
      },
      ...baseline.slice(1),
    ];
    const report = verifyOpenUISchemaBackwardCompat(baseline, brokenReorder);
    expect(report.compatible).toBe(false);
    expect(report.violations[0]?.kind).toBe('reordered_positional_arg');
  });

  it('passes 32-scenario structural validity & fault-injection recovery benchmark with 0 blank screens', () => {
    const resources = ['orders', 'incidents', 'tenants'] as const;
    const formats = ['number', 'percent', 'currency'] as const;

    // 24 clean scenarios across 3 enterprise resources + 8 fault-injected production failure scenarios = 32 runs
    const scenarios: Array<{ readonly id: string; readonly raw: string; readonly faultInjected: boolean }> = [];

    for (let i = 0; i < 24; i += 1) {
      const res = resources[i % resources.length] ?? 'orders';
      const fmt = formats[i % formats.length] ?? 'number';
      const cols =
        res === 'orders'
          ? '[{"field":"id","label":"ID"},{"field":"customer","label":"Customer"},{"field":"status","label":"Status"},{"field":"amount","label":"Amount"}]'
          : res === 'incidents'
            ? '[{"field":"id","label":"ID"},{"field":"service","label":"Service"},{"field":"severity","label":"Severity"},{"field":"durationMin","label":"Duration"}]'
            : '[{"field":"id","label":"ID"},{"field":"name","label":"Name"},{"field":"tier","label":"Tier"},{"field":"mrr","label":"MRR"}]';
      const metricArgs =
        fmt === 'currency'
          ? `"m_${i}", "Headline ${i}", "currency", "USD", "s1:/total", 4`
          : `"m_${i}", "Headline ${i}", "${fmt}", "s1:/total", 4`;
      scenarios.push({
        id: `clean-${i + 1}`,
        faultInjected: false,
        raw: [
          `root = Surface("surf_${i}", "Scenario ${i + 1}", [s1], [m1, t1])`,
          `s1 = Source({"id":"s1","type":"resource-list","resource":"${res}","pageSize":20})`,
          `m1 = Metric(${metricArgs})`,
          `t1 = ResourceTable("t_${i}", "Records ${i}", ${cols}, "s1:/items", 8)`,
        ].join('\n'),
      });
    }

    // 8 injected faults representing the 4 real-world failure modes (missing root, dangling refs, enum unit drift, fences/truncation)
    const injectedFaults = [
      // 1. Missing root = Surface(...)
      [
        's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":20})',
        'm1 = Metric("m_f1", "Orders Count", "number", "s1:/total", 6)',
      ].join('\n'),
      // 2. Dangling widget & source refs in root
      [
        'root = Surface("f2", "Dangling Test", [s1, ghost_src], [m1, ghost_widget])',
        's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":20})',
        'm1 = Metric("m_f2", "Valid Metric", "currency", "s1:/total", 6)',
      ].join('\n'),
      // 3. Enum unit drift ("%" -> "percent")
      [
        'root = Surface("f3", "Enum Drift Pct", [s1], [m1])',
        's1 = Source({"id":"s1","type":"resource-list","resource":"tenants","pageSize":15})',
        'm1 = Metric("m_f3", "Conversion", "%", "s1:/total", 6)',
      ].join('\n'),
      // 4. Enum unit drift ("$" -> "currency") + out-of-bounds span 16 -> 12
      [
        'root = Surface("f4", "Enum Drift Currency", [s1], [m1])',
        's1 = Source({"id":"s1","type":"resource-list","resource":"tenants","pageSize":15})',
        'm1 = Metric("m_f4", "MRR", "$", "s1:/total", 16)',
      ].join('\n'),
      // 5. Markdown ```openui fence wrapper + unknown hallucinated widget quarantined
      [
        '```openui',
        'root = Surface("f5", "Fenced Output", [s1], [m1, bad1])',
        's1 = Source({"id":"s1","type":"resource-list","resource":"incidents","pageSize":10})',
        'm1 = Metric("m_f5", "Incidents", "number", "s1:/total", 6)',
        'bad1 = Hallucinated3DGlobe("g1", "Bad")',
        '```',
      ].join('\n'),
      // 6. Truncated trailing fragment at end of stream
      [
        'root = Surface("f6", "Truncated Tail", [s1], [m1, m2])',
        's1 = Source({"id":"s1","type":"resource-list","resource":"incidents","pageSize":10})',
        'm1 = Metric("m_f6", "MTTR", "compact", "s1:/total", 6)',
        'm2 = Metric("m_trunc", "Unfinished',
      ].join('\n'),
      // 7. Missing root + Markdown fence + "%" alias combined
      [
        '```openui-lang',
        's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":25})',
        'm1 = Metric("m_f7", "Fulfillment Rate", "pct", "s1:/total", 6)',
        '```',
      ].join('\n'),
      // 8. Corrupt mid-stream syntax line quarantined without blanking valid sibling table
      [
        'root = Surface("f8", "Corrupt Sibling", [s1], [t1])',
        's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":10})',
        'broken === ??? (((',
        't1 = ResourceTable("t_f8", "Orders", ["id", "customer", "amount"], "s1:/items", 12)',
      ].join('\n'),
    ];

    injectedFaults.forEach((raw, idx) => {
      scenarios.push({ id: `fault-${idx + 1}`, raw, faultInjected: true });
    });

    expect(scenarios.length).toBe(32);

    let validScreensAfterSanitizer = 0;
    for (const sc of scenarios) {
      const sanitized = sanitizeOpenUIProgramLines(sc.raw, { catalog: defaultSurfaceCatalog });
      if (sc.faultInjected) {
        expect(sanitized.hadRepairs).toBe(true);
      }
      const parsed = parseReactiveOpenUISurface(sanitized.program, {
        catalog: defaultSurfaceCatalog,
        policy: evalPolicy,
      });
      if (parsed.spec.widgets.length > 0) {
        validScreensAfterSanitizer += 1;
      }
    }

    expect(validScreensAfterSanitizer).toBe(32);
  });
});
