<script module lang="ts">
  export type FluidDatasetTieredCacheFuseRecoveryPosture =
    | 'fluid-tieredstore-fuse-recovery-shm-bounded-hardened'
    | 'ondemand-fuse-clean-or-tight-watermark-eviction-watch'
    | 'shm-oom-headroom-breach-or-disabled-fuse-recovery-risk'
    | 'invalid';

  export interface FluidDatasetPolicyPresetOption {
    readonly label: string;
    readonly fluidDatasetPolicySpec: string;
  }

  export interface FluidDatasetPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: FluidDatasetTieredCacheFuseRecoveryPosture;
    readonly datasetRuntimeProfile: string;
    readonly tieredStoreHierarchy: 'MEM>SSD' | 'MEM>SSD>HDD' | 'SSD>HDD' | 'SSD';
    readonly memQuotaGiB: number;
    readonly podMemoryLimitGiB: number;
    readonly watermarkLow: number;
    readonly watermarkHigh: number;
    readonly fuseCleanPolicy: 'OnRuntimeDeleted' | 'OnDemand' | 'OnFuseChanged';
    readonly csiFuseRecoveryEnabled: boolean;
    readonly serverfulFuseInjectEnabled: boolean;
    readonly mountPropagationMode: 'HostToContainer' | 'None';
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_FLUID_DATASET_TIERED_CACHE_FUSE_RECOVERY_PRESETS: readonly FluidDatasetPolicyPresetOption[] =
    [
      {
        label:
          'Hardened CNCF Fluid v1.0.8 Alluxio/Jindo MEM>SSD TieredStore (32/48 GiB /dev/shm Safe + 0.70/0.92 Watermarks + CSI FuseRecovery HostToContainer)',
        fluidDatasetPolicySpec:
          'datasetRuntimeProfile=llm_weights_s3_alluxio; tieredStoreHierarchy=MEM>SSD; memQuotaGiB=32; podMemoryLimitGiB=48; watermarkLow=0.7; watermarkHigh=0.92; fuseCleanPolicy=OnRuntimeDeleted; csiFuseRecoveryEnabled=true; serverfulFuseInjectEnabled=true; mountPropagationMode=HostToContainer',
      },
      {
        label:
          'OnDemand FUSE Clean & Narrow Eviction Watermark Band Thrashing Watch',
        fluidDatasetPolicySpec:
          'datasetRuntimeProfile=feature_parquet_jindo; tieredStoreHierarchy=MEM>SSD>HDD; memQuotaGiB=24; podMemoryLimitGiB=32; watermarkLow=0.86; watermarkHigh=0.94; fuseCleanPolicy=OnDemand; csiFuseRecoveryEnabled=true; serverfulFuseInjectEnabled=true; mountPropagationMode=HostToContainer',
      },
      {
        label:
          'Unsafe /dev/shm MEM Quota Near Pod Limit OOM & Disabled FUSE CSI Self-Healing Risk',
        fluidDatasetPolicySpec:
          'datasetRuntimeProfile=unbounded_ckpt_cache; tieredStoreHierarchy=MEM>SSD; memQuotaGiB=46; podMemoryLimitGiB=48; watermarkLow=0.9; watermarkHigh=0.99; fuseCleanPolicy=OnFuseChanged; csiFuseRecoveryEnabled=false; serverfulFuseInjectEnabled=false; mountPropagationMode=None',
      },
    ];

  export function inspectFluidDatasetTieredCacheFuseRecoveryPolicySpec(
    raw: string | null | undefined,
  ): FluidDatasetPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      datasetRuntimeProfile = '',
    ): FluidDatasetPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      datasetRuntimeProfile,
      tieredStoreHierarchy: 'MEM>SSD',
      memQuotaGiB: 32,
      podMemoryLimitGiB: 48,
      watermarkLow: 0.7,
      watermarkHigh: 0.92,
      fuseCleanPolicy: 'OnRuntimeDeleted',
      csiFuseRecoveryEnabled: true,
      serverfulFuseInjectEnabled: true,
      mountPropagationMode: 'HostToContainer',
      error,
    });

    if (!trimmed) {
      return invalidBase('CNCF Fluid v1.0+ dataset tieredstore & FUSE recovery policy specification is required.');
    }
    const lower = trimmed.toLowerCase();
    for (const tok of FORBIDDEN_TOKENS) {
      if (lower.includes(tok)) {
        return invalidBase(`Forbidden prototype-pollution token "${tok}" rejected.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const seg of trimmed.split(';')) {
      const part = seg.trim();
      if (!part) continue;
      const eq = part.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed policy segment "${part}" (expected key=value).`);
      }
      const k = part.slice(0, eq).trim();
      const v = part.slice(eq + 1).trim();
      if (!k || !v) {
        return invalidBase(`Empty key or value in segment "${part}".`);
      }
      kv[k] = v;
    }

    const parseBool = (key: string): boolean | null => {
      const v = kv[key];
      if (v === 'true') return true;
      if (v === 'false') return false;
      return null;
    };

    const profile = kv['datasetRuntimeProfile'] ?? '';
    if (!/^[A-Za-z0-9_.-]{3,80}$/.test(profile)) {
      return invalidBase('datasetRuntimeProfile must be 3..80 alphanumeric/dot/underscore/hyphen characters.');
    }

    const hierarchy = kv['tieredStoreHierarchy'];
    if (
      hierarchy !== 'MEM>SSD' &&
      hierarchy !== 'MEM>SSD>HDD' &&
      hierarchy !== 'SSD>HDD' &&
      hierarchy !== 'SSD'
    ) {
      return invalidBase(
        'tieredStoreHierarchy must follow strict latency order: MEM>SSD, MEM>SSD>HDD, SSD>HDD, or SSD.',
        profile,
      );
    }

    const memQuota = Number(kv['memQuotaGiB']);
    const podLimit = Number(kv['podMemoryLimitGiB']);
    if (
      !Number.isInteger(memQuota) ||
      memQuota < 0 ||
      memQuota > 512 ||
      !Number.isInteger(podLimit) ||
      podLimit < 1 ||
      podLimit > 1024
    ) {
      return invalidBase('memQuotaGiB (0..512) and podMemoryLimitGiB (1..1024) must be integers.', profile);
    }
    const usesMemTier = hierarchy.startsWith('MEM');
    if (usesMemTier && (memQuota < 1 || memQuota >= podLimit)) {
      return invalidBase(
        'MEM tieredstore level requires 1 <= memQuotaGiB < podMemoryLimitGiB to prevent /dev/shm container OOM.',
        profile,
      );
    }

    const low = Number(kv['watermarkLow']);
    const high = Number(kv['watermarkHigh']);
    if (!Number.isFinite(low) || !Number.isFinite(high) || low <= 0 || low >= high || high > 1) {
      return invalidBase('Eviction watermarks must satisfy 0 < watermarkLow < watermarkHigh <= 1.0.', profile);
    }

    const cleanPolicy = kv['fuseCleanPolicy'];
    if (
      cleanPolicy !== 'OnRuntimeDeleted' &&
      cleanPolicy !== 'OnDemand' &&
      cleanPolicy !== 'OnFuseChanged'
    ) {
      return invalidBase('fuseCleanPolicy must be OnRuntimeDeleted, OnDemand, or OnFuseChanged.', profile);
    }

    const fuseRecovery = parseBool('csiFuseRecoveryEnabled');
    const serverfulInject = parseBool('serverfulFuseInjectEnabled');
    if (fuseRecovery === null || serverfulInject === null) {
      return invalidBase(
        'csiFuseRecoveryEnabled and serverfulFuseInjectEnabled must be explicit booleans (true|false).',
        profile,
      );
    }

    const propagation = kv['mountPropagationMode'];
    if (propagation !== 'HostToContainer' && propagation !== 'None') {
      return invalidBase('mountPropagationMode must be HostToContainer or None.', profile);
    }

    if (fuseRecovery && (!serverfulInject || propagation !== 'HostToContainer')) {
      return invalidBase(
        'Fluid CSI FuseRecovery requires serverfulFuseInjectEnabled=true and mountPropagationMode=HostToContainer.',
        profile,
      );
    }

    let posture: FluidDatasetTieredCacheFuseRecoveryPosture =
      'fluid-tieredstore-fuse-recovery-shm-bounded-hardened';
    if (
      !fuseRecovery ||
      (usesMemTier && memQuota > podLimit * 0.85) ||
      high > 0.97 ||
      cleanPolicy === 'OnFuseChanged'
    ) {
      posture = 'shm-oom-headroom-breach-or-disabled-fuse-recovery-risk';
    } else if (
      cleanPolicy === 'OnDemand' ||
      high - low < 0.12 ||
      (usesMemTier && memQuota > podLimit * 0.72)
    ) {
      posture = 'ondemand-fuse-clean-or-tight-watermark-eviction-watch';
    }

    return {
      valid: true,
      posture,
      datasetRuntimeProfile: profile,
      tieredStoreHierarchy: hierarchy,
      memQuotaGiB: memQuota,
      podMemoryLimitGiB: podLimit,
      watermarkLow: low,
      watermarkHigh: high,
      fuseCleanPolicy: cleanPolicy,
      csiFuseRecoveryEnabled: fuseRecovery,
      serverfulFuseInjectEnabled: serverfulInject,
      mountPropagationMode: propagation,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface FluidDatasetTieredCacheFuseRecoveryPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly FluidDatasetPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          fluidDatasetPolicySpec: string,
          analysis: FluidDatasetPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_FLUID_SPEC =
    'datasetRuntimeProfile=llm_weights_s3_alluxio; tieredStoreHierarchy=MEM>SSD; memQuotaGiB=32; podMemoryLimitGiB=48; watermarkLow=0.7; watermarkHigh=0.92; fuseCleanPolicy=OnRuntimeDeleted; csiFuseRecoveryEnabled=true; serverfulFuseInjectEnabled=true; mountPropagationMode=HostToContainer';

  let {
    id,
    name,
    value = $bindable(DEFAULT_FLUID_SPEC),
    presets = DEFAULT_FLUID_DATASET_TIERED_CACHE_FUSE_RECOVERY_PRESETS,
    placeholder = DEFAULT_FLUID_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: FluidDatasetTieredCacheFuseRecoveryPolicyInputProps = $props();

  const analysis = $derived(inspectFluidDatasetTieredCacheFuseRecoveryPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectFluidDatasetTieredCacheFuseRecoveryPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: FluidDatasetTieredCacheFuseRecoveryPosture): string {
    if (p === 'fluid-tieredstore-fuse-recovery-shm-bounded-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'ondemand-fuse-clean-or-tight-watermark-eviction-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: FluidDatasetTieredCacheFuseRecoveryPosture): string {
    if (p === 'fluid-tieredstore-fuse-recovery-shm-bounded-hardened') {
      return 'FLUID TIERED+FUSE HARDENED';
    }
    if (p === 'ondemand-fuse-clean-or-tight-watermark-eviction-watch') {
      return 'WATERMARK / FUSE CLEAN WATCH';
    }
    if (p === 'shm-oom-headroom-breach-or-disabled-fuse-recovery-risk') {
      return 'SHM OOM / FUSE MOUNT RISK';
    }
    return 'INVALID FLUID POLICY';
  }
</script>

<div
  class={cn('svadmin-fluid-dataset-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="FluidDatasetTieredCacheFuseRecoveryPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-fluid-dataset-policy-input-field"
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
      data-testid="svadmin-fluid-dataset-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="CNCF Fluid tiered cache and FUSE recovery presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.fluidDatasetPolicySpec)}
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
      dataset={analysis.datasetRuntimeProfile} · tiers={analysis.tieredStoreHierarchy} · shm={analysis.memQuotaGiB}/{analysis.podMemoryLimitGiB}GiB · wm={analysis.watermarkLow}/{analysis.watermarkHigh} · fuseRecovery={analysis.csiFuseRecoveryEnabled} ({analysis.mountPropagationMode})
    </p>
  {/if}
</div>
