<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCephPgScrubSummary,
    computeHarborVulnGateSummary,
    computeOpenbaoPkiRotationSummary,
    computePinotRealtimeLagSummary,
    type CephPlacementGroupScrubCardWidgetProps,
    type HarborArtifactVulnerabilityGateCardWidgetProps,
    type OpenbaoPkiCertRotationCardWidgetProps,
    type PinotRealtimeIngestionLagCardWidgetProps,
  } from '../ceph-pinot-harbor-openbao-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedPoolId = $state('');
  let poolFilter = $state<'all' | 'degraded' | 'clean'>('all');
  let selectedTableId = $state('');
  let tableFilter = $state<'all' | 'lagging' | 'caughtup'>('all');
  let selectedArtifactId = $state('');
  let artifactFilter = $state<'all' | 'blocked' | 'verified'>('all');
  let selectedIssuerId = $state('');
  let issuerFilter = $state<'all' | 'expiring' | 'fresh'>('all');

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

{#if widgetType === 'ceph-placement-group-scrub-card'}
  {@const p = props as unknown as CephPlacementGroupScrubCardWidgetProps}
  {@const pools = Array.isArray(p.pools) ? p.pools : []}
  {@const sum = computeCephPgScrubSummary(pools)}
  {@const visible =
    poolFilter === 'all'
      ? pools
      : poolFilter === 'degraded'
        ? pools.filter(
            (x) =>
              x.posture === 'undersized-degraded-or-inconsistent-risk' ||
              x.degradedObjects > 0 ||
              x.osdNearfullPct >= 85,
          )
        : pools.filter((x) => x.posture === 'active-clean-scrub-current')}
  <section
    data-surface-widget="ceph-placement-group-scrub-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.degradedOrNearfullRiskCount}/{sum.poolCount} · degradedObj {sum.totalDegradedObjects} · nearfull {sum.peakOsdNearfullPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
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
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="ceph-pg-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedPoolId || 'schedule-deep-scrub-reweight')}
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
            data-testid="ceph-pg-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedPoolId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedPoolId = item.id;
              emitParam(p.param, item.poolPlacementGroup);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.poolPlacementGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>deg {item.degradedObjects} · scrub {item.deepScrubAgeHours}h · osd {item.osdNearfullPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'active-clean-scrub-current', 'deep-scrub-lag-or-remap-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'pinot-realtime-ingestion-lag-card'}
  {@const p = props as unknown as PinotRealtimeIngestionLagCardWidgetProps}
  {@const tables = Array.isArray(p.tables) ? p.tables : []}
  {@const sum = computePinotRealtimeLagSummary(tables)}
  {@const visible =
    tableFilter === 'all'
      ? tables
      : tableFilter === 'lagging'
        ? tables.filter(
            (tb) =>
              tb.posture === 'offset-lag-or-paused-consumption-risk' ||
              tb.pausedPartitions > 0 ||
              tb.offsetLagRecords >= 100_000,
          )
        : tables.filter((tb) => tb.posture === 'llc-consuming-segments-caught-up')}
  <section
    data-surface-widget="pinot-realtime-ingestion-lag-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        lagRisk {sum.lagOrPausedRiskCount}/{sum.tableCount} · peakLag {sum.peakOffsetLagRecords} · paused {sum.totalPausedPartitions}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'lagging', 'caughtup'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={tableFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {tableFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (tableFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="pinot-lag-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedTableId || 'resume-llc-realtime-consumption')}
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
            data-testid="pinot-lag-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedTableId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedTableId = item.id;
              emitParam(p.param, item.tablePartitionGroup);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.tablePartitionGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>lag {item.offsetLagRecords} · commit {item.segmentCommitMs}ms · paused {item.pausedPartitions}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'llc-consuming-segments-caught-up', 'segment-commit-queue-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'harbor-artifact-vulnerability-gate-card'}
  {@const p = props as unknown as HarborArtifactVulnerabilityGateCardWidgetProps}
  {@const artifacts = Array.isArray(p.artifacts) ? p.artifacts : []}
  {@const sum = computeHarborVulnGateSummary(artifacts)}
  {@const visible =
    artifactFilter === 'all'
      ? artifacts
      : artifactFilter === 'blocked'
        ? artifacts.filter(
            (a) =>
              a.posture === 'critical-cve-or-unsigned-pull-blocked' ||
              a.criticalCveCount > 0 ||
              !a.cosignSigned,
          )
        : artifacts.filter((a) => a.posture === 'signed-sbom-zero-critical-verified')}
  <section
    data-surface-widget="harbor-artifact-vulnerability-gate-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        blocked {sum.pullBlockedCount}/{sum.artifactCount} · critCve {sum.totalCriticalCves} · unsigned {sum.unsignedCount}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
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
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="harbor-vuln-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedArtifactId || 'quarantine-vulnerable-digest')}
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
            data-testid="harbor-vuln-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedArtifactId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedArtifactId = item.id;
              emitParam(p.param, item.repositoryDigest);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.repositoryDigest}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>crit {item.criticalCveCount} · highFix {item.highFixableCveCount} · signed {item.cosignSigned}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'signed-sbom-zero-critical-verified', 'medium-cve-or-stale-scan-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'openbao-pki-cert-rotation-card'}
  {@const p = props as unknown as OpenbaoPkiCertRotationCardWidgetProps}
  {@const issuers = Array.isArray(p.issuers) ? p.issuers : []}
  {@const sum = computeOpenbaoPkiRotationSummary(issuers)}
  {@const visible =
    issuerFilter === 'all'
      ? issuers
      : issuerFilter === 'expiring'
        ? issuers.filter(
            (iss) =>
              iss.posture === 'ca-expiry-imminent-or-acme-failure-risk' ||
              iss.issuerDaysRemaining <= 14 ||
              iss.failedAcmeRenewals > 0,
          )
        : issuers.filter((iss) => iss.posture === 'ca-chain-and-crl-fresh')}
  <section
    data-surface-widget="openbao-pki-cert-rotation-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.expiryOrRenewalRiskCount}/{sum.issuerCount} · minDays {sum.minIssuerDaysRemaining}d · acmeFail {sum.totalFailedAcmeRenewals}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'expiring', 'fresh'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={issuerFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {issuerFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (issuerFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="openbao-pki-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedIssuerId || 'rotate-intermediate-issuer-crl')}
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
            data-testid="openbao-pki-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedIssuerId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedIssuerId = item.id;
              emitParam(p.param, item.pkiMountIssuer);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.pkiMountIssuer}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>rem {item.issuerDaysRemaining}d · crl {item.crlAgeMinutes}m · acmeFail {item.failedAcmeRenewals}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'ca-chain-and-crl-fresh', 'leaf-expiry-wave-or-crl-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
