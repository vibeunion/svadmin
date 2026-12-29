<script module lang="ts">
  export type NvidiaDynamoDisaggregatedKvRouterPosture =
    | 'dynamo-nixl-rdma-kv-router-no-decode-reuse-hardened'
    | 'zero-predicted-ttl-sibling-miss-or-elevated-queue-watch'
    | 'tcp-fallback-or-decode-kv-reuse-undercount-risk'
    | 'invalid';

  export interface NvidiaDynamoKvRouterPresetOption {
    readonly label: string;
    readonly dynamoRouterSpec: string;
  }

  export interface NvidiaDynamoKvRouterInspectResult {
    readonly valid: boolean;
    readonly posture: NvidiaDynamoDisaggregatedKvRouterPosture;
    readonly routerProfile: string;
    readonly nixlTransportBackend: 'ucx_rdma' | 'ucx_nvlink' | 'libfabric_efa' | 'tcp_fallback';
    readonly kvOverlapScoreCredit: number;
    readonly routerQueueThreshold: number;
    readonly kvTransferTimeoutMs: number;
    readonly predictedTtlSec: number;
    readonly disableAssumeKvReuseOnDecode: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_BACKENDS = new Set(['ucx_rdma', 'ucx_nvlink', 'libfabric_efa', 'tcp_fallback']);

  export const DEFAULT_NVIDIA_DYNAMO_DISAGGREGATED_KV_ROUTER_PRESETS: readonly NvidiaDynamoKvRouterPresetOption[] =
    [
      {
        label: 'Hardened NVIDIA Dynamo P/D Router (NIXL UCX RDMA + Overlap 1.0 + Predicted TTL 5s + No Decode Reuse)',
        dynamoRouterSpec:
          'routerProfile=dynamo-pd-deepseek-v3-prod; nixlTransportBackend=ucx_rdma; kvOverlapScoreCredit=1.0; routerQueueThreshold=16; kvTransferTimeoutMs=30000; predictedTtlSec=5; disableAssumeKvReuseOnDecode=true',
      },
      {
        label: 'Zero Predicted TTL Best-of-N Cold Miss or Elevated Queue Threshold Watch',
        dynamoRouterSpec:
          'routerProfile=dynamo-pd-llama4-stage; nixlTransportBackend=libfabric_efa; kvOverlapScoreCredit=0.8; routerQueueThreshold=36; kvTransferTimeoutMs=60000; predictedTtlSec=0; disableAssumeKvReuseOnDecode=true',
      },
      {
        label: 'Silent TCP Fallback & Disaggregated Decode KV Reuse Undercount Risk',
        dynamoRouterSpec:
          'routerProfile=dynamo-pd-fallback-unsafe; nixlTransportBackend=tcp_fallback; kvOverlapScoreCredit=0.0; routerQueueThreshold=60; kvTransferTimeoutMs=110000; predictedTtlSec=0; disableAssumeKvReuseOnDecode=false',
      },
    ];

  export function inspectNvidiaDynamoDisaggregatedKvRouterPolicySpec(
    raw: string | null | undefined,
  ): NvidiaDynamoKvRouterInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      routerProfile = '',
    ): NvidiaDynamoKvRouterInspectResult => ({
      valid: false,
      posture: 'invalid',
      routerProfile,
      nixlTransportBackend: 'ucx_rdma',
      kvOverlapScoreCredit: 1.0,
      routerQueueThreshold: 16,
      kvTransferTimeoutMs: 30000,
      predictedTtlSec: 5,
      disableAssumeKvReuseOnDecode: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('NVIDIA Dynamo disaggregated KV router policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('NVIDIA Dynamo KV router policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Dynamo KV router policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Dynamo directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(`Invalid Dynamo directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const routerProfile = kv['routerProfile'] ?? '';
    const backendRaw = kv['nixlTransportBackend'] ?? '';
    const overlapCredit = Number(kv['kvOverlapScoreCredit'] ?? NaN);
    const queueThresh = Number(kv['routerQueueThreshold'] ?? NaN);
    const timeoutMs = Number(kv['kvTransferTimeoutMs'] ?? NaN);
    const predictedTtl = Number(kv['predictedTtlSec'] ?? NaN);
    const disableReuseRaw = kv['disableAssumeKvReuseOnDecode'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(routerProfile) ||
      !ALLOWED_BACKENDS.has(backendRaw) ||
      !Number.isFinite(overlapCredit) ||
      overlapCredit < 0 ||
      overlapCredit > 1 ||
      !Number.isFinite(queueThresh) ||
      queueThresh < 0.5 ||
      queueThresh > 64 ||
      !Number.isInteger(timeoutMs) ||
      timeoutMs < 1000 ||
      timeoutMs > 120000 ||
      !Number.isInteger(predictedTtl) ||
      predictedTtl < 0 ||
      predictedTtl > 120 ||
      (disableReuseRaw !== 'true' && disableReuseRaw !== 'false')
    ) {
      return invalidBase(
        'Dynamo KV router policy requires valid routerProfile, nixlTransportBackend (ucx_rdma|ucx_nvlink|libfabric_efa|tcp_fallback), kvOverlapScoreCredit [0..1], routerQueueThreshold [0.5..64], kvTransferTimeoutMs [1000..120000], predictedTtlSec [0..120], and boolean disableAssumeKvReuseOnDecode.',
        routerProfile,
      );
    }

    const nixlTransportBackend = backendRaw as NvidiaDynamoKvRouterInspectResult['nixlTransportBackend'];
    const disableAssumeKvReuseOnDecode = disableReuseRaw === 'true';

    if (
      nixlTransportBackend === 'tcp_fallback' ||
      !disableAssumeKvReuseOnDecode ||
      timeoutMs >= 95000
    ) {
      return {
        valid: true,
        posture: 'tcp-fallback-or-decode-kv-reuse-undercount-risk',
        routerProfile,
        nixlTransportBackend,
        kvOverlapScoreCredit: overlapCredit,
        routerQueueThreshold: queueThresh,
        kvTransferTimeoutMs: timeoutMs,
        predictedTtlSec: predictedTtl,
        disableAssumeKvReuseOnDecode,
      };
    }

    if (predictedTtl === 0 || overlapCredit < 0.5 || queueThresh > 24) {
      return {
        valid: true,
        posture: 'zero-predicted-ttl-sibling-miss-or-elevated-queue-watch',
        routerProfile,
        nixlTransportBackend,
        kvOverlapScoreCredit: overlapCredit,
        routerQueueThreshold: queueThresh,
        kvTransferTimeoutMs: timeoutMs,
        predictedTtlSec: predictedTtl,
        disableAssumeKvReuseOnDecode,
      };
    }

    return {
      valid: true,
      posture: 'dynamo-nixl-rdma-kv-router-no-decode-reuse-hardened',
      routerProfile,
      nixlTransportBackend,
      kvOverlapScoreCredit: overlapCredit,
      routerQueueThreshold: queueThresh,
      kvTransferTimeoutMs: timeoutMs,
      predictedTtlSec: predictedTtl,
      disableAssumeKvReuseOnDecode,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface NvidiaDynamoDisaggregatedKvRouterPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly NvidiaDynamoKvRouterPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((dynamoRouterSpec: string, analysis: NvidiaDynamoKvRouterInspectResult) => void)
      | undefined;
  }

  const DEFAULT_DYNAMO_SPEC =
    'routerProfile=dynamo-pd-deepseek-v3-prod; nixlTransportBackend=ucx_rdma; kvOverlapScoreCredit=1.0; routerQueueThreshold=16; kvTransferTimeoutMs=30000; predictedTtlSec=5; disableAssumeKvReuseOnDecode=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_DYNAMO_SPEC),
    presets = DEFAULT_NVIDIA_DYNAMO_DISAGGREGATED_KV_ROUTER_PRESETS,
    placeholder = DEFAULT_DYNAMO_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: NvidiaDynamoDisaggregatedKvRouterPolicyInputProps = $props();

  const analysis = $derived(inspectNvidiaDynamoDisaggregatedKvRouterPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectNvidiaDynamoDisaggregatedKvRouterPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: NvidiaDynamoDisaggregatedKvRouterPosture): string {
    if (p === 'dynamo-nixl-rdma-kv-router-no-decode-reuse-hardened') return 'bg-success/15 text-success';
    if (p === 'zero-predicted-ttl-sibling-miss-or-elevated-queue-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: NvidiaDynamoDisaggregatedKvRouterPosture): string {
    if (p === 'dynamo-nixl-rdma-kv-router-no-decode-reuse-hardened') return 'DYNAMO NIXL HARDENED';
    if (p === 'zero-predicted-ttl-sibling-miss-or-elevated-queue-watch') return 'PREDICTED TTL / QUEUE WATCH';
    if (p === 'tcp-fallback-or-decode-kv-reuse-undercount-risk') return 'TCP FALLBACK / KV REUSE RISK';
    return 'INVALID DYNAMO SPEC';
  }
</script>

<div
  class={cn('svadmin-nvidia-dynamo-kv-router-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="NvidiaDynamoDisaggregatedKvRouterPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-nvidia-dynamo-kv-router-input-field"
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
      data-testid="svadmin-nvidia-dynamo-kv-router-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="NVIDIA Dynamo KV Router presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.dynamoRouterSpec)}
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
      router={analysis.routerProfile} · nixl={analysis.nixlTransportBackend} · credit={analysis.kvOverlapScoreCredit} · queue={analysis.routerQueueThreshold}
    </p>
  {/if}
</div>
