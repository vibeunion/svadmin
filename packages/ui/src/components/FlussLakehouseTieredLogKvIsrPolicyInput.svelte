<script module lang="ts">
  export type FlussLakehouseTieredLogKvIsrPosture =
    | 'fluss-arrow-isr-quorum-lakehouse-tiering-hardened'
    | 'leader-only-acks-or-slow-lakehouse-freshness-watch'
    | 'single-replica-disabled-tiering-or-unbounded-rocksdb-fd-risk'
    | 'invalid';

  export interface FlussLakehousePolicyPresetOption {
    readonly label: string;
    readonly flussLakehousePolicySpec: string;
  }

  export interface FlussLakehousePolicyInspectResult {
    readonly valid: boolean;
    readonly posture: FlussLakehouseTieredLogKvIsrPosture;
    readonly tableLakehouseProfile: string;
    readonly replicationFactor: number;
    readonly minInSyncReplicas: number;
    readonly writerAcks: 'all' | '1' | '0';
    readonly maxLagTimeSec: number;
    readonly tieredLocalSegments: number;
    readonly remoteLogTaskIntervalSec: number;
    readonly datalakeFormat: 'paimon' | 'iceberg' | 'hudi' | 'lance';
    readonly datalakeFreshnessSec: number;
    readonly rocksdbMaxOpenFiles: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_FLUSS_LAKEHOUSE_TIERED_LOG_KV_ISR_PRESETS: readonly FlussLakehousePolicyPresetOption[] =
    [
      {
        label:
          'Hardened Apache Fluss 1.0 Arrow Log + KV Tablet Quorum (RF=3 / ISR=2 + acks=all + Paimon 180s Freshness + Bounded RocksDB 4096 FDs)',
        flussLakehousePolicySpec:
          'tableLakehouseProfile=orders_rt_cdc_kv; replicationFactor=3; minInSyncReplicas=2; writerAcks=all; maxLagTimeSec=30; tieredLocalSegments=2; remoteLogTaskIntervalSec=60; datalakeFormat=paimon; datalakeFreshnessSec=180; rocksdbMaxOpenFiles=4096',
      },
      {
        label:
          'Leader-Only Writer Acks (acks=1) & Wide Lakehouse Compaction Freshness Lag Watch',
        flussLakehousePolicySpec:
          'tableLakehouseProfile=clickstream_arrow_log; replicationFactor=3; minInSyncReplicas=2; writerAcks=1; maxLagTimeSec=60; tieredLocalSegments=4; remoteLogTaskIntervalSec=120; datalakeFormat=iceberg; datalakeFreshnessSec=900; rocksdbMaxOpenFiles=8192',
      },
      {
        label:
          'Single-Replica RF=1/ISR=1, Disabled Remote Log Tiering (0s) & Unbounded RocksDB Open Files (-1) FD Exhaustion Risk',
        flussLakehousePolicySpec:
          'tableLakehouseProfile=ephemeral_metrics_kv; replicationFactor=1; minInSyncReplicas=1; writerAcks=0; maxLagTimeSec=120; tieredLocalSegments=1; remoteLogTaskIntervalSec=0; datalakeFormat=lance; datalakeFreshnessSec=1800; rocksdbMaxOpenFiles=-1',
      },
    ];

  export function inspectFlussLakehouseTieredLogKvIsrPolicySpec(
    raw: string | null | undefined,
  ): FlussLakehousePolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      tableLakehouseProfile = '',
    ): FlussLakehousePolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      tableLakehouseProfile,
      replicationFactor: 3,
      minInSyncReplicas: 2,
      writerAcks: 'all',
      maxLagTimeSec: 30,
      tieredLocalSegments: 2,
      remoteLogTaskIntervalSec: 60,
      datalakeFormat: 'paimon',
      datalakeFreshnessSec: 180,
      rocksdbMaxOpenFiles: 4096,
      error,
    });

    if (!trimmed) {
      return invalidBase('Apache Fluss 1.0 Arrow Log/KV ISR & lakehouse tiering policy specification is required.');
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

    const profile = kv['tableLakehouseProfile'] ?? '';
    if (!/^[A-Za-z0-9_.-]{3,80}$/.test(profile)) {
      return invalidBase('tableLakehouseProfile must be 3..80 alphanumeric/dot/underscore/hyphen characters.');
    }

    const rf = Number(kv['replicationFactor']);
    const isr = Number(kv['minInSyncReplicas']);
    if (
      !Number.isInteger(rf) ||
      rf < 1 ||
      rf > 7 ||
      !Number.isInteger(isr) ||
      isr < 1 ||
      isr > rf
    ) {
      return invalidBase(
        'Apache Fluss quorum requires integer 1 <= minInSyncReplicas <= replicationFactor <= 7.',
        profile,
      );
    }

    const acks = kv['writerAcks'];
    if (acks !== 'all' && acks !== '1' && acks !== '0') {
      return invalidBase('writerAcks must be "all", "1", or "0".', profile);
    }

    const lagSec = Number(kv['maxLagTimeSec']);
    const localSegs = Number(kv['tieredLocalSegments']);
    const remoteTaskSec = Number(kv['remoteLogTaskIntervalSec']);
    if (
      !Number.isInteger(lagSec) ||
      lagSec < 5 ||
      lagSec > 300 ||
      !Number.isInteger(localSegs) ||
      localSegs < 1 ||
      localSegs > 32 ||
      !Number.isInteger(remoteTaskSec) ||
      remoteTaskSec < 0 ||
      remoteTaskSec > 3600
    ) {
      return invalidBase(
        'maxLagTimeSec (5..300), tieredLocalSegments (1..32), and remoteLogTaskIntervalSec (0..3600) must be bounded integers.',
        profile,
      );
    }

    const fmt = kv['datalakeFormat'];
    if (fmt !== 'paimon' && fmt !== 'iceberg' && fmt !== 'hudi' && fmt !== 'lance') {
      return invalidBase('datalakeFormat must be paimon, iceberg, hudi, or lance.', profile);
    }

    const freshness = Number(kv['datalakeFreshnessSec']);
    const maxOpenFiles = Number(kv['rocksdbMaxOpenFiles']);
    if (
      !Number.isInteger(freshness) ||
      freshness < 10 ||
      freshness > 3600 ||
      !Number.isInteger(maxOpenFiles) ||
      (maxOpenFiles !== -1 && (maxOpenFiles < 64 || maxOpenFiles > 65536))
    ) {
      return invalidBase(
        'datalakeFreshnessSec must be 10..3600 and rocksdbMaxOpenFiles must be -1 or 64..65536.',
        profile,
      );
    }

    let posture: FlussLakehouseTieredLogKvIsrPosture =
      'fluss-arrow-isr-quorum-lakehouse-tiering-hardened';
    if (rf < 2 || acks === '0' || remoteTaskSec === 0 || maxOpenFiles === -1 || isr === rf && rf > 1) {
      if (rf < 2 || acks === '0' || remoteTaskSec === 0 || maxOpenFiles === -1) {
        posture = 'single-replica-disabled-tiering-or-unbounded-rocksdb-fd-risk';
      } else {
        posture = 'leader-only-acks-or-slow-lakehouse-freshness-watch';
      }
    } else if (acks === '1' || isr < 2 || freshness > 600 || localSegs > 8) {
      posture = 'leader-only-acks-or-slow-lakehouse-freshness-watch';
    }

    return {
      valid: true,
      posture,
      tableLakehouseProfile: profile,
      replicationFactor: rf,
      minInSyncReplicas: isr,
      writerAcks: acks,
      maxLagTimeSec: lagSec,
      tieredLocalSegments: localSegs,
      remoteLogTaskIntervalSec: remoteTaskSec,
      datalakeFormat: fmt,
      datalakeFreshnessSec: freshness,
      rocksdbMaxOpenFiles: maxOpenFiles,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface FlussLakehouseTieredLogKvIsrPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly FlussLakehousePolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          flussLakehousePolicySpec: string,
          analysis: FlussLakehousePolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_FLUSS_SPEC =
    'tableLakehouseProfile=orders_rt_cdc_kv; replicationFactor=3; minInSyncReplicas=2; writerAcks=all; maxLagTimeSec=30; tieredLocalSegments=2; remoteLogTaskIntervalSec=60; datalakeFormat=paimon; datalakeFreshnessSec=180; rocksdbMaxOpenFiles=4096';

  let {
    id,
    name,
    value = $bindable(DEFAULT_FLUSS_SPEC),
    presets = DEFAULT_FLUSS_LAKEHOUSE_TIERED_LOG_KV_ISR_PRESETS,
    placeholder = DEFAULT_FLUSS_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: FlussLakehouseTieredLogKvIsrPolicyInputProps = $props();

  const analysis = $derived(inspectFlussLakehouseTieredLogKvIsrPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectFlussLakehouseTieredLogKvIsrPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: FlussLakehouseTieredLogKvIsrPosture): string {
    if (p === 'fluss-arrow-isr-quorum-lakehouse-tiering-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'leader-only-acks-or-slow-lakehouse-freshness-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: FlussLakehouseTieredLogKvIsrPosture): string {
    if (p === 'fluss-arrow-isr-quorum-lakehouse-tiering-hardened') {
      return 'FLUSS ARROW+KV ISR HARDENED';
    }
    if (p === 'leader-only-acks-or-slow-lakehouse-freshness-watch') {
      return 'ACKS=1 / FRESHNESS WATCH';
    }
    if (p === 'single-replica-disabled-tiering-or-unbounded-rocksdb-fd-risk') {
      return 'DATA LOSS / ROCKSDB FD RISK';
    }
    return 'INVALID FLUSS POLICY';
  }
</script>

<div
  class={cn('svadmin-fluss-lakehouse-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="FlussLakehouseTieredLogKvIsrPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-fluss-lakehouse-policy-input-field"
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
      data-testid="svadmin-fluss-lakehouse-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Apache Fluss 1.0 lakehouse ISR and tiering presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.flussLakehousePolicySpec)}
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
      table={analysis.tableLakehouseProfile} · rf/isr={analysis.replicationFactor}/{analysis.minInSyncReplicas} · acks={analysis.writerAcks} · lake={analysis.datalakeFormat}@{analysis.datalakeFreshnessSec}s · rocksdbFD={analysis.rocksdbMaxOpenFiles}
    </p>
  {/if}
</div>
