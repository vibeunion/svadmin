<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCiliumBpfConntrackSummary,
    computeEtcdRaftMvccSummary,
    computeNatsJetstreamAckSummary,
    computeTemporalTaskBacklogSummary,
    type CiliumBpfConntrackPressureCardWidgetProps,
    type EtcdRaftMvccCompactionCardWidgetProps,
    type NatsJetstreamConsumerAckCardWidgetProps,
    type TemporalWorkflowTaskBacklogCardWidgetProps,
  } from '../etcd-nats-cilium-temporal-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedMemberId = $state('');
  let memberFilter = $state<'all' | 'alarm' | 'healthy'>('all');
  let selectedConsumerId = $state('');
  let consumerFilter = $state<'all' | 'saturated' | 'current'>('all');
  let selectedNodeId = $state('');
  let nodeFilter = $state<'all' | 'pressure' | 'clean'>('all');
  let selectedQueueId = $state('');
  let queueFilter = $state<'all' | 'starved' | 'healthy'>('all');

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

{#if widgetType === 'etcd-raft-mvcc-compaction-card'}
  {@const p = props as unknown as EtcdRaftMvccCompactionCardWidgetProps}
  {@const members = Array.isArray(p.members) ? p.members : []}
  {@const sum = computeEtcdRaftMvccSummary(members)}
  {@const visible =
    memberFilter === 'all'
      ? members
      : memberFilter === 'alarm'
        ? members.filter(
            (m) =>
              m.posture === 'nospace-alarm-or-defrag-overdue-risk' ||
              m.dbQuotaUsedPct >= 85 ||
              m.walFsyncP99Ms >= 25,
          )
        : members.filter((m) => m.posture === 'raft-quorum-mvcc-compacted-healthy')}
  <section
    data-surface-widget="etcd-raft-mvcc-compaction-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.quotaOrWalRiskCount}/{sum.memberCount} · quota {sum.peakDbQuotaUsedPct}% · rev {sum.totalUncompactedRevisions}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'alarm', 'healthy'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={memberFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {memberFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (memberFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="etcd-mvcc-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedMemberId || 'compact-mvcc-defrag-member')}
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
            data-testid="etcd-mvcc-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedMemberId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedMemberId = item.id;
              emitParam(p.param, item.clusterMember);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.clusterMember}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>quota {item.dbQuotaUsedPct}% · rev {item.uncompactedRevisions} · wal {item.walFsyncP99Ms}ms</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'raft-quorum-mvcc-compacted-healthy', 'db-quota-or-fsync-wal-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'nats-jetstream-consumer-ack-card'}
  {@const p = props as unknown as NatsJetstreamConsumerAckCardWidgetProps}
  {@const consumers = Array.isArray(p.consumers) ? p.consumers : []}
  {@const sum = computeNatsJetstreamAckSummary(consumers)}
  {@const visible =
    consumerFilter === 'all'
      ? consumers
      : consumerFilter === 'saturated'
        ? consumers.filter(
            (c) =>
              c.posture === 'max-ack-pending-saturated-or-redelivery-storm-risk' ||
              c.ackPendingCount >= 5_000 ||
              c.redeliveredCount >= 250,
          )
        : consumers.filter((c) => c.posture === 'ack-floor-current-zero-redelivery')}
  <section
    data-surface-widget="nats-jetstream-consumer-ack-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        stormRisk {sum.saturationOrStormRiskCount}/{sum.consumerCount} · ackPending {sum.totalAckPendingCount} · redeliv {sum.totalRedeliveredCount}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'saturated', 'current'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={consumerFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {consumerFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (consumerFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="nats-js-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedConsumerId || 'stepdown-js-leader-backoff')}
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
            data-testid="nats-js-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedConsumerId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedConsumerId = item.id;
              emitParam(p.param, item.streamConsumer);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.streamConsumer}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>pending {item.ackPendingCount} · redeliv {item.redeliveredCount} · raftLag {item.raftMetaLagEntries}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'ack-floor-current-zero-redelivery', 'ack-pending-window-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'cilium-bpf-conntrack-pressure-card'}
  {@const p = props as unknown as CiliumBpfConntrackPressureCardWidgetProps}
  {@const nodes = Array.isArray(p.nodes) ? p.nodes : []}
  {@const sum = computeCiliumBpfConntrackSummary(nodes)}
  {@const visible =
    nodeFilter === 'all'
      ? nodes
      : nodeFilter === 'pressure'
        ? nodes.filter(
            (n) =>
              n.posture === 'conntrack-eviction-or-policy-drop-spike-risk' ||
              n.ctMapPressurePct >= 85 ||
              n.natCollisionDropsPerSec > 0,
          )
        : nodes.filter((n) => n.posture === 'ebpf-maps-headroom-clean')}
  <section
    data-surface-widget="cilium-bpf-conntrack-pressure-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        mapRisk {sum.evictionOrDropRiskCount}/{sum.nodeCount} · peakCt {sum.peakCtMapPressurePct}% · natDrops {sum.totalNatCollisionDropsPerSec}/s
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'pressure', 'clean'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={nodeFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {nodeFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (nodeFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="cilium-bpf-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedNodeId || 'scale-bpf-ct-global-any-max')}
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
            data-testid="cilium-bpf-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedNodeId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedNodeId = item.id;
              emitParam(p.param, item.nodeDatapath);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.nodeDatapath}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>ct {item.ctMapPressurePct}% · natDrop {item.natCollisionDropsPerSec}/s · deny {item.policyDenyPerSec}/s</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'ebpf-maps-headroom-clean', 'ct-nat-map-pressure-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'temporal-workflow-task-backlog-card'}
  {@const p = props as unknown as TemporalWorkflowTaskBacklogCardWidgetProps}
  {@const queues = Array.isArray(p.queues) ? p.queues : []}
  {@const sum = computeTemporalTaskBacklogSummary(queues)}
  {@const visible =
    queueFilter === 'all'
      ? queues
      : queueFilter === 'starved'
        ? queues.filter(
            (q) =>
              q.posture === 'schedule-to-start-starvation-or-deadlock-risk' ||
              q.deadlockedWorkflowTasks > 0 ||
              q.scheduleToStartP95Ms >= 2_500,
          )
        : queues.filter((q) => q.posture === 'poller-saturated-low-schedule-to-start')}
  <section
    data-surface-widget="temporal-workflow-task-backlog-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.starvationOrDeadlockRiskCount}/{sum.queueCount} · schedP95 {sum.peakScheduleToStartP95Ms}ms · deadlocks {sum.totalDeadlockedTasks}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'starved', 'healthy'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={queueFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {queueFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (queueFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="temporal-tq-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedQueueId || 'autoscale-workflow-task-pollers')}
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
            data-testid="temporal-tq-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedQueueId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedQueueId = item.id;
              emitParam(p.param, item.namespaceTaskQueue);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.namespaceTaskQueue}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>s2s {item.scheduleToStartP95Ms}ms · miss {item.stickyCacheMissPct}% · deadlock {item.deadlockedWorkflowTasks}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'poller-saturated-low-schedule-to-start', 'sticky-cache-miss-or-queue-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
