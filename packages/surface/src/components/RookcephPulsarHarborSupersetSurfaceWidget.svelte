<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeHarborOciCosignImmutabilitySummary,
    computePulsarBookkeeperEnsembleAckSummary,
    computeRookcephBluestoreCrushQuorumSummary,
    computeSupersetCelerySqlQueryTimeoutSummary,
    type HarborOciCosignImmutabilityCardWidgetProps,
    type PulsarBookkeeperEnsembleAckCardWidgetProps,
    type RookcephBluestoreCrushQuorumCardWidgetProps,
    type SupersetCelerySqlQueryTimeoutCardWidgetProps,
  } from '../rookceph-pulsar-harbor-superset-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedPoolId = $state('');
  let poolFilter = $state<'all' | 'degraded' | 'clean'>('all');
  let selectedTopicId = $state('');
  let topicFilter = $state<'all' | 'quorum-risk' | 'synced'>('all');
  let selectedArtifactId = $state('');
  let artifactFilter = $state<'all' | 'blocked' | 'verified'>('all');
  let selectedQueueId = $state('');
  let queueFilter = $state<'all' | 'timeout' | 'healthy'>('all');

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

{#if widgetType === 'rookceph-bluestore-crush-quorum-card'}
  {@const p = props as unknown as RookcephBluestoreCrushQuorumCardWidgetProps}
  {@const pools = Array.isArray(p.pools) ? p.pools : []}
  {@const sum = computeRookcephBluestoreCrushQuorumSummary(pools)}
  {@const visible =
    poolFilter === 'all'
      ? pools
      : poolFilter === 'degraded'
        ? pools.filter(
            (pl) =>
              pl.posture === 'undersized-pg-or-scrub-inconsistent-risk' ||
              pl.scrubInconsistentObjects > 0 ||
              pl.undersizedOrDegradedPgs >= 8 ||
              pl.maxOsdNearfullUsedPct >= 88,
          )
        : pools.filter((pl) => pl.posture === 'crush-zone-active-clean-scrubbed')}
  <section
    data-surface-widget="rookceph-bluestore-crush-quorum-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        crushRisk {sum.crushOrScrubRiskCount}/{sum.poolCount} · undersizedPg {sum.totalUndersizedPgs} · maxOsd {sum.maxOsdNearfullUsedPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'degraded', 'clean'] as const as tab (tab)}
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
          onclick={() => emitParam(p.actionParam, 'trigger-ceph-pg-repair-and-reweight')}
        >
          {p.actionLabel ?? 'Reweight CRUSH & Scrub'}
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
              emitParam(p.param, item.clusterPoolCrushDomain);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.clusterPoolCrushDomain}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>pgDeg {item.undersizedOrDegradedPgs} · osd {item.maxOsdNearfullUsedPct}% · incon {item.scrubInconsistentObjects}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'crush-zone-active-clean-scrubbed', 'nearfull-osd-or-backfill-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'pulsar-bookkeeper-ensemble-ack-card'}
  {@const p = props as unknown as PulsarBookkeeperEnsembleAckCardWidgetProps}
  {@const topics = Array.isArray(p.topics) ? p.topics : []}
  {@const sum = computePulsarBookkeeperEnsembleAckSummary(topics)}
  {@const visible =
    topicFilter === 'all'
      ? topics
      : topicFilter === 'quorum-risk'
        ? topics.filter(
            (t) =>
              t.posture === 'underreplicated-ledger-or-quota-block-risk' ||
              t.underReplicatedLedgers >= 5 ||
              t.bookieJournalSyncP99Ms >= 80 ||
              t.backlogQuotaUsedPct >= 92,
          )
        : topics.filter((t) => t.posture === 'ensemble-quorum-synced-dedup-clean')}
  <section
    data-surface-widget="pulsar-bookkeeper-ensemble-ack-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        ledgerRisk {sum.ledgerOrQuotaRiskCount}/{sum.topicCount} · underRep {sum.totalUnderReplicatedLedgers} · maxSync {sum.maxBookieJournalSyncP99Ms}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'quorum-risk', 'synced'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={topicFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {topicFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (topicFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'recover-bookkeeper-underreplicated-ledgers')}
        >
          {p.actionLabel ?? 'Recover Bookie Ledgers'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedTopicId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedTopicId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedTopicId = item.id;
              emitParam(p.param, item.tenantNamespaceTopicQuorum);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.tenantNamespaceTopicQuorum}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>underRep {item.underReplicatedLedgers} · fsyncP99 {item.bookieJournalSyncP99Ms}ms · quota {item.backlogQuotaUsedPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'ensemble-quorum-synced-dedup-clean', 'journal-fsync-or-offload-lag-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'harbor-oci-cosign-immutability-card'}
  {@const p = props as unknown as HarborOciCosignImmutabilityCardWidgetProps}
  {@const artifacts = Array.isArray(p.artifacts) ? p.artifacts : []}
  {@const sum = computeHarborOciCosignImmutabilitySummary(artifacts)}
  {@const visible =
    artifactFilter === 'all'
      ? artifacts
      : artifactFilter === 'blocked'
        ? artifacts.filter(
            (a) =>
              a.posture === 'unsigned-digest-or-critical-cve-pull-risk' ||
              a.criticalHighCvesCount >= 3 ||
              a.unsignedPullAttemptsCount > 0,
          )
        : artifacts.filter((a) => a.posture === 'cosign-verified-zero-critical-immutable')}
  <section
    data-surface-widget="harbor-oci-cosign-immutability-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        gateRisk {sum.unsignedOrCveRiskCount}/{sum.artifactCount} · critHighCve {sum.totalCriticalHighCves} · unsignedPull {sum.totalUnsignedPullAttempts}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'blocked', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={artifactFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {artifactFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (artifactFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'enforce-cosign-policy-and-run-trivy-rescan')}
        >
          {p.actionLabel ?? 'Rescan Trivy & Lock Tags'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedArtifactId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedArtifactId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedArtifactId = item.id;
              emitParam(p.param, item.projectRepositoryDigestTag);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.projectRepositoryDigestTag}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>cve {item.criticalHighCvesCount} · unsigned {item.unsignedPullAttemptsCount} · gc {item.untaggedBlobsGib}GiB</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'cosign-verified-zero-critical-immutable', 'high-cve-fixable-or-gc-backlog-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'superset-celery-sql-query-timeout-card'}
  {@const p = props as unknown as SupersetCelerySqlQueryTimeoutCardWidgetProps}
  {@const queues = Array.isArray(p.queues) ? p.queues : []}
  {@const sum = computeSupersetCelerySqlQueryTimeoutSummary(queues)}
  {@const visible =
    queueFilter === 'all'
      ? queues
      : queueFilter === 'timeout'
        ? queues.filter(
            (q) =>
              q.posture === 'sql-timeout-spike-or-worker-starvation-risk' ||
              q.timedOutQueriesPerHour >= 5 ||
              q.queryExecutionP95Sec >= 120 ||
              q.queuedAsyncQueriesCount >= 64,
          )
        : queues.filter((q) => q.posture === 'async-celery-bounded-cache-warm')}
  <section
    data-surface-widget="superset-celery-sql-query-timeout-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        timeoutRisk {sum.timeoutOrStarvationRiskCount}/{sum.queueCount} · queued {sum.totalQueuedAsyncQueries} · maxP95 {sum.maxQueryExecutionP95Sec}s
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'timeout', 'healthy'] as const as tab (tab)}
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
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'autoscale-celery-sql-workers')}
        >
          {p.actionLabel ?? 'Scale Celery SQL Workers'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedQueueId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedQueueId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedQueueId = item.id;
              emitParam(p.param, item.databaseEngineCeleryQueue);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.databaseEngineCeleryQueue}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>queued {item.queuedAsyncQueriesCount} · p95 {item.queryExecutionP95Sec}s · timeout {item.timedOutQueriesPerHour}/h</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'async-celery-bounded-cache-warm', 'worker-queue-or-cache-miss-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
