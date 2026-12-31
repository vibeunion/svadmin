<script module lang="ts">
  export type KvrocksRocksdbSlotMigrationCompactionPosture =
    | 'rocksdb-l0-bounded-rate-limited-migrate-wal-retention-hardened'
    | 'elevated-migrate-rate-or-narrow-wal-window-watch'
    | 'l0-write-stall-deprecated-migrate-speed-or-wal-full-resync-risk'
    | 'invalid';

  export interface KvrocksRocksdbPolicyPresetOption {
    readonly label: string;
    readonly kvrocksRocksdbPolicySpec: string;
  }

  export interface KvrocksRocksdbPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: KvrocksRocksdbSlotMigrationCompactionPosture;
    readonly clusterProfile: string;
    readonly migrateBatchRateLimitMb: number;
    readonly level0SlowdownWritesTrigger: number;
    readonly level0StopWritesTrigger: number;
    readonly blockCacheSizeMb: number;
    readonly enableBlobFiles: boolean;
    readonly walTtlSeconds: number;
    readonly walSizeLimitMb: number;
    readonly deprecatedMigrateSpeedUsed: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_KVROCKS_ROCKSDB_SLOT_MIGRATION_COMPACTION_PRESETS: readonly KvrocksRocksdbPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Kvrocks 2.11+ RocksDB Cluster (16MB/s Migrate Cap + L0 20/40 + BlobDB + 3h/32GiB WAL PSYNC Guard)',
        kvrocksRocksdbPolicySpec:
          'clusterProfile=kvrocks-feature-store-prod; migrateBatchRateLimitMb=16; level0SlowdownWritesTrigger=20; level0StopWritesTrigger=40; blockCacheSizeMb=8192; enableBlobFiles=true; walTtlSeconds=10800; walSizeLimitMb=32768; deprecatedMigrateSpeedUsed=false',
      },
      {
        label:
          'High 64MB/s Slot Migration Rate & Default 16GiB WAL Retention Window Watch',
        kvrocksRocksdbPolicySpec:
          'clusterProfile=kvrocks-session-staging; migrateBatchRateLimitMb=64; level0SlowdownWritesTrigger=24; level0StopWritesTrigger=48; blockCacheSizeMb=4096; enableBlobFiles=false; walTtlSeconds=7200; walSizeLimitMb=16384; deprecatedMigrateSpeedUsed=false',
      },
      {
        label:
          'Deprecated migrate-speed No-Op, Narrow L0 Stop Trigger & Short WAL Full-Resync Storm Risk',
        kvrocksRocksdbPolicySpec:
          'clusterProfile=kvrocks-legacy-unsafe; migrateBatchRateLimitMb=256; level0SlowdownWritesTrigger=8; level0StopWritesTrigger=12; blockCacheSizeMb=1024; enableBlobFiles=false; walTtlSeconds=900; walSizeLimitMb=2048; deprecatedMigrateSpeedUsed=true',
      },
    ];

  export function inspectKvrocksRocksdbSlotMigrationCompactionPolicySpec(
    raw: string | null | undefined,
  ): KvrocksRocksdbPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      clusterProfile = '',
    ): KvrocksRocksdbPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      clusterProfile,
      migrateBatchRateLimitMb: 16,
      level0SlowdownWritesTrigger: 20,
      level0StopWritesTrigger: 40,
      blockCacheSizeMb: 8192,
      enableBlobFiles: true,
      walTtlSeconds: 10800,
      walSizeLimitMb: 32768,
      deprecatedMigrateSpeedUsed: false,
      error,
    });

    if (!trimmed) {
      return invalidBase('Apache Kvrocks RocksDB slot-migration & compaction policy spec is required.');
    }
    if (trimmed.length > 2048 || /[\r\n]/u.test(trimmed)) {
      return invalidBase('Apache Kvrocks policy spec must be a single line <= 2048 chars.');
    }
    const lower = trimmed.toLowerCase();
    for (const bad of FORBIDDEN_TOKENS) {
      if (lower.includes(bad)) {
        return invalidBase(`Forbidden prototype keyword "${bad}" in Apache Kvrocks policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const part of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = part.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed directive "${part}"; expected key=value.`);
      }
      const k = part.slice(0, eq).trim();
      const v = part.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,56}$/u.test(k) || !v) {
        return invalidBase(`Invalid directive key "${k}".`);
      }
      kv[k] = v;
    }

    const clusterProfile = kv['clusterProfile'] ?? '';
    if (!/^[a-z0-9][a-z0-9._-]{2,63}$/u.test(clusterProfile)) {
      return invalidBase('clusterProfile must be a lowercase slug (3..64 chars).');
    }

    const parseBool = (key: string): boolean | null => {
      const v = kv[key];
      if (v === 'true') return true;
      if (v === 'false') return false;
      return null;
    };

    const rateMb = Number(kv['migrateBatchRateLimitMb']);
    if (!Number.isInteger(rateMb) || rateMb < 1 || rateMb > 512) {
      return invalidBase(
        'migrateBatchRateLimitMb must be an integer in 1..512 (0 is forbidden per Kvrocks issue 3228).',
        clusterProfile,
      );
    }

    const l0Slow = Number(kv['level0SlowdownWritesTrigger']);
    const l0Stop = Number(kv['level0StopWritesTrigger']);
    if (
      !Number.isInteger(l0Slow) ||
      l0Slow < 4 ||
      l0Slow > 64 ||
      !Number.isInteger(l0Stop) ||
      l0Stop <= l0Slow ||
      l0Stop > 128
    ) {
      return invalidBase(
        'level0SlowdownWritesTrigger (4..64) must be strictly less than level0StopWritesTrigger (<=128).',
        clusterProfile,
      );
    }

    const cacheMb = Number(kv['blockCacheSizeMb']);
    if (!Number.isInteger(cacheMb) || cacheMb < 256 || cacheMb > 131072) {
      return invalidBase('blockCacheSizeMb must be an integer in 256..131072.', clusterProfile);
    }

    const walTtl = Number(kv['walTtlSeconds']);
    const walMb = Number(kv['walSizeLimitMb']);
    if (
      !Number.isInteger(walTtl) ||
      walTtl < 300 ||
      walTtl > 604800 ||
      !Number.isInteger(walMb) ||
      walMb < 512 ||
      walMb > 524288
    ) {
      return invalidBase(
        'walTtlSeconds (300..604800) and walSizeLimitMb (512..524288) must be valid integers.',
        clusterProfile,
      );
    }

    const enableBlobFiles = parseBool('enableBlobFiles');
    const deprecatedMigrateSpeedUsed = parseBool('deprecatedMigrateSpeedUsed');
    if (enableBlobFiles === null || deprecatedMigrateSpeedUsed === null) {
      return invalidBase(
        'enableBlobFiles and deprecatedMigrateSpeedUsed must be explicit booleans (true|false).',
        clusterProfile,
      );
    }

    let posture: KvrocksRocksdbSlotMigrationCompactionPosture =
      'rocksdb-l0-bounded-rate-limited-migrate-wal-retention-hardened';
    if (
      deprecatedMigrateSpeedUsed ||
      rateMb > 128 ||
      l0Stop <= 16 ||
      walTtl < 3600 ||
      walMb < 4096
    ) {
      posture = 'l0-write-stall-deprecated-migrate-speed-or-wal-full-resync-risk';
    } else if (rateMb > 32 || !enableBlobFiles || walTtl < 10800 || walMb <= 16384) {
      posture = 'elevated-migrate-rate-or-narrow-wal-window-watch';
    }

    return {
      valid: true,
      posture,
      clusterProfile,
      migrateBatchRateLimitMb: rateMb,
      level0SlowdownWritesTrigger: l0Slow,
      level0StopWritesTrigger: l0Stop,
      blockCacheSizeMb: cacheMb,
      enableBlobFiles,
      walTtlSeconds: walTtl,
      walSizeLimitMb: walMb,
      deprecatedMigrateSpeedUsed,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface KvrocksRocksdbSlotMigrationCompactionPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly KvrocksRocksdbPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          kvrocksRocksdbPolicySpec: string,
          analysis: KvrocksRocksdbPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_KVROCKS_SPEC =
    'clusterProfile=kvrocks-feature-store-prod; migrateBatchRateLimitMb=16; level0SlowdownWritesTrigger=20; level0StopWritesTrigger=40; blockCacheSizeMb=8192; enableBlobFiles=true; walTtlSeconds=10800; walSizeLimitMb=32768; deprecatedMigrateSpeedUsed=false';

  let {
    id,
    name,
    value = $bindable(DEFAULT_KVROCKS_SPEC),
    presets = DEFAULT_KVROCKS_ROCKSDB_SLOT_MIGRATION_COMPACTION_PRESETS,
    placeholder = DEFAULT_KVROCKS_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: KvrocksRocksdbSlotMigrationCompactionPolicyInputProps = $props();

  const analysis = $derived(inspectKvrocksRocksdbSlotMigrationCompactionPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectKvrocksRocksdbSlotMigrationCompactionPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: KvrocksRocksdbSlotMigrationCompactionPosture): string {
    if (p === 'rocksdb-l0-bounded-rate-limited-migrate-wal-retention-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'elevated-migrate-rate-or-narrow-wal-window-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: KvrocksRocksdbSlotMigrationCompactionPosture): string {
    if (p === 'rocksdb-l0-bounded-rate-limited-migrate-wal-retention-hardened') {
      return 'KVROCKS ROCKSDB HARDENED';
    }
    if (p === 'elevated-migrate-rate-or-narrow-wal-window-watch') {
      return 'MIGRATE RATE / WAL WATCH';
    }
    if (p === 'l0-write-stall-deprecated-migrate-speed-or-wal-full-resync-risk') {
      return 'L0 STALL / FULL-RESYNC RISK';
    }
    return 'INVALID KVROCKS POLICY';
  }
</script>

<div
  class={cn('svadmin-kvrocks-rocksdb-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="KvrocksRocksdbSlotMigrationCompactionPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-kvrocks-rocksdb-policy-input-field"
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
      data-testid="svadmin-kvrocks-rocksdb-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Apache Kvrocks RocksDB policy presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.kvrocksRocksdbPolicySpec)}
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
      cluster={analysis.clusterProfile} · migrate={analysis.migrateBatchRateLimitMb}MB/s · L0={analysis.level0SlowdownWritesTrigger}/{analysis.level0StopWritesTrigger} · wal={analysis.walTtlSeconds}s/{analysis.walSizeLimitMb}MiB
    </p>
  {/if}
</div>
