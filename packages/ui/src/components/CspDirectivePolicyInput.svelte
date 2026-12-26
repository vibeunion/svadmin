<script module lang="ts">
  export type CspDirectivePolicyPosture =
    | 'nonce-strict-dynamic-hardened'
    | 'host-allowlist-missing-frame-watch'
    | 'unsafe-eval-or-wildcard-risk'
    | 'invalid';

  export interface CspDirectivePolicyPresetOption {
    readonly label: string;
    readonly policy: string;
  }

  export interface CspDirectivePolicyInspectResult {
    readonly valid: boolean;
    readonly posture: CspDirectivePolicyPosture;
    readonly directiveCount: number;
    readonly hasUnsafeEvalOrInline: boolean;
    readonly hasWildcardSource: boolean;
    readonly hasFrameAncestorsLock: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_CSP_DIRECTIVE_POLICY_PRESETS: readonly CspDirectivePolicyPresetOption[] =
    [
      {
        label: 'Strict Nonce + Frame Lock',
        policy:
          "default-src 'none'; script-src 'nonce-r4nd0m99' 'strict-dynamic'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      },
      {
        label: 'Host Allowlist Missing Frame Lock',
        policy:
          "default-src 'self'; script-src 'self' https://cdn.corp.example; style-src 'self'",
      },
      {
        label: 'Unsafe-Eval & Wildcard Risk',
        policy:
          "default-src *; script-src 'self' 'unsafe-eval' 'unsafe-inline'",
      },
    ];

  const DIRECTIVE_NAME_RE = /^[a-z][a-z0-9-]{1,48}$/u;
  const FORBIDDEN_DIRECTIVES = new Set(['__proto__', 'constructor', 'prototype']);

  export function inspectCspDirectivePolicySpec(
    rawInput: string,
  ): CspDirectivePolicyInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        directiveCount: 0,
        hasUnsafeEvalOrInline: false,
        hasWildcardSource: false,
        hasFrameAncestorsLock: false,
        error:
          "W3C Content-Security-Policy string is required (e.g. default-src 'none'; script-src 'nonce-abc' 'strict-dynamic').",
      };
    }

    if (/[\r\n]/u.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        directiveCount: 0,
        hasUnsafeEvalOrInline: false,
        hasWildcardSource: false,
        hasFrameAncestorsLock: false,
        error:
          'CR/LF header-splitting characters rejected in Content-Security-Policy value.',
      };
    }

    const segments = trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (segments.length === 0) {
      return {
        valid: false,
        posture: 'invalid',
        directiveCount: 0,
        hasUnsafeEvalOrInline: false,
        hasWildcardSource: false,
        hasFrameAncestorsLock: false,
        error: 'No valid CSP directives found.',
      };
    }

    const seen = new Set<string>();
    let hasDefaultOrScript = false;
    let hasUnsafeEvalOrInline = false;
    let hasWildcardSource = false;
    let hasFrameAncestorsLock = false;
    let hasNonceOrHash = false;

    for (const seg of segments) {
      const tokens = seg.split(/\s+/u);
      const name = (tokens[0] ?? '').toLowerCase();
      const sources = tokens.slice(1);
      if (!DIRECTIVE_NAME_RE.test(name) || FORBIDDEN_DIRECTIVES.has(name)) {
        return {
          valid: false,
          posture: 'invalid',
          directiveCount: seen.size,
          hasUnsafeEvalOrInline,
          hasWildcardSource,
          hasFrameAncestorsLock,
          error: `Invalid CSP directive name "${name}".`,
        };
      }
      if (seen.has(name)) {
        return {
          valid: false,
          posture: 'invalid',
          directiveCount: seen.size,
          hasUnsafeEvalOrInline,
          hasWildcardSource,
          hasFrameAncestorsLock,
          error: `Duplicate CSP directive "${name}" (W3C CSP3 ignores subsequent duplicates).`,
        };
      }
      const valuelessOk =
        name === 'upgrade-insecure-requests' || name === 'block-all-mixed-content';
      if (!valuelessOk && sources.length === 0) {
        return {
          valid: false,
          posture: 'invalid',
          directiveCount: seen.size,
          hasUnsafeEvalOrInline,
          hasWildcardSource,
          hasFrameAncestorsLock,
          error: `CSP directive "${name}" requires at least one source expression.`,
        };
      }
      seen.add(name);
      if (name === 'default-src' || name === 'script-src') {
        hasDefaultOrScript = true;
      }
      if (name === 'frame-ancestors') {
        hasFrameAncestorsLock = !sources.includes('*');
      }
      for (const src of sources) {
        const low = src.toLowerCase();
        if (low === "'unsafe-eval'" || low === "'unsafe-inline'") {
          hasUnsafeEvalOrInline = true;
        }
        if (low === '*' || low === 'data:' || low === 'http:') {
          hasWildcardSource = true;
        }
        if (
          low.startsWith("'nonce-") ||
          low.startsWith("'sha256-") ||
          low.startsWith("'sha384-") ||
          low.startsWith("'sha512-") ||
          low === "'strict-dynamic'"
        ) {
          hasNonceOrHash = true;
        }
      }
    }

    if (!hasDefaultOrScript) {
      return {
        valid: false,
        posture: 'invalid',
        directiveCount: seen.size,
        hasUnsafeEvalOrInline,
        hasWildcardSource,
        hasFrameAncestorsLock,
        error: 'CSP policy must declare at least default-src or script-src.',
      };
    }

    let posture: CspDirectivePolicyPosture = 'nonce-strict-dynamic-hardened';
    if (hasUnsafeEvalOrInline || hasWildcardSource) {
      posture = 'unsafe-eval-or-wildcard-risk';
    } else if (!hasFrameAncestorsLock || !hasNonceOrHash) {
      posture = 'host-allowlist-missing-frame-watch';
    }

    return {
      valid: true,
      posture,
      directiveCount: seen.size,
      hasUnsafeEvalOrInline,
      hasWildcardSource,
      hasFrameAncestorsLock,
    };
  }
</script>

<script lang="ts">
  import Lock from '@lucide/svelte/icons/lock';
  import { cn } from '../utils.js';

  export interface CspDirectivePolicyInputProps {
    value?: string | undefined;
    presets?: readonly CspDirectivePolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((policy: string, analysis: CspDirectivePolicyInspectResult) => void)
      | undefined;
  }

  let {
    value = $bindable(DEFAULT_CSP_DIRECTIVE_POLICY_PRESETS[0]?.policy ?? ''),
    presets = DEFAULT_CSP_DIRECTIVE_POLICY_PRESETS,
    placeholder = "default-src 'none'; script-src 'nonce-xyz' 'strict-dynamic'; frame-ancestors 'none'",
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'W3C Content-Security-Policy directive input',
    class: className = '',
    onchange,
  }: CspDirectivePolicyInputProps = $props();

  const analysis = $derived(inspectCspDirectivePolicySpec(value));

  function commitCsp(nextRaw: string): void {
    if (disabled || readonly) return;
    value = nextRaw;
    onchange?.(nextRaw, inspectCspDirectivePolicySpec(nextRaw));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="CspDirectivePolicyInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-56 flex-1 items-center">
      <Lock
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
        data-testid="svadmin-csp-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitCsp((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-csp-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'nonce-strict-dynamic-hardened' &&
          'bg-success/15 text-success',
        analysis.posture === 'host-allowlist-missing-frame-watch' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'unsafe-eval-or-wildcard-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'nonce-strict-dynamic-hardened'
        ? 'STRICT NONCE CSP3'
        : analysis.posture === 'host-allowlist-missing-frame-watch'
          ? 'ALLOWLIST / FRAME WATCH'
          : analysis.posture === 'unsafe-eval-or-wildcard-risk'
            ? 'UNSAFE-EVAL / WILDCARD'
            : 'INVALID CSP'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-csp-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.policy
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitCsp(preset.policy)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-csp-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      directives={analysis.directiveCount} · frameLock={analysis.hasFrameAncestorsLock ? 'yes' : 'no'} · unsafe={analysis.hasUnsafeEvalOrInline ? 'yes' : 'no'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
