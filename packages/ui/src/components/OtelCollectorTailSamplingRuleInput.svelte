<script module lang="ts">
  export type OtelTailSamplingPosture =
    | 'memory-limited-error-preserving-tail-sample-hardened'
    | 'high-trace-ring-or-heavy-baseline-egress-watch'
    | 'unbounded-memory-oom-or-blind-error-drop-risk'
    | 'invalid';

  export interface OtelTailSamplingPresetOption {
    readonly label: string;
    readonly otelSpec: string;
  }

  export interface OtelTailSamplingInspectResult {
    readonly valid: boolean;
    readonly posture: OtelTailSamplingPosture;
    readonly pipeline: string;
    readonly memoryLimiterMib: number;
    readonly decisionWaitSec: number;
    readonly numTraces: number;
    readonly errorSamplePct: number;
    readonly baselineSamplePct: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_OTEL_TAIL_SAMPLING_PRESETS: readonly OtelTailSamplingPresetOption[] =
    [
      {
        label: 'Memory-Limited 100% Error + 5% Baseline Hardened',
        otelSpec:
          'pipeline=traces/prod-mesh; memoryLimiterMib=1536; decisionWaitSec=10; numTraces=50000; errorSamplePct=100; baselineSamplePct=5',
      },
      {
        label: '250k Trace Ring / 40% Baseline Egress Watch',
        otelSpec:
          'pipeline=traces/staging-canary; memoryLimiterMib=2048; decisionWaitSec=20; numTraces=250000; errorSamplePct=100; baselineSamplePct=40',
      },
      {
        label: 'No MemoryLimiter OOM & Error Span Drop Risk',
        otelSpec:
          'pipeline=traces/unbounded-collector; memoryLimiterMib=0; decisionWaitSec=90; numTraces=2000000; errorSamplePct=10; baselineSamplePct=100',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectOtelCollectorTailSamplingRuleSpec(
    rawInput: string,
  ): OtelTailSamplingInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        pipeline: '',
        memoryLimiterMib: 0,
        decisionWaitSec: 0,
        numTraces: 0,
        errorSamplePct: 0,
        baselineSamplePct: 0,
        error:
          'OpenTelemetry tail-sampling spec is required (pipeline, memoryLimiterMib, decisionWaitSec, numTraces, errorSamplePct, baselineSamplePct).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        pipeline: '',
        memoryLimiterMib: 0,
        decisionWaitSec: 0,
        numTraces: 0,
        errorSamplePct: 0,
        baselineSamplePct: 0,
        error: 'OpenTelemetry tail-sampling spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          pipeline: '',
          memoryLimiterMib: 0,
          decisionWaitSec: 0,
          numTraces: 0,
          errorSamplePct: 0,
          baselineSamplePct: 0,
          error: `Unsafe prototype token "${bad}" rejected in OpenTelemetry tail-sampling spec.`,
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
          pipeline: '',
          memoryLimiterMib: 0,
          decisionWaitSec: 0,
          numTraces: 0,
          errorSamplePct: 0,
          baselineSamplePct: 0,
          error: `Malformed OpenTelemetry directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          pipeline: '',
          memoryLimiterMib: 0,
          decisionWaitSec: 0,
          numTraces: 0,
          errorSamplePct: 0,
          baselineSamplePct: 0,
          error: `Invalid OpenTelemetry key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const pipeline = kv.get('pipeline') ?? '';
    const memoryLimiterMib = Number(kv.get('memoryLimiterMib') ?? NaN);
    const decisionWaitSec = Number(kv.get('decisionWaitSec') ?? NaN);
    const numTraces = Number(kv.get('numTraces') ?? NaN);
    const errorSamplePct = Number(kv.get('errorSamplePct') ?? NaN);
    const baselineSamplePct = Number(kv.get('baselineSamplePct') ?? NaN);

    if (
      !/^traces(?:\/[a-z0-9][a-z0-9._-]{0,63})?$/u.test(pipeline) ||
      !Number.isInteger(memoryLimiterMib) ||
      memoryLimiterMib < 0 ||
      memoryLimiterMib > 262_144 ||
      !Number.isInteger(decisionWaitSec) ||
      decisionWaitSec < 1 ||
      decisionWaitSec > 300 ||
      !Number.isInteger(numTraces) ||
      numTraces < 100 ||
      numTraces > 10_000_000 ||
      !Number.isFinite(errorSamplePct) ||
      errorSamplePct < 0 ||
      errorSamplePct > 100 ||
      !Number.isFinite(baselineSamplePct) ||
      baselineSamplePct < 0 ||
      baselineSamplePct > 100
    ) {
      return {
        valid: false,
        posture: 'invalid',
        pipeline,
        memoryLimiterMib: 0,
        decisionWaitSec: 0,
        numTraces: 0,
        errorSamplePct: 0,
        baselineSamplePct: 0,
        error:
          'OpenTelemetry spec requires traces[/name] pipeline, memoryLimiterMib (0..262144), decisionWaitSec (1..300), numTraces (100..10000000), and errorSamplePct/baselineSamplePct (0..100).',
      };
    }

    if (
      memoryLimiterMib < 256 ||
      numTraces > 500_000 ||
      decisionWaitSec > 60 ||
      errorSamplePct < 100
    ) {
      return {
        valid: true,
        posture: 'unbounded-memory-oom-or-blind-error-drop-risk',
        pipeline,
        memoryLimiterMib,
        decisionWaitSec,
        numTraces,
        errorSamplePct,
        baselineSamplePct,
      };
    }

    if (numTraces > 100_000 || decisionWaitSec > 15 || baselineSamplePct > 25) {
      return {
        valid: true,
        posture: 'high-trace-ring-or-heavy-baseline-egress-watch',
        pipeline,
        memoryLimiterMib,
        decisionWaitSec,
        numTraces,
        errorSamplePct,
        baselineSamplePct,
      };
    }

    return {
      valid: true,
      posture: 'memory-limited-error-preserving-tail-sample-hardened',
      pipeline,
      memoryLimiterMib,
      decisionWaitSec,
      numTraces,
      errorSamplePct,
      baselineSamplePct,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface OtelCollectorTailSamplingRuleInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly OtelTailSamplingPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((otelSpec: string, analysis: OtelTailSamplingInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'pipeline=traces/prod-mesh; memoryLimiterMib=1536; decisionWaitSec=10; numTraces=50000; errorSamplePct=100; baselineSamplePct=5',
    ),
    presets = DEFAULT_OTEL_TAIL_SAMPLING_PRESETS,
    placeholder = 'pipeline=traces/prod; memoryLimiterMib=1536; decisionWaitSec=10; numTraces=50000; errorSamplePct=100; baselineSamplePct=5',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: OtelCollectorTailSamplingRuleInputProps = $props();

  const analysis = $derived(inspectOtelCollectorTailSamplingRuleSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectOtelCollectorTailSamplingRuleSpec(nextRaw));
  }

  function postureBadgeClass(p: OtelTailSamplingPosture): string {
    if (p === 'memory-limited-error-preserving-tail-sample-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'high-trace-ring-or-heavy-baseline-egress-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: OtelTailSamplingPosture): string {
    if (p === 'memory-limited-error-preserving-tail-sample-hardened') {
      return 'OTEL TAIL-SAMPLE HARDENED';
    }
    if (p === 'high-trace-ring-or-heavy-baseline-egress-watch') {
      return 'TRACE RING / EGRESS WATCH';
    }
    if (p === 'unbounded-memory-oom-or-blind-error-drop-risk') {
      return 'COLLECTOR OOM / DROP RISK';
    }
    return 'INVALID OTEL SPEC';
  }
</script>

<div
  class={cn('svadmin-otel-tail-sampling-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="OtelCollectorTailSamplingRuleInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-otel-tail-sampling-input-field"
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
      data-testid="svadmin-otel-tail-sampling-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-otel-tail-sampling-meta">
      {#if analysis.valid}
        {analysis.pipeline} · memLimit {analysis.memoryLimiterMib}MiB · wait {analysis.decisionWaitSec}s · ring {analysis.numTraces} · err {analysis.errorSamplePct}%
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-otel-tail-sampling-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.otelSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
