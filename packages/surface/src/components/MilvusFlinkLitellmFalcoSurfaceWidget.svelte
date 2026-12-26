<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeFalcoRuntimeSyscallDriftSummary,
    computeFlinkCheckpointBackpressureSummary,
    computeLitellmRouterTpmQuotaSummary,
    computeMilvusHnswSegmentSummary,
    type FalcoRuntimeSyscallDriftCardWidgetProps,
    type FlinkCheckpointBackpressureCardWidgetProps,
    type LitellmRouterTpmQuotaCardWidgetProps,
    type MilvusHnswSegmentHealthCardWidgetProps,
  } from '../milvus-flink-litellm-falco-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedCollectionId = $state('');
  let collectionFilter = $state<'all' | 'degraded' | 'optimal'>('all');
  let selectedOperatorId = $state('');
  let operatorFilter = $state<'all' | 'stalled' | 'healthy'>('all');
  let selectedRouteId = $state('');
  let routeFilter = $state<'all' | 'exhausted' | 'healthy'>('all');
  let selectedWorkloadId = $state('');
  let workloadFilter = $state<'all' | 'critical' | 'clean'>('all');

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

{#if widgetType === 'milvus-hnsw-segment-health-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const collections = (Array.isArray(props['collections'])
    ? props['collections']
    : []) as MilvusHnswSegmentHealthCardWidgetProps['collections']}
  {@const summary = computeMilvusHnswSegmentSummary(collections)}
  {@const visibleCollections = collections.filter((c) =>
    collectionFilter === 'all'
      ? true
      : collectionFilter === 'optimal'
        ? c.posture === 'sealed-indexed-optimal'
        : c.posture !== 'sealed-indexed-optimal',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="milvus-hnsw-segment-health-card"
    data-widget-id={widgetId}
    data-testid="surface-milvus-hnsw-segment-health-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          degraded {summary.degradedCollectionCount}/{summary.collectionCount} · unindexed {summary.totalUnindexedSegments} · minRecall {summary.minRecallAt10Pct}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'degraded', 'optimal'] as const as mode (mode)}
          <button
            type="button"
            data-testid="milvus-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {collectionFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (collectionFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="milvus-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedCollectionId || 'compact-milvus-hnsw',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleCollections as col (col.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="milvus-item-{col.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedCollectionId === col.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedCollectionId = col.id;
              emitParam(props['param'], col.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {col.collectionName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                unindexed {col.unindexedSegments} · recall@10 {col.recallAt10Pct}% · mmap {col.mmapResidentRatioPct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(col.posture, 'sealed-indexed-optimal', 'growing-flush-backlog-watch')}"
            >
              {col.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'flink-checkpoint-backpressure-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const operators = (Array.isArray(props['operators'])
    ? props['operators']
    : []) as FlinkCheckpointBackpressureCardWidgetProps['operators']}
  {@const summary = computeFlinkCheckpointBackpressureSummary(operators)}
  {@const visibleOperators = operators.filter((op) =>
    operatorFilter === 'all'
      ? true
      : operatorFilter === 'healthy'
        ? op.posture === 'aligned-barrier-healthy'
        : op.posture !== 'aligned-barrier-healthy',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="flink-checkpoint-backpressure-card"
    data-widget-id={widgetId}
    data-testid="surface-flink-checkpoint-backpressure-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          stalled {summary.stalledOperatorCount}/{summary.operatorCount} · peakBp {summary.peakBackpressurePct}% · failedCkpt {summary.totalFailedCheckpoints}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'stalled', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            data-testid="flink-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {operatorFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (operatorFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="flink-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedOperatorId || 'unalign-flink-barrier',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleOperators as op (op.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="flink-item-{op.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedOperatorId === op.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedOperatorId = op.id;
              emitParam(props['param'], op.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {op.operatorJob}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                bp {op.backpressurePct}% · align {op.checkpointAlignMs}ms · failed {op.failedCheckpoints}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(op.posture, 'aligned-barrier-healthy', 'unaligned-backpressure-watch')}"
            >
              {op.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'litellm-router-tpm-quota-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const routes = (Array.isArray(props['routes'])
    ? props['routes']
    : []) as LitellmRouterTpmQuotaCardWidgetProps['routes']}
  {@const summary = computeLitellmRouterTpmQuotaSummary(routes)}
  {@const visibleRoutes = routes.filter((r) =>
    routeFilter === 'all'
      ? true
      : routeFilter === 'healthy'
        ? r.posture === 'primary-headroom-healthy'
        : r.posture !== 'primary-headroom-healthy',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="litellm-router-tpm-quota-card"
    data-widget-id={widgetId}
    data-testid="surface-litellm-router-tpm-quota-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          exhausted {summary.exhaustedRouteCount}/{summary.routeCount} · 429s {summary.total429Count} · cooldown {summary.totalCooldownDeployments}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'exhausted', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            data-testid="litellm-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {routeFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (routeFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="litellm-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedRouteId || 'shift-litellm-fallback',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleRoutes as rt (rt.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="litellm-item-{rt.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedRouteId === rt.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedRouteId = rt.id;
              emitParam(props['param'], rt.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {rt.routeGroup}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                tpm {rt.tpmUtilizationPct}% · 429s {rt.rateLimit429Count} · cooldown {rt.cooldownDeployments}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(rt.posture, 'primary-headroom-healthy', 'tpm-saturation-failover-watch')}"
            >
              {rt.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'falco-runtime-syscall-drift-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const workloads = (Array.isArray(props['workloads'])
    ? props['workloads']
    : []) as FalcoRuntimeSyscallDriftCardWidgetProps['workloads']}
  {@const summary = computeFalcoRuntimeSyscallDriftSummary(workloads)}
  {@const visibleWorkloads = workloads.filter((w) =>
    workloadFilter === 'all'
      ? true
      : workloadFilter === 'clean'
        ? w.posture === 'baseline-seccomp-clean'
        : w.posture !== 'baseline-seccomp-clean',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="falco-runtime-syscall-drift-card"
    data-widget-id={widgetId}
    data-testid="surface-falco-runtime-syscall-drift-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          critical {summary.criticalWorkloadCount}/{summary.workloadCount} · alerts {summary.totalCriticalAlerts} · ringdrop {summary.peakRingdropPct}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'critical', 'clean'] as const as mode (mode)}
          <button
            type="button"
            data-testid="falco-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {workloadFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (workloadFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="falco-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedWorkloadId || 'isolate-falco-pod',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleWorkloads as wk (wk.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="falco-item-{wk.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedWorkloadId === wk.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedWorkloadId = wk.id;
              emitParam(props['param'], wk.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {wk.workloadPod}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                crit {wk.criticalAlerts} · warn {wk.warningAlerts} · ringdrop {wk.ringdropPct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(wk.posture, 'baseline-seccomp-clean', 'unexpected-execve-watch')}"
            >
              {wk.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
