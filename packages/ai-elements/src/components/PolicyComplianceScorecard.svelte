<script module lang="ts">
  export type PolicyComplianceSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'controls'
    | 'actions';

  export type PolicyComplianceFramework =
    | 'iso-42001'
    | 'eu-ai-act'
    | 'nist-ai-rmf'
    | 'soc2-ai-controls'
    | 'data-residency';

  export type PolicyComplianceVerdict =
    | 'compliant'
    | 'conditional'
    | 'non-compliant'
    | 'waiver-pending';

  export type PolicyControlStatus =
    | 'passed'
    | 'warning'
    | 'failed'
    | 'waived';

  export interface PolicyComplianceControlItem {
    readonly id: string;
    readonly controlCode: string;
    readonly controlTitle: string;
    readonly domain:
      | 'data-lineage'
      | 'model-provenance'
      | 'human-oversight'
      | 'retention-privacy'
      | 'drift-monitoring'
      | 'fairness-audit';
    readonly status: PolicyControlStatus;
    readonly scorePercent: number;
    readonly requiredThresholdPercent: number;
    readonly evidenceCount: number;
  }

  export interface PolicyComplianceSummaryInput {
    readonly verdict: PolicyComplianceVerdict;
    readonly controls?: readonly PolicyComplianceControlItem[] | undefined;
  }

  export interface PolicyComplianceSummary {
    readonly verdict: PolicyComplianceVerdict;
    readonly totalControls: number;
    readonly passedCount: number;
    readonly warningCount: number;
    readonly failedCount: number;
    readonly waivedCount: number;
    readonly overallScorePercent: number;
    readonly releaseReady: boolean;
    readonly missingEvidenceCount: number;
  }

  export function computePolicyComplianceSummary(
    input: PolicyComplianceSummaryInput,
  ): PolicyComplianceSummary {
    const controls = input.controls ?? [];
    let passedCount = 0;
    let warningCount = 0;
    let failedCount = 0;
    let waivedCount = 0;
    let sumScore = 0;
    let missingEvidenceCount = 0;

    for (const item of controls) {
      if (item.status === 'passed') passedCount += 1;
      else if (item.status === 'warning') warningCount += 1;
      else if (item.status === 'failed') failedCount += 1;
      else waivedCount += 1;

      const clampedScore = Number.isFinite(item.scorePercent)
        ? Math.min(100, Math.max(0, item.scorePercent))
        : 0;
      sumScore += clampedScore;
      if (item.evidenceCount <= 0) missingEvidenceCount += 1;
    }

    const overallScorePercent =
      controls.length > 0 ? Number((sumScore / controls.length).toFixed(1)) : 100;
    const releaseReady =
      failedCount === 0 &&
      missingEvidenceCount === 0 &&
      (input.verdict === 'compliant' || input.verdict === 'conditional');

    return {
      verdict: input.verdict,
      totalControls: controls.length,
      passedCount,
      warningCount,
      failedCount,
      waivedCount,
      overallScorePercent,
      releaseReady,
      missingEvidenceCount,
    };
  }

  export interface PolicyComplianceScorecardProps {
    auditId?: string | undefined;
    title: string;
    modelVersion?: string | undefined;
    framework?: PolicyComplianceFramework | undefined;
    riskTier?: 'minimal' | 'limited' | 'high-impact' | undefined;
    verdict: PolicyComplianceVerdict;
    controls?: readonly PolicyComplianceControlItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onApproveRelease?: ((auditId: string | undefined) => void) | undefined;
    onHoldRelease?: ((auditId: string | undefined) => void) | undefined;
    onExportEvidence?: ((auditId: string | undefined) => void) | undefined;
    onInspectControl?: ((controlId: string, auditId: string | undefined) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<PolicyComplianceSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<PolicyComplianceSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { CheckCircle2, ChevronDown, Download, PauseCircle, ShieldCheck } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    auditId,
    title,
    modelVersion = 'reasoner-v4.3',
    framework = 'iso-42001',
    riskTier = 'limited',
    verdict,
    controls = [],
    collapsible = true,
    defaultExpanded = true,
    onApproveRelease,
    onHoldRelease,
    onExportEvidence,
    onInspectControl,
    classNames,
    styles,
    class: className = '',
    style,
  }: PolicyComplianceScorecardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<PolicyComplianceSemanticSlot>(
      aiContext,
      'PolicyComplianceScorecard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let controlFilter = $state<'all' | 'failed' | 'missing-evidence'>('all');

  const summary = $derived(
    computePolicyComplianceSummary({
      verdict,
      controls,
    }),
  );

  const visibleControls = $derived(
    controlFilter === 'all'
      ? controls
      : controlFilter === 'failed'
        ? controls.filter((c) => c.status === 'failed' || c.status === 'warning')
        : controls.filter((c) => c.evidenceCount <= 0),
  );

  function verdictBadgeClass(v: PolicyComplianceVerdict): string {
    if (v === 'compliant') return 'bg-success/15 text-success';
    if (v === 'conditional' || v === 'waiver-pending') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function verdictLabel(v: PolicyComplianceVerdict): string {
    if (!isZh) return v;
    if (v === 'compliant') return '合规放行';
    if (v === 'conditional') return '附条件通过';
    if (v === 'waiver-pending') return '豁免审批中';
    return '未达标拦截';
  }

  function controlStatusClass(st: PolicyControlStatus): string {
    if (st === 'passed') return 'bg-success/15 text-success';
    if (st === 'warning' || st === 'waived') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleApprove(): void {
    onApproveRelease?.(auditId);
    aiContext.telemetry.onFeedback?.({
      component: 'PolicyComplianceScorecard',
      value: 'policy_compliance_approve_release',
      ...(auditId !== undefined ? { targetId: auditId } : {}),
    });
  }

  function handleHold(): void {
    onHoldRelease?.(auditId);
    aiContext.telemetry.onFeedback?.({
      component: 'PolicyComplianceScorecard',
      value: 'policy_compliance_hold_release',
      ...(auditId !== undefined ? { targetId: auditId } : {}),
    });
  }

  function handleExport(): void {
    onExportEvidence?.(auditId);
    aiContext.telemetry.onFeedback?.({
      component: 'PolicyComplianceScorecard',
      value: 'policy_compliance_export_evidence',
      ...(auditId !== undefined ? { targetId: auditId } : {}),
    });
  }

  function handleInspect(controlId: string): void {
    onInspectControl?.(controlId, auditId);
    aiContext.telemetry.onFeedback?.({
      component: 'PolicyComplianceScorecard',
      value: 'policy_compliance_inspect_control',
      targetId: controlId,
    });
  }
</script>

<section
  aria-label={title}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-3.5 text-foreground shadow-xs',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="PolicyComplianceScorecard"
  data-slot="policy-compliance-root"
  data-compliance-framework={framework}
  data-compliance-verdict={verdict}
  data-testid="ai-policy-compliance-scorecard"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="policy-compliance-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <ShieldCheck
        class={cn(
          'size-4 shrink-0',
          summary.failedCount > 0 ? 'text-destructive' : 'text-primary',
        )}
        aria-hidden="true"
      />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-primary">
          {framework} · {riskTier}
        </span>
        {#if modelVersion}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {modelVersion}
          </code>
        {/if}
        <span
          data-testid="ai-policy-compliance-verdict-badge"
          class={cn(
            'rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
            verdictBadgeClass(verdict),
          )}
        >
          {verdictLabel(verdict)}
        </span>
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起治理合规卡片' : 'Collapse policy compliance card')
          : (isZh ? '展开治理合规卡片' : 'Expand policy compliance card')}
        data-testid="ai-policy-compliance-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn(
            'size-3.5 transition-transform duration-150',
            !expanded && '-rotate-90',
          )}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  <div
    class={cn(
      'flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums',
      semantic.classes['summary'],
    )}
    style={semantic.styles['summary']}
    data-slot="policy-compliance-summary"
  >
    <div class="flex min-w-0 flex-wrap items-center gap-2 text-muted-foreground">
      <span>
        score <strong class="text-foreground">{summary.overallScorePercent}%</strong>
      </span>
      <span>
        passed <strong class="text-success">{summary.passedCount}/{summary.totalControls}</strong>
      </span>
      {#if summary.failedCount > 0}
        <span>
          failed <strong class="text-destructive">{summary.failedCount}</strong>
        </span>
      {/if}
    </div>

    <div class="flex flex-wrap items-center gap-1.5">
      {#if summary.missingEvidenceCount > 0}
        <span
          data-testid="ai-policy-compliance-evidence-alert"
          class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold text-warning"
        >
          {isZh ? '缺少审计证据' : 'MISSING EVIDENCE'} ({summary.missingEvidenceCount})
        </span>
      {/if}
      <span
        data-testid="ai-policy-compliance-gate-pill"
        class={cn(
          'rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase',
          summary.releaseReady ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive',
        )}
      >
        {summary.releaseReady ? (isZh ? '准予上线' : 'GATE READY') : (isZh ? '门禁阻断' : 'GATE BLOCKED')}
      </span>
    </div>
  </div>

  {#if expanded}
    {#if controls.length > 0}
      <div
        class={cn('flex flex-col gap-2 rounded-[4px] border border-border bg-background p-2.5', semantic.classes['controls'])}
        style={semantic.styles['controls']}
        data-slot="policy-compliance-controls"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-medium text-muted-foreground">
            {isZh ? '治理控制项与证据链核验' : 'Governance Controls & Evidence Attestation'}
          </span>
          <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '控制项筛选' : 'Control filter'}>
            {#each ['all', 'failed', 'missing-evidence'] as fKey (fKey)}
              <button
                type="button"
                role="tab"
                aria-selected={controlFilter === fKey}
                data-testid="ai-policy-compliance-filter-{fKey}"
                class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {controlFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
                onclick={() => {
                  controlFilter = fKey as 'all' | 'failed' | 'missing-evidence';
                }}
              >
                {fKey}
              </button>
            {/each}
          </div>
        </div>

        <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
          {#each visibleControls as ctrl (ctrl.id)}
            <li
              data-testid="ai-policy-compliance-ctrl-{ctrl.id}"
              class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-muted px-2.5 py-1.5 text-xs"
            >
              <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <code class="rounded-[2px] bg-background px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                  {ctrl.controlCode}
                </code>
                {#if onInspectControl}
                  <button
                    type="button"
                    data-testid="ai-policy-compliance-inspect-{ctrl.id}"
                    class="cursor-pointer truncate border-0 bg-transparent p-0 text-xs font-medium text-foreground transition-opacity hover:opacity-90"
                    onclick={() => handleInspect(ctrl.id)}
                  >
                    {ctrl.controlTitle}
                  </button>
                {:else}
                  <span class="truncate text-xs font-medium text-foreground">{ctrl.controlTitle}</span>
                {/if}
                <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] text-info">
                  {ctrl.domain}
                </span>
              </div>

              <div class="flex items-center gap-2 font-mono text-[10px] tabular-nums">
                <span class="text-muted-foreground">ev {ctrl.evidenceCount}</span>
                <span class={ctrl.scorePercent < ctrl.requiredThresholdPercent ? 'font-semibold text-destructive' : 'text-foreground'}>
                  {ctrl.scorePercent}% (≥{ctrl.requiredThresholdPercent}%)
                </span>
                <span class="rounded-[2px] px-1.5 py-0.5 font-semibold uppercase {controlStatusClass(ctrl.status)}">
                  {ctrl.status}
                </span>
              </div>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if onApproveRelease || onHoldRelease || onExportEvidence}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 pt-0.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="policy-compliance-actions"
      >
        {#if onExportEvidence}
          <button
            type="button"
            data-testid="ai-policy-compliance-export-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-primary"
            onclick={handleExport}
          >
            <Download class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '导出证据包' : 'Export Evidence'}</span>
          </button>
        {/if}
        {#if onHoldRelease}
          <button
            type="button"
            data-testid="ai-policy-compliance-hold-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-destructive"
            onclick={handleHold}
          >
            <PauseCircle class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '暂缓发布' : 'Hold Release'}</span>
          </button>
        {/if}
        {#if onApproveRelease && summary.releaseReady}
          <button
            type="button"
            data-testid="ai-policy-compliance-approve-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={handleApprove}
          >
            <CheckCircle2 class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '签署上线许可' : 'Sign Off Release'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
