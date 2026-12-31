<script module lang="ts">
  export type FluxOciVerifyDriftRemediationPosture =
    | 'oci-cosign-pinned-drift-remediation-cve2026-47680-hardened'
    | 'keyless-unpinned-root-warn-drift-or-high-concurrency-watch'
    | 'unverified-oci-unprotected-prune-force-or-cve2026-47680-risk'
    | 'invalid';

  export interface FluxOciVerifyPolicyPresetOption {
    readonly label: string;
    readonly fluxOciVerifyPolicySpec: string;
  }

  export interface FluxOciVerifyPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: FluxOciVerifyDriftRemediationPosture;
    readonly reconciliationProfile: string;
    readonly ociVerifyProvider: 'cosign' | 'notation' | 'none';
    readonly trustedRootPinned: boolean;
    readonly pruneEnabled: boolean;
    readonly statefulPruneDisabledAnnotation: boolean;
    readonly forceRecreateEnabled: boolean;
    readonly helmDriftDetectionMode: 'enabled' | 'warn' | 'disabled';
    readonly upgradeRemediationRetries: number;
    readonly kustomizeConcurrentWorkers: number;
    readonly sourceControllerCve202647680Patched: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_PROVIDERS = new Set(['cosign', 'notation', 'none']);
  const ALLOWED_DRIFT_MODES = new Set(['enabled', 'warn', 'disabled']);

  export const DEFAULT_FLUX_OCI_VERIFY_DRIFT_REMEDIATION_PRESETS: readonly FluxOciVerifyPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Flux v2.8+ OCI Cosign Pinned Root (Prune Safe + Force Off + Drift Enabled + 3 Retries + CVE-2026-47680 Patched)',
        fluxOciVerifyPolicySpec:
          'reconciliationProfile=flux-prod-clusters; ociVerifyProvider=cosign; trustedRootPinned=true; pruneEnabled=true; statefulPruneDisabledAnnotation=true; forceRecreateEnabled=false; helmDriftDetectionMode=enabled; upgradeRemediationRetries=3; kustomizeConcurrentWorkers=8; sourceControllerCve202647680Patched=true',
      },
      {
        label:
          'Keyless Unpinned Sigstore Root, Warn-Only Helm Drift & 16-Worker Concurrency Watch',
        fluxOciVerifyPolicySpec:
          'reconciliationProfile=flux-staging-apps; ociVerifyProvider=cosign; trustedRootPinned=false; pruneEnabled=true; statefulPruneDisabledAnnotation=true; forceRecreateEnabled=false; helmDriftDetectionMode=warn; upgradeRemediationRetries=1; kustomizeConcurrentWorkers=16; sourceControllerCve202647680Patched=true',
      },
      {
        label:
          'Unverified OCI Artifact, Global Force Recreate, Unprotected Stateful Prune & CVE-2026-47680 Exposure Risk',
        fluxOciVerifyPolicySpec:
          'reconciliationProfile=flux-legacy-unsafe; ociVerifyProvider=none; trustedRootPinned=false; pruneEnabled=true; statefulPruneDisabledAnnotation=false; forceRecreateEnabled=true; helmDriftDetectionMode=disabled; upgradeRemediationRetries=0; kustomizeConcurrentWorkers=24; sourceControllerCve202647680Patched=false',
      },
    ];

  export function inspectFluxOciVerifyDriftRemediationPolicySpec(
    raw: string | null | undefined,
  ): FluxOciVerifyPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      reconciliationProfile = '',
    ): FluxOciVerifyPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      reconciliationProfile,
      ociVerifyProvider: 'cosign',
      trustedRootPinned: true,
      pruneEnabled: true,
      statefulPruneDisabledAnnotation: true,
      forceRecreateEnabled: false,
      helmDriftDetectionMode: 'enabled',
      upgradeRemediationRetries: 3,
      kustomizeConcurrentWorkers: 8,
      sourceControllerCve202647680Patched: true,
      error,
    });

    if (!trimmed) {
      return invalidBase('Flux CD OCI verification & drift remediation policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Flux CD policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Flux CD policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Flux CD directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,56}$/u.test(key) || !val) {
        return invalidBase(`Invalid Flux CD directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const reconciliationProfile = kv['reconciliationProfile'] ?? '';
    const providerRaw = kv['ociVerifyProvider'] ?? '';
    const rootRaw = kv['trustedRootPinned'] ?? '';
    const pruneRaw = kv['pruneEnabled'] ?? '';
    const statefulSafeRaw = kv['statefulPruneDisabledAnnotation'] ?? '';
    const forceRaw = kv['forceRecreateEnabled'] ?? '';
    const driftRaw = kv['helmDriftDetectionMode'] ?? '';
    const upgradeRemediationRetries = Number(kv['upgradeRemediationRetries'] ?? NaN);
    const kustomizeConcurrentWorkers = Number(kv['kustomizeConcurrentWorkers'] ?? NaN);
    const cveRaw = kv['sourceControllerCve202647680Patched'] ?? '';

    const boolsOk =
      (rootRaw === 'true' || rootRaw === 'false') &&
      (pruneRaw === 'true' || pruneRaw === 'false') &&
      (statefulSafeRaw === 'true' || statefulSafeRaw === 'false') &&
      (forceRaw === 'true' || forceRaw === 'false') &&
      (cveRaw === 'true' || cveRaw === 'false');

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(reconciliationProfile) ||
      !ALLOWED_PROVIDERS.has(providerRaw) ||
      !ALLOWED_DRIFT_MODES.has(driftRaw) ||
      !Number.isInteger(upgradeRemediationRetries) ||
      upgradeRemediationRetries < -1 ||
      upgradeRemediationRetries > 10 ||
      !Number.isInteger(kustomizeConcurrentWorkers) ||
      kustomizeConcurrentWorkers < 1 ||
      kustomizeConcurrentWorkers > 64 ||
      !boolsOk
    ) {
      return invalidBase(
        'Flux CD policy requires valid reconciliationProfile, ociVerifyProvider (cosign|notation|none), helmDriftDetectionMode (enabled|warn|disabled), upgradeRemediationRetries [-1..10], kustomizeConcurrentWorkers [1..64], and boolean safety flags.',
        reconciliationProfile,
      );
    }

    const ociVerifyProvider = providerRaw as FluxOciVerifyPolicyInspectResult['ociVerifyProvider'];
    const helmDriftDetectionMode = driftRaw as FluxOciVerifyPolicyInspectResult['helmDriftDetectionMode'];
    const trustedRootPinned = rootRaw === 'true';
    const pruneEnabled = pruneRaw === 'true';
    const statefulPruneDisabledAnnotation = statefulSafeRaw === 'true';
    const forceRecreateEnabled = forceRaw === 'true';
    const sourceControllerCve202647680Patched = cveRaw === 'true';

    if (
      ociVerifyProvider === 'none' ||
      forceRecreateEnabled ||
      (pruneEnabled && !statefulPruneDisabledAnnotation) ||
      !sourceControllerCve202647680Patched ||
      kustomizeConcurrentWorkers >= 20 ||
      upgradeRemediationRetries === 0
    ) {
      return {
        valid: true,
        posture: 'unverified-oci-unprotected-prune-force-or-cve2026-47680-risk',
        reconciliationProfile,
        ociVerifyProvider,
        trustedRootPinned,
        pruneEnabled,
        statefulPruneDisabledAnnotation,
        forceRecreateEnabled,
        helmDriftDetectionMode,
        upgradeRemediationRetries,
        kustomizeConcurrentWorkers,
        sourceControllerCve202647680Patched,
      };
    }

    if (
      !trustedRootPinned ||
      helmDriftDetectionMode !== 'enabled' ||
      upgradeRemediationRetries < 2 ||
      upgradeRemediationRetries === -1 ||
      kustomizeConcurrentWorkers > 12
    ) {
      return {
        valid: true,
        posture: 'keyless-unpinned-root-warn-drift-or-high-concurrency-watch',
        reconciliationProfile,
        ociVerifyProvider,
        trustedRootPinned,
        pruneEnabled,
        statefulPruneDisabledAnnotation,
        forceRecreateEnabled,
        helmDriftDetectionMode,
        upgradeRemediationRetries,
        kustomizeConcurrentWorkers,
        sourceControllerCve202647680Patched,
      };
    }

    return {
      valid: true,
      posture: 'oci-cosign-pinned-drift-remediation-cve2026-47680-hardened',
      reconciliationProfile,
      ociVerifyProvider,
      trustedRootPinned,
      pruneEnabled,
      statefulPruneDisabledAnnotation,
      forceRecreateEnabled,
      helmDriftDetectionMode,
      upgradeRemediationRetries,
      kustomizeConcurrentWorkers,
      sourceControllerCve202647680Patched,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface FluxOciVerifyDriftRemediationPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly FluxOciVerifyPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((fluxOciVerifyPolicySpec: string, analysis: FluxOciVerifyPolicyInspectResult) => void)
      | undefined;
  }

  const DEFAULT_FLUX_SPEC =
    'reconciliationProfile=flux-prod-clusters; ociVerifyProvider=cosign; trustedRootPinned=true; pruneEnabled=true; statefulPruneDisabledAnnotation=true; forceRecreateEnabled=false; helmDriftDetectionMode=enabled; upgradeRemediationRetries=3; kustomizeConcurrentWorkers=8; sourceControllerCve202647680Patched=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_FLUX_SPEC),
    presets = DEFAULT_FLUX_OCI_VERIFY_DRIFT_REMEDIATION_PRESETS,
    placeholder = DEFAULT_FLUX_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: FluxOciVerifyDriftRemediationPolicyInputProps = $props();

  const analysis = $derived(inspectFluxOciVerifyDriftRemediationPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectFluxOciVerifyDriftRemediationPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: FluxOciVerifyDriftRemediationPosture): string {
    if (p === 'oci-cosign-pinned-drift-remediation-cve2026-47680-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'keyless-unpinned-root-warn-drift-or-high-concurrency-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: FluxOciVerifyDriftRemediationPosture): string {
    if (p === 'oci-cosign-pinned-drift-remediation-cve2026-47680-hardened') {
      return 'FLUX OCI + DRIFT HARDENED';
    }
    if (p === 'keyless-unpinned-root-warn-drift-or-high-concurrency-watch') {
      return 'ROOT / DRIFT / WORKER WATCH';
    }
    if (p === 'unverified-oci-unprotected-prune-force-or-cve2026-47680-risk') {
      return 'OCI / PRUNE / FORCE RISK';
    }
    return 'INVALID FLUX POLICY';
  }
</script>

<div
  class={cn('svadmin-flux-oci-verify-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="FluxOciVerifyDriftRemediationPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-flux-oci-verify-policy-input-field"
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
      data-testid="svadmin-flux-oci-verify-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Flux CD OCI policy presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.fluxOciVerifyPolicySpec)}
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
      profile={analysis.reconciliationProfile} · verify={analysis.ociVerifyProvider} · drift={analysis.helmDriftDetectionMode} · workers={analysis.kustomizeConcurrentWorkers}
    </p>
  {/if}
</div>
