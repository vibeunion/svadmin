import type { JsonObject, SurfacePolicy } from '@svadmin/surface';

/**
 * Horizon-5 OpenUI DevTools 实验台预设数据：
 * 真实可解析的 OpenUI Lang 程序（含 $params / Query / Mutation / 端侧 @ 计算表达式），
 * 与对应 RBAC 策略、Mock 查询数据集配套导出，供工作台与测试共同复用。
 */
export interface WorkbenchOpenUIPreset {
  readonly id: string;
  readonly labelZh: string;
  readonly labelEn: string;
  readonly descriptionZh: string;
  readonly descriptionEn: string;
  readonly program: string;
}

export const WORKBENCH_OPENUI_POLICY: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'customer', 'amount', 'status', 'region'],
      filterFields: ['status', 'region'],
      sortFields: ['amount'],
      maxPageSize: 50,
      mutations: {
        create: { allowedFields: ['customer', 'amount', 'status'] },
        update: { allowedFields: ['status', 'amount'] },
      },
    },
    inventory: {
      readFields: ['id', 'sku', 'warehouse', 'stock'],
      filterFields: ['warehouse'],
      sortFields: ['stock'],
      maxPageSize: 50,
    },
  },
};

export const WORKBENCH_OPENUI_DATASETS: Readonly<Record<string, readonly JsonObject[]>> = {
  orders: [
    { id: 'ord-1001', customer: 'Seagoo Labs', amount: 1850.5, status: 'active', region: 'APAC' },
    { id: 'ord-1002', customer: 'Northwind Retail', amount: 620, status: 'active', region: 'EMEA' },
    { id: 'ord-1003', customer: 'Harbor Logistics', amount: 940.25, status: 'paid', region: 'APAC' },
    { id: 'ord-1004', customer: 'Lumen Studio', amount: 312.75, status: 'pending', region: 'EMEA' },
  ],
  inventory: [
    { id: 'inv-01', sku: 'SKU-CORE-01', warehouse: 'APAC-HUB', stock: 128 },
    { id: 'inv-02', sku: 'SKU-EDGE-02', warehouse: 'APAC-HUB', stock: 46 },
    { id: 'inv-03', sku: 'SKU-HUB-03', warehouse: 'EMEA-HUB', stock: 74 },
  ],
};

const OPS_CONSOLE_PROGRAM = [
  'root = Surface("ops_console", "Order Fulfillment Console", [q_orders], [m_total, f_create], "md")',
  '$status = Param("enum", "active", "Order Status", ["active", "paid", "pending"])',
  'q_orders = Query("orders", {"status": "$status"}, {"pageSize": 20})',
  'c_total = Computed(@Sum(q_orders.items.amount))',
  'c_avg = Computed(@Round(@Avg(q_orders.items.amount), 2))',
  'c_count = Computed(@Count(q_orders.items))',
  'm_total = Metric("m_total", "Filtered Orders", "number", null, null, "info", "q_orders:/total", 6)',
  'f_create = SurfaceForm("f_create", "Create Order", [{"name":"customer","label":"Customer","kind":"text"},{"name":"amount","label":"Amount","kind":"number"}], null, null, null, null, 6)',
  'mut_order = Mutation("f_create", "orders", "create", ["customer", "amount"])',
  'vf_paid = VisibleWhen("m_total", "$status", "eq", "paid")',
].join('\n');

const AUTOFIX_DIFF_PROGRAM = `${OPS_CONSOLE_PROGRAM}\nhallucinatedNode = NonExistentWidget("bad_node", {})`;

const CHANNEL_PROJECTION_PROGRAM = [
  'root = Surface("ops_channel", "Cross-Channel Ops Card", [q_orders], [m_total, c_callout, f_create], "md")',
  '$region = Param("enum", "APAC", "Region", ["APAC", "EMEA"])',
  'q_orders = Query("orders", {"region": "$region"}, {"pageSize": 15})',
  'c_sum = Computed(@Sum(q_orders.items.amount))',
  'c_cnt = Computed(@Count(q_orders.items))',
  'm_total = Metric("m_total", "Regional Revenue", "number", null, null, "success", "q_orders:/total", 6)',
  'c_callout = Callout("c_callout", "Approval Required", "Mutations route through the operator HITL gate", "info", null, 6)',
  'f_create = SurfaceForm("f_create", "Quick Order", [{"name":"customer","label":"Customer","kind":"text"},{"name":"amount","label":"Amount","kind":"number"}], null, null, null, null, 6)',
  'mut_order = Mutation("f_create", "orders", "create", ["customer", "amount"])',
].join('\n');

export const WORKBENCH_OPENUI_PRESETS: readonly WorkbenchOpenUIPreset[] = [
  {
    id: 'ops_console',
    labelZh: '订单履约控制台',
    labelEn: 'Order Ops Console',
    descriptionZh: '含响应式 $params、Query、Mutation、@Sum/@Avg/@Count 端侧计算与一键 Eject .svelte',
    descriptionEn: 'Reactive $params, Query, Mutation, client @Sum/@Avg/@Count and 1-click .svelte eject',
    program: OPS_CONSOLE_PROGRAM,
  },
  {
    id: 'autofix_diff',
    labelZh: '语法瑕疵自动修复 Diff',
    labelEn: 'Autofix Diff Demo',
    descriptionZh: '在合法程序尾部注入未知组件声明，展示清洗器自动修复前后的逐行 Diff',
    descriptionEn: 'Appends an unknown widget statement to reveal sanitizer autofix line diff',
    program: AUTOFIX_DIFF_PROGRAM,
  },
  {
    id: 'channel_projection',
    labelZh: 'A2UI v0.9 & Matrix 卡片投影',
    labelEn: 'A2UI & Matrix Projection',
    descriptionZh: '同一份 OpenUI Lang 程序投影为 A2UI v0.9 JSON Pointer 消息与 Matrix App Card v1',
    descriptionEn: 'Projects one OpenUI Lang program into A2UI v0.9 messages and a Matrix App Card v1',
    program: CHANNEL_PROJECTION_PROGRAM,
  },
];
