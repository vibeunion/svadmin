import { Type } from 'typebox';
import { describe, expect, it } from 'vitest';
import {
  applySurfaceDslPatch,
  buildCompactSurfaceDslMessages,
  buildSurfaceDslMessages,
  createResilientSurfaceDslStream,
  createSurfaceParamController,
  parseSurfaceDsl,
  parseSurfaceDslResilient,
  sliceSurfaceContractForIntent,
  type SurfaceCatalog,
  type SurfaceParamBindingsSpec,
  type SurfacePolicy,
} from './index.js';

const testCatalog: SurfaceCatalog = {
  version: 'test-v1',
  widgets: [
    {
      type: 'metric-card',
      dataKind: 'scalar',
      description: 'Display a key total KPI metric',
      propsSchema: Type.Object(
        {
          title: Type.String({ minLength: 1 }),
          unit: Type.Optional(Type.String()),
        },
        { additionalProperties: false },
      ),
    },
    {
      type: 'data-table',
      dataKind: 'items',
      description: 'Render tabular rows for a resource list',
      propsSchema: Type.Object(
        {
          title: Type.String({ minLength: 1 }),
          columns: Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
        },
        { additionalProperties: false },
      ),
      getReferencedFields: (props) => (Array.isArray(props['columns']) ? (props['columns'] as string[]) : []),
    },
    {
      type: 'notice-banner',
      dataKind: 'none',
      description: 'Static operational note banner',
      propsSchema: Type.Object(
        {
          heading: Type.String({ minLength: 1 }),
        },
        { additionalProperties: false },
      ),
    },
  ],
};

const testPolicy: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'customer', 'status', 'amount'],
      filterFields: ['status', 'customer'],
      sortFields: ['amount', 'id'],
      allowGetOne: true,
      maxPageSize: 50,
    },
    customers: {
      readFields: ['id', 'name', 'tier'],
      filterFields: ['tier'],
      sortFields: ['name'],
    },
    invoices: {
      readFields: ['id', 'total', 'dueDate'],
      filterFields: ['dueDate'],
      sortFields: ['total'],
    },
  },
};

describe('@svadmin/surface ecosystem v2 capabilities', () => {
  it('executes local reactive $params filtering, sorting, and reset without LLM roundtrips while enforcing policy', () => {
    const parsed = parseSurfaceDsl(
      [
        'root = Surface("orders-dash", "Orders Overview", [s1], [w1, w2], "md")',
        's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":20})',
        'w1 = MetricCard("m1", {"title":"Total Orders"}, {"sourceId":"s1","pointer":"/total"}, 4)',
        'w2 = DataTable("t1", {"title":"Order Rows","columns":["id","customer","status"]}, {"sourceId":"s1","pointer":"/items"}, 8)',
      ].join('\n'),
      testCatalog,
      testPolicy,
    );
    expect(parsed.ok && parsed.action === 'propose' && parsed.preview !== null).toBe(true);
    if (!parsed.ok || parsed.action !== 'propose' || !parsed.preview) return;

    const bindings: SurfaceParamBindingsSpec = {
      params: [
        { name: 'status', kind: 'enum', defaultValue: '', options: ['', 'pending', 'approved'] },
        { name: 'searchCustomer', kind: 'string', defaultValue: '' },
        { name: 'sortDir', kind: 'enum', defaultValue: 'desc', options: ['asc', 'desc'] },
        { name: 'limit', kind: 'number', defaultValue: 20, min: 5, max: 50 },
      ],
      filters: [
        { sourceId: 's1', field: 'status', operator: 'eq', paramName: 'status' },
        { sourceId: 's1', field: 'customer', operator: 'contains', paramName: 'searchCustomer' },
      ],
      sorts: [
        { sourceId: 's1', defaultField: 'amount', orderParam: 'sortDir' },
      ],
      pageSizes: [
        { sourceId: 's1', paramName: 'limit' },
      ],
    };

    const events: string[][] = [];
    const controller = createSurfaceParamController({
      baseSpec: parsed.preview,
      bindings,
      catalog: testCatalog,
      policy: testPolicy,
      onResolvedChange: ({ affectedSourceIds }) => {
        events.push([...affectedSourceIds]);
      },
    });

    // 默认空字符串过滤项被自动省略
    const initialSource = controller.getSpec().dataSources[0];
    expect(initialSource?.type === 'resource-list' ? initialSource.filters : undefined).toBeUndefined();

    const step1 = controller.setParams({ status: 'pending', searchCustomer: 'Acme', limit: 35 });
    expect(step1.ok).toBe(true);
    const updatedSource = controller.getSpec().dataSources[0];
    expect(updatedSource?.type).toBe('resource-list');
    if (updatedSource?.type === 'resource-list') {
      expect(updatedSource.pageSize).toBe(35);
      expect(updatedSource.filters).toEqual([
        { field: 'status', operator: 'eq', value: 'pending' },
        { field: 'customer', operator: 'contains', value: 'Acme' },
      ]);
      expect(updatedSource.sorters).toEqual([{ field: 'amount', order: 'desc' }]);
    }
    expect(events).toEqual([['s1']]);

    // 非法枚举值被拒绝，不污染现有状态
    const invalidEnum = controller.setParam('status', 'hacked');
    expect(invalidEnum.ok).toBe(false);
    expect(controller.getParams()['status']).toBe('pending');

    // 重置恢复初始无过滤态
    const resetRes = controller.resetParams();
    expect(resetRes.ok).toBe(true);
    const resetSource = controller.getSpec().dataSources[0];
    if (resetSource?.type === 'resource-list') {
      expect(resetSource.filters).toBeUndefined();
      expect(resetSource.pageSize).toBe(20);
    }

    // 绑定未授权过滤字段必须失败关闭
    const baseSpec = parsed.preview;
    expect(() =>
      createSurfaceParamController({
        baseSpec,
        bindings: {
          params: [{ name: 'amount', kind: 'number', defaultValue: 100 }],
          filters: [{ sourceId: 's1', field: 'amount', operator: 'gt', paramName: 'amount' }],
        },
        catalog: testCatalog,
        policy: testPolicy,
      }),
    ).toThrow();
  });

  it('isolates non-security single-widget DSL errors while failing closed on policy or security violations', () => {
    const stream = createResilientSurfaceDslStream({
      catalog: testCatalog,
      policy: testPolicy,
    });
    stream.push('root = Surface("ops", "Ops Board", [s1], [w_good, w_bad_unknown, w_bad_props], "md");\n');
    stream.push('s1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":"999",})\n');
    stream.push('w_good = MetricCard("m_ok", {"title":"Active Orders", "className":"ignored",}, {"sourceId":"s1","pointer":"/total"}, "16")\n');
    stream.push('w_bad_unknown = HallucinatedChart("bad1", {"title":"Nope"}, null, 6)\n');
    stream.push('w_bad_props = NoticeBanner("bad2", {"wrongField":123}, null, 6)\n');

    const res = stream.finish();
    expect(res.ok).toBe(true);
    if (!res.ok || res.action !== 'propose' || !res.preview) return;
    expect(res.preview.widgets.map((w) => w.id)).toEqual(['m_ok']);
    expect(res.preview.widgets[0]?.placement?.columnSpan).toBe(12);
    expect((res.preview.dataSources[0] as { pageSize?: number }).pageSize).toBe(50);
    expect(res.droppedWidgets.map((d) => d.ref)).toEqual(['w_bad_unknown', 'w_bad_props']);
    expect(res.repairs.length).toBeGreaterThanOrEqual(3);

    // 越权字段读取（field_denied）必须整树失败关闭，绝不降级放行
    const forbiddenFieldRes = parseSurfaceDslResilient(
      [
        'root = Surface("leak", "Leak Attempt", [s1], [w_ok, w_secret])',
        's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":10})',
        'w_ok = MetricCard("m1", {"title":"Count"}, {"sourceId":"s1","pointer":"/total"}, 6)',
        'w_secret = DataTable("t_secret", {"title":"Orders","columns":["id","secretMargin"]}, {"sourceId":"s1","pointer":"/items"}, 6)',
      ].join('\n'),
      testCatalog,
      testPolicy,
    );
    expect(forbiddenFieldRes.ok).toBe(false);

    // 危险属性注入（innerHTML / href）必须整树失败关闭
    const xssAttempt = parseSurfaceDslResilient(
      [
        'root = Surface("xss", "XSS Attempt", [], [w_xss])',
        'w_xss = NoticeBanner("n1", {"heading":"Hi","innerHTML":"<img onerror=1>"}, null, 12)',
      ].join('\n'),
      testCatalog,
      testPolicy,
    );
    expect(xssAttempt.ok).toBe(false);
  });

  it('applies multi-turn line-level incremental DSL patches without re-emitting unchanged sources or widgets', () => {
    const turn1 = parseSurfaceDsl(
      [
        'root = Surface("sales", "Sales", [src_s1], [w_m1], "md")',
        'src_s1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":10})',
        'w_m1 = MetricCard("m1", {"title":"Order Count"}, {"sourceId":"s1","pointer":"/total"}, 4)',
      ].join('\n'),
      testCatalog,
      testPolicy,
    );
    expect(turn1.ok && turn1.action === 'propose' && turn1.preview !== null).toBe(true);
    if (!turn1.ok || turn1.action !== 'propose' || !turn1.preview) return;

    // 第 2 轮：模型仅输出 2 行增量补丁（更新 root 引用并新增表格）
    const turn2 = applySurfaceDslPatch(
      turn1.preview,
      [
        'root = Surface("sales", "Sales & Details", [src_s1], [w_m1, w_table], "md")',
        'w_table = DataTable("t1", {"title":"Order List","columns":["id","customer","amount"]}, {"sourceId":"s1","pointer":"/items"}, 8)',
      ].join('\n'),
      testCatalog,
      testPolicy,
    );

    expect(turn2.ok).toBe(true);
    if (!turn2.ok || turn2.action !== 'propose' || !turn2.preview) return;
    expect(turn2.preview.title).toBe('Sales & Details');
    expect(turn2.preview.widgets.map((w) => w.id)).toEqual(['m1', 't1']);
  });

  it('slices catalog/policy by user intent and generates compact prompts with significantly fewer characters', () => {
    const sliced = sliceSurfaceContractForIntent({
      request: 'Show customer tier breakdown table',
      catalog: testCatalog,
      policy: testPolicy,
      activeResource: 'customers',
      maxResources: 1,
      maxWidgets: 2,
    });
    expect(sliced.selectedResources).toEqual(['customers']);
    expect(sliced.selectedWidgets.length).toBe(2);

    const verbosePrompt = buildSurfaceDslMessages('Show orders KPI and table', testCatalog, testPolicy)[0]?.content ?? '';
    const compactPrompt = buildCompactSurfaceDslMessages('Show orders KPI and table', testCatalog, testPolicy)[0]?.content ?? '';
    expect(compactPrompt.length).toBeLessThan(verbosePrompt.length * 0.72);
  });
});
