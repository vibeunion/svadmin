<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeAbExperimentSummary,
    computeBackupSnapshotSummary,
    computeDnsRecordSummary,
    computeTenantIsolationSummary,
  } from '../tenant-backup-dns-abtest-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedTenantId = $state('');
  let tenantFilter = $state<'all' | 'dedicated-cluster' | 'shared-rls' | 'noisy'>('all');
  let backupFilter = $state<'all' | 'verified' | 'failed'>('all');
  let selectedDnsId = $state('');
  let dnsFilter = $state<'all' | 'propagated' | 'pending' | 'mismatch'>('all');
  let selectedVariantId = $state('');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function isolationBadgeClass(mode: string): string {
    if (mode === 'dedicated-cluster') return 'bg-success/15 text-success';
    if (mode === 'dedicated-schema') return 'bg-info/15 text-info';
    return 'bg-muted text-muted-foreground';
  }

  function snapshotBadgeClass(status: string, drill: string): string {
    if (status === 'corrupted' || drill === 'failed') return 'bg-destructive/15 text-destructive';
    if (status === 'in-progress' || drill === 'untested') return 'bg-warning/15 text-warning';
    if (status === 'ready' && drill === 'verified') return 'bg-success/15 text-success';
    return 'bg-muted text-muted-foreground';
  }

  function dnsPropagationBadgeClass(status: string): string {
    if (status === 'propagated') return 'bg-success/15 text-success';
    if (status === 'pending') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function verdictBadgeClass(verdict: string): string {
    if (verdict === 'winning') return 'bg-success/15 text-success';
    if (verdict === 'regressing') return 'bg-destructive/15 text-destructive';
    if (verdict === 'insufficient-data') return 'bg-warning/15 text-warning';
    return 'bg-muted text-muted-foreground';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'tenant-isolation-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawTenants = Array.isArray(props['tenants'])
    ? props['tenants'].filter(
        (
          t,
        ): t is {
          id: string;
          name: string;
          tier: string;
          isolationMode: 'shared-rls' | 'dedicated-schema' | 'dedicated-cluster';
          kmsMode: 'shared' | 'dedicated-kms' | 'byok';
          cpuPercent: number;
          noisyNeighborAlert?: boolean;
        } =>
          Boolean(
            t &&
              typeof t === 'object' &&
              typeof (t as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeTenantIsolationSummary(rawTenants)}
  {@const visibleTenants =
    tenantFilter === 'all'
      ? rawTenants
      : tenantFilter === 'noisy'
        ? rawTenants.filter((t) => t.noisyNeighborAlert === true || t.cpuPercent >= 85)
        : rawTenants.filter((t) => t.isolationMode === tenantFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="tenant-isolation-card"
    data-widget-id={widgetId}
    data-testid="surface-tenant-isolation-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-success">
          {summary.byokCount}/{summary.totalTenants} BYOK
        </span>
        {#if summary.noisyNeighborCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-destructive">
            {summary.noisyNeighborCount} noisy
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Tenant isolation filter">
        {#each [['all', 'ALL'], ['dedicated-cluster', 'DEDICATED'], ['shared-rls', 'RLS'], ['noisy', 'NOISY']] as [fKey, fLabel] (fKey)}
          <button
            type="button"
            role="tab"
            aria-selected={tenantFilter === fKey}
            data-testid="surface-tenant-filter-{widgetId}-{fKey}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium transition-colors {tenantFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              tenantFilter = fKey as 'all' | 'dedicated-cluster' | 'shared-rls' | 'noisy';
            }}
          >
            {fLabel}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleTenants as tenant (tenant.id)}
        {@const isSelected = selectedTenantId === tenant.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-tenant-row-{widgetId}-{tenant.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedTenantId = tenant.id;
              emitParam(props['param'], tenant.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-medium text-foreground">{tenant.name}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{tenant.tier}</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {isolationBadgeClass(tenant.isolationMode)}">
                {tenant.isolationMode}
              </span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-[10px] uppercase text-foreground">
                {tenant.kmsMode}
              </span>
              <span class={tenant.noisyNeighborAlert || tenant.cpuPercent >= 85 ? 'font-semibold text-destructive' : 'text-muted-foreground'}>
                CPU {tenant.cpuPercent}%
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'backup-snapshot-table'}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawSnapshots = Array.isArray(props['snapshots'])
    ? props['snapshots'].filter(
        (
          s,
        ): s is {
          id: string;
          cluster: string;
          rpoMinutes: number;
          sizeGb: number;
          encrypted: boolean;
          restoreDrillStatus: 'verified' | 'untested' | 'failed';
          status: 'ready' | 'in-progress' | 'corrupted' | 'expired';
        } =>
          Boolean(
            s &&
              typeof s === 'object' &&
              typeof (s as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeBackupSnapshotSummary(rawSnapshots)}
  {@const visibleSnapshots =
    backupFilter === 'all'
      ? rawSnapshots
      : rawSnapshots.filter((s) => s.restoreDrillStatus === backupFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="backup-snapshot-table"
    data-widget-id={widgetId}
    data-testid="surface-backup-snapshot-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">{summary.drillVerifiedCount}/{summary.totalSnapshots} verified</span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">{summary.totalSizeGb} GB</span>
        {#if summary.drillFailedOrCorruptedCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-destructive">{summary.drillFailedOrCorruptedCount} drill failed</span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex items-center gap-1" role="tablist" aria-label="Backup drill filter">
          {#each ['all', 'verified', 'failed'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={backupFilter === fKey}
              data-testid="surface-backup-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {backupFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                backupFilter = fKey as 'all' | 'verified' | 'failed';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-backup-drill-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'run_restore_drill')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <div class="w-full overflow-x-auto rounded-[4px] border border-border">
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-border bg-muted/50 text-muted-foreground">
            <th class="px-2.5 py-2 text-start font-medium">Cluster</th>
            <th class="px-2.5 py-2 text-start font-medium">RPO / Footprint</th>
            <th class="px-2.5 py-2 text-start font-medium">Encryption</th>
            <th class="px-2.5 py-2 text-end font-medium">Drill / Snapshot</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          {#each visibleSnapshots as snap (snap.id)}
            <tr class="bg-background" data-testid="surface-backup-row-{widgetId}-{snap.id}">
              <td class="px-2.5 py-2 font-mono text-xs font-semibold text-foreground">{snap.cluster}</td>
              <td class="px-2.5 py-2 font-mono text-[11px] tabular-nums text-muted-foreground">
                RPO {snap.rpoMinutes}m · {snap.sizeGb} GB
              </td>
              <td class="px-2.5 py-2">
                <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] uppercase {snap.encrypted ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}">
                  {snap.encrypted ? 'AES-256' : 'UNENCRYPTED'}
                </span>
              </td>
              <td class="px-2.5 py-2 text-end">
                <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase {snapshotBadgeClass(snap.status, snap.restoreDrillStatus)}">
                  {snap.restoreDrillStatus} · {snap.status}
                </span>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
{:else if widgetType === 'dns-record-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawRecords = Array.isArray(props['records'])
    ? props['records'].filter(
        (
          r,
        ): r is {
          id: string;
          recordType: 'A' | 'AAAA' | 'CNAME' | 'TXT' | 'MX' | 'CAA';
          name: string;
          target: string;
          ttlSeconds: number;
          proxied?: boolean;
          propagationStatus: 'propagated' | 'pending' | 'mismatch';
        } =>
          Boolean(
            r &&
              typeof r === 'object' &&
              typeof (r as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeDnsRecordSummary(rawRecords)}
  {@const visibleRecords =
    dnsFilter === 'all'
      ? rawRecords
      : rawRecords.filter((r) => r.propagationStatus === dnsFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="dns-record-table"
    data-widget-id={widgetId}
    data-testid="surface-dns-record-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-success">
          {summary.propagatedCount}/{summary.totalRecords} propagated
        </span>
        {#if summary.mismatchCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-destructive">
            {summary.mismatchCount} mismatch
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="DNS propagation filter">
        {#each ['all', 'propagated', 'pending', 'mismatch'] as st (st)}
          <button
            type="button"
            role="tab"
            aria-selected={dnsFilter === st}
            data-testid="surface-dns-filter-{widgetId}-{st}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {dnsFilter === st ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              dnsFilter = st as 'all' | 'propagated' | 'pending' | 'mismatch';
            }}
          >
            {st}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleRecords as rec (rec.id)}
        {@const isSelected = selectedDnsId === rec.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-dns-row-{widgetId}-{rec.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedDnsId = rec.id;
              emitParam(props['param'], rec.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-2">
              <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">{rec.recordType}</code>
              <span class="font-mono text-xs font-medium text-foreground">{rec.name}</span>
              <span class="font-mono text-[11px] text-muted-foreground">{rec.target}</span>
            </div>
            <div class="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
              {#if rec.proxied}
                <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 text-[10px] text-info">PROXIED</span>
              {/if}
              <span class="text-muted-foreground">TTL {rec.ttlSeconds}s</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {dnsPropagationBadgeClass(rec.propagationStatus)}">
                {rec.propagationStatus}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'ab-experiment-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const experimentId = typeof props['experimentId'] === 'string' ? props['experimentId'] : ''}
  {@const metricLabel = typeof props['metricLabel'] === 'string' ? props['metricLabel'] : 'Conversion'}
  {@const pValue = typeof props['pValue'] === 'number' ? props['pValue'] : 1}
  {@const verdict = typeof props['verdict'] === 'string' ? props['verdict'] : 'neutral'}
  {@const rawVariants = Array.isArray(props['variants'])
    ? props['variants'].filter(
        (
          v,
        ): v is {
          id: string;
          name: string;
          isControl?: boolean;
          trafficPercent: number;
          sampleSize: number;
          conversionRatePercent: number;
        } =>
          Boolean(
            v &&
              typeof v === 'object' &&
              typeof (v as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeAbExperimentSummary(rawVariants, pValue)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="ab-experiment-card"
    data-widget-id={widgetId}
    data-testid="surface-ab-experiment-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        {#if experimentId}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{experimentId}</code>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          {metricLabel} · n={summary.totalSampleSize.toLocaleString()}
        </span>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 text-info">
          lift {summary.relativeLiftPercent >= 0 ? '+' : ''}{summary.relativeLiftPercent}% · p={pValue}
        </span>
        <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {verdictBadgeClass(verdict)}">
          {verdict}
        </span>
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-2 p-0">
      {#each rawVariants as variant (variant.id)}
        {@const isSelected = selectedVariantId === variant.id}
        {@const isLeader = summary.bestVariantId === variant.id && !variant.isControl}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-ab-variant-{widgetId}-{variant.id}"
            class="flex w-full flex-col gap-1.5 rounded-[4px] border p-2.5 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedVariantId = variant.id;
              emitParam(props['param'], variant.id);
            }}
          >
            <div class="flex w-full flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <span class="font-medium text-foreground">{variant.name}</span>
                {#if variant.isControl}
                  <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">CONTROL</span>
                {/if}
                {#if isLeader}
                  <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-success">LEADER</span>
                {/if}
              </div>
              <div class="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                <span class="text-muted-foreground">{variant.trafficPercent}% traffic · n={variant.sampleSize}</span>
                <span class="font-semibold text-foreground">{variant.conversionRatePercent}%</span>
              </div>
            </div>
            <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                class="h-full rounded-full {isLeader ? 'bg-success' : 'bg-primary'}"
                style:width="{Math.max(2, Math.min(100, variant.conversionRatePercent))}%"
              ></div>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
