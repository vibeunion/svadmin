<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeBgpRouteHealthSummary,
    computePiiColumnClassificationSummary,
    computeReadReplicaRoutingSummary,
    computeWasmPluginSandboxSummary,
    type BgpRouteHealthCardWidgetProps,
    type PiiColumnClassificationCardWidgetProps,
    type ReadReplicaRoutingCardWidgetProps,
    type WasmPluginSandboxCardWidgetProps,
  } from '../bgp-wasm-pii-readreplica-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedPeerId = $state('');
  let bgpFilter = $state<'all' | 'unstable' | 'stable'>('all');
  let selectedPluginId = $state('');
  let wasmFilter = $state<'all' | 'trapped' | 'healthy'>('all');
  let selectedColumnId = $state('');
  let piiFilter = $state<'all' | 'exposed' | 'masked'>('all');
  let selectedReplicaId = $state('');
  let replicaFilter = $state<'all' | 'fenced' | 'fresh'>('all');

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

  function bgpBadge(posture: string): string {
    if (posture === 'established-stable') return 'bg-success/15 text-success';
    if (posture === 'flap-damping') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function wasmBadge(posture: string): string {
    if (posture === 'sandbox-healthy') return 'bg-success/15 text-success';
    if (posture === 'fuel-throttled') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function piiBadge(posture: string): string {
    if (posture === 'masked-encrypted') return 'bg-success/15 text-success';
    if (posture === 'masking-pending') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function replicaBadge(posture: string): string {
    if (posture === 'serving-fresh') return 'bg-success/15 text-success';
    if (posture === 'stale-fenced') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(
    typeof props['title'] === 'string' ? props['title'] : '',
  );
</script>

{#if widgetType === 'bgp-route-health-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const peers = (Array.isArray(props['peers'])
    ? props['peers']
    : []) as BgpRouteHealthCardWidgetProps['peers']}
  {@const summary = computeBgpRouteHealthSummary(peers)}
  {@const visiblePeers = peers.filter((p) =>
    bgpFilter === 'all'
      ? true
      : bgpFilter === 'stable'
        ? p.posture === 'established-stable'
        : p.posture !== 'established-stable',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="bgp-route-health-card"
    data-widget-id={widgetId}
    data-testid="surface-bgp-route-health-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          {summary.establishedCount}/{summary.peerCount} stable · flapping {summary.flappingCount} · peak prefix {summary.peakPrefixUtilizationPct}%
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'unstable', 'stable'] as const as mode (mode)}
          <button
            type="button"
            data-testid="bgp-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {bgpFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (bgpFilter = mode)}
          >
            {mode}
          </button>
        {/each}

        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="bgp-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedPeerId || 'dampen-flaps')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePeers as peer (peer.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="bgp-item-{peer.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedPeerId === peer.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedPeerId = peer.id;
              emitParam(props['param'], peer.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                AS{peer.peerAsn} · {peer.peerLabel}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                prefixes {peer.acceptedPrefixes}/{peer.maxPrefixLimit} · flaps(1h) {peer.flapCount1h}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {bgpBadge(peer.posture)}"
            >
              {peer.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'wasm-plugin-sandbox-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const plugins = (Array.isArray(props['plugins'])
    ? props['plugins']
    : []) as WasmPluginSandboxCardWidgetProps['plugins']}
  {@const summary = computeWasmPluginSandboxSummary(plugins)}
  {@const visiblePlugins = plugins.filter((pl) =>
    wasmFilter === 'all'
      ? true
      : wasmFilter === 'healthy'
        ? pl.posture === 'sandbox-healthy'
        : pl.posture !== 'sandbox-healthy',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="wasm-plugin-sandbox-card"
    data-widget-id={widgetId}
    data-testid="surface-wasm-plugin-sandbox-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          {summary.healthyCount}/{summary.pluginCount} healthy · quarantined {summary.quarantinedCount} · traps {summary.totalTrapCount}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'trapped', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            data-testid="wasm-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {wasmFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (wasmFilter = mode)}
          >
            {mode}
          </button>
        {/each}

        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="wasm-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedPluginId || 'quarantine-trapped',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePlugins as pl (pl.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="wasm-item-{pl.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedPluginId === pl.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedPluginId = pl.id;
              emitParam(props['param'], pl.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {pl.pluginName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                mem {pl.memoryUsedMb}/{pl.memoryLimitMb} MB · fuel {pl.fuelConsumedPct}% · traps {pl.hostcallTrapCount}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {wasmBadge(pl.posture)}"
            >
              {pl.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'pii-column-classification-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const columns = (Array.isArray(props['columns'])
    ? props['columns']
    : []) as PiiColumnClassificationCardWidgetProps['columns']}
  {@const summary = computePiiColumnClassificationSummary(columns)}
  {@const visibleColumns = columns.filter((col) =>
    piiFilter === 'all'
      ? true
      : piiFilter === 'masked'
        ? col.posture === 'masked-encrypted'
        : col.posture !== 'masked-encrypted',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="pii-column-classification-card"
    data-widget-id={widgetId}
    data-testid="surface-pii-column-classification-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          coverage {summary.coveragePct}% · exposed {summary.exposedCount}/{summary.columnCount} · unmasked queries(24h) {summary.totalUnmaskedQueries24h}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'exposed', 'masked'] as const as mode (mode)}
          <button
            type="button"
            data-testid="pii-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {piiFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (piiFilter = mode)}
          >
            {mode}
          </button>
        {/each}

        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="pii-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedColumnId || 'enforce-masking',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleColumns as col (col.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="pii-item-{col.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedColumnId === col.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedColumnId = col.id;
              emitParam(props['param'], col.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {col.tableColumn}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                {col.sensitivityClass} · mask={col.dynamicMaskingActive ? 'on' : 'off'} · enc={col.columnEncrypted ? 'on' : 'off'} · unmasked {col.unmaskedQueryCount24h}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {piiBadge(col.posture)}"
            >
              {col.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'read-replica-routing-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const replicas = (Array.isArray(props['replicas'])
    ? props['replicas']
    : []) as ReadReplicaRoutingCardWidgetProps['replicas']}
  {@const summary = computeReadReplicaRoutingSummary(replicas)}
  {@const visibleReplicas = replicas.filter((r) =>
    replicaFilter === 'all'
      ? true
      : replicaFilter === 'fresh'
        ? r.posture === 'serving-fresh'
        : r.posture !== 'serving-fresh',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="read-replica-routing-card"
    data-widget-id={widgetId}
    data-testid="surface-read-replica-routing-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          {summary.servingFreshCount}/{summary.replicaCount} serving · fenced {summary.fencedCount} · max lag {summary.maxReplayLagMs}ms
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'fenced', 'fresh'] as const as mode (mode)}
          <button
            type="button"
            data-testid="replica-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {replicaFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (replicaFilter = mode)}
          >
            {mode}
          </button>
        {/each}

        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="replica-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedReplicaId || 'fence-stale',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleReplicas as rep (rep.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="replica-item-{rep.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedReplicaId === rep.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedReplicaId = rep.id;
              emitParam(props['param'], rep.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {rep.replicaName} ({rep.region})
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                lag {rep.replayLagMs}ms / budget {rep.maxStaleReadMs}ms · traffic {rep.readTrafficSharePct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {replicaBadge(rep.posture)}"
            >
              {rep.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
