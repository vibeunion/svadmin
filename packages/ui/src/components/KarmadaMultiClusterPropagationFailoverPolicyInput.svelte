<script module lang="ts">
  export type KarmadaMultiClusterPropagationFailoverPosture =
    | 'graceful-failover-estimator-stateful-preserved-hardened'
    | 'short-grace-period-or-estimator-disabled-watch'
    | 'immediate-purge-split-brain-or-unpreserved-stateful-risk'
    | 'invalid';

  export interface KarmadaPropagationPolicyPresetOption {
    readonly label: string;
    readonly karmadaPropagationPolicySpec: string;
  }

  export interface KarmadaPropagationPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: KarmadaMultiClusterPropagationFailoverPosture;
    readonly propagationProfile: string;
    readonly purgeMode: 'Gracefully' | 'Never' | 'Immediately';
    readonly gracePeriodSeconds: number;
    readonly preserveResourcesOnDeletion: boolean;
    readonly schedulerEstimatorEnabled: boolean;
    readonly minAvailableClusters: number;
    readonly clusterTaintTolerationSec: number;
    readonly conflictResolutionMode: 'Abort' | 'Overwrite';
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_PURGE_MODES = new Set(['Gracefully', 'Never', 'Immediately']);
  const ALLOWED_CONFLICT_MODES = new Set(['Abort', 'Overwrite']);

  export const DEFAULT_KARMADA_MULTI_CLUSTER_PROPAGATION_FAILOVER_PRESETS: readonly KarmadaPropagationPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Karmada v1.17 Stateful Failover (Purge Gracefully 300s + Preserve On Deletion + Scheduler Estimator + Abort Conflict)',
        karmadaPropagationPolicySpec:
          'propagationProfile=karmada-multicluster-prod; purgeMode=Gracefully; gracePeriodSeconds=300; preserveResourcesOnDeletion=true; schedulerEstimatorEnabled=true; minAvailableClusters=2; clusterTaintTolerationSec=120; conflictResolutionMode=Abort',
      },
      {
        label:
          'Short 45s Failover Grace Period, Estimator Disabled & Overwrite Conflict Watch',
        karmadaPropagationPolicySpec:
          'propagationProfile=karmada-stateless-stage; purgeMode=Gracefully; gracePeriodSeconds=45; preserveResourcesOnDeletion=true; schedulerEstimatorEnabled=false; minAvailableClusters=1; clusterTaintTolerationSec=30; conflictResolutionMode=Overwrite',
      },
      {
        label:
          'Immediate Eviction Purge Split-Brain & Unpreserved Stateful Deletion Data-Loss Risk',
        karmadaPropagationPolicySpec:
          'propagationProfile=karmada-unsafe-failover; purgeMode=Immediately; gracePeriodSeconds=0; preserveResourcesOnDeletion=false; schedulerEstimatorEnabled=false; minAvailableClusters=1; clusterTaintTolerationSec=5; conflictResolutionMode=Overwrite',
      },
    ];

  export function inspectKarmadaMultiClusterPropagationFailoverPolicySpec(
    raw: string | null | undefined,
  ): KarmadaPropagationPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      propagationProfile = '',
    ): KarmadaPropagationPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      propagationProfile,
      purgeMode: 'Gracefully',
      gracePeriodSeconds: 300,
      preserveResourcesOnDeletion: true,
      schedulerEstimatorEnabled: true,
      minAvailableClusters: 2,
      clusterTaintTolerationSec: 120,
      conflictResolutionMode: 'Abort',
      error,
    });

    if (!trimmed) {
      return invalidBase('CNCF Karmada multi-cluster propagation & failover policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('CNCF Karmada policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in CNCF Karmada policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed CNCF Karmada directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,56}$/u.test(key) || !val) {
        return invalidBase(`Invalid CNCF Karmada directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const propagationProfile = kv['propagationProfile'] ?? '';
    const purgeModeRaw = kv['purgeMode'] ?? '';
    const gracePeriodSeconds = Number(kv['gracePeriodSeconds'] ?? NaN);
    const preserveRaw = kv['preserveResourcesOnDeletion'] ?? '';
    const estimatorRaw = kv['schedulerEstimatorEnabled'] ?? '';
    const minAvailableClusters = Number(kv['minAvailableClusters'] ?? NaN);
    const clusterTaintTolerationSec = Number(kv['clusterTaintTolerationSec'] ?? NaN);
    const conflictRaw = kv['conflictResolutionMode'] ?? '';

    const boolsOk =
      (preserveRaw === 'true' || preserveRaw === 'false') &&
      (estimatorRaw === 'true' || estimatorRaw === 'false');

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(propagationProfile) ||
      !ALLOWED_PURGE_MODES.has(purgeModeRaw) ||
      !ALLOWED_CONFLICT_MODES.has(conflictRaw) ||
      !Number.isInteger(gracePeriodSeconds) ||
      gracePeriodSeconds < 0 ||
      gracePeriodSeconds > 7200 ||
      !Number.isInteger(minAvailableClusters) ||
      minAvailableClusters < 1 ||
      minAvailableClusters > 32 ||
      !Number.isInteger(clusterTaintTolerationSec) ||
      clusterTaintTolerationSec < 0 ||
      clusterTaintTolerationSec > 3600 ||
      !boolsOk
    ) {
      return invalidBase(
        'Karmada policy requires valid propagationProfile, purgeMode (Gracefully|Never|Immediately), gracePeriodSeconds [0..7200], minAvailableClusters [1..32], clusterTaintTolerationSec [0..3600], conflictResolutionMode (Abort|Overwrite), and boolean flags.',
        propagationProfile,
      );
    }

    const purgeMode = purgeModeRaw as KarmadaPropagationPolicyInspectResult['purgeMode'];
    const preserveResourcesOnDeletion = preserveRaw === 'true';
    const schedulerEstimatorEnabled = estimatorRaw === 'true';
    const conflictResolutionMode =
      conflictRaw as KarmadaPropagationPolicyInspectResult['conflictResolutionMode'];

    if (
      purgeMode === 'Immediately' ||
      !preserveResourcesOnDeletion ||
      (purgeMode === 'Gracefully' && gracePeriodSeconds < 15) ||
      clusterTaintTolerationSec < 10
    ) {
      return {
        valid: true,
        posture: 'immediate-purge-split-brain-or-unpreserved-stateful-risk',
        propagationProfile,
        purgeMode,
        gracePeriodSeconds,
        preserveResourcesOnDeletion,
        schedulerEstimatorEnabled,
        minAvailableClusters,
        clusterTaintTolerationSec,
        conflictResolutionMode,
      };
    }

    if (
      !schedulerEstimatorEnabled ||
      (purgeMode === 'Gracefully' && gracePeriodSeconds < 120) ||
      minAvailableClusters < 2 ||
      conflictResolutionMode === 'Overwrite'
    ) {
      return {
        valid: true,
        posture: 'short-grace-period-or-estimator-disabled-watch',
        propagationProfile,
        purgeMode,
        gracePeriodSeconds,
        preserveResourcesOnDeletion,
        schedulerEstimatorEnabled,
        minAvailableClusters,
        clusterTaintTolerationSec,
        conflictResolutionMode,
      };
    }

    return {
      valid: true,
      posture: 'graceful-failover-estimator-stateful-preserved-hardened',
      propagationProfile,
      purgeMode,
      gracePeriodSeconds,
      preserveResourcesOnDeletion,
      schedulerEstimatorEnabled,
      minAvailableClusters,
      clusterTaintTolerationSec,
      conflictResolutionMode,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface KarmadaMultiClusterPropagationFailoverPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly KarmadaPropagationPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          karmadaPropagationPolicySpec: string,
          analysis: KarmadaPropagationPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_KARMADA_SPEC =
    'propagationProfile=karmada-multicluster-prod; purgeMode=Gracefully; gracePeriodSeconds=300; preserveResourcesOnDeletion=true; schedulerEstimatorEnabled=true; minAvailableClusters=2; clusterTaintTolerationSec=120; conflictResolutionMode=Abort';

  let {
    id,
    name,
    value = $bindable(DEFAULT_KARMADA_SPEC),
    presets = DEFAULT_KARMADA_MULTI_CLUSTER_PROPAGATION_FAILOVER_PRESETS,
    placeholder = DEFAULT_KARMADA_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: KarmadaMultiClusterPropagationFailoverPolicyInputProps = $props();

  const analysis = $derived(inspectKarmadaMultiClusterPropagationFailoverPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectKarmadaMultiClusterPropagationFailoverPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: KarmadaMultiClusterPropagationFailoverPosture): string {
    if (p === 'graceful-failover-estimator-stateful-preserved-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'short-grace-period-or-estimator-disabled-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: KarmadaMultiClusterPropagationFailoverPosture): string {
    if (p === 'graceful-failover-estimator-stateful-preserved-hardened') {
      return 'KARMADA FAILOVER HARDENED';
    }
    if (p === 'short-grace-period-or-estimator-disabled-watch') {
      return 'GRACE / ESTIMATOR WATCH';
    }
    if (p === 'immediate-purge-split-brain-or-unpreserved-stateful-risk') {
      return 'IMMEDIATE PURGE / SPLIT-BRAIN RISK';
    }
    return 'INVALID KARMADA POLICY';
  }
</script>

<div
  class={cn('svadmin-karmada-propagation-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="KarmadaMultiClusterPropagationFailoverPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-karmada-propagation-policy-input-field"
      value={value}
      {placeholder}
      {readonly}
      {disabled}
      {required}
      aria-invalid={isInvalid ? 'true' : undefined}
      aria-describedby={describedby}
      class={cn(
        'h-8 min-w-60 flex-1 rounded-[2px] border px-2.5 font-mono text-xs text-foreground outline-none transition-colors',
        isInvalid
          ? 'border-destructive bg-destructive/8'
          : 'border-transparent bg-muted/65 hover:bg-muted focus:border-ring focus:bg-card',
        disabled && 'cursor-not-allowed opacity-60',
      )}
      oninput={(e) => applyNext((e.currentTarget as HTMLInputElement).value)}
    />

    <span
      data-testid="svadmin-karmada-propagation-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="CNCF Karmada propagation presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.karmadaPropagationPolicySpec)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  {#if !analysis.valid && analysis.error}
    <p class="m-0 text-xs text-destructive" role="alert">{analysis.error}</p>
  {:else if analysis.valid}
    <p class="m-0 font-mono text-[11px] text-muted-foreground">
      profile={analysis.propagationProfile} · purge={analysis.purgeMode} · grace={analysis.gracePeriodSeconds}s · clusters={analysis.minAvailableClusters}
    </p>
  {/if}
</div>
