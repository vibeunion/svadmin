<script module lang="ts">
  export type K8sDraDeviceClassGpuPartitionPosture =
    | 'k8s-dra-deviceclass-exactcount-isolated-hardened'
    | 'mps-or-timeslicing-memory-overcommit-or-long-bind-watch'
    | 'legacy-deviceplugin-conflict-adminaccess-or-all-mode-starvation-risk'
    | 'invalid';

  export interface K8sDraDeviceClassPresetOption {
    readonly label: string;
    readonly draPolicySpec: string;
  }

  export interface K8sDraDeviceClassInspectResult {
    readonly valid: boolean;
    readonly posture: K8sDraDeviceClassGpuPartitionPosture;
    readonly deviceClassProfile: string;
    readonly allocationMode: 'ExactCount' | 'All';
    readonly sharingStrategy: 'None' | 'TimeSlicing' | 'MPS';
    readonly mpsActiveThreadPct: number;
    readonly bindingTimeoutSec: number;
    readonly adminAccess: boolean;
    readonly disableLegacyDevicePluginCoexistence: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_ALLOCATION_MODES = new Set(['ExactCount', 'All']);
  const ALLOWED_SHARING_STRATEGIES = new Set(['None', 'TimeSlicing', 'MPS']);

  export const DEFAULT_K8S_DRA_DEVICE_CLASS_GPU_PARTITION_PRESETS: readonly K8sDraDeviceClassPresetOption[] =
    [
      {
        label: 'Hardened K8s DRA DeviceClass (ExactCount + Isolated MIG/GPU + 60s Bind Timeout + Legacy Plugin Disabled)',
        draPolicySpec:
          'deviceClassProfile=gpu-nvidia-h200-dra-prod; allocationMode=ExactCount; sharingStrategy=None; mpsActiveThreadPct=100; bindingTimeoutSec=60; adminAccess=false; disableLegacyDevicePluginCoexistence=true',
      },
      {
        label: 'MPS / TimeSlicing Shared Compute Without Memory Isolation or 300s Bind Timeout Watch',
        draPolicySpec:
          'deviceClassProfile=gpu-nvidia-l40s-mps-stage; allocationMode=ExactCount; sharingStrategy=MPS; mpsActiveThreadPct=50; bindingTimeoutSec=300; adminAccess=false; disableLegacyDevicePluginCoexistence=true',
      },
      {
        label: 'Legacy GPU DevicePlugin Coexistence, Unscoped adminAccess & All-Mode Starvation Risk',
        draPolicySpec:
          'deviceClassProfile=gpu-nvidia-legacy-unsafe; allocationMode=All; sharingStrategy=TimeSlicing; mpsActiveThreadPct=100; bindingTimeoutSec=600; adminAccess=true; disableLegacyDevicePluginCoexistence=false',
      },
    ];

  export function inspectK8sDraDeviceClassGpuPartitionPolicySpec(
    raw: string | null | undefined,
  ): K8sDraDeviceClassInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      deviceClassProfile = '',
    ): K8sDraDeviceClassInspectResult => ({
      valid: false,
      posture: 'invalid',
      deviceClassProfile,
      allocationMode: 'ExactCount',
      sharingStrategy: 'None',
      mpsActiveThreadPct: 100,
      bindingTimeoutSec: 60,
      adminAccess: false,
      disableLegacyDevicePluginCoexistence: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Kubernetes DRA DeviceClass & GPU partitioning policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Kubernetes DRA policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Kubernetes DRA policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed DRA directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(`Invalid DRA directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const deviceClassProfile = kv['deviceClassProfile'] ?? '';
    const allocRaw = kv['allocationMode'] ?? '';
    const sharingRaw = kv['sharingStrategy'] ?? '';
    const mpsPct = Number(kv['mpsActiveThreadPct'] ?? NaN);
    const bindSec = Number(kv['bindingTimeoutSec'] ?? NaN);
    const adminRaw = kv['adminAccess'] ?? '';
    const disablePluginRaw = kv['disableLegacyDevicePluginCoexistence'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(deviceClassProfile) ||
      !ALLOWED_ALLOCATION_MODES.has(allocRaw) ||
      !ALLOWED_SHARING_STRATEGIES.has(sharingRaw) ||
      !Number.isInteger(mpsPct) ||
      mpsPct < 10 ||
      mpsPct > 100 ||
      !Number.isInteger(bindSec) ||
      bindSec < 15 ||
      bindSec > 600 ||
      (adminRaw !== 'true' && adminRaw !== 'false') ||
      (disablePluginRaw !== 'true' && disablePluginRaw !== 'false')
    ) {
      return invalidBase(
        'Kubernetes DRA policy requires valid deviceClassProfile, allocationMode (ExactCount|All), sharingStrategy (None|TimeSlicing|MPS), mpsActiveThreadPct [10..100], bindingTimeoutSec [15..600], and boolean flags.',
        deviceClassProfile,
      );
    }

    const allocationMode = allocRaw as K8sDraDeviceClassInspectResult['allocationMode'];
    const sharingStrategy = sharingRaw as K8sDraDeviceClassInspectResult['sharingStrategy'];
    const adminAccess = adminRaw === 'true';
    const disableLegacyDevicePluginCoexistence = disablePluginRaw === 'true';

    if (
      !disableLegacyDevicePluginCoexistence ||
      adminAccess ||
      (allocationMode === 'All' && sharingStrategy !== 'None')
    ) {
      return {
        valid: true,
        posture: 'legacy-deviceplugin-conflict-adminaccess-or-all-mode-starvation-risk',
        deviceClassProfile,
        allocationMode,
        sharingStrategy,
        mpsActiveThreadPct: mpsPct,
        bindingTimeoutSec: bindSec,
        adminAccess,
        disableLegacyDevicePluginCoexistence,
      };
    }

    if (sharingStrategy !== 'None' || allocationMode === 'All' || bindSec > 180) {
      return {
        valid: true,
        posture: 'mps-or-timeslicing-memory-overcommit-or-long-bind-watch',
        deviceClassProfile,
        allocationMode,
        sharingStrategy,
        mpsActiveThreadPct: mpsPct,
        bindingTimeoutSec: bindSec,
        adminAccess,
        disableLegacyDevicePluginCoexistence,
      };
    }

    return {
      valid: true,
      posture: 'k8s-dra-deviceclass-exactcount-isolated-hardened',
      deviceClassProfile,
      allocationMode,
      sharingStrategy,
      mpsActiveThreadPct: mpsPct,
      bindingTimeoutSec: bindSec,
      adminAccess,
      disableLegacyDevicePluginCoexistence,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface K8sDraDeviceClassGpuPartitionPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly K8sDraDeviceClassPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((draPolicySpec: string, analysis: K8sDraDeviceClassInspectResult) => void)
      | undefined;
  }

  const DEFAULT_DRA_SPEC =
    'deviceClassProfile=gpu-nvidia-h200-dra-prod; allocationMode=ExactCount; sharingStrategy=None; mpsActiveThreadPct=100; bindingTimeoutSec=60; adminAccess=false; disableLegacyDevicePluginCoexistence=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_DRA_SPEC),
    presets = DEFAULT_K8S_DRA_DEVICE_CLASS_GPU_PARTITION_PRESETS,
    placeholder = DEFAULT_DRA_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: K8sDraDeviceClassGpuPartitionPolicyInputProps = $props();

  const analysis = $derived(inspectK8sDraDeviceClassGpuPartitionPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectK8sDraDeviceClassGpuPartitionPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: K8sDraDeviceClassGpuPartitionPosture): string {
    if (p === 'k8s-dra-deviceclass-exactcount-isolated-hardened') return 'bg-success/15 text-success';
    if (p === 'mps-or-timeslicing-memory-overcommit-or-long-bind-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: K8sDraDeviceClassGpuPartitionPosture): string {
    if (p === 'k8s-dra-deviceclass-exactcount-isolated-hardened') return 'K8S DRA HARDENED';
    if (p === 'mps-or-timeslicing-memory-overcommit-or-long-bind-watch') return 'MPS / BIND WATCH';
    if (p === 'legacy-deviceplugin-conflict-adminaccess-or-all-mode-starvation-risk') return 'DRA PLUGIN / ADMIN RISK';
    return 'INVALID DRA SPEC';
  }
</script>

<div
  class={cn('svadmin-k8s-dra-deviceclass-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="K8sDraDeviceClassGpuPartitionPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-k8s-dra-deviceclass-input-field"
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
      data-testid="svadmin-k8s-dra-deviceclass-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Kubernetes DRA DeviceClass presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.draPolicySpec)}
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
      class={analysis.deviceClassProfile} · mode={analysis.allocationMode} · share={analysis.sharingStrategy} · bind={analysis.bindingTimeoutSec}s
    </p>
  {/if}
</div>
