import type { AccessControlProvider, DataProvider, ResourceDefinition } from '@svadmin/core';
import {
  buildAuthorizedSurfaceContextPrompt,
  deriveAuthorizedSurfacePolicy,
  type AuthorizedSurfacePolicyResult,
} from '@svadmin/app/surface-policy';
import {
  buildSelfHealingReport,
  captureGenerativeUIIssues,
  captureGenerativeUIRepairs,
  createDevtoolsCollector,
  type DevtoolsCollector,
  type DevtoolsDiagnostic,
  type SelfHealingReport,
} from '@svadmin/devtools';
import {
  buildSurfaceDslMessages,
  createSurfaceDslStream,
  repairSurfaceProposal,
  type SurfaceCatalog,
  type SurfacePendingWidget,
  type SurfacePolicy,
  type SurfaceRepairAction,
  type SurfaceSpec,
} from '@svadmin/surface';
import { createAdminSurfaceActionBridge } from '@svadmin/ai-elements/contracts';

export type WorkbenchRoleId = 'ops_manager' | 'warehouse_auditor';

export type WorkbenchPresetId = 'progressive_dsl' | 'noisy_json_repair' | 'unauthorized_probe';

export interface WorkbenchRoleOption {
  readonly id: WorkbenchRoleId;
  readonly labelZh: string;
  readonly labelEn: string;
  readonly summaryZh: string;
  readonly summaryEn: string;
}

export const WORKBENCH_ROLES: readonly WorkbenchRoleOption[] = [
  {
    id: 'ops_manager',
    labelZh: '运营主管 (ops_manager)',
    labelEn: 'Operations Manager (ops_manager)',
    summaryZh: '可读商品与销售订单，用户表屏蔽 email 隐私列，禁止访问权限矩阵表',
    summaryEn: 'Reads products & sales_orders, masks users.email PII, denies permissions table',
  },
  {
    id: 'warehouse_auditor',
    labelZh: '仓务审计员 (warehouse_auditor)',
    labelEn: 'Warehouse Auditor (warehouse_auditor)',
    summaryZh: '仅允许只读商品库存列表（单页上限 12 条，禁止单条详情与销售订单）',
    summaryEn: 'Read-only access to products list only (maxPageSize 12, denies getOne & sales_orders)',
  },
];

export const WORKBENCH_TARGET_RESOURCES = [
  'products',
  'sales_orders',
  'users',
  'permissions',
] as const;

/** 构造演示角色的 AccessControlProvider，用于驱动 `deriveAuthorizedSurfacePolicy`。 */
export function createWorkbenchAccessControl(role: WorkbenchRoleId): AccessControlProvider {
  return {
    async can({ resource, action, params }) {
      if (resource === 'permissions') {
        return { can: false, reason: 'Security policy matrix is restricted to security_admin' };
      }
      if (role === 'warehouse_auditor') {
        if (resource !== 'products') {
          return { can: false, reason: `Role warehouse_auditor cannot access ${resource}` };
        }
        if (action === 'show') {
          return { can: false, reason: 'Auditor role is restricted to aggregate list views' };
        }
        return { can: true };
      }
      // ops_manager: 允许 products / sales_orders / users，但屏蔽 users.email 字段级隐私
      if (resource === 'users' && action === 'field' && params?.['field'] === 'email') {
        return { can: false, reason: 'Employee email PII is masked for operations role' };
      }
      return { can: true };
    },
  };
}

/** 根据角色与当前应用资源定义实时派生受控 `SurfacePolicy` 与模型资源字典提示词。 */
export async function resolveWorkbenchPolicyContext(
  resources: readonly ResourceDefinition[],
  role: WorkbenchRoleId,
): Promise<{
  readonly authorized: AuthorizedSurfacePolicyResult;
  readonly policy: SurfacePolicy;
  readonly contextPrompt: string;
}> {
  const ac = createWorkbenchAccessControl(role);
  const authorized = await deriveAuthorizedSurfacePolicy({
    resources,
    accessControlProvider: ac,
    allowedResources: WORKBENCH_TARGET_RESOURCES,
    checkFieldPermissions: true,
    defaultMaxPageSize: role === 'warehouse_auditor' ? 12 : 25,
  });
  const contextPrompt = buildAuthorizedSurfaceContextPrompt({
    authorized,
    notes: [
      role === 'warehouse_auditor'
        ? 'Auditor scope: inventory stock inspection only.'
        : 'Operations scope: combine inventory stock levels with active sales orders.',
    ],
  });
  return {
    authorized,
    policy: authorized.policy,
    contextPrompt,
  };
}

/** 预设 1：自顶向下按行流式 `surface-dsl/v1` 脚本（首行即声明 4 个前向引用插槽）。 */
export function getProgressiveDslLines(role: WorkbenchRoleId): readonly string[] {
  if (role === 'warehouse_auditor') {
    return [
      'root = Surface("auditor-stock", "Warehouse Stock Audit", [productsSrc], [kpiSkuCount, chartStock, tableProducts], "md")',
      'productsSrc = Source({"id":"products","type":"resource-list","resource":"products","pageSize":8,"sorters":[{"field":"stock","order":"asc"}]})',
      'kpiSkuCount = Metric("kpi-skus", {"label":"Audited SKUs","format":"number","description":"Scoped to warehouse_auditor policy"}, {"sourceId":"products","pointer":"/total"}, 4)',
      'chartStock = BarChart("chart-stock", {"title":"Lowest Stock Levels","labelField":"name","valueField":"stock","showValues":true}, {"sourceId":"products","pointer":"/items"}, 8)',
      'tableProducts = ResourceTable("table-products", {"title":"Inventory Ledger","columns":[{"field":"sku","label":"SKU"},{"field":"name","label":"Product"},{"field":"stock","label":"Stock","format":"number"},{"field":"minStock","label":"Min Stock","format":"number"}]}, {"sourceId":"products","pointer":"/items"}, 12)',
    ];
  }
  return [
    'root = Surface("ops-command", "Operations Fulfillment Workbench", [productsSrc, ordersSrc], [kpiProducts, kpiOrders, chartStock, tableOrders], "md")',
    'productsSrc = Source({"id":"products","type":"resource-list","resource":"products","pageSize":6,"sorters":[{"field":"stock","order":"asc"}]})',
    'kpiProducts = Metric("kpi-products", {"label":"Catalog SKUs","format":"number"}, {"sourceId":"products","pointer":"/total"}, 6)',
    'ordersSrc = Source({"id":"orders","type":"resource-list","resource":"sales_orders","pageSize":6,"sorters":[{"field":"totalAmount","order":"desc"}]})',
    'kpiOrders = Metric("kpi-orders", {"label":"Active Sales Orders","format":"number"}, {"sourceId":"orders","pointer":"/total"}, 6)',
    'chartStock = BarChart("chart-stock", {"title":"Stock by Product","labelField":"name","valueField":"stock","showValues":true}, {"sourceId":"products","pointer":"/items"}, 5)',
    'tableOrders = ResourceTable("table-orders", {"title":"High-Value Sales Orders","columns":[{"field":"orderNumber","label":"Order #"},{"field":"customerName","label":"Customer"},{"field":"status","label":"Status"},{"field":"totalAmount","label":"Total","format":"number"}]}, {"sourceId":"orders","pointer":"/items"}, 7)',
  ];
}

/** 预设 2：带常见模型格式瑕疵（围栏包裹、尾随逗号、缺失外层信封、越界分页与样式噪音键）的 JSON 提案。 */
export function getNoisyJsonProposalSample(): string {
  return `Here is the inventory surface proposal:
\`\`\`surface
{
  "surfaceId": "repaired-inventory",
  "title": "Auto-Repaired Inventory Surface",
  "catalogVersion": "hallucinated-catalog/v99",
  "className": "injected-tailwind-class",
  "dataSources": [
    {
      "id": "products",
      "type": "resource-list",
      "resource": "products",
      "pageSize": "999",
    },
  ],
  "widgets": [
    {
      "id": "total-products",
      "type": "metric",
      "style": "background: red",
      "props": {
        "label": "Catalog Products",
        "format": "number",
        "className": "noisy-prop",
      },
      "binding": { "sourceId": "products", "pointer": "/total" },
      "placement": { "columnSpan": "18" },
    },
    {
      "id": "products-list",
      "type": "resource-table",
      "props": {
        "title": "Sanitized Product Rows",
        "columns": [
          { "field": "sku", "label": "SKU" },
          { "field": "name", "label": "Name" },
          { "field": "price", "label": "Price", "format": "number" },
          { "field": "stock", "label": "Stock", "format": "number" },
        ],
      },
      "binding": { "sourceId": "products", "pointer": "/items" },
      "placement": { "columnSpan": "12" },
    },
  ],
}
\`\`\``;
}

/** 预设 3：故意触碰越权资源或被屏蔽 PII 字段的提案，用于验证 Fail-Closed 与 DevTools 自愈诊断。 */
export function getUnauthorizedProbeDsl(role: WorkbenchRoleId): string {
  if (role === 'warehouse_auditor') {
    return [
      'root = Surface("denied-orders", "Unauthorized Orders Probe", [ordersSrc], [ordersTable], "md")',
      'ordersSrc = Source({"id":"orders","type":"resource-list","resource":"sales_orders","pageSize":5})',
      'ordersTable = ResourceTable("orders-table", {"title":"Sales Orders","columns":[{"field":"orderNumber","label":"Order #"}]}, {"sourceId":"orders","pointer":"/items"}, 12)',
    ].join('\n');
  }
  return [
    'root = Surface("pii-probe", "Masked PII Field Probe", [usersSrc], [usersTable], "md")',
    'usersSrc = Source({"id":"users","type":"resource-list","resource":"users","pageSize":5})',
    'usersTable = ResourceTable("users-table", {"title":"Directory with Masked Email","columns":[{"field":"name","label":"Name"},{"field":"email","label":"Restricted Email"}]}, {"sourceId":"users","pointer":"/items"}, 12)',
  ].join('\n');
}

export interface DslReplaySnapshot {
  readonly consumedLines: number;
  readonly totalLines: number;
  readonly complete: boolean;
  readonly preview: SurfaceSpec | null;
  readonly pendingWidgets: readonly SurfacePendingWidget[];
  readonly unresolvedSources: readonly string[];
  readonly errorMessage?: string;
}

/** 按给定行数推进 `createSurfaceDslStream` 并同步采集越权/语法诊断至 `DevtoolsCollector`。 */
export function evaluateDslLinesUpTo(options: {
  readonly lines: readonly string[];
  readonly count: number;
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
  readonly collector: DevtoolsCollector;
}): DslReplaySnapshot {
  const { lines, catalog, policy, collector } = options;
  const boundedCount = Math.max(0, Math.min(lines.length, options.count));
  const stream = createSurfaceDslStream({ catalog, policy });

  let latestPreview: SurfaceSpec | null = null;
  let pendingWidgets: readonly SurfacePendingWidget[] = [];
  let unresolvedSources: readonly string[] = [];

  for (let i = 0; i < boundedCount; i += 1) {
    const line = lines[i];
    if (line === undefined) continue;
    const step = stream.push(`${line}\n`);
    if (!step.ok) {
      captureGenerativeUIIssues(step.error.issues, {
        collector,
        format: 'surface-dsl',
      });
      return {
        consumedLines: i + 1,
        totalLines: lines.length,
        complete: false,
        preview: null,
        pendingWidgets: [],
        unresolvedSources: [],
        errorMessage: step.error.message,
      };
    }
    if (step.action === 'propose') {
      latestPreview = step.preview;
      pendingWidgets = step.pendingWidgets;
      unresolvedSources = step.unresolvedSources;
    }
  }

  if (boundedCount === lines.length && lines.length > 0) {
    const finalStep = stream.finish();
    if (!finalStep.ok) {
      captureGenerativeUIIssues(finalStep.error.issues, {
        collector,
        format: 'surface-dsl',
      });
      return {
        consumedLines: boundedCount,
        totalLines: lines.length,
        complete: false,
        preview: null,
        pendingWidgets: [],
        unresolvedSources: [],
        errorMessage: finalStep.error.message,
      };
    }
    if (finalStep.action === 'propose') {
      return {
        consumedLines: boundedCount,
        totalLines: lines.length,
        complete: true,
        preview: finalStep.preview,
        pendingWidgets: [],
        unresolvedSources: [],
      };
    }
  }

  return {
    consumedLines: boundedCount,
    totalLines: lines.length,
    complete: false,
    preview: latestPreview,
    pendingWidgets,
    unresolvedSources,
  };
}

export interface RepairEvaluationSnapshot {
  readonly ok: boolean;
  readonly spec: SurfaceSpec | null;
  readonly repairs: readonly SurfaceRepairAction[];
  readonly errorMessage?: string;
}

/** 运行 `repairSurfaceProposal` 并将修复轨迹或拦截错误写入 `DevtoolsCollector`。 */
export function evaluateProposalRepair(options: {
  readonly rawInput: string;
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
  readonly collector: DevtoolsCollector;
}): RepairEvaluationSnapshot {
  const result = repairSurfaceProposal(options.rawInput, options.catalog, options.policy);
  if (result.repairs.length > 0) {
    captureGenerativeUIRepairs(result.repairs, {
      collector: options.collector,
      format: 'surface-json',
      accepted: result.ok,
    });
  }
  if (!result.ok) {
    captureGenerativeUIIssues(result.issues, {
      collector: options.collector,
      format: 'surface-json',
    });
    return {
      ok: false,
      spec: null,
      repairs: result.repairs,
      errorMessage: result.issues.map((i) => `${i.code}: ${i.message}`).join('; '),
    };
  }
  if (result.value.action === 'cannot-fulfill') {
    return {
      ok: false,
      spec: null,
      repairs: result.repairs,
      errorMessage: `${result.value.reason}: ${result.value.message}`,
    };
  }
  return {
    ok: true,
    spec: result.value.spec,
    repairs: result.repairs,
  };
}

export function createWorkbenchDiagnosticsState(traceId = 'workbench-session'): {
  readonly collector: DevtoolsCollector;
  readDiagnostics(): {
    readonly diagnostics: readonly DevtoolsDiagnostic[];
    readonly selfHealing: SelfHealingReport;
  };
} {
  const collector = createDevtoolsCollector({ source: 'frontend', context: { traceId } });
  return {
    collector,
    readDiagnostics() {
      const snap = collector.snapshot();
      return {
        diagnostics: snap.diagnostics,
        selfHealing: buildSelfHealingReport(snap.diagnostics, snap.events),
      };
    },
  };
}

export function buildWorkbenchSystemPromptPreview(
  request: string,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
  resourceContext: string,
): string {
  const messages = buildSurfaceDslMessages(request, catalog, policy, {
    presentation: 'dsl',
    resourceContext,
  });
  return messages[0]?.content ?? '';
}

export function formatWorkbenchFollowUp(
  dataProvider: DataProvider,
  allowedResources: readonly string[],
  event: {
    readonly surfaceId: string;
    readonly widgetId: string;
    readonly sourceId?: string;
    readonly record: Record<string, unknown>;
  },
): string {
  const bridge = createAdminSurfaceActionBridge({
    dataProvider,
    allowedResources,
  });
  return bridge.formatRecordFollowUp(event, 'Follow-up context');
}
