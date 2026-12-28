<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCertmanagerRenewalDriftSummary,
    computeEnvoyAigatewayTpmSummary,
    computeIcebergDeleteAmplificationSummary,
    computeKedaHpaThrashSummary,
    type CertmanagerCertificateRenewalDriftCardWidgetProps,
    type EnvoyAigatewayTenantTpmThrottleCardWidgetProps,
    type IcebergManifestDeleteAmplificationCardWidgetProps,
    type KedaScaledobjectHpaThrashCardWidgetProps,
  } from '../certmanager-iceberg-envoy-keda-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedCertId = $state('');
  let certFilter = $state<'all' | 'expiring' | 'healthy'>('all');
  let selectedTableId = $state('');
  let tableFilter = $state<'all' | 'amplified' | 'compacted'>('all');
  let selectedTenantId = $state('');
  let tenantFilter = $state<'all' | 'throttled' | 'balanced'>('all');
  let selectedScalerId = $state('');
  let scalerFilter = $state<'all' | 'flapping' | 'stable'>('all');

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

{#if widgetType === 'certmanager-certificate-renewal-drift-card'}
  {@const p = props as unknown as CertmanagerCertificateRenewalDriftCardWidgetProps}
  {@const certs = Array.isArray(p.certificates) ? p.certificates : []}
  {@const sum = computeCertmanagerRenewalDriftSummary(certs)}
  {@const visible =
    certFilter === 'all'
      ? certs
      : certFilter === 'expiring'
        ? certs.filter(
            (c) =>
              c.posture === 'expiry-imminent-or-acme-order-failed-risk' ||
              c.failedAcmeOrders > 0 ||
              c.hoursUntilExpiry <= 72,
          )
        : certs.filter((c) => c.posture === 'certificate-valid-ari-window-healthy')}
  <section
    data-surface-widget="certmanager-certificate-renewal-drift-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.expiryOrOrderRiskCount}/{sum.certificateCount} · minTTL {sum.minHoursUntilExpiry}h · orderFail {sum.totalFailedAcmeOrders}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'expiring', 'healthy'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={certFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {certFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (certFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="certmanager-renewal-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedCertId || 'trigger-cmctl-renew-certificate')}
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
            data-testid="certmanager-renewal-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedCertId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedCertId = item.id;
              emitParam(p.param, item.namespaceCertificateIssuer);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.namespaceCertificateIssuer}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>ttl {item.hoursUntilExpiry}h · fail {item.failedAcmeOrders} · age {item.renewalAttemptAgeMin}m</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'certificate-valid-ari-window-healthy', 'renewal-window-open-challenge-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'iceberg-manifest-delete-amplification-card'}
  {@const p = props as unknown as IcebergManifestDeleteAmplificationCardWidgetProps}
  {@const tables = Array.isArray(p.tables) ? p.tables : []}
  {@const sum = computeIcebergDeleteAmplificationSummary(tables)}
  {@const visible =
    tableFilter === 'all'
      ? tables
      : tableFilter === 'amplified'
        ? tables.filter(
            (t) =>
              t.posture === 'delete-amplification-or-small-file-storm-risk' ||
              t.equalityDeleteFiles >= 50 ||
              t.smallDataFilesPct >= 45,
          )
        : tables.filter((t) => t.posture === 'compacted-parquet-manifests-clean')}
  <section
    data-surface-widget="iceberg-manifest-delete-amplification-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        ampRisk {sum.amplificationRiskCount}/{sum.tableCount} · eqDeletes {sum.totalEqualityDeleteFiles} · peakSmall {sum.peakSmallDataFilesPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'amplified', 'compacted'] as const as tab (tab)}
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
          data-testid="iceberg-amplification-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedTableId || 'rewrite-data-files-and-manifests')}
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
            data-testid="iceberg-amplification-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedTableId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedTableId = item.id;
              emitParam(p.param, item.catalogNamespaceTable);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.catalogNamespaceTable}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>eqDel {item.equalityDeleteFiles} · small {item.smallDataFilesPct}% · mf {item.manifestListSizeMib}MiB</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'compacted-parquet-manifests-clean', 'mor-delete-files-accumulating-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'envoy-aigateway-tenant-tpm-throttle-card'}
  {@const p = props as unknown as EnvoyAigatewayTenantTpmThrottleCardWidgetProps}
  {@const tenants = Array.isArray(p.tenants) ? p.tenants : []}
  {@const sum = computeEnvoyAigatewayTpmSummary(tenants)}
  {@const visible =
    tenantFilter === 'all'
      ? tenants
      : tenantFilter === 'throttled'
        ? tenants.filter(
            (t) =>
              t.posture === 'tpm-quota-exhausted-429-shedding-risk' ||
              t.throttled429PerMin >= 15 ||
              t.tpmUsedPct >= 90,
          )
        : tenants.filter((t) => t.posture === 'token-bucket-headroom-balanced')}
  <section
    data-surface-widget="envoy-aigateway-tenant-tpm-throttle-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        shedRisk {sum.sheddingRiskCount}/{sum.tenantCount} · peakTPM {sum.peakTpmUsedPct}% · 429s {sum.totalThrottled429PerMin}/m
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'throttled', 'balanced'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={tenantFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {tenantFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (tenantFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="envoy-ai-tpm-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedTenantId || 'enforce-prompt-token-spillover-tier')}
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
            data-testid="envoy-ai-tpm-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedTenantId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedTenantId = item.id;
              emitParam(p.param, item.tenantModelRoute);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.tenantModelRoute}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>tpm {item.tpmUsedPct}% · 429s {item.throttled429PerMin}/m · p:c {item.promptToCompletionRatio}x</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'token-bucket-headroom-balanced', 'burst-credit-depleting-spillover-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'keda-scaledobject-hpa-thrash-card'}
  {@const p = props as unknown as KedaScaledobjectHpaThrashCardWidgetProps}
  {@const scalers = Array.isArray(p.scalers) ? p.scalers : []}
  {@const sum = computeKedaHpaThrashSummary(scalers)}
  {@const visible =
    scalerFilter === 'all'
      ? scalers
      : scalerFilter === 'flapping'
        ? scalers.filter(
            (s) =>
              s.posture === 'replica-flapping-or-scaler-fallback-risk' ||
              s.triggerMetricErrors > 0 ||
              s.scaleEventsLastHour >= 20,
          )
        : scalers.filter((s) => s.posture === 'event-driven-hpa-stabilized-ready')}
  <section
    data-surface-widget="keda-scaledobject-hpa-thrash-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        flapRisk {sum.flappingOrFallbackRiskCount}/{sum.scalerCount} · scaleEv {sum.totalScaleEventsLastHour}/h · metricErr {sum.totalTriggerMetricErrors}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'flapping', 'stable'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={scalerFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {scalerFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (scalerFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="keda-thrash-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedScalerId || 'widen-hpa-stabilization-window-300s')}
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
            data-testid="keda-thrash-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedScalerId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedScalerId = item.id;
              emitParam(p.param, item.scaledObjectTrigger);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.scaledObjectTrigger}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>ev {item.scaleEventsLastHour}/h · err {item.triggerMetricErrors} · cooldown {item.cooldownWindowSec}s</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'event-driven-hpa-stabilized-ready', 'cooldown-window-or-lag-spike-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
