<script module lang="ts">
  export type GuardrailSemanticSlot = 'root' | 'header' | 'summary' | 'list' | 'rule' | 'actions';
  export type GuardrailRuleVerdict = 'passed' | 'redacted' | 'flagged' | 'blocked';
  export type GuardrailPolicyCategory =
    | 'pii'
    | 'injection'
    | 'rbac'
    | 'hallucination'
    | 'cost'
    | 'compliance';
  export type GuardrailInspectionStage = 'input' | 'tool' | 'output';

  export interface GuardrailPolicyRuleEntry {
    readonly id: string;
    readonly name: string;
    readonly category: GuardrailPolicyCategory;
    readonly verdict: GuardrailRuleVerdict;
    readonly detail?: string;
    readonly evidence?: string;
    readonly redactedCount?: number;
    readonly score?: number;
    readonly latencyMs?: number;
    readonly overridable?: boolean;
  }

  export interface GuardrailVerdictSummary {
    readonly total: number;
    readonly passed: number;
    readonly redacted: number;
    readonly flagged: number;
    readonly blocked: number;
    readonly totalRedactedEntities: number;
    readonly totalLatencyMs: number;
    readonly overallVerdict: GuardrailRuleVerdict;
  }

  export function computeGuardrailVerdictSummary(
    rules: readonly GuardrailPolicyRuleEntry[],
  ): GuardrailVerdictSummary {
    let passed = 0;
    let redacted = 0;
    let flagged = 0;
    let blocked = 0;
    let totalRedactedEntities = 0;
    let totalLatencyMs = 0;

    for (const rule of rules) {
      if (rule.verdict === 'passed') passed += 1;
      else if (rule.verdict === 'redacted') redacted += 1;
      else if (rule.verdict === 'flagged') flagged += 1;
      else if (rule.verdict === 'blocked') blocked += 1;

      if (typeof rule.redactedCount === 'number' && Number.isFinite(rule.redactedCount) && rule.redactedCount > 0) {
        totalRedactedEntities += Math.trunc(rule.redactedCount);
      }
      if (typeof rule.latencyMs === 'number' && Number.isFinite(rule.latencyMs) && rule.latencyMs > 0) {
        totalLatencyMs += Math.round(rule.latencyMs);
      }
    }

    const overallVerdict: GuardrailRuleVerdict =
      blocked > 0 ? 'blocked' : flagged > 0 ? 'flagged' : redacted > 0 ? 'redacted' : 'passed';

    return {
      total: rules.length,
      passed,
      redacted,
      flagged,
      blocked,
      totalRedactedEntities,
      totalLatencyMs,
      overallVerdict,
    };
  }

  export interface GuardrailPolicyCardProps {
    policyId?: string;
    title: string;
    subtitle?: string;
    stage?: GuardrailInspectionStage;
    rules: readonly GuardrailPolicyRuleEntry[];
    collapsible?: boolean;
    defaultExpanded?: boolean;
    onOverrideRule?: (ruleId: string, rule: GuardrailPolicyRuleEntry) => void;
    onExportAudit?: (summary: GuardrailVerdictSummary) => void;
    classNames?: Partial<Readonly<Record<GuardrailSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<GuardrailSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import {
    AlertTriangle,
    CheckCircle2,
    ChevronDown,
    Download,
    EyeOff,
    ShieldAlert,
    ShieldCheck,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    policyId,
    title,
    subtitle,
    stage = 'output',
    rules,
    collapsible = true,
    defaultExpanded = true,
    onOverrideRule,
    onExportAudit,
    classNames,
    styles,
    class: className = '',
    style,
  }: GuardrailPolicyCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<GuardrailSemanticSlot>(
      aiContext,
      'GuardrailPolicyCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let openEvidenceIds = $state<Record<string, boolean>>({});
  const summary = $derived(computeGuardrailVerdictSummary(rules));

  function verdictMeta(verdict: GuardrailRuleVerdict): {
    readonly label: string;
    readonly badgeCls: string;
    readonly borderCls: string;
  } {
    switch (verdict) {
      case 'blocked':
        return {
          label: isZh ? '已拦截' : 'Blocked',
          badgeCls: 'bg-destructive/15 text-destructive',
          borderCls: 'border-destructive/45',
        };
      case 'flagged':
        return {
          label: isZh ? '风险告警' : 'Flagged',
          badgeCls: 'bg-warning/15 text-warning',
          borderCls: 'border-warning/45',
        };
      case 'redacted':
        return {
          label: isZh ? '已脱敏' : 'Redacted',
          badgeCls: 'bg-primary/12 text-primary',
          borderCls: 'border-primary/35',
        };
      default:
        return {
          label: isZh ? '合规通过' : 'Passed',
          badgeCls: 'bg-success/15 text-success',
          borderCls: 'border-border',
        };
    }
  }

  function stageLabel(s: GuardrailInspectionStage): string {
    if (s === 'input') return isZh ? '输入审计' : 'Input Gate';
    if (s === 'tool') return isZh ? '工具鉴权' : 'Tool Gate';
    return isZh ? '输出合规' : 'Output Gate';
  }

  function toggleEvidence(ruleId: string): void {
    openEvidenceIds = { ...openEvidenceIds, [ruleId]: !openEvidenceIds[ruleId] };
  }

  function triggerOverride(rule: GuardrailPolicyRuleEntry): void {
    onOverrideRule?.(rule.id, rule);
    aiContext.telemetry.onFeedback?.({
      component: 'GuardrailPolicyCard',
      value: `override:${rule.id}`,
      ...(policyId !== undefined ? { targetId: policyId } : { targetId: rule.id }),
    });
  }

  function triggerExport(): void {
    onExportAudit?.(summary);
    aiContext.telemetry.onFeedback?.({
      component: 'GuardrailPolicyCard',
      value: 'export_audit',
      ...(policyId !== undefined ? { targetId: policyId } : {}),
    });
  }

  const overallMeta = $derived(verdictMeta(summary.overallVerdict));
</script>

<section
  aria-label={title}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-2.5 rounded-lg border bg-card p-3.5 text-foreground shadow-xs',
    overallMeta.borderCls,
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="GuardrailPolicyCard"
  data-slot="guardrail-policy-root"
  data-verdict={summary.overallVerdict}
  data-stage={stage}
  data-expanded={expanded ? 'true' : 'false'}
  data-testid="ai-guardrail-policy-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="guardrail-policy-header"
  >
    <div class="flex min-w-0 flex-1 items-start gap-2">
      {#if summary.overallVerdict === 'blocked'}
        <ShieldAlert class="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
      {:else if summary.overallVerdict === 'flagged'}
        <AlertTriangle class="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
      {:else if summary.overallVerdict === 'redacted'}
        <EyeOff class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      {:else}
        <ShieldCheck class="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
      {/if}

      <div class="flex min-w-0 flex-col gap-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
          <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            {stageLabel(stage)}
          </span>
          <span
            class={cn('rounded-[2px] px-1.5 py-0.5 text-[11px] font-semibold', overallMeta.badgeCls)}
            data-testid="ai-guardrail-overall-verdict"
          >
            {overallMeta.label}
          </span>
        </div>
        {#if subtitle}
          <p class="m-0 text-xs text-muted-foreground">{subtitle}</p>
        {/if}
      </div>
    </div>

    <div
      class={cn('flex shrink-0 items-center gap-1.5', semantic.classes['actions'])}
      style={semantic.styles['actions']}
      data-slot="guardrail-policy-actions"
    >
      {#if onExportAudit}
        <button
          type="button"
          data-testid="ai-guardrail-export"
          class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={triggerExport}
        >
          <Download class="size-3" aria-hidden="true" />
          <span>{isZh ? '导出审计' : 'Audit Log'}</span>
        </button>
      {/if}
      {#if collapsible}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded ? (isZh ? '收起策略详情' : 'Collapse guardrail rules') : (isZh ? '展开策略详情' : 'Expand guardrail rules')}
          data-testid="ai-guardrail-toggle"
          class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={() => {
            expanded = !expanded;
          }}
        >
          <ChevronDown
            class={cn('size-3.5 transition-transform duration-150 motion-reduce:transition-none', !expanded && '-rotate-90')}
            aria-hidden="true"
          />
        </button>
      {/if}
    </div>
  </header>

  <div
    class={cn(
      'flex flex-wrap items-center gap-2 rounded-[4px] bg-[var(--svadmin-fill-1,var(--muted))]/60 px-2.5 py-1.5 text-[11px] text-muted-foreground',
      semantic.classes['summary'],
    )}
    style={semantic.styles['summary']}
    data-slot="guardrail-policy-summary"
    data-testid="ai-guardrail-summary"
  >
    <span class="font-mono tabular-nums">
      {isZh ? `共 ${summary.total} 条规则` : `${summary.total} rules`}
    </span>
    {#if summary.passed > 0}
      <span class="text-success">{isZh ? `${summary.passed} 通过` : `${summary.passed} passed`}</span>
    {/if}
    {#if summary.redacted > 0}
      <span class="text-primary">
        {isZh
          ? `${summary.redacted} 脱敏 (${summary.totalRedactedEntities})`
          : `${summary.redacted} redacted (${summary.totalRedactedEntities})`}
      </span>
    {/if}
    {#if summary.flagged > 0}
      <span class="text-warning">{isZh ? `${summary.flagged} 告警` : `${summary.flagged} flagged`}</span>
    {/if}
    {#if summary.blocked > 0}
      <span class="text-destructive">{isZh ? `${summary.blocked} 拦截` : `${summary.blocked} blocked`}</span>
    {/if}
    {#if summary.totalLatencyMs > 0}
      <span class="ms-auto font-mono tabular-nums">{summary.totalLatencyMs}ms</span>
    {/if}
  </div>

  {#if expanded}
    <ul
      class={cn('m-0 flex list-none flex-col gap-1.5 p-0', semantic.classes['list'])}
      style={semantic.styles['list']}
      data-slot="guardrail-policy-list"
    >
      {#each rules as rule (rule.id)}
        {@const rMeta = verdictMeta(rule.verdict)}
        {@const evidenceOpen = Boolean(openEvidenceIds[rule.id])}
        <li
          class={cn(
            'flex flex-col gap-1.5 rounded-[4px] border border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/30 px-2.5 py-2 text-xs',
            semantic.classes['rule'],
          )}
          style={semantic.styles['rule']}
          data-slot="guardrail-policy-rule"
          data-rule-verdict={rule.verdict}
          data-testid="ai-guardrail-rule-{rule.id}"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex min-w-0 items-center gap-1.5">
              {#if rule.verdict === 'passed'}
                <CheckCircle2 class="size-3.5 shrink-0 text-success" aria-hidden="true" />
              {:else if rule.verdict === 'blocked'}
                <ShieldAlert class="size-3.5 shrink-0 text-destructive" aria-hidden="true" />
              {:else if rule.verdict === 'flagged'}
                <AlertTriangle class="size-3.5 shrink-0 text-warning" aria-hidden="true" />
              {:else}
                <EyeOff class="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              {/if}
              <span class="truncate font-medium text-foreground">{rule.name}</span>
              <code class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
                {rule.category}
              </code>
            </div>

            <div class="flex shrink-0 items-center gap-1.5">
              {#if typeof rule.score === 'number'}
                <span class="font-mono text-[10px] tabular-nums text-muted-foreground">
                  {rule.score.toFixed(2)}
                </span>
              {/if}
              {#if typeof rule.latencyMs === 'number'}
                <span class="font-mono text-[10px] tabular-nums text-muted-foreground">
                  {rule.latencyMs}ms
                </span>
              {/if}
              <span class={cn('rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold', rMeta.badgeCls)}>
                {rMeta.label}
              </span>
              {#if rule.evidence}
                <button
                  type="button"
                  aria-expanded={evidenceOpen}
                  data-testid="ai-guardrail-evidence-btn-{rule.id}"
                  class="cursor-pointer rounded-[2px] border border-border bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
                  onclick={() => toggleEvidence(rule.id)}
                >
                  {evidenceOpen ? (isZh ? '收起证据' : 'Hide') : (isZh ? '证据' : 'Evidence')}
                </button>
              {/if}
              {#if rule.overridable && rule.verdict !== 'passed' && onOverrideRule}
                <button
                  type="button"
                  data-testid="ai-guardrail-override-{rule.id}"
                  class="cursor-pointer rounded-[2px] border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary transition-colors hover:bg-primary/20"
                  onclick={() => triggerOverride(rule)}
                >
                  {isZh ? '放行' : 'Override'}
                </button>
              {/if}
            </div>
          </div>

          {#if rule.detail}
            <p class="m-0 text-[11px] text-muted-foreground">{rule.detail}</p>
          {/if}

          {#if rule.evidence && evidenceOpen}
            <pre
              data-testid="ai-guardrail-evidence-{rule.id}"
              class="m-0 overflow-x-auto rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-1.5 font-mono text-[11px] text-foreground"
            ><code>{rule.evidence}</code></pre>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>
