<script module lang="ts">
  export type ContextCacheSemanticSlot =
    | 'root'
    | 'header'
    | 'meter'
    | 'summary'
    | 'segments'
    | 'actions';

  export type ContextCacheStrategyMode =
    | 'ephemeral-5m'
    | 'ephemeral-1h'
    | 'explicit-ttl'
    | 'prefix-auto';

  export type ContextCacheSegmentState =
    | 'hit'
    | 'write'
    | 'expired'
    | 'bypassed';

  export interface ContextCacheSegmentEntry {
    readonly id: string;
    readonly label: string;
    readonly tokens: number;
    readonly state: ContextCacheSegmentState;
    readonly ttlRemainingSeconds?: number | undefined;
  }

  export interface ContextCacheSummaryInput {
    readonly cachedReadTokens: number;
    readonly cacheWriteTokens: number;
    readonly uncachedInputTokens: number;
    readonly readDiscountRatio?: number | undefined;
    readonly writeMultiplier?: number | undefined;
    readonly savedUsd?: number | undefined;
    readonly ttftSavedMs?: number | undefined;
    readonly segments?: readonly ContextCacheSegmentEntry[] | undefined;
  }

  export interface ContextCacheSummary {
    readonly totalPromptTokens: number;
    readonly hitRatePercent: number;
    readonly writeSharePercent: number;
    readonly uncachedSharePercent: number;
    readonly effectiveBillableTokens: number;
    readonly expiredSegmentsCount: number;
    readonly bypassedSegmentsCount: number;
    readonly netSavedUsd: number;
    readonly ttftSavedMs: number;
  }

  export function computeContextCacheSummary(
    input: ContextCacheSummaryInput,
  ): ContextCacheSummary {
    const readTokens = Math.max(0, Math.trunc(input.cachedReadTokens));
    const writeTokens = Math.max(0, Math.trunc(input.cacheWriteTokens));
    const uncachedTokens = Math.max(0, Math.trunc(input.uncachedInputTokens));
    const totalPromptTokens = readTokens + writeTokens + uncachedTokens;

    const hitRatePercent =
      totalPromptTokens > 0 ? Math.round((readTokens / totalPromptTokens) * 100) : 0;
    const writeSharePercent =
      totalPromptTokens > 0 ? Math.round((writeTokens / totalPromptTokens) * 100) : 0;
    const uncachedSharePercent =
      totalPromptTokens > 0
        ? Math.max(0, 100 - hitRatePercent - writeSharePercent)
        : 0;

    const readDiscount =
      typeof input.readDiscountRatio === 'number' && Number.isFinite(input.readDiscountRatio)
        ? Math.max(0, Math.min(1, input.readDiscountRatio))
        : 0.1;
    const writeMult =
      typeof input.writeMultiplier === 'number' && Number.isFinite(input.writeMultiplier)
        ? Math.max(0, input.writeMultiplier)
        : 1.25;

    const effectiveBillableTokens = Math.round(
      readTokens * readDiscount + writeTokens * writeMult + uncachedTokens,
    );

    let expiredSegmentsCount = 0;
    let bypassedSegmentsCount = 0;
    for (const seg of input.segments ?? []) {
      if (seg.state === 'expired') expiredSegmentsCount += 1;
      else if (seg.state === 'bypassed') bypassedSegmentsCount += 1;
    }

    return {
      totalPromptTokens,
      hitRatePercent,
      writeSharePercent,
      uncachedSharePercent,
      effectiveBillableTokens,
      expiredSegmentsCount,
      bypassedSegmentsCount,
      netSavedUsd:
        typeof input.savedUsd === 'number' && Number.isFinite(input.savedUsd)
          ? Number(input.savedUsd.toFixed(4))
          : 0,
      ttftSavedMs:
        typeof input.ttftSavedMs === 'number' && Number.isFinite(input.ttftSavedMs)
          ? Math.max(0, Math.round(input.ttftSavedMs))
          : 0,
    };
  }

  export interface ContextCacheMetricsCardProps {
    cacheKey?: string | undefined;
    title: string;
    modelId?: string | undefined;
    mode?: ContextCacheStrategyMode | undefined;
    cachedReadTokens: number;
    cacheWriteTokens: number;
    uncachedInputTokens: number;
    savedUsd?: number | undefined;
    ttftSavedMs?: number | undefined;
    segments?: readonly ContextCacheSegmentEntry[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onWarmCache?: ((cacheKey: string | undefined) => void) | undefined;
    onPurgeCache?: ((cacheKey: string | undefined) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<ContextCacheSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<ContextCacheSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { ChevronDown, DatabaseZap, Flame, Trash2 } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    cacheKey,
    title,
    modelId,
    mode = 'prefix-auto',
    cachedReadTokens,
    cacheWriteTokens,
    uncachedInputTokens,
    savedUsd,
    ttftSavedMs,
    segments = [],
    collapsible = true,
    defaultExpanded = true,
    onWarmCache,
    onPurgeCache,
    classNames,
    styles,
    class: className = '',
    style,
  }: ContextCacheMetricsCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<ContextCacheSemanticSlot>(
      aiContext,
      'ContextCacheMetricsCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let segmentFilter = $state<'all' | ContextCacheSegmentState>('all');

  const summary = $derived(
    computeContextCacheSummary({
      cachedReadTokens,
      cacheWriteTokens,
      uncachedInputTokens,
      savedUsd,
      ttftSavedMs,
      segments,
    }),
  );

  const visibleSegments = $derived(
    segmentFilter === 'all'
      ? segments
      : segments.filter((s) => s.state === segmentFilter),
  );

  function segmentBadgeClass(st: ContextCacheSegmentState): string {
    if (st === 'hit') return 'bg-success/15 text-success';
    if (st === 'write') return 'bg-info/15 text-info';
    if (st === 'expired') return 'bg-warning/15 text-warning';
    return 'bg-muted text-muted-foreground';
  }

  function formatCompactInt(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
    return String(n);
  }

  function handleWarm(): void {
    onWarmCache?.(cacheKey);
    aiContext.telemetry.onFeedback?.({
      component: 'ContextCacheMetricsCard',
      value: 'warm_context_cache',
      ...(cacheKey !== undefined ? { targetId: cacheKey } : {}),
    });
  }

  function handlePurge(): void {
    onPurgeCache?.(cacheKey);
    aiContext.telemetry.onFeedback?.({
      component: 'ContextCacheMetricsCard',
      value: 'purge_context_cache',
      ...(cacheKey !== undefined ? { targetId: cacheKey } : {}),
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
  data-svadmin-component="ContextCacheMetricsCard"
  data-slot="context-cache-root"
  data-cache-mode={mode}
  data-testid="ai-context-cache-metrics-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="context-cache-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <DatabaseZap class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
          {mode}
        </span>
        {#if modelId}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {modelId}
          </code>
        {/if}
        <span
          data-testid="ai-context-cache-hit-badge"
          class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums {summary.hitRatePercent >= 50 ? 'bg-success/15 text-success' : summary.hitRatePercent >= 20 ? 'bg-info/15 text-info' : 'bg-warning/15 text-warning'}"
        >
          {summary.hitRatePercent}% {isZh ? '命中率' : 'hit'}
        </span>
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起上下文缓存监控卡' : 'Collapse context cache metrics card')
          : (isZh ? '展开上下文缓存监控卡' : 'Expand context cache metrics card')}
        data-testid="ai-context-cache-toggle"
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
  </header>

  <div
    class={cn('flex flex-col gap-1.5', semantic.classes['meter'])}
    style={semantic.styles['meter']}
    data-slot="context-cache-meter"
  >
    <div
      class="flex h-2 w-full overflow-hidden rounded-full bg-muted"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={summary.hitRatePercent}
      aria-label={isZh ? '提示词前缀缓存命中比例' : 'Prompt prefix cache hit share'}
    >
      {#if summary.hitRatePercent > 0}
        <div class="h-full bg-success transition-all" style:width={`${summary.hitRatePercent}%`}></div>
      {/if}
      {#if summary.writeSharePercent > 0}
        <div class="h-full bg-info transition-all" style:width={`${summary.writeSharePercent}%`}></div>
      {/if}
      {#if summary.uncachedSharePercent > 0}
        <div class="h-full bg-muted-foreground/35 transition-all" style:width={`${summary.uncachedSharePercent}%`}></div>
      {/if}
    </div>

    <div
      class={cn(
        'flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums',
        semantic.classes['summary'],
      )}
      style={semantic.styles['summary']}
      data-slot="context-cache-summary"
    >
      <div class="flex flex-wrap items-center gap-2 text-muted-foreground">
        <span>
          <span class="inline-block size-2 rounded-full bg-success"></span>
          {isZh ? '读取命中' : 'read'} <strong class="text-foreground">{formatCompactInt(cachedReadTokens)}</strong>
        </span>
        <span>
          <span class="inline-block size-2 rounded-full bg-info"></span>
          {isZh ? '新写入' : 'write'} <strong class="text-foreground">{formatCompactInt(cacheWriteTokens)}</strong>
        </span>
        <span>
          <span class="inline-block size-2 rounded-full bg-muted-foreground/40"></span>
          {isZh ? '未缓存' : 'uncached'} <strong class="text-foreground">{formatCompactInt(uncachedInputTokens)}</strong>
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#if summary.ttftSavedMs > 0}
          <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-[10px] font-semibold text-success">
            -{summary.ttftSavedMs}ms TTFT
          </span>
        {/if}
        {#if summary.netSavedUsd > 0}
          <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-[10px] font-semibold text-success">
            -${summary.netSavedUsd.toFixed(4)}
          </span>
        {/if}
      </div>
    </div>
  </div>

  {#if expanded}
    {#if segments.length > 0}
      <div
        class={cn('flex flex-col gap-2 rounded-[4px] border border-border bg-background p-2.5', semantic.classes['segments'])}
        style={semantic.styles['segments']}
        data-slot="context-cache-segments"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-medium text-muted-foreground">
            {isZh ? '前缀块状态分布' : 'Prefix Breakpoint Segments'}
          </span>
          <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '缓存块筛选' : 'Cache segment filter'}>
            {#each ['all', 'hit', 'write', 'expired'] as fState (fState)}
              <button
                type="button"
                role="tab"
                aria-selected={segmentFilter === fState}
                data-testid="ai-context-cache-filter-{fState}"
                class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {segmentFilter === fState ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
                onclick={() => {
                  segmentFilter = fState as 'all' | ContextCacheSegmentState;
                }}
              >
                {fState}
              </button>
            {/each}
          </div>
        </div>

        <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
          {#each visibleSegments as seg (seg.id)}
            <li
              data-testid="ai-context-cache-segment-{seg.id}"
              class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-[var(--svadmin-fill-1,var(--muted))] px-2.5 py-1.5 text-xs"
            >
              <span class="font-medium text-foreground">{seg.label}</span>
              <div class="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                <span class="text-muted-foreground">{formatCompactInt(seg.tokens)} tok</span>
                {#if typeof seg.ttlRemainingSeconds === 'number'}
                  <span class="text-muted-foreground">TTL {seg.ttlRemainingSeconds}s</span>
                {/if}
                <span class={cn('rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase', segmentBadgeClass(seg.state))}>
                  {seg.state}
                </span>
              </div>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if onWarmCache || onPurgeCache}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 pt-0.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="context-cache-actions"
      >
        {#if onPurgeCache}
          <button
            type="button"
            data-testid="ai-context-cache-purge-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
            onclick={handlePurge}
          >
            <Trash2 class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '淘汰前缀缓存' : 'Purge Cache'}</span>
          </button>
        {/if}
        {#if onWarmCache}
          <button
            type="button"
            data-testid="ai-context-cache-warm-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={handleWarm}
          >
            <Flame class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '预热缓存断点' : 'Warm Prefix Cache'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
