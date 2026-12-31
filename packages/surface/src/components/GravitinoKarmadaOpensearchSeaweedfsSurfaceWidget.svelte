<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeGravitinoMetalakeFilesetCredentialVendingSummary,
    computeKarmadaMulticlusterPropagationFailoverSummary,
    computeOpensearchOndiskVectorRemoteStoreSummary,
    computeSeaweedfsErasureVolumeFilerMetaSummary,
    type GravitinoMetalakeFilesetCredentialVendingCardWidgetProps,
    type KarmadaMulticlusterPropagationFailoverCardWidgetProps,
    type OpensearchOndiskVectorRemoteStoreCardWidgetProps,
    type SeaweedfsErasureVolumeFilerMetaCardWidgetProps,
  } from '../gravitino-karmada-opensearch-seaweedfs-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedGravitinoId = $state('');
  let gravitinoFilter = $state<'all' | 'vending-risk' | 'hardened'>('all');
  let selectedKarmadaId = $state('');
  let karmadaFilter = $state<'all' | 'failover-risk' | 'healthy'>('all');
  let selectedOpensearchId = $state('');
  let opensearchFilter = $state<'all' | 'knn-risk' | 'healthy'>('all');
  let selectedSeaweedId = $state('');
  let seaweedFilter = $state<'all' | 'ec-risk' | 'healthy'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(
    paramRaw: unknown,
    nextVal: string | number | boolean | null,
  ): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function toneBadge(posture: string, ok: string, warn: string): string {
    if (posture === ok) return 'bg-success/15 text-success';
    if (posture === warn) return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(
    typeof props['title'] === 'string' ? props['title'] : '',
  );
</script>

{#if widgetType === 'gravitino-metalake-fileset-credential-vending-card'}
  {@const p = props as unknown as GravitinoMetalakeFilesetCredentialVendingCardWidgetProps}
  {@const metalakes = Array.isArray(p.metalakes) ? p.metalakes : []}
  {@const summary = computeGravitinoMetalakeFilesetCredentialVendingSummary(metalakes)}
  {@const visible = metalakes.filter((it) =>
    gravitinoFilter === 'all'
      ? true
      : gravitinoFilter === 'vending-risk'
        ? it.posture !== 'metalake-rbac-owner-vended-fileset-healthy'
        : it.posture === 'metalake-rbac-owner-vended-fileset-healthy',
  )}
  <section
    data-surface-widget="gravitino-metalake-fileset-credential-vending-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        metalakes={summary.metalakeCount} · risk={summary.staticAkskOrOwnerlessRiskCount} · leaksBlocked={summary.totalDeniedStaticSecretLeakCount}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'vending-risk', 'hardened'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {gravitinoFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (gravitinoFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="gravitino-vending-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedGravitinoId || metalakes[0]?.id || 'rotate-vended-sts')}
        >
          {p.actionLabel ?? 'Rotate Vended STS'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-start text-xs hover:bg-muted/60"
            onclick={() => {
              selectedGravitinoId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.metalakeCatalogFileset}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">ttl={item.vendedCredentialTtlSec}s · miss={item.gvfsFuseMetaCacheMissPct}% · denied={item.deniedStaticSecretLeakCount}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'metalake-rbac-owner-vended-fileset-healthy', 'extended-vended-ttl-or-gvfs-cache-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'karmada-multicluster-propagation-failover-card'}
  {@const p = props as unknown as KarmadaMulticlusterPropagationFailoverCardWidgetProps}
  {@const propagations = Array.isArray(p.propagations) ? p.propagations : []}
  {@const summary = computeKarmadaMulticlusterPropagationFailoverSummary(propagations)}
  {@const visible = propagations.filter((it) =>
    karmadaFilter === 'all'
      ? true
      : karmadaFilter === 'failover-risk'
        ? it.posture !== 'graceful-failover-estimator-quorum-healthy'
        : it.posture === 'graceful-failover-estimator-quorum-healthy',
  )}
  <section
    data-surface-widget="karmada-multicluster-propagation-failover-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        propagations={summary.propagationCount} · risk={summary.splitBrainOrEvictionRiskCount} · evictions={summary.totalPendingFailoverEvictionCount}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'failover-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {karmadaFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (karmadaFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="karmada-failover-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedKarmadaId || propagations[0]?.id || 'rebalance-propagation')}
        >
          {p.actionLabel ?? 'Rebalance Propagation'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-start text-xs hover:bg-muted/60"
            onclick={() => {
              selectedKarmadaId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.propagationMemberClusterWorkload}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">lag={item.workSyncLagSeconds}s · evict={item.pendingFailoverEvictionCount} · unsched={item.estimatorUnschedulableRatioPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'graceful-failover-estimator-quorum-healthy', 'short-grace-or-estimator-skew-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'opensearch-ondisk-vector-remote-store-card'}
  {@const p = props as unknown as OpensearchOndiskVectorRemoteStoreCardWidgetProps}
  {@const indices = Array.isArray(p.indices) ? p.indices : []}
  {@const summary = computeOpensearchOndiskVectorRemoteStoreSummary(indices)}
  {@const visible = indices.filter((it) =>
    opensearchFilter === 'all'
      ? true
      : opensearchFilter === 'knn-risk'
        ? it.posture !== 'ondisk-faiss-rescore-remotestore-healthy'
        : it.posture === 'ondisk-faiss-rescore-remotestore-healthy',
  )}
  <section
    data-surface-widget="opensearch-ondisk-vector-remote-store-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        indices={summary.indexCount} · risk={summary.breakerOrReplicationRiskCount} · minRecall={summary.minRescoreRecallAt10Pct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'knn-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {opensearchFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (opensearchFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="opensearch-vector-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedOpensearchId || indices[0]?.id || 'tune-rescore-oversample')}
        >
          {p.actionLabel ?? 'Tune Oversample'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-start text-xs hover:bg-muted/60"
            onclick={() => {
              selectedOpensearchId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.indexShardCompressionGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">knn={item.knnOffHeapMemoryPct}% · lag={item.remoteStoreSegmentLagSec}s · recall={item.rescoreRecallAt10Pct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'ondisk-faiss-rescore-remotestore-healthy', 'knn-memory-pressure-or-remote-lag-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'seaweedfs-erasure-volume-filer-meta-card'}
  {@const p = props as unknown as SeaweedfsErasureVolumeFilerMetaCardWidgetProps}
  {@const volumes = Array.isArray(p.volumes) ? p.volumes : []}
  {@const summary = computeSeaweedfsErasureVolumeFilerMetaSummary(volumes)}
  {@const visible = volumes.filter((it) =>
    seaweedFilter === 'all'
      ? true
      : seaweedFilter === 'ec-risk'
        ? it.posture !== 'ec-10plus4-vacuumed-filer-leveldb-healthy'
        : it.posture === 'ec-10plus4-vacuumed-filer-leveldb-healthy',
  )}
  <section
    data-surface-widget="seaweedfs-erasure-volume-filer-meta-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        volumes={summary.volumeGroupCount} · risk={summary.ecSlotOrFilerStallRiskCount} · maxP99={summary.maxFilerMetaP99LatencyMs}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'ec-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {seaweedFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (seaweedFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="seaweedfs-erasure-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedSeaweedId || volumes[0]?.id || 'vacuum-ec-volumes')}
        >
          {p.actionLabel ?? 'Vacuum & Rebalance EC'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-start text-xs hover:bg-muted/60"
            onclick={() => {
              selectedSeaweedId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.rackCollectionVolumeGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">gc={item.volumeGarbageRatioPct}% · p99={item.filerMetaP99LatencyMs}ms · breaks={item.needleFiemapExtentBreaks}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'ec-10plus4-vacuumed-filer-leveldb-healthy', 'garbage-ratio-or-needle-extent-break-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
