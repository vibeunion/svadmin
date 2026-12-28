<script module lang="ts">
  export type EnvoyAiGatewayRateLimitPosture =
    | 'enforced-prompt-completion-tpm-bounded-burst-hardened'
    | 'shadow-dryrun-or-elevated-burst-multiplier-watch'
    | 'completion-only-prompt-flood-or-unbounded-tpm-risk'
    | 'invalid';

  export interface EnvoyAiGatewayRateLimitPresetOption {
    readonly label: string;
    readonly ratelimitSpec: string;
  }

  export interface EnvoyAiGatewayRateLimitInspectResult {
    readonly valid: boolean;
    readonly posture: EnvoyAiGatewayRateLimitPosture;
    readonly routePolicy: string;
    readonly tokensPerMinuteLimit: number;
    readonly requestsPerMinuteLimit: number;
    readonly burstMultiplier: number;
    readonly countPromptAndCompletion: boolean;
    readonly shadowMode: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_ENVOY_AI_GATEWAY_RATELIMIT_PRESETS: readonly EnvoyAiGatewayRateLimitPresetOption[] =
    [
      {
        label: 'Enforced Prompt+Completion 240k TPM + 1.5x Burst Hardened',
        ratelimitSpec:
          'routePolicy=enterprise-tenant-tier1; tokensPerMinuteLimit=240000; requestsPerMinuteLimit=300; burstMultiplier=1.5; countPromptAndCompletion=true; shadowMode=false',
      },
      {
        label: 'Shadow Dry-Run / 3.0x Burst Multiplier Watch',
        ratelimitSpec:
          'routePolicy=canary-agent-tier; tokensPerMinuteLimit=600000; requestsPerMinuteLimit=900; burstMultiplier=3; countPromptAndCompletion=true; shadowMode=true',
      },
      {
        label: 'Completion-Only Prompt-Flood Bypass & 10M TPM Risk',
        ratelimitSpec:
          'routePolicy=unbounded-public-proxy; tokensPerMinuteLimit=10000000; requestsPerMinuteLimit=12000; burstMultiplier=8; countPromptAndCompletion=false; shadowMode=false',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectEnvoyAiGatewayTokenRateLimitSpec(
    rawInput: string,
  ): EnvoyAiGatewayRateLimitInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        routePolicy: '',
        tokensPerMinuteLimit: 0,
        requestsPerMinuteLimit: 0,
        burstMultiplier: 0,
        countPromptAndCompletion: false,
        shadowMode: false,
        error:
          'Envoy AI Gateway rate-limit spec is required (routePolicy, tokensPerMinuteLimit, requestsPerMinuteLimit, burstMultiplier, countPromptAndCompletion, shadowMode).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        routePolicy: '',
        tokensPerMinuteLimit: 0,
        requestsPerMinuteLimit: 0,
        burstMultiplier: 0,
        countPromptAndCompletion: false,
        shadowMode: false,
        error: 'Envoy AI Gateway spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          routePolicy: '',
          tokensPerMinuteLimit: 0,
          requestsPerMinuteLimit: 0,
          burstMultiplier: 0,
          countPromptAndCompletion: false,
          shadowMode: false,
          error: `Unsafe prototype token "${bad}" rejected in Envoy AI Gateway spec.`,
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
          routePolicy: '',
          tokensPerMinuteLimit: 0,
          requestsPerMinuteLimit: 0,
          burstMultiplier: 0,
          countPromptAndCompletion: false,
          shadowMode: false,
          error: `Malformed Envoy AI Gateway directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          routePolicy: '',
          tokensPerMinuteLimit: 0,
          requestsPerMinuteLimit: 0,
          burstMultiplier: 0,
          countPromptAndCompletion: false,
          shadowMode: false,
          error: `Invalid Envoy AI Gateway key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const routePolicy = kv.get('routePolicy') ?? '';
    const tpm = Number(kv.get('tokensPerMinuteLimit') ?? NaN);
    const rpm = Number(kv.get('requestsPerMinuteLimit') ?? NaN);
    const burst = Number(kv.get('burstMultiplier') ?? NaN);
    const countBothRaw = kv.get('countPromptAndCompletion') ?? '';
    const shadowRaw = kv.get('shadowMode') ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(routePolicy) ||
      !Number.isInteger(tpm) ||
      tpm < 1_000 ||
      tpm > 100_000_000 ||
      !Number.isInteger(rpm) ||
      rpm < 1 ||
      rpm > 1_000_000 ||
      !Number.isFinite(burst) ||
      burst < 1 ||
      burst > 20 ||
      (countBothRaw !== 'true' && countBothRaw !== 'false') ||
      (shadowRaw !== 'true' && shadowRaw !== 'false')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        routePolicy,
        tokensPerMinuteLimit: 0,
        requestsPerMinuteLimit: 0,
        burstMultiplier: 0,
        countPromptAndCompletion: false,
        shadowMode: false,
        error:
          'Envoy AI Gateway spec requires routePolicy, tokensPerMinuteLimit (1000..100000000), requestsPerMinuteLimit (1..1000000), burstMultiplier (1..20), countPromptAndCompletion=true|false, and shadowMode=true|false.',
      };
    }

    const countPromptAndCompletion = countBothRaw === 'true';
    const shadowMode = shadowRaw === 'true';

    if (!countPromptAndCompletion || tpm > 5_000_000 || burst >= 5) {
      return {
        valid: true,
        posture: 'completion-only-prompt-flood-or-unbounded-tpm-risk',
        routePolicy,
        tokensPerMinuteLimit: tpm,
        requestsPerMinuteLimit: rpm,
        burstMultiplier: burst,
        countPromptAndCompletion,
        shadowMode,
      };
    }

    if (shadowMode || tpm > 1_000_000 || burst > 2 || rpm > 2_000) {
      return {
        valid: true,
        posture: 'shadow-dryrun-or-elevated-burst-multiplier-watch',
        routePolicy,
        tokensPerMinuteLimit: tpm,
        requestsPerMinuteLimit: rpm,
        burstMultiplier: burst,
        countPromptAndCompletion,
        shadowMode,
      };
    }

    return {
      valid: true,
      posture: 'enforced-prompt-completion-tpm-bounded-burst-hardened',
      routePolicy,
      tokensPerMinuteLimit: tpm,
      requestsPerMinuteLimit: rpm,
      burstMultiplier: burst,
      countPromptAndCompletion,
      shadowMode,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface EnvoyAiGatewayTokenRateLimitInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly EnvoyAiGatewayRateLimitPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((ratelimitSpec: string, analysis: EnvoyAiGatewayRateLimitInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'routePolicy=enterprise-tenant-tier1; tokensPerMinuteLimit=240000; requestsPerMinuteLimit=300; burstMultiplier=1.5; countPromptAndCompletion=true; shadowMode=false',
    ),
    presets = DEFAULT_ENVOY_AI_GATEWAY_RATELIMIT_PRESETS,
    placeholder = 'routePolicy=enterprise-tenant-tier1; tokensPerMinuteLimit=240000; requestsPerMinuteLimit=300; burstMultiplier=1.5; countPromptAndCompletion=true; shadowMode=false',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: EnvoyAiGatewayTokenRateLimitInputProps = $props();

  const analysis = $derived(inspectEnvoyAiGatewayTokenRateLimitSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectEnvoyAiGatewayTokenRateLimitSpec(nextRaw));
  }

  function postureBadgeClass(p: EnvoyAiGatewayRateLimitPosture): string {
    if (p === 'enforced-prompt-completion-tpm-bounded-burst-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'shadow-dryrun-or-elevated-burst-multiplier-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: EnvoyAiGatewayRateLimitPosture): string {
    if (p === 'enforced-prompt-completion-tpm-bounded-burst-hardened') {
      return 'AI GATEWAY TPM HARDENED';
    }
    if (p === 'shadow-dryrun-or-elevated-burst-multiplier-watch') {
      return 'SHADOW / BURST WATCH';
    }
    if (p === 'completion-only-prompt-flood-or-unbounded-tpm-risk') {
      return 'PROMPT-FLOOD / TPM RISK';
    }
    return 'INVALID RATELIMIT SPEC';
  }
</script>

<div
  class={cn('svadmin-envoy-ai-ratelimit-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="EnvoyAiGatewayTokenRateLimitInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-envoy-ai-ratelimit-input-field"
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
      data-testid="svadmin-envoy-ai-ratelimit-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-envoy-ai-ratelimit-meta">
      {#if analysis.valid}
        {analysis.routePolicy} · {analysis.tokensPerMinuteLimit} TPM / {analysis.requestsPerMinuteLimit} RPM · burst {analysis.burstMultiplier}x · prompt+comp={analysis.countPromptAndCompletion}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-envoy-ai-ratelimit-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.ratelimitSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
