<script module lang="ts">
  export type TensorrtLlmInflightBatchKvCachePosture =
    | 'trtllm-fp8-inflight-noevict-lora-isolated-hardened'
    | 'max-utilization-eviction-or-fp16-kv-watch'
    | 'unchunked-oom-or-shared-lora-leak-risk'
    | 'invalid';

  export interface TensorrtLlmInflightBatchPresetOption {
    readonly label: string;
    readonly trtllmSpec: string;
  }

  export interface TensorrtLlmInflightBatchInspectResult {
    readonly valid: boolean;
    readonly posture: TensorrtLlmInflightBatchKvCachePosture;
    readonly engineProfile: string;
    readonly kvCacheQuantMode: 'fp8_e4m3' | 'int8_kv' | 'fp16_unquantized';
    readonly maxNumTokens: number;
    readonly kvCacheFreeGpuMemFraction: number;
    readonly schedulerPolicy: 'guaranteed_no_evict' | 'max_utilization';
    readonly enableChunkedContext: boolean;
    readonly enforceLoraCacheIsolation: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_QUANT = new Set(['fp8_e4m3', 'int8_kv', 'fp16_unquantized']);
  const ALLOWED_SCHED = new Set(['guaranteed_no_evict', 'max_utilization']);

  export const DEFAULT_TENSORRT_LLM_INFLIGHT_BATCH_KV_CACHE_PRESETS: readonly TensorrtLlmInflightBatchPresetOption[] =
    [
      {
        label: 'Hardened TRT-LLM (FP8 E4M3 KV + Guaranteed No-Evict + Chunked Context + LoRA Cache Isolation)',
        trtllmSpec:
          'engineProfile=trtllm-llama3-70b-tp4-prod; kvCacheQuantMode=fp8_e4m3; maxNumTokens=16384; kvCacheFreeGpuMemFraction=0.85; schedulerPolicy=guaranteed_no_evict; enableChunkedContext=true; enforceLoraCacheIsolation=true',
      },
      {
        label: 'Max-Utilization Scheduler & FP16 Unquantized KV Watch',
        trtllmSpec:
          'engineProfile=trtllm-qwen-32b-tp2-stage; kvCacheQuantMode=fp16_unquantized; maxNumTokens=24576; kvCacheFreeGpuMemFraction=0.88; schedulerPolicy=max_utilization; enableChunkedContext=true; enforceLoraCacheIsolation=true',
      },
      {
        label: 'Unchunked High-Mem OOM & Shared Multi-Tenant LoRA Leak Risk',
        trtllmSpec:
          'engineProfile=trtllm-shared-unsafe; kvCacheQuantMode=fp16_unquantized; maxNumTokens=65536; kvCacheFreeGpuMemFraction=0.94; schedulerPolicy=max_utilization; enableChunkedContext=false; enforceLoraCacheIsolation=false',
      },
    ];

  export function inspectTensorrtLlmInflightBatchKvCachePolicySpec(
    raw: string | null | undefined,
  ): TensorrtLlmInflightBatchInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      engineProfile = '',
    ): TensorrtLlmInflightBatchInspectResult => ({
      valid: false,
      posture: 'invalid',
      engineProfile,
      kvCacheQuantMode: 'fp8_e4m3',
      maxNumTokens: 16384,
      kvCacheFreeGpuMemFraction: 0.85,
      schedulerPolicy: 'guaranteed_no_evict',
      enableChunkedContext: true,
      enforceLoraCacheIsolation: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('TensorRT-LLM in-flight batching & KV-cache policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('TensorRT-LLM policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in TensorRT-LLM policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed TensorRT-LLM directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid TensorRT-LLM directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const engineProfile = kv['engineProfile'] ?? '';
    const quantRaw = kv['kvCacheQuantMode'] ?? '';
    const maxNumTokens = Number(kv['maxNumTokens'] ?? NaN);
    const memFrac = Number(kv['kvCacheFreeGpuMemFraction'] ?? NaN);
    const schedRaw = kv['schedulerPolicy'] ?? '';
    const chunkedRaw = kv['enableChunkedContext'] ?? '';
    const loraIsoRaw = kv['enforceLoraCacheIsolation'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(engineProfile) ||
      !ALLOWED_QUANT.has(quantRaw) ||
      !Number.isInteger(maxNumTokens) ||
      maxNumTokens < 512 ||
      maxNumTokens > 65536 ||
      !Number.isFinite(memFrac) ||
      memFrac < 0.5 ||
      memFrac > 0.95 ||
      !ALLOWED_SCHED.has(schedRaw) ||
      (chunkedRaw !== 'true' && chunkedRaw !== 'false') ||
      (loraIsoRaw !== 'true' && loraIsoRaw !== 'false')
    ) {
      return invalidBase(
        'TensorRT-LLM spec requires engineProfile, kvCacheQuantMode=fp8_e4m3|int8_kv|fp16_unquantized, maxNumTokens (512..65536), kvCacheFreeGpuMemFraction (0.50..0.95), schedulerPolicy=guaranteed_no_evict|max_utilization, enableChunkedContext=true|false, and enforceLoraCacheIsolation=true|false.',
        engineProfile,
      );
    }

    const kvCacheQuantMode = quantRaw as 'fp8_e4m3' | 'int8_kv' | 'fp16_unquantized';
    const schedulerPolicy = schedRaw as 'guaranteed_no_evict' | 'max_utilization';
    const enableChunkedContext = chunkedRaw === 'true';
    const enforceLoraCacheIsolation = loraIsoRaw === 'true';

    if (
      !enforceLoraCacheIsolation ||
      (!enableChunkedContext && (maxNumTokens > 16384 || memFrac > 0.9)) ||
      memFrac > 0.92
    ) {
      return {
        valid: true,
        posture: 'unchunked-oom-or-shared-lora-leak-risk',
        engineProfile,
        kvCacheQuantMode,
        maxNumTokens,
        kvCacheFreeGpuMemFraction: memFrac,
        schedulerPolicy,
        enableChunkedContext,
        enforceLoraCacheIsolation,
      };
    }

    if (
      schedulerPolicy === 'max_utilization' ||
      kvCacheQuantMode === 'fp16_unquantized' ||
      !enableChunkedContext ||
      memFrac > 0.88
    ) {
      return {
        valid: true,
        posture: 'max-utilization-eviction-or-fp16-kv-watch',
        engineProfile,
        kvCacheQuantMode,
        maxNumTokens,
        kvCacheFreeGpuMemFraction: memFrac,
        schedulerPolicy,
        enableChunkedContext,
        enforceLoraCacheIsolation,
      };
    }

    return {
      valid: true,
      posture: 'trtllm-fp8-inflight-noevict-lora-isolated-hardened',
      engineProfile,
      kvCacheQuantMode,
      maxNumTokens,
      kvCacheFreeGpuMemFraction: memFrac,
      schedulerPolicy,
      enableChunkedContext,
      enforceLoraCacheIsolation,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface TensorrtLlmInflightBatchKvCachePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly TensorrtLlmInflightBatchPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((trtllmSpec: string, analysis: TensorrtLlmInflightBatchInspectResult) => void)
      | undefined;
  }

  const DEFAULT_TRTLLM_SPEC =
    'engineProfile=trtllm-llama3-70b-tp4-prod; kvCacheQuantMode=fp8_e4m3; maxNumTokens=16384; kvCacheFreeGpuMemFraction=0.85; schedulerPolicy=guaranteed_no_evict; enableChunkedContext=true; enforceLoraCacheIsolation=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_TRTLLM_SPEC),
    presets = DEFAULT_TENSORRT_LLM_INFLIGHT_BATCH_KV_CACHE_PRESETS,
    placeholder = DEFAULT_TRTLLM_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: TensorrtLlmInflightBatchKvCachePolicyInputProps = $props();

  const analysis = $derived(inspectTensorrtLlmInflightBatchKvCachePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectTensorrtLlmInflightBatchKvCachePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: TensorrtLlmInflightBatchKvCachePosture): string {
    if (p === 'trtllm-fp8-inflight-noevict-lora-isolated-hardened') return 'bg-success/15 text-success';
    if (p === 'max-utilization-eviction-or-fp16-kv-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: TensorrtLlmInflightBatchKvCachePosture): string {
    if (p === 'trtllm-fp8-inflight-noevict-lora-isolated-hardened') return 'TRT-LLM FP8 HARDENED';
    if (p === 'max-utilization-eviction-or-fp16-kv-watch') return 'KV EVICTION / FP16 WATCH';
    if (p === 'unchunked-oom-or-shared-lora-leak-risk') return 'OOM / LORA LEAK RISK';
    return 'INVALID TRT-LLM SPEC';
  }
</script>

<div
  class={cn('svadmin-trtllm-inflight-kvcache-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="TensorrtLlmInflightBatchKvCachePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-trtllm-inflight-kvcache-input-field"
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
      data-testid="svadmin-trtllm-inflight-kvcache-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="TensorRT-LLM presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.trtllmSpec)}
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
      engine={analysis.engineProfile} · kv={analysis.kvCacheQuantMode} · tokens={analysis.maxNumTokens} · freeMem={analysis.kvCacheFreeGpuMemFraction} · sched={analysis.schedulerPolicy}
    </p>
  {/if}
</div>
