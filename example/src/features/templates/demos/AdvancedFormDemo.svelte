<script lang="ts">
  import { useCreate } from '@svadmin/core';
  import {
    AdvancedFormTemplate,
    Badge,
    Button,
    EditableTable,
    FooterToolbar,
    Modal,
    ProCard,
    ProForm,
    ProFormGroup,
    ResultTemplate,
    toast,
    type EditableTableColumn,
  } from '@svadmin/ui';
  import {
    ProFormDigit,
    ProFormSelect,
    ProFormSegmented,
    ProFormText,
    type ProFormInstance,
  } from '@svadmin/ui/components/pro-form/index.js';
  import type { FooterToolbarErrorItem } from '@svadmin/ui/components/FooterToolbar.svelte';
  import { demoContracts } from '../../../resource-contracts';
  import { useTemplateI18n } from './template-i18n';

  let {
    onNavigate,
    onPublished,
  }: {
    onNavigate?: (routeId: string) => void;
    onPublished?: (subtitle: string) => void;
  } = $props();

  const ti = useTemplateI18n();
  const createTodo = useCreate({ resource: demoContracts.todos });

  let formValues = $state<Record<string, unknown>>({
    warehouseName: 'Primary Warehouse',
    scheduleCron: '0 */2 * * *',
    replicationMode: 'async',
    retentionDays: 30,
    targetRegion: 'us-east-1',
  });
  let formApi: ProFormInstance | undefined;
  let approvers = $state<Array<Record<string, unknown>>>([
    { id: 'u1', name: 'Mina Park', role: 'Lead Approver', weight: 2 },
    { id: 'u2', name: 'Noah Silva', role: 'Security Reviewer', weight: 1 },
  ]);
  let errors = $state<FooterToolbarErrorItem[]>([]);
  let payloadModalOpen = $state(false);
  let completedResult = $state(false);
  let submittedSummary = $state('');

  const warehouseName = $derived(String(formValues['warehouseName'] ?? ''));
  const scheduleCron = $derived(String(formValues['scheduleCron'] ?? ''));
  const replicationMode = $derived(String(formValues['replicationMode'] ?? 'async'));
  const retentionDays = $derived(Number(formValues['retentionDays'] ?? 30));
  const targetRegion = $derived(String(formValues['targetRegion'] ?? 'us-east-1'));

  const replicationOptions = $derived([
    { value: 'sync', label: ti.text('Synchronous', '强同步') },
    { value: 'async', label: ti.text('Async Stream', '异步流式') },
    { value: 'snapshot', label: ti.text('Hourly Snapshot', '小时快照') },
  ]);

  const regionOptions = $derived([
    { value: 'us-east-1', label: ti.text('US East (Virginia)', '美东 (弗吉尼亚)') },
    { value: 'eu-central-1', label: ti.text('EU Central (Frankfurt)', '欧洲 (法兰克福)') },
    { value: 'ap-southeast-1', label: ti.text('AP Southeast (Singapore)', '亚太 (新加坡)') },
  ]);

  const approverColumns = $derived<EditableTableColumn[]>([
    { key: 'name', label: ti.text('Reviewer Name', '审批人'), type: 'text', required: true },
    { key: 'role', label: ti.text('Approval Role', '审批角色'), type: 'text', required: true },
    { key: 'weight', label: ti.text('Vote Weight', '权重'), type: 'number', min: 1, max: 5 },
  ]);

  const payloadPreview = $derived(
    JSON.stringify(
      {
        warehouseName: warehouseName.trim(),
        scheduleCron: scheduleCron.trim(),
        replicationMode,
        retentionDays: retentionDays || 30,
        targetRegion,
        approvers,
      },
      null,
      2,
    ),
  );

  function applyPreset(preset: 'latency' | 'cost' | 'compliance'): void {
    const patch = preset === 'latency'
      ? { replicationMode: 'sync', scheduleCron: '*/5 * * * *', retentionDays: 14 }
      : preset === 'cost'
        ? { replicationMode: 'snapshot', scheduleCron: '0 2 * * *', retentionDays: 7 }
        : { replicationMode: 'async', scheduleCron: '0 * * * *', retentionDays: 365 };
    formValues = { ...formValues, ...patch };
    formApi?.setFieldsValue(patch);
    toast.info(ti.text(`Applied ${preset} pipeline preset`, `已应用 ${preset} 预设模板`));
  }

  function addApprover(): void {
    const idx = approvers.length + 1;
    approvers = [
      ...approvers,
      { id: `u-${idx}`, name: ti.text(`Reviewer ${idx}`, `审批人 ${idx}`), role: ti.text('Auditor', '审计员'), weight: 1 },
    ];
  }

  async function handlePipelineFinish(vals: Record<string, unknown>): Promise<void> {
    errors = [];
    const name = String(vals['warehouseName'] ?? '').trim();
    const cron = String(vals['scheduleCron'] ?? '').trim();
    const mode = String(vals['replicationMode'] ?? 'async');
    try {
      await createTodo.mutation.mutateAsync({
        variables: {
          title: `Pipeline ${name}`,
          assigneeId: 1,
          dueDate: '2026-12-20',
          priority: 'high',
          status: 'pending',
          completed: false,
          notes: `Cron ${cron} · ${mode} (${approvers.length} approvers)`,
        },
      });
    } catch {
      // Offline preview fallback
    }
    const summaryText = ti.text(
      `Saved pipeline "${name}" (${mode} · ${targetRegion}, ${approvers.length} approvers, cron ${cron}).`,
      `已保存同步管道 "${name}"（模式 ${mode} · ${targetRegion}，${approvers.length} 位审批人，周期 ${cron}）。`,
    );
    submittedSummary = summaryText;
    onPublished?.(summaryText);
    completedResult = true;
  }

  async function submitAdvanced(): Promise<void> {
    if (formApi) {
      await formApi.submit();
      return;
    }
    await handlePipelineFinish(formValues);
  }
</script>

{#if completedResult}
  <ResultTemplate
    status="success"
    title={ti.text('Pipeline Configuration Saved', '数据管道配置已发布')}
    subtitle={submittedSummary}
    detailItems={[
      { label: ti.text('Warehouse', '数据仓库'), value: warehouseName },
      { label: ti.text('Sync Cron', '同步周期'), value: scheduleCron },
      { label: ti.text('Replication Mode', '同步模式'), value: replicationMode },
      { label: ti.text('Target Region', '目标区域'), value: targetRegion },
    ]}
    primaryAction={{
      label: ti.text('Edit configuration', '继续编辑配置'),
      onclick: () => { completedResult = false; },
    }}
    secondaryAction={{
      label: ti.text('Open search table', '查看台账'),
      onclick: () => onNavigate?.('search-table'),
    }}
  />
{:else}
<AdvancedFormTemplate
  title={ti.text('Advanced Pipeline Request', '高级数据管道表单')}
  description={ti.text(
    'Multi-card ProFormGroups with ProForm rules, EditableTable reviewer roster, JSON preview modal, and FooterToolbar error summary.',
    '结合多组 ProFormGroup 与 ProForm 校验规则、可编辑审批人表格、JSON 负载预览及吸底异常汇总工具栏。',
  )}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => applyPreset('latency')}>{ti.text('Low latency', '低延迟预设')}</Button>
    <Button variant="outline" size="sm" onclick={() => applyPreset('compliance')}>{ti.text('Compliance', '合规归档预设')}</Button>
    <Button variant="outline" size="sm" onclick={() => { payloadModalOpen = true; }}>{ti.text('Preview payload', '预览配置')}</Button>
  {/snippet}

  {#snippet form()}
    <ProForm
      bind:values={formValues}
      formRef={(api) => { formApi = api; }}
      submitter={false}
      onFinish={handlePipelineFinish}
      onFinishFailed={(info) => {
        const labelMap: Record<string, string> = {
          warehouseName: ti.text('Warehouse Name', '数据仓库名称'),
          scheduleCron: ti.text('Sync Schedule', '同步调度表达式'),
          retentionDays: ti.text('Snapshot Retention', '快照留存天数'),
        };
        errors = info.errorFields.map((ef) => ({
          field: ef.name,
          label: labelMap[ef.name] ?? ef.name,
          message: ef.errors[0] ?? ti.text('Invalid field', '字段校验失败'),
        }));
        toast.error(ti.text('Resolve highlighted validation errors in the toolbar popover.', '请先修复底部工具栏提示的校验错误。'));
      }}
      onValuesChange={() => {
        if (errors.length > 0) errors = [];
      }}
      class="space-y-4"
    >
      <ProFormGroup title={ti.text('Warehouse & Replication', '仓库与同步策略')} collapsible grid rowProps={{ gutter: 12 }}>
        <ProFormText
          name="warehouseName"
          label={ti.text('Warehouse Name', '数据仓库名称')}
          placeholder={ti.text('Required', '必填')}
          colProps={{ span: 24, md: 12 }}
          required
          rules={[{ required: true, message: ti.text('Warehouse name is required', '数据仓库名称不能为空') }]}
        />
        <ProFormText
          name="scheduleCron"
          label={ti.text('Sync Schedule (Cron)', '同步调度 Cron')}
          placeholder="0 */2 * * *"
          colProps={{ span: 24, md: 12 }}
          required
          rules={[
            { required: true, message: ti.text('Cron schedule is required', '同步调度表达式不能为空') },
            { pattern: /^(\S+\s+){4}\S+$/, message: ti.text('Expected 5-field cron expression', '请输入 5 段式 Cron 表达式') },
          ]}
        />
        <ProFormSegmented
          name="replicationMode"
          label={ti.text('Replication Mode', '同步模式')}
          ariaLabel={ti.text('Replication mode', '同步模式')}
          options={replicationOptions}
          colProps={{ span: 24, md: 12 }}
        />
        <ProFormDigit
          name="retentionDays"
          label={ti.text('Snapshot Retention (Days)', '快照留存天数')}
          min={1}
          max={3650}
          colProps={{ span: 24, md: 6 }}
          rules={[{ required: true, message: ti.text('Retention days is required', '留存天数不能为空') }]}
        />
        <ProFormSelect
          name="targetRegion"
          label={ti.text('Target Region', '目标集群区域')}
          options={regionOptions}
          colProps={{ span: 24, md: 6 }}
        />
      </ProFormGroup>

      <ProCard title={ti.text('Assigned Reviewers', '审批人名单')} subTitle={ti.text('EditableTable inline roster', '支持单元格行内编辑')} headerBordered>
        {#snippet extra()}
          <Button variant="outline" size="sm" onclick={addApprover}>{ti.text('+ Add reviewer', '+ 新增审批人')}</Button>
        {/snippet}
        <EditableTable
          columns={approverColumns}
          bind:data={approvers}
          rowKey="id"
          recordCreatorProps={false}
        />
      </ProCard>
    </ProForm>
  {/snippet}

  {#snippet summary()}
    <ProCard title={ti.text('Policy Guardrails', '策略合规校验')} headerBordered>
      <div class="space-y-2 text-xs text-muted-foreground">
        <p>
          {ti.text(
            'Changes affecting production clusters require at least 1 security reviewer.',
            '涉及生产集群的同步管道变更需至少包含 1 名安全审批人。',
          )}
        </p>
        <div class="flex flex-wrap gap-2">
          <Badge variant={approvers.length >= 2 ? 'default' : 'secondary'}>
            {ti.text(`${approvers.length} reviewers active`, `${approvers.length} 位审批人`)}
          </Badge>
          <Badge variant="outline">{replicationMode} · {retentionDays}d · {targetRegion}</Badge>
        </div>
      </div>
    </ProCard>
  {/snippet}

  {#snippet footer()}
    <div class="w-full">
      <FooterToolbar fixed={false} {errors}>
        {#snippet extra()}
          <span class="text-xs text-muted-foreground">
            {ti.text(`Draft synced · ${approvers.length} approvers`, `草稿已同步 · ${approvers.length} 位审批人`)}
          </span>
        {/snippet}
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('result-error')}>
          {ti.text('Preview error state', '预览失败页')}
        </Button>
        <Button size="sm" onclick={submitAdvanced}>
          {ti.text('Submit pipeline', '提交管道')}
        </Button>
      </FooterToolbar>
    </div>
  {/snippet}
</AdvancedFormTemplate>
{/if}

<Modal.Root bind:open={payloadModalOpen}>
  <Modal.Content>
    <Modal.Header>
      <Modal.Title>{ti.text('Pipeline Request Payload', '管道请求负载')}</Modal.Title>
      <Modal.Description>{ti.text('Serialized JSON payload validated before DataProvider submission.', '提交至 DataProvider 前的标准化配置结构。')}</Modal.Description>
    </Modal.Header>
    <pre class="max-h-72 overflow-auto rounded-md border border-border bg-muted/40 p-3 font-mono text-xs text-foreground">{payloadPreview}</pre>
    <Modal.Footer>
      <Button size="sm" onclick={() => { payloadModalOpen = false; }}>{ti.text('Close', '关闭')}</Button>
    </Modal.Footer>
  </Modal.Content>
</Modal.Root>
