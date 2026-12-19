import type { ResourceDefinition } from '@svadmin/core';
import { deriveAuthorizedSurfacePolicy } from '@svadmin/app/surface-policy';
import {
  applySurfaceDslPatch,
  buildCompactSurfaceDslMessages,
  parseSurfaceDslResilient,
  resolveParameterizedSurfaceSpec,
  sliceSurfaceContractForIntent,
  type SurfaceCatalog,
  type SurfaceDroppedWidget,
  type SurfaceParamBindingsSpec,
  type SurfaceParamValues,
  type SurfacePolicy,
  type SurfaceSpec,
} from '@svadmin/surface';
import type {
  SemanticClassNamesConfig,
  SemanticStylesConfig,
} from '@svadmin/ui/semantic-anatomy';

export interface ShowcaseSelectOption {
  value: string | number;
  label: string;
  group?: string;
  [key: string]: unknown;
}

export interface ShowcaseVirtualColumn {
  key: string;
  label: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  fixed?: 'left' | 'right';
}

export type SemanticThemePresetId = 'outline-accent' | 'pill-elevated' | 'dense-terminal';

export interface SemanticThemePresetMeta {
  readonly id: SemanticThemePresetId;
  readonly labelZh: string;
  readonly labelEn: string;
  readonly descZh: string;
  readonly descEn: string;
}

export const SEMANTIC_THEME_PRESETS: readonly SemanticThemePresetMeta[] = [
  {
    id: 'outline-accent',
    labelZh: '高对比线框态 (Outline Accent)',
    labelEn: 'Outline Accent',
    descZh: '根级 ConfigProvider 注入强描边槽位，危险态按钮由动态函数自动叠加警示虚线边框。',
    descEn: 'Root ConfigProvider injects accented borders; danger buttons dynamically gain dashed alert outlines.',
  },
  {
    id: 'pill-elevated',
    labelZh: '圆角胶囊悬浮态 (Pill Elevated)',
    labelEn: 'Pill Elevated',
    descZh: '触发器、按钮与多选标签统一切换为大圆角胶囊槽位并附加柔和浮层阴影。',
    descEn: 'Buttons, triggers, and multi-select tags adopt pill radii and elevated surface shadows.',
  },
  {
    id: 'dense-terminal',
    labelZh: '高密度等宽终端态 (Dense Terminal)',
    labelEn: 'Dense Terminal',
    descZh: '面向量化/运维高频巡检场景，为表格单元格、表头与标签统一注入等宽字体与紧凑字距。',
    descEn: 'Monospace typography and tight tracking across table headers, cells, triggers, and tags.',
  },
];

export const SHOWCASE_PARAM_BINDINGS: SurfaceParamBindingsSpec = {
  params: [
    {
      name: 'orderStatus',
      kind: 'enum',
      label: 'Order Status',
      defaultValue: '',
      options: ['', 'shipped', 'pending'],
    },
    {
      name: 'maxStock',
      kind: 'number',
      label: 'Max Stock <=',
      defaultValue: 200,
      min: 1,
      max: 500,
    },
    {
      name: 'productKeyword',
      kind: 'string',
      label: 'Product Keyword',
      defaultValue: '',
    },
    {
      name: 'sortField',
      kind: 'enum',
      label: 'Sort Products By',
      defaultValue: 'stock',
      options: ['stock', 'price'],
    },
    {
      name: 'sortOrder',
      kind: 'enum',
      label: 'Order',
      defaultValue: 'asc',
      options: ['asc', 'desc'],
    },
    {
      name: 'pageSize',
      kind: 'number',
      label: 'Page Size',
      defaultValue: 6,
      min: 1,
      max: 25,
    },
  ],
  filters: [
    {
      sourceId: 'orders',
      field: 'status',
      operator: 'eq',
      paramName: 'orderStatus',
    },
    {
      sourceId: 'products',
      field: 'stock',
      operator: 'lte',
      paramName: 'maxStock',
    },
    {
      sourceId: 'products',
      field: 'name',
      operator: 'contains',
      paramName: 'productKeyword',
    },
  ],
  sorts: [
    {
      sourceId: 'products',
      fieldParam: 'sortField',
      orderParam: 'sortOrder',
      defaultField: 'stock',
      defaultOrder: 'asc',
    },
  ],
  pageSizes: [
    {
      sourceId: 'products',
      paramName: 'pageSize',
    },
    {
      sourceId: 'orders',
      paramName: 'pageSize',
    },
  ],
};

export function createInitialShowcaseParams(): SurfaceParamValues {
  const initial: Record<string, string | number | boolean | null> = {};
  for (const param of SHOWCASE_PARAM_BINDINGS.params) {
    initial[param.name] = param.defaultValue;
  }
  return initial;
}

export async function deriveShowcaseSurfacePolicy(
  resources: readonly ResourceDefinition[],
): Promise<SurfacePolicy> {
  const derived = await deriveAuthorizedSurfacePolicy({
    resources,
    allowedResources: ['products', 'sales_orders', 'warehouses'],
    defaultMaxPageSize: 25,
  });
  const baseProducts = derived.policy.resources['products'];
  const baseOrders = derived.policy.resources['sales_orders'];
  const allowFromRead = (readFields: readonly string[] | undefined, candidates: readonly string[]): string[] => {
    const allowedSet = new Set(readFields ?? []);
    return candidates.filter((field) => allowedSet.has(field));
  };

  return {
    ...derived.policy,
    resources: {
      ...derived.policy.resources,
      ...(baseProducts
        ? {
            products: {
              ...baseProducts,
              filterFields: [
                ...new Set([
                  ...(baseProducts.filterFields ?? []),
                  ...allowFromRead(baseProducts.readFields, ['stock', 'name', 'price', 'sku']),
                ]),
              ],
              sortFields: [
                ...new Set([
                  ...(baseProducts.sortFields ?? []),
                  ...allowFromRead(baseProducts.readFields, ['stock', 'price', 'name']),
                ]),
              ],
            },
          }
        : {}),
      ...(baseOrders
        ? {
            sales_orders: {
              ...baseOrders,
              filterFields: [
                ...new Set([
                  ...(baseOrders.filterFields ?? []),
                  ...allowFromRead(baseOrders.readFields, ['status', 'customerName', 'orderNumber']),
                ]),
              ],
              sortFields: [
                ...new Set([
                  ...(baseOrders.sortFields ?? []),
                  ...allowFromRead(baseOrders.readFields, ['totalAmount', 'orderDate', 'status']),
                ]),
              ],
            },
          }
        : {}),
    },
  };
}

export function getShowcaseBaseDsl(injectBrokenWidget: boolean): string {
  const widgetRefs = injectBrokenWidget
    ? '[kpiProducts, kpiOrders, brokenSpark, chartStock, tableProducts, tableOrders]'
    : '[kpiProducts, kpiOrders, chartStock, tableProducts, tableOrders]';

  const lines = [
    `root = Surface("reactive-ops-lab", "Reactive Fulfillment & Inventory Canvas", [productsSrc, ordersSrc], ${widgetRefs}, "md")`,
    'productsSrc = Source({"id":"products","type":"resource-list","resource":"products","pageSize":6,"sorters":[{"field":"stock","order":"asc"}]})',
    'ordersSrc = Source({"id":"orders","type":"resource-list","resource":"sales_orders","pageSize":6,"sorters":[{"field":"totalAmount","order":"desc"}]})',
    'kpiProducts = Metric("kpi-products", {"label":"Matched SKUs","format":"number","description":"Authorized live SKU inventory count"}, {"sourceId":"products","pointer":"/total"}, 6)',
    'kpiOrders = Metric("kpi-orders", {"label":"Matched Sales Orders","format":"number","description":"Filtered fulfillment order count"}, {"sourceId":"orders","pointer":"/total"}, 6)',
  ];

  if (injectBrokenWidget) {
    lines.push(
      'brokenSpark = UnregisteredSparkline("bad-widget-slot", {"title":"Hallucinated Widget Call"}, {"sourceId":"products","pointer":"/items"}, 6)',
    );
  }

  lines.push(
    'chartStock = BarChart("chart-stock", {"title":"Filtered Stock Distribution","labelField":"name","valueField":"stock","showValues":true}, {"sourceId":"products","pointer":"/items"}, 12)',
    'tableProducts = ResourceTable("table-products", {"title":"Filtered Products (Local $params)","columns":[{"field":"sku","label":"SKU"},{"field":"name","label":"Product"},{"field":"price","label":"Price","format":"number"},{"field":"stock","label":"Stock","format":"number"}]}, {"sourceId":"products","pointer":"/items"}, 6)',
    'tableOrders = ResourceTable("table-orders", {"title":"Filtered Sales Orders (Local $params)","columns":[{"field":"orderNumber","label":"Order #"},{"field":"customerName","label":"Customer"},{"field":"status","label":"Status"},{"field":"totalAmount","label":"Total","format":"number"}]}, {"sourceId":"orders","pointer":"/items"}, 6)',
  );

  return lines.join('\n');
}

export const SHOWCASE_INCREMENTAL_PATCH_DSL = [
  'root = Surface("reactive-ops-lab", "Reactive Fulfillment & Inventory Canvas (Patched)", [src_products, src_orders, src_warehouses], [w_kpi_products, w_kpi_orders, w_kpi_warehouses, w_chart_stock, w_table_products, w_table_orders], "md")',
  'src_warehouses = Source({"id":"warehouses","type":"resource-list","resource":"warehouses","pageSize":5})',
  'w_kpi_warehouses = Metric("kpi-warehouses", {"label":"Active Warehouses (Patched)","format":"number","description":"Added incrementally via 5-line DSL patch"}, {"sourceId":"warehouses","pointer":"/total"}, 4)',
  'w_kpi_products = Metric("kpi-products", {"label":"Matched SKUs","format":"number","description":"Authorized live SKU inventory count"}, {"sourceId":"products","pointer":"/total"}, 4)',
  'w_kpi_orders = Metric("kpi-orders", {"label":"Matched Sales Orders","format":"number","description":"Filtered fulfillment order count"}, {"sourceId":"orders","pointer":"/total"}, 4)',
].join('\n');

export interface EvaluatedShowcaseSurface {
  readonly spec: SurfaceSpec | null;
  readonly droppedWidgets: readonly SurfaceDroppedWidget[];
  readonly errorMessage: string;
  readonly promptSavingsPct: number;
  readonly fullPromptChars: number;
  readonly slicedPromptChars: number;
}

export function evaluateShowcaseSurface(options: {
  readonly dsl: string;
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
  readonly paramValues: SurfaceParamValues;
  readonly applyPatch?: boolean;
}): EvaluatedShowcaseSurface {
  const { dsl, catalog, policy, paramValues, applyPatch = false } = options;

  const fullPrompt = buildCompactSurfaceDslMessages(
    'Show inventory stock levels and sales orders',
    catalog,
    policy,
  )[0]?.content ?? '';
  const sliced = sliceSurfaceContractForIntent({
    request: 'Show products stock table and bar chart',
    catalog,
    policy,
    maxResources: 2,
  });
  const slicedPrompt = buildCompactSurfaceDslMessages(
    'Show products stock table and bar chart',
    sliced.catalog,
    sliced.policy,
  )[0]?.content ?? '';
  const savings = fullPrompt.length > 0
    ? Math.max(0, Math.round(((fullPrompt.length - slicedPrompt.length) / fullPrompt.length) * 100))
    : 0;

  const parsed = parseSurfaceDslResilient(dsl, catalog, policy, {
    autoRepair: true,
    isolateWidgetErrors: true,
  });

  if (!parsed.ok || !parsed.preview) {
    return {
      spec: null,
      droppedWidgets: parsed.droppedWidgets,
      errorMessage: !parsed.ok ? parsed.error.message : 'No valid Surface preview generated',
      promptSavingsPct: savings,
      fullPromptChars: fullPrompt.length,
      slicedPromptChars: slicedPrompt.length,
    };
  }

  let activeSpec: SurfaceSpec = parsed.preview;
  if (applyPatch) {
    const patched = applySurfaceDslPatch(activeSpec, SHOWCASE_INCREMENTAL_PATCH_DSL, catalog, policy);
    if (patched.ok && patched.preview) {
      activeSpec = patched.preview;
    }
  }

  const parameterized = resolveParameterizedSurfaceSpec(
    activeSpec,
    SHOWCASE_PARAM_BINDINGS,
    paramValues,
    catalog,
    policy,
  );

  if (!parameterized.ok) {
    return {
      spec: activeSpec,
      droppedWidgets: parsed.droppedWidgets,
      errorMessage: parameterized.issues.map((i) => `${i.code}: ${i.message}`).join('; '),
      promptSavingsPct: savings,
      fullPromptChars: fullPrompt.length,
      slicedPromptChars: slicedPrompt.length,
    };
  }

  return {
    spec: parameterized.value,
    droppedWidgets: parsed.droppedWidgets,
    errorMessage: '',
    promptSavingsPct: savings,
    fullPromptChars: fullPrompt.length,
    slicedPromptChars: slicedPrompt.length,
  };
}

export interface WideTelemetryGridData {
  readonly columns: ShowcaseVirtualColumn[];
  readonly rows: Record<string, unknown>[];
}

const SERVICE_CLUSTERS = [
  'gateway-edge',
  'order-ledger',
  'inventory-sync',
  'risk-engine',
  'vector-index',
  'billing-worker',
  'realtime-hub',
  'audit-stream',
] as const;

const REGIONS = ['ap-northeast-1', 'us-east-1', 'eu-central-1', 'ap-southeast-1'] as const;

export function createWideTelemetryGrid(
  rowCount = 2000,
  metricColumnCount = 60,
): WideTelemetryGridData {
  const safeMetricCols = Math.max(16, Math.min(200, Math.trunc(metricColumnCount)));
  const safeRows = Math.max(10, Math.min(20000, Math.trunc(rowCount)));

  const columns: ShowcaseVirtualColumn[] = [
    { key: 'id', label: 'Node ID', width: '104px', fixed: 'left' },
    { key: 'service', label: 'Cluster', width: '148px', fixed: 'left', sortable: true },
  ];

  for (let c = 1; c <= safeMetricCols; c += 1) {
    const code = String(c).padStart(2, '0');
    columns.push({
      key: `m_${code}`,
      label: `P95 #${code} (ms)`,
      width: '118px',
      align: 'right',
      sortable: c <= 8,
    });
  }

  columns.push(
    { key: 'health', label: 'SLO State', width: '112px', fixed: 'right', sortable: true },
    { key: 'region', label: 'Region', width: '128px', fixed: 'right' },
  );

  const rows: Record<string, unknown>[] = [];
  for (let r = 0; r < safeRows; r += 1) {
    const service = SERVICE_CLUSTERS[r % SERVICE_CLUSTERS.length] ?? 'gateway-edge';
    const region = REGIONS[r % REGIONS.length] ?? 'ap-northeast-1';
    const degraded = r % 5 === 0;
    const record: Record<string, unknown> = {
      id: `NODE-${String(r + 1).padStart(4, '0')}`,
      service,
      health: degraded ? 'DEGRADED (2-line)' : 'HEALTHY',
      region,
    };
    for (let c = 1; c <= safeMetricCols; c += 1) {
      const code = String(c).padStart(2, '0');
      const latency = ((r * 17 + c * 13) % 180) + (degraded ? 95 : 12);
      record[`m_${code}`] = `${latency} ms`;
    }
    rows.push(record);
  }

  return { columns, rows };
}

export function buildSemanticPresetConfig(preset: SemanticThemePresetId): {
  readonly parentClassNames: SemanticClassNamesConfig;
  readonly parentStyles: SemanticStylesConfig;
  readonly childClassNames: SemanticClassNamesConfig;
  readonly childStyles: SemanticStylesConfig;
} {
  if (preset === 'pill-elevated') {
    return {
      parentClassNames: {
        Button: { root: 'lab-slot-pill-btn' },
        Select: { trigger: 'lab-slot-pill-trigger', tag: 'lab-slot-pill-tag' },
        Table: { root: 'lab-slot-elevated-table' },
      },
      parentStyles: {
        Button: { root: 'border-radius: 999px; box-shadow: var(--shadow-control, none)' },
        Select: {
          trigger: 'border-radius: 999px; padding-inline: 0.875rem',
          tag: 'border-radius: 999px; padding-inline: 0.625rem',
        },
        Table: {
          root: 'border-radius: 0.75rem',
          header: 'background: color-mix(in oklch, var(--primary) 8%, var(--muted))',
        },
      },
      childClassNames: {
        Button: ({ props }) => ({
          root: props['variant'] === 'destructive' ? 'lab-slot-danger-pulse' : 'lab-slot-primary-glow',
        }),
      },
      childStyles: {
        Button: ({ props }) => ({
          root: props['variant'] === 'destructive'
            ? 'letter-spacing: 0.02em; font-weight: 600'
            : 'font-weight: 500',
        }),
      },
    };
  }

  if (preset === 'dense-terminal') {
    return {
      parentClassNames: {
        Button: { root: 'lab-slot-terminal-btn' },
        Select: { trigger: 'lab-slot-terminal-trigger', option: 'lab-slot-terminal-opt' },
        Table: { headerCell: 'lab-slot-terminal-hcell', cell: 'lab-slot-terminal-cell' },
      },
      parentStyles: {
        Button: { root: 'font-family: var(--font-mono, monospace); border-radius: 2px; font-size: 12px' },
        Select: {
          trigger: 'font-family: var(--font-mono, monospace); border-radius: 2px; min-height: 28px',
          tag: 'font-family: var(--font-mono, monospace); border-radius: 2px',
          option: 'font-family: var(--font-mono, monospace)',
        },
        Table: {
          headerCell: 'font-family: var(--font-mono, monospace); text-transform: uppercase; letter-spacing: 0.04em',
          cell: 'font-family: var(--font-mono, monospace); font-variant-numeric: tabular-nums',
          footer: 'font-family: var(--font-mono, monospace)',
        },
      },
      childClassNames: {},
      childStyles: {
        Button: ({ props }) => (
          props['disabled']
            ? { restriction: 'border-inline-start: 2px solid var(--warning); padding-inline-start: 0.5rem' }
            : {}
        ),
      },
    };
  }

  return {
    parentClassNames: {
      Button: { root: 'lab-slot-outline-btn' },
      Select: { trigger: 'lab-slot-outline-trigger', tag: 'lab-slot-outline-tag' },
      Table: { root: 'lab-slot-outline-table', headerCell: 'lab-slot-outline-hcell' },
    },
    parentStyles: {
      Button: { root: 'border-width: 1.5px' },
      Select: {
        trigger: 'border-width: 1.5px; border-color: color-mix(in oklch, var(--primary) 42%, var(--border))',
        tag: 'background: color-mix(in oklch, var(--primary) 12%, var(--muted))',
      },
      Table: {
        root: 'border-width: 1.5px; border-color: color-mix(in oklch, var(--primary) 35%, var(--border))',
      },
    },
    childClassNames: {
      Button: ({ props }) => (
        props['variant'] === 'destructive' ? { root: 'lab-slot-danger-dashed' } : {}
      ),
    },
    childStyles: {
      Button: ({ props }) => (
        props['variant'] === 'destructive'
          ? { root: 'outline: 1px dashed var(--destructive); outline-offset: 2px' }
          : {}
      ),
    },
  };
}

export function loadRemoteSkuPage(
  pageIndex: number,
  pageSize = 20,
  totalCap = 100,
): { readonly items: ShowcaseSelectOption[]; readonly hasMore: boolean } {
  const start = Math.max(0, pageIndex) * pageSize;
  const end = Math.min(totalCap, start + pageSize);
  const items: ShowcaseSelectOption[] = [];
  for (let idx = start; idx < end; idx += 1) {
    const num = String(idx + 1).padStart(3, '0');
    const tier = idx % 3 === 0 ? 'Core Cluster' : idx % 3 === 1 ? 'Edge Cache' : 'Cold Archive';
    items.push({
      value: `SKU-CLOUD-${num}`,
      label: `SKU-CLOUD-${num} · ${tier} Unit`,
      group: tier,
    });
  }
  return {
    items,
    hasMore: end < totalCap,
  };
}
