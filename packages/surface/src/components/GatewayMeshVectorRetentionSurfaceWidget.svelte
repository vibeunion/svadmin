<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeApiGatewayRouteSummary,
    computeAuditRetentionSummary,
    computeServiceMeshMtlsSummary,
    computeVectorIndexSummary,
  } from '../gateway-mesh-vector-retention-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedRouteId = $state('');
  let routeFilter = $state<'all' | 'healthy' | 'throttled' | 'issues'>('all');
  let selectedIndexId = $state('');
  let indexFilter = $state<'all' | 'optimal' | 'degraded'>('all');
  let selectedStreamId = $state('');
  let streamFilter = $state<'all' | 'compliant' | 'gaps'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function gatewayBadgeClass(status: string): string {
    if (status === 'healthy') return 'bg-success/15 text-success';
    if (status === 'throttled') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function meshBadgeClass(status: string): string {
    if (status === 'secured') return 'bg-success/15 text-success';
    if (status === 'expiring-cert') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function vectorBadgeClass(status: string): string {
    if (status === 'optimal') return 'bg-success/15 text-success';
    if (status === 'rebuilding') return 'bg-info/15 text-info';
    if (status === 'fragmented') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function retentionBadgeClass(status: string): string {
    if (status === 'compliant') return 'bg-success/15 text-success';
    if (status === 'tiering-lag') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'api-gateway-route-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawRoutes = Array.isArray(props['routes'])
    ? props['routes'].filter(
        (
          r,
        ): r is {
          id: string;
          routePrefix: string;
          upstreamService: string;
          method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'ANY';
          rps: number;
          error5xxPercent: number;
          p99LatencyMs: number;
          authMode: 'jwt-oidc' | 'api-key' | 'mtls' | 'public-waf';
          rateLimitRps: number;
          status: 'healthy' | 'throttled' | 'circuit-open' | 'degraded';
        } =>
          Boolean(
            r &&
              typeof r === 'object' &&
              typeof (r as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeApiGatewayRouteSummary(rawRoutes)}
  {@const visibleRoutes =
    routeFilter === 'all'
      ? rawRoutes
      : routeFilter === 'issues'
        ? rawRoutes.filter((r) => r.status === 'circuit-open' || r.status === 'degraded')
        : rawRoutes.filter((r) => r.status === routeFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="api-gateway-route-card"
    data-widget-id={widgetId}
    data-testid="surface-api-gateway-route-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          {summary.totalRps} RPS
        </span>
        <span class="rounded-[2px] {summary.weightedError5xxPercent >= 1 ? 'bg-destructive/15 text-destructive' : 'bg-success/15 text-success'} px-1.5 py-0.5 font-semibold">
          5xx {summary.weightedError5xxPercent}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="API gateway route filter">
        {#each ['all', 'healthy', 'throttled', 'issues'] as fKey (fKey)}
          <button
            type="button"
            role="tab"
            aria-selected={routeFilter === fKey}
            data-testid="surface-gateway-filter-{widgetId}-{fKey}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {routeFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              routeFilter = fKey as 'all' | 'healthy' | 'throttled' | 'issues';
            }}
          >
            {fKey}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleRoutes as rt (rt.id)}
        {@const isSelected = selectedRouteId === rt.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-gateway-row-{widgetId}-{rt.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedRouteId = rt.id;
              emitParam(props['param'], rt.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <code class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-info">{rt.method}</code>
              <span class="font-mono font-semibold text-foreground">{rt.routePrefix}</span>
              <span class="font-mono text-[11px] text-muted-foreground">→ {rt.upstreamService}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{rt.authMode}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">{rt.rps}/{rt.rateLimitRps} rps</span>
              <span class={rt.error5xxPercent >= 1 ? 'font-semibold text-destructive' : 'text-muted-foreground'}>
                5xx {rt.error5xxPercent}%
              </span>
              <span class={rt.p99LatencyMs >= 800 ? 'font-semibold text-warning' : 'text-muted-foreground'}>
                P99 {rt.p99LatencyMs}ms
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {gatewayBadgeClass(rt.status)}">
                {rt.status}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'service-mesh-mtls-card'}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawEdges = Array.isArray(props['edges'])
    ? props['edges'].filter(
        (
          e,
        ): e is {
          id: string;
          sourceService: string;
          destinationService: string;
          namespace: string;
          mtlsMode: 'STRICT' | 'PERMISSIVE' | 'DISABLED';
          certTtlHours: number;
          successRatePercent: number;
          retryBudgetPercent: number;
          status: 'secured' | 'expiring-cert' | 'permissive-drift' | 'plaintext-alert';
        } =>
          Boolean(
            e &&
              typeof e === 'object' &&
              typeof (e as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeServiceMeshMtlsSummary(rawEdges)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="service-mesh-mtls-card"
    data-widget-id={widgetId}
    data-testid="surface-service-mesh-mtls-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          STRICT {summary.strictCoveragePercent}% ({summary.strictCount}/{summary.totalEdges})
        </span>
        {#if summary.driftOrPlaintextCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.driftOrPlaintextCount} policy drift
          </span>
        {/if}
      </div>
      {#if hasAction}
        <button
          type="button"
          data-testid="surface-mesh-action-{widgetId}"
          class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
          onclick={() => emitParam(props['actionParam'], 'rotate_mesh_svid')}
        >
          {actionLabel}
        </button>
      {/if}
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each rawEdges as edge (edge.id)}
        <li
          data-testid="surface-mesh-row-{widgetId}-{edge.id}"
          class="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-background px-2.5 py-2 text-xs"
        >
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="font-mono font-semibold text-foreground">{edge.sourceService}</span>
            <span class="font-mono text-muted-foreground">⇄</span>
            <span class="font-mono font-semibold text-foreground">{edge.destinationService}</span>
            <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{edge.namespace}</span>
            <code class="rounded-[2px] {edge.mtlsMode === 'STRICT' ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'} px-1.5 py-0.5 font-mono text-[10px] font-semibold">
              {edge.mtlsMode}
            </code>
          </div>
          <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
            <span class={edge.certTtlHours <= 6 ? 'font-semibold text-warning' : 'text-muted-foreground'}>
              TTL {edge.certTtlHours}h
            </span>
            <span class="text-muted-foreground">SR {edge.successRatePercent}%</span>
            <span class="text-muted-foreground">retry {edge.retryBudgetPercent}%</span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {meshBadgeClass(edge.status)}">
              {edge.status}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'vector-index-health-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawIndexes = Array.isArray(props['indexes'])
    ? props['indexes'].filter(
        (
          idx,
        ): idx is {
          id: string;
          collectionName: string;
          indexType: 'HNSW' | 'IVF-PQ' | 'DiskANN' | 'Sparse-BM25';
          dimensions: number;
          vectorCount: number;
          recallAt10Percent: number;
          targetRecallPercent: number;
          memoryGb: number;
          quantization: 'fp32' | 'fp16' | 'int8' | 'binary';
          status: 'optimal' | 'fragmented' | 'rebuilding' | 'stale';
        } =>
          Boolean(
            idx &&
              typeof idx === 'object' &&
              typeof (idx as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeVectorIndexSummary(rawIndexes)}
  {@const visibleIndexes =
    indexFilter === 'all'
      ? rawIndexes
      : indexFilter === 'optimal'
        ? rawIndexes.filter((i) => i.status === 'optimal')
        : rawIndexes.filter((i) => i.status !== 'optimal')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="vector-index-health-card"
    data-widget-id={widgetId}
    data-testid="surface-vector-index-health-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          recall@10 {summary.avgRecallAt10Percent}%
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          {summary.totalMemoryGb} GB RAM
        </span>
        {#if summary.recallBreachCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.recallBreachCount} recall gap
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Vector index health filter">
        {#each ['all', 'optimal', 'degraded'] as st (st)}
          <button
            type="button"
            role="tab"
            aria-selected={indexFilter === st}
            data-testid="surface-vector-filter-{widgetId}-{st}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {indexFilter === st ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              indexFilter = st as 'all' | 'optimal' | 'degraded';
            }}
          >
            {st}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleIndexes as idx (idx.id)}
        {@const isSelected = selectedIndexId === idx.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-vector-row-{widgetId}-{idx.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedIndexId = idx.id;
              emitParam(props['param'], idx.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{idx.collectionName}</span>
              <code class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] text-info">{idx.indexType}</code>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {idx.dimensions}d · {idx.quantization}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">{idx.vectorCount.toLocaleString('en-US')} vecs</span>
              <span class={idx.recallAt10Percent < idx.targetRecallPercent ? 'font-semibold text-destructive' : 'text-success'}>
                R@10 {idx.recallAt10Percent}% / {idx.targetRecallPercent}%
              </span>
              <span class="text-muted-foreground">{idx.memoryGb} GB</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {vectorBadgeClass(idx.status)}">
                {idx.status}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'audit-retention-policy-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawStreams = Array.isArray(props['streams'])
    ? props['streams'].filter(
        (
          st,
        ): st is {
          id: string;
          logStream: string;
          framework: 'SOC2' | 'ISO27001' | 'HIPAA' | 'GDPR' | 'PCI-DSS';
          storageTier: 'hot-nvme' | 'warm-ssd' | 'cold-object' | 'glacier-worm';
          retentionDays: number;
          requiredMinDays: number;
          dailyIngestGb: number;
          wormLocked: boolean;
          status: 'compliant' | 'retention-shortfall' | 'worm-unlocked' | 'tiering-lag';
        } =>
          Boolean(
            st &&
              typeof st === 'object' &&
              typeof (st as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeAuditRetentionSummary(rawStreams)}
  {@const visibleStreams =
    streamFilter === 'all'
      ? rawStreams
      : streamFilter === 'compliant'
        ? rawStreams.filter((s) => s.status === 'compliant')
        : rawStreams.filter((s) => s.status !== 'compliant')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="audit-retention-policy-table"
    data-widget-id={widgetId}
    data-testid="surface-audit-retention-policy-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          WORM {summary.wormCoveragePercent}% ({summary.wormLockedCount}/{summary.totalStreams})
        </span>
        {#if summary.nonCompliantCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.nonCompliantCount} retention gaps
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Audit retention compliance filter">
        {#each ['all', 'compliant', 'gaps'] as st (st)}
          <button
            type="button"
            role="tab"
            aria-selected={streamFilter === st}
            data-testid="surface-retention-filter-{widgetId}-{st}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {streamFilter === st ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              streamFilter = st as 'all' | 'compliant' | 'gaps';
            }}
          >
            {st}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleStreams as st (st.id)}
        {@const isSelected = selectedStreamId === st.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-retention-row-{widgetId}-{st.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedStreamId = st.id;
              emitParam(props['param'], st.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{st.logStream}</span>
              <code class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] text-info">{st.framework}</code>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{st.storageTier}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class={st.retentionDays < st.requiredMinDays ? 'font-semibold text-destructive' : 'text-muted-foreground'}>
                {st.retentionDays}d / min {st.requiredMinDays}d
              </span>
              <span class="text-muted-foreground">{st.dailyIngestGb} GB/d</span>
              <span class={st.wormLocked ? 'text-success' : 'font-semibold text-destructive'}>
                {st.wormLocked ? 'WORM-LOCKED' : 'UNLOCKED'}
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {retentionBadgeClass(st.status)}">
                {st.status}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
