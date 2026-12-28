<script module lang="ts">
  export type FluentBitBufferBackpressurePosture =
    | 'filesystem-bounded-chunks-backpressure-hardened'
    | 'high-membuf-or-retry-watch'
    | 'memory-only-drop-or-oom-backpressure-risk'
    | 'invalid';

  export interface FluentBitBufferBackpressurePresetOption {
    readonly label: string;
    readonly fluentBitSpec: string;
  }

  export interface FluentBitBufferBackpressureInspectResult {
    readonly valid: boolean;
    readonly posture: FluentBitBufferBackpressurePosture;
    readonly pipelineName: string;
    readonly storageType: 'filesystem' | 'memory';
    readonly memBufLimitMb: number;
    readonly storageMaxChunksUp: number;
    readonly storageBacklogMemLimitMb: number;
    readonly retryLimit: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_FLUENT_BIT_BUFFER_BACKPRESSURE_PRESETS: readonly FluentBitBufferBackpressurePresetOption[] =
    [
      {
        label: 'Hardened Filesystem Buffer (128MB MemBuf + 96 ChunksUp + Bounded Backlog)',
        fluentBitSpec:
          'pipelineName=k8s-audit-otel-forwarder; storageType=filesystem; memBufLimitMb=128; storageMaxChunksUp=96; storageBacklogMemLimitMb=32; retryLimit=5',
      },
      {
        label: 'High MemBuf Footprint & Extended Output Retry Watch',
        fluentBitSpec:
          'pipelineName=app-stdout-aggregator; storageType=filesystem; memBufLimitMb=512; storageMaxChunksUp=256; storageBacklogMemLimitMb=192; retryLimit=16',
      },
      {
        label: 'Volatile Memory-Only Ring & Unbounded Chunk OOM Drop Risk',
        fluentBitSpec:
          'pipelineName=legacy-daemonset-tail; storageType=memory; memBufLimitMb=2048; storageMaxChunksUp=1024; storageBacklogMemLimitMb=512; retryLimit=24',
      },
    ];

  export function inspectFluentBitBufferBackpressurePolicySpec(
    raw: string | null | undefined,
  ): FluentBitBufferBackpressureInspectResult {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        pipelineName: '',
        storageType: 'filesystem',
        memBufLimitMb: 0,
        storageMaxChunksUp: 0,
        storageBacklogMemLimitMb: 0,
        retryLimit: 0,
        error: 'Fluent Bit buffer backpressure policy spec cannot be empty.',
      };
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        pipelineName: '',
        storageType: 'filesystem',
        memBufLimitMb: 0,
        storageMaxChunksUp: 0,
        storageBacklogMemLimitMb: 0,
        retryLimit: 0,
        error: 'Fluent Bit buffer policy spec rejects CRLF and >2,048 characters.',
      };
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          pipelineName: '',
          storageType: 'filesystem',
          memBufLimitMb: 0,
          storageMaxChunksUp: 0,
          storageBacklogMemLimitMb: 0,
          retryLimit: 0,
          error: `Unsafe prototype token "${bad}" rejected in Fluent Bit buffer policy spec.`,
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
          pipelineName: '',
          storageType: 'filesystem',
          memBufLimitMb: 0,
          storageMaxChunksUp: 0,
          storageBacklogMemLimitMb: 0,
          retryLimit: 0,
          error: `Malformed Fluent Bit buffer directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          pipelineName: '',
          storageType: 'filesystem',
          memBufLimitMb: 0,
          storageMaxChunksUp: 0,
          storageBacklogMemLimitMb: 0,
          retryLimit: 0,
          error: `Invalid Fluent Bit buffer directive key or empty value in "${clause}".`,
        };
      }
      kv[key] = val;
    }

    const pipelineName = kv['pipelineName'] ?? '';
    const storageRaw = kv['storageType'] ?? '';
    const memBufLimitMb = Number(kv['memBufLimitMb'] ?? NaN);
    const storageMaxChunksUp = Number(kv['storageMaxChunksUp'] ?? NaN);
    const storageBacklogMemLimitMb = Number(kv['storageBacklogMemLimitMb'] ?? NaN);
    const retryLimit = Number(kv['retryLimit'] ?? NaN);

    const validStorage = ['filesystem', 'memory'] as const;

    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,125}[a-z0-9])?$/u.test(pipelineName) ||
      !(validStorage as readonly string[]).includes(storageRaw) ||
      !Number.isInteger(memBufLimitMb) ||
      memBufLimitMb < 8 ||
      memBufLimitMb > 4096 ||
      !Number.isInteger(storageMaxChunksUp) ||
      storageMaxChunksUp < 16 ||
      storageMaxChunksUp > 2048 ||
      !Number.isInteger(storageBacklogMemLimitMb) ||
      storageBacklogMemLimitMb < 4 ||
      storageBacklogMemLimitMb > 1024 ||
      !Number.isInteger(retryLimit) ||
      retryLimit < 1 ||
      retryLimit > 32
    ) {
      return {
        valid: false,
        posture: 'invalid',
        pipelineName,
        storageType: 'filesystem',
        memBufLimitMb: 0,
        storageMaxChunksUp: 0,
        storageBacklogMemLimitMb: 0,
        retryLimit: 0,
        error:
          'Fluent Bit spec requires DNS pipelineName, storageType=filesystem|memory, memBufLimitMb (8..4096), storageMaxChunksUp (16..2048), storageBacklogMemLimitMb (4..1024), and retryLimit (1..32).',
      };
    }

    const storageType =
      storageRaw as FluentBitBufferBackpressureInspectResult['storageType'];

    if (
      storageType === 'memory' ||
      memBufLimitMb > 1024 ||
      storageMaxChunksUp > 512
    ) {
      return {
        valid: true,
        posture: 'memory-only-drop-or-oom-backpressure-risk',
        pipelineName,
        storageType,
        memBufLimitMb,
        storageMaxChunksUp,
        storageBacklogMemLimitMb,
        retryLimit,
      };
    }

    if (
      memBufLimitMb > 256 ||
      storageMaxChunksUp > 128 ||
      storageBacklogMemLimitMb > 128 ||
      retryLimit > 10
    ) {
      return {
        valid: true,
        posture: 'high-membuf-or-retry-watch',
        pipelineName,
        storageType,
        memBufLimitMb,
        storageMaxChunksUp,
        storageBacklogMemLimitMb,
        retryLimit,
      };
    }

    return {
      valid: true,
      posture: 'filesystem-bounded-chunks-backpressure-hardened',
      pipelineName,
      storageType,
      memBufLimitMb,
      storageMaxChunksUp,
      storageBacklogMemLimitMb,
      retryLimit,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface FluentBitBufferBackpressurePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly FluentBitBufferBackpressurePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          fluentBitSpec: string,
          analysis: FluentBitBufferBackpressureInspectResult,
        ) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'pipelineName=k8s-audit-otel-forwarder; storageType=filesystem; memBufLimitMb=128; storageMaxChunksUp=96; storageBacklogMemLimitMb=32; retryLimit=5',
    ),
    presets = DEFAULT_FLUENT_BIT_BUFFER_BACKPRESSURE_PRESETS,
    placeholder = 'pipelineName=k8s-audit-otel-forwarder; storageType=filesystem; memBufLimitMb=128; storageMaxChunksUp=96; storageBacklogMemLimitMb=32; retryLimit=5',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: FluentBitBufferBackpressurePolicyInputProps = $props();

  const analysis = $derived(inspectFluentBitBufferBackpressurePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectFluentBitBufferBackpressurePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: FluentBitBufferBackpressurePosture): string {
    if (p === 'filesystem-bounded-chunks-backpressure-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'high-membuf-or-retry-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: FluentBitBufferBackpressurePosture): string {
    if (p === 'filesystem-bounded-chunks-backpressure-hardened') {
      return 'FLUENT BIT FS BUFFER HARDENED';
    }
    if (p === 'high-membuf-or-retry-watch') {
      return 'HIGH MEMBUF / RETRY WATCH';
    }
    if (p === 'memory-only-drop-or-oom-backpressure-risk') {
      return 'MEMORY-ONLY / OOM DROP RISK';
    }
    return 'INVALID FLUENT BIT SPEC';
  }
</script>

<div
  class={cn('svadmin-fluentbit-buffer-backpressure-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="FluentBitBufferBackpressurePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-fluentbit-buffer-backpressure-input-field"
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
      data-testid="svadmin-fluentbit-buffer-backpressure-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-fluentbit-buffer-backpressure-meta">
      {#if analysis.valid}
        {analysis.pipelineName} · store={analysis.storageType} · memBuf={analysis.memBufLimitMb}MB · chunksUp={analysis.storageMaxChunksUp} · backlog={analysis.storageBacklogMemLimitMb}MB · retry={analysis.retryLimit}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-fluentbit-buffer-backpressure-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.fluentBitSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
