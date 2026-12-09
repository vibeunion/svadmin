<script lang="ts">
  import { useList, useUpdate } from '@svadmin/core';
  import {
    AdvancedDetailTemplate,
    Badge,
    BasicDetailTemplate,
    Button,
    Grid,
    ProCard,
    ProDescriptions,
    SegmentedControl,
    Statistic,
    Steps,
    Timeline,
    toast,
  } from '@svadmin/ui';
  import type { ProDescriptionItem } from '@svadmin/ui';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';
  import {
    DETAIL_DESCRIPTION_ITEMS,
    getLedgerStatusEnum,
    getWorkspaceActivities,
  } from './demo-data';
  import { useTemplateI18n } from './template-i18n';

  let {
    mode = 'basic',
    onNavigate,
  }: {
    mode?: 'basic' | 'advanced';
    onNavigate?: (routeId: string) => void;
  } = $props();

  const ti = useTemplateI18n();
  const ordersQuery = useList({ resource: demoContracts.sales_orders, pagination: { mode: 'off' } });
  const orders = $derived(demoRenderers.sales_orders.records(ordersQuery.data?.data ?? []));
  const primaryOrder = $derived(orders[0]);
  const updateOrder = useUpdate({
    resource: demoContracts.sales_orders,
    get id() { return primaryOrder?.id ?? 1; },
  });

  const statusEnum = $derived(getLedgerStatusEnum(ti.isZh));
  const activities = $derived(getWorkspaceActivities(ti.isZh));

  let editedOverrides = $state<Record<string, unknown>>({});
  let detailTab = $state<'details' | 'rules'>('details');
  let logTab = $state<'all' | 'approval' | 'system'>('all');

  const items = $derived<ProDescriptionItem[]>(
    primaryOrder
      ? [
          { key: 'orderNumber', label: ti.text('Order #', '订单编号'), value: editedOverrides['orderNumber'] ?? primaryOrder.orderNumber, copyable: true },
          { key: 'customerName', label: ti.text('Customer', '客户名称'), value: editedOverrides['customerName'] ?? primaryOrder.customerName, editable: true },
          { key: 'status', label: ti.text('Status', '订单状态'), value: editedOverrides['status'] ?? primaryOrder.status, valueEnum: statusEnum, editable: true },
          { key: 'totalAmount', label: ti.text('Amount', '订单金额'), value: editedOverrides['totalAmount'] ?? primaryOrder.totalAmount, type: 'money' },
          { key: 'orderDate', label: ti.text('Order Date', '下单日期'), value: editedOverrides['orderDate'] ?? primaryOrder.orderDate, type: 'date' },
          { key: 'shippingDate', label: ti.text('Shipping Date', '发货日期'), value: editedOverrides['shippingDate'] ?? primaryOrder.shippingDate, type: 'date' },
        ]
      : DETAIL_DESCRIPTION_ITEMS.map((item) => ({
          ...item,
          value: editedOverrides[item.key] ?? item.value,
          ...(item.key === 'status' ? { valueEnum: statusEnum } : {}),
        })),
  );

  const nestedBillingItems = $derived<ProDescriptionItem[]>([
    { key: 'sla', label: ti.text('Contract SLA', '服务等级 SLA'), value: 99.95, type: 'percent', scale: '100' },
    { key: 'billingCycle', label: ti.text('Billing Cycle', '结算周期'), value: ti.text('Monthly · Auto-Invoice', '按月自动开票') },
    { key: 'region', label: ti.text('Fulfillment Region', '履约节点'), value: 'us-east-1 (Multi-AZ)' },
    { key: 'quorum', label: ti.text('Approval Quorum', '复核机制'), value: ti.text('2 Reviewers Required', '双人复核') },
  ]);

  const approvalSteps = $derived([
    { title: ti.text('Submitted', '已提交'), description: ti.text('By Avery Chen', '陈星宇发起') },
    { title: ti.text('Security & FinOps Review', '风控与财务审核'), description: ti.text('Active sign-off', '当前审批中') },
    { title: ti.text('Fulfillment & Dispatch', '出库履约'), description: ti.text('Scheduled rollout', '待调度执行') },
  ]);

  const comparisonRows = $derived([
    [ti.text('Target Region', '部署区域'), 'us-east-1 (Multi-AZ)', 'us-east-1 (Single-AZ)'],
    [ti.text('Review Quorum', '审批人数'), ti.text('2 Approvers', '2 位审批人'), ti.text('1 Approver', '1 位审批人')],
    [ti.text('Audit Retention', '审计留存'), ti.text('365 days', '365 天'), ti.text('90 days', '90 天')],
  ]);

  const operationLogs = $derived([
    { id: 'log1', category: 'approval' as const, type: ti.text('Approval Sign-off', '审批签署'), operator: 'Avery Chen', result: ti.text('Approved', '已通过'), updatedAt: '2026-12-06 09:15', note: ti.text('Verified PO match', '已完成采购单比对') },
    { id: 'log2', category: 'system' as const, type: ti.text('Inventory Lock', '库存锁定'), operator: 'System Bot', result: ti.text('Succeeded', '成功'), updatedAt: '2026-12-06 09:20', note: ti.text('Reserved 12 units in WH-MAIN', '主仓锁定 12 件库存') },
    { id: 'log3', category: 'approval' as const, type: ti.text('Risk Audit', '风控复检'), operator: 'Elena Rostova', result: ti.text('In Review', '复核中'), updatedAt: '2026-12-06 10:05', note: ti.text('Pending secondary check', '等待二级确认') },
    { id: 'log4', category: 'system' as const, type: ti.text('Carrier Dispatch', '物流调度'), operator: 'Dispatch Worker', result: ti.text('Queued', '排队中'), updatedAt: '2026-12-06 10:30', note: ti.text('Waybill allocated', '已分配运单号') },
  ]);

  const visibleLogs = $derived(
    logTab === 'all' ? operationLogs : operationLogs.filter((l) => l.category === logTab),
  );

  const detailTabOptions = $derived([
    { value: 'details' as const, label: ti.text('Details', '详情概览') },
    { value: 'rules' as const, label: ti.text('Rules & Policies', '规则与策略') },
  ]);

  const logTabOptions = $derived([
    { value: 'all' as const, label: ti.text('Operation Log 1 (All)', '操作日志一（全部）') },
    { value: 'approval' as const, label: ti.text('Operation Log 2 (Approvals)', '操作日志二（审批）') },
    { value: 'system' as const, label: ti.text('Operation Log 3 (System)', '操作日志三（系统）') },
  ]);

  async function handleEdit(key: string, value: unknown): Promise<void> {
    editedOverrides = { ...editedOverrides, [key]: value };
    if (primaryOrder) {
      await updateOrder.mutation.mutateAsync({ variables: { [key]: value } });
    }
    toast.success(ti.text(`Updated "${key}"`, `已更新 "${key}"`));
  }
</script>

{#if mode === 'basic'}
  <BasicDetailTemplate
    title={ti.text('Request Specification Detail', '基础详情页')}
    description={ti.text(
      'Read-only record summary, approval stage indicator, and parameter diff.',
      '展示只读记录属性、审批进度条、参数变更对比及关联记录列表。',
    )}
  >
    {#snippet actions()}
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('advanced-detail')}>
        {ti.text('Advanced detail', '高级详情页')}
      </Button>
      <Button size="sm" onclick={() => onNavigate?.('group-form')}>
        {ti.text('Clone request', '复制申请')}
      </Button>
    {/snippet}

    {#snippet steps()}
      <Steps current={1} items={approvalSteps} />
    {/snippet}

    {#snippet details()}
      <ProDescriptions title={ti.text('Core Attributes', '核心属性')} {items} bordered columns={2} />
    {/snippet}

    {#snippet summary()}
      <ProCard title={ti.text('Approval Timeline', '审批时间线')} headerBordered>
        <Timeline items={activities} />
      </ProCard>
    {/snippet}

    {#snippet comparison()}
      <ProCard title={ti.text('Parameter Comparison', '参数变更对比')} headerBordered>
        <div class="divide-y divide-border/60 text-xs">
          {#each comparisonRows as [label, nextVal, prevVal] (label)}
            <div class="grid grid-cols-3 gap-3 py-2">
              <span class="font-medium text-foreground">{label}</span>
              <span class="text-primary">{nextVal}</span>
              <span class="text-muted-foreground">{ti.text('Prev:', '原值：')} {prevVal}</span>
            </div>
          {/each}
        </div>
      </ProCard>
    {/snippet}

    {#snippet history()}
      <ProCard title={ti.text('Linked Records', '关联订单记录')} headerBordered>
        <div class="divide-y divide-border/60 text-xs">
          {#each orders.slice(0, 3) as record (record.id)}
            <div class="flex items-center justify-between py-2">
              <div><strong class="text-foreground">{record.orderNumber}</strong><p class="text-muted-foreground">{record.customerName} · ${record.totalAmount}</p></div>
              <Badge variant="secondary">{record.status}</Badge>
            </div>
          {/each}
        </div>
      </ProCard>
    {/snippet}
  </BasicDetailTemplate>
{:else}
  <AdvancedDetailTemplate
    title={ti.text('Advanced Case Workbench', '高级详情工作台')}
    eyebrow={primaryOrder ? `${ti.text('Order', '单号')} · ${primaryOrder.orderNumber}` : 'OPS-2026-0184'}
    description={ti.text(
      'Header stats, Details/Rules tabs, multi-step approval progress, nested ProDescriptions, and 3-tab operation logs.',
      '包含顶部状态与金额汇总、详情/规则页签、多步流程进度、嵌套属性面板及三标签操作日志表。',
    )}
  >
    {#snippet actions()}
      <div class="flex flex-wrap items-center gap-2">
        <SegmentedControl options={detailTabOptions} bind:value={detailTab} ariaLabel={ti.text('Detail tabs', '详情标签切换')} />
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('basic-detail')}>
          {ti.text('Basic detail', '基础详情')}
        </Button>
        <Button size="sm" onclick={() => toast.success(ti.text('Escalation dispatched to on-call', '已升级通知值守工程师'))}>
          {ti.text('Escalate', '升级加急')}
        </Button>
      </div>
    {/snippet}

    {#snippet metrics()}
      <Grid columns={3} gap="sm">
        <Statistic
          title={ti.text('Order Status', '当前状态')}
          value={String(editedOverrides['status'] ?? primaryOrder?.status ?? 'review').toUpperCase()}
        />
        <Statistic
          title={ti.text('Order Amount', '订单金额')}
          value={primaryOrder?.totalAmount ?? 6495}
          prefix="$"
          trend="up"
          trendLabel={ti.text('Verified', '已核验')}
        />
        <Statistic
          title={ti.text('SLA Target', '目标可用率')}
          value={99.95}
          precision={2}
          suffix="%"
        />
      </Grid>
    {/snippet}

    {#snippet details()}
      <div class="space-y-4">
        <ProCard title={ti.text('Approval Progress', '流程审批进度')} headerBordered>
          <Steps current={1} items={approvalSteps} />
        </ProCard>

        {#if detailTab === 'details'}
          <ProDescriptions
            title={ti.text('Editable Case Metadata (click edit icon)', '可编辑订单元数据（点击图标行内修改）')}
            {items}
            bordered
            editable
            onedit={handleEdit}
            columns={2}
          />
          <ProDescriptions
            title={ti.text('Fulfillment & Billing Rules (Nested)', '履约与结算规则（嵌套区块）')}
            items={nestedBillingItems}
            bordered
            columns={2}
          />
        {:else}
          <ProCard title={ti.text('Governance & Escalation Rules', '治理与升级规则')} headerBordered>
            <div class="divide-y divide-border/60 text-xs">
              {#each comparisonRows as [label, nextVal, prevVal] (label)}
                <div class="grid grid-cols-3 gap-3 py-2.5">
                  <span class="font-medium text-foreground">{label}</span>
                  <span class="text-primary">{nextVal}</span>
                  <span class="text-muted-foreground">{ti.text('Baseline:', '基线：')} {prevVal}</span>
                </div>
              {/each}
            </div>
          </ProCard>
        {/if}

        <ProCard title={ti.text('Operation Logs', '多标签操作日志')} headerBordered>
          {#snippet extra()}
            <SegmentedControl options={logTabOptions} bind:value={logTab} ariaLabel={ti.text('Operation log tabs', '操作日志分类')} />
          {/snippet}
          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead>
                <tr class="border-b border-border text-muted-foreground">
                  <th class="py-2 text-start font-medium">{ti.text('Operation Type', '操作类型')}</th>
                  <th class="py-2 text-start font-medium">{ti.text('Operator', '执行人')}</th>
                  <th class="py-2 text-start font-medium">{ti.text('Result', '执行结果')}</th>
                  <th class="py-2 text-start font-medium">{ti.text('Time', '操作时间')}</th>
                  <th class="py-2 text-start font-medium">{ti.text('Notes', '备注')}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border/60">
                {#each visibleLogs as row (row.id)}
                  <tr>
                    <td class="py-2 font-medium text-foreground">{row.type}</td>
                    <td class="py-2 text-muted-foreground">{row.operator}</td>
                    <td class="py-2"><Badge variant="secondary">{row.result}</Badge></td>
                    <td class="py-2 tabular-nums text-muted-foreground">{row.updatedAt}</td>
                    <td class="py-2 text-muted-foreground">{row.note}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        </ProCard>
      </div>
    {/snippet}

    {#snippet activity()}
      <ProCard title={ti.text('Audit Stream', '审计动态流')} headerBordered>
        <Timeline items={activities} />
      </ProCard>
    {/snippet}

    {#snippet related()}
      <ProCard title={ti.text('Related Workspaces', '关联客户与订单')} headerBordered>
        <div class="divide-y divide-border/60 text-xs">
          {#each orders.slice(0, 3) as record (record.id)}
            <div class="flex items-center justify-between py-2">
              <span class="font-medium text-foreground">{record.customerName}</span>
              <span class="tabular-nums text-muted-foreground">${record.totalAmount}</span>
            </div>
          {/each}
        </div>
      </ProCard>
    {/snippet}
  </AdvancedDetailTemplate>
{/if}
