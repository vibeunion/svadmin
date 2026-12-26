<script module lang="ts">
  export type AiEvalRegressionSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'suites'
    | 'actions';

  export type AiEvalDimension =
    | 'correctness'
    | 'groundedness'
    | 'tool-selection'
    | 'safety-refusal'
    | 'latency-budget';

  export type AiEvalSuiteVerdict =
    | 'passed'
    | 'marginal-drop'
    | 'blocking-regression';

  export type AiEvalReleasePosture =
    | 'release-approved'
    | 'marginal-warning'
    | 'regression-blocked'
    | 'running-eval';

  export interface AiEvalBenchmarkSuite {
    readonly id: string;
    readonly suiteName: string;
    readonly dimension: AiEvalDimension;
    readonly sampleCount: number;
    readonly baselineScorePercent: number;
    readonly candidateScorePercent: number;
    readonly maxAllowedDropBps: number;
    readonly blockingGate: boolean;
    readonly verdict: AiEvalSuiteVerdict;
  }

  export interface AiEvalRegressionSummaryInput {
    readonly posture: AiEvalReleasePosture;
    readonly suites?: readonly AiEvalBenchmarkSuite[] | undefined;
  }

  export interface AiEvalRegressionSummary {
    readonly posture: AiEvalReleasePosture;
    readonly totalSuites: number;
    readonly passedCount: number;
    readonly regressedCount: number;
    readonly blockingRegressionCount: number;
    readonly weightedBaselinePercent: number;
    readonly weightedCandidatePercent: number;
    readonly worstDropBps: number;
    readonly totalSamples: number;
    readonly promotionAllowed: boolean;
  }

  export function computeAiEvalRegressionSummary(
    input: AiEvalRegressionSummaryInput,
  ): AiEvalRegressionSummary {
    const suites = input.suites ?? [];
    let passedCount = 0;
    let regressedCount = 0;
    let blockingRegressionCount = 0;
    let weightedBaseNum = 0;
    let weightedCandNum = 0;
    let totalSamples = 0;
    let worstDropBps = 0;

    for (const s of suites) {
      if (s.verdict === 'passed') {
        passedCount += 1;
      } else {
        regressedCount += 1;
        if (s.verdict === 'blocking-regression' || s.blockingGate) {
          blockingRegressionCount += 1;
        }
      }

      const weight = Math.max(1, Math.trunc(s.sampleCount));
      weightedBaseNum += Math.max(0, s.baselineScorePercent) * weight;
      weightedCandNum += Math.max(0, s.candidateScorePercent) * weight;
      totalSamples += Math.max(0, Math.trunc(s.sampleCount));

      const dropBps = Math.round((s.baselineScorePercent - s.candidateScorePercent) * 100);
      if (dropBps > worstDropBps) {
        worstDropBps = dropBps;
      }
    }

    const denom = suites.reduce((acc, s) => acc + Math.max(1, Math.trunc(s.sampleCount)), 0);
    const weightedBaselinePercent =
      denom > 0 ? Number((weightedBaseNum / denom).toFixed(1)) : 100;
    const weightedCandidatePercent =
      denom > 0 ? Number((weightedCandNum / denom).toFixed(1)) : 100;

    return {
      posture: input.posture,
      totalSuites: suites.length,
      passedCount,
      regressedCount,
      blockingRegressionCount,
      weightedBaselinePercent,
      weightedCandidatePercent,
      worstDropBps,
      totalSamples,
      promotionAllowed:
        blockingRegressionCount === 0 &&
        input.posture !== 'regression-blocked' &&
        input.posture !== 'running-eval',
    };
  }

  export interface AiEvalRegressionGateCardProps {
    evalRunId?: string | undefined;
    title: string;
    candidateModel?: string | undefined;
    baselineModel?: string | undefined;
    posture: AiEvalReleasePosture;
    suites?: readonly AiEvalBenchmarkSuite[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onApprovePromote?: ((evalRunId: string | undefined) => void) | undefined;
    onBlockRelease?: ((evalRunId: string | undefined) => void) | undefined;
    onRerunFailedSuites?: ((evalRunId: string | undefined) => void) | undefined;
    onInspectSuite?: ((suiteId: string, evalRunId: string | undefined) => void) | undefined;
    classNames?: Partial<Readonly<Record<AiEvalRegressionSemanticSlot, string>>> | undefined;
    styles?: Partial<Readonly<Record<AiEvalRegressionSemanticSlot, string>>> | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { CheckCircle2, ChevronDown, FlaskConical, RotateCcw, ShieldBan } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    evalRunId,
    title,
    candidateModel = 'reasoning-candidate-v5',
    baselineModel = 'reasoning-prod-v4',
    posture,
    suites = [],
    collapsible = true,
    defaultExpanded = true,
    onApprovePromote,
    onBlockRelease,
    onRerunFailedSuites,
    onInspectSuite,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiEvalRegressionGateCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiEvalRegressionSemanticSlot>(
      aiContext,
      'AiEvalRegressionGateCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let suiteFilter = $state<'all' | 'regressed' | 'blocking'>('all');

  const summary = $derived(
    computeAiEvalRegressionSummary({
      posture,
      suites,
    }),
  );

  const visibleSuites = $derived(
    suiteFilter === 'all'
      ? suites
      : suiteFilter === 'regressed'
        ? suites.filter((s) => s.verdict !== 'passed')
        : suites.filter((s) => s.verdict === 'blocking-regression' || (s.blockingGate && s.verdict !== 'passed')),
  );

  function postureBadgeClass(p: AiEvalReleasePosture): string {
    if (p === 'release-approved') return 'bg-success/15 text-success';
    if (p === 'marginal-warning' || p === 'running-eval') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiEvalReleasePosture): string {
    if (!isZh) return p;
    if (p === 'release-approved') return '评测准予发布';
    if (p === 'marginal-warning') return '临界回退预警';
    if (p === 'running-eval') return '评测基准运行中';
    return '回归阻断拦截';
  }

  function verdictBadgeClass(v: AiEvalSuiteVerdict): string {
    if (v === 'passed') return 'bg-success/15 text-success';
    if (v === 'marginal-drop') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleApprovePromote(): void {
    onApprovePromote?.(evalRunId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiEvalRegressionGateCard',
      value: 'eval_approve_promote',
      ...(evalRunId !== undefined ? { targetId: evalRunId } : {}),
    });
  }

  function handleBlockRelease(): void {
    onBlockRelease?.(evalRunId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiEvalRegressionGateCard',
      value: 'eval_block_release',
      ...(evalRunId !== undefined ? { targetId: evalRunId } : {}),
    });
  }

  function handleRerunFailed(): void {
    onRerunFailedSuites?.(evalRunId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiEvalRegressionGateCard',
      value: 'eval_rerun_failed_suites',
      ...(evalRunId !== undefined ? { targetId: evalRunId } : {}),
    });
  }

  function handleInspectSuite(suiteId: string): void {
    onInspectSuite?.(suiteId, evalRunId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiEvalRegressionGateCard',
      value: `eval_inspect_suite:${suiteId}`,
      ...(evalRunId !== undefined ? { targetId: evalRunId } : {}),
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
  data-svadmin-component="AiEvalRegressionGateCard"
  data-slot="eval-gate-root"
  data-eval-posture={posture}
  data-testid="ai-eval-regression-gate-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="eval-gate-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <FlaskConical
        class={cn(
          'size-4 shrink-0',
          !summary.promotionAllowed ? 'text-destructive' : 'text-primary',
        )}
        aria-hidden="true"
      />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        {#if baselineModel && candidateModel}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {baselineModel} -&gt; {candidateModel}
          </code>
        {/if}
        <span
          data-testid="ai-eval-posture-badge"
          class={cn(
            'rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
            postureBadgeClass(posture),
          )}
        >
          {postureLabel(posture)}
        </span>
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起评测回归准入卡片' : 'Collapse AI eval regression gate card')
          : (isZh ? '展开评测回归准入卡片' : 'Expand AI eval regression gate card')}
        data-testid="ai-eval-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn('size-4 transition-transform', !expanded && '-rotate-90')}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  {#if expanded}
    <div
      class={cn(
        'grid grid-cols-2 gap-2 rounded-md border border-border bg-muted/35 p-2.5 sm:grid-cols-4',
        semantic.classes['summary'],
      )}
      style={semantic.styles['summary']}
      data-slot="eval-gate-summary"
      data-testid="ai-eval-summary"
    >
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '通过评测套件' : 'Passed Suites'}</span>
        <span data-testid="ai-eval-passed-count" class="font-mono text-sm font-semibold tabular-nums text-success">
          {summary.passedCount}/{summary.totalSuites}
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '阻断级回退' : 'Blocking Regressions'}</span>
        <span
          data-testid="ai-eval-blocking-count"
          class={cn(
            'font-mono text-sm font-semibold tabular-nums',
            summary.blockingRegressionCount === 0 ? 'text-success' : 'text-destructive',
          )}
        >
          {summary.blockingRegressionCount}
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '候选加权得分' : 'Weighted Candidate %'}</span>
        <span data-testid="ai-eval-weighted-candidate-pct" class="font-mono text-sm font-semibold tabular-nums text-foreground">
          {summary.weightedCandidatePercent}% (base {summary.weightedBaselinePercent}%)
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '评测样本总量' : 'Golden Samples'}</span>
        <span class="font-mono text-sm font-semibold tabular-nums text-foreground">
          {summary.totalSamples}
        </span>
      </div>
    </div>

    <div
      class={cn('flex flex-col gap-2', semantic.classes['suites'])}
      style={semantic.styles['suites']}
      data-slot="eval-gate-suites"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-muted-foreground">
          {isZh ? `黄金评测基准套件 (${visibleSuites.length}/${suites.length})` : `Golden Benchmark Suites (${visibleSuites.length}/${suites.length})`}
        </span>
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '评测套件筛选' : 'Eval suite filter'}>
          {#each [
            { key: 'all', label: isZh ? '全部' : 'All' },
            { key: 'regressed', label: isZh ? '发生回退' : 'Regressed' },
            { key: 'blocking', label: isZh ? '阻断门禁' : 'Blocking' },
          ] as tab (tab.key)}
            <button
              type="button"
              role="tab"
              aria-selected={suiteFilter === tab.key}
              data-testid="ai-eval-filter-{tab.key}"
              class={cn(
                'cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium transition-colors',
                suiteFilter === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
              onclick={() => {
                suiteFilter = tab.key as 'all' | 'regressed' | 'blocking';
              }}
            >
              {tab.label}
            </button>
          {/each}
        </div>
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleSuites as s (s.id)}
          {@const deltaPct = Number((s.candidateScorePercent - s.baselineScorePercent).toFixed(2))}
          <li>
            <button
              type="button"
              disabled={!onInspectSuite}
              data-testid="ai-eval-suite-{s.id}"
              class={cn(
                'flex w-full flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-2 text-start text-xs transition-colors',
                onInspectSuite ? 'cursor-pointer hover:border-primary/60' : 'cursor-default',
              )}
              onclick={() => handleInspectSuite(s.id)}
            >
              <div class="flex min-w-0 flex-wrap items-center gap-1.5">
                <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                  {s.dimension}
                </code>
                <span class="font-mono text-xs font-semibold text-foreground">{s.suiteName}</span>
                <span class="rounded-[2px] bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  n={s.sampleCount} · {s.blockingGate ? 'hard-gate' : 'advisory'}
                </span>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
                <span class="text-muted-foreground">
                  {s.baselineScorePercent}% -&gt; {s.candidateScorePercent}% ({deltaPct >= 0 ? `+${deltaPct}` : deltaPct}%)
                </span>
                <span class={cn('rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase', verdictBadgeClass(s.verdict))}>
                  {s.verdict}
                </span>
              </div>
            </button>
          </li>
        {/each}
      </ul>
    </div>

    {#if onApprovePromote || onBlockRelease || onRerunFailedSuites}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="eval-gate-actions"
      >
        {#if onRerunFailedSuites && summary.regressedCount > 0}
          <button
            type="button"
            data-testid="ai-eval-rerun-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-primary"
            onclick={handleRerunFailed}
          >
            <RotateCcw class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '重跑回退套件' : 'Re-run Regressed'}</span>
          </button>
        {/if}
        {#if onBlockRelease}
          <button
            type="button"
            data-testid="ai-eval-block-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-destructive px-2.5 text-xs font-medium text-destructive-foreground transition-opacity hover:opacity-90"
            onclick={handleBlockRelease}
          >
            <ShieldBan class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '阻断上线发布' : 'Block Release'}</span>
          </button>
        {/if}
        {#if onApprovePromote}
          <button
            type="button"
            data-testid="ai-eval-promote-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={handleApprovePromote}
          >
            <CheckCircle2 class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '批准晋级生产' : 'Approve & Promote'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
