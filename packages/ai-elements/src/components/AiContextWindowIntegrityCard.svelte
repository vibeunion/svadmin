<script module lang="ts">
  export type AiContextWindowIntegritySlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'blocks'
    | 'actions';

  export type AiContextBlockOrigin =
    | 'system-anchor'
    | 'verified-tool-evidence'
    | 'compacted-summary'
    | 'untrusted-external-memory';

  export type AiContextBlockVerdict =
    | 'pinned-intact'
    | 'compaction-constraint-loss'
    | 'instruction-override-poisoned'
    | 'budget-eviction-candidate';

  export type AiContextWindowPosture =
    | 'integrity-verified'
    | 'compaction-loss-review'
    | 'memory-poisoning-blocked'
    | 'compacting-context';

  export interface AiContextWindowBlockItem {
    readonly id: string;
    readonly blockLabel: string;
    readonly origin: AiContextBlockOrigin;
    readonly tokenCount: number;
    readonly anchorPinned: boolean;
    readonly constraintRetentionPct: number;
    readonly injectionSignalDetected: boolean;
    readonly verdict: AiContextBlockVerdict;
  }

  export interface AiContextWindowIntegritySummaryInput {
    readonly posture: AiContextWindowPosture;
    readonly maxTokenBudget?: number | undefined;
    readonly minRetentionPct?: number | undefined;
    readonly blocks?: readonly AiContextWindowBlockItem[] | undefined;
  }

  export interface AiContextWindowIntegritySummary {
    readonly posture: AiContextWindowPosture;
    readonly blockCount: number;
    readonly totalTokens: number;
    readonly budgetUtilizationPct: number;
    readonly pinnedAnchorCount: number;
    readonly compactionLossCount: number;
    readonly poisonedBlockCount: number;
    readonly safeToDispatchTurn: boolean;
  }

  export function computeAiContextWindowIntegritySummary(
    input: AiContextWindowIntegritySummaryInput,
  ): AiContextWindowIntegritySummary {
    const blocks = input.blocks ?? [];
    const maxTokenBudget = Math.max(1, input.maxTokenBudget ?? 128000);
    const minRetentionPct = input.minRetentionPct ?? 95;

    let totalTokens = 0;
    let pinnedAnchorCount = 0;
    let compactionLossCount = 0;
    let poisonedBlockCount = 0;

    for (const b of blocks) {
      totalTokens += Math.max(0, b.tokenCount);
      if (b.anchorPinned) pinnedAnchorCount += 1;
      if (
        b.injectionSignalDetected ||
        b.verdict === 'instruction-override-poisoned'
      ) {
        poisonedBlockCount += 1;
      } else if (
        b.verdict === 'compaction-constraint-loss' ||
        b.constraintRetentionPct < minRetentionPct ||
        (b.origin === 'system-anchor' && !b.anchorPinned)
      ) {
        compactionLossCount += 1;
      }
    }

    const budgetUtilizationPct = Number(
      ((totalTokens / maxTokenBudget) * 100).toFixed(1),
    );

    return {
      posture: input.posture,
      blockCount: blocks.length,
      totalTokens,
      budgetUtilizationPct,
      pinnedAnchorCount,
      compactionLossCount,
      poisonedBlockCount,
      safeToDispatchTurn:
        poisonedBlockCount === 0 &&
        compactionLossCount === 0 &&
        budgetUtilizationPct <= 100 &&
        input.posture !== 'memory-poisoning-blocked' &&
        input.posture !== 'compacting-context',
    };
  }

  export interface AiContextWindowIntegrityCardProps {
    threadId?: string | undefined;
    title: string;
    compactionEpoch?: number | undefined;
    posture: AiContextWindowPosture;
    maxTokenBudget?: number | undefined;
    minRetentionPct?: number | undefined;
    blocks?: readonly AiContextWindowBlockItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onPinSystemAnchors?: ((threadId: string | undefined) => void) | undefined;
    onPurgePoisonedMemories?:
      | ((threadId: string | undefined) => void)
      | undefined;
    onRecompactContext?: ((threadId: string | undefined) => void) | undefined;
    onInspectBlock?:
      | ((blockId: string, threadId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiContextWindowIntegritySlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiContextWindowIntegritySlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    Layers,
    Pin,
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
    threadId,
    title,
    compactionEpoch = 1,
    posture,
    maxTokenBudget = 128000,
    minRetentionPct = 95,
    blocks = [],
    collapsible = true,
    defaultExpanded = true,
    onPinSystemAnchors,
    onPurgePoisonedMemories,
    onRecompactContext,
    onInspectBlock,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiContextWindowIntegrityCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiContextWindowIntegritySlot>(
      aiContext,
      'AiContextWindowIntegrityCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let blockFilter = $state<'all' | 'poisoned' | 'loss' | 'anchors'>('all');

  const summary = $derived(
    computeAiContextWindowIntegritySummary({
      posture,
      maxTokenBudget,
      minRetentionPct,
      blocks,
    }),
  );

  const visibleBlocks = $derived(
    blockFilter === 'all'
      ? blocks
      : blockFilter === 'poisoned'
        ? blocks.filter(
            (b) =>
              b.injectionSignalDetected ||
              b.verdict === 'instruction-override-poisoned',
          )
        : blockFilter === 'anchors'
          ? blocks.filter((b) => b.origin === 'system-anchor' || b.anchorPinned)
          : blocks.filter(
              (b) =>
                b.verdict === 'compaction-constraint-loss' ||
                b.constraintRetentionPct < minRetentionPct ||
                (b.origin === 'system-anchor' && !b.anchorPinned),
            ),
  );

  function postureBadgeClass(p: AiContextWindowPosture): string {
    if (p === 'integrity-verified') return 'bg-success/15 text-success';
    if (p === 'compaction-loss-review' || p === 'compacting-context') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiContextWindowPosture): string {
    if (!isZh) return p;
    if (p === 'integrity-verified') return '上下文锚点完整';
    if (p === 'compaction-loss-review') return '压缩约束丢失待审';
    if (p === 'compacting-context') return '上下文窗口压缩中';
    return '记忆投毒指令阻断';
  }

  function verdictBadgeClass(v: AiContextBlockVerdict): string {
    if (v === 'pinned-intact') return 'bg-success/15 text-success';
    if (v === 'budget-eviction-candidate') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handlePinAnchors(): void {
    onPinSystemAnchors?.(threadId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiContextWindowIntegrityCard',
      value: 'context_window_pin_anchors',
      ...(threadId !== undefined ? { targetId: threadId } : {}),
    });
  }

  function handlePurgePoisoned(): void {
    onPurgePoisonedMemories?.(threadId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiContextWindowIntegrityCard',
      value: 'context_window_purge_poisoned',
      ...(threadId !== undefined ? { targetId: threadId } : {}),
    });
  }

  function handleRecompact(): void {
    onRecompactContext?.(threadId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiContextWindowIntegrityCard',
      value: 'context_window_recompact',
      ...(threadId !== undefined ? { targetId: threadId } : {}),
    });
  }

  function handleInspect(blockId: string): void {
    onInspectBlock?.(blockId, threadId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiContextWindowIntegrityCard',
      value: `context_window_inspect_block:${blockId}`,
      ...(threadId !== undefined ? { targetId: threadId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="context-window-integrity-card"
  data-posture={posture}
  data-dispatch-safe={summary.safeToDispatchTurn ? 'true' : 'false'}
  data-testid="ai-context-window-integrity-card"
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
      <Layers class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          epoch #{compactionEpoch} · tokens {summary.totalTokens}/{maxTokenBudget} ({summary.budgetUtilizationPct}%)
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="context-window-posture-badge"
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
          aria-label={isZh ? '折叠或展开上下文块列表' : 'Toggle context window blocks'}
          data-testid="context-window-collapse-toggle"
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
    data-testid="context-window-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '已锁定系统锚点' : 'Pinned Anchors'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-success"
        data-testid="context-window-pinned-count"
      >
        {summary.pinnedAnchorCount}/{summary.blockCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '预算占用率' : 'Budget Utilization'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.budgetUtilizationPct > 90 ? 'text-warning' : 'text-foreground',
        )}
        data-testid="context-window-budget-pct"
      >
        {summary.budgetUtilizationPct}%
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '压缩约束丢失' : 'Compaction Loss'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.compactionLossCount > 0 ? 'text-warning' : 'text-foreground',
        )}
        data-testid="context-window-loss-count"
      >
        {summary.compactionLossCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '记忆投毒信号' : 'Poisoned Blocks'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.poisonedBlockCount > 0 ? 'text-destructive' : 'text-success',
        )}
        data-testid="context-window-poisoned-count"
      >
        {summary.poisonedBlockCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.blocks)}
      style={semantic.styles.blocks}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'poisoned', 'loss', 'anchors'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={blockFilter === tab}
            data-testid="context-window-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              blockFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (blockFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleBlocks as blk (blk.id)}
          <li>
            <button
              type="button"
              data-testid="context-window-item-{blk.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(blk.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {blk.blockLabel} [{blk.origin}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(blk.verdict),
                  )}
                >
                  {blk.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                tokens={blk.tokenCount} · pinned={blk.anchorPinned ? 'yes' : 'no'} · retention={blk.constraintRetentionPct}% · injection={blk.injectionSignalDetected ? 'detected' : 'clean'}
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
    {#if onRecompactContext}
      <button
        type="button"
        data-testid="context-window-recompact-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleRecompact}
      >
        <RefreshCw class="size-3.5" aria-hidden="true" />
        {isZh ? '无损重压缩上下文' : 'Recompact Preserving Anchors'}
      </button>
    {/if}

    {#if onPurgePoisonedMemories}
      <button
        type="button"
        data-testid="context-window-purge-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handlePurgePoisoned}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '剔除投毒外部记忆' : 'Purge Poisoned Memory'}
      </button>
    {/if}

    {#if onPinSystemAnchors}
      <button
        type="button"
        disabled={!summary.safeToDispatchTurn}
        data-testid="context-window-pin-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
        onclick={handlePinAnchors}
      >
        <Pin class="size-3.5" aria-hidden="true" />
        {isZh ? '放行本轮上下文执行' : 'Certify & Dispatch Turn'}
      </button>
    {/if}
  </footer>
</section>
