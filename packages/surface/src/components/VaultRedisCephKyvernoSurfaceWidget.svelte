<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCephOsdScrubHealthSummary,
    computeKyvernoAdmissionPolicySummary,
    computeValkeySlotMigrationSummary,
    computeVaultLeaseRenewalSummary,
    type CephOsdScrubHealthCardWidgetProps,
    type KyvernoAdmissionPolicyCardWidgetProps,
    type ValkeySlotMigrationCardWidgetProps,
    type VaultLeaseRenewalCardWidgetProps,
  } from '../vault-redis-ceph-kyverno-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedEngineId = $state('');
  let engineFilter = $state<'all' | 'risk' | 'healthy'>('all');
  let selectedShardId = $state('');
  let shardFilter = $state<'all' | 'skewed' | 'balanced'>('all');
  let selectedPoolId = $state('');
  let poolFilter = $state<'all' | 'degraded' | 'clean'>('all');
  let selectedPolicyId = $state('');
  let policyFilter = $state<'all' | 'risk' | 'compliant'>('all');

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

{#if widgetType === 'vault-lease-renewal-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const engines = (Array.isArray(props['engines'])
    ? props['engines']
    : []) as VaultLeaseRenewalCardWidgetProps['engines']}
  {@const summary = computeVaultLeaseRenewalSummary(engines)}
  {@const visibleEngines = engines.filter((e) =>
    engineFilter === 'all'
      ? true
      : engineFilter === 'healthy'
        ? e.posture === 'renewing-healthy'
        : e.posture !== 'renewing-healthy',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="vault-lease-renewal-card"
    data-widget-id={widgetId}
    data-testid="surface-vault-lease-renewal-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          risk mounts {summary.riskEngineCount}/{summary.engineCount} · expiring {summary.totalExpiringUnder15m} · failed {summary.totalFailedRenewals}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            data-testid="vault-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {engineFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (engineFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="vault-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedEngineId || 'rotate-leases')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleEngines as eng (eng.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="vault-item-{eng.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedEngineId === eng.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedEngineId = eng.id;
              emitParam(props['param'], eng.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {eng.mountPath}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                active {eng.activeLeases} · exp15m {eng.expiringUnder15m} · failed {eng.failedRenewals}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(eng.posture, 'renewing-healthy', 'ttl-expiring-watch')}"
            >
              {eng.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'valkey-slot-migration-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const shards = (Array.isArray(props['shards'])
    ? props['shards']
    : []) as ValkeySlotMigrationCardWidgetProps['shards']}
  {@const summary = computeValkeySlotMigrationSummary(shards)}
  {@const visibleShards = shards.filter((s) =>
    shardFilter === 'all'
      ? true
      : shardFilter === 'balanced'
        ? s.posture === 'slots-balanced'
        : s.posture !== 'slots-balanced',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="valkey-slot-migration-card"
    data-widget-id={widgetId}
    data-testid="surface-valkey-slot-migration-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          skewed {summary.skewedShardCount}/{summary.shardCount} · migrating {summary.totalMigratingSlots} · max mem {summary.maxMemoryFillPct}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'skewed', 'balanced'] as const as mode (mode)}
          <button
            type="button"
            data-testid="valkey-filter-{mode}"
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
            data-testid="valkey-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedShardId || 'rebalance-slots')}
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
            data-testid="valkey-item-{sh.id}"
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
                {sh.shardGroup}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                slots {sh.ownedSlots} (mig {sh.migratingSlots}) · evict {sh.evictedKeysPerSec}/s · mem {sh.memoryFillPct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(sh.posture, 'slots-balanced', 'resharding-active')}"
            >
              {sh.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'ceph-osd-scrub-health-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const pools = (Array.isArray(props['pools'])
    ? props['pools']
    : []) as CephOsdScrubHealthCardWidgetProps['pools']}
  {@const summary = computeCephOsdScrubHealthSummary(pools)}
  {@const visiblePools = pools.filter((p) =>
    poolFilter === 'all'
      ? true
      : poolFilter === 'clean'
        ? p.posture === 'active-clean'
        : p.posture !== 'active-clean',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="ceph-osd-scrub-health-card"
    data-widget-id={widgetId}
    data-testid="surface-ceph-osd-scrub-health-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          degraded pools {summary.degradedPoolCount}/{summary.poolCount} · pgs {summary.totalDegradedPgs} · max osd {summary.peakOsdFillPct}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'degraded', 'clean'] as const as mode (mode)}
          <button
            type="button"
            data-testid="ceph-filter-{mode}"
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
            data-testid="ceph-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedPoolId || 'throttle-scrub')}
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
            data-testid="ceph-item-{pl.id}"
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
                degraded {pl.degradedPgs} · slowOps {pl.slowOpsCount} · osd {pl.maxOsdFillPct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(pl.posture, 'active-clean', 'scrub-lag-or-nearfull')}"
            >
              {pl.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'kyverno-admission-policy-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const policies = (Array.isArray(props['policies'])
    ? props['policies']
    : []) as KyvernoAdmissionPolicyCardWidgetProps['policies']}
  {@const summary = computeKyvernoAdmissionPolicySummary(policies)}
  {@const visiblePolicies = policies.filter((pol) =>
    policyFilter === 'all'
      ? true
      : policyFilter === 'compliant'
        ? pol.posture === 'enforcing-compliant'
        : pol.posture !== 'enforcing-compliant',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="kyverno-admission-policy-card"
    data-widget-id={widgetId}
    data-testid="surface-kyverno-admission-policy-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          fail-open {summary.failOpenRiskCount}/{summary.policyCount} · blocked {summary.totalBlockedCount} · p99 {summary.maxWebhookP99Ms} ms
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'risk', 'compliant'] as const as mode (mode)}
          <button
            type="button"
            data-testid="kyverno-filter-{mode}"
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
            data-testid="kyverno-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedPolicyId || 'enforce-fail-closed')}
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
            data-testid="kyverno-item-{pol.id}"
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
                {pol.policyName} [{pol.mode}]
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                blocked {pol.blockedCount} · p99 {pol.webhookP99Ms} ms · failOpen={pol.failOpen ? 'yes' : 'no'}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(pol.posture, 'enforcing-compliant', 'audit-violations-watch')}"
            >
              {pol.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
