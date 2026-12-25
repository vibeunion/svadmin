<script lang="ts">
  import { formatAdminCurrency } from '@svadmin/core';
  import type { DemoRow } from '../../resource-schemas';
  import { valueText, valueNumber, countBy, sumBy, averageBy, findLabel } from '../../rendering-values';
  import { demoRenderers } from '../../resource-rendering';
  import { demoRendering } from '../../resource-rendering';
  import { demoContracts, demoContract } from '../../resource-contracts';

  import { captureAdminContext, useList, useUpdateMany } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    AutoTable,
    Badge,
    Button,
    ConfirmDialog,
    ContentPageShell,
    DataState,
    MetricBlock,
    Progress,
    SectionHeader,
  } from '@svadmin/ui';
  import {
    Activity,
    Bell,
    Building2,
    CreditCard,
    FileClock,
    KeyRound,
    Layers3,
    PackageSearch,
    ServerCog,
    ShieldCheck,
    Sparkles,
    Table2,
    Truck,
    Users,
  } from '@lucide/svelte';
  import { readHashParam, replaceHashParam } from '../../utils/hashView';
  import WorkspaceRecordLinks from '../../workspace/WorkspaceRecordLinks.svelte';

  type CopyPair = readonly [string, string];
  type SummaryMetric = readonly [string, string | number];
  type SummaryMetricBuilder = () => SummaryMetric[];
  type DomainResource = keyof typeof profiles;

  interface PageProfile {
    eyebrow: CopyPair;
    title: CopyPair;
    description: CopyPair;
    action: CopyPair;
  }

  let { resourceName }: { resourceName: string } = $props();

  const i18n = useTranslation();
  const adminContext = captureAdminContext();
  const currentQuery = useList({ get resource() { return demoContract(resourceName); }, pagination: { mode: 'off' }, errorNotification: false });
  const productsQuery = useList({ resource: demoContracts.products, pagination: { mode: 'off' }, errorNotification: false, get queryOptions() { return { enabled: ['skus', 'categories', 'suppliers'].includes(resourceName) }; } });
  const categoriesQuery = useList({ resource: demoContracts.categories, pagination: { mode: 'off' }, errorNotification: false, get queryOptions() { return { enabled: resourceName === 'products' }; } });
  const suppliersQuery = useList({ resource: demoContracts.suppliers, pagination: { mode: 'off' }, errorNotification: false, get queryOptions() { return { enabled: resourceName === 'products' }; } });
  const usersQuery = useList({ resource: demoContracts.users, pagination: { mode: 'off' }, errorNotification: false, get queryOptions() { return { enabled: ['project_planning', 'store_admin', 'security_devices', 'referral_invites'].includes(resourceName) }; } });
  const plansQuery = useList({ resource: demoContracts.billing_plans, pagination: { mode: 'off' }, errorNotification: false, get queryOptions() { return { enabled: resourceName === 'billing_subscriptions' }; } });
  const sessionUpdate = useUpdateMany({ resource: demoContracts.security_sessions });
  const notificationUpdate = useUpdateMany({ resource: demoContracts.notifications });
  let updatingNotification = $state(false);
  let revokingSessionId = $state<string | number | null>(null);
  let revokeConfirmOpen = $state(false);
  let pendingSessionRevoke = $state<DemoRow<'security_sessions'> | 'others' | null>(null);
  let showRecords = $state(readHashParam('records') === '1');

  const isZh = $derived(i18n.locale === 'zh-CN');
  const rawRows = $derived(currentQuery.data?.data ?? []);
  const products = $derived(demoRenderers.products.records(productsQuery.data?.data ?? []));
  const categories = $derived(demoRenderers.categories.records(categoriesQuery.data?.data ?? []));
  const suppliers = $derived(demoRenderers.suppliers.records(suppliersQuery.data?.data ?? []));
  const users = $derived(demoRenderers.users.records(usersQuery.data?.data ?? []));
  const plans = $derived(demoRenderers.billing_plans.records(plansQuery.data?.data ?? []));
  const isLoading = $derived(currentQuery.isLoading);
  const hasError = $derived(currentQuery.isError);
  const relatedQueries = $derived([
    ...(['skus', 'categories', 'suppliers'].includes(resourceName) ? [productsQuery] : []),
    ...(resourceName === 'products' ? [categoriesQuery, suppliersQuery] : []),
    ...(['project_planning', 'store_admin', 'security_devices', 'referral_invites'].includes(resourceName) ? [usersQuery] : []),
    ...(resourceName === 'billing_subscriptions' ? [plansQuery] : []),
  ]);
  let actionFeedback = $state('');
  const domainResource = $derived(isDomainResource(resourceName) ? resourceName : 'products');

  function isDomainResource(name: string): name is DomainResource {
    return Object.hasOwn(profiles, name);
  }

  const profiles = {
    products: { eyebrow: ['Catalog', '商品目录'], title: ['Product catalog', '商品目录'], description: ['Manage sellable products, pricing, stock exposure, and catalog enrichment.', '管理可售商品、价格、库存风险和目录完整度。'], action: ['New product', '新建商品'] },
    skus: { eyebrow: ['Variants', 'SKU 变体'], title: ['SKU directory', 'SKU 变体目录'], description: ['Maintain barcodes, variants, product links, and lifecycle state.', '维护条码、变体、关联商品和生命周期状态。'], action: ['New SKU', '新建 SKU'] },
    categories: { eyebrow: ['Taxonomy', '目录结构'], title: ['Category structure', '商品分类结构'], description: ['Organize catalog navigation, category codes, and product coverage.', '组织目录导航、分类编码和商品覆盖。'], action: ['New category', '新建分类'] },
    suppliers: { eyebrow: ['Sourcing', '供应网络'], title: ['Supplier directory', '供应商名录'], description: ['Review supplier contacts, catalog dependency, and sourcing coverage.', '查看供应商联系人、目录依赖和采购覆盖。'], action: ['New supplier', '新建供应商'] },
    warehouses: { eyebrow: ['Facilities', '仓储设施'], title: ['Warehouse capacity', '仓库容量管理'], description: ['Monitor locations, capacity utilization, and available operating headroom.', '监控仓库位置、容量利用率和可用作业空间。'], action: ['New warehouse', '新建仓库'] },
    notifications: { eyebrow: ['Communications', '消息中心'], title: ['Notification center', '通知中心'], description: ['Triage unread alerts, delivery channels, priorities, and follow-up state.', '处理未读提醒、投递渠道、优先级和后续状态。'], action: ['New notification', '新建通知'] },
    store_client_products: { eyebrow: ['Storefront', '商城前台'], title: ['Store merchandising', '商城商品运营'], description: ['Review customer-facing assortment, ratings, pricing, and availability.', '查看面向客户的商品组合、评分、价格和可售库存。'], action: ['New store product', '新建商城商品'] },
    store_client_orders: { eyebrow: ['Commerce', '商城交易'], title: ['Store order flow', '商城订单流转'], description: ['Track checkout orders through processing, shipment, and delivery.', '跟踪商城订单从处理、发货到签收的过程。'], action: ['New store order', '新建商城订单'] },
    project_planning: { eyebrow: ['Planning', '项目规划'], title: ['Delivery plan', '项目交付计划'], description: ['Coordinate milestones, owners, due dates, confidence, and review state.', '协调里程碑、负责人、截止日期、信心度和评审状态。'], action: ['New milestone', '新建里程碑'] },
    store_admin: { eyebrow: ['Store administration', '商城后台'], title: ['Store capability roadmap', '商城能力路线图'], description: ['Prioritize catalog, promotion, merchant, and operations modules.', '规划目录、促销、商户和运营后台模块。'], action: ['New module', '新建模块'] },
    store_services: { eyebrow: ['Commerce platform', '商城平台'], title: ['Store service operations', '商城服务运行'], description: ['Monitor runtime placement, latency budgets, ownership, and delivery state.', '监控服务运行位置、延迟预算、负责人和交付状态。'], action: ['New service', '新建服务'] },
    ai_prompt: { eyebrow: ['AI operations', 'AI 运营'], title: ['Prompt library', '提示词库'], description: ['Govern prompt audiences, review state, usage, and reusable content.', '治理提示词受众、评审状态、使用量和可复用内容。'], action: ['New prompt', '新建提示词'] },
    invoice_generator: { eyebrow: ['Document automation', '文档自动化'], title: ['Invoice generation queue', '发票生成队列'], description: ['Schedule templates, channels, review checkpoints, and next runs.', '安排模板、渠道、复核节点和下次运行。'], action: ['New template', '新建模板'] },
    billing_plans: { eyebrow: ['Billing catalog', '计费目录'], title: ['Plan catalog', '套餐方案'], description: ['Compare pricing, included seats, lifecycle state, and positioning.', '比较价格、包含席位、生命周期状态和套餐定位。'], action: ['New plan', '新建套餐'] },
    billing_invoices: { eyebrow: ['Receivables', '应收管理'], title: ['Billing history', '账单历史'], description: ['Review paid, pending, failed, and refunded invoices by billing period.', '按计费周期查看已支付、待支付、失败和退款账单。'], action: ['New invoice', '新建账单'] },
    billing_subscriptions: { eyebrow: ['Recurring revenue', '订阅收入'], title: ['Subscription portfolio', '订阅组合'], description: ['Track subscribers, plan mix, renewals, trials, and past-due risk.', '跟踪订阅方、套餐结构、续费、试用和逾期风险。'], action: ['New subscription', '新建订阅'] },
    security_sessions: { eyebrow: ['Access security', '访问安全'], title: ['Active sessions', '登录会话'], description: ['Inspect session location, device, recency, and revocation state.', '检查会话位置、设备、活跃时间和撤销状态。'], action: ['New session', '新建会话'] },
    security_devices: { eyebrow: ['Device trust', '设备信任'], title: ['Trusted devices', '可信设备'], description: ['Approve enrolled devices, owners, platforms, and trust state.', '审批已登记设备、负责人、平台和信任状态。'], action: ['Enroll device', '登记设备'] },
    security_allowed_ips: { eyebrow: ['Network policy', '网络策略'], title: ['Allowed IP policy', '允许 IP 策略'], description: ['Maintain office, VPN, and restricted network access ranges.', '维护办公室、VPN 和受限网络访问范围。'], action: ['Add IP rule', '新增 IP 规则'] },
    referral_invites: { eyebrow: ['Growth loop', '邀请增长'], title: ['Referral invitations', '推荐邀请'], description: ['Track invite delivery, acceptance, expiration, and inviter contribution.', '跟踪邀请发送、接受、过期和邀请人贡献。'], action: ['New invitation', '新建邀请'] },
  } as const satisfies Record<string, PageProfile>;

  const profile = $derived(profiles[domainResource] ?? profiles.products);
  const copy = (pair: CopyPair) => isZh ? pair[1] : pair[0];
  const findName = <T extends { id: number }>(records: readonly T[], id: unknown, key?: keyof T) =>
    findLabel(records, id, isZh ? '未分配' : 'Unassigned', key);
  const money = (amount: number) => formatAdminCurrency(amount, { locale: isZh ? 'zh-CN' : 'en-US', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 });
  const percent = (amount: number, total: number) => total > 0 ? Math.round((amount / total) * 100) : 0;

  const statusLabel = (status: unknown) => {
    const labels: Record<string, CopyPair> = {
      active: ['Active', '生效'], paused: ['Paused', '暂停'], retired: ['Retired', '停用'], deprecated: ['Deprecated', '已弃用'],
      processing: ['Processing', '处理中'], shipped: ['Shipped', '已发货'], delivered: ['Delivered', '已签收'],
      planned: ['Planned', '计划中'], in_progress: ['In progress', '进行中'], review: ['Review', '待复核'], completed: ['Completed', '已完成'],
      paid: ['Paid', '已支付'], pending: ['Pending', '待处理'], failed: ['Failed', '失败'], refunded: ['Refunded', '已退款'],
      trialing: ['Trialing', '试用中'], past_due: ['Past due', '已逾期'], idle: ['Idle', '空闲'], revoked: ['Revoked', '已撤销'],
      trusted: ['Trusted', '可信'], allowed: ['Allowed', '允许'], restricted: ['Restricted', '受限'], accepted: ['Accepted', '已接受'], sent: ['Sent', '已发送'], expired: ['Expired', '已过期'],
    };
    return copy(labels[String(status)] ?? [String(status), String(status)]);
  };

  const badgeVariant = (status: unknown): 'default' | 'secondary' | 'outline' | 'destructive' => {
    const normalized = String(status);
    if (['failed', 'revoked', 'past_due', 'expired'].includes(normalized)) return 'destructive';
    if (['active', 'paid', 'delivered', 'completed', 'trusted', 'allowed', 'accepted'].includes(normalized)) return 'default';
    if (['planned', 'pending', 'idle', 'sent', 'paused'].includes(normalized)) return 'secondary';
    return 'outline';
  };

  const summaryMetricBuilders: Record<DomainResource, SummaryMetricBuilder> = {
    products: () => {
      const rows = demoRenderers.products.records(rawRows);
      return [
      [isZh ? '商品' : 'Products', rows.length],
      [isZh ? '低库存' : 'Low stock', rows.filter((row) => valueNumber(row, 'stock') <= valueNumber(row, 'minStock')).length],
      [isZh ? '库存件数' : 'Units in stock', sumBy(rows, 'stock')],
      [isZh ? '目录货值' : 'Catalog value', money(rows.reduce((sum, row) => sum + valueNumber(row, 'price') * valueNumber(row, 'stock'), 0))],
      ];
    },
    skus: () => {
      const rows = demoRenderers.skus.records(rawRows);
      return [
      [isZh ? 'SKU' : 'SKUs', rows.length],
      [isZh ? '生效' : 'Active', countBy(rows, 'status', 'active')],
      [isZh ? '变体商品' : 'Linked products', new Set(rows.map((row) => row['productId'])).size],
      [isZh ? '条码覆盖' : 'Barcode coverage', `${percent(rows.filter((row) => valueText(row, 'barcode') !== '—').length, rows.length)}%`],
      ];
    },
    categories: () => {
      const rows = demoRenderers.categories.records(rawRows);
      return [
      [isZh ? '分类' : 'Categories', rows.length],
      [isZh ? '已覆盖商品' : 'Covered products', products.length],
      [isZh ? '平均商品数' : 'Avg products', rows.length ? Math.round(products.length / rows.length) : 0],
      [isZh ? '编码覆盖' : 'Code coverage', `${percent(rows.filter((row) => valueText(row, 'code') !== '—').length, rows.length)}%`],
      ];
    },
    suppliers: () => {
      const rows = demoRenderers.suppliers.records(rawRows);
      return [
      [isZh ? '供应商' : 'Suppliers', rows.length],
      [isZh ? '供应商品' : 'Sourced products', products.length],
      [isZh ? '联系人覆盖' : 'Contact coverage', `${percent(rows.filter((row) => valueText(row, 'contactName') !== '—').length, rows.length)}%`],
      [isZh ? '邮箱覆盖' : 'Email coverage', `${percent(rows.filter((row) => valueText(row, 'email') !== '—').length, rows.length)}%`],
      ];
    },
    warehouses: () => {
      const rows = demoRenderers.warehouses.records(rawRows);
      return [
      [isZh ? '仓库' : 'Warehouses', rows.length],
      [isZh ? '总容量' : 'Capacity', sumBy(rows, 'capacity')],
      [isZh ? '平均利用率' : 'Avg utilization', `${averageBy(rows, 'utilization')}%`],
      [isZh ? '可用空间' : 'Available capacity', rows.reduce((sum, row) => sum + Math.round(valueNumber(row, 'capacity') * (100 - valueNumber(row, 'utilization')) / 100), 0)],
      ];
    },
    notifications: () => {
      const rows = demoRenderers.notifications.records(rawRows);
      return [
      [isZh ? '通知' : 'Notifications', rows.length],
      [isZh ? '未读' : 'Unread', rows.filter((row) => !row['read']).length],
      [isZh ? '严重' : 'Critical', countBy(rows, 'severity', 'critical')],
      [isZh ? '渠道' : 'Channels', new Set(rows.map((row) => row['channel'])).size],
      ];
    },
    store_client_products: () => {
      const rows = demoRenderers.store_client_products.records(rawRows);
      return [
      [isZh ? '在售商品' : 'Store products', rows.length],
      [isZh ? '平均评分' : 'Avg rating', rows.length ? (sumBy(rows, 'rating') / rows.length).toFixed(1) : '0'],
      [isZh ? '可售库存' : 'Available stock', sumBy(rows, 'stock')],
      [isZh ? '商品价值' : 'Merchandise value', money(sumBy(rows, 'price'))],
      ];
    },
    store_client_orders: () => {
      const rows = demoRenderers.store_client_orders.records(rawRows);
      return [
      [isZh ? '商城订单' : 'Store orders', rows.length],
      [isZh ? '交易金额' : 'Order value', money(sumBy(rows, 'totalAmount'))],
      [isZh ? '处理中' : 'Processing', countBy(rows, 'status', 'processing')],
      [isZh ? '已签收' : 'Delivered', countBy(rows, 'status', 'delivered')],
      ];
    },
    project_planning: () => {
      const rows = demoRenderers.project_planning.records(rawRows);
      return [
      [isZh ? '里程碑' : 'Milestones', rows.length],
      [isZh ? '进行中' : 'In progress', countBy(rows, 'status', 'in_progress')],
      [isZh ? '待评审' : 'In review', countBy(rows, 'status', 'review')],
      [isZh ? '平均信心度' : 'Avg confidence', `${averageBy(rows, 'confidence')}%`],
      ];
    },
    store_admin: () => {
      const rows = demoRenderers.store_admin.records(rawRows);
      return [
      [isZh ? '后台模块' : 'Admin modules', rows.length],
      [isZh ? '进行中' : 'In progress', countBy(rows, 'status', 'in_progress')],
      [isZh ? '待复核' : 'In review', countBy(rows, 'status', 'review')],
      [isZh ? '负责人' : 'Owners', new Set(rows.map((row) => row['ownerId'])).size],
      ];
    },
    store_services: () => {
      const rows = demoRenderers.store_services.records(rawRows);
      return [
      [isZh ? '服务' : 'Services', rows.length],
      [isZh ? '运行环境' : 'Runtimes', new Set(rows.map((row) => row['runtime'])).size],
      [isZh ? '平均延迟预算' : 'Avg latency budget', `${averageBy(rows, 'latencyBudgetMs')} ms`],
      [isZh ? '进行中' : 'In progress', countBy(rows, 'status', 'in_progress')],
      ];
    },
    ai_prompt: () => {
      const rows = demoRenderers.ai_prompt.records(rawRows);
      return [
      [isZh ? '提示词' : 'Prompts', rows.length],
      [isZh ? '使用次数' : 'Uses', sumBy(rows, 'usageCount')],
      [isZh ? '待复核' : 'In review', countBy(rows, 'status', 'review')],
      [isZh ? '受众数' : 'Audiences', new Set(rows.map((row) => row['audience'])).size],
      ];
    },
    invoice_generator: () => {
      const rows = demoRenderers.invoice_generator.records(rawRows);
      return [
      [isZh ? '生成模板' : 'Templates', rows.length],
      [isZh ? '进行中' : 'In progress', countBy(rows, 'status', 'in_progress')],
      [isZh ? '待复核' : 'In review', countBy(rows, 'status', 'review')],
      [isZh ? '渠道' : 'Channels', new Set(rows.map((row) => row['channel'])).size],
      ];
    },
    billing_plans: () => {
      const rows = demoRenderers.billing_plans.records(rawRows);
      return [
      [isZh ? '套餐' : 'Plans', rows.length],
      [isZh ? '生效套餐' : 'Active plans', countBy(rows, 'status', 'active')],
      [isZh ? '月费范围' : 'Monthly range', rows.length ? `${money(Math.min(...rows.map((row) => valueNumber(row, 'priceMonthly'))))} - ${money(Math.max(...rows.map((row) => valueNumber(row, 'priceMonthly'))))}` : money(0)],
      [isZh ? '包含席位' : 'Included seats', sumBy(rows, 'seatsIncluded')],
      ];
    },
    billing_invoices: () => {
      const rows = demoRenderers.billing_invoices.records(rawRows);
      return [
      [isZh ? '账单' : 'Invoices', rows.length],
      [isZh ? '账单金额' : 'Billed', money(sumBy(rows, 'amount'))],
      [isZh ? '待收款' : 'Pending', money(rows.filter((row) => valueText(row, 'status') === 'pending').reduce((sum, row) => sum + valueNumber(row, 'amount'), 0))],
      [isZh ? '失败账单' : 'Failed', countBy(rows, 'status', 'failed')],
      ];
    },
    billing_subscriptions: () => {
      const rows = demoRenderers.billing_subscriptions.records(rawRows);
      return [
      [isZh ? '订阅' : 'Subscriptions', rows.length],
      [isZh ? '活跃订阅' : 'Active', countBy(rows, 'status', 'active')],
      [isZh ? '试用' : 'Trials', countBy(rows, 'status', 'trialing')],
      [isZh ? '逾期' : 'Past due', countBy(rows, 'status', 'past_due')],
      ];
    },
    security_sessions: () => {
      const rows = demoRenderers.security_sessions.records(rawRows);
      return [
      [isZh ? '会话' : 'Sessions', rows.length],
      [isZh ? '活跃' : 'Active', countBy(rows, 'status', 'active')],
      [isZh ? '空闲' : 'Idle', countBy(rows, 'status', 'idle')],
      [isZh ? '已撤销' : 'Revoked', countBy(rows, 'status', 'revoked')],
      ];
    },
    security_devices: () => {
      const rows = demoRenderers.security_devices.records(rawRows);
      return [
      [isZh ? '设备' : 'Devices', rows.length],
      [isZh ? '可信设备' : 'Trusted', countBy(rows, 'status', 'trusted')],
      [isZh ? '待审批' : 'Pending', countBy(rows, 'status', 'pending')],
      [isZh ? '平台数' : 'Platforms', new Set(rows.map((row) => row['platform'])).size],
      ];
    },
    security_allowed_ips: () => {
      const rows = demoRenderers.security_allowed_ips.records(rawRows);
      return [
      [isZh ? 'IP 规则' : 'IP rules', rows.length],
      [isZh ? '允许' : 'Allowed', countBy(rows, 'status', 'allowed')],
      [isZh ? '受限' : 'Restricted', countBy(rows, 'status', 'restricted')],
      [isZh ? '网络范围' : 'Network ranges', rows.filter((row) => valueText(row, 'cidr').includes('/')).length],
      ];
    },
    referral_invites: () => {
      const rows = demoRenderers.referral_invites.records(rawRows);
      return [
      [isZh ? '邀请' : 'Invites', rows.length],
      [isZh ? '已接受' : 'Accepted', countBy(rows, 'status', 'accepted')],
      [isZh ? '待接受' : 'Open', countBy(rows, 'status', 'sent')],
      [isZh ? '转化率' : 'Conversion', `${percent(countBy(rows, 'status', 'accepted'), rows.length)}%`],
      ];
    },
  };

  const summaryMetrics = $derived(summaryMetricBuilders[domainResource]());

  function createRecord(): void {
    adminContext.navigate(`/${resourceName}/create`);
  }
  async function markNotificationRead(id: number): Promise<void> {
    if (updatingNotification) return;
    updatingNotification = true;
    try {
      await notificationUpdate.mutation.mutateAsync({ ids: [id], variables: { read: true } });
      await currentQuery.refetch();
      actionFeedback = isZh ? '已标为已读。' : 'Marked as read.';
    } catch { actionFeedback = isZh ? '未能标为已读，请重试。' : 'Unable to mark as read. Please retry.'; }
    finally { updatingNotification = false; }
  }
  async function copyValue(value: string): Promise<void> {
    try { await navigator.clipboard.writeText(value); actionFeedback = isZh ? '已复制。' : 'Copied.'; }
    catch { actionFeedback = isZh ? '复制失败，请选择原文复制。' : 'Copy failed. Select the original text to copy.'; }
  }

  function toggleRecords(): void {
    showRecords = !showRecords;
    replaceHashParam('records', showRecords ? '1' : null);
  }

  function requestSessionRevoke(target: DemoRow<'security_sessions'> | 'others'): void {
    pendingSessionRevoke = target;
    revokeConfirmOpen = true;
  }

  async function confirmSessionRevoke(): Promise<void> {
    const target = pendingSessionRevoke;
    pendingSessionRevoke = null;
    if (!target || resourceName !== 'security_sessions') return;
    const rows = demoRenderers.security_sessions.records(rawRows);
    const sessions = target === 'others'
      ? rows.filter((row) => !row['current'] && row['status'] !== 'revoked')
      : [demoRenderers.security_sessions.record(target)];
    const ids = sessions.map(row => {
      if (typeof row['id'] !== 'number' || !Number.isFinite(row['id'])) throw new Error('Invalid session ID');
      return row['id'];
    });
    revokingSessionId = target === 'others' ? '*' : ids[0] ?? null;
    let completed = 0;
    try {
      for (const id of ids) {
        await sessionUpdate.mutation.mutateAsync({
          ids: [id],
          variables: { status: 'revoked' },
        });
        completed += 1;
      }
      actionFeedback = isZh ? `已撤销 ${completed} 个会话。` : `Revoked ${completed} sessions.`;
    } catch {
      actionFeedback = isZh ? `已撤销 ${completed}/${ids.length} 个会话，其余未完成，请重试。` : `Revoked ${completed}/${ids.length} sessions. Retry the remaining sessions.`;
    } finally {
      await currentQuery.refetch();
      revokingSessionId = null;
    }
  }
</script>

<svelte:window onhashchange={() => showRecords = readHashParam('records') === '1'} onpopstate={() => showRecords = readHashParam('records') === '1'} />

{#snippet actions()}
  <div class="flex flex-wrap items-center justify-end gap-2">
    {#if ['products', 'skus', 'categories', 'suppliers', 'warehouses'].includes(resourceName)}
      <Button
        data-switch-default-crud
        variant="outline"
        size="sm"
        onclick={() => void adminContext.navigate(`/${resourceName}`)}
      >
        {isZh ? '默认列表视图' : 'Default CRUD'}
      </Button>
    {/if}
    <Button data-domain-record-toggle variant="outline" size="sm" aria-expanded={showRecords} onclick={toggleRecords}>
      <Table2 class="size-4" />
      {showRecords ? (isZh ? '收起记录' : 'Hide records') : (isZh ? '查看记录' : 'View records')}
    </Button>
    {#if resourceName !== 'security_sessions'}<Button size="sm" onclick={createRecord}>{copy(profile.action)}</Button>{/if}
  </div>
{/snippet}

<ContentPageShell pageId={`domain-${resourceName}`} width="wide" eyebrow={copy(profile.eyebrow)} title={copy(profile.title)} description={copy(profile.description)} {actions}>
  {#if hasError}
    <DataState
      state="error"
      title={isZh ? '业务数据加载失败' : 'Unable to load workspace data'}
      retry={() => void currentQuery.refetch()}
    />
  {:else if isLoading}
    <DataState state="loading" title={isZh ? '正在加载业务数据' : 'Loading workspace data'} />
  {:else if rawRows.length === 0}
    <DataState state="empty" title={isZh ? '暂无记录，可新建第一条记录' : 'No records. Create the first record.'} />
  {:else}
    {#if actionFeedback}<p role="status">{actionFeedback}</p>{/if}
    {#if relatedQueries.some(query => query.isError)}
      <p role="alert">{isZh ? '部分关联资料不可用，当前记录仍可处理。' : 'Some related data is unavailable. Current records remain available.'} <Button variant="outline" onclick={() => relatedQueries.forEach(query => { if (query.isError) void query.refetch(); })}>{isZh ? '重试关联资料' : 'Retry related data'}</Button></p>
    {/if}
    <section class="grid grid-cols-2 gap-3 xl:grid-cols-4" data-domain-metrics>
      {#each summaryMetrics as metric (String(metric[0]))}
        <MetricBlock label={String(metric[0])} value={metric[1]} />
      {/each}
    </section>

    {#if domainResource === 'products'}
    {@const rows = demoRenderers.products.records(rawRows)}
      <section class="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_18rem]" data-product-catalog-layout>
        <div class="grid gap-3 md:grid-cols-2">{#each rows as row (String(row['id']))}<article class="rounded-lg border border-border bg-card p-4"><div class="flex items-start justify-between gap-3"><div><p class="text-sm font-semibold text-foreground">{valueText(row, 'name')}</p><p class="mt-1 font-mono text-xs text-muted-foreground">{valueText(row, 'sku')}</p></div><Badge variant={valueNumber(row, 'stock') <= valueNumber(row, 'minStock') ? 'destructive' : 'outline'}>{valueNumber(row, 'stock')} {isZh ? '件' : 'units'}</Badge></div><div class="mt-4 flex items-end justify-between"><div><p class="text-xs text-muted-foreground">{findName(categories, row['categoryId'])}</p><p class="mt-1 text-sm text-foreground">{findName(suppliers, row['supplierId'])}</p></div><p class="text-lg font-semibold">{money(valueNumber(row, 'price'))}</p></div><WorkspaceRecordLinks resource="products" id={row.id} /></article>{/each}</div>
        <aside class="border-l p-4"><SectionHeader title={isZh ? '库存风险' : 'Stock exposure'} description={isZh ? '库存低于或等于最低库存。' : 'Stock at or below minimum.'} /><div class="mt-4 space-y-4">{#each rows.filter((row) => valueNumber(row, 'stock') <= valueNumber(row, 'minStock')) as row (String(row['id']))}<div><div class="flex items-center justify-between gap-3 text-sm"><a class="text-primary" href={`#/products/show/${row.id}`}>{valueText(row, 'name')}</a><Badge variant="destructive">{valueNumber(row, 'stock')} / {valueNumber(row, 'minStock')}</Badge></div></div>{:else}<DataState state="empty" title={isZh ? '没有低库存商品' : 'No low-stock products'} />{/each}</div></aside>
      </section>
    {:else if domainResource === 'skus'}
    {@const rows = demoRenderers.skus.records(rawRows)}
      <section class="rounded-lg border border-border bg-card" data-sku-directory-layout><div class="border-b border-border p-4"><SectionHeader title={isZh ? '条码与变体' : 'Barcode and variants'} description={isZh ? '以紧凑目录检查每个 SKU 的商品关联和生命周期。' : 'Audit product links and lifecycle state in a dense SKU directory.'} /></div><div class="divide-y divide-border">{#each rows as row (String(row['id']))}<article class="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,0.7fr)_auto] sm:items-center"><div><p class="font-mono text-sm font-semibold">{valueText(row, 'sku')}</p><p class="mt-1 text-xs text-muted-foreground">{findName(products, row['productId'])}</p></div><div><p class="text-sm">{valueText(row, 'variant')}</p><p class="mt-1 font-mono text-xs text-muted-foreground">{valueText(row, 'barcode')}</p></div><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge></article>{/each}</div></section>
    {:else if domainResource === 'categories'}
    {@const rows = demoRenderers.categories.records(rawRows)}
      <section class="grid gap-4 md:grid-cols-3" data-category-structure-layout>{#each rows as row (String(row['id']))}{@const productCount = products.filter((product) => product.categoryId === row['id']).length}<article class="border-t-2 border-primary bg-card p-4"><div class="flex items-center justify-between"><span class="flex size-9 items-center justify-center rounded-md border border-border"><Layers3 class="size-4 text-muted-foreground" /></span><Badge variant="outline">{valueText(row, 'code')}</Badge></div><h2 class="mt-4 text-base font-semibold">{valueText(row, 'name')}</h2><p class="mt-1 min-h-10 text-sm text-muted-foreground">{valueText(row, 'description')}</p><div class="mt-4 border-t border-border pt-3 text-sm"><span class="text-muted-foreground">{isZh ? '商品覆盖' : 'Product coverage'}</span><span class="float-right font-semibold">{productCount}</span></div></article>{/each}</section>
    {:else if domainResource === 'suppliers'}
    {@const rows = demoRenderers.suppliers.records(rawRows)}
      <section class="rounded-lg border border-border bg-card" data-supplier-directory-layout><div class="border-b border-border p-4"><SectionHeader title={isZh ? '供应关系' : 'Supplier relationships'} description={isZh ? '结合联系人和目录依赖管理供应网络。' : 'Manage sourcing coverage through contacts and catalog dependency.'} /></div><div class="divide-y divide-border">{#each rows as row (String(row['id']))}{@const sourcedProducts = products.filter((product) => product.supplierId === row['id'])}<article class="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.8fr)_auto] lg:items-center"><div class="flex items-start gap-3"><span class="flex size-9 items-center justify-center rounded-md border border-border"><Truck class="size-4 text-muted-foreground" /></span><div><p class="text-sm font-semibold">{valueText(row, 'name')}</p><p class="mt-1 text-xs text-muted-foreground">{valueText(row, 'contactName')} · {valueText(row, 'email')}</p></div></div><div class="flex flex-wrap gap-2">{#each sourcedProducts as product (String(product.id))}<Badge variant="secondary">{valueText(product, 'name')}</Badge>{/each}</div><Badge variant="outline">{sourcedProducts.length} {isZh ? '种商品' : 'products'}</Badge></article>{/each}</div></section>
    {:else if domainResource === 'warehouses'}
    {@const rows = demoRenderers.warehouses.records(rawRows)}
      <section class="grid gap-4 md:grid-cols-3" data-warehouse-capacity-layout>{#each rows as row (String(row['id']))}<article class="rounded-lg border border-border bg-card p-4"><div class="flex items-start justify-between"><div class="flex items-center gap-3"><Building2 class="size-5 text-muted-foreground" /><div><h2 class="text-sm font-semibold">{valueText(row, 'name')}</h2><p class="text-xs text-muted-foreground">{valueText(row, 'code')} · {valueText(row, 'location')}</p></div></div><Badge variant={valueNumber(row, 'utilization') > 80 ? 'destructive' : 'outline'}>{valueNumber(row, 'utilization')}%</Badge></div><Progress class="mt-5" percent={valueNumber(row, 'utilization')} status={valueNumber(row, 'utilization') > 80 ? 'danger' : 'normal'} /><div class="mt-3 flex justify-between text-xs text-muted-foreground"><span>{isZh ? '已用容量' : 'Used capacity'}</span><span>{Math.round(valueNumber(row, 'capacity') * valueNumber(row, 'utilization') / 100)} / {valueNumber(row, 'capacity')}</span></div></article>{/each}</section>
    {:else if domainResource === 'store_client_products'}
    {@const rows = demoRenderers.store_client_products.records(rawRows)}
      <section class="grid gap-4 md:grid-cols-3" data-store-merchandising-layout>{#each rows as row (String(row['id']))}<article class="rounded-lg border border-border bg-card p-4"><div class="flex aspect-[16/7] items-center justify-center rounded-md bg-muted"><PackageSearch class="size-7 text-muted-foreground" /></div><div class="mt-4 flex items-start justify-between gap-3"><div><h2 class="text-sm font-semibold">{valueText(row, 'name')}</h2><p class="mt-1 text-xs text-muted-foreground">{valueText(row, 'category')}</p></div><p class="font-semibold">{money(valueNumber(row, 'price'))}</p></div><div class="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs"><span>{valueNumber(row, 'rating')} / 5</span><Badge variant={valueNumber(row, 'stock') < 20 ? 'secondary' : 'outline'}>{valueNumber(row, 'stock')} {isZh ? '件可售' : 'available'}</Badge></div></article>{/each}</section>
    {:else if domainResource === 'store_client_orders'}
    {@const rows = demoRenderers.store_client_orders.records(rawRows)}
      <section class="rounded-lg border border-border bg-card" data-store-order-layout><div class="grid gap-px bg-border sm:grid-cols-3">{#each ['processing', 'shipped', 'delivered'] as status (status)}<div class="bg-card p-4"><p class="text-xs text-muted-foreground">{statusLabel(status)}</p><p class="mt-2 text-2xl font-semibold">{countBy(rows, 'status', status)}</p></div>{/each}</div><div class="divide-y divide-border">{#each rows as row (String(row['id']))}<article class="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"><div><p class="text-sm font-semibold">{valueText(row, 'orderNumber')}</p><p class="mt-1 text-xs text-muted-foreground">{valueText(row, 'orderDate')}</p></div><p class="font-semibold">{money(valueNumber(row, 'totalAmount'))}</p><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge></article>{/each}</div></section>
    {:else if domainResource === 'billing_plans'}
    {@const rows = demoRenderers.billing_plans.records(rawRows)}
      <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-4" data-billing-plan-layout>{#each rows as row (String(row['id']))}<article class="rounded-lg border border-border bg-card p-5"><div class="flex items-center justify-between"><CreditCard class="size-5 text-muted-foreground" /><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge></div><h2 class="mt-5 text-lg font-semibold">{valueText(row, 'planName')}</h2><p class="mt-2 text-3xl font-semibold">{money(valueNumber(row, 'priceMonthly'))}<span class="text-sm font-normal text-muted-foreground">/{isZh ? '月' : 'mo'}</span></p><p class="mt-3 min-h-10 text-sm text-muted-foreground">{valueText(row, 'description')}</p><div class="mt-5 border-t border-border pt-3 text-sm"><span>{isZh ? '包含席位' : 'Included seats'}</span><span class="float-right font-semibold">{valueNumber(row, 'seatsIncluded')}</span></div></article>{/each}</section>
    {:else if domainResource === 'billing_invoices'}
    {@const rows = demoRenderers.billing_invoices.records(rawRows)}
      <section class="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_18rem]" data-billing-invoice-layout><div class="rounded-lg border border-border bg-card"><div class="border-b border-border p-4"><SectionHeader title={isZh ? '收款台账' : 'Collection ledger'} /></div><div class="divide-y divide-border">{#each rows as row (String(row['id']))}<article class="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"><div><p class="font-mono text-sm font-semibold">{valueText(row, 'invoiceNumber')}</p><p class="mt-1 text-xs text-muted-foreground">{valueText(row, 'periodStart')} - {valueText(row, 'periodEnd')}</p></div><p class="font-semibold">{money(valueNumber(row, 'amount'))}</p><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge></article>{/each}</div></div><aside class="rounded-lg border border-border bg-card p-4"><SectionHeader title={isZh ? '收款状态' : 'Collection status'} /><div class="mt-4 space-y-4">{#each ['paid', 'pending', 'failed', 'refunded'] as status (status)}<div class="flex items-center justify-between"><span class="text-sm text-muted-foreground">{statusLabel(status)}</span><Badge variant="outline">{countBy(rows, 'status', status)}</Badge></div>{/each}</div></aside></section>
    {:else if domainResource === 'billing_subscriptions'}
    {@const rows = demoRenderers.billing_subscriptions.records(rawRows)}
      <section class="rounded-lg border border-border bg-card" data-subscription-portfolio-layout><div class="border-b border-border p-4"><SectionHeader title={isZh ? '续费组合' : 'Renewal portfolio'} description={isZh ? '按套餐、周期和风险状态安排续费动作。' : 'Schedule renewal work by plan, cycle, and risk state.'} /></div><div class="divide-y divide-border">{#each rows as row (String(row['id']))}<article class="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(10rem,0.6fr)_auto] lg:items-center"><div><p class="text-sm font-semibold">{valueText(row, 'subscriber')}</p><p class="mt-1 text-xs text-muted-foreground">{findName(plans, row['planId'], 'planName')} · {valueText(row, 'billingCycle')}</p></div><div><p class="text-xs text-muted-foreground">{isZh ? '续费日期' : 'Renews on'}</p><p class="mt-1 text-sm">{valueText(row, 'renewsOn')}</p></div><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge></article>{/each}</div></section>
    {:else if domainResource === 'security_sessions'}
    {@const rows = demoRenderers.security_sessions.records(rawRows)}
      <section class="rounded-lg border border-border bg-card" data-session-monitor-layout>
        <div class="flex flex-wrap items-start justify-between gap-3 border-b border-border p-4">
          <SectionHeader title={isZh ? '会话活动' : 'Session activity'} description={isZh ? '按设备、地点和最近活动识别异常会话。' : 'Identify unusual sessions by device, location, and recency.'} />
          {#if rows.some((row) => !row['current'] && row['status'] !== 'revoked')}
            <Button variant="outline" size="sm" disabled={revokingSessionId !== null} onclick={() => requestSessionRevoke('others')}>
              {revokingSessionId === '*' ? (isZh ? '撤销中…' : 'Revoking…') : (isZh ? '撤销其他会话' : 'Revoke other sessions')}
            </Button>
          {/if}
        </div>
        <div class="divide-y divide-border">
          {#each rows as row (String(row['id']))}
            <article class="grid gap-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
              <span class="flex size-9 items-center justify-center rounded-md border border-border"><Activity class="size-4 text-muted-foreground" /></span>
              <div><div class="flex flex-wrap items-center gap-2"><p class="text-sm font-semibold">{valueText(row, 'device')}</p>{#if row['current']}<Badge>{isZh ? '当前' : 'Current'}</Badge>{/if}</div><p class="mt-1 font-mono text-xs text-muted-foreground">{valueText(row, 'ipAddress')} · {valueText(row, 'location')} · {valueText(row, 'lastActive')}</p></div>
              <div class="flex items-center gap-2"><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge>{#if !row['current'] && row['status'] !== 'revoked'}<Button variant="outline" size="sm" disabled={revokingSessionId !== null} onclick={() => requestSessionRevoke(row)} aria-label={`${isZh ? '撤销' : 'Revoke'} ${valueText(row, 'device')}`}>{revokingSessionId === row['id'] ? (isZh ? '撤销中…' : 'Revoking…') : (isZh ? '撤销' : 'Revoke')}</Button>{/if}</div>
            </article>
          {/each}
        </div>
      </section>
      <ConfirmDialog
        bind:open={revokeConfirmOpen}
        title={isZh ? '确认撤销会话' : 'Confirm session revocation'}
        message={pendingSessionRevoke === 'others'
          ? (isZh ? '将撤销除当前设备外的所有会话。' : 'This will revoke every session except the current device.')
          : (isZh ? '此设备需要重新登录才能继续访问。' : 'This device will need to sign in again.')}
        confirmText={isZh ? '撤销' : 'Revoke'}
        onconfirm={() => void confirmSessionRevoke()}
        oncancel={() => { pendingSessionRevoke = null; }}
      />
    {:else if domainResource === 'security_devices'}
    {@const rows = demoRenderers.security_devices.records(rawRows)}
      <section class="grid gap-4 md:grid-cols-3" data-device-trust-layout>{#each rows as row (String(row['id']))}<article class="rounded-lg border border-border bg-card p-4"><div class="flex items-center justify-between"><ShieldCheck class="size-5 text-muted-foreground" /><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge></div><h2 class="mt-4 text-sm font-semibold">{valueText(row, 'deviceName')}</h2><p class="mt-1 text-xs text-muted-foreground">{findName(users, row['ownerId'])} · {valueText(row, 'platform')}</p><p class="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">{isZh ? '登记时间' : 'Enrolled'}: {valueText(row, 'enrolledAt')}</p></article>{/each}</section>
    {:else if domainResource === 'security_allowed_ips'}
    {@const rows = demoRenderers.security_allowed_ips.records(rawRows)}
      <section class="rounded-lg border border-border bg-card" data-ip-policy-layout><div class="border-b border-border p-4"><SectionHeader title={isZh ? '网络访问规则' : 'Network access rules'} description={isZh ? '清晰区分允许网段与受限例外。' : 'Separate allowed ranges from restricted exceptions.'} /></div><div class="divide-y divide-border">{#each rows as row (String(row['id']))}<article class="grid gap-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center"><span class="flex size-9 items-center justify-center rounded-md border border-border"><KeyRound class="size-4 text-muted-foreground" /></span><div><p class="font-mono text-sm font-semibold">{valueText(row, 'cidr')}</p><p class="mt-1 text-xs text-muted-foreground">{valueText(row, 'label')} · {valueText(row, 'notes')}</p></div><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge></article>{/each}</div></section>
    {:else if domainResource === 'notifications'}
    {@const rows = demoRenderers.notifications.records(rawRows)}
      <section class="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]" data-notification-center-layout><aside class="rounded-lg border border-border bg-card p-4"><SectionHeader title={isZh ? '处理队列' : 'Triage queue'} /><div class="mt-4 space-y-3">{#each ['critical', 'warning', 'info'] as severity (severity)}<div class="flex items-center justify-between"><span class="text-sm text-muted-foreground">{severity}</span><Badge variant="outline">{countBy(rows, 'severity', severity)}</Badge></div>{/each}</div></aside><div class="rounded-lg border border-border bg-card"><div class="divide-y divide-border">{#each rows as row (String(row['id']))}<article class="grid gap-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center"><Bell class="size-4 text-muted-foreground" /><div><p class="text-sm font-semibold">{valueText(row, 'title')}</p><p class="mt-1 text-xs text-muted-foreground">{valueText(row, 'body')}</p></div><div class="flex items-center gap-2"><Badge variant={valueText(row, 'severity') === 'critical' ? 'destructive' : 'outline'}>{valueText(row, 'severity')}</Badge><Badge variant={row['read'] ? 'secondary' : 'default'}>{row['read'] ? (isZh ? '已读' : 'Read') : (isZh ? '未读' : 'Unread')}</Badge></div></article>{/each}</div></div></section>
    {:else if domainResource === 'project_planning'}
    {@const rows = demoRenderers.project_planning.records(rawRows)}
      <section class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-4" data-project-plan-layout>{#each ['planned', 'in_progress', 'review', 'completed'] as status (status)}<div class="border-t"><div class="flex items-center justify-between border-b border-border px-4 py-3"><h2 class="text-sm font-semibold">{statusLabel(status)}</h2><Badge variant="outline">{countBy(rows, 'status', status)}</Badge></div><div class="space-y-3 p-3">{#each rows.filter((row) => valueText(row, 'status') === status) as row (String(row['id']))}<article class="rounded-md border border-border bg-card p-3"><p class="text-sm font-semibold">{valueText(row, 'milestone')}</p><p class="mt-1 text-xs text-muted-foreground">{findName(users, row['ownerId'])} · {valueText(row, 'dueDate')}</p><Progress class="mt-3" value={valueNumber(row, 'confidence')} max={100} aria-label={isZh ? '信心度' : 'Confidence'} /><p class="mt-1 text-right text-xs text-muted-foreground">{valueNumber(row, 'confidence')}%</p><WorkspaceRecordLinks resource="project_planning" id={row.id} /></article>{:else}<p class="text-sm text-muted-foreground">{isZh ? '暂无里程碑' : 'No milestones'}</p>{/each}</div></div>{/each}</section>
    {:else if domainResource === 'store_admin'}
    {@const rows = demoRenderers.store_admin.records(rawRows)}
      <section class="rounded-lg border border-border bg-card" data-store-admin-layout><div class="border-b border-border p-4"><SectionHeader title={isZh ? '后台模块交付' : 'Admin module delivery'} description={isZh ? '按负责人、目标日期和评审状态推进商城能力。' : 'Deliver store capabilities by owner, target date, and review state.'} /></div><div class="divide-y divide-border">{#each rows as row (String(row['id']))}<article class="grid gap-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center"><ServerCog class="size-5 text-muted-foreground" /><div><p class="text-sm font-semibold">{valueText(row, 'module')}</p><p class="mt-1 text-xs text-muted-foreground">{findName(users, row['ownerId'])} · {valueText(row, 'targetDate')}</p></div><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge></article>{/each}</div></section>
    {:else if domainResource === 'store_services'}
    {@const rows = demoRenderers.store_services.records(rawRows)}
      <section class="grid gap-4 md:grid-cols-3" data-store-service-layout>{#each rows as row (String(row['id']))}<article class="rounded-lg border border-border bg-card p-4"><div class="flex items-center justify-between"><ServerCog class="size-5 text-muted-foreground" /><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge></div><h2 class="mt-4 text-sm font-semibold">{valueText(row, 'serviceName')}</h2><p class="mt-1 text-xs text-muted-foreground">{valueText(row, 'runtime')}</p><div class="mt-4 flex items-end justify-between border-t border-border pt-3"><span class="text-xs text-muted-foreground">{isZh ? '延迟预算' : 'Latency budget'}</span><span class="text-lg font-semibold">{valueNumber(row, 'latencyBudgetMs')} ms</span></div></article>{/each}</section>
    {:else if domainResource === 'ai_prompt'}
    {@const rows = demoRenderers.ai_prompt.records(rawRows)}
      <section class="grid gap-5 xl:grid-cols-[17rem_minmax(0,1fr)]" data-prompt-library-layout><aside class="rounded-lg border border-border bg-card p-4"><SectionHeader title={isZh ? '受众分布' : 'Audience mix'} /><div class="mt-4 space-y-3">{#each [...new Set(rows.map((row) => valueText(row, 'audience')))] as audience (audience)}<div class="flex items-center justify-between"><span class="text-sm text-muted-foreground">{audience}</span><Badge variant="outline">{countBy(rows, 'audience', audience)}</Badge></div>{/each}</div></aside><div class="divide-y divide-border rounded-lg border border-border bg-card">{#each rows as row (String(row['id']))}<article class="p-4"><div class="flex items-start justify-between gap-3"><div class="flex items-start gap-3"><Sparkles class="mt-0.5 size-4 text-muted-foreground" /><div><p class="text-sm font-semibold">{valueText(row, 'promptName')}</p><p class="mt-1 text-sm text-muted-foreground">{valueText(row, 'content')}</p></div></div><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge></div><p class="mt-3 text-xs text-muted-foreground">{valueText(row, 'audience')} · {valueNumber(row, 'usageCount')} {isZh ? '次使用' : 'uses'}</p></article>{/each}</div></section>
    {:else if domainResource === 'invoice_generator'}
    {@const rows = demoRenderers.invoice_generator.records(rawRows)}
      <p class="text-sm text-muted-foreground">{isZh ? '生成计划演示：尚未接入实际开票、定时执行或文件交付。' : 'Generation plan demo: actual invoicing, scheduled execution and file delivery are not connected.'}</p>
      <section class="rounded-lg border border-border bg-card" data-invoice-generation-layout><div class="grid gap-px bg-border sm:grid-cols-3">{#each ['planned', 'in_progress', 'review'] as status (status)}<div class="bg-card p-4"><p class="text-xs text-muted-foreground">{statusLabel(status)}</p><p class="mt-2 text-2xl font-semibold">{countBy(rows, 'status', status)}</p></div>{/each}</div><div class="divide-y divide-border">{#each rows as row (String(row['id']))}<article class="grid gap-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center"><FileClock class="size-5 text-muted-foreground" /><div><p class="text-sm font-semibold">{valueText(row, 'templateName')}</p><p class="mt-1 text-xs text-muted-foreground">{valueText(row, 'channel')} · {isZh ? '下次运行' : 'Next run'} {valueText(row, 'nextRunAt')}</p></div><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge></article>{/each}</div></section>
    {:else if domainResource === 'referral_invites'}
    {@const rows = demoRenderers.referral_invites.records(rawRows)}
      <section class="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_18rem]" data-referral-invite-layout><div class="rounded-lg border border-border bg-card"><div class="border-b border-border p-4"><SectionHeader title={isZh ? '邀请转化' : 'Invitation conversion'} /></div><div class="divide-y divide-border">{#each rows as row (String(row['id']))}<article class="grid gap-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center"><Users class="size-5 text-muted-foreground" /><div><p class="text-sm font-semibold">{valueText(row, 'inviteeEmail')}</p><p class="mt-1 text-xs text-muted-foreground">{findName(users, row['inviterId'])} · {valueText(row, 'sentAt')}</p></div><Badge variant={badgeVariant(row['status'])}>{statusLabel(row['status'])}</Badge></article>{/each}</div></div><aside class="rounded-lg border border-border bg-card p-4"><SectionHeader title={isZh ? '邀请码' : 'Invite codes'} /><div class="mt-4 space-y-3">{#each rows as row (String(row['id']))}<div class="rounded-md bg-muted px-3 py-2 font-mono text-xs">{valueText(row, 'code')}</div>{/each}</div></aside></section>

    {/if}

    <section class="divide-y border-y" aria-label={isZh ? '记录操作' : 'Record actions'}>
      {#each rawRows as row (String(row.id))}
        <div class="flex flex-wrap items-center justify-between gap-3 py-3">
          <span class="min-w-0 break-words text-sm">{String(row['name'] ?? row['title'] ?? row['milestone'] ?? row['orderNumber'] ?? row['promptName'] ?? row['invoiceNumber'] ?? row['device'] ?? row['cidr'] ?? row['id'])}</span>
          <div class="flex flex-wrap items-center gap-3">
            <WorkspaceRecordLinks resource={resourceName} id={String(row.id)} />
            {#if resourceName === 'notifications' && !row['read']}<Button size="sm" variant="outline" disabled={updatingNotification} onclick={() => void markNotificationRead(Number(row.id))}>{isZh ? '标为已读' : 'Mark read'}</Button>{/if}
            {#if resourceName === 'ai_prompt'}<Button size="sm" variant="outline" onclick={() => void copyValue(String(row['content']))}>{isZh ? '复制提示词' : 'Copy prompt'}</Button>{/if}
            {#if resourceName === 'referral_invites'}<Button size="sm" variant="outline" onclick={() => void copyValue(String(row['code']))}>{isZh ? '复制邀请码' : 'Copy invite code'}</Button>{/if}
          </div>
        </div>
      {/each}
    </section>
    {#if showRecords}
      <section class="space-y-3" data-domain-table>
        <SectionHeader title={isZh ? '完整记录' : 'All records'} description={isZh ? '保留筛选、排序、新建、编辑、详情和删除流程。' : 'Keep filtering, sorting, create, edit, show, and delete workflows.'} />
        <AutoTable {resourceName} rendering={demoRendering(resourceName)} />
      </section>
    {/if}
  {/if}
</ContentPageShell>
