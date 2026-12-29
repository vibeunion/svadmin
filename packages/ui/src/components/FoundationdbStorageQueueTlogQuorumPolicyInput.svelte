<script module lang="ts">
  export type FoundationdbStorageQueueTlogQuorumPosture =
    | 'fdb-redwood-quorum-ratekeeper-hardened'
    | 'double-redundancy-or-high-queue-lag-watch'
    | 'single-replica-or-ratekeeper-bypass-data-loss-risk'
    | 'invalid';

  export interface FoundationdbStorageQueueTlogPresetOption {
    readonly label: string;
    readonly fdbSpec: string;
  }

  export interface FoundationdbStorageQueueTlogInspectResult {
    readonly valid: boolean;
    readonly posture: FoundationdbStorageQueueTlogQuorumPosture;
    readonly clusterRedundancyProfile: string;
    readonly redundancyMode:
      | 'three_datacenter'
      | 'three_data_hall'
      | 'triple'
      | 'double'
      | 'single';
    readonly storageEngine: 'ssd_redwood_1' | 'ssd_rocksdb_v1' | 'ssd_2' | 'memory';
    readonly coordinatorsCount: 3 | 5 | 7 | 9;
    readonly tlogSpillPolicy: 'reference_spill_v2' | 'legacy_value_spill';
    readonly maxStorageQueueLagMb: number;
    readonly enforceFiveSecondMvccRatekeeper: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_REDUNDANCY = new Set([
    'three_datacenter',
    'three_data_hall',
    'triple',
    'double',
    'single',
  ]);
  const ALLOWED_ENGINE = new Set(['ssd_redwood_1', 'ssd_rocksdb_v1', 'ssd_2', 'memory']);
  const ALLOWED_COORD = new Set([3, 5, 7, 9]);
  const ALLOWED_SPILL = new Set(['reference_spill_v2', 'legacy_value_spill']);

  export const DEFAULT_FOUNDATIONDB_STORAGE_QUEUE_TLOG_QUORUM_PRESETS: readonly FoundationdbStorageQueueTlogPresetOption[] =
    [
      {
        label: 'Hardened FoundationDB (Triple/3-Hall + Redwood SSD + 5 Coordinators + TLog Ref Spill v2 + 5s MVCC Ratekeeper)',
        fdbSpec:
          'clusterRedundancyProfile=fdb-core-meta-prod; redundancyMode=three_data_hall; storageEngine=ssd_redwood_1; coordinatorsCount=5; tlogSpillPolicy=reference_spill_v2; maxStorageQueueLagMb=512; enforceFiveSecondMvccRatekeeper=true',
      },
      {
        label: 'Double Redundancy & 1,536 MB Queue Lag Watch',
        fdbSpec:
          'clusterRedundancyProfile=fdb-session-stage; redundancyMode=double; storageEngine=ssd_rocksdb_v1; coordinatorsCount=3; tlogSpillPolicy=reference_spill_v2; maxStorageQueueLagMb=1536; enforceFiveSecondMvccRatekeeper=true',
      },
      {
        label: 'Single Replica / Volatile Memory Engine & Ratekeeper Bypass Data-Loss Risk',
        fdbSpec:
          'clusterRedundancyProfile=fdb-single-unsafe; redundancyMode=single; storageEngine=memory; coordinatorsCount=3; tlogSpillPolicy=legacy_value_spill; maxStorageQueueLagMb=3584; enforceFiveSecondMvccRatekeeper=false',
      },
    ];

  export function inspectFoundationdbStorageQueueTlogQuorumPolicySpec(
    raw: string | null | undefined,
  ): FoundationdbStorageQueueTlogInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      clusterRedundancyProfile = '',
    ): FoundationdbStorageQueueTlogInspectResult => ({
      valid: false,
      posture: 'invalid',
      clusterRedundancyProfile,
      redundancyMode: 'three_data_hall',
      storageEngine: 'ssd_redwood_1',
      coordinatorsCount: 5,
      tlogSpillPolicy: 'reference_spill_v2',
      maxStorageQueueLagMb: 512,
      enforceFiveSecondMvccRatekeeper: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('FoundationDB storage queue & TLog quorum policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('FoundationDB policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in FoundationDB policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed FoundationDB directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid FoundationDB directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const clusterRedundancyProfile = kv['clusterRedundancyProfile'] ?? '';
    const redRaw = kv['redundancyMode'] ?? '';
    const engRaw = kv['storageEngine'] ?? '';
    const coordNum = Number(kv['coordinatorsCount'] ?? NaN);
    const spillRaw = kv['tlogSpillPolicy'] ?? '';
    const maxLagMb = Number(kv['maxStorageQueueLagMb'] ?? NaN);
    const rkRaw = kv['enforceFiveSecondMvccRatekeeper'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(clusterRedundancyProfile) ||
      !ALLOWED_REDUNDANCY.has(redRaw) ||
      !ALLOWED_ENGINE.has(engRaw) ||
      !Number.isInteger(coordNum) ||
      !ALLOWED_COORD.has(coordNum) ||
      !ALLOWED_SPILL.has(spillRaw) ||
      !Number.isInteger(maxLagMb) ||
      maxLagMb < 64 ||
      maxLagMb > 4096 ||
      (rkRaw !== 'true' && rkRaw !== 'false')
    ) {
      return invalidBase(
        'FoundationDB spec requires clusterRedundancyProfile, redundancyMode=three_datacenter|three_data_hall|triple|double|single, storageEngine=ssd_redwood_1|ssd_rocksdb_v1|ssd_2|memory, coordinatorsCount=3|5|7|9, tlogSpillPolicy=reference_spill_v2|legacy_value_spill, maxStorageQueueLagMb (64..4096), and enforceFiveSecondMvccRatekeeper=true|false.',
        clusterRedundancyProfile,
      );
    }

    const redundancyMode = redRaw as FoundationdbStorageQueueTlogInspectResult['redundancyMode'];
    const storageEngine = engRaw as FoundationdbStorageQueueTlogInspectResult['storageEngine'];
    const coordinatorsCount = coordNum as 3 | 5 | 7 | 9;
    const tlogSpillPolicy = spillRaw as 'reference_spill_v2' | 'legacy_value_spill';
    const enforceFiveSecondMvccRatekeeper = rkRaw === 'true';

    if (
      redundancyMode === 'single' ||
      storageEngine === 'memory' ||
      !enforceFiveSecondMvccRatekeeper ||
      maxLagMb > 2048
    ) {
      return {
        valid: true,
        posture: 'single-replica-or-ratekeeper-bypass-data-loss-risk',
        clusterRedundancyProfile,
        redundancyMode,
        storageEngine,
        coordinatorsCount,
        tlogSpillPolicy,
        maxStorageQueueLagMb: maxLagMb,
        enforceFiveSecondMvccRatekeeper,
      };
    }

    if (
      redundancyMode === 'double' ||
      coordinatorsCount < 5 ||
      tlogSpillPolicy === 'legacy_value_spill' ||
      maxLagMb > 1024
    ) {
      return {
        valid: true,
        posture: 'double-redundancy-or-high-queue-lag-watch',
        clusterRedundancyProfile,
        redundancyMode,
        storageEngine,
        coordinatorsCount,
        tlogSpillPolicy,
        maxStorageQueueLagMb: maxLagMb,
        enforceFiveSecondMvccRatekeeper,
      };
    }

    return {
      valid: true,
      posture: 'fdb-redwood-quorum-ratekeeper-hardened',
      clusterRedundancyProfile,
      redundancyMode,
      storageEngine,
      coordinatorsCount,
      tlogSpillPolicy,
      maxStorageQueueLagMb: maxLagMb,
      enforceFiveSecondMvccRatekeeper,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface FoundationdbStorageQueueTlogQuorumPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly FoundationdbStorageQueueTlogPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((fdbSpec: string, analysis: FoundationdbStorageQueueTlogInspectResult) => void)
      | undefined;
  }

  const DEFAULT_FDB_SPEC =
    'clusterRedundancyProfile=fdb-core-meta-prod; redundancyMode=three_data_hall; storageEngine=ssd_redwood_1; coordinatorsCount=5; tlogSpillPolicy=reference_spill_v2; maxStorageQueueLagMb=512; enforceFiveSecondMvccRatekeeper=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_FDB_SPEC),
    presets = DEFAULT_FOUNDATIONDB_STORAGE_QUEUE_TLOG_QUORUM_PRESETS,
    placeholder = DEFAULT_FDB_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: FoundationdbStorageQueueTlogQuorumPolicyInputProps = $props();

  const analysis = $derived(inspectFoundationdbStorageQueueTlogQuorumPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectFoundationdbStorageQueueTlogQuorumPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: FoundationdbStorageQueueTlogQuorumPosture): string {
    if (p === 'fdb-redwood-quorum-ratekeeper-hardened') return 'bg-success/15 text-success';
    if (p === 'double-redundancy-or-high-queue-lag-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: FoundationdbStorageQueueTlogQuorumPosture): string {
    if (p === 'fdb-redwood-quorum-ratekeeper-hardened') return 'FDB QUORUM HARDENED';
    if (p === 'double-redundancy-or-high-queue-lag-watch') return 'DOUBLE / QUEUE LAG WATCH';
    if (p === 'single-replica-or-ratekeeper-bypass-data-loss-risk') return 'FDB DATA-LOSS RISK';
    return 'INVALID FDB SPEC';
  }
</script>

<div
  class={cn('svadmin-foundationdb-tlog-quorum-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="FoundationdbStorageQueueTlogQuorumPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-foundationdb-tlog-quorum-input-field"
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
      data-testid="svadmin-foundationdb-tlog-quorum-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="FoundationDB quorum presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.fdbSpec)}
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
      profile={analysis.clusterRedundancyProfile} · mode={analysis.redundancyMode} · engine={analysis.storageEngine} · coords={analysis.coordinatorsCount} · maxLag={analysis.maxStorageQueueLagMb}MB
    </p>
  {/if}
</div>
