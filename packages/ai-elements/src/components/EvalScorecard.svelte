<script module lang="ts">
  export type EvalScorecardSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'dimensions'
    | 'cases'
    | 'actions';

  export type EvalRubricCategory =
    | 'accuracy'
    | 'faithfulness'
    | 'relevance'
    | 'safety'
    | 'latency'
    | 'cost';

  export type EvalVerdictStatus = 'pass' | 'warn' | 'fail';

  export interface EvalDimensionEntry {
    readonly id: string;
    readonly label: string;
    readonly category: EvalRubricCategory;
    readonly score: number;
    readonly threshold: number;
    readonly baselineScore?: number;
    readonly weight?: number;
  }

  export interface EvalFailureCaseEntry {
    readonly id: string;
    readonly prompt: string;
    readonly reason: string;
    readonly category?: EvalRubricCategory;
  }

  export interface EvalScorecardSummary {
    readonly overallScore: number;
    readonly overallDelta: number | null;
    readonly passCount: number;
    readonly warnCount: number;
    readonly failCount: number;
    readonly totalDimensions: number;
    readonly verdict: EvalVerdictStatus;
  }

  export function resolveEvalDimensionVerdict(
    score: number,
    threshold: number,
  ): EvalVerdictStatus {
    if (score < threshold) return 'fail';
    if (score < Math.min(99, threshold + 3)) return 'warn';
    return 'pass';
  }

  export function computeEvalScorecardSummary(
    dimensions: readonly EvalDimensionEntry[],
  ): EvalScorecardSummary {
    if (dimensions.length === 0) {
      return {
        overallScore: 0,
        overallDelta: null,
        passCount: 0,
        warnCount: 0,
        failCount: 0,
        totalDimensions: 0,
        verdict: 'pass',
      };
    }

    let weightedSum = 0;
    let totalWeight = 0;
    let baselineWeightedSum = 0;
    let baselineWeight = 0;
    let passCount = 0;
    let warnCount = 0;
    let failCount = 0;

    for (const dim of dimensions) {
      const score = Number.isFinite(dim.score) ? Math.max(0, Math.min(100, dim.score)) : 0;
      const threshold = Number.isFinite(dim.threshold)
        ? Math.max(0, Math.min(100, dim.threshold))
        : 0;
      const w =
        typeof dim.weight === 'number' && Number.isFinite(dim.weight) && dim.weight > 0
          ? dim.weight
          : 1;

      weightedSum += score * w;
      totalWeight += w;

      if (typeof dim.baselineScore === 'number' && Number.isFinite(dim.baselineScore)) {
        baselineWeightedSum += Math.max(0, Math.min(100, dim.baselineScore)) * w;
        baselineWeight += w;
      }

      const dimVerdict = resolveEvalDimensionVerdict(score, threshold);
      if (dimVerdict === 'fail') failCount += 1;
      else if (dimVerdict === 'warn') warnCount += 1;
      else passCount += 1;
    }

    const overallScore = totalWeight > 0 ? Number((weightedSum / totalWeight).toFixed(1)) : 0;
    const overallDelta =
      baselineWeight > 0
        ? Number((overallScore - baselineWeightedSum / baselineWeight).toFixed(1))
        : null;

    const verdict: EvalVerdictStatus =
      failCount > 0 ? 'fail' : warnCount > 0 ? 'warn' : 'pass';

    return {
      overallScore,
      overallDelta,
      passCount,
      warnCount,
      failCount,
      totalDimensions: dimensions.length,
      verdict,
    };
  }

  export interface EvalScorecardProps {
    runId?: string;
    title: string;
    candidateModel?: string;
    baselineModel?: string;
    sampleCount?: number;
    dimensions: readonly EvalDimensionEntry[];
    failureCases?: readonly EvalFailureCaseEntry[];
    collapsible?: boolean;
    defaultExpanded?: boolean;
    onSelectDimension?: (dimensionId: string, dimension: EvalDimensionEntry) => void;
    onPromoteCandidate?: (summary: EvalScorecardSummary) => void;
    classNames?: Partial<Readonly<Record<EvalScorecardSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<EvalScorecardSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import {
    AlertTriangle,
    Award,
    ChevronDown,
    FlaskConical,
    Rocket,
    XCircle,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    runId,
    title,
    candidateModel,
    baselineModel,
    sampleCount,
    dimensions,
    failureCases = [],
    collapsible = true,
    defaultExpanded = true,
    onSelectDimension,
    onPromoteCandidate,
    classNames,
    styles,
    class: className = '',
    style,
  }: EvalScorecardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<EvalScorecardSemanticSlot>(
      aiContext,
      'EvalScorecard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let showCases = $state(false);
  const summary = $derived(computeEvalScorecardSummary(dimensions));

  function verdictMeta(verdict: EvalVerdictStatus): {
    readonly label: string;
    readonly badgeCls: string;
    readonly borderCls: string;
    readonly barCls: string;
  } {
    if (verdict === 'fail') {
      return {
        label: isZh ? '未达门禁' : 'Failed Gate',
        badgeCls: 'bg-destructive/15 text-destructive',
        borderCls: 'border-destructive/45',
        barCls: 'bg-destructive',
      };
    }
    if (verdict === 'warn') {
      return {
        label: isZh ? '临界预警' : 'Marginal',
        badgeCls: 'bg-warning/15 text-warning',
        borderCls: 'border-warning/45',
        barCls: 'bg-warning',
      };
    }
    return {
      label: isZh ? '评测通过' : 'Passed Gate',
      badgeCls: 'bg-success/15 text-success',
      borderCls: 'border-border',
      barCls: 'bg-success',
    };
  }

  function dimensionVerdict(dim: EvalDimensionEntry): EvalVerdictStatus {
    return resolveEvalDimensionVerdict(dim.score, dim.threshold);
  }

  function handleSelectDimension(dim: EvalDimensionEntry): void {
    onSelectDimension?.(dim.id, dim);
    aiContext.telemetry.onFeedback?.({
      component: 'EvalScorecard',
      value: `dimension:${dim.id}`,
      ...(runId !== undefined ? { targetId: runId } : { targetId: dim.id }),
    });
  }

  function handlePromote(): void {
    onPromoteCandidate?.(summary);
    aiContext.telemetry.onFeedback?.({
      component: 'EvalScorecard',
      value: 'promote_candidate',
      ...(runId !== undefined ? { targetId: runId } : {}),
    });
  }

  const vMeta = $derived(verdictMeta(summary.verdict));
</script>

<section
  aria-label={title}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-2.5 rounded-lg border bg-card p-3.5 text-foreground shadow-xs',
    vMeta.borderCls,
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="EvalScorecard"
  data-slot="eval-scorecard-root"
  data-verdict={summary.verdict}
  data-expanded={expanded ? 'true' : 'false'}
  data-testid="ai-eval-scorecard"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="eval-scorecard-header"
  >
    <div class="flex min-w-0 flex-1 items-start gap-2">
      {#if summary.verdict === 'fail'}
        <XCircle class="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
      {:else if summary.verdict === 'warn'}
        <AlertTriangle class="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
      {:else}
        <FlaskConical class="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
      {/if}

      <div class="flex min-w-0 flex-col gap-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
          <span
            class={cn('rounded-[2px] px-1.5 py-0.5 text-[11px] font-semibold', vMeta.badgeCls)}
            data-testid="ai-eval-verdict"
          >
            {vMeta.label}
          </span>
        </div>
        {#if candidateModel || baselineModel}
          <p class="m-0 font-mono text-xs text-muted-foreground">
            {candidateModel ?? 'candidate'}{baselineModel ? ` vs ${baselineModel}` : ''}
          </p>
        {/if}
      </div>
    </div>

    <div
      class={cn('flex shrink-0 items-center gap-1.5', semantic.classes['actions'])}
      style={semantic.styles['actions']}
      data-slot="eval-scorecard-actions"
    >
      {#if onPromoteCandidate && summary.verdict !== 'fail'}
        <button
          type="button"
          data-testid="ai-eval-promote"
          class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[2px] border-0 bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
          onclick={handlePromote}
        >
          <Rocket class="size-3" aria-hidden="true" />
          <span>{isZh ? '准予发布' : 'Promote'}</span>
        </button>
      {/if}
      {#if collapsible}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded
            ? (isZh ? '收起评测详情' : 'Collapse eval dimensions')
            : (isZh ? '展开评测详情' : 'Expand eval dimensions')}
          data-testid="ai-eval-toggle"
          class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={() => {
            expanded = !expanded;
          }}
        >
          <ChevronDown
            class={cn(
              'size-3.5 transition-transform duration-150 motion-reduce:transition-none',
              !expanded && '-rotate-90',
            )}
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
    data-slot="eval-scorecard-summary"
    data-testid="ai-eval-summary"
  >
    <span class="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-foreground">
      <Award class="size-3.5 text-primary" aria-hidden="true" />
      {isZh ? `综合得分 ${summary.overallScore}` : `Score ${summary.overallScore}`}
    </span>
    {#if summary.overallDelta !== null}
      <span
        class={cn(
          'font-mono font-semibold tabular-nums',
          summary.overallDelta >= 0 ? 'text-success' : 'text-destructive',
        )}
        data-testid="ai-eval-delta"
      >
        {summary.overallDelta >= 0 ? `+${summary.overallDelta}` : `${summary.overallDelta}`}
      </span>
    {/if}
    <span class="font-mono tabular-nums">
      {isZh
        ? `${summary.passCount}/${summary.totalDimensions} 项达标`
        : `${summary.passCount}/${summary.totalDimensions} passed`}
    </span>
    {#if typeof sampleCount === 'number' && sampleCount > 0}
      <span class="ms-auto font-mono tabular-nums">
        {isZh ? `${sampleCount} 条样本` : `${sampleCount} samples`}
      </span>
    {/if}
  </div>

  {#if expanded}
    <div
      class={cn('grid grid-cols-1 gap-1.5 sm:grid-cols-2', semantic.classes['dimensions'])}
      style={semantic.styles['dimensions']}
      data-slot="eval-scorecard-dimensions"
    >
      {#each dimensions as dim (dim.id)}
        {@const dVerdict = dimensionVerdict(dim)}
        {@const dMeta = verdictMeta(dVerdict)}
        {@const delta =
          typeof dim.baselineScore === 'number'
            ? Number((dim.score - dim.baselineScore).toFixed(1))
            : null}
        <button
          type="button"
          data-testid="ai-eval-dim-{dim.id}"
          data-dim-verdict={dVerdict}
          class="flex cursor-pointer flex-col gap-1.5 rounded-[4px] border border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/30 p-2.5 text-start transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]/60"
          onclick={() => handleSelectDimension(dim)}
        >
          <div class="flex w-full items-center justify-between gap-2 text-xs">
            <span class="truncate font-medium text-foreground">{dim.label}</span>
            <span class="flex shrink-0 items-center gap-1 font-mono tabular-nums">
              <strong class="text-foreground">{dim.score}</strong>
              <span class="text-[10px] text-muted-foreground">/{dim.threshold}</span>
              {#if delta !== null}
                <span class={cn('text-[10px] font-semibold', delta >= 0 ? 'text-success' : 'text-destructive')}>
                  ({delta >= 0 ? `+${delta}` : `${delta}`})
                </span>
              {/if}
            </span>
          </div>
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              class={cn('h-full rounded-full transition-[width] duration-150', dMeta.barCls)}
              style="width: {Math.max(0, Math.min(100, dim.score))}%"
            ></div>
          </div>
        </button>
      {/each}
    </div>

    {#if failureCases.length > 0}
      <div
        class={cn('flex flex-col gap-1.5 border-t border-border pt-2', semantic.classes['cases'])}
        style={semantic.styles['cases']}
        data-slot="eval-scorecard-cases"
      >
        <button
          type="button"
          aria-expanded={showCases}
          data-testid="ai-eval-cases-toggle"
          class="inline-flex w-fit cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={() => {
            showCases = !showCases;
          }}
        >
          <span>
            {showCases
              ? (isZh ? `收起失败样本 (${failureCases.length})` : `Hide regressions (${failureCases.length})`)
              : (isZh ? `查看失败样本 (${failureCases.length})` : `View regressions (${failureCases.length})`)}
          </span>
        </button>

        {#if showCases}
          <ul class="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="ai-eval-cases-list">
            {#each failureCases as fc (fc.id)}
              <li
                class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2.5 py-1.5 text-[11px]"
                data-testid="ai-eval-case-{fc.id}"
              >
                <div class="font-medium text-foreground">{fc.prompt}</div>
                <div class="mt-0.5 text-destructive">{fc.reason}</div>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {/if}
  {/if}
</section>
