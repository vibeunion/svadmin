<script lang="ts">
  import {
    Button,
    DescriptionList,
    ExceptionTemplate,
    ProCard,
    ResultTemplate,
    Steps,
  } from '@svadmin/ui';
  import { useTemplateI18n } from './template-i18n';

  let {
    mode = 'result',
    subtitle,
    onNavigate,
  }: {
    mode?: 'result' | 'result-error' | 'exception-403' | 'exception-404' | 'exception-500';
    subtitle?: string;
    onNavigate?: (routeId: string) => void;
  } = $props();

  const ti = useTemplateI18n();

  const resolvedSubtitle = $derived(
    subtitle ??
      ti.text(
        'Workspace configuration has been published and distributed across edge regions.',
        '工作空间配置已成功发布并同步至全球边缘节点。',
      ),
  );

  const successSteps = $derived([
    { title: ti.text('Create Project', '创建项目'), description: '2026-12-06 10:00' },
    { title: ti.text('Department Review', '部门初审'), description: 'Avery Chen' },
    { title: ti.text('Financial Audit', '财务复核'), description: 'Elena Rostova' },
    { title: ti.text('Completed', '正式上线'), description: ti.text('Distributed', '全网生效') },
  ]);

  const successDetails = $derived([
    { label: ti.text('Deployment ID', '发布单号'), value: 'dep_2026_edge_8841' },
    { label: ti.text('Edge Regions', '生效区域'), value: 'us-east-1, eu-west-1, ap-southeast-1' },
    { label: ti.text('Health Status', '节点状态'), value: ti.text('Healthy & Active', '健康运行中') },
  ]);

  const errorDetails = $derived([
    { label: ti.text('Trace ID', '链路追踪 ID'), value: 'trc_2026_ops_9412' },
    { label: ti.text('Rule Check', '校验规则'), value: ti.text('Quota policy validation', '配额与审批人校验') },
    { label: ti.text('Suggested Action', '修复建议'), value: ti.text('Verify workspace name and reviewer quorum', '请检查工作空间名称并补全两位审批人') },
  ]);
</script>

{#if mode === 'result'}
  <ResultTemplate
    status="success"
    title={ti.text('Workspace Published', '工作空间发布成功')}
    subtitle={resolvedSubtitle}
  >
    {#snippet actions()}
      <Button size="sm" onclick={() => onNavigate?.('workplace')}>
        {ti.text('Back to workplace', '返回工作台')}
      </Button>
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('basic-detail')}>
        {ti.text('Inspect record', '查看详情')}
      </Button>
    {/snippet}
    {#snippet details()}
      <div class="space-y-4">
        <DescriptionList items={successDetails} columns={1} layout="horizontal" />
        <ProCard title={ti.text('Project Rollout Progress', '项目发布全流程进度')} headerBordered>
          <Steps current={3} items={successSteps} />
        </ProCard>
      </div>
    {/snippet}
  </ResultTemplate>
{:else if mode === 'result-error'}
  <ResultTemplate
    status="failure"
    title={ti.text('Submission Failed', '提交失败')}
    subtitle={ti.text(
      'Validation errors prevented publishing this workspace change.',
      '请核对并修改以下校验异常后，再重新提交。',
    )}
  >
    {#snippet actions()}
      <Button size="sm" onclick={() => onNavigate?.('advanced-form')}>
        {ti.text('Return to form', '返回修改')}
      </Button>
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('workplace')}>
        {ti.text('Back to workplace', '返回工作台')}
      </Button>
    {/snippet}
    {#snippet details()}
      <div class="space-y-4">
        <DescriptionList items={errorDetails} columns={1} layout="horizontal" />
        <div class="rounded-md border border-border bg-muted/30 p-3 text-xs space-y-2">
          <p class="font-medium text-foreground">
            {ti.text('Diagnostic checks & immediate remediation:', '异常诊断与快捷修复入口：')}
          </p>
          <ul class="space-y-1.5 text-muted-foreground">
            <li class="flex items-center justify-between gap-2">
              <span>{ti.text('1. Account security verification is incomplete', '1. 您的账号尚未完成实名/安全校验')}</span>
              <button type="button" class="text-primary hover:underline cursor-pointer" onclick={() => onNavigate?.('user-settings')}>
                {ti.text('Go verify →', '立即前往解冻 →')}
              </button>
            </li>
            <li class="flex items-center justify-between gap-2">
              <span>{ti.text('2. Reviewer quorum or pipeline spec needs adjustment', '2. 审批人配额不足或管道配置需要调整')}</span>
              <button type="button" class="text-primary hover:underline cursor-pointer" onclick={() => onNavigate?.('advanced-form')}>
                {ti.text('Edit pipeline →', '修改管道配置 →')}
              </button>
            </li>
          </ul>
        </div>
      </div>
    {/snippet}
  </ResultTemplate>
{:else}
  <ExceptionTemplate status={mode === 'exception-404' ? 404 : mode === 'exception-500' ? 500 : 403}>
    {#snippet actions()}
      <Button size="sm" onclick={() => onNavigate?.('workplace')}>
        {ti.text('Back to workplace', '返回工作台')}
      </Button>
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('monitor')}>
        {ti.text('Open system monitor', '打开系统监控')}
      </Button>
    {/snippet}
  </ExceptionTemplate>
{/if}
