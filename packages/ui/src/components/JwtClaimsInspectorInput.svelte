<script module lang="ts">
  export type JwtSecurityPosture =
    | 'asymmetric-strong'
    | 'symmetric-hmac'
    | 'alg-none-critical'
    | 'invalid';

  export interface JwtPresetOption {
    readonly label: string;
    readonly token: string;
  }

  export interface JwtStructureInspectionResult {
    readonly valid: boolean;
    readonly posture: JwtSecurityPosture;
    readonly alg?: string | undefined;
    readonly kid?: string | undefined;
    readonly iss?: string | undefined;
    readonly sub?: string | undefined;
    readonly exp?: number | undefined;
    readonly claimKeys: readonly string[];
    readonly hasSignatureSegment: boolean;
    readonly error?: string | undefined;
  }

  // Deterministic synthetic RFC 7519 sample tokens (header.payload.signature).
  export const DEFAULT_JWT_SAMPLE_PRESETS: readonly JwtPresetOption[] = [
    {
      label: 'ES256 Asymmetric',
      token:
        'eyJhbGciOiJFUzI1NiIsImtpZCI6ImtpZC0yMDI2LTAxIiwidHlwIjoiSldUIn0.eyJpc3MiOiJodHRwczovL2lkLmV4YW1wbGUuY29tIiwic3ViIjoic3ZjLWdhdGV3YXkiLCJleHAiOjE5MjQ5OTIwMDB9.c2lnbmF0dXJlX2VzMjU2X3NhbXBsZQ',
    },
    {
      label: 'HS256 Symmetric',
      token:
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJpbnRlcm5hbC1hdXRoIiwic3ViIjoid29ya2VyLTEiLCJleHAiOjE5MjQ5OTIwMDB9.c2lnbmF0dXJlX2hzMjU2X3NhbXBsZQ',
    },
    {
      label: 'Alg None Attack',
      token:
        'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJpc3MiOiJhdHRhY2tlciIsInN1YiI6ImFkbWluIn0.',
    },
  ];

  const B64URL_RE = /^[A-Za-z0-9_-]*$/u;
  const ASYMMETRIC_ALGS = new Set([
    'ES256',
    'ES384',
    'ES512',
    'EdDSA',
    'RS256',
    'RS384',
    'RS512',
    'PS256',
    'PS384',
    'PS512',
  ]);
  const SYMMETRIC_ALGS = new Set(['HS256', 'HS384', 'HS512']);
  const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

  function decodeBase64UrlJson(segment: string): Record<string, unknown> | null {
    if (!segment || !B64URL_RE.test(segment)) return null;
    try {
      const padded =
        segment.replace(/-/gu, '+').replace(/_/gu, '/') +
        '='.repeat((4 - (segment.length % 4)) % 4);
      const binary =
        typeof atob === 'function'
          ? atob(padded)
          : Buffer.from(padded, 'base64').toString('binary');
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      const parsed: unknown = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return null;
      }
      const safe = Object.create(null) as Record<string, unknown>;
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (!FORBIDDEN_KEYS.has(k)) safe[k] = v;
      }
      return safe;
    } catch {
      return null;
    }
  }

  export function inspectJwtStructureSpec(
    rawInput: string,
  ): JwtStructureInspectionResult {
    const trimmed = rawInput.trim().replace(/^Bearer\s+/iu, '');
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        claimKeys: Object.freeze([]),
        hasSignatureSegment: false,
        error: 'RFC 7519 compact JWT (header.payload.signature) is required.',
      };
    }

    const parts = trimmed.split('.');
    if (parts.length !== 3) {
      return {
        valid: false,
        posture: 'invalid',
        claimKeys: Object.freeze([]),
        hasSignatureSegment: false,
        error: `Expected 3 dot-separated JWS segments, received ${parts.length}.`,
      };
    }

    const [hSeg = '', pSeg = '', sSeg = ''] = parts;
    if (!B64URL_RE.test(sSeg)) {
      return {
        valid: false,
        posture: 'invalid',
        claimKeys: Object.freeze([]),
        hasSignatureSegment: false,
        error: 'JWT signature segment contains invalid non-base64url characters.',
      };
    }

    const header = decodeBase64UrlJson(hSeg);
    const payload = decodeBase64UrlJson(pSeg);
    if (!header || !payload) {
      return {
        valid: false,
        posture: 'invalid',
        claimKeys: Object.freeze([]),
        hasSignatureSegment: sSeg.length > 0,
        error: 'Unable to decode base64url JSON JOSE header or JWT claims payload.',
      };
    }

    const alg = typeof header['alg'] === 'string' ? header['alg'].trim() : '';
    if (!alg) {
      return {
        valid: false,
        posture: 'invalid',
        claimKeys: Object.freeze([]),
        hasSignatureSegment: sSeg.length > 0,
        error: 'JOSE header is missing required "alg" string parameter.',
      };
    }

    const kid = typeof header['kid'] === 'string' ? header['kid'] : undefined;
    const iss = typeof payload['iss'] === 'string' ? payload['iss'] : undefined;
    const sub = typeof payload['sub'] === 'string' ? payload['sub'] : undefined;
    const exp =
      typeof payload['exp'] === 'number' && Number.isFinite(payload['exp'])
        ? payload['exp']
        : undefined;
    const claimKeys = Object.freeze(Object.keys(payload).sort());
    const hasSignatureSegment = sSeg.length > 0;

    if (alg.toLowerCase() === 'none' || !hasSignatureSegment) {
      return {
        valid: true,
        posture: 'alg-none-critical',
        alg,
        kid,
        iss,
        sub,
        exp,
        claimKeys,
        hasSignatureSegment,
      };
    }

    if (ASYMMETRIC_ALGS.has(alg)) {
      return {
        valid: true,
        posture: 'asymmetric-strong',
        alg,
        kid,
        iss,
        sub,
        exp,
        claimKeys,
        hasSignatureSegment,
      };
    }

    if (SYMMETRIC_ALGS.has(alg)) {
      return {
        valid: true,
        posture: 'symmetric-hmac',
        alg,
        kid,
        iss,
        sub,
        exp,
        claimKeys,
        hasSignatureSegment,
      };
    }

    return {
      valid: false,
      posture: 'invalid',
      alg,
      claimKeys,
      hasSignatureSegment,
      error: `Unsupported or non-standard JOSE signing algorithm "${alg}".`,
    };
  }
</script>

<script lang="ts">
  import KeyRound from '@lucide/svelte/icons/key-round';
  import { cn } from '../utils.js';

  export interface JwtClaimsInspectorInputProps {
    value?: string | undefined;
    presets?: readonly JwtPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((token: string, analysis: JwtStructureInspectionResult) => void)
      | undefined;
  }

  let {
    value = $bindable(DEFAULT_JWT_SAMPLE_PRESETS[0]?.token ?? ''),
    presets = DEFAULT_JWT_SAMPLE_PRESETS,
    placeholder = 'eyJhbGciOiJFUzI1NiIs... (header.payload.signature)',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'RFC 7519 JWT claims inspector input',
    class: className = '',
    onchange,
  }: JwtClaimsInspectorInputProps = $props();

  const analysis = $derived(inspectJwtStructureSpec(value));

  function commitToken(nextRaw: string): void {
    if (disabled || readonly) return;
    value = nextRaw;
    onchange?.(nextRaw, inspectJwtStructureSpec(nextRaw));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="JwtClaimsInspectorInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-52 flex-1 items-center">
      <KeyRound
        class="pointer-events-none absolute inset-inline-start-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        {id}
        {name}
        type="text"
        {value}
        {placeholder}
        {disabled}
        {readonly}
        {required}
        aria-label={ariaLabel}
        aria-invalid={!analysis.valid || undefined}
        data-testid="svadmin-jwt-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) =>
          commitToken((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-jwt-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'asymmetric-strong' &&
          'bg-success/15 text-success',
        analysis.posture === 'symmetric-hmac' && 'bg-warning/15 text-warning',
        (analysis.posture === 'alg-none-critical' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'asymmetric-strong'
        ? `ASYMMETRIC (${analysis.alg})`
        : analysis.posture === 'symmetric-hmac'
          ? `SYMMETRIC (${analysis.alg})`
          : analysis.posture === 'alg-none-critical'
            ? 'ALG NONE / UNSIGNED'
            : 'INVALID JWT'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-jwt-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value === preset.token
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitToken(preset.token)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-jwt-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      alg={analysis.alg}{analysis.kid ? ` · kid=${analysis.kid}` : ''}{analysis.iss ? ` · iss=${analysis.iss}` : ''}{analysis.sub ? ` · sub=${analysis.sub}` : ''} · claims=[{analysis.claimKeys.join(',')}]
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
