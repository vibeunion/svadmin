<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCosignRekorAttestationSummary,
    computeEnvoyOutlierCircuitSummary,
    computeOpenfgaRebacTupleLagSummary,
    computeVllmSpeculativeDecodeSummary,
    type CosignRekorAttestationCardWidgetProps,
    type EnvoyOutlierCircuitCardWidgetProps,
    type OpenfgaRebacTupleLagCardWidgetProps,
    type VllmSpeculativeDecodeCardWidgetProps,
  } from '../vllm-envoy-cosign-openfga-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedDecoderId = $state('');
  let decoderFilter = $state<'all' | 'degraded' | 'optimal'>('all');
  let selectedClusterId = $state('');
  let clusterFilter = $state<'all' | 'tripped' | 'healthy'>('all');
  let selectedArtifactId = $state('');
  let artifactFilter = $state<'all' | 'unverified' | 'verified'>('all');
  let selectedStoreId = $state('');
  let storeFilter = $state<'all' | 'risky' | 'consistent'>('all');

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

{#if widgetType === 'vllm-speculative-decode-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const decoders = (Array.isArray(props['decoders'])
    ? props['decoders']
    : []) as VllmSpeculativeDecodeCardWidgetProps['decoders']}
  {@const summary = computeVllmSpeculativeDecodeSummary(decoders)}
  {@const visibleDecoders = decoders.filter((d) =>
    decoderFilter === 'all'
      ? true
      : decoderFilter === 'optimal'
        ? d.posture === 'speedup-optimal'
        : d.posture !== 'speedup-optimal',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="vllm-speculative-decode-card"
    data-widget-id={widgetId}
    data-testid="surface-vllm-speculative-decode-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          degraded {summary.degradedDecoderCount}/{summary.decoderCount} · avgAccept {summary.avgAcceptancePct}% · peakSpeedup {summary.peakSpeedupRatio}x
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'degraded', 'optimal'] as const as mode (mode)}
          <button
            type="button"
            data-testid="vllm-spec-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {decoderFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (decoderFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="vllm-spec-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedDecoderId || 'bypass-spec-draft',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleDecoders as dec (dec.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="vllm-spec-item-{dec.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedDecoderId === dec.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedDecoderId = dec.id;
              emitParam(props['param'], dec.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {dec.modelPair}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                accept {dec.acceptancePct}% · speedup {dec.speedupRatio}x · k={dec.draftTokensPerStep}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(dec.posture, 'speedup-optimal', 'draft-divergence-watch')}"
            >
              {dec.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'envoy-outlier-circuit-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const clusters = (Array.isArray(props['clusters'])
    ? props['clusters']
    : []) as EnvoyOutlierCircuitCardWidgetProps['clusters']}
  {@const summary = computeEnvoyOutlierCircuitSummary(clusters)}
  {@const visibleClusters = clusters.filter((c) =>
    clusterFilter === 'all'
      ? true
      : clusterFilter === 'healthy'
        ? c.posture === 'circuit-closed-healthy'
        : c.posture !== 'circuit-closed-healthy',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="envoy-outlier-circuit-card"
    data-widget-id={widgetId}
    data-testid="surface-envoy-outlier-circuit-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          tripped {summary.trippedClusterCount}/{summary.clusterCount} · overflows {summary.totalOverflows} · maxEjected {summary.maxEjectedPct}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'tripped', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            data-testid="envoy-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {clusterFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (clusterFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="envoy-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedClusterId || 'reset-envoy-breaker',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleClusters as cl (cl.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="envoy-item-{cl.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedClusterId === cl.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedClusterId = cl.id;
              emitParam(props['param'], cl.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {cl.clusterName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                ejected {cl.ejectedPct}% · overflow {cl.overflowCount} · pending {cl.pendingRequests}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(cl.posture, 'circuit-closed-healthy', 'outlier-ejection-watch')}"
            >
              {cl.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'cosign-rekor-attestation-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const artifacts = (Array.isArray(props['artifacts'])
    ? props['artifacts']
    : []) as CosignRekorAttestationCardWidgetProps['artifacts']}
  {@const summary = computeCosignRekorAttestationSummary(artifacts)}
  {@const visibleArtifacts = artifacts.filter((a) =>
    artifactFilter === 'all'
      ? true
      : artifactFilter === 'verified'
        ? a.posture === 'rekor-anchored-verified'
        : a.posture !== 'rekor-anchored-verified',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="cosign-rekor-attestation-card"
    data-widget-id={widgetId}
    data-testid="surface-cosign-rekor-attestation-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          unverified {summary.unverifiedArtifactCount}/{summary.artifactCount} · rekor {summary.rekorAnchoredCount} · slsa {summary.slsaProvenanceCount}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'unverified', 'verified'] as const as mode (mode)}
          <button
            type="button"
            data-testid="cosign-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {artifactFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (artifactFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="cosign-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedArtifactId || 'fence-unsigned-digest',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleArtifacts as art (art.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="cosign-item-{art.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedArtifactId === art.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedArtifactId = art.id;
              emitParam(props['param'], art.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {art.artifactDigest}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                sigs {art.verifiedSignatures} · rekor={art.rekorAnchored ? 'yes' : 'no'} · slsa={art.slsaProvenancePresent ? 'yes' : 'no'}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(art.posture, 'rekor-anchored-verified', 'keyless-tlog-delayed-watch')}"
            >
              {art.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'openfga-rebac-tuple-lag-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const stores = (Array.isArray(props['stores'])
    ? props['stores']
    : []) as OpenfgaRebacTupleLagCardWidgetProps['stores']}
  {@const summary = computeOpenfgaRebacTupleLagSummary(stores)}
  {@const visibleStores = stores.filter((s) =>
    storeFilter === 'all'
      ? true
      : storeFilter === 'consistent'
        ? s.posture === 'rebac-graph-consistent'
        : s.posture !== 'rebac-graph-consistent',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="openfga-rebac-tuple-lag-card"
    data-widget-id={widgetId}
    data-testid="surface-openfga-rebac-tuple-lag-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          risky {summary.riskyStoreCount}/{summary.storeCount} · maxDepth {summary.peakGraphDepth} · cycles {summary.totalCycles}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'risky', 'consistent'] as const as mode (mode)}
          <button
            type="button"
            data-testid="openfga-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {storeFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (storeFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="openfga-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedStoreId || 'flush-openfga-cache',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleStores as st (st.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="openfga-item-{st.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedStoreId === st.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedStoreId = st.id;
              emitParam(props['param'], st.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {st.storeModel}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                depth {st.maxGraphDepth} · lag {st.changelogLagMs}ms · cycles {st.cycleCount}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(st.posture, 'rebac-graph-consistent', 'changelog-lag-watch')}"
            >
              {st.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
