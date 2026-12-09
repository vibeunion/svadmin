<script lang="ts">
  import {
    Badge,
    Button,
    Checkbox,
    ContentPageHeader,
    ContentPageShell,
    DescriptionList,
    ProCard,
    ResultTemplate,
    StepsForm,
    toast,
  } from '@svadmin/ui';
  import {
    ProFormSegmented,
    ProFormSelect,
    ProFormText,
    StepsFormStepForm,
  } from '@svadmin/ui/components/pro-form/index.js';
  import type { TemplateLedgerRecord } from './demo-data';
  import { useTemplateI18n } from './template-i18n';

  let {
    onNavigate,
    onPublished,
  }: {
    onNavigate?: (routeId: string) => void;
    onPublished?: (subtitle: string, record?: TemplateLedgerRecord) => void;
  } = $props();

  const ti = useTemplateI18n();

  let currentStep = $state(0);
  let stepName = $state('');
  let stepOwner = $state('Avery Chen');
  let stepTeam = $state('Platform Core');
  let stepVisibility = $state<'Internal' | 'Private' | 'Restricted'>('Internal');
  let stepTier = $state<'standard' | 'pro' | 'enterprise'>('pro');
  let stepRegion = $state<'us-east' | 'eu-west' | 'ap-south'>('us-east');
  let enableAudit = $state(true);
  let stepError = $state('');
  let completedResult = $state(false);
  let stepsFormMap: {
    getValues: () => Record<string, unknown>;
    setValues: (patch: Record<string, unknown>) => void;
    reset: () => void;
    gotoStep: (step: number) => void;
  } | undefined;

  const estimatedBudget = $derived(
    (stepTier === 'enterprise' ? 14400 : stepTier === 'pro' ? 9600 : 4800) + (enableAudit ? 1200 : 0),
  );

  const reviewItems = $derived([
    { label: ti.text('Workspace Name', '工作空间名称'), value: stepName.trim() || ti.text('Missing required name', '缺少必填名称') },
    { label: ti.text('Owner', '负责人'), value: stepOwner.trim() || ti.text('Unassigned', '未指派') },
    { label: ti.text('Team', '归属团队'), value: stepTeam.trim() || ti.text('No team', '未填写团队') },
    { label: ti.text('Tier & Region', '规格与区域'), value: `${stepTier.toUpperCase()} · ${stepRegion}` },
    { label: ti.text('Visibility', '可见范围'), value: stepVisibility },
    { label: ti.text('Estimated Budget', '预估年度费用'), value: `$${estimatedBudget.toLocaleString()} / ${ti.text('yr', '年')}` },
  ]);

  function validateStepIndex(stepIndex: number): boolean {
    if (stepIndex === 0 && !stepName.trim()) {
      stepError = ti.text('Workspace name is required before continuing.', '继续下一步前请填写工作空间名称。');
      return false;
    }
    if (stepIndex === 1 && !stepTeam.trim()) {
      stepError = ti.text('Assigned team is required before continuing.', '继续下一步前请填写归属团队。');
      return false;
    }
    stepError = '';
    return true;
  }

  function resetWizard(): void {
    currentStep = 0;
    stepName = '';
    stepOwner = 'Avery Chen';
    stepTeam = 'Platform Core';
    stepVisibility = 'Internal';
    stepTier = 'pro';
    stepRegion = 'us-east';
    enableAudit = true;
    stepError = '';
    completedResult = false;
    stepsFormMap?.reset();
    stepsFormMap?.setValues({
      workspaceName: '',
      owner: 'Avery Chen',
      team: 'Platform Core',
      visibility: 'Internal',
      tier: 'pro',
      region: 'us-east',
    });
    toast.info(ti.text('Wizard reset to defaults', '分步向导已重置'));
  }

  function finishStep(): void {
    if (!validateStepIndex(0) || !validateStepIndex(1)) {
      toast.error(stepError);
      return;
    }
    onPublished?.(
      ti.text(
        `Provisioned "${stepName.trim()}" (${stepTier} in ${stepRegion}) owned by ${stepOwner.trim() || 'Team'}.`,
        `已完成 "${stepName.trim()}" 创建（${stepTier} / ${stepRegion}，负责人 ${stepOwner.trim() || 'Team'}）。`,
      ),
      {
        id: `r-step-${Date.now()}`,
        name: stepName.trim(),
        owner: stepOwner.trim() || 'Avery Chen',
        region: stepRegion,
        status: 'approved',
        amount: `$${estimatedBudget.toLocaleString()}`,
        numericAmount: estimatedBudget,
        updatedAt: '2026-12-06 12:45',
      },
    );
    if (onNavigate) onNavigate('result');
    else completedResult = true;
  }
</script>

<ContentPageShell pageId="step-form" width="default">
  <ContentPageHeader
    title={ti.text('Provisioning Wizard', '分步开通向导')}
    description={ti.text(
      'Declarative StepsForm + StepsFormStepForm with ProForm validation, live tier pricing, and ResultTemplate completion.',
      '基于 StepsForm 与 StepsFormStepForm 声明式分步校验、实时规格测算并直达结果反馈页。',
    )}
  >
    {#snippet actions()}
      <Button variant="outline" size="sm" onclick={resetWizard}>{ti.text('Reset wizard', '重置向导')}</Button>
    {/snippet}
  </ContentPageHeader>

  {#if completedResult}
    <ResultTemplate
      status="success"
      title={ti.text('Workspace Published', '工作空间开通成功')}
      subtitle={ti.text(
        `Provisioned "${stepName.trim()}" (${stepTier} in ${stepRegion}).`,
        `已完成 "${stepName.trim()}" 开通（${stepTier} / ${stepRegion}）。`,
      )}
      detailItems={reviewItems}
      primaryAction={{ label: ti.text('Provision another', '再次创建'), onclick: resetWizard }}
    />
  {:else}
    <StepsForm
      bind:current={currentStep}
      initialValues={{
        workspaceName: stepName,
        owner: stepOwner,
        team: stepTeam,
        visibility: stepVisibility,
        tier: stepTier,
        region: stepRegion,
      }}
      formMapRef={(ref) => { stepsFormMap = ref; }}
      onStepFinish={(idx) => validateStepIndex(idx)}
      onFinish={finishStep}
    >
      <StepsFormStepForm
        name="basics"
        title={ti.text('Basics', '基础信息')}
        description={ti.text('Workspace name and owner', '空间名称与负责人')}
      >
        {#if stepError && currentStep === 0}
          <p class="rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive" role="status">
            {stepError}
          </p>
        {/if}
        <ProFormText
          name="workspaceName"
          label={ti.text('Workspace Name', '工作空间名称')}
          ariaLabel={ti.text('Step workspace name', '工作空间名称')}
          placeholder={ti.text('Enter workspace name', '请输入工作空间名称')}
          required
          rules={[{
            required: true,
            message: ti.text('Workspace name is required before continuing.', '继续下一步前请填写工作空间名称。'),
          }]}
          onchange={(val) => {
            stepName = val;
            if (val.trim()) stepError = '';
          }}
        />
        <ProFormText
          name="owner"
          label={ti.text('Owner', '负责人')}
          ariaLabel={ti.text('Step workspace owner', '负责人')}
          placeholder={ti.text('Owner name', '请输入负责人姓名')}
          onchange={(val) => { stepOwner = val; }}
        />
      </StepsFormStepForm>

      <StepsFormStepForm
        name="scope"
        title={ti.text('Scope', '资源范围')}
        description={ti.text('Tier, region & visibility', '规格、区域与可见性')}
      >
        {#if stepError && currentStep === 1}
          <p class="rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive" role="status">
            {stepError}
          </p>
        {/if}
        <div class="grid gap-3 md:grid-cols-2">
          <ProFormText
            name="team"
            label={ti.text('Assigned Team', '归属团队')}
            ariaLabel={ti.text('Step team', '归属团队')}
            placeholder={ti.text('Team or squad', '输入团队名称')}
            required
            rules={[{
              required: true,
              message: ti.text('Assigned team is required before continuing.', '继续下一步前请填写归属团队。'),
            }]}
            onchange={(val) => {
              stepTeam = val;
              if (val.trim()) stepError = '';
            }}
          />
          <ProFormSegmented
            name="visibility"
            label={ti.text('Visibility Scope', '可见范围')}
            ariaLabel={ti.text('Step visibility', '可见范围')}
            options={[
              { value: 'Internal', label: ti.text('Internal', '内部可见') },
              { value: 'Private', label: ti.text('Private', '仅成员') },
              { value: 'Restricted', label: ti.text('Restricted', '受限') },
            ]}
            onchange={(val) => { stepVisibility = val as 'Internal' | 'Private' | 'Restricted'; }}
          />
        </div>
        <div class="grid gap-3 md:grid-cols-2">
          <ProFormSegmented
            name="tier"
            label={ti.text('Resource Tier', '资源规格')}
            ariaLabel={ti.text('Step tier', '资源规格')}
            options={[
              { value: 'standard', label: ti.text('Standard', '标准版') },
              { value: 'pro', label: ti.text('Pro', '专业版') },
              { value: 'enterprise', label: ti.text('Enterprise', '企业版') },
            ]}
            onchange={(val) => { stepTier = val as 'standard' | 'pro' | 'enterprise'; }}
          />
          <ProFormSelect
            name="region"
            label={ti.text('Primary Region', '主部署区域')}
            options={[
              { value: 'us-east', label: 'us-east' },
              { value: 'eu-west', label: 'eu-west' },
              { value: 'ap-south', label: 'ap-south' },
            ]}
            onchange={(val) => { if (val) stepRegion = String(val) as 'us-east' | 'eu-west' | 'ap-south'; }}
          />
        </div>
        <Checkbox bind:checked={enableAudit}>
          {ti.text('Enable immutable audit stream (+$1,200/yr)', '启用不可变审计日志流（+$1,200/年）')}
        </Checkbox>
      </StepsFormStepForm>

      <StepsFormStepForm
        name="review"
        title={ti.text('Review', '确认发布')}
        description={ti.text('Estimate & verify', '费用预估与最终确认')}
      >
        <ProCard title={ti.text('Provisioning Summary', '开通配置确认')} headerBordered>
          {#snippet extra()}
            <Badge variant="secondary">${estimatedBudget.toLocaleString()} / {ti.text('yr', '年')}</Badge>
          {/snippet}
          <p class="mb-3 text-xs text-muted-foreground">
            {ti.text('Review provisioning parameters below before creating the workspace.', '请核对以下配置信息，确认无误后点击发布。')}
          </p>
          <DescriptionList items={reviewItems} columns={2} bordered layout="horizontal" />
        </ProCard>
      </StepsFormStepForm>

      {#snippet submitter({ step, total, prev, next, submitting })}
        <div class="flex items-center justify-between border-t border-border/60 pt-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={submitting}
            onclick={() => onNavigate?.('workplace')}
          >
            {ti.text('Cancel', '取消')}
          </Button>
          <div class="flex items-center gap-2">
            {#if step > 0}
              <Button type="button" variant="outline" size="sm" disabled={submitting} onclick={() => { if (stepsFormMap) stepsFormMap.gotoStep(step - 1); else prev(); }}>
                {ti.text('Previous step', '上一步')}
              </Button>
            {/if}
            <Button
              type="button"
              size="sm"
              disabled={submitting}
              onclick={() => {
                if (step < total - 1) {
                  if (!validateStepIndex(step)) return;
                  if (stepsFormMap) stepsFormMap.gotoStep(step + 1);
                  else next();
                } else {
                  finishStep();
                }
              }}
            >
              {step === total - 1 ? ti.text('Publish', '发布') : ti.text('Next step', '下一步')}
            </Button>
          </div>
        </div>
      {/snippet}
    </StepsForm>
  {/if}
</ContentPageShell>
