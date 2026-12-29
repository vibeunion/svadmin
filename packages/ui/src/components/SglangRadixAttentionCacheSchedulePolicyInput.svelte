<script module lang="ts">
  export type SglangRadixAttentionCacheSchedulePosture =
    | 'sglang-lpm-radix-chunked-tenant-isolated-hardened'
    | 'fcfs-or-radix-disabled-throughput-watch'
    | 'aggressive-schedule-oom-or-cross-tenant-prefix-leak-risk'
    | 'invalid';

  export interface SglangRadixAttentionPresetOption {
    readonly label: string;
    readonly sglangSpec: string;
  }

  export interface SglangRadixAttentionInspectResult {
    readonly valid: boolean;
    readonly posture: SglangRadixAttentionCacheSchedulePosture;
    readonly runtimeProfile: string;
    readonly schedulePolicy: 'lpm' | 'fcfs' | 'dfs_weight';
    readonly memFractionStatic: number;
    readonly chunkedPrefillSize: number;
    readonly scheduleConservativeness: number;
    readonly disableRadixCache: boolean;
    readonly enforceTenantCacheNamespace: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_SCHED = new Set(['lpm', 'fcfs', 'dfs_weight']);

  export const DEFAULT_SGLANG_RADIX_ATTENTION_CACHE_SCHEDULE_PRESETS: readonly SglangRadixAttentionPresetOption[] =
    [
      {
        label: 'Hardened SGLang (LPM RadixAttention + Chunked Prefill 8192 + Tenant Cache Namespace)',
        sglangSpec:
          'runtimeProfile=sglang-deepseek-r1-tp8-prod; schedulePolicy=lpm; memFractionStatic=0.84; chunkedPrefillSize=8192; scheduleConservativeness=1.0; disableRadixCache=false; enforceTenantCacheNamespace=true',
      },
      {
        label: 'FCFS Queueing or Disabled Radix Prefix Reuse Watch',
        sglangSpec:
          'runtimeProfile=sglang-qwen25-32b-stage; schedulePolicy=fcfs; memFractionStatic=0.86; chunkedPrefillSize=12288; scheduleConservativeness=0.85; disableRadixCache=true; enforceTenantCacheNamespace=true',
      },
      {
        label: 'Aggressive Conservativeness OOM & Cross-Tenant Radix Prefix Leak Risk',
        sglangSpec:
          'runtimeProfile=sglang-shared-unsafe; schedulePolicy=lpm; memFractionStatic=0.93; chunkedPrefillSize=32768; scheduleConservativeness=0.45; disableRadixCache=false; enforceTenantCacheNamespace=false',
      },
    ];

  export function inspectSglangRadixAttentionCacheSchedulePolicySpec(
    raw: string | null | undefined,
  ): SglangRadixAttentionInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      runtimeProfile = '',
    ): SglangRadixAttentionInspectResult => ({
      valid: false,
      posture: 'invalid',
      runtimeProfile,
      schedulePolicy: 'lpm',
      memFractionStatic: 0.84,
      chunkedPrefillSize: 8192,
      scheduleConservativeness: 1.0,
      disableRadixCache: false,
      enforceTenantCacheNamespace: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('SGLang RadixAttention & schedule policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('SGLang policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in SGLang policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed SGLang directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid SGLang directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const runtimeProfile = kv['runtimeProfile'] ?? '';
    const schedRaw = kv['schedulePolicy'] ?? '';
    const memFrac = Number(kv['memFractionStatic'] ?? NaN);
    const chunkSize = Number(kv['chunkedPrefillSize'] ?? NaN);
    const conserv = Number(kv['scheduleConservativeness'] ?? NaN);
    const disableRadixRaw = kv['disableRadixCache'] ?? '';
    const tenantNsRaw = kv['enforceTenantCacheNamespace'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(runtimeProfile) ||
      !ALLOWED_SCHED.has(schedRaw) ||
      !Number.isFinite(memFrac) ||
      memFrac < 0.5 ||
      memFrac > 0.94 ||
      !Number.isInteger(chunkSize) ||
      chunkSize < 512 ||
      chunkSize > 32768 ||
      !Number.isFinite(conserv) ||
      conserv < 0.3 ||
      conserv > 1.5 ||
      (disableRadixRaw !== 'true' && disableRadixRaw !== 'false') ||
      (tenantNsRaw !== 'true' && tenantNsRaw !== 'false')
    ) {
      return invalidBase(
        'SGLang spec requires runtimeProfile, schedulePolicy=lpm|fcfs|dfs_weight, memFractionStatic (0.50..0.94), chunkedPrefillSize (512..32768), scheduleConservativeness (0.30..1.50), disableRadixCache=true|false, and enforceTenantCacheNamespace=true|false.',
        runtimeProfile,
      );
    }

    const schedulePolicy = schedRaw as 'lpm' | 'fcfs' | 'dfs_weight';
    const disableRadixCache = disableRadixRaw === 'true';
    const enforceTenantCacheNamespace = tenantNsRaw === 'true';

    if (
      (!enforceTenantCacheNamespace && !disableRadixCache) ||
      memFrac > 0.9 ||
      conserv < 0.6 ||
      chunkSize > 16384
    ) {
      return {
        valid: true,
        posture: 'aggressive-schedule-oom-or-cross-tenant-prefix-leak-risk',
        runtimeProfile,
        schedulePolicy,
        memFractionStatic: memFrac,
        chunkedPrefillSize: chunkSize,
        scheduleConservativeness: conserv,
        disableRadixCache,
        enforceTenantCacheNamespace,
      };
    }

    if (
      disableRadixCache ||
      schedulePolicy === 'fcfs' ||
      memFrac > 0.87 ||
      conserv < 0.9
    ) {
      return {
        valid: true,
        posture: 'fcfs-or-radix-disabled-throughput-watch',
        runtimeProfile,
        schedulePolicy,
        memFractionStatic: memFrac,
        chunkedPrefillSize: chunkSize,
        scheduleConservativeness: conserv,
        disableRadixCache,
        enforceTenantCacheNamespace,
      };
    }

    return {
      valid: true,
      posture: 'sglang-lpm-radix-chunked-tenant-isolated-hardened',
      runtimeProfile,
      schedulePolicy,
      memFractionStatic: memFrac,
      chunkedPrefillSize: chunkSize,
      scheduleConservativeness: conserv,
      disableRadixCache,
      enforceTenantCacheNamespace,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface SglangRadixAttentionCacheSchedulePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly SglangRadixAttentionPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((sglangSpec: string, analysis: SglangRadixAttentionInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SGLANG_SPEC =
    'runtimeProfile=sglang-deepseek-r1-tp8-prod; schedulePolicy=lpm; memFractionStatic=0.84; chunkedPrefillSize=8192; scheduleConservativeness=1.0; disableRadixCache=false; enforceTenantCacheNamespace=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_SGLANG_SPEC),
    presets = DEFAULT_SGLANG_RADIX_ATTENTION_CACHE_SCHEDULE_PRESETS,
    placeholder = DEFAULT_SGLANG_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: SglangRadixAttentionCacheSchedulePolicyInputProps = $props();

  const analysis = $derived(inspectSglangRadixAttentionCacheSchedulePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectSglangRadixAttentionCacheSchedulePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: SglangRadixAttentionCacheSchedulePosture): string {
    if (p === 'sglang-lpm-radix-chunked-tenant-isolated-hardened') return 'bg-success/15 text-success';
    if (p === 'fcfs-or-radix-disabled-throughput-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: SglangRadixAttentionCacheSchedulePosture): string {
    if (p === 'sglang-lpm-radix-chunked-tenant-isolated-hardened') return 'SGLANG RADIX HARDENED';
    if (p === 'fcfs-or-radix-disabled-throughput-watch') return 'FCFS / RADIX DISABLED WATCH';
    if (p === 'aggressive-schedule-oom-or-cross-tenant-prefix-leak-risk') return 'OOM / PREFIX LEAK RISK';
    return 'INVALID SGLANG SPEC';
  }
</script>

<div
  class={cn('svadmin-sglang-radix-schedule-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="SglangRadixAttentionCacheSchedulePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-sglang-radix-schedule-input-field"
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
      data-testid="svadmin-sglang-radix-schedule-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="SGLang presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.sglangSpec)}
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
      runtime={analysis.runtimeProfile} · sched={analysis.schedulePolicy} · mem={analysis.memFractionStatic} · chunk={analysis.chunkedPrefillSize} · conserv={analysis.scheduleConservativeness}
    </p>
  {/if}
</div>
