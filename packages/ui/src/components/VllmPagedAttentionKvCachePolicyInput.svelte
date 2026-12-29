<script module lang="ts">
  export type VllmPagedAttentionKvCachePosture =
    | 'paged-kvcache-sha256-tenant-isolated-hardened'
    | 'high-vram-utilization-or-builtin-hash-watch'
    | 'kv-preemption-thrash-or-cross-tenant-prefix-bleed-risk'
    | 'invalid';

  export interface VllmPagedAttentionKvCachePresetOption {
    readonly label: string;
    readonly vllmSpec: string;
  }

  export interface VllmPagedAttentionKvCacheInspectResult {
    readonly valid: boolean;
    readonly posture: VllmPagedAttentionKvCachePosture;
    readonly engineProfile: string;
    readonly kvCacheDtype: 'auto' | 'fp8_e4m3' | 'fp8_e5m2';
    readonly gpuMemoryUtilizationPct: number;
    readonly blockSizeTokens: 8 | 16 | 32;
    readonly maxNumBatchedTokens: number;
    readonly prefixCachingHashAlgo: 'sha256' | 'builtin';
    readonly enforceTenantLoraIsolation: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_DTYPES = new Set(['auto', 'fp8_e4m3', 'fp8_e5m2']);
  const ALLOWED_BLOCKS = new Set([8, 16, 32]);
  const ALLOWED_HASH = new Set(['sha256', 'builtin']);

  export const DEFAULT_VLLM_PAGED_ATTENTION_KV_CACHE_PRESETS: readonly VllmPagedAttentionKvCachePresetOption[] =
    [
      {
        label: 'Hardened vLLM (FP8 E4M3 + 90% VRAM + 16-tok Block + SHA-256 Prefix Cache + Tenant LoRA Isolation)',
        vllmSpec:
          'engineProfile=vllm-deepseek-r1-prod; kvCacheDtype=fp8_e4m3; gpuMemoryUtilizationPct=90; blockSizeTokens=16; maxNumBatchedTokens=16384; prefixCachingHashAlgo=sha256; enforceTenantLoraIsolation=true',
      },
      {
        label: 'High 94% VRAM & Builtin Prefix Hash Watch',
        vllmSpec:
          'engineProfile=vllm-qwen-batch-stage; kvCacheDtype=auto; gpuMemoryUtilizationPct=94; blockSizeTokens=32; maxNumBatchedTokens=49152; prefixCachingHashAlgo=builtin; enforceTenantLoraIsolation=true',
      },
      {
        label: '98% VRAM Preemption Thrash & Cross-Tenant Prefix Bleed Risk',
        vllmSpec:
          'engineProfile=vllm-shared-unisolated; kvCacheDtype=auto; gpuMemoryUtilizationPct=98; blockSizeTokens=16; maxNumBatchedTokens=98304; prefixCachingHashAlgo=builtin; enforceTenantLoraIsolation=false',
      },
    ];

  export function inspectVllmPagedAttentionKvCachePolicySpec(
    raw: string | null | undefined,
  ): VllmPagedAttentionKvCacheInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      engineProfile = '',
    ): VllmPagedAttentionKvCacheInspectResult => ({
      valid: false,
      posture: 'invalid',
      engineProfile,
      kvCacheDtype: 'fp8_e4m3',
      gpuMemoryUtilizationPct: 0,
      blockSizeTokens: 16,
      maxNumBatchedTokens: 0,
      prefixCachingHashAlgo: 'sha256',
      enforceTenantLoraIsolation: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('vLLM PagedAttention KV-cache policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('vLLM PagedAttention KV-cache policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in vLLM KV-cache policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed vLLM directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid vLLM directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const engineProfile = kv['engineProfile'] ?? '';
    const kvCacheDtypeRaw = kv['kvCacheDtype'] ?? '';
    const gpuMemoryUtilizationPct = Number(kv['gpuMemoryUtilizationPct'] ?? NaN);
    const blockSizeTokens = Number(kv['blockSizeTokens'] ?? NaN);
    const maxNumBatchedTokens = Number(kv['maxNumBatchedTokens'] ?? NaN);
    const prefixCachingHashAlgoRaw = kv['prefixCachingHashAlgo'] ?? '';
    const loraIsoRaw = kv['enforceTenantLoraIsolation'] ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(engineProfile) ||
      !ALLOWED_DTYPES.has(kvCacheDtypeRaw) ||
      !Number.isInteger(gpuMemoryUtilizationPct) ||
      gpuMemoryUtilizationPct < 50 ||
      gpuMemoryUtilizationPct > 98 ||
      !ALLOWED_BLOCKS.has(blockSizeTokens) ||
      !Number.isInteger(maxNumBatchedTokens) ||
      maxNumBatchedTokens < 256 ||
      maxNumBatchedTokens > 131072 ||
      !ALLOWED_HASH.has(prefixCachingHashAlgoRaw) ||
      (loraIsoRaw !== 'true' && loraIsoRaw !== 'false')
    ) {
      return invalidBase(
        'vLLM spec requires engineProfile, kvCacheDtype=auto|fp8_e4m3|fp8_e5m2, gpuMemoryUtilizationPct (50..98), blockSizeTokens=8|16|32, maxNumBatchedTokens (256..131072), prefixCachingHashAlgo=sha256|builtin, and enforceTenantLoraIsolation=true|false.',
        engineProfile,
      );
    }

    const kvCacheDtype = kvCacheDtypeRaw as 'auto' | 'fp8_e4m3' | 'fp8_e5m2';
    const blockTokens = blockSizeTokens as 8 | 16 | 32;
    const prefixCachingHashAlgo = prefixCachingHashAlgoRaw as 'sha256' | 'builtin';
    const enforceTenantLoraIsolation = loraIsoRaw === 'true';

    if (!enforceTenantLoraIsolation || gpuMemoryUtilizationPct > 96 || maxNumBatchedTokens > 65536) {
      return {
        valid: true,
        posture: 'kv-preemption-thrash-or-cross-tenant-prefix-bleed-risk',
        engineProfile,
        kvCacheDtype,
        gpuMemoryUtilizationPct,
        blockSizeTokens: blockTokens,
        maxNumBatchedTokens,
        prefixCachingHashAlgo,
        enforceTenantLoraIsolation,
      };
    }

    if (
      gpuMemoryUtilizationPct > 92 ||
      prefixCachingHashAlgo === 'builtin' ||
      maxNumBatchedTokens > 32768
    ) {
      return {
        valid: true,
        posture: 'high-vram-utilization-or-builtin-hash-watch',
        engineProfile,
        kvCacheDtype,
        gpuMemoryUtilizationPct,
        blockSizeTokens: blockTokens,
        maxNumBatchedTokens,
        prefixCachingHashAlgo,
        enforceTenantLoraIsolation,
      };
    }

    return {
      valid: true,
      posture: 'paged-kvcache-sha256-tenant-isolated-hardened',
      engineProfile,
      kvCacheDtype,
      gpuMemoryUtilizationPct,
      blockSizeTokens: blockTokens,
      maxNumBatchedTokens,
      prefixCachingHashAlgo,
      enforceTenantLoraIsolation,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface VllmPagedAttentionKvCachePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly VllmPagedAttentionKvCachePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((vllmSpec: string, analysis: VllmPagedAttentionKvCacheInspectResult) => void)
      | undefined;
  }

  const DEFAULT_VLLM_SPEC =
    'engineProfile=vllm-deepseek-r1-prod; kvCacheDtype=fp8_e4m3; gpuMemoryUtilizationPct=90; blockSizeTokens=16; maxNumBatchedTokens=16384; prefixCachingHashAlgo=sha256; enforceTenantLoraIsolation=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_VLLM_SPEC),
    presets = DEFAULT_VLLM_PAGED_ATTENTION_KV_CACHE_PRESETS,
    placeholder = DEFAULT_VLLM_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: VllmPagedAttentionKvCachePolicyInputProps = $props();

  const analysis = $derived(inspectVllmPagedAttentionKvCachePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectVllmPagedAttentionKvCachePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: VllmPagedAttentionKvCachePosture): string {
    if (p === 'paged-kvcache-sha256-tenant-isolated-hardened') return 'bg-success/15 text-success';
    if (p === 'high-vram-utilization-or-builtin-hash-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: VllmPagedAttentionKvCachePosture): string {
    if (p === 'paged-kvcache-sha256-tenant-isolated-hardened') return 'VLLM KVCACHE HARDENED';
    if (p === 'high-vram-utilization-or-builtin-hash-watch') return 'VRAM / HASH WATCH';
    if (p === 'kv-preemption-thrash-or-cross-tenant-prefix-bleed-risk') return 'PREEMPTION / PREFIX RISK';
    return 'INVALID VLLM SPEC';
  }
</script>

<div
  class={cn('svadmin-vllm-paged-attention-kv-cache-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="VllmPagedAttentionKvCachePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-vllm-paged-attention-input-field"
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
      data-testid="svadmin-vllm-paged-attention-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-vllm-paged-attention-meta">
      {#if analysis.valid}
        {analysis.engineProfile} · kv={analysis.kvCacheDtype} · vram={analysis.gpuMemoryUtilizationPct}% · blk={analysis.blockSizeTokens} · batch={analysis.maxNumBatchedTokens} · hash={analysis.prefixCachingHashAlgo}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-vllm-paged-attention-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.vllmSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
