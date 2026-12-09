<script lang="ts">
  import { untrack } from 'svelte';
  import {
    Badge,
    Button,
    Checkbox,
    EditableTable,
    GroupFormTemplate,
    Input,
    Modal,
    ProCard,
    ProForm,
    ProFormGroup,
    SegmentedControl,
    Textarea,
    Timeline,
    toast,
    type EditableTableColumn,
  } from '@svadmin/ui';
  import type { TemplateLedgerRecord } from './demo-data';
  import { useTemplateI18n } from './template-i18n';

  let {
    initialName = '',
    onNavigate,
    onPublished,
  }: {
    initialName?: string;
    onNavigate?: (routeId: string) => void;
    onPublished?: (subtitle: string, record?: TemplateLedgerRecord) => void;
  } = $props();

  const ti = useTemplateI18n();
  let workspaceName = $state(untrack(() => initialName));
  let owner = $state('Avery Chen');
  let region = $state('us-east-1');
  let quotaGb = $state('250');
  let description = $state('');
  let retentionPolicy = $state<'30d' | '90d' | '365d'>('90d');
  let alertEmail = $state('ops-alerts@example.com');
  let auditRequired = $state(true);
  let simulateFailure = $state(false);
  let previewOpen = $state(false);
  let statusKind = $state<'idle' | 'draft' | 'failed'>(untrack(() => (initialName.trim() ? 'draft' : 'idle')));
  let customStatusMessage = $state('');

  let memberRows = $state<Array<Record<string, unknown>>>([
    { id: 'm1', name: 'Avery Chen', role: 'Admin', quotaShare: 60 },
    { id: 'm2', name: 'Mina Park', role: 'Reviewer', quotaShare: 40 },
  ]);

  const memberColumns = $derived<EditableTableColumn[]>([
    { key: 'name', label: ti.text('Member', '成员姓名'), type: 'text', required: true },
    {
      key: 'role',
      label: ti.text('Role', '权限角色'),
      type: 'select',
      options: [
        { label: ti.text('Admin', '管理员'), value: 'Admin' },
        { label: ti.text('Reviewer', '审核员'), value: 'Reviewer' },
        { label: ti.text('Viewer', '只读'), value: 'Viewer' },
      ],
    },
    { key: 'quotaShare', label: ti.text('Quota %', '配额占比 %'), type: 'number', min: 1, max: 100 },
  ]);

  const statusMessage = $derived(
    customStatusMessage ||
      (statusKind === 'draft' && untrack(() => initialName.trim())
        ? ti.text(
            `Started a new workspace draft for "${initialName.trim()}".`,
            `已为 "${initialName.trim()}" 创建工作空间草稿。`,
          )
        : ''),
  );

  const retentionOptions = $derived([
    { value: '30d' as const, label: ti.text('30 Days', '30 天') },
    { value: '90d' as const, label: ti.text('90 Days', '90 天') },
    { value: '365d' as const, label: ti.text('1 Year', '1 年') },
  ]);

  const estimatedAnnualCost = $derived((Number(quotaGb) || 250) * 40 + (auditRequired ? 1000 : 0));

  const reviewTimeline = $derived([
    { id: 't1', title: ti.text('Draft opened', '草稿已建立'), time: '09:12', tone: 'success' as const },
    { id: 't2', title: ti.text('Security policy attached', '已绑定安全策略'), time: '09:15', tone: 'info' as const },
    { id: 't3', title: ti.text('Pending workspace submit', '等待发布提交'), time: ti.text('Now', '当前'), tone: 'warning' as const, active: true },
  ]);

  function saveDraft(): void {
    statusKind = 'draft';
    customStatusMessage = workspaceName.trim()
      ? ti.text(
          `Draft saved for "${workspaceName.trim()}" (${retentionPolicy} retention).`,
          `已保存 "${workspaceName.trim()}" 草稿（保留周期 ${retentionPolicy}）。`,
        )
      : ti.text(
          'Draft saved locally. Enter a workspace name before publishing.',
          '草稿已本地保存，请在发布前填写工作空间名称。',
        );
    toast.info(ti.text('Draft saved locally', '草稿已保存在本地'));
  }

  function resetForm(): void {
    workspaceName = '';
    owner = 'Avery Chen';
    region = 'us-east-1';
    quotaGb = '250';
    description = '';
    retentionPolicy = '90d';
    alertEmail = 'ops-alerts@example.com';
    auditRequired = true;
    simulateFailure = false;
    statusKind = 'idle';
    customStatusMessage = '';
  }

  function submitForm(): void {
    const cleanName = workspaceName.trim();
    if (!cleanName) {
      statusKind = 'failed';
      customStatusMessage = ti.text(
        'Workspace name is required before publishing.',
        '发布前必须填写工作空间名称。',
      );
      return;
    }
    if (simulateFailure) {
      statusKind = 'failed';
      customStatusMessage = ti.text(
        'Simulated API rejection. Uncheck "Simulate failure" and retry.',
        '模拟接口校验拒绝，请取消勾选“模拟发布失败”后重试。',
      );
      return;
    }
    const numericAmount = estimatedAnnualCost;
    onPublished?.(
      ti.text(
        `Published workspace "${cleanName}" in ${region} (${quotaGb} GB, ${retentionPolicy} retention).`,
        `已发布工作空间 "${cleanName}"（区域 ${region}，配额 ${quotaGb} GB，留存 ${retentionPolicy}）。`,
      ),
      {
        id: `r-pub-${Date.now()}`,
        name: cleanName,
        owner: owner.trim() || 'Avery Chen',
        region: 'us-east',
        status: 'approved',
        amount: `$${numericAmount.toLocaleString()}`,
        numericAmount,
        updatedAt: '2026-12-06 12:30',
      },
    );
    onNavigate?.('result');
  }
</script>

<GroupFormTemplate
  title={ti.text('Create Operations Workspace', '创建运营工作空间')}
  description={ti.text(
    'Multi-section ProForm + ProFormGroup layout with editable member roster, retention policies, and rollout controls.',
    '采用 ProForm 与 ProFormGroup 分组结构，集成可编辑成员表、审计保留策略与发布控制栏。',
  )}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => { previewOpen = true; }}>
      {ti.text('Preview payload', '预览配置')}
    </Button>
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('step-form')}>
      {ti.text('Switch to wizard', '切换分步向导')}
    </Button>
  {/snippet}

  {#snippet form()}
    <ProForm submitter={false} class="space-y-4">
      <ProFormGroup title={ti.text('Core Metadata', '基础信息')} subTitle={ti.text('Identity & ownership', '标识与归属')} collapsible>
        <div class="grid gap-3 md:grid-cols-2">
          <label class="grid gap-1 text-xs text-muted-foreground">
            <span>{ti.text('Workspace Name *', '工作空间名称 *')}</span>
            <Input
              aria-label={ti.text('Workspace name', '工作空间名称')}
              placeholder={ti.text('e.g. prod-analytics', '例如：prod-analytics')}
              bind:value={workspaceName}
            />
          </label>
          <label class="grid gap-1 text-xs text-muted-foreground">
            <span>{ti.text('Primary Owner', '主负责人')}</span>
            <Input
              aria-label={ti.text('Workspace owner', '工作空间负责人')}
              placeholder={ti.text('Owner name', '负责人姓名')}
              bind:value={owner}
            />
          </label>
        </div>
        <label class="grid gap-1 text-xs text-muted-foreground">
          <span>{ti.text('Description', '描述说明')}</span>
          <Textarea
            rows={3}
            aria-label={ti.text('Workspace description', '工作空间描述')}
            placeholder={ti.text('Describe scope and SLO targets', '描述适用业务范围与 SLO 目标')}
            bind:value={description}
          />
        </label>
      </ProFormGroup>

      <ProFormGroup title={ti.text('Deployment & Quota', '部署与容量配额')} subTitle={ti.text('Capacity guardrails', '节点与存储上限')} collapsible>
        <div class="grid gap-3 md:grid-cols-2">
          <label class="grid gap-1 text-xs text-muted-foreground">
            <span>{ti.text('Target Region', '目标区域')}</span>
            <Input aria-label={ti.text('Target region', '目标区域')} bind:value={region} />
          </label>
          <label class="grid gap-1 text-xs text-muted-foreground">
            <span>{ti.text('Storage Quota (GB)', '存储配额 (GB)')}</span>
            <Input type="number" aria-label={ti.text('Storage quota', '存储配额')} bind:value={quotaGb} />
          </label>
        </div>
        <div class="flex flex-wrap gap-4 pt-1">
          <Checkbox bind:checked={auditRequired}>{ti.text('Enforce audit trail export', '强制开启审计日志导出')}</Checkbox>
          <Checkbox bind:checked={simulateFailure}>{ti.text('Simulate publish failure', '模拟发布失败')}</Checkbox>
        </div>
      </ProFormGroup>

      <ProFormGroup title={ti.text('Access & Alerting Rules', '访问与告警规则')} subTitle={ti.text('Retention & incident routing', '留存周期与告警路由')} collapsible>
        <div class="grid gap-3 md:grid-cols-2">
          <div class="grid gap-1 text-xs text-muted-foreground">
            <span>{ti.text('Audit Retention Policy', '审计留存周期')}</span>
            <SegmentedControl options={retentionOptions} bind:value={retentionPolicy} ariaLabel={ti.text('Retention policy', '留存周期')} />
          </div>
          <label class="grid gap-1 text-xs text-muted-foreground">
            <span>{ti.text('Alert Routing Email', '告警通知邮箱')}</span>
            <Input type="email" aria-label={ti.text('Alert email', '告警邮箱')} bind:value={alertEmail} />
          </label>
        </div>
      </ProFormGroup>

      <ProFormGroup title={ti.text('Workspace Member Roster', '空间成员与配额分配')} subTitle={ti.text('Inline editable table', '支持行内增删改')} collapsible>
        <EditableTable
          columns={memberColumns}
          bind:data={memberRows}
          rowKey="id"
          recordCreatorProps={{
            position: 'bottom',
            record: () => ({ id: `m-${memberRows.length + 1}`, name: '', role: 'Reviewer', quotaShare: 20 }),
            text: ti.text('Add member', '添加成员'),
          }}
        />
      </ProFormGroup>
    </ProForm>
  {/snippet}

  {#snippet summary()}
    <ProCard title={ti.text('Submission Checklist', '提交检查清单')} headerBordered>
      {#snippet extra()}
        <Badge variant="secondary">${estimatedAnnualCost.toLocaleString()} / {ti.text('yr', '年')}</Badge>
      {/snippet}
      <p class="mb-3 text-xs text-muted-foreground">
        {ti.text(
          `Notifications will be dispatched to ${alertEmail || 'reviewers'} upon submission.`,
          `提交后将向 ${alertEmail || '审核组'} 发送审批通知。`,
        )}
      </p>
      <Timeline items={reviewTimeline} />
    </ProCard>
  {/snippet}

  {#snippet footer()}
    {#if statusMessage}
      <p class="text-xs {statusKind === 'failed' ? 'text-destructive' : 'text-muted-foreground'}" role="status">
        {statusMessage}
      </p>
    {/if}
    <Button variant="ghost" size="sm" onclick={resetForm}>{ti.text('Reset', '重置')}</Button>
    <Button variant="outline" size="sm" onclick={saveDraft}>{ti.text('Save draft', '保存草稿')}</Button>
    <Button size="sm" onclick={submitForm}>
      {statusKind === 'failed' ? ti.text('Retry publish', '重新发布') : ti.text('Publish', '发布')}
    </Button>
  {/snippet}
</GroupFormTemplate>

<Modal.Root bind:open={previewOpen}>
  <Modal.Content>
    <Modal.Header>
      <Modal.Title>{ti.text('Workspace Provisioning Spec', '工作空间配置预览')}</Modal.Title>
      <Modal.Description>{ti.text('Review computed configuration before publishing.', '发布前核对生成的配置负载。')}</Modal.Description>
    </Modal.Header>
    <pre class="max-h-72 overflow-auto rounded-md border border-border bg-muted/40 p-3 font-mono text-xs text-foreground">{JSON.stringify({ workspaceName, owner, region, quotaGb: Number(quotaGb) || 250, retentionPolicy, alertEmail, auditRequired, members: memberRows, estimatedAnnualCost }, null, 2)}</pre>
    <Modal.Footer>
      <Button size="sm" onclick={() => { previewOpen = false; }}>{ti.text('Close', '关闭')}</Button>
    </Modal.Footer>
  </Modal.Content>
</Modal.Root>
