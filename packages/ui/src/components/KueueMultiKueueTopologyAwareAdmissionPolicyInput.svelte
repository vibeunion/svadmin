<script module lang="ts">
  export type KueueMultiKueueTopologyAwareAdmissionPosture =
    | 'multikueue-incremental-secret-tas-rbac-hardened'
    | 'all-at-once-quota-oversubscription-or-recovery-timeout-watch'
    | 'unvalidated-kubeconfig-path-tas-deadlock-or-cve2026-10840-risk'
    | 'invalid';

  export interface KueueMultiKueuePolicyPresetOption {
    readonly label: string;
    readonly kueueMultiKueuePolicySpec: string;
  }

  export interface KueueMultiKueuePolicyInspectResult {
    readonly valid: boolean;
    readonly posture: KueueMultiKueueTopologyAwareAdmissionPosture;
    readonly clusterQueueProfile: string;
    readonly dispatcherMode: 'Incremental' | 'AllAtOnce';
    readonly incrementalStepSize: number;
    readonly kubeConfigLocationType: 'Secret' | 'ClusterProfile' | 'Path';
    readonly kubeConfigPathValidation: boolean;
    readonly managerWorkerQuotaParityRatio: number;
    readonly tasFailedNodeReplacementEnabled: boolean;
    readonly recoveryTimeoutSec: number;
    readonly cve202610840RbacHardened: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_DISPATCHERS = new Set(['Incremental', 'AllAtOnce']);
  const ALLOWED_LOCATION_TYPES = new Set(['Secret', 'ClusterProfile', 'Path']);

  export const DEFAULT_KUEUE_MULTIKUEUE_TOPOLOGY_AWARE_ADMISSION_PRESETS: readonly KueueMultiKueuePolicyPresetOption[] =
    [
      {
        label:
          'Hardened Kueue v0.18+ MultiKueue (Incremental step=3 + Secret KubeConfig + 1.0x Quota + TAS 180s Recovery + CVE-2026-10840 RBAC)',
        kueueMultiKueuePolicySpec:
          'clusterQueueProfile=mk-gpu-train-prod; dispatcherMode=Incremental; incrementalStepSize=3; kubeConfigLocationType=Secret; kubeConfigPathValidation=true; managerWorkerQuotaParityRatio=1.0; tasFailedNodeReplacementEnabled=true; recoveryTimeoutSec=180; cve202610840RbacHardened=true',
      },
      {
        label:
          'AllAtOnce Dispatcher, 1.25x Manager Quota Oversubscription & 900s TAS Recovery Watch',
        kueueMultiKueuePolicySpec:
          'clusterQueueProfile=mk-batch-stage; dispatcherMode=AllAtOnce; incrementalStepSize=5; kubeConfigLocationType=ClusterProfile; kubeConfigPathValidation=true; managerWorkerQuotaParityRatio=1.25; tasFailedNodeReplacementEnabled=true; recoveryTimeoutSec=900; cve202610840RbacHardened=true',
      },
      {
        label:
          'Unvalidated KubeConfig Path, TAS 0s Recovery Deadlock & CVE-2026-10840 RBAC Exposure Risk',
        kueueMultiKueuePolicySpec:
          'clusterQueueProfile=mk-legacy-unsafe; dispatcherMode=AllAtOnce; incrementalStepSize=12; kubeConfigLocationType=Path; kubeConfigPathValidation=false; managerWorkerQuotaParityRatio=2.0; tasFailedNodeReplacementEnabled=true; recoveryTimeoutSec=0; cve202610840RbacHardened=false',
      },
    ];

  export function inspectKueueMultiKueueTopologyAwareAdmissionPolicySpec(
    raw: string | null | undefined,
  ): KueueMultiKueuePolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      clusterQueueProfile = '',
    ): KueueMultiKueuePolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      clusterQueueProfile,
      dispatcherMode: 'Incremental',
      incrementalStepSize: 3,
      kubeConfigLocationType: 'Secret',
      kubeConfigPathValidation: true,
      managerWorkerQuotaParityRatio: 1.0,
      tasFailedNodeReplacementEnabled: true,
      recoveryTimeoutSec: 180,
      cve202610840RbacHardened: true,
      error,
    });
    if (!trimmed) {
      return invalidBase(
        'Kueue MultiKueue & Topology-Aware Scheduling policy spec cannot be empty.',
      );
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'Kueue MultiKueue policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Kueue MultiKueue policy spec.`,
        );
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(
          `Malformed Kueue MultiKueue directive "${clause}"; expected key=value.`,
        );
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(
          `Invalid Kueue MultiKueue directive key or empty value in "${clause}".`,
        );
      }
      kv[key] = val;
    }

    const clusterQueueProfile = kv['clusterQueueProfile'] ?? '';
    const dispatcherRaw = kv['dispatcherMode'] ?? '';
    const incrementalStepSize = Number(kv['incrementalStepSize'] ?? NaN);
    const locationRaw = kv['kubeConfigLocationType'] ?? '';
    const pathValRaw = kv['kubeConfigPathValidation'] ?? '';
    const managerWorkerQuotaParityRatio = Number(
      kv['managerWorkerQuotaParityRatio'] ?? NaN,
    );
    const tasRaw = kv['tasFailedNodeReplacementEnabled'] ?? '';
    const recoveryTimeoutSec = Number(kv['recoveryTimeoutSec'] ?? NaN);
    const rbacRaw = kv['cve202610840RbacHardened'] ?? '';

    const booleansOk =
      (pathValRaw === 'true' || pathValRaw === 'false') &&
      (tasRaw === 'true' || tasRaw === 'false') &&
      (rbacRaw === 'true' || rbacRaw === 'false');

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(clusterQueueProfile) ||
      !ALLOWED_DISPATCHERS.has(dispatcherRaw) ||
      !Number.isInteger(incrementalStepSize) ||
      incrementalStepSize < 1 ||
      incrementalStepSize > 16 ||
      !ALLOWED_LOCATION_TYPES.has(locationRaw) ||
      !Number.isFinite(managerWorkerQuotaParityRatio) ||
      managerWorkerQuotaParityRatio < 0.5 ||
      managerWorkerQuotaParityRatio > 3.0 ||
      !Number.isInteger(recoveryTimeoutSec) ||
      recoveryTimeoutSec < 0 ||
      recoveryTimeoutSec > 3600 ||
      !booleansOk
    ) {
      return invalidBase(
        'Kueue MultiKueue policy requires valid clusterQueueProfile, dispatcherMode (Incremental|AllAtOnce), incrementalStepSize [1..16], kubeConfigLocationType (Secret|ClusterProfile|Path), managerWorkerQuotaParityRatio [0.5..3.0], recoveryTimeoutSec [0..3600], and boolean safety flags.',
        clusterQueueProfile,
      );
    }

    const dispatcherMode =
      dispatcherRaw as KueueMultiKueuePolicyInspectResult['dispatcherMode'];
    const kubeConfigLocationType =
      locationRaw as KueueMultiKueuePolicyInspectResult['kubeConfigLocationType'];
    const kubeConfigPathValidation = pathValRaw === 'true';
    const tasFailedNodeReplacementEnabled = tasRaw === 'true';
    const cve202610840RbacHardened = rbacRaw === 'true';

    if (
      (kubeConfigLocationType === 'Path' && !kubeConfigPathValidation) ||
      (tasFailedNodeReplacementEnabled && recoveryTimeoutSec === 0) ||
      !cve202610840RbacHardened ||
      managerWorkerQuotaParityRatio > 1.5
    ) {
      return {
        valid: true,
        posture:
          'unvalidated-kubeconfig-path-tas-deadlock-or-cve2026-10840-risk',
        clusterQueueProfile,
        dispatcherMode,
        incrementalStepSize,
        kubeConfigLocationType,
        kubeConfigPathValidation,
        managerWorkerQuotaParityRatio,
        tasFailedNodeReplacementEnabled,
        recoveryTimeoutSec,
        cve202610840RbacHardened,
      };
    }

    if (
      dispatcherMode === 'AllAtOnce' ||
      incrementalStepSize > 5 ||
      managerWorkerQuotaParityRatio > 1.1 ||
      recoveryTimeoutSec > 600 ||
      kubeConfigLocationType === 'Path' ||
      !tasFailedNodeReplacementEnabled
    ) {
      return {
        valid: true,
        posture: 'all-at-once-quota-oversubscription-or-recovery-timeout-watch',
        clusterQueueProfile,
        dispatcherMode,
        incrementalStepSize,
        kubeConfigLocationType,
        kubeConfigPathValidation,
        managerWorkerQuotaParityRatio,
        tasFailedNodeReplacementEnabled,
        recoveryTimeoutSec,
        cve202610840RbacHardened,
      };
    }

    return {
      valid: true,
      posture: 'multikueue-incremental-secret-tas-rbac-hardened',
      clusterQueueProfile,
      dispatcherMode,
      incrementalStepSize,
      kubeConfigLocationType,
      kubeConfigPathValidation,
      managerWorkerQuotaParityRatio,
      tasFailedNodeReplacementEnabled,
      recoveryTimeoutSec,
      cve202610840RbacHardened,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface KueueMultiKueueTopologyAwareAdmissionPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly KueueMultiKueuePolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          kueueMultiKueuePolicySpec: string,
          analysis: KueueMultiKueuePolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_KUEUE_SPEC =
    'clusterQueueProfile=mk-gpu-train-prod; dispatcherMode=Incremental; incrementalStepSize=3; kubeConfigLocationType=Secret; kubeConfigPathValidation=true; managerWorkerQuotaParityRatio=1.0; tasFailedNodeReplacementEnabled=true; recoveryTimeoutSec=180; cve202610840RbacHardened=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_KUEUE_SPEC),
    presets = DEFAULT_KUEUE_MULTIKUEUE_TOPOLOGY_AWARE_ADMISSION_PRESETS,
    placeholder = DEFAULT_KUEUE_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: KueueMultiKueueTopologyAwareAdmissionPolicyInputProps = $props();

  const analysis = $derived(
    inspectKueueMultiKueueTopologyAwareAdmissionPolicySpec(value),
  );
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(
      nextRaw,
      inspectKueueMultiKueueTopologyAwareAdmissionPolicySpec(nextRaw),
    );
  }

  function postureBadgeClass(
    p: KueueMultiKueueTopologyAwareAdmissionPosture,
  ): string {
    if (p === 'multikueue-incremental-secret-tas-rbac-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'all-at-once-quota-oversubscription-or-recovery-timeout-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(
    p: KueueMultiKueueTopologyAwareAdmissionPosture,
  ): string {
    if (p === 'multikueue-incremental-secret-tas-rbac-hardened') {
      return 'MULTIKUEUE + TAS HARDENED';
    }
    if (p === 'all-at-once-quota-oversubscription-or-recovery-timeout-watch') {
      return 'DISPATCH / QUOTA WATCH';
    }
    if (
      p === 'unvalidated-kubeconfig-path-tas-deadlock-or-cve2026-10840-risk'
    ) {
      return 'PATH / TAS / RBAC RISK';
    }
    return 'INVALID MULTIKUEUE SPEC';
  }
</script>

<div
  class={cn('svadmin-kueue-multikueue-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="KueueMultiKueueTopologyAwareAdmissionPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-kueue-multikueue-policy-input-field"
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
      data-testid="svadmin-kueue-multikueue-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Kueue MultiKueue policy presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.kueueMultiKueuePolicySpec)}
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
      queue={analysis.clusterQueueProfile} · dispatcher={analysis.dispatcherMode}({analysis.incrementalStepSize}) · kubeConfig={analysis.kubeConfigLocationType} · recovery={analysis.recoveryTimeoutSec}s
    </p>
  {/if}
</div>
