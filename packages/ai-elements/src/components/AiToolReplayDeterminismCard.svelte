<script module lang="ts">
  export type AiToolReplayDeterminismSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'traces'
    | 'actions';

  export type AiToolExecutionClass =
    | 'idempotent-read'
    | 'deterministic-sandbox'
    | 'keyed-mutation'
    | 'non-idempotent-external';

  export type AiToolReplayVerdict =
    | 'exact-digest-match'
    | 'semantic-equivalent'
    | 'nondeterministic-divergence'
    | 'unkeyed-side-effect';

  export type AiToolReplayPosture =
    | 'deterministic-verified'
    | 'semantic-drift-review'
    | 'unkeyed-mutation-blocked'
    | 'replaying-traces';

  export interface AiToolReplayTraceItem {
    readonly id: string;
    readonly toolName: string;
    readonly executionClass: AiToolExecutionClass;
    readonly argsHashMatched: boolean;
    readonly hasIdempotencyKey: boolean;
    readonly rollbackCompensatorReady: boolean;
    readonly outputSimilarityPct: number;
    readonly verdict: AiToolReplayVerdict;
  }

  export interface AiToolReplayDeterminismSummaryInput {
    readonly posture: AiToolReplayPosture;
    readonly minSimilarityPct?: number | undefined;
    readonly traces?: readonly AiToolReplayTraceItem[] | undefined;
  }

  export interface AiToolReplayDeterminismSummary {
    readonly posture: AiToolReplayPosture;
    readonly traceCount: number;
    readonly exactMatchCount: number;
    readonly divergedCount: number;
    readonly unkeyedMutationCount: number;
    readonly rollbackReadyCount: number;
    readonly replaySafeToPromote: boolean;
  }

  export function computeAiToolReplayDeterminismSummary(
    input: AiToolReplayDeterminismSummaryInput,
  ): AiToolReplayDeterminismSummary {
    const traces = input.traces ?? [];
    const minSimilarityPct = input.minSimilarityPct ?? 95;
    let exactMatchCount = 0;
    let divergedCount = 0;
    let unkeyedMutationCount = 0;
    let rollbackReadyCount = 0;

    for (const t of traces) {
      const isMutation =
        t.executionClass === 'keyed-mutation' ||
        t.executionClass === 'non-idempotent-external';
      if (t.rollbackCompensatorReady) rollbackReadyCount += 1;
      if (
        t.verdict === 'unkeyed-side-effect' ||
        (isMutation && !t.hasIdempotencyKey)
      ) {
        unkeyedMutationCount += 1;
      } else if (
        !t.argsHashMatched ||
        t.verdict === 'nondeterministic-divergence' ||
        t.outputSimilarityPct < minSimilarityPct
      ) {
        divergedCount += 1;
      } else if (t.verdict === 'exact-digest-match') {
        exactMatchCount += 1;
      }
    }

    return {
      posture: input.posture,
      traceCount: traces.length,
      exactMatchCount,
      divergedCount,
      unkeyedMutationCount,
      rollbackReadyCount,
      replaySafeToPromote:
        unkeyedMutationCount === 0 &&
        divergedCount === 0 &&
        input.posture !== 'unkeyed-mutation-blocked' &&
        input.posture !== 'replaying-traces',
    };
  }

  export interface AiToolReplayDeterminismCardProps {
    sessionId?: string | undefined;
    title: string;
    snapshotDigest?: string | undefined;
    posture: AiToolReplayPosture;
    minSimilarityPct?: number | undefined;
    traces?: readonly AiToolReplayTraceItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onFreezeReplaySnapshot?: ((sessionId: string | undefined) => void) | undefined;
    onQuarantineDivergedTools?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onRerunDeterministicVerify?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectTrace?:
      | ((traceId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiToolReplayDeterminismSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiToolReplayDeterminismSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    History,
    Lock,
    RefreshCw,
    ShieldAlert,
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
    snapshotDigest = 'sha256:replay-cassette-v1',
    posture,
    minSimilarityPct = 95,
    traces = [],
    collapsible = true,
    defaultExpanded = true,
    onFreezeReplaySnapshot,
    onQuarantineDivergedTools,
    onRerunDeterministicVerify,
    onInspectTrace,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiToolReplayDeterminismCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiToolReplayDeterminismSlot>(
      aiContext,
      'AiToolReplayDeterminismCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let traceFilter = $state<'all' | 'diverged' | 'unkeyed' | 'mutations'>('all');

  const summary = $derived(
    computeAiToolReplayDeterminismSummary({
      posture,
      minSimilarityPct,
      traces,
    }),
  );

  const visibleTraces = $derived(
    traceFilter === 'all'
      ? traces
      : traceFilter === 'unkeyed'
        ? traces.filter(
            (t) =>
              t.verdict === 'unkeyed-side-effect' ||
              ((t.executionClass === 'keyed-mutation' ||
                t.executionClass === 'non-idempotent-external') &&
                !t.hasIdempotencyKey),
          )
        : traceFilter === 'mutations'
          ? traces.filter(
              (t) =>
                t.executionClass === 'keyed-mutation' ||
                t.executionClass === 'non-idempotent-external',
            )
          : traces.filter(
              (t) =>
                !t.argsHashMatched ||
                t.verdict === 'nondeterministic-divergence' ||
                t.outputSimilarityPct < minSimilarityPct,
            ),
  );

  function postureBadgeClass(p: AiToolReplayPosture): string {
    if (p === 'deterministic-verified') return 'bg-success/15 text-success';
    if (p === 'semantic-drift-review' || p === 'replaying-traces') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiToolReplayPosture): string {
    if (!isZh) return p;
    if (p === 'deterministic-verified') return '重放摘要完全确定';
    if (p === 'semantic-drift-review') return '语义漂移待复核';
    if (p === 'replaying-traces') return '确定性轨迹回放中';
    return '无幂等键副作用阻断';
  }

  function verdictBadgeClass(v: AiToolReplayVerdict): string {
    if (v === 'exact-digest-match') return 'bg-success/15 text-success';
    if (v === 'semantic-equivalent') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleFreeze(): void {
    onFreezeReplaySnapshot?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiToolReplayDeterminismCard',
      value: 'tool_replay_freeze_snapshot',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleQuarantine(): void {
    onQuarantineDivergedTools?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiToolReplayDeterminismCard',
      value: 'tool_replay_quarantine_diverged',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleRerun(): void {
    onRerunDeterministicVerify?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiToolReplayDeterminismCard',
      value: 'tool_replay_rerun_verify',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(traceId: string): void {
    onInspectTrace?.(traceId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiToolReplayDeterminismCard',
      value: `tool_replay_inspect_trace:${traceId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="tool-replay-determinism-card"
  data-posture={posture}
  data-replay-safe={summary.replaySafeToPromote ? 'true' : 'false'}
  data-testid="ai-tool-replay-determinism-card"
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
      <History class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          snapshot: {snapshotDigest} · minSim={minSimilarityPct}%
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="tool-replay-posture-badge"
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
          aria-label={isZh ? '折叠或展开工具回放轨迹' : 'Toggle tool replay trace list'}
          data-testid="tool-replay-collapse-toggle"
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
    data-testid="tool-replay-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '摘要完全一致' : 'Exact Digest Match'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-success"
        data-testid="tool-replay-exact-count"
      >
        {summary.exactMatchCount}/{summary.traceCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '非确定性分叉' : 'Diverged Calls'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.divergedCount > 0 ? 'text-warning' : 'text-foreground',
        )}
        data-testid="tool-replay-diverged-count"
      >
        {summary.divergedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '无幂等键写操作' : 'Unkeyed Side-Effects'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.unkeyedMutationCount > 0 ? 'text-destructive' : 'text-success',
        )}
        data-testid="tool-replay-unkeyed-count"
      >
        {summary.unkeyedMutationCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '补偿回滚就绪' : 'Rollback Ready'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="tool-replay-rollback-count"
      >
        {summary.rollbackReadyCount}/{summary.traceCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.traces)}
      style={semantic.styles.traces}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'diverged', 'unkeyed', 'mutations'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={traceFilter === tab}
            data-testid="tool-replay-tab-{tab}"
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
              data-testid="tool-replay-item-{tr.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(tr.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {tr.toolName} [{tr.executionClass}]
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
                argsHash={tr.argsHashMatched ? 'match' : 'mismatch'} · idempotencyKey={tr.hasIdempotencyKey ? 'yes' : 'no'} · rollback={tr.rollbackCompensatorReady ? 'ready' : 'none'} · sim={tr.outputSimilarityPct}%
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
    {#if onRerunDeterministicVerify}
      <button
        type="button"
        data-testid="tool-replay-rerun-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleRerun}
      >
        <RefreshCw class="size-3.5" aria-hidden="true" />
        {isZh ? '重跑确定性回放' : 'Rerun Replay Verify'}
      </button>
    {/if}

    {#if onQuarantineDivergedTools}
      <button
        type="button"
        data-testid="tool-replay-quarantine-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleQuarantine}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '隔离非确定性工具' : 'Quarantine Diverged Tools'}
      </button>
    {/if}

    {#if onFreezeReplaySnapshot}
      <button
        type="button"
        disabled={!summary.replaySafeToPromote}
        data-testid="tool-replay-freeze-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
        onclick={handleFreeze}
      >
        <Lock class="size-3.5" aria-hidden="true" />
        {isZh ? '固化黄金回放快照' : 'Freeze Golden Replay'}
      </button>
    {/if}
  </footer>
</section>
