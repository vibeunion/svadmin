<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeClickhouseMergePartsSummary,
    computeCockroachdbRangeLeaseSummary,
    computeRayClusterAutoscalerSummary,
    computeVitessVreplicationSummary,
    type ClickhouseMergePartsBacklogCardWidgetProps,
    type CockroachdbRangeLeaseSkewCardWidgetProps,
    type RayClusterAutoscalerPendingCardWidgetProps,
    type VitessVreplicationLagCardWidgetProps,
  } from '../clickhouse-vitess-cockroach-ray-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedPartitionId = $state('');
  let partitionFilter = $state<'all' | 'risk' | 'healthy'>('all');
  let selectedWorkflowId = $state('');
  let workflowFilter = $state<'all' | 'stalled' | 'caughtup'>('all');
  let selectedStoreId = $state('');
  let storeFilter = $state<'all' | 'endangered' | 'balanced'>('all');
  let selectedGroupId = $state('');
  let groupFilter = $state<'all' | 'stalled' | 'scheduled'>('all');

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

{#if widgetType === 'clickhouse-merge-parts-backlog-card'}
  {@const p = props as unknown as ClickhouseMergePartsBacklogCardWidgetProps}
  {@const partitions = Array.isArray(p.partitions) ? p.partitions : []}
  {@const sum = computeClickhouseMergePartsSummary(partitions)}
  {@const visible =
    partitionFilter === 'all'
      ? partitions
      : partitionFilter === 'risk'
        ? partitions.filter(
            (pt) =>
              pt.posture === 'too-many-parts-insert-reject-risk' ||
              pt.activeParts >= 250 ||
              pt.pendingMutations >= 30,
          )
        : partitions.filter((pt) => pt.posture === 'merge-pool-healthy')}
  <section
    data-surface-widget="clickhouse-merge-parts-backlog-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.rejectRiskCount}/{sum.partitionCount} · peakParts {sum.peakActiveParts} · mut {sum.totalPendingMutations}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'risk', 'healthy'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={partitionFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {partitionFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (partitionFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="clickhouse-parts-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedPartitionId || 'optimize-merge-pool')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            data-testid="clickhouse-parts-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedPartitionId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedPartitionId = item.id;
              emitParam(p.param, item.tablePartition);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.tablePartition}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>parts {item.activeParts} · {item.mergeThroughputMbs}MB/s · mut {item.pendingMutations}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'merge-pool-healthy', 'mutation-queue-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'vitess-vreplication-lag-card'}
  {@const p = props as unknown as VitessVreplicationLagCardWidgetProps}
  {@const workflows = Array.isArray(p.workflows) ? p.workflows : []}
  {@const sum = computeVitessVreplicationSummary(workflows)}
  {@const visible =
    workflowFilter === 'all'
      ? workflows
      : workflowFilter === 'stalled'
        ? workflows.filter(
            (wf) =>
              wf.posture === 'vdiff-mismatch-or-stall-risk' ||
              wf.vdiffMismatches > 0 ||
              wf.lagSec >= 60,
          )
        : workflows.filter((wf) => wf.posture === 'vreplication-caught-up')}
  <section
    data-surface-widget="vitess-vreplication-lag-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        stalled {sum.stalledOrMismatchedCount}/{sum.workflowCount} · peakLag {sum.peakLagSec}s · vdiff {sum.totalVdiffMismatches}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'stalled', 'caughtup'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={workflowFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {workflowFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (workflowFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="vitess-vrep-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedWorkflowId || 'run-vdiff-check')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            data-testid="vitess-vrep-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedWorkflowId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedWorkflowId = item.id;
              emitParam(p.param, item.workflowShard);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.workflowShard}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>lag {item.lagSec}s · copy {item.copyProgressPct}% · vdiff {item.vdiffMismatches}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'vreplication-caught-up', 'copy-catchup-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'cockroachdb-range-lease-skew-card'}
  {@const p = props as unknown as CockroachdbRangeLeaseSkewCardWidgetProps}
  {@const stores = Array.isArray(p.stores) ? p.stores : []}
  {@const sum = computeCockroachdbRangeLeaseSummary(stores)}
  {@const visible =
    storeFilter === 'all'
      ? stores
      : storeFilter === 'endangered'
        ? stores.filter(
            (s) =>
              s.posture === 'under-replicated-or-hlc-risk' ||
              s.underReplicatedRanges > 0 ||
              s.clockOffsetMs >= 150,
          )
        : stores.filter((s) => s.posture === 'leaseholder-quorum-balanced')}
  <section
    data-surface-widget="cockroachdb-range-lease-skew-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        endangered {sum.endangeredStoreCount}/{sum.storeCount} · underRep {sum.totalUnderReplicatedRanges} · hlc {sum.peakClockOffsetMs}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'endangered', 'balanced'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={storeFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {storeFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (storeFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="cockroach-lease-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedStoreId || 'rebalance-leaseholders')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            data-testid="cockroach-lease-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedStoreId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedStoreId = item.id;
              emitParam(p.param, item.localityStore);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.localityStore}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>skew {item.leaseSkewPct}% · underRep {item.underReplicatedRanges} · hlc {item.clockOffsetMs}ms</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'leaseholder-quorum-balanced', 'clock-offset-or-skew-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'ray-cluster-autoscaler-pending-card'}
  {@const p = props as unknown as RayClusterAutoscalerPendingCardWidgetProps}
  {@const workerGroups = Array.isArray(p.workerGroups) ? p.workerGroups : []}
  {@const sum = computeRayClusterAutoscalerSummary(workerGroups)}
  {@const visible =
    groupFilter === 'all'
      ? workerGroups
      : groupFilter === 'stalled'
        ? workerGroups.filter(
            (wg) =>
              wg.posture === 'unschedulable-bundle-or-oom-risk' ||
              wg.pendingBundles >= 16 ||
              wg.objectStoreSpillPct >= 80,
          )
        : workerGroups.filter((wg) => wg.posture === 'placement-groups-scheduled')}
  <section
    data-surface-widget="ray-cluster-autoscaler-pending-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        stalled {sum.stalledGroupCount}/{sum.groupCount} · pending {sum.totalPendingBundles} · spill {sum.peakObjectStoreSpillPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'stalled', 'scheduled'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={groupFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {groupFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (groupFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="ray-autoscaler-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedGroupId || 'scale-worker-pool')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            data-testid="ray-autoscaler-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedGroupId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedGroupId = item.id;
              emitParam(p.param, item.workerGroup);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.workerGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>bundles {item.pendingBundles} · spill {item.objectStoreSpillPct}% · gcs {item.gcsScheduleMs}ms</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'placement-groups-scheduled', 'plasma-spill-or-scaleup-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
