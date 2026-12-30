<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeApachePinotRealtimeUpsertCompactionLagSummary,
    computeEnvoyGatewayCircuitBreakerExtprocSummary,
    computePolarisIcebergVendedCredentialCommitSummary,
    computePyroscopeEbpfProfilerOverheadSymbolSummary,
    type ApachePinotRealtimeUpsertCompactionLagCardWidgetProps,
    type EnvoyGatewayCircuitBreakerExtprocCardWidgetProps,
    type PolarisIcebergVendedCredentialCommitCardWidgetProps,
    type PyroscopeEbpfProfilerOverheadSymbolCardWidgetProps,
  } from '../envoygw-polaris-pyroscope-pinot-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedEgId = $state('');
  let egFilter = $state<'all' | 'extproc-risk' | 'healthy'>('all');
  let selectedPolId = $state('');
  let polFilter = $state<'all' | 'sts-risk' | 'fresh'>('all');
  let selectedPyroId = $state('');
  let pyroFilter = $state<'all' | 'ebpf-risk' | 'symbolized'>('all');
  let selectedPinotId = $state('');
  let pinotFilter = $state<'all' | 'upsert-risk' | 'compacted'>('all');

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

{#if widgetType === 'envoy-gateway-circuit-breaker-extproc-card'}
  {@const p = props as unknown as EnvoyGatewayCircuitBreakerExtprocCardWidgetProps}
  {@const routes = Array.isArray(p.routes) ? p.routes : []}
  {@const summary = computeEnvoyGatewayCircuitBreakerExtprocSummary(routes)}
  {@const visible = routes.filter((it) =>
    egFilter === 'all'
      ? true
      : egFilter === 'extproc-risk'
        ? it.posture !== 'circuitbreaker-bounded-streamed-extproc-healthy'
        : it.posture === 'circuitbreaker-bounded-streamed-extproc-healthy',
  )}
  <section
    data-surface-widget="envoy-gateway-circuit-breaker-extproc-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        routes={summary.routeCount} · risk={summary.overflowOrExtprocStallRiskCount} · p99={summary.maxExtProcStreamP99Ms}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'extproc-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {egFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (egFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="envoy-gateway-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedEgId || routes[0]?.id || 'remediate-extproc')}
        >
          {p.actionLabel ?? 'Drain Buffered ext_proc'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            data-route-id={item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs transition-colors {selectedEgId === item.id ? 'border-ring bg-accent/40' : 'border-border bg-muted/25 hover:bg-muted/55'}"
            onclick={() => {
              selectedEgId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.gatewayRouteBackendTarget}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>overflow={item.pendingOverflowRatePct}%</span>
              <span>retry={item.retryBudgetBurnPct}%</span>
              <span>extProcP99={item.extProcStreamP99Ms}ms</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'circuitbreaker-bounded-streamed-extproc-healthy', 'retry-budget-climb-or-duplex-extproc-latency-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'polaris-iceberg-vended-credential-commit-card'}
  {@const p = props as unknown as PolarisIcebergVendedCredentialCommitCardWidgetProps}
  {@const tables = Array.isArray(p.tables) ? p.tables : []}
  {@const summary = computePolarisIcebergVendedCredentialCommitSummary(tables)}
  {@const visible = tables.filter((it) =>
    polFilter === 'all'
      ? true
      : polFilter === 'sts-risk'
        ? it.posture !== 'vended-sts-fresh-occ-commit-clean-healthy'
        : it.posture === 'vended-sts-fresh-occ-commit-clean-healthy',
  )}
  <section
    data-surface-widget="polaris-iceberg-vended-credential-commit-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        tables={summary.tableCount} · risk={summary.stsExpiryOrCommitStormRiskCount} · minLease={summary.minStsRemainingLeaseRatioPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'sts-risk', 'fresh'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {polFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (polFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="polaris-iceberg-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedPolId || tables[0]?.id || 'rotate-vended-sts')}
        >
          {p.actionLabel ?? 'Refresh Vended STS'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            data-table-id={item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs transition-colors {selectedPolId === item.id ? 'border-ring bg-accent/40' : 'border-border bg-muted/25 hover:bg-muted/55'}"
            onclick={() => {
              selectedPolId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.catalogRealmNamespaceTable}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>lease={item.stsRemainingLeaseRatioPct}%</span>
              <span>409={item.commitConflict409RatePct}%</span>
              <span>queue={item.cacheInvalidationQueueDepth}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'vended-sts-fresh-occ-commit-clean-healthy', 'sts-lease-decay-or-moderate-409-retry-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'pyroscope-ebpf-profiler-overhead-symbol-card'}
  {@const p = props as unknown as PyroscopeEbpfProfilerOverheadSymbolCardWidgetProps}
  {@const profilers = Array.isArray(p.profilers) ? p.profilers : []}
  {@const summary = computePyroscopeEbpfProfilerOverheadSymbolSummary(profilers)}
  {@const visible = profilers.filter((it) =>
    pyroFilter === 'all'
      ? true
      : pyroFilter === 'ebpf-risk'
        ? it.posture !== 'ebpf-prime-sampling-low-overhead-symbolized-healthy'
        : it.posture === 'ebpf-prime-sampling-low-overhead-symbolized-healthy',
  )}
  <section
    data-surface-widget="pyroscope-ebpf-profiler-overhead-symbol-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        pools={summary.profilerCount} · risk={summary.ringbufDropOrSymbolMissRiskCount} · maxCpu={summary.maxAgentCpuOverheadPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'ebpf-risk', 'symbolized'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {pyroFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (pyroFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="pyroscope-ebpf-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedPyroId || profilers[0]?.id || 'clamp-ebpf-19hz')}
        >
          {p.actionLabel ?? 'Clamp to Prime 19 Hz'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            data-profiler-id={item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs transition-colors {selectedPyroId === item.id ? 'border-ring bg-accent/40' : 'border-border bg-muted/25 hover:bg-muted/55'}"
            onclick={() => {
              selectedPyroId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.profilerNodePoolService}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>cpu={item.agentCpuOverheadPct}%</span>
              <span>drop={item.ringbufOrShallowStackDropPct}%</span>
              <span>unsymbol={item.unsymbolizedMappingRatioPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'ebpf-prime-sampling-low-overhead-symbolized-healthy', 'elevated-cpu-or-unsymbolized-jit-mapping-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'apache-pinot-realtime-upsert-compaction-lag-card'}
  {@const p = props as unknown as ApachePinotRealtimeUpsertCompactionLagCardWidgetProps}
  {@const partitions = Array.isArray(p.partitions) ? p.partitions : []}
  {@const summary = computeApachePinotRealtimeUpsertCompactionLagSummary(partitions)}
  {@const visible = partitions.filter((it) =>
    pinotFilter === 'all'
      ? true
      : pinotFilter === 'upsert-risk'
        ? it.posture !== 'upsert-pk-bounded-low-delay-compacted-healthy'
        : it.posture === 'upsert-pk-bounded-low-delay-compacted-healthy',
  )}
  <section
    data-surface-widget="apache-pinot-realtime-upsert-compaction-lag-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        partitions={summary.partitionCount} · risk={summary.pkHeapOomOrLagRiskCount} · maxHeap={summary.maxUpsertPkHeapUsagePct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'upsert-risk', 'compacted'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {pinotFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (pinotFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="apache-pinot-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedPinotId || partitions[0]?.id || 'trigger-upsert-compaction')}
        >
          {p.actionLabel ?? 'Trigger Upsert Compaction'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            data-partition-id={item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs transition-colors {selectedPinotId === item.id ? 'border-ring bg-accent/40' : 'border-border bg-muted/25 hover:bg-muted/55'}"
            onclick={() => {
              selectedPinotId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.realtimeTablePartitionGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>pkHeap={item.upsertPkHeapUsagePct}%</span>
              <span>delay={item.realtimeIngestionDelayMs}ms</span>
              <span>stale={item.staleInvalidRecordsRatioPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'upsert-pk-bounded-low-delay-compacted-healthy', 'pk-heap-climb-or-compaction-backlog-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
