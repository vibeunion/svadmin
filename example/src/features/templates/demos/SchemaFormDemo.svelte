<script lang="ts">
  import { untrack } from 'svelte';
  import {
    Badge,
    BetaSchemaForm,
    Button,
    PageHeader,
    ProCard,
    SegmentedControl,
    toast,
    type SchemaFormLayoutType,
  } from '@svadmin/ui';
  import type { BetaSchemaColumn, BetaSchemaStepConfig } from '@svadmin/ui/components/beta-schema-columns.js';
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();
  void untrack(() => onNavigate);

  const ti = useTemplateI18n();

  const orderColumns = $derived<BetaSchemaColumn[]>([
    {
      title: ti.text('Order kind', '订单类型'),
      dataIndex: 'kind',
      valueType: 'select',
      initialValue: 'standard',
      required: true,
      valueEnum: {
        standard: { text: ti.text('Standard', '标准订单') },
        priority: { text: ti.text('Priority', '加急订单') },
      },
    },
    {
      title: ti.text('Customer tier', '客户等级'),
      dataIndex: 'tier',
      valueType: 'select',
      initialValue: 'gold',
      required: true,
      valueEnum: {
        gold: { text: ti.text('Gold', '金牌客户') },
        silver: { text: ti.text('Silver', '银牌客户') },
      },
    },
    {
      title: ti.text('Prepaid', '预付结算'),
      dataIndex: 'prepaid',
      valueType: 'switch',
      initialValue: false,
    },
    {
      title: ti.text('Escalation dependency', '加急升级责任人'),
      dataIndex: 'priorityDependency',
      valueType: 'dependency',
      dependencies: ['kind'],
      columns: (vals: Record<string, unknown>) => vals['kind'] === 'priority'
        ? [{ dataIndex: 'escalationOwner', valueType: 'text', title: ti.text('Escalation owner', '升级负责人'), placeholder: ti.text('e.g. Ops On-Call', '例如：值守工程师') }]
        : [],
    },
  ]);

  const pricingColumns = $derived<BetaSchemaColumn[]>([
    {
      title: ti.text('Base price', '基础费用'),
      dataIndex: 'basePrice',
      valueType: 'money',
      initialValue: 120,
      min: 0,
      required: true,
    },
    {
      title: ti.text('Service fee', '服务费'),
      dataIndex: 'serviceFee',
      valueType: 'digit',
      initialValue: 8,
      min: 0,
      required: true,
    },
    {
      title: ti.text('Shipping fee', '配送费'),
      dataIndex: 'shippingFee',
      valueType: 'digit',
      initialValue: 12,
      min: 0,
      required: true,
    },
    {
      title: ti.text('Approval limit', '审批上限'),
      dataIndex: 'limit',
      valueType: 'digit',
      initialValue: 140,
      min: 0,
      required: true,
    },
    {
      title: ti.text('Confidence rating', '信心评分'),
      dataIndex: 'confidenceRating',
      valueType: 'rate',
      initialValue: 4,
      min: 0,
      max: 5,
    },
  ]);

  const flatColumns = $derived<BetaSchemaColumn[]>([...orderColumns, ...pricingColumns]);
  const stepConfigs = $derived<BetaSchemaStepConfig[]>([
    { title: ti.text('Order Info', '订单属性'), description: ti.text('Kind & customer tier', '选择订单类型与等级') },
    { title: ti.text('Pricing & Approval', '报价与审批'), description: ti.text('Fees, limit & rating', '填写费用与审批阈值') },
  ]);

  let layoutType = $state<SchemaFormLayoutType>('Form');
  let modalOpen = $state(false);
  let viewTab = $state<'form' | 'schema' | 'payload'>('form');
  let lastPayload = $state<Record<string, unknown> | null>(null);
  let formValue = $state<Record<string, unknown>>({});

  const layoutOptions = $derived([
    { value: 'Form' as const, label: 'Form' },
    { value: 'ModalForm' as const, label: 'ModalForm' },
    { value: 'DrawerForm' as const, label: 'DrawerForm' },
    { value: 'QueryFilter' as const, label: 'QueryFilter' },
    { value: 'StepsForm' as const, label: 'StepsForm' },
  ]);

  const tabOptions = $derived([
    { value: 'form' as const, label: ti.text('Interactive Form', '交互表单') },
    { value: 'schema' as const, label: ti.text('Schema Columns', 'Schema 定义') },
    { value: 'payload' as const, label: ti.text('Submitted Payload', '提交结果') },
  ]);

  function handleSchemaFinish(payload: Record<string, unknown>): void {
    lastPayload = payload;
    modalOpen = false;
    toast.success(ti.text('BetaSchemaForm validated cleanly', 'Schema 表单校验通过'));
  }
</script>

<div class="space-y-4">
  <PageHeader
    title={ti.text('JSON Schema & BetaSchemaForm', 'Schema 动态表单引擎')}
    description={ti.text(
      'Dynamic BetaSchemaForm supporting live layoutType switching (Form, ModalForm, DrawerForm, QueryFilter, StepsForm).',
      '基于 BetaSchemaForm 实现一份列配置驱动五种表单形态（Form / ModalForm / DrawerForm / QueryFilter / StepsForm）实时切换。',
    )}
  >
    {#snippet actions()}
      <SegmentedControl options={tabOptions} bind:value={viewTab} ariaLabel={ti.text('Schema view', '视图切换')} />
    {/snippet}
  </PageHeader>

  <ProCard title={ti.text('Layout Type Switcher', '表单形态切换')} headerBordered>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <SegmentedControl options={layoutOptions} bind:value={layoutType} ariaLabel={ti.text('BetaSchemaForm layout type', '表单布局形态')} />
      {#if layoutType === 'ModalForm' || layoutType === 'DrawerForm'}
        <Button size="sm" onclick={() => { modalOpen = true; }}>
          {ti.text(`Open ${layoutType}`, `打开 ${layoutType}`)}
        </Button>
      {/if}
    </div>
  </ProCard>

  {#if viewTab === 'form'}
    <ProCard title={ti.text(`Order Configuration (${layoutType})`, `订单配置 (${layoutType})`)} headerBordered>
      {#if layoutType === 'StepsForm'}
        <BetaSchemaForm
          layoutType="StepsForm"
          columns={[orderColumns, pricingColumns]}
          steps={stepConfigs}
          bind:value={formValue}
          submitText={ti.text('Review request', '提交审核')}
          onFinish={handleSchemaFinish}
        />
      {:else}
        <BetaSchemaForm
          {layoutType}
          columns={flatColumns}
          bind:value={formValue}
          bind:open={modalOpen}
          title={ti.text('BetaSchemaForm Order Request', 'Schema 动态订单配置')}
          triggerText={ti.text(`Open ${layoutType}`, `打开 ${layoutType}`)}
          grid={layoutType === 'Form'}
          colProps={{ span: 12 }}
          cols={3}
          submitText={ti.text('Review request', '提交审核')}
          onFinish={handleSchemaFinish}
        />
      {/if}
    </ProCard>
  {:else if viewTab === 'schema'}
    <ProCard title={ti.text('BetaSchemaColumn Definition', '列配置定义')} headerBordered>
      <pre class="overflow-x-auto rounded bg-muted/50 p-3 text-xs font-mono text-foreground">{JSON.stringify(flatColumns, null, 2)}</pre>
    </ProCard>
  {:else}
    <ProCard title={ti.text('Latest Validated Output', '最新校验输出')} headerBordered>
      {#snippet extra()}
        <Badge variant="secondary">{lastPayload ? ti.text('Submitted', '已提交') : ti.text('Waiting', '待提交')}</Badge>
      {/snippet}
      <pre class="overflow-x-auto rounded bg-muted/50 p-3 text-xs font-mono text-foreground">{JSON.stringify(lastPayload ?? { hint: ti.text('Submit the form to inspect computed values', '提交表单后查看输出负载') }, null, 2)}</pre>
    </ProCard>
  {/if}
</div>
