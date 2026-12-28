<script module lang="ts">
  export type EnvoyCircuitBreakerPosture =
    | 'bounded-retries-panic-safe-ejection-hardened'
    | 'wide-pending-queue-or-ejection-cap-watch'
    | 'retry-amplification-or-total-blackout-ejection-risk'
    | 'invalid';

  export interface EnvoyCircuitBreakerPresetOption {
    readonly label: string;
    readonly envoySpec: string;
  }

  export interface EnvoyCircuitBreakerInspectResult {
    readonly valid: boolean;
    readonly posture: EnvoyCircuitBreakerPosture;
    readonly cluster: string;
    readonly maxConnections: number;
    readonly maxPendingRequests: number;
    readonly maxRetries: number;
    readonly consecutive5xx: number;
    readonly maxEjectionPercent: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_ENVOY_CIRCUIT_BREAKER_PRESETS: readonly EnvoyCircuitBreakerPresetOption[] =
    [
      {
        label: 'Bounded Retries & <=50% Ejection Hardened',
        envoySpec:
          'cluster=checkout-grpc-v2; maxConnections=2048; maxPendingRequests=512; maxRetries=3; consecutive5xx=5; maxEjectionPercent=30',
      },
      {
        label: 'Wide Pending Queue / 65% Ejection Watch',
        envoySpec:
          'cluster=catalog-search; maxConnections=4096; maxPendingRequests=8192; maxRetries=8; consecutive5xx=5; maxEjectionPercent=65',
      },
      {
        label: 'Retry Amplification Storm & 100% Blackout Risk',
        envoySpec:
          'cluster=legacy-billing; maxConnections=65535; maxPendingRequests=32768; maxRetries=64; consecutive5xx=1; maxEjectionPercent=100',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectEnvoyCircuitBreakerOutlierSpec(
    rawInput: string,
  ): EnvoyCircuitBreakerInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        cluster: '',
        maxConnections: 0,
        maxPendingRequests: 0,
        maxRetries: 0,
        consecutive5xx: 0,
        maxEjectionPercent: 0,
        error:
          'Envoy circuit breaker spec is required (cluster, maxConnections, maxPendingRequests, maxRetries, consecutive5xx, maxEjectionPercent).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        cluster: '',
        maxConnections: 0,
        maxPendingRequests: 0,
        maxRetries: 0,
        consecutive5xx: 0,
        maxEjectionPercent: 0,
        error: 'Envoy circuit breaker spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          cluster: '',
          maxConnections: 0,
          maxPendingRequests: 0,
          maxRetries: 0,
          consecutive5xx: 0,
          maxEjectionPercent: 0,
          error: `Unsafe prototype token "${bad}" rejected in Envoy circuit breaker spec.`,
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
          cluster: '',
          maxConnections: 0,
          maxPendingRequests: 0,
          maxRetries: 0,
          consecutive5xx: 0,
          maxEjectionPercent: 0,
          error: `Malformed Envoy directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          cluster: '',
          maxConnections: 0,
          maxPendingRequests: 0,
          maxRetries: 0,
          consecutive5xx: 0,
          maxEjectionPercent: 0,
          error: `Invalid Envoy directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const cluster = kv.get('cluster') ?? '';
    const maxConnections = Number(kv.get('maxConnections') ?? NaN);
    const maxPendingRequests = Number(kv.get('maxPendingRequests') ?? NaN);
    const maxRetries = Number(kv.get('maxRetries') ?? NaN);
    const consecutive5xx = Number(kv.get('consecutive5xx') ?? NaN);
    const maxEjectionPercent = Number(kv.get('maxEjectionPercent') ?? NaN);

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,126}[a-z0-9])?$/u.test(cluster) ||
      !Number.isInteger(maxConnections) ||
      maxConnections < 1 ||
      maxConnections > 1_000_000 ||
      !Number.isInteger(maxPendingRequests) ||
      maxPendingRequests < 1 ||
      maxPendingRequests > 1_000_000 ||
      !Number.isInteger(maxRetries) ||
      maxRetries < 0 ||
      maxRetries > 10_000 ||
      !Number.isInteger(consecutive5xx) ||
      consecutive5xx < 1 ||
      consecutive5xx > 1_000 ||
      !Number.isInteger(maxEjectionPercent) ||
      maxEjectionPercent < 0 ||
      maxEjectionPercent > 100
    ) {
      return {
        valid: false,
        posture: 'invalid',
        cluster,
        maxConnections: 0,
        maxPendingRequests: 0,
        maxRetries: 0,
        consecutive5xx: 0,
        maxEjectionPercent: 0,
        error:
          'Envoy spec requires valid cluster name, maxConnections/maxPendingRequests (1..1000000), maxRetries (0..10000), consecutive5xx (1..1000), and maxEjectionPercent (0..100).',
      };
    }

    if (
      maxEjectionPercent >= 80 ||
      maxRetries >= 25 ||
      maxPendingRequests >= 16_384 ||
      (consecutive5xx === 1 && maxEjectionPercent > 50)
    ) {
      return {
        valid: true,
        posture: 'retry-amplification-or-total-blackout-ejection-risk',
        cluster,
        maxConnections,
        maxPendingRequests,
        maxRetries,
        consecutive5xx,
        maxEjectionPercent,
      };
    }

    if (
      maxEjectionPercent > 50 ||
      maxEjectionPercent === 0 ||
      maxRetries > 5 ||
      maxPendingRequests > 2_048
    ) {
      return {
        valid: true,
        posture: 'wide-pending-queue-or-ejection-cap-watch',
        cluster,
        maxConnections,
        maxPendingRequests,
        maxRetries,
        consecutive5xx,
        maxEjectionPercent,
      };
    }

    return {
      valid: true,
      posture: 'bounded-retries-panic-safe-ejection-hardened',
      cluster,
      maxConnections,
      maxPendingRequests,
      maxRetries,
      consecutive5xx,
      maxEjectionPercent,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface EnvoyCircuitBreakerOutlierInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly EnvoyCircuitBreakerPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((envoySpec: string, analysis: EnvoyCircuitBreakerInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'cluster=checkout-grpc-v2; maxConnections=2048; maxPendingRequests=512; maxRetries=3; consecutive5xx=5; maxEjectionPercent=30',
    ),
    presets = DEFAULT_ENVOY_CIRCUIT_BREAKER_PRESETS,
    placeholder = 'cluster=checkout-grpc; maxConnections=2048; maxPendingRequests=512; maxRetries=3; consecutive5xx=5; maxEjectionPercent=30',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: EnvoyCircuitBreakerOutlierInputProps = $props();

  const analysis = $derived(inspectEnvoyCircuitBreakerOutlierSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectEnvoyCircuitBreakerOutlierSpec(nextRaw));
  }

  function postureBadgeClass(p: EnvoyCircuitBreakerPosture): string {
    if (p === 'bounded-retries-panic-safe-ejection-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'wide-pending-queue-or-ejection-cap-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: EnvoyCircuitBreakerPosture): string {
    if (p === 'bounded-retries-panic-safe-ejection-hardened') {
      return 'ENVOY CB HARDENED';
    }
    if (p === 'wide-pending-queue-or-ejection-cap-watch') {
      return 'QUEUE / EJECTION WATCH';
    }
    if (p === 'retry-amplification-or-total-blackout-ejection-risk') {
      return 'RETRY / BLACKOUT RISK';
    }
    return 'INVALID ENVOY SPEC';
  }
</script>

<div
  class={cn('svadmin-envoy-cb-outlier-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="EnvoyCircuitBreakerOutlierInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-envoy-cb-input-field"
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
      data-testid="svadmin-envoy-cb-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-envoy-cb-meta">
      {#if analysis.valid}
        {analysis.cluster} · conn {analysis.maxConnections} · pending {analysis.maxPendingRequests} · retries {analysis.maxRetries} · eject {analysis.maxEjectionPercent}%
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-envoy-cb-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.envoySpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
