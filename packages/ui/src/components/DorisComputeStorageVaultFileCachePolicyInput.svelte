<script module lang="ts">
  export type DorisComputeStorageVaultFileCachePosture =
    | 'vault-iam-fdb71-filecache-warmup-hardened'
    | 'static-key-or-pre-evict-hysteresis-watch'
    | 'filecache-disabled-or-thrashing-eviction-risk'
    | 'invalid';

  export interface DorisVaultCachePresetOption {
    readonly label: string;
    readonly dorisVaultCachePolicySpec: string;
  }

  export interface DorisVaultCachePolicyInspectResult {
    readonly valid: boolean;
    readonly posture: DorisComputeStorageVaultFileCachePosture;
    readonly computeVaultProfile: string;
    readonly vaultStorageType: 'S3' | 'HDFS';
    readonly authMechanism: 'iam_assume_role' | 'gcp_adc' | 'kerberos' | 'static_ak_sk';
    readonly fdbVersion: string;
    readonly fdbNodes: number;
    readonly fdbStorageBackend: 'local_ssd' | 'cloud_ssd';
    readonly enableFileCache: boolean;
    readonly cachePreEvictExitPct: number;
    readonly cachePreEvictEnterPct: number;
    readonly cacheDiskUtilPct: number;
    readonly fileCacheTtlSec: number;
    readonly warmupOnScaleOut: boolean;
    readonly uniqueKeyMowEnabled: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_DORIS_COMPUTE_STORAGE_VAULT_FILE_CACHE_PRESETS: readonly DorisVaultCachePresetOption[] =
    [
      {
        label:
          'Hardened Apache Doris 3.0+ Decoupled Vault (S3 IAM AssumeRole + 3-Node FDB 7.1.x Local SSD + File Cache 72% < 85%/88% + Scale-Out Warmup)',
        dorisVaultCachePolicySpec:
          'computeVaultProfile=prod_s3_decoupled_mow; vaultStorageType=S3; authMechanism=iam_assume_role; fdbVersion=7.1.37; fdbNodes=3; fdbStorageBackend=local_ssd; enableFileCache=true; cachePreEvictExitPct=85; cachePreEvictEnterPct=88; cacheDiskUtilPct=72; fileCacheTtlSec=86400; warmupOnScaleOut=true; uniqueKeyMowEnabled=true',
      },
      {
        label:
          'Pre-Eviction Hysteresis Band (86% Util in 85..88%) & Rotated Static Key Watch',
        dorisVaultCachePolicySpec:
          'computeVaultProfile=analytics_oss_watch; vaultStorageType=S3; authMechanism=static_ak_sk; fdbVersion=7.1.33; fdbNodes=3; fdbStorageBackend=cloud_ssd; enableFileCache=true; cachePreEvictExitPct=85; cachePreEvictEnterPct=88; cacheDiskUtilPct=86; fileCacheTtlSec=3600; warmupOnScaleOut=true; uniqueKeyMowEnabled=true',
      },
      {
        label:
          'Disabled File Cache or >=88% Thrashing Pre-Eviction & Cold Scale-Out S3 Storm Risk',
        dorisVaultCachePolicySpec:
          'computeVaultProfile=cold_thrash_vault_risk; vaultStorageType=S3; authMechanism=static_ak_sk; fdbVersion=7.1.33; fdbNodes=3; fdbStorageBackend=cloud_ssd; enableFileCache=true; cachePreEvictExitPct=85; cachePreEvictEnterPct=88; cacheDiskUtilPct=93; fileCacheTtlSec=0; warmupOnScaleOut=false; uniqueKeyMowEnabled=true',
      },
    ];

  export function inspectDorisComputeStorageVaultFileCachePolicySpec(
    raw: string | null | undefined,
  ): DorisVaultCachePolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      computeVaultProfile = '',
    ): DorisVaultCachePolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      computeVaultProfile,
      vaultStorageType: 'S3',
      authMechanism: 'iam_assume_role',
      fdbVersion: '7.1.37',
      fdbNodes: 3,
      fdbStorageBackend: 'local_ssd',
      enableFileCache: true,
      cachePreEvictExitPct: 85,
      cachePreEvictEnterPct: 88,
      cacheDiskUtilPct: 72,
      fileCacheTtlSec: 86400,
      warmupOnScaleOut: true,
      uniqueKeyMowEnabled: true,
      error,
    });

    if (!trimmed) {
      return invalidBase(
        'Apache Doris 3.0+ compute-storage decoupled vault & file-cache policy specification is required.',
      );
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

    const profile = kv['computeVaultProfile'] ?? '';
    if (!/^[A-Za-z0-9_.-]{3,80}$/.test(profile)) {
      return invalidBase(
        'computeVaultProfile must be 3..80 alphanumeric/dot/underscore/hyphen characters.',
      );
    }

    const vaultType = kv['vaultStorageType'];
    if (vaultType !== 'S3' && vaultType !== 'HDFS') {
      return invalidBase('vaultStorageType must be S3 or HDFS.', profile);
    }

    const auth = kv['authMechanism'];
    if (
      auth !== 'iam_assume_role' &&
      auth !== 'gcp_adc' &&
      auth !== 'kerberos' &&
      auth !== 'static_ak_sk'
    ) {
      return invalidBase(
        'authMechanism must be iam_assume_role, gcp_adc, kerberos, or static_ak_sk.',
        profile,
      );
    }
    if (vaultType === 'HDFS' && (auth === 'iam_assume_role' || auth === 'gcp_adc')) {
      return invalidBase('HDFS Storage Vault requires kerberos or static_ak_sk authentication.', profile);
    }

    const fdbVersion = kv['fdbVersion'] ?? '';
    if (!/^7\.1\.\d{1,3}$/.test(fdbVersion)) {
      return invalidBase(
        'Apache Doris Meta Service requires FoundationDB 7.1.x (e.g. 7.1.37); other versions fail to start.',
        profile,
      );
    }

    const fdbNodes = Number(kv['fdbNodes']);
    if (!Number.isInteger(fdbNodes) || fdbNodes < 3 || fdbNodes > 15) {
      return invalidBase(
        'Production Doris Meta Service requires fdbNodes as an integer in 3..15 for dual-replica quorum.',
        profile,
      );
    }

    const fdbBackend = kv['fdbStorageBackend'];
    if (fdbBackend === 'juicefs_network') {
      return invalidBase(
        'FoundationDB forbids non-POSIX network filesystems such as JuiceFS under Meta Service data directories.',
        profile,
      );
    }
    if (fdbBackend !== 'local_ssd' && fdbBackend !== 'cloud_ssd') {
      return invalidBase('fdbStorageBackend must be local_ssd or cloud_ssd.', profile);
    }

    const parseBool = (key: string): boolean | null => {
      const rawVal = kv[key];
      if (rawVal === 'true') return true;
      if (rawVal === 'false') return false;
      return null;
    };

    const enableFileCache = parseBool('enableFileCache');
    const warmupOnScaleOut = parseBool('warmupOnScaleOut');
    const uniqueKeyMowEnabled = parseBool('uniqueKeyMowEnabled');
    if (enableFileCache === null || warmupOnScaleOut === null || uniqueKeyMowEnabled === null) {
      return invalidBase(
        'enableFileCache, warmupOnScaleOut, and uniqueKeyMowEnabled must be explicit booleans (true|false).',
        profile,
      );
    }

    const exitPct = Number(kv['cachePreEvictExitPct']);
    const enterPct = Number(kv['cachePreEvictEnterPct']);
    const utilPct = Number(kv['cacheDiskUtilPct']);
    const ttlSec = Number(kv['fileCacheTtlSec']);
    if (
      !Number.isInteger(exitPct) ||
      exitPct < 50 ||
      exitPct >= 97 ||
      !Number.isInteger(enterPct) ||
      enterPct <= exitPct ||
      enterPct > 98 ||
      !Number.isFinite(utilPct) ||
      utilPct < 0 ||
      utilPct > 100 ||
      !Number.isInteger(ttlSec) ||
      ttlSec < 0 ||
      ttlSec > 31536000
    ) {
      return invalidBase(
        'Pre-eviction watermarks must satisfy 50 <= cachePreEvictExitPct < cachePreEvictEnterPct <= 98 with cacheDiskUtilPct in 0..100 and fileCacheTtlSec in 0..31536000.',
        profile,
      );
    }

    let posture: DorisComputeStorageVaultFileCachePosture =
      'vault-iam-fdb71-filecache-warmup-hardened';
    if (!enableFileCache || utilPct >= enterPct || (!warmupOnScaleOut && ttlSec === 0)) {
      posture = 'filecache-disabled-or-thrashing-eviction-risk';
    } else if (
      auth === 'static_ak_sk' ||
      fdbBackend === 'cloud_ssd' ||
      utilPct >= exitPct ||
      !warmupOnScaleOut ||
      ttlSec === 0
    ) {
      posture = 'static-key-or-pre-evict-hysteresis-watch';
    }

    return {
      valid: true,
      posture,
      computeVaultProfile: profile,
      vaultStorageType: vaultType,
      authMechanism: auth,
      fdbVersion,
      fdbNodes,
      fdbStorageBackend: fdbBackend,
      enableFileCache,
      cachePreEvictExitPct: exitPct,
      cachePreEvictEnterPct: enterPct,
      cacheDiskUtilPct: utilPct,
      fileCacheTtlSec: ttlSec,
      warmupOnScaleOut,
      uniqueKeyMowEnabled,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface DorisComputeStorageVaultFileCachePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly DorisVaultCachePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((dorisVaultCachePolicySpec: string, analysis: DorisVaultCachePolicyInspectResult) => void)
      | undefined;
  }

  const DEFAULT_DORIS_SPEC =
    'computeVaultProfile=prod_s3_decoupled_mow; vaultStorageType=S3; authMechanism=iam_assume_role; fdbVersion=7.1.37; fdbNodes=3; fdbStorageBackend=local_ssd; enableFileCache=true; cachePreEvictExitPct=85; cachePreEvictEnterPct=88; cacheDiskUtilPct=72; fileCacheTtlSec=86400; warmupOnScaleOut=true; uniqueKeyMowEnabled=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_DORIS_SPEC),
    presets = DEFAULT_DORIS_COMPUTE_STORAGE_VAULT_FILE_CACHE_PRESETS,
    placeholder = DEFAULT_DORIS_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: DorisComputeStorageVaultFileCachePolicyInputProps = $props();

  const analysis = $derived(inspectDorisComputeStorageVaultFileCachePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectDorisComputeStorageVaultFileCachePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: DorisComputeStorageVaultFileCachePosture): string {
    if (p === 'vault-iam-fdb71-filecache-warmup-hardened') return 'bg-success/15 text-success';
    if (p === 'static-key-or-pre-evict-hysteresis-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: DorisComputeStorageVaultFileCachePosture): string {
    if (p === 'vault-iam-fdb71-filecache-warmup-hardened') return 'DORIS VAULT+FILECACHE HARDENED';
    if (p === 'static-key-or-pre-evict-hysteresis-watch') return 'STATIC KEY / PRE-EVICT WATCH';
    if (p === 'filecache-disabled-or-thrashing-eviction-risk') return 'CACHE THRASH / COLD S3 RISK';
    return 'INVALID DORIS VAULT POLICY';
  }
</script>

<div
  class={cn('svadmin-doris-vault-cache-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="DorisComputeStorageVaultFileCachePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-doris-vault-cache-policy-input-field"
      value={value}
      {placeholder}
      {readonly}
      {disabled}
      {required}
      aria-invalid={isInvalid ? 'true' : undefined}
      aria-describedby={describedby}
      class={cn(
        'h-8 min-w-60 flex-1 rounded-[2px] border px-2.5 font-mono text-xs text-foreground outline-hidden transition-colors',
        isInvalid
          ? 'border-destructive bg-destructive/8'
          : 'border-transparent bg-muted/65 hover:bg-muted focus:border-ring focus:bg-card',
        disabled && 'cursor-not-allowed opacity-60',
      )}
      oninput={(e) => applyNext((e.currentTarget as HTMLInputElement).value)}
    />

    <span
      data-testid="svadmin-doris-vault-cache-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Apache Doris 3.0+ decoupled vault and file cache presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.dorisVaultCachePolicySpec)}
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
      vault={analysis.computeVaultProfile} ({analysis.vaultStorageType}/{analysis.authMechanism}) · fdb={analysis.fdbVersion}x{analysis.fdbNodes} · cache={analysis.cacheDiskUtilPct}% ({analysis.cachePreEvictExitPct}/{analysis.cachePreEvictEnterPct}%) · ttl={analysis.fileCacheTtlSec}s
    </p>
  {/if}
</div>
