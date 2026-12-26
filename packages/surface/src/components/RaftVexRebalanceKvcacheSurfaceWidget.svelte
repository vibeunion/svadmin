<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeEtcdRaftQuorumSummary,
    computeGpuKvCacheEvictionSummary,
    computeKafkaConsumerRebalanceSummary,
    computeSupplyChainCveVexSummary,
    type EtcdRaftQuorumCardWidgetProps,
    type GpuKvCacheEvictionCardWidgetProps,
    type KafkaConsumerRebalanceCardWidgetProps,
    type SupplyChainCveVexCardWidgetProps,
  } from '../raft-vex-rebalance-kvcache-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedRaftId = $state('');
  let raftFilter = $state<'all' | 'degraded' | 'healthy'>('all');
  let selectedVexId = $state('');
  let vexFilter = $state<'all' | 'actionable' | 'suppressed'>('all');
  let selectedGroupId = $state('');
  let groupFilter = $state<'all' | 'unstable' | 'stable'>('all');
  let selectedPoolId = $state('');
  let poolFilter = $state<'all' | 'pressured' | 'optimal'>('all');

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

  function badgeTone(posture: string, okValue: string, warnValue: string): string {
    if (posture === okValue) return 'bg-success/15 text-success';
    if (posture === warnValue) return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(
    typeof props['title'] === 'string' ? props['title'] : '',
  );
</script>

{#if widgetType === 'etcd-raft-quorum-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const members = (Array.isArray(props['members'])
    ? props['members']
    : []) as EtcdRaftQuorumCardWidgetProps['members']}
  {@const summary = computeEtcdRaftQuorumSummary(members)}
  {@const visibleMembers = members.filter((m) =>
    raftFilter === 'all'
      ? true
      : raftFilter === 'healthy'
        ? m.posture === 'voter-healthy'
        : m.posture !== 'voter-healthy',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="etcd-raft-quorum-card"
    data-widget-id={widgetId}
    data-testid="surface-etcd-raft-quorum-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          voters {summary.healthyVoterCount}/{summary.voterCount} (need {summary.quorumRequired}) · fsync p99 {summary.maxWalFsyncP99Ms}ms · quota {summary.peakQuotaPct}%
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'degraded', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            data-testid="raft-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {raftFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (raftFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="raft-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedRaftId || 'defrag-mvcc')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleMembers as m (m.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="raft-item-{m.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedRaftId === m.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedRaftId = m.id;
              emitParam(props['param'], m.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {m.memberName} [{m.role}]
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                fsync {m.walFsyncP99Ms}ms · db {m.dbSizeUsedMb}/{m.dbQuotaMb} MB
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {badgeTone(m.posture, 'voter-healthy', 'wal-fsync-slow')}"
            >
              {m.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'supply-chain-cve-vex-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const findings = (Array.isArray(props['findings'])
    ? props['findings']
    : []) as SupplyChainCveVexCardWidgetProps['findings']}
  {@const summary = computeSupplyChainCveVexSummary(findings)}
  {@const visibleFindings = findings.filter((f) =>
    vexFilter === 'all'
      ? true
      : vexFilter === 'suppressed'
        ? f.posture === 'not-affected-vex'
        : f.posture !== 'not-affected-vex',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="supply-chain-cve-vex-card"
    data-widget-id={widgetId}
    data-testid="surface-supply-chain-cve-vex-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          exploitable {summary.exploitableCount}/{summary.findingCount} · KEV {summary.kevCount} · VEX muted {summary.suppressedVexCount} · peak EPSS {summary.maxEpssPct}%
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'actionable', 'suppressed'] as const as mode (mode)}
          <button
            type="button"
            data-testid="vex-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {vexFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (vexFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="vex-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedVexId || 'dispatch-hotfix')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleFindings as f (f.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="vex-item-{f.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedVexId === f.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedVexId = f.id;
              emitParam(props['param'], f.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {f.cveId} · {f.packageName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                CVSS {f.cvssScore} · EPSS {f.epssPct}% · KEV={f.inKevCatalog ? 'yes' : 'no'} · VEX={f.vexStatus}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {badgeTone(f.posture, 'not-affected-vex', 'patch-scheduled')}"
            >
              {f.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'kafka-consumer-rebalance-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const groups = (Array.isArray(props['groups'])
    ? props['groups']
    : []) as KafkaConsumerRebalanceCardWidgetProps['groups']}
  {@const summary = computeKafkaConsumerRebalanceSummary(groups)}
  {@const visibleGroups = groups.filter((g) =>
    groupFilter === 'all'
      ? true
      : groupFilter === 'stable'
        ? g.posture === 'cooperative-stable'
        : g.posture !== 'cooperative-stable',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="kafka-consumer-rebalance-card"
    data-widget-id={widgetId}
    data-testid="surface-kafka-consumer-rebalance-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          {summary.stableCount}/{summary.groupCount} stable · storms {summary.stormCount} · lag {summary.totalLagRecords} · rebalances(1h) {summary.totalRebalances1h}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'unstable', 'stable'] as const as mode (mode)}
          <button
            type="button"
            data-testid="rebalance-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {groupFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (groupFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="rebalance-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedGroupId || 'pin-static')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleGroups as g (g.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="rebalance-item-{g.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedGroupId === g.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedGroupId = g.id;
              emitParam(props['param'], g.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {g.groupId} ({g.assignedPartitions}p)
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                lag {g.totalLagRecords} · rebalances(1h) {g.rebalances1h} · poll {g.pollUtilizationPct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {badgeTone(g.posture, 'cooperative-stable', 'lag-draining')}"
            >
              {g.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'gpu-kv-cache-eviction-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const pools = (Array.isArray(props['pools'])
    ? props['pools']
    : []) as GpuKvCacheEvictionCardWidgetProps['pools']}
  {@const summary = computeGpuKvCacheEvictionSummary(pools)}
  {@const visiblePools = pools.filter((pl) =>
    poolFilter === 'all'
      ? true
      : poolFilter === 'optimal'
        ? pl.posture === 'paged-optimal'
        : pl.posture !== 'paged-optimal',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="gpu-kv-cache-eviction-card"
    data-widget-id={widgetId}
    data-testid="surface-gpu-kv-cache-eviction-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          {summary.optimalCount}/{summary.poolCount} optimal · avg prefix hit {summary.avgPrefixHitPct}% · preemptions {summary.totalPreemptionsPerMin}/min
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'pressured', 'optimal'] as const as mode (mode)}
          <button
            type="button"
            data-testid="kvcache-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {poolFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (poolFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="kvcache-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedPoolId || 'rebalance-kv')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePools as pl (pl.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="kvcache-item-{pl.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedPoolId === pl.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedPoolId = pl.id;
              emitParam(props['param'], pl.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {pl.poolName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                KV {pl.kvBlocksUsedPct}% · prefix hit {pl.prefixHitPct}% · preempt {pl.preemptionsPerMin}/m · TTFT p95 {pl.ttftP95Ms}ms
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {badgeTone(pl.posture, 'paged-optimal', 'prefix-evicting')}"
            >
              {pl.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
