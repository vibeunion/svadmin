<script module lang="ts">
  export type ClickhouseMergetreeTieredTtlZeroCopyPosture =
    | 'clickhouse-mergetree-tiered-ttl-keeper-no-zerocopy-hardened'
    | 'high-move-factor-or-merge-concurrency-pressure-watch'
    | 's3-zero-copy-corruption-or-unisolated-tenant-row-policy-risk'
    | 'invalid';

  export interface ClickhouseMergetreePresetOption {
    readonly label: string;
    readonly clickhouseSpec: string;
  }

  export interface ClickhouseMergetreeInspectResult {
    readonly valid: boolean;
    readonly posture: ClickhouseMergetreeTieredTtlZeroCopyPosture;
    readonly clusterStoragePolicy: string;
    readonly engineFamily: 'replicated_mergetree' | 'shared_mergetree' | 'replacing_mergetree';
    readonly hotNvmeMoveFactor: number;
    readonly keeperSessionTimeoutMs: number;
    readonly maxBackgroundMerges: number;
    readonly allowRemoteFsZeroCopyReplication: boolean;
    readonly enforceTenantRowPolicy: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_ENGINES = new Set([
    'replicated_mergetree',
    'shared_mergetree',
    'replacing_mergetree',
  ]);

  export const DEFAULT_CLICKHOUSE_MERGETREE_TIERED_TTL_ZERO_COPY_PRESETS: readonly ClickhouseMergetreePresetOption[] =
    [
      {
        label: 'Hardened ClickHouse (Hot NVMe -> S3 Move 0.15 + Zero-Copy Disabled + Tenant Row Policy)',
        clickhouseSpec:
          'clusterStoragePolicy=ch-otel-nvme-s3-prod; engineFamily=replicated_mergetree; hotNvmeMoveFactor=0.15; keeperSessionTimeoutMs=30000; maxBackgroundMerges=16; allowRemoteFsZeroCopyReplication=false; enforceTenantRowPolicy=true',
      },
      {
        label: 'Low NVMe Headroom or Elevated Merge Concurrency Watch',
        clickhouseSpec:
          'clusterStoragePolicy=ch-logs-nvme-s3-stage; engineFamily=replacing_mergetree; hotNvmeMoveFactor=0.06; keeperSessionTimeoutMs=45000; maxBackgroundMerges=32; allowRemoteFsZeroCopyReplication=false; enforceTenantRowPolicy=true',
      },
      {
        label: 'S3 Zero-Copy Metadata Corruption & Missing Tenant Row Policy Risk',
        clickhouseSpec:
          'clusterStoragePolicy=ch-legacy-unsafe; engineFamily=replicated_mergetree; hotNvmeMoveFactor=0.02; keeperSessionTimeoutMs=8000; maxBackgroundMerges=64; allowRemoteFsZeroCopyReplication=true; enforceTenantRowPolicy=false',
      },
    ];

  export function inspectClickhouseMergetreeTieredTtlZeroCopyPolicySpec(
    raw: string | null | undefined,
  ): ClickhouseMergetreeInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      clusterStoragePolicy = '',
    ): ClickhouseMergetreeInspectResult => ({
      valid: false,
      posture: 'invalid',
      clusterStoragePolicy,
      engineFamily: 'replicated_mergetree',
      hotNvmeMoveFactor: 0.15,
      keeperSessionTimeoutMs: 30000,
      maxBackgroundMerges: 16,
      allowRemoteFsZeroCopyReplication: false,
      enforceTenantRowPolicy: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('ClickHouse MergeTree tiered TTL & zero-copy policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('ClickHouse policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in ClickHouse policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed ClickHouse directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(`Invalid ClickHouse directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const clusterStoragePolicy = kv['clusterStoragePolicy'] ?? '';
    const engineRaw = kv['engineFamily'] ?? '';
    const moveFactor = Number(kv['hotNvmeMoveFactor'] ?? NaN);
    const keeperTimeout = Number(kv['keeperSessionTimeoutMs'] ?? NaN);
    const maxMerges = Number(kv['maxBackgroundMerges'] ?? NaN);
    const zeroCopyRaw = kv['allowRemoteFsZeroCopyReplication'] ?? '';
    const rowPolicyRaw = kv['enforceTenantRowPolicy'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(clusterStoragePolicy) ||
      !ALLOWED_ENGINES.has(engineRaw) ||
      !Number.isFinite(moveFactor) ||
      moveFactor < 0.01 ||
      moveFactor > 0.8 ||
      !Number.isInteger(keeperTimeout) ||
      keeperTimeout < 5000 ||
      keeperTimeout > 120000 ||
      !Number.isInteger(maxMerges) ||
      maxMerges < 2 ||
      maxMerges > 128 ||
      (zeroCopyRaw !== 'true' && zeroCopyRaw !== 'false') ||
      (rowPolicyRaw !== 'true' && rowPolicyRaw !== 'false')
    ) {
      return invalidBase(
        'ClickHouse policy requires valid clusterStoragePolicy, engineFamily, hotNvmeMoveFactor [0.01..0.8], keeperSessionTimeoutMs [5000..120000], maxBackgroundMerges [2..128], and boolean zero-copy/row-policy flags.',
        clusterStoragePolicy,
      );
    }

    const engineFamily = engineRaw as ClickhouseMergetreeInspectResult['engineFamily'];
    const allowRemoteFsZeroCopyReplication = zeroCopyRaw === 'true';
    const enforceTenantRowPolicy = rowPolicyRaw === 'true';

    if (
      allowRemoteFsZeroCopyReplication ||
      !enforceTenantRowPolicy ||
      keeperTimeout < 10000 ||
      moveFactor < 0.04
    ) {
      return {
        valid: true,
        posture: 's3-zero-copy-corruption-or-unisolated-tenant-row-policy-risk',
        clusterStoragePolicy,
        engineFamily,
        hotNvmeMoveFactor: moveFactor,
        keeperSessionTimeoutMs: keeperTimeout,
        maxBackgroundMerges: maxMerges,
        allowRemoteFsZeroCopyReplication,
        enforceTenantRowPolicy,
      };
    }

    if (moveFactor < 0.1 || maxMerges > 24 || keeperTimeout > 40000) {
      return {
        valid: true,
        posture: 'high-move-factor-or-merge-concurrency-pressure-watch',
        clusterStoragePolicy,
        engineFamily,
        hotNvmeMoveFactor: moveFactor,
        keeperSessionTimeoutMs: keeperTimeout,
        maxBackgroundMerges: maxMerges,
        allowRemoteFsZeroCopyReplication,
        enforceTenantRowPolicy,
      };
    }

    return {
      valid: true,
      posture: 'clickhouse-mergetree-tiered-ttl-keeper-no-zerocopy-hardened',
      clusterStoragePolicy,
      engineFamily,
      hotNvmeMoveFactor: moveFactor,
      keeperSessionTimeoutMs: keeperTimeout,
      maxBackgroundMerges: maxMerges,
      allowRemoteFsZeroCopyReplication,
      enforceTenantRowPolicy,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface ClickhouseMergetreeTieredTtlZeroCopyPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly ClickhouseMergetreePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((clickhouseSpec: string, analysis: ClickhouseMergetreeInspectResult) => void)
      | undefined;
  }

  const DEFAULT_CH_SPEC =
    'clusterStoragePolicy=ch-otel-nvme-s3-prod; engineFamily=replicated_mergetree; hotNvmeMoveFactor=0.15; keeperSessionTimeoutMs=30000; maxBackgroundMerges=16; allowRemoteFsZeroCopyReplication=false; enforceTenantRowPolicy=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_CH_SPEC),
    presets = DEFAULT_CLICKHOUSE_MERGETREE_TIERED_TTL_ZERO_COPY_PRESETS,
    placeholder = DEFAULT_CH_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: ClickhouseMergetreeTieredTtlZeroCopyPolicyInputProps = $props();

  const analysis = $derived(inspectClickhouseMergetreeTieredTtlZeroCopyPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectClickhouseMergetreeTieredTtlZeroCopyPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: ClickhouseMergetreeTieredTtlZeroCopyPosture): string {
    if (p === 'clickhouse-mergetree-tiered-ttl-keeper-no-zerocopy-hardened') return 'bg-success/15 text-success';
    if (p === 'high-move-factor-or-merge-concurrency-pressure-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: ClickhouseMergetreeTieredTtlZeroCopyPosture): string {
    if (p === 'clickhouse-mergetree-tiered-ttl-keeper-no-zerocopy-hardened') return 'CLICKHOUSE TIERED HARDENED';
    if (p === 'high-move-factor-or-merge-concurrency-pressure-watch') return 'NVME / MERGE WATCH';
    if (p === 's3-zero-copy-corruption-or-unisolated-tenant-row-policy-risk') return 'ZERO-COPY / ROW POLICY RISK';
    return 'INVALID CLICKHOUSE SPEC';
  }
</script>

<div
  class={cn('svadmin-clickhouse-mergetree-ttl-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="ClickhouseMergetreeTieredTtlZeroCopyPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-clickhouse-mergetree-ttl-input-field"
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
      data-testid="svadmin-clickhouse-mergetree-ttl-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="ClickHouse MergeTree presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.clickhouseSpec)}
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
      policy={analysis.clusterStoragePolicy} · engine={analysis.engineFamily} · move={analysis.hotNvmeMoveFactor} · keeper={analysis.keeperSessionTimeoutMs}ms · merges={analysis.maxBackgroundMerges}
    </p>
  {/if}
</div>
