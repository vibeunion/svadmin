<script module lang="ts">
  export type FlinkCheckpointStatePosture =
    | 'exactly-once-incremental-rocksdb-unaligned-pause-hardened'
    | 'aligned-barriers-or-short-pause-watch'
    | 'at-least-once-no-pause-or-delete-on-cancel-risk'
    | 'invalid';

  export interface FlinkCheckpointStatePresetOption {
    readonly label: string;
    readonly flinkSpec: string;
  }

  export interface FlinkCheckpointStateInspectResult {
    readonly valid: boolean;
    readonly posture: FlinkCheckpointStatePosture;
    readonly jobPipeline: string;
    readonly mode: 'EXACTLY_ONCE' | 'AT_LEAST_ONCE';
    readonly checkpointIntervalSec: number;
    readonly minPauseSec: number;
    readonly incrementalRocksDb: boolean;
    readonly unalignedCheckpoints: boolean;
    readonly retainOnCancel: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_FLINK_CHECKPOINT_STATE_PRESETS: readonly FlinkCheckpointStatePresetOption[] =
    [
      {
        label: 'Hardened Flink Streaming (EXACTLY_ONCE + Incremental RocksDB + Unaligned + Retain)',
        flinkSpec:
          'jobPipeline=payments-fraud-enrichment; mode=EXACTLY_ONCE; checkpointIntervalSec=60; minPauseSec=30; incrementalRocksDb=true; unalignedCheckpoints=true; retainOnCancel=true',
      },
      {
        label: 'Aligned Barriers + Short Min-Pause Backpressure Watch',
        flinkSpec:
          'jobPipeline=clickstream-session-agg; mode=EXACTLY_ONCE; checkpointIntervalSec=60; minPauseSec=15; incrementalRocksDb=true; unalignedCheckpoints=false; retainOnCancel=true',
      },
      {
        label: 'AT_LEAST_ONCE + Zero Min-Pause Storm & Delete-on-Cancel State Loss Risk',
        flinkSpec:
          'jobPipeline=orders-ledger-sink; mode=AT_LEAST_ONCE; checkpointIntervalSec=5; minPauseSec=0; incrementalRocksDb=false; unalignedCheckpoints=false; retainOnCancel=false',
      },
    ];

  export function inspectFlinkCheckpointStatePolicySpec(
    raw: string | null | undefined,
  ): FlinkCheckpointStateInspectResult {
    const trimmed = (raw ?? '').trim();
    if (!trimmed || /[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        jobPipeline: '',
        mode: 'EXACTLY_ONCE',
        checkpointIntervalSec: 0,
        minPauseSec: 0,
        incrementalRocksDb: false,
        unalignedCheckpoints: false,
        retainOnCancel: false,
        error: 'Flink checkpoint spec must be a single non-empty line <=2,048 characters.',
      };
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          jobPipeline: '',
          mode: 'EXACTLY_ONCE',
          checkpointIntervalSec: 0,
          minPauseSec: 0,
          incrementalRocksDb: false,
          unalignedCheckpoints: false,
          retainOnCancel: false,
          error: `Unsafe prototype token "${bad}" rejected in Flink checkpoint spec.`,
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
          jobPipeline: '',
          mode: 'EXACTLY_ONCE',
          checkpointIntervalSec: 0,
          minPauseSec: 0,
          incrementalRocksDb: false,
          unalignedCheckpoints: false,
          retainOnCancel: false,
          error: `Malformed Flink checkpoint directive "${clause}".`,
        };
      }
      kv.set(clause.slice(0, eq).trim(), clause.slice(eq + 1).trim());
    }

    const jobPipeline = kv.get('jobPipeline') ?? '';
    const mode = kv.get('mode') ?? '';
    const checkpointIntervalSec = Number(kv.get('checkpointIntervalSec') ?? NaN);
    const minPauseSec = Number(kv.get('minPauseSec') ?? NaN);
    const incRaw = kv.get('incrementalRocksDb') ?? '';
    const unalignedRaw = kv.get('unalignedCheckpoints') ?? '';
    const retainRaw = kv.get('retainOnCancel') ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,118}[a-z0-9])?$/u.test(jobPipeline) ||
      (mode !== 'EXACTLY_ONCE' && mode !== 'AT_LEAST_ONCE') ||
      !Number.isInteger(checkpointIntervalSec) ||
      checkpointIntervalSec < 1 ||
      checkpointIntervalSec > 3600 ||
      !Number.isInteger(minPauseSec) ||
      minPauseSec < 0 ||
      minPauseSec > 3600 ||
      (incRaw !== 'true' && incRaw !== 'false') ||
      (unalignedRaw !== 'true' && unalignedRaw !== 'false') ||
      (retainRaw !== 'true' && retainRaw !== 'false')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        jobPipeline,
        mode: 'EXACTLY_ONCE',
        checkpointIntervalSec: 0,
        minPauseSec: 0,
        incrementalRocksDb: false,
        unalignedCheckpoints: false,
        retainOnCancel: false,
        error:
          'Flink spec requires jobPipeline, mode=EXACTLY_ONCE|AT_LEAST_ONCE, checkpointIntervalSec (1..3600), minPauseSec (0..3600), incrementalRocksDb, unalignedCheckpoints, and retainOnCancel booleans.',
      };
    }

    const incrementalRocksDb = incRaw === 'true';
    const unalignedCheckpoints = unalignedRaw === 'true';
    const retainOnCancel = retainRaw === 'true';

    if (
      mode === 'AT_LEAST_ONCE' ||
      !retainOnCancel ||
      !incrementalRocksDb ||
      minPauseSec < 5 ||
      checkpointIntervalSec < 10
    ) {
      return {
        valid: true,
        posture: 'at-least-once-no-pause-or-delete-on-cancel-risk',
        jobPipeline,
        mode,
        checkpointIntervalSec,
        minPauseSec,
        incrementalRocksDb,
        unalignedCheckpoints,
        retainOnCancel,
      };
    }

    if (
      !unalignedCheckpoints ||
      minPauseSec < checkpointIntervalSec * 0.5 ||
      checkpointIntervalSec > 300
    ) {
      return {
        valid: true,
        posture: 'aligned-barriers-or-short-pause-watch',
        jobPipeline,
        mode,
        checkpointIntervalSec,
        minPauseSec,
        incrementalRocksDb,
        unalignedCheckpoints,
        retainOnCancel,
      };
    }

    return {
      valid: true,
      posture: 'exactly-once-incremental-rocksdb-unaligned-pause-hardened',
      jobPipeline,
      mode,
      checkpointIntervalSec,
      minPauseSec,
      incrementalRocksDb,
      unalignedCheckpoints,
      retainOnCancel,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface FlinkCheckpointStatePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly FlinkCheckpointStatePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((flinkSpec: string, analysis: FlinkCheckpointStateInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'jobPipeline=payments-fraud-enrichment; mode=EXACTLY_ONCE; checkpointIntervalSec=60; minPauseSec=30; incrementalRocksDb=true; unalignedCheckpoints=true; retainOnCancel=true',
    ),
    presets = DEFAULT_FLINK_CHECKPOINT_STATE_PRESETS,
    placeholder = 'jobPipeline=payments-fraud-enrichment; mode=EXACTLY_ONCE; checkpointIntervalSec=60; minPauseSec=30; incrementalRocksDb=true; unalignedCheckpoints=true; retainOnCancel=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: FlinkCheckpointStatePolicyInputProps = $props();

  const analysis = $derived(inspectFlinkCheckpointStatePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectFlinkCheckpointStatePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: FlinkCheckpointStatePosture): string {
    if (p === 'exactly-once-incremental-rocksdb-unaligned-pause-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'aligned-barriers-or-short-pause-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: FlinkCheckpointStatePosture): string {
    if (p === 'exactly-once-incremental-rocksdb-unaligned-pause-hardened') {
      return 'FLINK STATE HARDENED';
    }
    if (p === 'aligned-barriers-or-short-pause-watch') {
      return 'BARRIER / PAUSE WATCH';
    }
    if (p === 'at-least-once-no-pause-or-delete-on-cancel-risk') {
      return 'CHECKPOINT STORM / LOSS RISK';
    }
    return 'INVALID FLINK SPEC';
  }
</script>

<div
  class={cn('svadmin-flink-checkpoint-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="FlinkCheckpointStatePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-flink-checkpoint-input-field"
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
      data-testid="svadmin-flink-checkpoint-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-flink-checkpoint-meta">
      {#if analysis.valid}
        {analysis.jobPipeline} · {analysis.mode} · every {analysis.checkpointIntervalSec}s (pause {analysis.minPauseSec}s) · rocksdb={analysis.incrementalRocksDb}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-flink-checkpoint-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.flinkSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
