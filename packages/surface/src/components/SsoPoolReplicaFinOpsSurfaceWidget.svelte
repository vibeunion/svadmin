<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeConnectionPoolSummary,
    computeFinopsAnomalySummary,
    computeReplicationTopologySummary,
    computeSsoFederationSummary,
  } from '../sso-pool-replica-finops-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedSsoId = $state('');
  let ssoFilter = $state<'all' | 'healthy' | 'degraded' | 'disconnected'>('all');
  let selectedNodeId = $state('');
  let nodeFilter = $state<'all' | 'streaming' | 'lagging' | 'offline'>('all');
  let selectedAnomalyId = $state('');
  let anomalyFilter = $state<'all' | 'open' | 'acknowledged' | 'mitigated'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function ssoStatusBadgeClass(status: string): string {
    if (status === 'healthy') return 'bg-success/15 text-success';
    if (status === 'disconnected') return 'bg-destructive/15 text-destructive';
    return 'bg-warning/15 text-warning';
  }

  function replicaStatusBadgeClass(status: string): string {
    if (status === 'streaming') return 'bg-success/15 text-success';
    if (status === 'offline') return 'bg-destructive/15 text-destructive';
    return 'bg-warning/15 text-warning';
  }

  function anomalyStatusBadgeClass(status: string): string {
    if (status === 'open') return 'bg-destructive/15 text-destructive';
    if (status === 'acknowledged') return 'bg-warning/15 text-warning';
    return 'bg-success/15 text-success';
  }

  function formatWalBytes(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(1)} GB`;
    if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
    if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${Math.round(bytes)} B`;
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'sso-federation-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawConnections = Array.isArray(props['connections'])
    ? props['connections'].filter(
        (
          c,
        ): c is {
          id: string;
          providerName: string;
          protocol: 'saml2' | 'oidc' | 'scim' | 'ldap';
          domain: string;
          scimSyncLagMinutes: number;
          jitProvisioning?: boolean;
          status: 'healthy' | 'sync-delayed' | 'cert-expiring' | 'disconnected';
        } =>
          Boolean(
            c &&
              typeof c === 'object' &&
              typeof (c as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeSsoFederationSummary(rawConnections)}
  {@const visibleConnections =
    ssoFilter === 'all'
      ? rawConnections
      : ssoFilter === 'degraded'
        ? rawConnections.filter((c) => c.status === 'sync-delayed' || c.status === 'cert-expiring')
        : rawConnections.filter((c) => c.status === ssoFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="sso-federation-card"
    data-widget-id={widgetId}
    data-testid="surface-sso-federation-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-success">
          {summary.healthyCount}/{summary.totalConnections} healthy
        </span>
        {#if summary.degradedCount + summary.disconnectedCount > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-warning">
            max SCIM lag {summary.maxScimLagMinutes}m
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="SSO federation status filter">
        {#each ['all', 'healthy', 'degraded', 'disconnected'] as fKey (fKey)}
          <button
            type="button"
            role="tab"
            aria-selected={ssoFilter === fKey}
            data-testid="surface-sso-filter-{widgetId}-{fKey}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {ssoFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              ssoFilter = fKey as 'all' | 'healthy' | 'degraded' | 'disconnected';
            }}
          >
            {fKey}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleConnections as conn (conn.id)}
        {@const isSelected = selectedSsoId === conn.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-sso-row-{widgetId}-{conn.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedSsoId = conn.id;
              emitParam(props['param'], conn.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-medium text-foreground">{conn.providerName}</span>
              <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase text-foreground">{conn.protocol}</code>
              <span class="font-mono text-[11px] text-muted-foreground">{conn.domain}</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
              {#if conn.jitProvisioning}
                <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 text-[10px] font-semibold text-info">JIT</span>
              {/if}
              <span class="text-muted-foreground">SCIM {conn.scimSyncLagMinutes}m</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {ssoStatusBadgeClass(conn.status)}">
                {conn.status}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'connection-pool-gauge'}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawPools = Array.isArray(props['pools'])
    ? props['pools'].filter(
        (
          p,
        ): p is {
          id: string;
          poolName: string;
          mode: 'transaction' | 'session' | 'statement';
          activeConnections: number;
          idleConnections: number;
          waitingClients: number;
          maxConnections: number;
        } =>
          Boolean(
            p &&
              typeof p === 'object' &&
              typeof (p as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeConnectionPoolSummary(rawPools)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="connection-pool-gauge"
    data-widget-id={widgetId}
    data-testid="surface-connection-pool-gauge"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-foreground">
          {summary.totalActive}/{summary.totalCapacity} active ({summary.overallSaturationPercent}%)
        </span>
        {#if summary.totalWaiting > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.totalWaiting} waiting
          </span>
        {/if}
      </div>
      {#if hasAction}
        <button
          type="button"
          data-testid="surface-pool-action-{widgetId}"
          class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
          onclick={() => emitParam(props['actionParam'], 'recycle_idle_pools')}
        >
          {actionLabel}
        </button>
      {/if}
    </div>

    <ul class="m-0 flex list-none flex-col gap-2 p-0">
      {#each rawPools as pool (pool.id)}
        {@const pct = pool.maxConnections > 0 ? Math.min(100, Math.round((pool.activeConnections / pool.maxConnections) * 100)) : 0}
        {@const isHot = pct >= 85 || pool.waitingClients > 0}
        <li
          data-testid="surface-pool-row-{widgetId}-{pool.id}"
          class="flex flex-col gap-1.5 rounded-[4px] border border-border bg-background p-2.5 text-xs"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{pool.poolName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">{pool.mode}</span>
            </div>
            <div class="flex items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">idle {pool.idleConnections}</span>
              {#if pool.waitingClients > 0}
                <span class="font-semibold text-destructive">wait {pool.waitingClients}</span>
              {/if}
              <span class={isHot ? 'font-semibold text-destructive' : 'font-semibold text-foreground'}>
                {pool.activeConnections}/{pool.maxConnections} ({pct}%)
              </span>
            </div>
          </div>
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              class="h-full rounded-full {isHot ? 'bg-destructive' : pct >= 70 ? 'bg-warning' : 'bg-primary'}"
              style:width="{Math.max(2, pct)}%"
            ></div>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'replication-topology-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawNodes = Array.isArray(props['nodes'])
    ? props['nodes'].filter(
        (
          n,
        ): n is {
          id: string;
          nodeName: string;
          region: string;
          role: 'primary' | 'sync-replica' | 'async-replica' | 'analytics-standby';
          replicationLagMs: number;
          walBytesBehind: number;
          status: 'streaming' | 'catching-up' | 'lagging' | 'offline';
        } =>
          Boolean(
            n &&
              typeof n === 'object' &&
              typeof (n as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeReplicationTopologySummary(rawNodes)}
  {@const visibleNodes =
    nodeFilter === 'all'
      ? rawNodes
      : nodeFilter === 'lagging'
        ? rawNodes.filter((n) => n.status === 'lagging' || n.status === 'catching-up')
        : rawNodes.filter((n) => n.status === nodeFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="replication-topology-table"
    data-widget-id={widgetId}
    data-testid="surface-replication-topology-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">
          {summary.streamingCount}/{summary.totalNodes} streaming
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          max lag {summary.maxReplicationLagMs}ms
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Replication status filter">
        {#each ['all', 'streaming', 'lagging', 'offline'] as st (st)}
          <button
            type="button"
            role="tab"
            aria-selected={nodeFilter === st}
            data-testid="surface-replica-filter-{widgetId}-{st}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {nodeFilter === st ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              nodeFilter = st as 'all' | 'streaming' | 'lagging' | 'offline';
            }}
          >
            {st}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleNodes as node (node.id)}
        {@const isSelected = selectedNodeId === node.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-replica-row-{widgetId}-{node.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedNodeId = node.id;
              emitParam(props['param'], node.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-mono font-semibold text-foreground">{node.nodeName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{node.region}</span>
              <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-info">{node.role}</span>
            </div>
            <div class="flex items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                {node.replicationLagMs}ms · WAL {formatWalBytes(node.walBytesBehind)}
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {replicaStatusBadgeClass(node.status)}">
                {node.status}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'finops-anomaly-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const currency = typeof props['currency'] === 'string' && props['currency'] ? props['currency'] : '$'}
  {@const rawAnomalies = Array.isArray(props['anomalies'])
    ? props['anomalies'].filter(
        (
          a,
        ): a is {
          id: string;
          service: string;
          owner: string;
          actualSpend: number;
          expectedSpend: number;
          rootCause: string;
          status: 'open' | 'acknowledged' | 'mitigated';
        } =>
          Boolean(
            a &&
              typeof a === 'object' &&
              typeof (a as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeFinopsAnomalySummary(rawAnomalies)}
  {@const visibleAnomalies =
    anomalyFilter === 'all'
      ? rawAnomalies
      : rawAnomalies.filter((a) => a.status === anomalyFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="finops-anomaly-card"
    data-widget-id={widgetId}
    data-testid="surface-finops-anomaly-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
          +{currency}{summary.totalExcessSpend.toLocaleString()} (+{summary.excessVariancePercent}%)
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          {summary.openCount} open
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="FinOps anomaly status filter">
        {#each ['all', 'open', 'acknowledged', 'mitigated'] as st (st)}
          <button
            type="button"
            role="tab"
            aria-selected={anomalyFilter === st}
            data-testid="surface-finops-filter-{widgetId}-{st}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {anomalyFilter === st ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              anomalyFilter = st as 'all' | 'open' | 'acknowledged' | 'mitigated';
            }}
          >
            {st}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleAnomalies as item (item.id)}
        {@const isSelected = selectedAnomalyId === item.id}
        {@const delta = Math.max(0, Number((item.actualSpend - item.expectedSpend).toFixed(2)))}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-finops-row-{widgetId}-{item.id}"
            class="flex w-full flex-col gap-1 rounded-[4px] border p-2.5 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedAnomalyId = item.id;
              emitParam(props['param'], item.id);
            }}
          >
            <div class="flex w-full flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="font-mono font-semibold text-foreground">{item.service}</span>
                <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">@{item.owner}</span>
              </div>
              <div class="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                <span class="text-foreground">
                  {currency}{item.actualSpend.toLocaleString()} / exp {currency}{item.expectedSpend.toLocaleString()}
                </span>
                <span class="font-semibold text-destructive">(+{currency}{delta.toLocaleString()})</span>
                <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {anomalyStatusBadgeClass(item.status)}">
                  {item.status}
                </span>
              </div>
            </div>
            <span class="text-[11px] text-muted-foreground">{item.rootCause}</span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
