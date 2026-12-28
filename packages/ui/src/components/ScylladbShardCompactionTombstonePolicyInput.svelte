<script module lang="ts">
  export type ScylladbShardCompactionTombstonePosture =
    | 'ics-twcs-repair-guarded-hardened'
    | 'stcs-amplification-or-grace-watch'
    | 'tombstone-oom-or-shard-hotspot-risk'
    | 'invalid';

  export interface ScylladbShardCompactionTombstonePresetOption {
    readonly label: string;
    readonly scylladbSpec: string;
  }

  export interface ScylladbShardCompactionTombstoneInspectResult {
    readonly valid: boolean;
    readonly posture: ScylladbShardCompactionTombstonePosture;
    readonly keyspaceTable: string;
    readonly compactionStrategy: 'ics' | 'twcs' | 'stcs' | 'lcs';
    readonly gcGraceSeconds: number;
    readonly tombstoneWarnThreshold: number;
    readonly bypassCacheForRepair: boolean;
    readonly perShardMaxSstables: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_SCYLLADB_SHARD_COMPACTION_TOMBSTONE_PRESETS: readonly ScylladbShardCompactionTombstonePresetOption[] =
    [
      {
        label: 'Hardened ICS Per-Shard Compaction (Repair Cache-Bypass + Bounded Tombstones)',
        scylladbSpec:
          'keyspaceTable=ledger_prod.outbox_events; compactionStrategy=ics; gcGraceSeconds=259200; tombstoneWarnThreshold=5000; bypassCacheForRepair=true; perShardMaxSstables=24',
      },
      {
        label: 'STCS Space Amplification & Repair Cache Pollution Watch',
        scylladbSpec:
          'keyspaceTable=orders_prod.audit_trail; compactionStrategy=stcs; gcGraceSeconds=864000; tombstoneWarnThreshold=30000; bypassCacheForRepair=false; perShardMaxSstables=48',
      },
      {
        label: 'Tombstone Scan OOM & Per-Shard SSTable Hotspot Risk',
        scylladbSpec:
          'keyspaceTable=legacy_ks.ephemeral_queue; compactionStrategy=stcs; gcGraceSeconds=14400; tombstoneWarnThreshold=250000; bypassCacheForRepair=false; perShardMaxSstables=128',
      },
    ];

  export function inspectScylladbShardCompactionTombstonePolicySpec(
    raw: string | null | undefined,
  ): ScylladbShardCompactionTombstoneInspectResult {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        keyspaceTable: '',
        compactionStrategy: 'ics',
        gcGraceSeconds: 0,
        tombstoneWarnThreshold: 0,
        bypassCacheForRepair: true,
        perShardMaxSstables: 0,
        error: 'ScyllaDB shard compaction & tombstone policy spec cannot be empty.',
      };
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        keyspaceTable: '',
        compactionStrategy: 'ics',
        gcGraceSeconds: 0,
        tombstoneWarnThreshold: 0,
        bypassCacheForRepair: true,
        perShardMaxSstables: 0,
        error: 'ScyllaDB shard compaction policy spec rejects CRLF and >2,048 characters.',
      };
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          keyspaceTable: '',
          compactionStrategy: 'ics',
          gcGraceSeconds: 0,
          tombstoneWarnThreshold: 0,
          bypassCacheForRepair: true,
          perShardMaxSstables: 0,
          error: `Unsafe prototype token "${bad}" rejected in ScyllaDB shard compaction policy spec.`,
        };
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          keyspaceTable: '',
          compactionStrategy: 'ics',
          gcGraceSeconds: 0,
          tombstoneWarnThreshold: 0,
          bypassCacheForRepair: true,
          perShardMaxSstables: 0,
          error: `Malformed ScyllaDB compaction directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          keyspaceTable: '',
          compactionStrategy: 'ics',
          gcGraceSeconds: 0,
          tombstoneWarnThreshold: 0,
          bypassCacheForRepair: true,
          perShardMaxSstables: 0,
          error: `Invalid ScyllaDB compaction directive key or empty value in "${clause}".`,
        };
      }
      kv[key] = val;
    }

    const keyspaceTable = kv['keyspaceTable'] ?? '';
    const strategyRaw = kv['compactionStrategy'] ?? '';
    const gcGraceSeconds = Number(kv['gcGraceSeconds'] ?? NaN);
    const tombstoneWarnThreshold = Number(kv['tombstoneWarnThreshold'] ?? NaN);
    const bypassRaw = kv['bypassCacheForRepair'] ?? '';
    const perShardMaxSstables = Number(kv['perShardMaxSstables'] ?? NaN);

    const validStrategies = ['ics', 'twcs', 'stcs', 'lcs'] as const;

    if (
      !/^[a-z][a-z0-9_]{1,47}\.[a-z][a-z0-9_]{1,47}$/u.test(keyspaceTable) ||
      !(validStrategies as readonly string[]).includes(strategyRaw) ||
      !Number.isInteger(gcGraceSeconds) ||
      gcGraceSeconds < 3_600 ||
      gcGraceSeconds > 2_592_000 ||
      !Number.isInteger(tombstoneWarnThreshold) ||
      tombstoneWarnThreshold < 100 ||
      tombstoneWarnThreshold > 500_000 ||
      (bypassRaw !== 'true' && bypassRaw !== 'false') ||
      !Number.isInteger(perShardMaxSstables) ||
      perShardMaxSstables < 4 ||
      perShardMaxSstables > 256
    ) {
      return {
        valid: false,
        posture: 'invalid',
        keyspaceTable,
        compactionStrategy: 'ics',
        gcGraceSeconds: 0,
        tombstoneWarnThreshold: 0,
        bypassCacheForRepair: true,
        perShardMaxSstables: 0,
        error:
          'ScyllaDB spec requires keyspace.table, compactionStrategy=ics|twcs|stcs|lcs, gcGraceSeconds (3600..2592000), tombstoneWarnThreshold (100..500000), bypassCacheForRepair=true|false, and perShardMaxSstables (4..256).',
      };
    }

    const compactionStrategy =
      strategyRaw as ScylladbShardCompactionTombstoneInspectResult['compactionStrategy'];
    const bypassCacheForRepair = bypassRaw === 'true';

    if (
      tombstoneWarnThreshold > 100_000 ||
      perShardMaxSstables > 64 ||
      gcGraceSeconds < 86_400
    ) {
      return {
        valid: true,
        posture: 'tombstone-oom-or-shard-hotspot-risk',
        keyspaceTable,
        compactionStrategy,
        gcGraceSeconds,
        tombstoneWarnThreshold,
        bypassCacheForRepair,
        perShardMaxSstables,
      };
    }

    if (
      compactionStrategy === 'stcs' ||
      !bypassCacheForRepair ||
      tombstoneWarnThreshold > 25_000 ||
      perShardMaxSstables > 32 ||
      gcGraceSeconds > 864_000
    ) {
      return {
        valid: true,
        posture: 'stcs-amplification-or-grace-watch',
        keyspaceTable,
        compactionStrategy,
        gcGraceSeconds,
        tombstoneWarnThreshold,
        bypassCacheForRepair,
        perShardMaxSstables,
      };
    }

    return {
      valid: true,
      posture: 'ics-twcs-repair-guarded-hardened',
      keyspaceTable,
      compactionStrategy,
      gcGraceSeconds,
      tombstoneWarnThreshold,
      bypassCacheForRepair,
      perShardMaxSstables,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface ScylladbShardCompactionTombstonePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly ScylladbShardCompactionTombstonePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          scylladbSpec: string,
          analysis: ScylladbShardCompactionTombstoneInspectResult,
        ) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'keyspaceTable=ledger_prod.outbox_events; compactionStrategy=ics; gcGraceSeconds=259200; tombstoneWarnThreshold=5000; bypassCacheForRepair=true; perShardMaxSstables=24',
    ),
    presets = DEFAULT_SCYLLADB_SHARD_COMPACTION_TOMBSTONE_PRESETS,
    placeholder = 'keyspaceTable=ledger_prod.outbox_events; compactionStrategy=ics; gcGraceSeconds=259200; tombstoneWarnThreshold=5000; bypassCacheForRepair=true; perShardMaxSstables=24',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: ScylladbShardCompactionTombstonePolicyInputProps = $props();

  const analysis = $derived(inspectScylladbShardCompactionTombstonePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectScylladbShardCompactionTombstonePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: ScylladbShardCompactionTombstonePosture): string {
    if (p === 'ics-twcs-repair-guarded-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'stcs-amplification-or-grace-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: ScylladbShardCompactionTombstonePosture): string {
    if (p === 'ics-twcs-repair-guarded-hardened') {
      return 'SCYLLADB SHARD ICS HARDENED';
    }
    if (p === 'stcs-amplification-or-grace-watch') {
      return 'STCS / REPAIR CACHE WATCH';
    }
    if (p === 'tombstone-oom-or-shard-hotspot-risk') {
      return 'TOMBSTONE OOM / HOTSPOT RISK';
    }
    return 'INVALID SCYLLADB SPEC';
  }
</script>

<div
  class={cn('svadmin-scylladb-shard-compaction-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="ScylladbShardCompactionTombstonePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-scylladb-shard-compaction-input-field"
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
      data-testid="svadmin-scylladb-shard-compaction-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-scylladb-shard-compaction-meta">
      {#if analysis.valid}
        {analysis.keyspaceTable} · strat={analysis.compactionStrategy} · grace={analysis.gcGraceSeconds}s · tombWarn={analysis.tombstoneWarnThreshold} · bypassCache={analysis.bypassCacheForRepair} · sstables={analysis.perShardMaxSstables}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-scylladb-shard-compaction-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.scylladbSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
