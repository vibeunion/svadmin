<script module lang="ts">
  export type SeatunnelZetaCheckpointCdcBackpressurePosture =
    | 'zeta-checkpoint-hdfs-cdc-serverid-dynamic-slot-hardened'
    | 'tight-checkpoint-timeout-or-static-slot-wait-watch'
    | 'deprecated-localfile-or-cdc-backpressure-stall-risk'
    | 'invalid';

  export interface SeatunnelZetaPolicyPresetOption {
    readonly label: string;
    readonly seatunnelZetaPolicySpec: string;
  }

  export interface SeatunnelZetaPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: SeatunnelZetaCheckpointCdcBackpressurePosture;
    readonly engineJobProfile: string;
    readonly checkpointIntervalMs: number;
    readonly checkpointTimeoutMs: number;
    readonly checkpointStoragePlugin: 's3' | 'oss' | 'hdfs' | 'gcs' | 'cos' | 'localfile';
    readonly storageNamespace: string;
    readonly maxRetainedCheckpoints: number;
    readonly dynamicSlotEnabled: boolean;
    readonly jobScheduleStrategy: 'REJECT' | 'WAIT';
    readonly exactlyOnceEnabled: boolean;
    readonly cdcParallelism: number;
    readonly serverIdSpanWidth: number;
    readonly startupMode: 'initial' | 'earliest' | 'latest' | 'specific' | 'snapshot-only';
    readonly stopMode: 'never' | 'latest' | 'specific';
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_SEATUNNEL_ZETA_CHECKPOINT_CDC_BACKPRESSURE_PRESETS: readonly SeatunnelZetaPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Apache SeaTunnel 2.3.9+ Zeta Engine (S3 HDFS-Plugin /seatunnel/ckpt/ + 30s/300s Checkpoint + DynamicSlot REJECT + CDC ServerId Span 16 >= 8)',
        seatunnelZetaPolicySpec:
          'engineJobProfile=mysql_cdc_paimon_zeta; checkpointIntervalMs=300000; checkpointTimeoutMs=30000; checkpointStoragePlugin=s3; storageNamespace=/seatunnel/checkpoint/; maxRetainedCheckpoints=20; dynamicSlotEnabled=true; jobScheduleStrategy=REJECT; exactlyOnceEnabled=true; cdcParallelism=8; serverIdSpanWidth=16; startupMode=initial; stopMode=never',
      },
      {
        label:
          'Static Fixed-Slot WAIT Strategy & Tight 75% Checkpoint Timeout Ratio Watch',
        seatunnelZetaPolicySpec:
          'engineJobProfile=orders_binlog_sync; checkpointIntervalMs=60000; checkpointTimeoutMs=46000; checkpointStoragePlugin=hdfs; storageNamespace=/seatunnel/orders_ckpt/; maxRetainedCheckpoints=5; dynamicSlotEnabled=false; jobScheduleStrategy=WAIT; exactlyOnceEnabled=true; cdcParallelism=6; serverIdSpanWidth=8; startupMode=initial; stopMode=never',
      },
      {
        label:
          'Deprecated LocalFile Split-Brain Storage & Low Retained Checkpoints Backpressure Risk',
        seatunnelZetaPolicySpec:
          'engineJobProfile=unsafe_local_cdc; checkpointIntervalMs=30000; checkpointTimeoutMs=27000; checkpointStoragePlugin=localfile; storageNamespace=/tmp/seatunnel_ckpt/; maxRetainedCheckpoints=1; dynamicSlotEnabled=true; jobScheduleStrategy=REJECT; exactlyOnceEnabled=false; cdcParallelism=8; serverIdSpanWidth=2; startupMode=latest; stopMode=never',
      },
    ];

  export function inspectSeatunnelZetaCheckpointCdcBackpressurePolicySpec(
    raw: string | null | undefined,
  ): SeatunnelZetaPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      engineJobProfile = '',
    ): SeatunnelZetaPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      engineJobProfile,
      checkpointIntervalMs: 300000,
      checkpointTimeoutMs: 30000,
      checkpointStoragePlugin: 's3',
      storageNamespace: '/seatunnel/checkpoint/',
      maxRetainedCheckpoints: 20,
      dynamicSlotEnabled: true,
      jobScheduleStrategy: 'REJECT',
      exactlyOnceEnabled: true,
      cdcParallelism: 8,
      serverIdSpanWidth: 16,
      startupMode: 'initial',
      stopMode: 'never',
      error,
    });

    if (!trimmed) {
      return invalidBase(
        'Apache SeaTunnel 2.3.9+ Zeta checkpoint & MySQL CDC backpressure policy specification is required.',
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

    const parseBool = (key: string): boolean | null => {
      const v = kv[key];
      if (v === 'true') return true;
      if (v === 'false') return false;
      return null;
    };

    const profile = kv['engineJobProfile'] ?? '';
    if (!/^[A-Za-z0-9_.-]{3,80}$/.test(profile)) {
      return invalidBase(
        'engineJobProfile must be 3..80 alphanumeric/dot/underscore/hyphen characters.',
      );
    }

    const intervalMs = Number(kv['checkpointIntervalMs']);
    const timeoutMs = Number(kv['checkpointTimeoutMs']);
    if (
      !Number.isInteger(intervalMs) ||
      intervalMs < 1000 ||
      intervalMs > 3600000 ||
      !Number.isInteger(timeoutMs) ||
      timeoutMs < 500 ||
      timeoutMs >= intervalMs
    ) {
      return invalidBase(
        'SeaTunnel Zeta requires integer 500 <= checkpointTimeoutMs < checkpointIntervalMs <= 3600000.',
        profile,
      );
    }

    const storagePlugin = kv['checkpointStoragePlugin'];
    if (
      storagePlugin !== 's3' &&
      storagePlugin !== 'oss' &&
      storagePlugin !== 'hdfs' &&
      storagePlugin !== 'gcs' &&
      storagePlugin !== 'cos' &&
      storagePlugin !== 'localfile'
    ) {
      return invalidBase(
        'checkpointStoragePlugin must be s3, oss, hdfs, gcs, cos, or localfile.',
        profile,
      );
    }

    const ns = kv['storageNamespace'] ?? '';
    if (ns.length < 2 || !ns.endsWith('/') || !/^[A-Za-z0-9_./:-]+$/.test(ns)) {
      return invalidBase(
        'SeaTunnel Zeta plugin-config.namespace must be a clean path ending with a trailing slash "/".',
        profile,
      );
    }

    const maxRetained = Number(kv['maxRetainedCheckpoints']);
    if (!Number.isInteger(maxRetained) || maxRetained < 1 || maxRetained > 200) {
      return invalidBase('maxRetainedCheckpoints must be an integer in 1..200.', profile);
    }

    const dynamicSlot = parseBool('dynamicSlotEnabled');
    const exactlyOnce = parseBool('exactlyOnceEnabled');
    if (dynamicSlot === null || exactlyOnce === null) {
      return invalidBase(
        'dynamicSlotEnabled and exactlyOnceEnabled must be explicit booleans (true|false).',
        profile,
      );
    }

    const scheduleStrategy = kv['jobScheduleStrategy'];
    if (scheduleStrategy !== 'REJECT' && scheduleStrategy !== 'WAIT') {
      return invalidBase('jobScheduleStrategy must be REJECT or WAIT.', profile);
    }
    if (dynamicSlot && scheduleStrategy === 'WAIT') {
      return invalidBase(
        'SeaTunnel Zeta dynamic-slot=true strictly requires job-schedule-strategy=REJECT (WAIT is only valid with static fixed slot-num).',
        profile,
      );
    }

    const parallelism = Number(kv['cdcParallelism']);
    const serverIdSpan = Number(kv['serverIdSpanWidth']);
    if (
      !Number.isInteger(parallelism) ||
      parallelism < 1 ||
      parallelism > 256 ||
      !Number.isInteger(serverIdSpan) ||
      serverIdSpan < 1 ||
      serverIdSpan > 65536
    ) {
      return invalidBase(
        'cdcParallelism (1..256) and serverIdSpanWidth (1..65536) must be integers.',
        profile,
      );
    }
    if (exactlyOnce && serverIdSpan < parallelism) {
      return invalidBase(
        'MySQL CDC exactly_once parallel snapshot/binlog reading requires serverIdSpanWidth >= cdcParallelism.',
        profile,
      );
    }

    const startupMode = kv['startupMode'];
    if (
      startupMode !== 'initial' &&
      startupMode !== 'earliest' &&
      startupMode !== 'latest' &&
      startupMode !== 'specific' &&
      startupMode !== 'snapshot-only'
    ) {
      return invalidBase(
        'startupMode must be initial, earliest, latest, specific, or snapshot-only.',
        profile,
      );
    }

    const stopMode = kv['stopMode'];
    if (stopMode !== 'never' && stopMode !== 'latest' && stopMode !== 'specific') {
      return invalidBase('stopMode must be never, latest, or specific.', profile);
    }
    if (startupMode === 'snapshot-only' && stopMode !== 'never') {
      return invalidBase(
        'SeaTunnel CDC startup.mode=snapshot-only requires stop.mode=never.',
        profile,
      );
    }

    let posture: SeatunnelZetaCheckpointCdcBackpressurePosture =
      'zeta-checkpoint-hdfs-cdc-serverid-dynamic-slot-hardened';
    if (
      storagePlugin === 'localfile' ||
      maxRetained < 3 ||
      !exactlyOnce ||
      serverIdSpan < parallelism ||
      timeoutMs > intervalMs * 0.85
    ) {
      posture = 'deprecated-localfile-or-cdc-backpressure-stall-risk';
    } else if (!dynamicSlot || scheduleStrategy === 'WAIT' || timeoutMs > intervalMs * 0.7) {
      posture = 'tight-checkpoint-timeout-or-static-slot-wait-watch';
    }

    return {
      valid: true,
      posture,
      engineJobProfile: profile,
      checkpointIntervalMs: intervalMs,
      checkpointTimeoutMs: timeoutMs,
      checkpointStoragePlugin: storagePlugin,
      storageNamespace: ns,
      maxRetainedCheckpoints: maxRetained,
      dynamicSlotEnabled: dynamicSlot,
      jobScheduleStrategy: scheduleStrategy,
      exactlyOnceEnabled: exactlyOnce,
      cdcParallelism: parallelism,
      serverIdSpanWidth: serverIdSpan,
      startupMode,
      stopMode,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface SeatunnelZetaCheckpointCdcBackpressurePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly SeatunnelZetaPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          seatunnelZetaPolicySpec: string,
          analysis: SeatunnelZetaPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_SEATUNNEL_SPEC =
    'engineJobProfile=mysql_cdc_paimon_zeta; checkpointIntervalMs=300000; checkpointTimeoutMs=30000; checkpointStoragePlugin=s3; storageNamespace=/seatunnel/checkpoint/; maxRetainedCheckpoints=20; dynamicSlotEnabled=true; jobScheduleStrategy=REJECT; exactlyOnceEnabled=true; cdcParallelism=8; serverIdSpanWidth=16; startupMode=initial; stopMode=never';

  let {
    id,
    name,
    value = $bindable(DEFAULT_SEATUNNEL_SPEC),
    presets = DEFAULT_SEATUNNEL_ZETA_CHECKPOINT_CDC_BACKPRESSURE_PRESETS,
    placeholder = DEFAULT_SEATUNNEL_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: SeatunnelZetaCheckpointCdcBackpressurePolicyInputProps = $props();

  const analysis = $derived(inspectSeatunnelZetaCheckpointCdcBackpressurePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectSeatunnelZetaCheckpointCdcBackpressurePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: SeatunnelZetaCheckpointCdcBackpressurePosture): string {
    if (p === 'zeta-checkpoint-hdfs-cdc-serverid-dynamic-slot-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'tight-checkpoint-timeout-or-static-slot-wait-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: SeatunnelZetaCheckpointCdcBackpressurePosture): string {
    if (p === 'zeta-checkpoint-hdfs-cdc-serverid-dynamic-slot-hardened') {
      return 'SEATUNNEL ZETA+CDC HARDENED';
    }
    if (p === 'tight-checkpoint-timeout-or-static-slot-wait-watch') {
      return 'CHECKPOINT TIMEOUT / WAIT WATCH';
    }
    if (p === 'deprecated-localfile-or-cdc-backpressure-stall-risk') {
      return 'LOCALFILE / CDC BACKPRESSURE RISK';
    }
    return 'INVALID SEATUNNEL POLICY';
  }
</script>

<div
  class={cn('svadmin-seatunnel-zeta-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="SeatunnelZetaCheckpointCdcBackpressurePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-seatunnel-zeta-policy-input-field"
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
      data-testid="svadmin-seatunnel-zeta-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Apache SeaTunnel Zeta checkpoint and CDC backpressure presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.seatunnelZetaPolicySpec)}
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
      job={analysis.engineJobProfile} · ckpt={analysis.checkpointTimeoutMs}/{analysis.checkpointIntervalMs}ms · store={analysis.checkpointStoragePlugin}:{analysis.storageNamespace} (keep={analysis.maxRetainedCheckpoints}) · serverIdSpan={analysis.serverIdSpanWidth}/{analysis.cdcParallelism}
    </p>
  {/if}
</div>
