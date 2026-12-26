<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeLinkerdSuccessRateBudgetSummary,
    computeQdrantPayloadIndexSummary,
    computeSglangRadixCacheSummary,
    computeTetragonKprobeEnforcementSummary,
    type LinkerdSuccessRateBudgetCardWidgetProps,
    type QdrantPayloadIndexDriftCardWidgetProps,
    type SglangRadixCacheHitCardWidgetProps,
    type TetragonKprobeEnforcementCardWidgetProps,
  } from '../qdrant-sglang-linkerd-tetragon-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedShardId = $state('');
  let shardFilter = $state<'all' | 'degraded' | 'optimal'>('all');
  let selectedPoolId = $state('');
  let poolFilter = $state<'all' | 'thrashing' | 'optimal'>('all');
  let selectedProfileId = $state('');
  let profileFilter = $state<'all' | 'breached' | 'healthy'>('all');
  let selectedPolicyId = $state('');
  let policyFilter = $state<'all' | 'risk' | 'enforced'>('all');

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

{#if widgetType === 'qdrant-payload-index-drift-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const shards = (Array.isArray(props['shards'])
    ? props['shards']
    : []) as QdrantPayloadIndexDriftCardWidgetProps['shards']}
  {@const summary = computeQdrantPayloadIndexSummary(shards)}
  {@const visibleShards = shards.filter((s) =>
    shardFilter === 'all'
      ? true
      : shardFilter === 'optimal'
        ? s.posture === 'payload-indexed-optimal'
        : s.posture !== 'payload-indexed-optimal',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="qdrant-payload-index-drift-card"
    data-widget-id={widgetId}
    data-testid="surface-qdrant-payload-index-drift-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          degraded {summary.degradedShardCount}/{summary.shardCount} · peakScan {summary.peakUnindexedScanMs}ms · peakTomb {summary.peakTombstoneRatioPct}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'degraded', 'optimal'] as const as mode (mode)}
          <button
            type="button"
            data-testid="qdrant-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {shardFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (shardFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="qdrant-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedShardId || 'reindex-qdrant-payload',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleShards as sh (sh.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="qdrant-item-{sh.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedShardId === sh.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedShardId = sh.id;
              emitParam(props['param'], sh.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {sh.collectionShard}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                scan {sh.unindexedFilterScanMs}ms · tombstone {sh.tombstoneRatioPct}% · fields {sh.indexedPayloadFields}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(sh.posture, 'payload-indexed-optimal', 'tombstone-vacuum-watch')}"
            >
              {sh.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'sglang-radix-cache-hit-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const pools = (Array.isArray(props['pools'])
    ? props['pools']
    : []) as SglangRadixCacheHitCardWidgetProps['pools']}
  {@const summary = computeSglangRadixCacheSummary(pools)}
  {@const visiblePools = pools.filter((p) =>
    poolFilter === 'all'
      ? true
      : poolFilter === 'optimal'
        ? p.posture === 'radix-prefix-hit-optimal'
        : p.posture !== 'radix-prefix-hit-optimal',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="sglang-radix-cache-hit-card"
    data-widget-id={widgetId}
    data-testid="surface-sglang-radix-cache-hit-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          thrashing {summary.thrashingPoolCount}/{summary.poolCount} · minHit {summary.minHitRatioPct}% · peakWait {summary.peakPrefillWaitMs}ms
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'thrashing', 'optimal'] as const as mode (mode)}
          <button
            type="button"
            data-testid="sglang-filter-{mode}"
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
            data-testid="sglang-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedPoolId || 'pin-sglang-prefix',
              )}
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
            data-testid="sglang-item-{pl.id}"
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
                {pl.workerPool}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                hit {pl.hitRatioPct}% · evicted {pl.evictedTokensPerSec}/s · wait {pl.prefillWaitMs}ms
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(pl.posture, 'radix-prefix-hit-optimal', 'prefix-churn-eviction-watch')}"
            >
              {pl.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'linkerd-success-rate-budget-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const profiles = (Array.isArray(props['profiles'])
    ? props['profiles']
    : []) as LinkerdSuccessRateBudgetCardWidgetProps['profiles']}
  {@const summary = computeLinkerdSuccessRateBudgetSummary(profiles)}
  {@const visibleProfiles = profiles.filter((pr) =>
    profileFilter === 'all'
      ? true
      : profileFilter === 'healthy'
        ? pr.posture === 'mtls-retry-budget-healthy'
        : pr.posture !== 'mtls-retry-budget-healthy',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="linkerd-success-rate-budget-card"
    data-widget-id={widgetId}
    data-testid="surface-linkerd-success-rate-budget-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          breached {summary.breachedProfileCount}/{summary.profileCount} · minSr {summary.minSuccessRatePct}% · skew {summary.totalMtlsSkewCount}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'breached', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            data-testid="linkerd-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {profileFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (profileFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="linkerd-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedProfileId || 'clamp-linkerd-retry',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleProfiles as pr (pr.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="linkerd-item-{pr.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedProfileId === pr.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedProfileId = pr.id;
              emitParam(props['param'], pr.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {pr.serviceProfile}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                sr {pr.successRatePct}% · retryAmp {pr.retryAmplificationPct}% · skew {pr.mtlsIdentitySkewCount}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(pr.posture, 'mtls-retry-budget-healthy', 'retry-amplification-watch')}"
            >
              {pr.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'tetragon-kprobe-enforcement-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const policies = (Array.isArray(props['policies'])
    ? props['policies']
    : []) as TetragonKprobeEnforcementCardWidgetProps['policies']}
  {@const summary = computeTetragonKprobeEnforcementSummary(policies)}
  {@const visiblePolicies = policies.filter((pol) =>
    policyFilter === 'all'
      ? true
      : policyFilter === 'enforced'
        ? pol.posture === 'kprobe-sigkill-enforced'
        : pol.posture !== 'kprobe-sigkill-enforced',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="tetragon-kprobe-enforcement-card"
    data-widget-id={widgetId}
    data-testid="surface-tetragon-kprobe-enforcement-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          risk {summary.escapeRiskPolicyCount}/{summary.policyCount} · sigkill {summary.totalSigkillBlocks} · unpinned {summary.totalUnpinnedExecCount}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'risk', 'enforced'] as const as mode (mode)}
          <button
            type="button"
            data-testid="tetragon-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {policyFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (policyFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="tetragon-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedPolicyId || 'enforce-tetragon-sigkill',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePolicies as pol (pol.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="tetragon-item-{pol.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedPolicyId === pol.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedPolicyId = pol.id;
              emitParam(props['param'], pol.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {pol.tracingPolicy}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                sigkill {pol.sigkillBlocks} · unpinned {pol.unpinnedExecCount} · ringLoss {pol.ringLossPct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(pol.posture, 'kprobe-sigkill-enforced', 'audit-mode-exec-watch')}"
            >
              {pol.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
