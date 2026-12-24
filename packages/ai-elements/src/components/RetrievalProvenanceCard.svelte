<script module lang="ts">
  export type RetrievalProvenanceSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'filters'
    | 'list'
    | 'chunk';

  export type RetrievalStrategyKind = 'vector' | 'hybrid' | 'bm25' | 'graph' | 'sql' | 'web';
  export type RetrievalGroundingStatus = 'cited' | 'supporting' | 'filtered' | 'stale';

  export interface RetrievalChunkEntry {
    readonly id: string;
    readonly title: string;
    readonly collection?: string;
    readonly strategy?: RetrievalStrategyKind;
    readonly status: RetrievalGroundingStatus;
    readonly score: number;
    readonly rerankScore?: number;
    readonly tokenCount?: number;
    readonly excerpt?: string;
    readonly uri?: string;
    readonly updatedAt?: string;
  }

  export interface RetrievalProvenanceSummary {
    readonly total: number;
    readonly cited: number;
    readonly supporting: number;
    readonly filtered: number;
    readonly stale: number;
    readonly totalTokens: number;
    readonly topScore: number;
    readonly avgCitedScore: number;
  }

  export function computeRetrievalProvenanceSummary(
    chunks: readonly RetrievalChunkEntry[],
  ): RetrievalProvenanceSummary {
    let cited = 0;
    let supporting = 0;
    let filtered = 0;
    let stale = 0;
    let totalTokens = 0;
    let topScore = 0;
    let citedScoreSum = 0;

    for (const chunk of chunks) {
      const effectiveScore =
        typeof chunk.rerankScore === 'number' && Number.isFinite(chunk.rerankScore)
          ? chunk.rerankScore
          : Number.isFinite(chunk.score)
            ? chunk.score
            : 0;
      const clampedScore = Math.max(0, Math.min(1, effectiveScore));
      if (clampedScore > topScore) topScore = clampedScore;

      if (chunk.status === 'cited') {
        cited += 1;
        citedScoreSum += clampedScore;
      } else if (chunk.status === 'supporting') {
        supporting += 1;
      } else if (chunk.status === 'filtered') {
        filtered += 1;
      } else if (chunk.status === 'stale') {
        stale += 1;
      }

      if (typeof chunk.tokenCount === 'number' && Number.isFinite(chunk.tokenCount) && chunk.tokenCount > 0) {
        totalTokens += Math.trunc(chunk.tokenCount);
      }
    }

    return {
      total: chunks.length,
      cited,
      supporting,
      filtered,
      stale,
      totalTokens,
      topScore: Number(topScore.toFixed(3)),
      avgCitedScore: cited > 0 ? Number((citedScoreSum / cited).toFixed(3)) : 0,
    };
  }

  export interface RetrievalProvenanceCardProps {
    queryId?: string;
    title: string;
    queryText?: string;
    strategy?: RetrievalStrategyKind;
    latencyMs?: number;
    chunks: readonly RetrievalChunkEntry[];
    collapsible?: boolean;
    defaultExpanded?: boolean;
    defaultFilter?: 'all' | RetrievalGroundingStatus;
    onSelectChunk?: (chunkId: string, chunk: RetrievalChunkEntry) => void;
    onRequery?: (queryText: string) => void;
    classNames?: Partial<Readonly<Record<RetrievalProvenanceSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<RetrievalProvenanceSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import {
    BookOpenCheck,
    ChevronDown,
    Database,
    ExternalLink,
    RefreshCw,
    Sparkles,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    queryId,
    title,
    queryText,
    strategy = 'hybrid',
    latencyMs,
    chunks,
    collapsible = true,
    defaultExpanded = true,
    defaultFilter = 'all',
    onSelectChunk,
    onRequery,
    classNames,
    styles,
    class: className = '',
    style,
  }: RetrievalProvenanceCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<RetrievalProvenanceSemanticSlot>(
      aiContext,
      'RetrievalProvenanceCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let activeFilter = $state<'all' | RetrievalGroundingStatus>(untrack(() => defaultFilter));
  let openExcerptIds = $state<Record<string, boolean>>({});

  const summary = $derived(computeRetrievalProvenanceSummary(chunks));
  const visibleChunks = $derived(
    activeFilter === 'all' ? chunks : chunks.filter((c) => c.status === activeFilter),
  );

  function statusMeta(status: RetrievalGroundingStatus): {
    readonly label: string;
    readonly badgeCls: string;
  } {
    switch (status) {
      case 'cited':
        return {
          label: isZh ? '已引用' : 'Cited',
          badgeCls: 'bg-success/15 text-success',
        };
      case 'supporting':
        return {
          label: isZh ? '支撑证据' : 'Supporting',
          badgeCls: 'bg-primary/12 text-primary',
        };
      case 'stale':
        return {
          label: isZh ? '索引过期' : 'Stale',
          badgeCls: 'bg-warning/15 text-warning',
        };
      default:
        return {
          label: isZh ? '阈值过滤' : 'Filtered',
          badgeCls: 'bg-muted text-muted-foreground',
        };
    }
  }

  function strategyLabel(kind: RetrievalStrategyKind): string {
    switch (kind) {
      case 'hybrid':
        return isZh ? '混合检索' : 'Hybrid';
      case 'vector':
        return isZh ? '向量检索' : 'Vector';
      case 'bm25':
        return 'BM25';
      case 'graph':
        return isZh ? '知识图谱' : 'GraphRAG';
      case 'sql':
        return 'SQL';
      default:
        return isZh ? '网页检索' : 'Web';
    }
  }

  function toggleExcerpt(chunkId: string): void {
    openExcerptIds = { ...openExcerptIds, [chunkId]: !openExcerptIds[chunkId] };
  }

  function handleSelectChunk(chunk: RetrievalChunkEntry): void {
    onSelectChunk?.(chunk.id, chunk);
    aiContext.telemetry.onSourceClick?.({
      component: 'RetrievalProvenanceCard',
      sourceKey: chunk.id,
      title: chunk.title,
      ...(chunk.uri ? { url: chunk.uri } : {}),
    });
  }

  function handleRequery(): void {
    const q = queryText ?? title;
    onRequery?.(q);
    aiContext.telemetry.onFeedback?.({
      component: 'RetrievalProvenanceCard',
      value: 'requery',
      ...(queryId !== undefined ? { targetId: queryId } : {}),
    });
  }

  const filterTabs = $derived<
    readonly { readonly key: 'all' | RetrievalGroundingStatus; readonly label: string; readonly count: number }[]
  >([
    { key: 'all', label: isZh ? '全部' : 'All', count: summary.total },
    { key: 'cited', label: isZh ? '已引用' : 'Cited', count: summary.cited },
    { key: 'supporting', label: isZh ? '支撑' : 'Supporting', count: summary.supporting },
    { key: 'filtered', label: isZh ? '已过滤' : 'Filtered', count: summary.filtered },
    ...(summary.stale > 0
      ? [{ key: 'stale' as const, label: isZh ? '过期' : 'Stale', count: summary.stale }]
      : []),
  ]);
</script>

<section
  aria-label={title}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-2.5 rounded-lg border border-border bg-card p-3.5 text-foreground shadow-xs',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="RetrievalProvenanceCard"
  data-slot="retrieval-provenance-root"
  data-strategy={strategy}
  data-expanded={expanded ? 'true' : 'false'}
  data-testid="ai-retrieval-provenance-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="retrieval-provenance-header"
  >
    <div class="flex min-w-0 flex-1 items-start gap-2">
      <Database class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col gap-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
          <span
            class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 text-[11px] font-medium text-primary"
            data-testid="ai-provenance-strategy"
          >
            {strategyLabel(strategy)}
          </span>
          {#if summary.cited > 0}
            <span class="inline-flex items-center gap-1 rounded-[2px] bg-success/15 px-1.5 py-0.5 text-[11px] font-semibold text-success">
              <BookOpenCheck class="size-3" aria-hidden="true" />
              {isZh ? `${summary.cited} 处溯源命中` : `${summary.cited} cited`}
            </span>
          {/if}
        </div>
        {#if queryText}
          <p class="m-0 truncate font-mono text-xs text-muted-foreground" title={queryText}>
            {queryText}
          </p>
        {/if}
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-1.5">
      {#if onRequery}
        <button
          type="button"
          data-testid="ai-provenance-requery"
          class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={handleRequery}
        >
          <RefreshCw class="size-3" aria-hidden="true" />
          <span>{isZh ? '重新检索' : 'Re-query'}</span>
        </button>
      {/if}
      {#if collapsible}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded
            ? (isZh ? '收起检索溯源' : 'Collapse provenance chunks')
            : (isZh ? '展开检索溯源' : 'Expand provenance chunks')}
          data-testid="ai-provenance-toggle"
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
    data-slot="retrieval-provenance-summary"
    data-testid="ai-provenance-summary"
  >
    <span class="font-mono tabular-nums">
      {isZh ? `召回 ${summary.total} 段` : `${summary.total} chunks`}
    </span>
    <span class="inline-flex items-center gap-1 text-primary">
      <Sparkles class="size-3" aria-hidden="true" />
      {isZh ? `最高分 ${summary.topScore.toFixed(2)}` : `Top ${summary.topScore.toFixed(2)}`}
    </span>
    {#if summary.totalTokens > 0}
      <span class="font-mono tabular-nums">
        {summary.totalTokens} tok
      </span>
    {/if}
    {#if typeof latencyMs === 'number' && latencyMs >= 0}
      <span class="ms-auto font-mono tabular-nums">{Math.round(latencyMs)}ms</span>
    {/if}
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-wrap items-center gap-1', semantic.classes['filters'])}
      style={semantic.styles['filters']}
      role="tablist"
      aria-label={isZh ? '溯源状态筛选' : 'Provenance grounding filter'}
      data-slot="retrieval-provenance-filters"
    >
      {#each filterTabs as tab (tab.key)}
        {@const selected = activeFilter === tab.key}
        <button
          type="button"
          role="tab"
          aria-selected={selected}
          data-testid="ai-provenance-filter-{tab.key}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center gap-1 rounded-[2px] border-0 px-2 text-[11px] transition-colors',
            selected
              ? 'bg-primary/12 font-semibold text-primary'
              : 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground hover:text-foreground',
          )}
          onclick={() => {
            activeFilter = tab.key;
          }}
        >
          <span>{tab.label}</span>
          <span class="font-mono tabular-nums opacity-75">({tab.count})</span>
        </button>
      {/each}
    </div>

    <ul
      class={cn('m-0 flex list-none flex-col gap-1.5 p-0', semantic.classes['list'])}
      style={semantic.styles['list']}
      data-slot="retrieval-provenance-list"
    >
      {#each visibleChunks as chunk (chunk.id)}
        {@const sMeta = statusMeta(chunk.status)}
        {@const excerptOpen = Boolean(openExcerptIds[chunk.id])}
        <li
          class={cn(
            'flex flex-col gap-1.5 rounded-[4px] border border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/30 px-2.5 py-2 text-xs',
            semantic.classes['chunk'],
          )}
          style={semantic.styles['chunk']}
          data-slot="retrieval-provenance-chunk"
          data-grounding-status={chunk.status}
          data-testid="ai-provenance-chunk-{chunk.id}"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex min-w-0 items-center gap-1.5">
              <button
                type="button"
                data-testid="ai-provenance-select-{chunk.id}"
                class="inline-flex min-w-0 cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-start font-medium text-foreground transition-colors hover:text-primary"
                onclick={() => handleSelectChunk(chunk)}
              >
                <span class="truncate">{chunk.title}</span>
                {#if chunk.uri}
                  <ExternalLink class="size-3 shrink-0 opacity-70" aria-hidden="true" />
                {/if}
              </button>
              {#if chunk.collection}
                <code class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {chunk.collection}
                </code>
              {/if}
            </div>

            <div class="flex shrink-0 items-center gap-1.5">
              <span class="font-mono text-[10px] tabular-nums text-muted-foreground">
                {typeof chunk.rerankScore === 'number'
                  ? `rerank ${chunk.rerankScore.toFixed(2)}`
                  : `sim ${chunk.score.toFixed(2)}`}
              </span>
              {#if typeof chunk.tokenCount === 'number'}
                <span class="font-mono text-[10px] tabular-nums text-muted-foreground">
                  {chunk.tokenCount}t
                </span>
              {/if}
              <span class={cn('rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold', sMeta.badgeCls)}>
                {sMeta.label}
              </span>
              {#if chunk.excerpt}
                <button
                  type="button"
                  aria-expanded={excerptOpen}
                  data-testid="ai-provenance-excerpt-btn-{chunk.id}"
                  class="cursor-pointer rounded-[2px] border border-border bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
                  onclick={() => toggleExcerpt(chunk.id)}
                >
                  {excerptOpen ? (isZh ? '收起片段' : 'Hide') : (isZh ? '片段' : 'Excerpt')}
                </button>
              {/if}
            </div>
          </div>

          {#if chunk.excerpt && excerptOpen}
            <p
              data-testid="ai-provenance-excerpt-{chunk.id}"
              class="m-0 rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-1.5 text-[11px] leading-relaxed text-foreground"
            >
              {chunk.excerpt}
            </p>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>
