<script module lang="ts">
  export type AiReasoningBudgetSpinSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'traces'
    | 'actions';

  export type AiReasoningEffortTier =
    | 'minimal-direct'
    | 'standard-cot'
    | 'deep-deliberation'
    | 'unbounded-experimental';

  export type AiReasoningTraceVerdict =
    | 'converged-efficient'
    | 'high-burn-near-cap'
    | 'circular-spin-detected'
    | 'budget-exhausted-truncated';

  export type AiReasoningBudgetPosture =
    | 'budget-healthy-converged'
    | 'overthinking-burn-watch'
    | 'thought-loop-fenced'
    | 'deliberating-stream';

  export interface AiReasoningTraceItem {
    readonly id: string;
    readonly stepLabel: string;
    readonly effortTier: AiReasoningEffortTier;
    readonly thinkingTokensUsed: number;
    readonly thinkingTokenCap: number;
    readonly repeatNgramRatioPct: number;
    readonly selfBacktrackCount: number;
    readonly verdict: AiReasoningTraceVerdict;
  }

  export interface AiReasoningBudgetSpinSummaryInput {
    readonly posture: AiReasoningBudgetPosture;
    readonly spinRepeatThresholdPct?: number | undefined;
    readonly traces?: readonly AiReasoningTraceItem[] | undefined;
  }

  export interface AiReasoningBudgetSpinSummary {
    readonly posture: AiReasoningBudgetPosture;
    readonly traceCount: number;
    readonly totalThinkingTokens: number;
    readonly totalThinkingCap: number;
    readonly budgetUtilizationPct: number;
    readonly spinningTraceCount: number;
    readonly exhaustedTraceCount: number;
    readonly safeToContinueReasoning: boolean;
  }

  export function computeAiReasoningBudgetSpinSummary(
    input: AiReasoningBudgetSpinSummaryInput,
  ): AiReasoningBudgetSpinSummary {
    const traces = input.traces ?? [];
    const spinThreshold = Math.max(10, input.spinRepeatThresholdPct ?? 35);

    let totalThinkingTokens = 0;
    let totalThinkingCap = 0;
    let spinningTraceCount = 0;
    let exhaustedTraceCount = 0;

    for (const t of traces) {
      totalThinkingTokens += Math.max(0, t.thinkingTokensUsed);
      totalThinkingCap += Math.max(1, t.thinkingTokenCap);
      if (
        t.verdict === 'circular-spin-detected' ||
        t.repeatNgramRatioPct >= spinThreshold
      ) {
        spinningTraceCount += 1;
      }
      if (
        t.verdict === 'budget-exhausted-truncated' ||
        t.thinkingTokensUsed >= t.thinkingTokenCap
      ) {
        exhaustedTraceCount += 1;
      }
    }

    const budgetUtilizationPct =
      totalThinkingCap > 0
        ? Number(((totalThinkingTokens / totalThinkingCap) * 100).toFixed(1))
        : 0;

    return {
      posture: input.posture,
      traceCount: traces.length,
      totalThinkingTokens,
      totalThinkingCap,
      budgetUtilizationPct,
      spinningTraceCount,
      exhaustedTraceCount,
      safeToContinueReasoning:
        spinningTraceCount === 0 &&
        exhaustedTraceCount === 0 &&
        input.posture !== 'thought-loop-fenced' &&
        input.posture !== 'deliberating-stream',
    };
  }

  export interface AiReasoningBudgetSpinCardProps {
    sessionId?: string | undefined;
    title: string;
    modelProfile?: string | undefined;
    posture: AiReasoningBudgetPosture;
    spinRepeatThresholdPct?: number | undefined;
    traces?: readonly AiReasoningTraceItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onForceFinalAnswer?: ((sessionId: string | undefined) => void) | undefined;
    onDownshiftEffort?: ((sessionId: string | undefined) => void) | undefined;
    onResetSpinBreaker?: ((sessionId: string | undefined) => void) | undefined;
    onInspectTrace?:
      | ((traceId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiReasoningBudgetSpinSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiReasoningBudgetSpinSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    BrainCircuit,
    ChevronDown,
    FastForward,
    Gauge,
    OctagonPause,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import {
    resolveAISemanticContext,
    useAIProviderContext,
  } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    sessionId,
    title,
    modelProfile = 'reasoning-tier-r1-64k',
    posture,
    spinRepeatThresholdPct = 35,
    traces = [],
    collapsible = true,
    defaultExpanded = true,
    onForceFinalAnswer,
    onDownshiftEffort,
    onResetSpinBreaker,
    onInspectTrace,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiReasoningBudgetSpinCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiReasoningBudgetSpinSlot>(
      aiContext,
      'AiReasoningBudgetSpinCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let traceFilter = $state<'all' | 'spinning' | 'exhausted' | 'converged'>(
    'all',
  );

  const summary = $derived(
    computeAiReasoningBudgetSpinSummary({
      posture,
      spinRepeatThresholdPct,
      traces,
    }),
  );

  const visibleTraces = $derived(
    traceFilter === 'all'
      ? traces
      : traceFilter === 'spinning'
        ? traces.filter(
            (t) =>
              t.verdict === 'circular-spin-detected' ||
              t.repeatNgramRatioPct >= spinRepeatThresholdPct,
          )
        : traceFilter === 'exhausted'
          ? traces.filter(
              (t) =>
                t.verdict === 'budget-exhausted-truncated' ||
                t.thinkingTokensUsed >= t.thinkingTokenCap,
            )
          : traces.filter((t) => t.verdict === 'converged-efficient'),
  );

  function postureBadgeClass(p: AiReasoningBudgetPosture): string {
    if (p === 'budget-healthy-converged') return 'bg-success/15 text-success';
    if (p === 'overthinking-burn-watch' || p === 'deliberating-stream') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiReasoningBudgetPosture): string {
    if (!isZh) return p;
    if (p === 'budget-healthy-converged') return '推理预算收敛正常';
    if (p === 'overthinking-burn-watch') return '过度思考高消耗预警';
    if (p === 'deliberating-stream') return '深度推理流进行中';
    return '思维死循环熔断拦截';
  }

  function verdictBadgeClass(v: AiReasoningTraceVerdict): string {
    if (v === 'converged-efficient') return 'bg-success/15 text-success';
    if (v === 'high-burn-near-cap') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleForceAnswer(): void {
    onForceFinalAnswer?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiReasoningBudgetSpinCard',
      value: 'reasoning_spin_force_final_answer',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleDownshift(): void {
    onDownshiftEffort?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiReasoningBudgetSpinCard',
      value: 'reasoning_spin_downshift_effort',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleReset(): void {
    onResetSpinBreaker?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiReasoningBudgetSpinCard',
      value: 'reasoning_spin_reset_breaker',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(traceId: string): void {
    onInspectTrace?.(traceId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiReasoningBudgetSpinCard',
      value: `reasoning_spin_inspect_trace:${traceId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="reasoning-budget-spin-card"
  data-posture={posture}
  data-continue-safe={summary.safeToContinueReasoning ? 'true' : 'false'}
  data-testid="ai-reasoning-budget-spin-card"
  class={cn(
    'flex flex-col gap-3 rounded-[2px] border border-border bg-card p-4 text-card-foreground',
    semantic.classes.root,
    className,
  )}
  style={style ?? semantic.styles.root}
>
  <header
    class={cn(
      'flex flex-wrap items-center justify-between gap-2',
      semantic.classes.header,
    )}
    style={semantic.styles.header}
  >
    <div class="flex min-w-0 items-center gap-2">
      <BrainCircuit class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {modelProfile} · burn {summary.totalThinkingTokens}/{summary.totalThinkingCap} ({summary.budgetUtilizationPct}%) · spinThreshold {spinRepeatThresholdPct}%
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="reasoning-spin-posture-badge"
        class={cn(
          'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
          postureBadgeClass(posture),
        )}
      >
        {postureLabel(posture)}
      </span>

      {#if collapsible}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={isZh ? '折叠或展开推理轨迹列表' : 'Toggle reasoning traces'}
          data-testid="reasoning-spin-collapse-toggle"
          class="inline-flex size-7 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-muted/40 text-muted-foreground transition-colors hover:text-foreground"
          onclick={() => (expanded = !expanded)}
        >
          <ChevronDown
            class={cn(
              'size-3.5 transition-transform',
              !expanded && '-rotate-90',
            )}
            aria-hidden="true"
          />
        </button>
      {/if}
    </div>
  </header>

  <div
    data-testid="reasoning-spin-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '思维 Token 消耗率' : 'Budget Utilization'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="reasoning-spin-utilization"
      >
        {summary.budgetUtilizationPct}%
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '累计推理 Tokens' : 'Thinking Tokens'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="reasoning-spin-total-tokens"
      >
        {summary.totalThinkingTokens}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '循环自旋轨迹数' : 'Circular Spin Traces'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.spinningTraceCount > 0 ? 'text-destructive' : 'text-success',
        )}
        data-testid="reasoning-spin-loop-count"
      >
        {summary.spinningTraceCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '预算耗尽截断步' : 'Budget Exhausted'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.exhaustedTraceCount > 0 ? 'text-destructive' : 'text-success',
        )}
        data-testid="reasoning-spin-exhausted-count"
      >
        {summary.exhaustedTraceCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.traces)}
      style={semantic.styles.traces}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'spinning', 'exhausted', 'converged'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={traceFilter === tab}
            data-testid="reasoning-spin-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              traceFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (traceFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleTraces as tr (tr.id)}
          <li>
            <button
              type="button"
              data-testid="reasoning-spin-item-{tr.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(tr.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {tr.stepLabel} [{tr.effortTier}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(tr.verdict),
                  )}
                >
                  {tr.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                tokens={tr.thinkingTokensUsed}/{tr.thinkingTokenCap} · repeatNgram={tr.repeatNgramRatioPct}% · backtracks={tr.selfBacktrackCount}
              </span>
            </button>
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  <footer
    class={cn(
      'flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5',
      semantic.classes.actions,
    )}
    style={semantic.styles.actions}
  >
    {#if onResetSpinBreaker}
      <button
        type="button"
        data-testid="reasoning-spin-reset-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleReset}
      >
        <OctagonPause class="size-3.5" aria-hidden="true" />
        {isZh ? '重置熔断器计数' : 'Reset Spin Breaker'}
      </button>
    {/if}

    {#if onDownshiftEffort}
      <button
        type="button"
        data-testid="reasoning-spin-downshift-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-warning/40 bg-warning/10 px-2.5 text-xs font-medium text-warning transition-colors hover:bg-warning/20"
        onclick={handleDownshift}
      >
        <Gauge class="size-3.5" aria-hidden="true" />
        {isZh ? '降档推理强度' : 'Downshift Effort Tier'}
      </button>
    {/if}

    {#if onForceFinalAnswer}
      <button
        type="button"
        data-testid="reasoning-spin-force-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleForceAnswer}
      >
        <FastForward class="size-3.5" aria-hidden="true" />
        {isZh ? '截断自旋并强制收敛输出' : 'Force Final Answer Now'}
      </button>
    {/if}
  </footer>
</section>
