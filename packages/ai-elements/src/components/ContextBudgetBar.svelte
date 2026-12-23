<script module lang="ts">
  import type {
    ContextTokenBudgetSnapshot,
    ContextTokenBudgetStatus,
    EstimateContextTokenBudgetInput,
  } from '../conversation-virtual-budget.js';

  export type ContextBudgetSemanticSlot = 'root' | 'header' | 'meter' | 'breakdown' | 'actions';

  export interface ContextBudgetSegment {
    readonly key: string;
    readonly label: string;
    readonly tokens: number;
    readonly tone?: 'primary' | 'info' | 'warning' | 'neutral';
  }

  export function formatCompactTokenCount(tokens: number): string {
    const safe = Number.isFinite(tokens) ? Math.max(0, Math.round(tokens)) : 0;
    if (safe >= 1000) {
      return `${(safe / 1000).toFixed(safe >= 10_000 ? 0 : 1)}k`;
    }
    return String(safe);
  }

  export interface ContextBudgetBarProps {
    snapshot?: ContextTokenBudgetSnapshot;
    budgetInput?: EstimateContextTokenBudgetInput;
    segments?: readonly ContextBudgetSegment[];
    title?: string;
    compactLabel?: string;
    defaultShowBreakdown?: boolean;
    compacting?: boolean;
    onCompact?: () => void;
    classNames?: Partial<Readonly<Record<ContextBudgetSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<ContextBudgetSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import { ChevronDown, Minimize2 } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { estimateContextTokenBudget } from '../conversation-virtual-budget.js';
  import { cn } from '../utils.js';

  let {
    snapshot,
    budgetInput,
    segments = [],
    title,
    compactLabel,
    defaultShowBreakdown = false,
    compacting = false,
    onCompact,
    classNames,
    styles,
    class: className = '',
    style,
  }: ContextBudgetBarProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<ContextBudgetSemanticSlot>(
      aiContext,
      'ContextBudgetBar',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let showBreakdown = $state(untrack(() => defaultShowBreakdown));

  const resolvedSnapshot = $derived(
    snapshot ?? estimateContextTokenBudget(budgetInput ?? { maxTokens: 128_000 }),
  );

  function statusPillLabel(status: ContextTokenBudgetStatus, zh: boolean): string {
    if (status === 'critical') return zh ? '即将超限' : 'Critical';
    if (status === 'warning') return zh ? '接近上限' : 'High usage';
    return zh ? '预算充足' : 'Healthy';
  }

  function statusPillClass(status: ContextTokenBudgetStatus): string {
    if (status === 'critical') return 'bg-destructive/15 text-destructive';
    if (status === 'warning') return 'bg-warning/15 text-warning';
    return 'bg-success/15 text-success';
  }

  function barFillClass(status: ContextTokenBudgetStatus): string {
    if (status === 'critical') return 'bg-destructive';
    if (status === 'warning') return 'bg-warning';
    return 'bg-primary';
  }

  function segmentToneClass(tone: ContextBudgetSegment['tone']): string {
    if (tone === 'warning') return 'bg-warning';
    if (tone === 'info') return 'bg-primary/70';
    if (tone === 'neutral') return 'bg-muted-foreground/50';
    return 'bg-primary';
  }

  function handleCompact(): void {
    if (compacting) return;
    onCompact?.();
    aiContext.telemetry.onFeedback?.({
      component: 'ContextBudgetBar',
      value: 'compact',
    });
  }
</script>

<section
  aria-label={title ?? (isZh ? '上下文窗口预算' : 'Context window budget')}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-2 rounded-[4px] border border-border bg-card px-3 py-2.5 text-foreground',
    resolvedSnapshot.status === 'critical' && 'border-destructive/40',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="ContextBudgetBar"
  data-slot="context-budget-root"
  data-status={resolvedSnapshot.status}
  data-testid="ai-context-budget-bar"
>
  <header
    class={cn('flex flex-wrap items-center justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="context-budget-header"
  >
    <div class="flex min-w-0 flex-wrap items-center gap-1.5">
      <span class="text-xs font-semibold text-foreground">
        {title ?? (isZh ? '上下文容量' : 'Context Window')}
      </span>
      <span
        class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-muted-foreground"
        data-testid="ai-context-budget-usage"
      >
        {formatCompactTokenCount(resolvedSnapshot.usedTokens)} / {formatCompactTokenCount(resolvedSnapshot.maxTokens)} ({resolvedSnapshot.percent}%)
      </span>
      <span
        class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {statusPillClass(resolvedSnapshot.status)}"
        data-testid="ai-context-budget-status"
      >
        {statusPillLabel(resolvedSnapshot.status, isZh)}
      </span>
    </div>

    <div
      class={cn('flex shrink-0 items-center gap-1', semantic.classes['actions'])}
      style={semantic.styles['actions']}
      data-slot="context-budget-actions"
    >
      {#if onCompact}
        <button
          type="button"
          disabled={compacting}
          data-testid="ai-context-budget-compact"
          class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-3,var(--accent))] disabled:cursor-not-allowed disabled:opacity-50"
          onclick={handleCompact}
        >
          <Minimize2 class="size-3" aria-hidden="true" />
          <span>{compactLabel ?? (isZh ? '压缩上下文' : 'Compact')}</span>
        </button>
      {/if}
      {#if segments.length > 0}
        <button
          type="button"
          aria-expanded={showBreakdown}
          aria-label={showBreakdown ? (isZh ? '收起分项' : 'Hide breakdown') : (isZh ? '展开分项' : 'Show breakdown')}
          data-testid="ai-context-budget-toggle"
          class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={() => {
            showBreakdown = !showBreakdown;
          }}
        >
          <ChevronDown
            class={cn('size-3.5 transition-transform duration-150', !showBreakdown && '-rotate-90')}
            aria-hidden="true"
          />
        </button>
      {/if}
    </div>
  </header>

  <div
    class={cn('flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--svadmin-fill-2,var(--muted))]', semantic.classes['meter'])}
    style={semantic.styles['meter']}
    role="progressbar"
    aria-valuenow={resolvedSnapshot.percent}
    aria-valuemin={0}
    aria-valuemax={100}
    data-testid="ai-context-budget-meter"
  >
    {#if segments.length > 0 && resolvedSnapshot.maxTokens > 0}
      {#each segments as seg (seg.key)}
        {@const widthPct = Math.max(0, Math.min(100, (seg.tokens / resolvedSnapshot.maxTokens) * 100))}
        {#if widthPct > 0}
          <div
            class="h-full transition-all duration-150 {segmentToneClass(seg.tone)}"
            style="width: {widthPct.toFixed(2)}%"
            title="{seg.label}: {seg.tokens}"
          ></div>
        {/if}
      {/each}
    {:else}
      <div
        class="h-full rounded-full transition-all duration-150 {barFillClass(resolvedSnapshot.status)}"
        style="width: {resolvedSnapshot.percent}%"
      ></div>
    {/if}
  </div>

  {#if showBreakdown && segments.length > 0}
    <div
      class={cn('flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-muted-foreground', semantic.classes['breakdown'])}
      style={semantic.styles['breakdown']}
      data-slot="context-budget-breakdown"
      data-testid="ai-context-budget-breakdown"
    >
      {#each segments as seg (seg.key)}
        <span class="inline-flex items-center gap-1.5 tabular-nums">
          <span class="size-2 rounded-[2px] {segmentToneClass(seg.tone)}" aria-hidden="true"></span>
          <span>{seg.label}:</span>
          <strong class="font-mono font-medium text-foreground">{formatCompactTokenCount(seg.tokens)}</strong>
        </span>
      {/each}
    </div>
  {/if}
</section>
