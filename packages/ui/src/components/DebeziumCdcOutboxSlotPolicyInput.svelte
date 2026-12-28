<script module lang="ts">
  export type DebeziumCdcOutboxSlotPosture =
    | 'outbox-precise-decimal-heartbeat-hardened'
    | 'initial-snapshot-lock-or-tombstone-watch'
    | 'wal-bloat-or-float-precision-loss-risk'
    | 'invalid';

  export interface DebeziumCdcOutboxSlotPresetOption {
    readonly label: string;
    readonly debeziumSpec: string;
  }

  export interface DebeziumCdcOutboxSlotInspectResult {
    readonly valid: boolean;
    readonly posture: DebeziumCdcOutboxSlotPosture;
    readonly connectorName: string;
    readonly snapshotMode: 'no_data' | 'initial' | 'when_needed' | 'never';
    readonly heartbeatIntervalMs: number;
    readonly decimalHandlingMode: 'precise' | 'string' | 'double';
    readonly tombstonesOnDelete: boolean;
    readonly maxQueueSize: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_DEBEZIUM_CDC_OUTBOX_SLOT_PRESETS: readonly DebeziumCdcOutboxSlotPresetOption[] =
    [
      {
        label: 'Hardened Outbox CDC (no_data + 10s WAL Heartbeat + Precise Decimal)',
        debeziumSpec:
          'connectorName=ledger-outbox-pg-cdc; snapshotMode=no_data; heartbeatIntervalMs=10000; decimalHandlingMode=precise; tombstonesOnDelete=true; maxQueueSize=8192',
      },
      {
        label: 'Initial Snapshot Table Lock + 30s Heartbeat Watch',
        debeziumSpec:
          'connectorName=orders-initial-cdc; snapshotMode=initial; heartbeatIntervalMs=30000; decimalHandlingMode=string; tombstonesOnDelete=false; maxQueueSize=16384',
      },
      {
        label: 'IEEE-754 Double Precision Loss & WAL Retention Bloat Risk',
        debeziumSpec:
          'connectorName=legacy-billing-cdc; snapshotMode=initial; heartbeatIntervalMs=120000; decimalHandlingMode=double; tombstonesOnDelete=false; maxQueueSize=49152',
      },
    ];

  export function inspectDebeziumCdcOutboxSlotPolicySpec(
    raw: string | null | undefined,
  ): DebeziumCdcOutboxSlotInspectResult {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        connectorName: '',
        snapshotMode: 'no_data',
        heartbeatIntervalMs: 0,
        decimalHandlingMode: 'precise',
        tombstonesOnDelete: true,
        maxQueueSize: 0,
        error: 'Debezium CDC outbox slot policy spec cannot be empty.',
      };
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        connectorName: '',
        snapshotMode: 'no_data',
        heartbeatIntervalMs: 0,
        decimalHandlingMode: 'precise',
        tombstonesOnDelete: true,
        maxQueueSize: 0,
        error: 'Debezium CDC policy spec rejects CRLF and >2,048 characters.',
      };
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          connectorName: '',
          snapshotMode: 'no_data',
          heartbeatIntervalMs: 0,
          decimalHandlingMode: 'precise',
          tombstonesOnDelete: true,
          maxQueueSize: 0,
          error: `Unsafe prototype token "${bad}" rejected in Debezium CDC policy spec.`,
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
          connectorName: '',
          snapshotMode: 'no_data',
          heartbeatIntervalMs: 0,
          decimalHandlingMode: 'precise',
          tombstonesOnDelete: true,
          maxQueueSize: 0,
          error: `Malformed Debezium CDC directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          connectorName: '',
          snapshotMode: 'no_data',
          heartbeatIntervalMs: 0,
          decimalHandlingMode: 'precise',
          tombstonesOnDelete: true,
          maxQueueSize: 0,
          error: `Invalid Debezium CDC directive key or empty value in "${clause}".`,
        };
      }
      kv[key] = val;
    }

    const connectorName = kv['connectorName'] ?? '';
    const snapshotRaw = kv['snapshotMode'] ?? '';
    const heartbeatMs = Number(kv['heartbeatIntervalMs'] ?? NaN);
    const decimalRaw = kv['decimalHandlingMode'] ?? '';
    const tombstonesRaw = kv['tombstonesOnDelete'] ?? '';
    const maxQueueSize = Number(kv['maxQueueSize'] ?? NaN);

    const validSnapshots = ['no_data', 'initial', 'when_needed', 'never'] as const;
    const validDecimals = ['precise', 'string', 'double'] as const;

    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,125}[a-z0-9])?$/u.test(connectorName) ||
      !(validSnapshots as readonly string[]).includes(snapshotRaw) ||
      !Number.isInteger(heartbeatMs) ||
      heartbeatMs < 500 ||
      heartbeatMs > 300_000 ||
      !(validDecimals as readonly string[]).includes(decimalRaw) ||
      (tombstonesRaw !== 'true' && tombstonesRaw !== 'false') ||
      !Number.isInteger(maxQueueSize) ||
      maxQueueSize < 256 ||
      maxQueueSize > 65_536
    ) {
      return {
        valid: false,
        posture: 'invalid',
        connectorName,
        snapshotMode: 'no_data',
        heartbeatIntervalMs: 0,
        decimalHandlingMode: 'precise',
        tombstonesOnDelete: true,
        maxQueueSize: 0,
        error:
          'Debezium CDC spec requires DNS connectorName, snapshotMode=no_data|initial|when_needed|never, heartbeatIntervalMs (500..300000), decimalHandlingMode=precise|string|double, tombstonesOnDelete=true|false, and maxQueueSize (256..65536).',
      };
    }

    const snapshotMode = snapshotRaw as DebeziumCdcOutboxSlotInspectResult['snapshotMode'];
    const decimalHandlingMode =
      decimalRaw as DebeziumCdcOutboxSlotInspectResult['decimalHandlingMode'];
    const tombstonesOnDelete = tombstonesRaw === 'true';

    if (
      decimalHandlingMode === 'double' ||
      heartbeatMs > 60_000 ||
      maxQueueSize > 32_768
    ) {
      return {
        valid: true,
        posture: 'wal-bloat-or-float-precision-loss-risk',
        connectorName,
        snapshotMode,
        heartbeatIntervalMs: heartbeatMs,
        decimalHandlingMode,
        tombstonesOnDelete,
        maxQueueSize,
      };
    }

    if (
      snapshotMode === 'initial' ||
      !tombstonesOnDelete ||
      heartbeatMs > 15_000 ||
      maxQueueSize > 16_384
    ) {
      return {
        valid: true,
        posture: 'initial-snapshot-lock-or-tombstone-watch',
        connectorName,
        snapshotMode,
        heartbeatIntervalMs: heartbeatMs,
        decimalHandlingMode,
        tombstonesOnDelete,
        maxQueueSize,
      };
    }

    return {
      valid: true,
      posture: 'outbox-precise-decimal-heartbeat-hardened',
      connectorName,
      snapshotMode,
      heartbeatIntervalMs: heartbeatMs,
      decimalHandlingMode,
      tombstonesOnDelete,
      maxQueueSize,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface DebeziumCdcOutboxSlotPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly DebeziumCdcOutboxSlotPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((debeziumSpec: string, analysis: DebeziumCdcOutboxSlotInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'connectorName=ledger-outbox-pg-cdc; snapshotMode=no_data; heartbeatIntervalMs=10000; decimalHandlingMode=precise; tombstonesOnDelete=true; maxQueueSize=8192',
    ),
    presets = DEFAULT_DEBEZIUM_CDC_OUTBOX_SLOT_PRESETS,
    placeholder = 'connectorName=ledger-outbox-pg-cdc; snapshotMode=no_data; heartbeatIntervalMs=10000; decimalHandlingMode=precise; tombstonesOnDelete=true; maxQueueSize=8192',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: DebeziumCdcOutboxSlotPolicyInputProps = $props();

  const analysis = $derived(inspectDebeziumCdcOutboxSlotPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectDebeziumCdcOutboxSlotPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: DebeziumCdcOutboxSlotPosture): string {
    if (p === 'outbox-precise-decimal-heartbeat-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'initial-snapshot-lock-or-tombstone-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: DebeziumCdcOutboxSlotPosture): string {
    if (p === 'outbox-precise-decimal-heartbeat-hardened') {
      return 'DEBEZIUM OUTBOX HARDENED';
    }
    if (p === 'initial-snapshot-lock-or-tombstone-watch') {
      return 'INITIAL SNAPSHOT / TOMBSTONE WATCH';
    }
    if (p === 'wal-bloat-or-float-precision-loss-risk') {
      return 'WAL BLOAT / FLOAT LOSS RISK';
    }
    return 'INVALID DEBEZIUM SPEC';
  }
</script>

<div
  class={cn('svadmin-debezium-cdc-outbox-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="DebeziumCdcOutboxSlotPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-debezium-cdc-outbox-input-field"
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
      data-testid="svadmin-debezium-cdc-outbox-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-debezium-cdc-outbox-meta">
      {#if analysis.valid}
        {analysis.connectorName} · snap={analysis.snapshotMode} · hb={analysis.heartbeatIntervalMs}ms · dec={analysis.decimalHandlingMode} · tombstones={analysis.tombstonesOnDelete} · queue={analysis.maxQueueSize}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-debezium-cdc-outbox-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.debeziumSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
