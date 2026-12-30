<script module lang="ts">
  export type ArgoRolloutsCanaryAnalysisGatePosture =
    | 'argo-rollouts-canary-label-secret-nan-guarded-hardened'
    | 'zero-inconclusive-deadlock-or-relaxed-failure-limit-watch'
    | 'allsecrets-exfiltration-unguarded-nan-or-disabled-rollback-risk'
    | 'invalid';

  export interface ArgoRolloutsAnalysisPresetOption {
    readonly label: string;
    readonly rolloutAnalysisSpec: string;
  }

  export interface ArgoRolloutsAnalysisInspectResult {
    readonly valid: boolean;
    readonly posture: ArgoRolloutsCanaryAnalysisGatePosture;
    readonly rolloutAnalysisProfile: string;
    readonly metricProvider: 'prometheus' | 'datadog' | 'web' | 'otel_job';
    readonly failureLimit: number;
    readonly inconclusiveLimit: number;
    readonly consecutiveSuccessLimit: number;
    readonly sharedSecretMode: 'LabelFilter' | 'AllSecrets';
    readonly guardNanInfEmptyResult: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_PROVIDERS = new Set(['prometheus', 'datadog', 'web', 'otel_job']);
  const ALLOWED_SECRET_MODES = new Set(['LabelFilter', 'AllSecrets']);

  export const DEFAULT_ARGO_ROLLOUTS_CANARY_ANALYSIS_GATE_PRESETS: readonly ArgoRolloutsAnalysisPresetOption[] =
    [
      {
        label: 'Hardened Argo Rollouts Canary Gate (LabelFilter Secrets + isNaN/len Guard + 3 Consecutive Successes)',
        rolloutAnalysisSpec:
          'rolloutAnalysisProfile=argo-canary-gateway-slo-prod; metricProvider=prometheus; failureLimit=1; inconclusiveLimit=2; consecutiveSuccessLimit=3; sharedSecretMode=LabelFilter; guardNanInfEmptyResult=true',
      },
      {
        label: 'Zero Inconclusive Pause Deadlock or Relaxed Failure Limit Watch',
        rolloutAnalysisSpec:
          'rolloutAnalysisProfile=argo-canary-checkout-stage; metricProvider=datadog; failureLimit=4; inconclusiveLimit=0; consecutiveSuccessLimit=0; sharedSecretMode=LabelFilter; guardNanInfEmptyResult=true',
      },
      {
        label: 'AllSecrets Cross-Tenant Exfiltration, Unguarded NaN & Disabled Rollback Gate Risk',
        rolloutAnalysisSpec:
          'rolloutAnalysisProfile=argo-canary-shared-unsafe; metricProvider=web; failureLimit=-1; inconclusiveLimit=0; consecutiveSuccessLimit=0; sharedSecretMode=AllSecrets; guardNanInfEmptyResult=false',
      },
    ];

  export function inspectArgoRolloutsCanaryAnalysisGatePolicySpec(
    raw: string | null | undefined,
  ): ArgoRolloutsAnalysisInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      rolloutAnalysisProfile = '',
    ): ArgoRolloutsAnalysisInspectResult => ({
      valid: false,
      posture: 'invalid',
      rolloutAnalysisProfile,
      metricProvider: 'prometheus',
      failureLimit: 1,
      inconclusiveLimit: 2,
      consecutiveSuccessLimit: 3,
      sharedSecretMode: 'LabelFilter',
      guardNanInfEmptyResult: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Argo Rollouts canary analysis gate policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Argo Rollouts analysis policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Argo Rollouts policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Argo Rollouts directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(`Invalid Argo Rollouts directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const rolloutAnalysisProfile = kv['rolloutAnalysisProfile'] ?? '';
    const providerRaw = kv['metricProvider'] ?? '';
    const failLim = Number(kv['failureLimit'] ?? NaN);
    const inconcLim = Number(kv['inconclusiveLimit'] ?? NaN);
    const consecSucc = Number(kv['consecutiveSuccessLimit'] ?? NaN);
    const secretModeRaw = kv['sharedSecretMode'] ?? '';
    const guardNanRaw = kv['guardNanInfEmptyResult'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(rolloutAnalysisProfile) ||
      !ALLOWED_PROVIDERS.has(providerRaw) ||
      !Number.isInteger(failLim) ||
      failLim < -1 ||
      failLim > 10 ||
      !Number.isInteger(inconcLim) ||
      inconcLim < 0 ||
      inconcLim > 10 ||
      !Number.isInteger(consecSucc) ||
      consecSucc < 0 ||
      consecSucc > 20 ||
      !ALLOWED_SECRET_MODES.has(secretModeRaw) ||
      (guardNanRaw !== 'true' && guardNanRaw !== 'false')
    ) {
      return invalidBase(
        'Argo Rollouts policy requires valid rolloutAnalysisProfile, metricProvider (prometheus|datadog|web|otel_job), failureLimit [-1..10], inconclusiveLimit [0..10], consecutiveSuccessLimit [0..20], sharedSecretMode (LabelFilter|AllSecrets), and boolean guardNanInfEmptyResult.',
        rolloutAnalysisProfile,
      );
    }

    const metricProvider = providerRaw as ArgoRolloutsAnalysisInspectResult['metricProvider'];
    const sharedSecretMode = secretModeRaw as ArgoRolloutsAnalysisInspectResult['sharedSecretMode'];
    const guardNanInfEmptyResult = guardNanRaw === 'true';

    if (
      sharedSecretMode === 'AllSecrets' ||
      !guardNanInfEmptyResult ||
      (failLim === -1 && consecSucc === 0)
    ) {
      return {
        valid: true,
        posture: 'allsecrets-exfiltration-unguarded-nan-or-disabled-rollback-risk',
        rolloutAnalysisProfile,
        metricProvider,
        failureLimit: failLim,
        inconclusiveLimit: inconcLim,
        consecutiveSuccessLimit: consecSucc,
        sharedSecretMode,
        guardNanInfEmptyResult,
      };
    }

    if (inconcLim === 0 || failLim === -1 || failLim > 2 || consecSucc === 0) {
      return {
        valid: true,
        posture: 'zero-inconclusive-deadlock-or-relaxed-failure-limit-watch',
        rolloutAnalysisProfile,
        metricProvider,
        failureLimit: failLim,
        inconclusiveLimit: inconcLim,
        consecutiveSuccessLimit: consecSucc,
        sharedSecretMode,
        guardNanInfEmptyResult,
      };
    }

    return {
      valid: true,
      posture: 'argo-rollouts-canary-label-secret-nan-guarded-hardened',
      rolloutAnalysisProfile,
      metricProvider,
      failureLimit: failLim,
      inconclusiveLimit: inconcLim,
      consecutiveSuccessLimit: consecSucc,
      sharedSecretMode,
      guardNanInfEmptyResult,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface ArgoRolloutsCanaryAnalysisGatePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly ArgoRolloutsAnalysisPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((rolloutAnalysisSpec: string, analysis: ArgoRolloutsAnalysisInspectResult) => void)
      | undefined;
  }

  const DEFAULT_ARGO_SPEC =
    'rolloutAnalysisProfile=argo-canary-gateway-slo-prod; metricProvider=prometheus; failureLimit=1; inconclusiveLimit=2; consecutiveSuccessLimit=3; sharedSecretMode=LabelFilter; guardNanInfEmptyResult=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_ARGO_SPEC),
    presets = DEFAULT_ARGO_ROLLOUTS_CANARY_ANALYSIS_GATE_PRESETS,
    placeholder = DEFAULT_ARGO_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: ArgoRolloutsCanaryAnalysisGatePolicyInputProps = $props();

  const analysis = $derived(inspectArgoRolloutsCanaryAnalysisGatePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectArgoRolloutsCanaryAnalysisGatePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: ArgoRolloutsCanaryAnalysisGatePosture): string {
    if (p === 'argo-rollouts-canary-label-secret-nan-guarded-hardened') return 'bg-success/15 text-success';
    if (p === 'zero-inconclusive-deadlock-or-relaxed-failure-limit-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: ArgoRolloutsCanaryAnalysisGatePosture): string {
    if (p === 'argo-rollouts-canary-label-secret-nan-guarded-hardened') return 'ARGO CANARY HARDENED';
    if (p === 'zero-inconclusive-deadlock-or-relaxed-failure-limit-watch') return 'INCONCLUSIVE / LIMIT WATCH';
    if (p === 'allsecrets-exfiltration-unguarded-nan-or-disabled-rollback-risk') return 'ALLSECRETS / NAN GATE RISK';
    return 'INVALID ARGO SPEC';
  }
</script>

<div
  class={cn('svadmin-argo-rollouts-analysis-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="ArgoRolloutsCanaryAnalysisGatePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-argo-rollouts-analysis-input-field"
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
      data-testid="svadmin-argo-rollouts-analysis-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Argo Rollouts Canary Analysis presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.rolloutAnalysisSpec)}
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
      profile={analysis.rolloutAnalysisProfile} · provider={analysis.metricProvider} · failLimit={analysis.failureLimit} · secretMode={analysis.sharedSecretMode}
    </p>
  {/if}
</div>
