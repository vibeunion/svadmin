<script module lang="ts">
  export type PostgresLogicalSlotPosture =
    | 'bounded-wal-ha-failover-hardened'
    | 'non-failover-or-wide-wal-cap-watch'
    | 'unbounded-wal-disk-exhaustion-risk'
    | 'invalid';

  export interface PostgresLogicalSlotPresetOption {
    readonly label: string;
    readonly slotSpec: string;
  }

  export interface PostgresLogicalSlotInspectResult {
    readonly valid: boolean;
    readonly posture: PostgresLogicalSlotPosture;
    readonly slotName: string;
    readonly plugin: 'pgoutput' | 'wal2json' | 'test_decoding';
    readonly maxSlotWalKeepMb: number;
    readonly failoverEnabled: boolean;
    readonly twoPhaseEnabled: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_POSTGRES_LOGICAL_SLOT_PRESETS: readonly PostgresLogicalSlotPresetOption[] =
    [
      {
        label: 'Bounded WAL + PG17 Failover Hardened',
        slotSpec:
          'slotName=cdc_orders_v1; plugin=pgoutput; maxSlotWalKeepMb=16384; failover=true; twoPhase=true',
      },
      {
        label: 'Non-Failover Wide WAL Cap Watch',
        slotSpec:
          'slotName=analytics_sink; plugin=wal2json; maxSlotWalKeepMb=131072; failover=false; twoPhase=false',
      },
      {
        label: 'Unbounded -1 WAL Disk Exhaustion Risk',
        slotSpec:
          'slotName=legacy_debezium; plugin=test_decoding; maxSlotWalKeepMb=-1; failover=false; twoPhase=false',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectPostgresLogicalReplicationSlotSpec(
    rawInput: string,
  ): PostgresLogicalSlotInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        slotName: '',
        plugin: 'pgoutput',
        maxSlotWalKeepMb: 0,
        failoverEnabled: false,
        twoPhaseEnabled: false,
        error:
          'PostgreSQL logical replication slot spec is required (slotName, plugin, maxSlotWalKeepMb, failover, twoPhase).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        slotName: '',
        plugin: 'pgoutput',
        maxSlotWalKeepMb: 0,
        failoverEnabled: false,
        twoPhaseEnabled: false,
        error: 'PostgreSQL logical slot spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          slotName: '',
          plugin: 'pgoutput',
          maxSlotWalKeepMb: 0,
          failoverEnabled: false,
          twoPhaseEnabled: false,
          error: `Unsafe prototype token "${bad}" rejected in PostgreSQL logical slot spec.`,
        };
      }
    }

    const kv = new Map<string, string>();
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          slotName: '',
          plugin: 'pgoutput',
          maxSlotWalKeepMb: 0,
          failoverEnabled: false,
          twoPhaseEnabled: false,
          error: `Malformed PostgreSQL logical slot directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          slotName: '',
          plugin: 'pgoutput',
          maxSlotWalKeepMb: 0,
          failoverEnabled: false,
          twoPhaseEnabled: false,
          error: `Invalid PostgreSQL logical slot key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const slotName = kv.get('slotName') ?? '';
    const pluginRaw = kv.get('plugin') ?? '';
    const maxWal = Number(kv.get('maxSlotWalKeepMb') ?? NaN);
    const failoverRaw = kv.get('failover') ?? '';
    const twoPhaseRaw = kv.get('twoPhase') ?? '';

    if (
      !/^[a-z_][a-z0-9_]{1,62}$/u.test(slotName) ||
      (pluginRaw !== 'pgoutput' &&
        pluginRaw !== 'wal2json' &&
        pluginRaw !== 'test_decoding') ||
      !Number.isInteger(maxWal) ||
      (maxWal !== -1 && (maxWal < 64 || maxWal > 1_048_576)) ||
      (failoverRaw !== 'true' && failoverRaw !== 'false') ||
      (twoPhaseRaw !== 'true' && twoPhaseRaw !== 'false')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        slotName,
        plugin: 'pgoutput',
        maxSlotWalKeepMb: 0,
        failoverEnabled: false,
        twoPhaseEnabled: false,
        error:
          'Logical slot requires lowercase PostgreSQL slotName, plugin=pgoutput|wal2json|test_decoding, maxSlotWalKeepMb (-1 or 64..1048576), failover=true|false, and twoPhase=true|false.',
      };
    }

    const failoverEnabled = failoverRaw === 'true';
    const twoPhaseEnabled = twoPhaseRaw === 'true';

    if (maxWal === -1 || pluginRaw === 'test_decoding') {
      return {
        valid: true,
        posture: 'unbounded-wal-disk-exhaustion-risk',
        slotName,
        plugin: pluginRaw,
        maxSlotWalKeepMb: maxWal,
        failoverEnabled,
        twoPhaseEnabled,
      };
    }

    if (!failoverEnabled || maxWal > 65_536 || pluginRaw !== 'pgoutput') {
      return {
        valid: true,
        posture: 'non-failover-or-wide-wal-cap-watch',
        slotName,
        plugin: pluginRaw,
        maxSlotWalKeepMb: maxWal,
        failoverEnabled,
        twoPhaseEnabled,
      };
    }

    return {
      valid: true,
      posture: 'bounded-wal-ha-failover-hardened',
      slotName,
      plugin: pluginRaw,
      maxSlotWalKeepMb: maxWal,
      failoverEnabled,
      twoPhaseEnabled,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface PostgresLogicalReplicationSlotInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly PostgresLogicalSlotPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((slotSpec: string, analysis: PostgresLogicalSlotInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'slotName=cdc_orders_v1; plugin=pgoutput; maxSlotWalKeepMb=16384; failover=true; twoPhase=true',
    ),
    presets = DEFAULT_POSTGRES_LOGICAL_SLOT_PRESETS,
    placeholder = 'slotName=cdc_slot; plugin=pgoutput; maxSlotWalKeepMb=16384; failover=true; twoPhase=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: PostgresLogicalReplicationSlotInputProps = $props();

  const analysis = $derived(inspectPostgresLogicalReplicationSlotSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectPostgresLogicalReplicationSlotSpec(nextRaw));
  }

  function postureBadgeClass(p: PostgresLogicalSlotPosture): string {
    if (p === 'bounded-wal-ha-failover-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'non-failover-or-wide-wal-cap-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: PostgresLogicalSlotPosture): string {
    if (p === 'bounded-wal-ha-failover-hardened') {
      return 'PG17 SLOT HARDENED';
    }
    if (p === 'non-failover-or-wide-wal-cap-watch') {
      return 'FAILOVER / WAL WATCH';
    }
    if (p === 'unbounded-wal-disk-exhaustion-risk') {
      return 'UNBOUNDED WAL RISK';
    }
    return 'INVALID PG SLOT';
  }
</script>

<div
  class={cn('svadmin-pg-logical-slot-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="PostgresLogicalReplicationSlotInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-pg-slot-input-field"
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
      data-testid="svadmin-pg-slot-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-pg-slot-meta">
      {#if analysis.valid}
        {analysis.slotName} · {analysis.plugin} · walCap {analysis.maxSlotWalKeepMb}MB · failover {analysis.failoverEnabled} · 2PC {analysis.twoPhaseEnabled}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-pg-slot-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.slotSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
