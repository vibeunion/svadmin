<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeIstioAmbientHboneWaypointDriftSummary,
    computeKeycloakRealmTokenSessionStormSummary,
    computeLonghornVolumeReplicaRebuildSummary,
    computeTrinoWorkerMemorySpillSkewSummary,
    type IstioAmbientHboneWaypointDriftCardWidgetProps,
    type KeycloakRealmTokenSessionStormCardWidgetProps,
    type LonghornVolumeReplicaRebuildCardWidgetProps,
    type TrinoWorkerMemorySpillSkewCardWidgetProps,
  } from '../istio-trino-longhorn-keycloak-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedWaypointId = $state('');
  let waypointFilter = $state<'all' | 'drift' | 'synced'>('all');
  let selectedPoolId = $state('');
  let poolFilter = $state<'all' | 'skewed' | 'balanced'>('all');
  let selectedVolumeId = $state('');
  let volumeFilter = $state<'all' | 'degraded' | 'healthy'>('all');
  let selectedRealmId = $state('');
  let realmFilter = $state<'all' | 'storm' | 'balanced'>('all');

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

{#if widgetType === 'istio-ambient-hbone-waypoint-drift-card'}
  {@const p = props as unknown as IstioAmbientHboneWaypointDriftCardWidgetProps}
  {@const waypoints = Array.isArray(p.waypoints) ? p.waypoints : []}
  {@const sum = computeIstioAmbientHboneWaypointDriftSummary(waypoints)}
  {@const visible =
    waypointFilter === 'all'
      ? waypoints
      : waypointFilter === 'drift'
        ? waypoints.filter(
            (w) =>
              w.posture === 'waypoint-authz-deny-or-hbone-handshake-risk' ||
              w.hboneHandshakeFailuresPerMin >= 5 ||
              w.xdsConfigSyncLagSec >= 60,
          )
        : waypoints.filter((w) => w.posture === 'hbone-mtls-waypoint-authz-synced')}
  <section
    data-surface-widget="istio-ambient-hbone-waypoint-drift-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.hboneOrAuthzRiskCount}/{sum.waypointCount} · hboneFail {sum.totalHandshakeFailuresPerMin}/m · maxXds {sum.maxXdsSyncLagSec}s
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'drift', 'synced'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={waypointFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {waypointFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (waypointFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'resync-waypoint-xds')}
        >
          {p.actionLabel ?? 'Resync Waypoint xDS'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedWaypointId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedWaypointId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedWaypointId = item.id;
              emitParam(p.param, item.namespaceWaypointService);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.namespaceWaypointService}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>hboneFail {item.hboneHandshakeFailuresPerMin}/m · deny {item.waypointAuthzDeniesPerMin}/m · xds {item.xdsConfigSyncLagSec}s</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'hbone-mtls-waypoint-authz-synced', 'ztunnel-xds-lag-or-l4-fallback-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'trino-worker-memory-spill-skew-card'}
  {@const p = props as unknown as TrinoWorkerMemorySpillSkewCardWidgetProps}
  {@const pools = Array.isArray(p.pools) ? p.pools : []}
  {@const sum = computeTrinoWorkerMemorySpillSkewSummary(pools)}
  {@const visible =
    poolFilter === 'all'
      ? pools
      : poolFilter === 'skewed'
        ? pools.filter(
            (x) =>
              x.posture === 'worker-oom-or-queued-starvation-risk' ||
              x.workerMemoryUsedPct >= 90 ||
              x.queuedQueries >= 150,
          )
        : pools.filter((x) => x.posture === 'memory-balanced-zero-oom-healthy')}
  <section
    data-surface-widget="trino-worker-memory-spill-skew-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        oomRisk {sum.oomOrQueueRiskCount}/{sum.poolCount} · maxMem {sum.maxWorkerMemoryPct}% · spill {sum.totalDiskSpillGibPerMin}GiB/m
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'skewed', 'balanced'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={poolFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {poolFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (poolFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'throttle-heavy-queries')}
        >
          {p.actionLabel ?? 'Throttle Heavy Queries'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedPoolId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedPoolId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedPoolId = item.id;
              emitParam(p.param, item.resourceGroupCatalogPool);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.resourceGroupCatalogPool}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>mem {item.workerMemoryUsedPct}% · spill {item.diskSpillGibPerMin}GiB/m · queued {item.queuedQueries}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'memory-balanced-zero-oom-healthy', 'join-skew-or-disk-spill-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'longhorn-volume-replica-rebuild-card'}
  {@const p = props as unknown as LonghornVolumeReplicaRebuildCardWidgetProps}
  {@const volumes = Array.isArray(p.volumes) ? p.volumes : []}
  {@const sum = computeLonghornVolumeReplicaRebuildSummary(volumes)}
  {@const visible =
    volumeFilter === 'all'
      ? volumes
      : volumeFilter === 'degraded'
        ? volumes.filter(
            (v) =>
              v.posture === 'volume-degraded-or-faulted-replica-risk' ||
              v.healthyReplicas < 2,
          )
        : volumes.filter((v) => v.posture === 'three-replicas-healthy-backup-fresh')}
  <section
    data-surface-widget="longhorn-volume-replica-rebuild-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        degraded {sum.degradedOrFaultedRiskCount}/{sum.volumeCount} · minReplicas {sum.minHealthyReplicas} · maxSnaps {sum.maxSnapshotChainCount}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'degraded', 'healthy'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={volumeFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {volumeFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (volumeFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'purge-snapshots-rebuild')}
        >
          {p.actionLabel ?? 'Purge Snapshots & Rebuild'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedVolumeId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedVolumeId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedVolumeId = item.id;
              emitParam(p.param, item.namespacePvcVolume);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.namespacePvcVolume}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>replicas {item.healthyReplicas} · rebuild {item.rebuildProgressPct}% · snaps {item.snapshotChainCount}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'three-replicas-healthy-backup-fresh', 'replica-rebuilding-or-snapshot-chain-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'keycloak-realm-token-session-storm-card'}
  {@const p = props as unknown as KeycloakRealmTokenSessionStormCardWidgetProps}
  {@const realms = Array.isArray(p.realms) ? p.realms : []}
  {@const sum = computeKeycloakRealmTokenSessionStormSummary(realms)}
  {@const visible =
    realmFilter === 'all'
      ? realms
      : realmFilter === 'storm'
        ? realms.filter(
            (r) =>
              r.posture === 'credential-stuffing-or-token-storm-risk' ||
              r.failedGrantPerMin >= 60 ||
              r.sessionCacheUsedPct >= 90,
          )
        : realms.filter((r) => r.posture === 'infinispan-sessions-balanced-jwks-fresh')}
  <section
    data-surface-widget="keycloak-realm-token-session-storm-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        storm {sum.stormOrStuffingRiskCount}/{sum.realmCount} · refresh {sum.totalTokenRefreshPerSec}/s · maxCache {sum.maxSessionCacheUsedPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'storm', 'balanced'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={realmFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {realmFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (realmFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'enforce-realm-brute-force-lock')}
        >
          {p.actionLabel ?? 'Enforce Brute-Force Lock'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedRealmId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedRealmId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedRealmId = item.id;
              emitParam(p.param, item.realmClientFlow);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.realmClientFlow}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>refresh {item.tokenRefreshPerSec}/s · fail {item.failedGrantPerMin}/m · cache {item.sessionCacheUsedPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'infinispan-sessions-balanced-jwks-fresh', 'refresh-token-burst-or-cache-eviction-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
