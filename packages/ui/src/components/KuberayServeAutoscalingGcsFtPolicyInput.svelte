<script module lang="ts">
  export type KuberayServeAutoscalingGcsFtPosture =
    | 'kuberay-serve-autoscaling-damped-gcs-ft-hardened'
    | 'upscale-metric-staleness-or-min-aggregation-watch'
    | 'head-queue-pileup-or-gcs-redis-leak-keepalive-risk'
    | 'invalid';

  export interface KuberayServePresetOption {
    readonly label: string;
    readonly kuberaySpec: string;
  }

  export interface KuberayServeInspectResult {
    readonly valid: boolean;
    readonly posture: KuberayServeAutoscalingGcsFtPosture;
    readonly rayServiceClusterProfile: string;
    readonly targetOngoingRequests: number;
    readonly maxOngoingRequests: number;
    readonly metricsIntervalSec: number;
    readonly lookBackPeriodSec: number;
    readonly upscaleDelaySec: number;
    readonly aggregationMode: 'mean' | 'max' | 'min';
    readonly redisTcpKeepaliveSec: number;
    readonly enableGcsFtRedisCleanup: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_AGG = new Set(['mean', 'max', 'min']);

  export const DEFAULT_KUBERAY_SERVE_AUTOSCALING_GCS_FT_PRESETS: readonly KuberayServePresetOption[] =
    [
      {
        label: 'Hardened KubeRay Serve (Target 4 / Max 6 + Lookback 30s > Metrics 10s + Keepalive 30s + GCS Cleanup)',
        kuberaySpec:
          'rayServiceClusterProfile=kuberay-llm-serve-prod; targetOngoingRequests=4; maxOngoingRequests=6; metricsIntervalSec=10; lookBackPeriodSec=30; upscaleDelaySec=30; aggregationMode=mean; redisTcpKeepaliveSec=30; enableGcsFtRedisCleanup=true',
      },
      {
        label: 'Upscale Delay Below Metrics Interval or Min-Aggregation Scale-to-Zero Watch',
        kuberaySpec:
          'rayServiceClusterProfile=kuberay-embed-stage; targetOngoingRequests=4; maxOngoingRequests=8; metricsIntervalSec=10; lookBackPeriodSec=25; upscaleDelaySec=5; aggregationMode=min; redisTcpKeepaliveSec=45; enableGcsFtRedisCleanup=true',
      },
      {
        label: 'Spike Queue Pileup, LB Idle Timeout Disconnect & GCS Redis Key Leak Risk',
        kuberaySpec:
          'rayServiceClusterProfile=kuberay-legacy-unsafe; targetOngoingRequests=2; maxOngoingRequests=100; metricsIntervalSec=10; lookBackPeriodSec=10; upscaleDelaySec=5; aggregationMode=min; redisTcpKeepaliveSec=120; enableGcsFtRedisCleanup=false',
      },
    ];

  export function inspectKuberayServeAutoscalingGcsFtPolicySpec(
    raw: string | null | undefined,
  ): KuberayServeInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      rayServiceClusterProfile = '',
    ): KuberayServeInspectResult => ({
      valid: false,
      posture: 'invalid',
      rayServiceClusterProfile,
      targetOngoingRequests: 4,
      maxOngoingRequests: 6,
      metricsIntervalSec: 10,
      lookBackPeriodSec: 30,
      upscaleDelaySec: 30,
      aggregationMode: 'mean',
      redisTcpKeepaliveSec: 30,
      enableGcsFtRedisCleanup: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('KubeRay Serve autoscaling & GCS FT policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('KubeRay policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in KubeRay policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed KubeRay directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(`Invalid KubeRay directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const rayServiceClusterProfile = kv['rayServiceClusterProfile'] ?? '';
    const targetReq = Number(kv['targetOngoingRequests'] ?? NaN);
    const maxReq = Number(kv['maxOngoingRequests'] ?? NaN);
    const metricsSec = Number(kv['metricsIntervalSec'] ?? NaN);
    const lookBackSec = Number(kv['lookBackPeriodSec'] ?? NaN);
    const upscaleSec = Number(kv['upscaleDelaySec'] ?? NaN);
    const aggRaw = kv['aggregationMode'] ?? '';
    const keepaliveSec = Number(kv['redisTcpKeepaliveSec'] ?? NaN);
    const cleanupRaw = kv['enableGcsFtRedisCleanup'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(rayServiceClusterProfile) ||
      !Number.isInteger(targetReq) ||
      targetReq < 1 ||
      targetReq > 256 ||
      !Number.isInteger(maxReq) ||
      maxReq < targetReq ||
      maxReq > 512 ||
      !Number.isInteger(metricsSec) ||
      metricsSec < 2 ||
      metricsSec > 120 ||
      !Number.isInteger(lookBackSec) ||
      lookBackSec < metricsSec ||
      lookBackSec > 600 ||
      !Number.isInteger(upscaleSec) ||
      upscaleSec < 2 ||
      upscaleSec > 600 ||
      !ALLOWED_AGG.has(aggRaw) ||
      !Number.isInteger(keepaliveSec) ||
      keepaliveSec < 5 ||
      keepaliveSec > 300 ||
      (cleanupRaw !== 'true' && cleanupRaw !== 'false')
    ) {
      return invalidBase(
        'KubeRay policy requires valid rayServiceClusterProfile, targetOngoingRequests <= maxOngoingRequests, metricsIntervalSec <= lookBackPeriodSec, aggregationMode (mean|max|min), redisTcpKeepaliveSec [5..300], and boolean enableGcsFtRedisCleanup.',
        rayServiceClusterProfile,
      );
    }

    const aggregationMode = aggRaw as KuberayServeInspectResult['aggregationMode'];
    const enableGcsFtRedisCleanup = cleanupRaw === 'true';

    if (
      !enableGcsFtRedisCleanup ||
      keepaliveSec >= 60 ||
      lookBackSec <= metricsSec ||
      maxReq > targetReq * 4
    ) {
      return {
        valid: true,
        posture: 'head-queue-pileup-or-gcs-redis-leak-keepalive-risk',
        rayServiceClusterProfile,
        targetOngoingRequests: targetReq,
        maxOngoingRequests: maxReq,
        metricsIntervalSec: metricsSec,
        lookBackPeriodSec: lookBackSec,
        upscaleDelaySec: upscaleSec,
        aggregationMode,
        redisTcpKeepaliveSec: keepaliveSec,
        enableGcsFtRedisCleanup,
      };
    }

    if (
      upscaleSec < metricsSec ||
      aggregationMode === 'min' ||
      maxReq > Math.ceil(targetReq * 1.8) ||
      keepaliveSec > 40
    ) {
      return {
        valid: true,
        posture: 'upscale-metric-staleness-or-min-aggregation-watch',
        rayServiceClusterProfile,
        targetOngoingRequests: targetReq,
        maxOngoingRequests: maxReq,
        metricsIntervalSec: metricsSec,
        lookBackPeriodSec: lookBackSec,
        upscaleDelaySec: upscaleSec,
        aggregationMode,
        redisTcpKeepaliveSec: keepaliveSec,
        enableGcsFtRedisCleanup,
      };
    }

    return {
      valid: true,
      posture: 'kuberay-serve-autoscaling-damped-gcs-ft-hardened',
      rayServiceClusterProfile,
      targetOngoingRequests: targetReq,
      maxOngoingRequests: maxReq,
      metricsIntervalSec: metricsSec,
      lookBackPeriodSec: lookBackSec,
      upscaleDelaySec: upscaleSec,
      aggregationMode,
      redisTcpKeepaliveSec: keepaliveSec,
      enableGcsFtRedisCleanup,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface KuberayServeAutoscalingGcsFtPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly KuberayServePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((kuberaySpec: string, analysis: KuberayServeInspectResult) => void)
      | undefined;
  }

  const DEFAULT_KUBERAY_SPEC =
    'rayServiceClusterProfile=kuberay-llm-serve-prod; targetOngoingRequests=4; maxOngoingRequests=6; metricsIntervalSec=10; lookBackPeriodSec=30; upscaleDelaySec=30; aggregationMode=mean; redisTcpKeepaliveSec=30; enableGcsFtRedisCleanup=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_KUBERAY_SPEC),
    presets = DEFAULT_KUBERAY_SERVE_AUTOSCALING_GCS_FT_PRESETS,
    placeholder = DEFAULT_KUBERAY_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: KuberayServeAutoscalingGcsFtPolicyInputProps = $props();

  const analysis = $derived(inspectKuberayServeAutoscalingGcsFtPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectKuberayServeAutoscalingGcsFtPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: KuberayServeAutoscalingGcsFtPosture): string {
    if (p === 'kuberay-serve-autoscaling-damped-gcs-ft-hardened') return 'bg-success/15 text-success';
    if (p === 'upscale-metric-staleness-or-min-aggregation-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: KuberayServeAutoscalingGcsFtPosture): string {
    if (p === 'kuberay-serve-autoscaling-damped-gcs-ft-hardened') return 'KUBERAY GCS FT HARDENED';
    if (p === 'upscale-metric-staleness-or-min-aggregation-watch') return 'AUTOSCALE / MIN-AGG WATCH';
    if (p === 'head-queue-pileup-or-gcs-redis-leak-keepalive-risk') return 'QUEUE PILEUP / GCS LEAK RISK';
    return 'INVALID KUBERAY SPEC';
  }
</script>

<div
  class={cn('svadmin-kuberay-serve-gcs-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="KuberayServeAutoscalingGcsFtPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-kuberay-serve-gcs-input-field"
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
      data-testid="svadmin-kuberay-serve-gcs-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="KubeRay Serve presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.kuberaySpec)}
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
      cluster={analysis.rayServiceClusterProfile} · target/max={analysis.targetOngoingRequests}/{analysis.maxOngoingRequests} · lookback={analysis.lookBackPeriodSec}s · keepalive={analysis.redisTcpKeepaliveSec}s
    </p>
  {/if}
</div>
