<script module lang="ts">
  export type EnvoyGatewayBackendTrafficSecurityPosture =
    | 'envoy-gateway-circuitbreaker-jwks-streamed-0rtt-hardened'
    | 'high-retry-budget-duplex-extproc-or-jwks-ttl-drift-watch'
    | 'unbounded-circuitbreaker-buffered-extproc-or-quic-0rtt-replay-risk'
    | 'invalid';

  export interface EnvoyGatewayPolicyPresetOption {
    readonly label: string;
    readonly envoyGatewayPolicySpec: string;
  }

  export interface EnvoyGatewayPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: EnvoyGatewayBackendTrafficSecurityPosture;
    readonly policyProfile: string;
    readonly maxParallelRequests: number;
    readonly retryBudgetPercent: number;
    readonly minRetryConcurrency: number;
    readonly remoteJwksCacheDurationSec: number;
    readonly extProcBodyMode: 'None' | 'Streamed' | 'FullDuplexStreamed' | 'Buffered';
    readonly rejectQuic0RttEarlyDataOnMutations: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_EXTPROC_BODY_MODES = new Set([
    'None',
    'Streamed',
    'FullDuplexStreamed',
    'Buffered',
  ]);

  export const DEFAULT_ENVOY_GATEWAY_BACKEND_TRAFFIC_SECURITY_PRESETS: readonly EnvoyGatewayPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Envoy Gateway v1.6 (2048 Parallel + 10% Retry Budget + 300s JWKS + Streamed ext_proc + 0-RTT Reject)',
        envoyGatewayPolicySpec:
          'policyProfile=eg-ai-edge-prod; maxParallelRequests=2048; retryBudgetPercent=10; minRetryConcurrency=3; remoteJwksCacheDurationSec=300; extProcBodyMode=Streamed; rejectQuic0RttEarlyDataOnMutations=true',
      },
      {
        label:
          'Elevated 25% Retry Budget, FullDuplexStreamed ext_proc & 7200s Stale JWKS Cache Watch',
        envoyGatewayPolicySpec:
          'policyProfile=eg-canary-stage; maxParallelRequests=8192; retryBudgetPercent=25; minRetryConcurrency=8; remoteJwksCacheDurationSec=7200; extProcBodyMode=FullDuplexStreamed; rejectQuic0RttEarlyDataOnMutations=true',
      },
      {
        label:
          'Unbounded CircuitBreaker, Buffered ext_proc OOM & QUIC 0-RTT Mutation Replay Risk',
        envoyGatewayPolicySpec:
          'policyProfile=eg-legacy-unbounded; maxParallelRequests=4294967295; retryBudgetPercent=45; minRetryConcurrency=16; remoteJwksCacheDurationSec=300; extProcBodyMode=Buffered; rejectQuic0RttEarlyDataOnMutations=false',
      },
    ];

  export function inspectEnvoyGatewayBackendTrafficSecurityPolicySpec(
    raw: string | null | undefined,
  ): EnvoyGatewayPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      policyProfile = '',
    ): EnvoyGatewayPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      policyProfile,
      maxParallelRequests: 2048,
      retryBudgetPercent: 10,
      minRetryConcurrency: 3,
      remoteJwksCacheDurationSec: 300,
      extProcBodyMode: 'Streamed',
      rejectQuic0RttEarlyDataOnMutations: true,
      error,
    });
    if (!trimmed) {
      return invalidBase(
        'Envoy Gateway BackendTrafficPolicy & SecurityPolicy spec cannot be empty.',
      );
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'Envoy Gateway policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Envoy Gateway policy spec.`,
        );
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(
          `Malformed Envoy Gateway directive "${clause}"; expected key=value.`,
        );
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(
          `Invalid Envoy Gateway directive key or empty value in "${clause}".`,
        );
      }
      kv[key] = val;
    }

    const policyProfile = kv['policyProfile'] ?? '';
    const maxParallelRequests = Number(kv['maxParallelRequests'] ?? NaN);
    const retryBudgetPercent = Number(kv['retryBudgetPercent'] ?? NaN);
    const minRetryConcurrency = Number(kv['minRetryConcurrency'] ?? NaN);
    const remoteJwksCacheDurationSec = Number(
      kv['remoteJwksCacheDurationSec'] ?? NaN,
    );
    const bodyModeRaw = kv['extProcBodyMode'] ?? '';
    const reject0RttRaw = kv['rejectQuic0RttEarlyDataOnMutations'] ?? '';

    const validParallel =
      Number.isInteger(maxParallelRequests) &&
      ((maxParallelRequests >= 64 && maxParallelRequests <= 65536) ||
        maxParallelRequests === 4294967295);

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(policyProfile) ||
      !validParallel ||
      !Number.isInteger(retryBudgetPercent) ||
      retryBudgetPercent < 1 ||
      retryBudgetPercent > 50 ||
      !Number.isInteger(minRetryConcurrency) ||
      minRetryConcurrency < 1 ||
      minRetryConcurrency > 32 ||
      !Number.isInteger(remoteJwksCacheDurationSec) ||
      remoteJwksCacheDurationSec < 30 ||
      remoteJwksCacheDurationSec > 86400 ||
      !ALLOWED_EXTPROC_BODY_MODES.has(bodyModeRaw) ||
      (reject0RttRaw !== 'true' && reject0RttRaw !== 'false')
    ) {
      return invalidBase(
        'Envoy Gateway policy requires valid policyProfile, maxParallelRequests ([64..65536] or 4294967295), retryBudgetPercent [1..50], minRetryConcurrency [1..32], remoteJwksCacheDurationSec [30..86400], extProcBodyMode (None|Streamed|FullDuplexStreamed|Buffered), and boolean rejectQuic0RttEarlyDataOnMutations.',
        policyProfile,
      );
    }

    const extProcBodyMode =
      bodyModeRaw as EnvoyGatewayPolicyInspectResult['extProcBodyMode'];
    const rejectQuic0RttEarlyDataOnMutations = reject0RttRaw === 'true';

    if (
      maxParallelRequests > 32768 ||
      extProcBodyMode === 'Buffered' ||
      !rejectQuic0RttEarlyDataOnMutations ||
      retryBudgetPercent > 35
    ) {
      return {
        valid: true,
        posture:
          'unbounded-circuitbreaker-buffered-extproc-or-quic-0rtt-replay-risk',
        policyProfile,
        maxParallelRequests,
        retryBudgetPercent,
        minRetryConcurrency,
        remoteJwksCacheDurationSec,
        extProcBodyMode,
        rejectQuic0RttEarlyDataOnMutations,
      };
    }

    if (
      retryBudgetPercent > 20 ||
      minRetryConcurrency > 12 ||
      remoteJwksCacheDurationSec < 60 ||
      remoteJwksCacheDurationSec > 3600 ||
      extProcBodyMode === 'FullDuplexStreamed'
    ) {
      return {
        valid: true,
        posture: 'high-retry-budget-duplex-extproc-or-jwks-ttl-drift-watch',
        policyProfile,
        maxParallelRequests,
        retryBudgetPercent,
        minRetryConcurrency,
        remoteJwksCacheDurationSec,
        extProcBodyMode,
        rejectQuic0RttEarlyDataOnMutations,
      };
    }

    return {
      valid: true,
      posture: 'envoy-gateway-circuitbreaker-jwks-streamed-0rtt-hardened',
      policyProfile,
      maxParallelRequests,
      retryBudgetPercent,
      minRetryConcurrency,
      remoteJwksCacheDurationSec,
      extProcBodyMode,
      rejectQuic0RttEarlyDataOnMutations,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface EnvoyGatewayBackendTrafficSecurityPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly EnvoyGatewayPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          envoyGatewayPolicySpec: string,
          analysis: EnvoyGatewayPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_ENVOY_GW_SPEC =
    'policyProfile=eg-ai-edge-prod; maxParallelRequests=2048; retryBudgetPercent=10; minRetryConcurrency=3; remoteJwksCacheDurationSec=300; extProcBodyMode=Streamed; rejectQuic0RttEarlyDataOnMutations=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_ENVOY_GW_SPEC),
    presets = DEFAULT_ENVOY_GATEWAY_BACKEND_TRAFFIC_SECURITY_PRESETS,
    placeholder = DEFAULT_ENVOY_GW_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: EnvoyGatewayBackendTrafficSecurityPolicyInputProps = $props();

  const analysis = $derived(
    inspectEnvoyGatewayBackendTrafficSecurityPolicySpec(value),
  );
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(
      nextRaw,
      inspectEnvoyGatewayBackendTrafficSecurityPolicySpec(nextRaw),
    );
  }

  function postureBadgeClass(
    p: EnvoyGatewayBackendTrafficSecurityPosture,
  ): string {
    if (p === 'envoy-gateway-circuitbreaker-jwks-streamed-0rtt-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'high-retry-budget-duplex-extproc-or-jwks-ttl-drift-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: EnvoyGatewayBackendTrafficSecurityPosture): string {
    if (p === 'envoy-gateway-circuitbreaker-jwks-streamed-0rtt-hardened') {
      return 'ENVOY GW HARDENED';
    }
    if (p === 'high-retry-budget-duplex-extproc-or-jwks-ttl-drift-watch') {
      return 'RETRY / JWKS WATCH';
    }
    if (
      p ===
      'unbounded-circuitbreaker-buffered-extproc-or-quic-0rtt-replay-risk'
    ) {
      return 'BUFFERED / 0-RTT RISK';
    }
    return 'INVALID ENVOY GW SPEC';
  }
</script>

<div
  class={cn('svadmin-envoy-gateway-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="EnvoyGatewayBackendTrafficSecurityPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-envoy-gateway-policy-input-field"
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
      data-testid="svadmin-envoy-gateway-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Envoy Gateway policy presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.envoyGatewayPolicySpec)}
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
      profile={analysis.policyProfile} · maxParallel={analysis.maxParallelRequests} · retryBudget={analysis.retryBudgetPercent}% · extProc={analysis.extProcBodyMode}
    </p>
  {/if}
</div>
