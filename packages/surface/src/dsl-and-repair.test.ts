import { describe, expect, it } from 'vitest';
import { defaultSurfaceDefinitions } from './builtin-definitions.js';
import {
  SURFACE_DSL_VERSION,
  buildSurfaceDslMessages,
  createSurfaceDslStream,
  formatSurfaceDsl,
  parseSurfaceDsl,
  splitSurfaceDslText,
} from './dsl.js';
import { repairSurfaceProposal } from './repair.js';
import type { SurfaceCatalog, SurfacePolicy } from './types.js';

const catalog: SurfaceCatalog = defaultSurfaceDefinitions;

const policy: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'customer', 'amount', 'status'],
      filterFields: ['status'],
      sortFields: ['amount', 'id'],
      allowGetOne: true,
      maxPageSize: 25,
    },
  },
};

describe('surface-dsl/v1 progressive streaming & roundtrip', () => {
  it('streams progressive previews with pending skeleton slots before forward references resolve', () => {
    const stream = createSurfaceDslStream({ catalog, policy });

    // 第 1 步：首行 root 先到达，两个组件均为未决插槽
    const step1 = stream.push(
      'root = Surface("orders-board", "Orders Overview", [ordersSrc], [kpiTotal, ordersTable], "md")\n',
    );
    expect(step1.ok).toBe(true);
    if (step1.ok && step1.action === 'propose') {
      expect(step1.complete).toBe(false);
      expect(step1.preview?.widgets).toEqual([]);
      expect(step1.unresolvedSources).toEqual(['ordersSrc']);
      expect(step1.pendingWidgets).toEqual([
        { id: 'kpiTotal', slotIndex: 0 },
        { id: 'ordersTable', slotIndex: 1 },
      ]);
    }

    // 第 2 步：组件先于 Source 到达，保留其 columnSpan 且等待 orders 数据源
    const step2 = stream.push(
      'kpiTotal = Metric("kpi-total", {"label":"Total Orders","format":"number"}, {"sourceId":"orders","pointer":"/total"}, 4)\n',
    );
    expect(step2.ok).toBe(true);
    if (step2.ok && step2.action === 'propose') {
      expect(step2.preview?.widgets).toEqual([]);
      expect(step2.pendingWidgets[0]).toEqual({
        id: 'kpi-total',
        slotIndex: 0,
        columnSpan: 4,
        waitingForSourceId: 'orders',
      });
    }

    // 第 3 步：Source 到达，kpiTotal 立即进入已校验的 preview，ordersTable 仍处于骨架等待态
    const step3 = stream.push(
      'ordersSrc = Source({"id":"orders","type":"resource-list","resource":"orders","pageSize":10})\n',
    );
    expect(step3.ok).toBe(true);
    if (step3.ok && step3.action === 'propose') {
      expect(step3.preview?.widgets).toHaveLength(1);
      expect(step3.preview?.widgets[0]?.id).toBe('kpi-total');
      expect(step3.pendingWidgets).toEqual([{ id: 'ordersTable', slotIndex: 1 }]);
    }

    // 第 4 步：最后一个组件分片到达并结束流
    stream.push(
      'ordersTable = ResourceTable("orders-table", {"title":"Recent Orders","columns":[{"field":"id","label":"ID"},{"field":"customer","label":"Customer"},{"field":"amount","label":"Amount","format":"number"}]}, {"sourceId":"orders","pointer":"/items"}, 8)',
    );
    const final = stream.finish();
    expect(final.ok).toBe(true);
    if (final.ok && final.action === 'propose' && final.preview) {
      expect(final.complete).toBe(true);
      expect(final.pendingWidgets).toEqual([]);
      expect(final.preview.widgets.map((w) => w.id)).toEqual(['kpi-total', 'orders-table']);

      // 验证 formatSurfaceDsl 双向序列化闭环
      const formatted = formatSurfaceDsl(final.preview, catalog, policy);
      expect(formatted.startsWith('root = Surface(')).toBe(true);
      const reparsed = parseSurfaceDsl(formatted, catalog, policy);
      expect(reparsed.ok).toBe(true);
      if (reparsed.ok && reparsed.action === 'propose') {
        expect(reparsed.preview).toEqual(final.preview);
      }
    }
  });

  it('supports structured CannotFulfill responses and rejects orphaned or policy-violating statements', () => {
    const refusal = parseSurfaceDsl(
      'root = CannotFulfill("insufficient_permissions", "Payroll resource is restricted.")',
      catalog,
      policy,
    );
    expect(refusal.ok).toBe(true);
    if (refusal.ok && refusal.action === 'cannot-fulfill') {
      expect(refusal.response.reason).toBe('insufficient_permissions');
    }

    // 未授权字段必须被 validateSurfaceSpec 拒绝
    const forbiddenField = parseSurfaceDsl(
      [
        'root = Surface("bad", "Bad", [s], [w])',
        's = Source({"id":"orders","type":"resource-list","resource":"orders","pageSize":5})',
        'w = BarChart("c1", {"title":"Secret","labelField":"customer","valueField":"secretMargin"}, {"sourceId":"orders","pointer":"/items"}, 12)',
      ].join('\n'),
      catalog,
      policy,
    );
    expect(forbiddenField.ok).toBe(false);
    if (!forbiddenField.ok) {
      expect(forbiddenField.error.code).toBe('invalid_surface');
      expect(forbiddenField.error.issues.some((i) => i.code === 'field_denied')).toBe(true);
    }

    // 孤立未引用声明在 finish() 时失败关闭
    const orphan = parseSurfaceDsl(
      [
        'root = Surface("s1", "S1", [s], [])',
        's = Source({"id":"orders","type":"resource-list","resource":"orders","pageSize":5})',
        'extra = Metric("m1", {"label":"Orphan"}, {"sourceId":"orders","pointer":"/total"}, 3)',
      ].join('\n'),
      catalog,
      policy,
    );
    expect(orphan.ok).toBe(false);
  });

  it('builds compact DSL prompts and splits streaming surface-dsl chat fences', () => {
    const messages = buildSurfaceDslMessages('Show order metrics', catalog, policy, {
      presentation: 'chat',
      resourceContext: '- orders: status=["paid","pending"]',
    });
    expect(messages).toHaveLength(2);
    expect(messages[0]?.content).toContain(SURFACE_DSL_VERSION);
    expect(messages[0]?.content).toContain('Resource dictionary:');

    const streamingSegments = splitSurfaceDslText(
      'Here is your dashboard:\n```surface-dsl\nroot = Surface("o", "Orders", [], [])\n',
      { streaming: true },
    );
    expect(streamingSegments).toEqual([
      { kind: 'text', text: 'Here is your dashboard:\n' },
      { kind: 'surface-dsl', dsl: 'root = Surface("o", "Orders", [], [])\n', complete: false },
    ]);
  });
});

describe('repairSurfaceProposal deterministic local repair', () => {
  it('repairs bare spec, trailing commas, wrong catalogVersion, string bounds, and presentation noise', () => {
    const noisyOutput = `Sure! Here is the JSON:
\`\`\`surface
{
  "surfaceId": "orders-kpi",
  "title": "Orders KPI",
  "catalogVersion": "hallucinated/v99",
  "className": "tailwind-noise",
  "dataSources": [
    {
      "id": "orders",
      "type": "resource-list",
      "resource": "orders",
      "pageSize": "999",
    },
  ],
  "widgets": [
    {
      "id": "total",
      "type": "metric",
      "style": "color:red",
      "props": {
        "label": "Orders",
        "format": "number",
        "className": "bad-prop",
      },
      "binding": { "sourceId": "orders", "pointer": "/total" },
      "placement": { "columnSpan": "16" },
    },
  ],
}
\`\`\`
`;

    const repaired = repairSurfaceProposal(noisyOutput, catalog, policy);
    expect(repaired.ok).toBe(true);
    expect(repaired.repaired).toBe(true);
    if (repaired.ok && repaired.value.action === 'propose') {
      expect(repaired.value.spec.catalogVersion).toBe(catalog.version);
      expect(repaired.value.spec.layout).toEqual({ type: 'grid', columns: 12, gap: 'md' });
      expect(repaired.value.spec.dataSources[0]).toMatchObject({ pageSize: 25 });
      expect(repaired.value.spec.widgets[0]?.placement?.columnSpan).toBe(12);
      expect(repaired.repairs.map((r) => r.code)).toContain('stripped_trailing_commas');
      expect(repaired.repairs.map((r) => r.code)).toContain('wrapped_bare_surface_spec');
      expect(repaired.repairs.map((r) => r.code)).toContain('clamped_numeric_bound');
      expect(repaired.repairs.map((r) => r.code)).toContain('stripped_presentation_noise');
    }
  });

  it('never bypasses resource or field authorization during repair', () => {
    const unauthorized = JSON.stringify({
      surfaceId: 'denied',
      title: 'Denied',
      dataSources: [{ id: 's1', type: 'resource-list', resource: 'payroll', pageSize: 10 }],
      widgets: [],
    });
    const res = repairSurfaceProposal(unauthorized, catalog, policy);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.issues.some((i) => i.code === 'resource_denied')).toBe(true);
    }
  });
});
