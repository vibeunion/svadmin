<script module lang="ts">
  export type AiSemanticCacheSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'clusters'
    | 'actions';

  export type AiSemanticCacheTier =
    | 'exact-prefix-kv'
    | 'vector-semantic'
    | 'bypass-miss';

  export type AiCacheClusterVerdict =
    | 'high-yield-isolated'
    | 'drift-near-threshold'
    | 'cross-tenant-risk';

  export type AiSemanticCachePosture =
    | 'optimal-isolated'
    | 'similarity-drift-watch'
    | 'isolation-fenced'
    | 'warming-index';

  export interface AiSemanticCacheClusterEntry {
    readonly id: string;
    readonly routeKey: string;
    readonly tier: AiSemanticCacheTier;
    readonly tenantScoped: boolean;
    readonly hitCount: number;
    readonly totalRequests: number;
    readonly cosineSimilarityFloor: number;
    readonly savedCostUsd: number;
    readonly avgCachedTtftMs: number;
    readonly verdict: AiCacheClusterVerdict;
  }

  export interface AiSemanticCacheSummaryInput {
    readonly posture: AiSemanticCachePosture;
    readonly similarityThreshold?: number | undefined;
    readonly clusters?: readonly AiSemanticCacheClusterEntry[] | undefined;
  }

  export interface AiSemanticCacheSummary {
    readonly posture: AiSemanticCachePosture;
    readonly clusterCount: number;
    readonly overallHitRatePct: number;
    readonly totalSavedCostUsd: number;
    readonly avgCachedTtftMs: number;
    readonly unscopedLeakCount: number;
    readonly driftClusterCount: number;
    readonly servingSafe: boolean;
  }

  export function computeAiSemanticCacheSummary(
    input: AiSemanticCacheSummaryInput,
  ): AiSemanticCacheSummary {
    const clusters = input.clusters ?? [];
    const threshold = input.similarityThreshold ?? 0.95;
    let totalHits = 0;
    let totalReqs = 0;
    let totalSavedCostUsd = 0;
    let ttftSum = 0;
    let unscopedLeakCount = 0;
    let driftClusterCount = 0;

    for (const c of clusters) {
      totalHits += Math.max(0, c.hitCount);
      totalReqs += Math.max(0, c.totalRequests);
      totalSavedCostUsd += Math.max(0, c.savedCostUsd);
      ttftSum += Math.max(0, c.avgCachedTtftMs);
      if (!c.tenantScoped || c.verdict === 'cross-tenant-risk') {
        unscopedLeakCount += 1;
      }
      if (
        c.verdict === 'drift-near-threshold' ||
        (c.tier === 'vector-semantic' && c.cosineSimilarityFloor < threshold)
      ) {
        driftClusterCount += 1;
      }
    }

    const overallHitRatePct =
      totalReqs > 0 ? Number(((totalHits / totalReqs) * 100).toFixed(1)) : 0;

    return {
      posture: input.posture,
      clusterCount: clusters.length,
      overallHitRatePct,
      totalSavedCostUsd: Number(totalSavedCostUsd.toFixed(2)),
      avgCachedTtftMs:
        clusters.length > 0 ? Number((ttftSum / clusters.length).toFixed(1)) : 0,
      unscopedLeakCount,
      driftClusterCount,
      servingSafe:
        unscopedLeakCount === 0 && input.posture !== 'isolation-fenced',
    };
  }

  export interface AiSemanticCacheHitCardProps {
    cacheNamespace?: string | undefined;
    title: string;
    embeddingModel?: string | undefined;
    similarityThreshold?: number | undefined;
    posture: AiSemanticCachePosture;
    clusters?: readonly AiSemanticCacheClusterEntry[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onPurgeDriftedClusters?: ((namespace: string | undefined) => void) | undefined;
    onEnforceTenantPartition?: ((namespace: string | undefined) => void) | undefined;
    onTightenThreshold?: ((namespace: string | undefined) => void) | undefined;
    onInspectCluster?:
      | ((clusterId: string, namespace: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiSemanticCacheSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiSemanticCacheSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    DatabaseZap,
    RefreshCw,
    ShieldAlert,
    SlidersHorizontal,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import {
    resolveAISemanticContext,
    useAIProviderContext,
  } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    cacheNamespace,
    title,
    embeddingModel = 'text-embedding-3-small-int8',
    similarityThreshold = 0.96,
    posture,
    clusters = [],
    collapsible = true,
    defaultExpanded = true,
    onPurgeDriftedClusters,
    onEnforceTenantPartition,
    onTightenThreshold,
    onInspectCluster,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiSemanticCacheHitCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiSemanticCacheSlot>(
      aiContext,
      'AiSemanticCacheHitCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let clusterFilter = $state<'all' | 'risks' | 'semantic'>('all');

  const summary = $derived(
    computeAiSemanticCacheSummary({
      posture,
      similarityThreshold,
      clusters,
    }),
  );

  const visibleClusters = $derived(
    clusterFilter === 'all'
      ? clusters
      : clusterFilter === 'semantic'
        ? clusters.filter((c) => c.tier === 'vector-semantic')
        : clusters.filter(
            (c) => !c.tenantScoped || c.verdict !== 'high-yield-isolated',
          ),
  );

  function postureBadgeClass(p: AiSemanticCachePosture): string {
    if (p === 'optimal-isolated') return 'bg-success/15 text-success';
    if (p === 'similarity-drift-watch' || p === 'warming-index') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiSemanticCachePosture): string {
    if (!isZh) return p;
    if (p === 'optimal-isolated') return '多租户隔离高命中';
    if (p === 'similarity-drift-watch') return '余弦阈值漂移观察';
    if (p === 'warming-index') return '语义缓存预热中';
    return '跨租户污染围栏阻断';
  }

  function verdictBadgeClass(v: AiCacheClusterVerdict): string {
    if (v === 'high-yield-isolated') return 'bg-success/15 text-success';
    if (v === 'drift-near-threshold') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handlePurge(): void {
    onPurgeDriftedClusters?.(cacheNamespace);
    aiContext.telemetry.onFeedback?.({
      component: 'AiSemanticCacheHitCard',
      value: 'semantic_cache_purge_drifted',
      ...(cacheNamespace !== undefined ? { targetId: cacheNamespace } : {}),
    });
  }

  function handleEnforceTenant(): void {
    onEnforceTenantPartition?.(cacheNamespace);
    aiContext.telemetry.onFeedback?.({
      component: 'AiSemanticCacheHitCard',
      value: 'semantic_cache_enforce_tenant_partition',
      ...(cacheNamespace !== undefined ? { targetId: cacheNamespace } : {}),
    });
  }

  function handleTighten(): void {
    onTightenThreshold?.(cacheNamespace);
    aiContext.telemetry.onFeedback?.({
      component: 'AiSemanticCacheHitCard',
      value: 'semantic_cache_tighten_threshold',
      ...(cacheNamespace !== undefined ? { targetId: cacheNamespace } : {}),
    });
  }

  function handleInspect(clusterId: string): void {
    onInspectCluster?.(clusterId, cacheNamespace);
    aiContext.telemetry.onFeedback?.({
      component: 'AiSemanticCacheHitCard',
      value: `semantic_cache_inspect_cluster:${clusterId}`,
      ...(cacheNamespace !== undefined ? { targetId: cacheNamespace } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="semantic-cache-hit-card"
  data-posture={posture}
  data-serving-safe={summary.servingSafe ? 'true' : 'false'}
  data-testid="ai-semantic-cache-hit-card"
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
      <DatabaseZap class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {embeddingModel} · cos &ge; {similarityThreshold}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="semantic-cache-posture-badge"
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
          aria-label={isZh ? '折叠或展开语义缓存路由簇明细' : 'Toggle semantic cache clusters'}
          data-testid="semantic-cache-collapse-toggle"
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
    data-testid="semantic-cache-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '综合命中率' : 'Overall Hit Rate'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="semantic-cache-hit-rate"
      >
        {summary.overallHitRatePct}%
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '节省推理成本' : 'Token Cost Saved'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-success"
        data-testid="semantic-cache-saved-usd"
      >
        ${summary.totalSavedCostUsd}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '跨租户未隔离簇' : 'Unscoped Tenant Risks'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.unscopedLeakCount > 0 ? 'text-destructive' : 'text-success',
        )}
        data-testid="semantic-cache-leak-count"
      >
        {summary.unscopedLeakCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '命中平均 TTFT' : 'Avg Cached TTFT'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="semantic-cache-ttft"
      >
        {summary.avgCachedTtftMs}ms
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.clusters)}
      style={semantic.styles.clusters}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'risks', 'semantic'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={clusterFilter === tab}
            data-testid="semantic-cache-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              clusterFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (clusterFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleClusters as c (c.id)}
          <li>
            <button
              type="button"
              data-testid="semantic-cache-item-{c.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(c.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {c.routeKey} [{c.tier}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(c.verdict),
                  )}
                >
                  {c.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                hits {c.hitCount}/{c.totalRequests} · cosFloor={c.cosineSimilarityFloor} · tenantScoped={c.tenantScoped ? 'yes' : 'no'} · saved ${c.savedCostUsd} · TTFT {c.avgCachedTtftMs}ms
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
    {#if onTightenThreshold}
      <button
        type="button"
        data-testid="semantic-cache-tighten-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleTighten}
      >
        <SlidersHorizontal class="size-3.5" aria-hidden="true" />
        {isZh ? '收紧余弦相似度阈值' : 'Tighten Cosine Threshold'}
      </button>
    {/if}

    {#if onEnforceTenantPartition}
      <button
        type="button"
        data-testid="semantic-cache-partition-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleEnforceTenant}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '强制租户命名空间隔离' : 'Enforce Tenant Partition'}
      </button>
    {/if}

    {#if onPurgeDriftedClusters}
      <button
        type="button"
        data-testid="semantic-cache-purge-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handlePurge}
      >
        <RefreshCw class="size-3.5" aria-hidden="true" />
        {isZh ? '驱逐漂移缓存簇' : 'Purge Drifted Clusters'}
      </button>
    {/if}
  </footer>
</section>
