<script module lang="ts">
  export type CorsOriginPolicyPosture =
    | 'explicit-https-origin-hardened'
    | 'loopback-or-multi-origin-watch'
    | 'wildcard-or-null-origin-risk'
    | 'invalid';

  export interface CorsOriginPolicyPresetOption {
    readonly label: string;
    readonly policy: string;
  }

  export interface CorsOriginPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: CorsOriginPolicyPosture;
    readonly origins: readonly string[];
    readonly allowCredentials: boolean;
    readonly hasWildcard: boolean;
    readonly hasNullOrigin: boolean;
    readonly hasInsecureHttp: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_CORS_ORIGIN_POLICY_PRESETS: readonly CorsOriginPolicyPresetOption[] =
    [
      {
        label: 'Explicit HTTPS Hardened',
        policy:
          'https://console.corp.example, https://admin.corp.example; credentials=true',
      },
      {
        label: 'Loopback Dev Origin Watch',
        policy:
          'https://console.corp.example, http://localhost:5173; credentials=true',
      },
      {
        label: 'Wildcard + Null Origin Risk',
        policy: '*, null; credentials=true',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const ORIGIN_RE =
    /^(https?):\/\/([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*)(?::([0-9]{1,5}))?$/iu;

  function isLoopbackHost(host: string): boolean {
    const low = host.toLowerCase();
    return low === 'localhost' || low === '127.0.0.1';
  }

  export function inspectCorsOriginPolicySpec(
    rawInput: string,
  ): CorsOriginPolicyInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        origins: [],
        allowCredentials: false,
        hasWildcard: false,
        hasNullOrigin: false,
        hasInsecureHttp: false,
        error:
          'CORS origin policy is required (e.g. https://console.corp.example; credentials=true).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        origins: [],
        allowCredentials: false,
        hasWildcard: false,
        hasNullOrigin: false,
        hasInsecureHttp: false,
        error: 'CORS policy rejects CRLF header injection characters and >2,048 length.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          origins: [],
          allowCredentials: false,
          hasWildcard: false,
          hasNullOrigin: false,
          hasInsecureHttp: false,
          error: `Unsafe prototype token "${bad}" rejected in CORS policy.`,
        };
      }
    }

    const clauses = trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (clauses.length === 0 || !clauses[0]) {
      return {
        valid: false,
        posture: 'invalid',
        origins: [],
        allowCredentials: false,
        hasWildcard: false,
        hasNullOrigin: false,
        hasInsecureHttp: false,
        error: 'At least one origin token is required before directive parameters.',
      };
    }

    let allowCredentials = false;
    for (const param of clauses.slice(1)) {
      const m = /^credentials\s*=\s*(true|false)$/iu.exec(param);
      if (!m || !m[1]) {
        return {
          valid: false,
          posture: 'invalid',
          origins: [],
          allowCredentials: false,
          hasWildcard: false,
          hasNullOrigin: false,
          hasInsecureHttp: false,
          error: `Unsupported CORS directive "${param}"; expected credentials=true|false.`,
        };
      }
      allowCredentials = m[1].toLowerCase() === 'true';
    }

    const originTokens = clauses[0]
      .split(',')
      .map((o) => o.trim())
      .filter((o) => o.length > 0);
    if (originTokens.length === 0) {
      return {
        valid: false,
        posture: 'invalid',
        origins: [],
        allowCredentials,
        hasWildcard: false,
        hasNullOrigin: false,
        hasInsecureHttp: false,
        error: 'At least one CORS allowlist origin is required.',
      };
    }

    let hasWildcard = false;
    let hasNullOrigin = false;
    let hasInsecureHttp = false;
    let hasLoopback = false;

    for (const tok of originTokens) {
      if (tok === '*') {
        hasWildcard = true;
        continue;
      }
      if (tok.toLowerCase() === 'null') {
        hasNullOrigin = true;
        continue;
      }
      if (tok.includes('*')) {
        hasWildcard = true;
        continue;
      }
      const m = ORIGIN_RE.exec(tok);
      if (!m || !m[1] || !m[2]) {
        return {
          valid: false,
          posture: 'invalid',
          origins: [],
          allowCredentials,
          hasWildcard: false,
          hasNullOrigin: false,
          hasInsecureHttp: false,
          error: `Malformed origin "${tok}"; origins must exclude paths/queries and match scheme://host[:port].`,
        };
      }
      const scheme = m[1].toLowerCase();
      const host = m[2];
      const port = m[3] !== undefined ? Number(m[3]) : 443;
      if (port < 1 || port > 65535) {
        return {
          valid: false,
          posture: 'invalid',
          origins: [],
          allowCredentials,
          hasWildcard: false,
          hasNullOrigin: false,
          hasInsecureHttp: false,
          error: `Origin port out of range 1..65535 in "${tok}".`,
        };
      }
      if (scheme === 'http') {
        if (isLoopbackHost(host)) hasLoopback = true;
        else hasInsecureHttp = true;
      }
    }

    if (hasWildcard || hasNullOrigin || hasInsecureHttp) {
      return {
        valid: true,
        posture: 'wildcard-or-null-origin-risk',
        origins: originTokens,
        allowCredentials,
        hasWildcard,
        hasNullOrigin,
        hasInsecureHttp,
      };
    }

    if (hasLoopback || originTokens.length >= 4) {
      return {
        valid: true,
        posture: 'loopback-or-multi-origin-watch',
        origins: originTokens,
        allowCredentials,
        hasWildcard,
        hasNullOrigin,
        hasInsecureHttp,
      };
    }

    return {
      valid: true,
      posture: 'explicit-https-origin-hardened',
      origins: originTokens,
      allowCredentials,
      hasWildcard,
      hasNullOrigin,
      hasInsecureHttp,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface CorsOriginPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly CorsOriginPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((policy: string, analysis: CorsOriginPolicyInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'https://console.corp.example, https://admin.corp.example; credentials=true',
    ),
    presets = DEFAULT_CORS_ORIGIN_POLICY_PRESETS,
    placeholder = 'https://console.corp.example; credentials=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: CorsOriginPolicyInputProps = $props();

  const analysis = $derived(inspectCorsOriginPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectCorsOriginPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: CorsOriginPolicyPosture): string {
    if (p === 'explicit-https-origin-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'loopback-or-multi-origin-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: CorsOriginPolicyPosture): string {
    if (p === 'explicit-https-origin-hardened') return 'EXPLICIT HTTPS';
    if (p === 'loopback-or-multi-origin-watch') return 'LOOPBACK / MULTI-ORIGIN';
    if (p === 'wildcard-or-null-origin-risk') return 'WILDCARD / NULL RISK';
    return 'INVALID CORS';
  }
</script>

<div
  class={cn('svadmin-cors-origin-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="CorsOriginPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-cors-input-field"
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
      data-testid="svadmin-cors-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-cors-meta">
      {#if analysis.valid}
        origins {analysis.origins.length} · credentials {String(analysis.allowCredentials)} · wildcard {String(analysis.hasWildcard)}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-cors-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.policy)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
