<script module lang="ts">
  export type SpiffeIdPosture =
    | 'scoped-workload-svid'
    | 'wildcard-namespace-watch'
    | 'root-domain-unscoped'
    | 'invalid';

  export interface SpiffeIdPresetOption {
    readonly label: string;
    readonly spiffeId: string;
  }

  export interface SpiffeIdValidationResult {
    readonly valid: boolean;
    readonly posture: SpiffeIdPosture;
    readonly normalizedId?: string | undefined;
    readonly trustDomain?: string | undefined;
    readonly workloadPath?: string | undefined;
    readonly pathSegments: readonly string[];
    readonly namespaceHint?: string | undefined;
    readonly serviceAccountHint?: string | undefined;
    readonly error?: string | undefined;
  }

  export const DEFAULT_SPIFFE_ID_PRESETS: readonly SpiffeIdPresetOption[] = [
    {
      label: 'Scoped K8s SVID',
      spiffeId: 'spiffe://prod.mesh.internal/ns/payments/sa/ledger-settler',
    },
    {
      label: 'Default Namespace Watch',
      spiffeId: 'spiffe://staging.mesh.internal/ns/default/sa/shared-runner',
    },
    {
      label: 'Unscoped Trust Root',
      spiffeId: 'spiffe://corp.mesh.internal',
    },
  ];

  const FORBIDDEN_SEGMENTS = new Set(['__proto__', 'prototype', 'constructor']);
  const TRUST_DOMAIN_RE = /^[a-z0-9](?:[a-z0-9._-]{0,253}[a-z0-9])?$/u;
  const SEGMENT_RE = /^[A-Za-z0-9._*-]+$/u;

  export function parseSpiffeIdSpec(rawInput: string): SpiffeIdValidationResult {
    const trimmed = rawInput.trim();
    if (!trimmed || trimmed.length > 2048 || /\s/u.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        pathSegments: [],
        error:
          'SPIFFE ID is required (1..2048 chars, no whitespace, e.g. spiffe://trust-domain/ns/prod/sa/app).',
      };
    }

    if (!trimmed.startsWith('spiffe://')) {
      return {
        valid: false,
        posture: 'invalid',
        pathSegments: [],
        error: 'SPIFFE ID must start with lowercase "spiffe://" scheme.',
      };
    }

    if (trimmed.includes('?') || trimmed.includes('#') || trimmed.includes('@')) {
      return {
        valid: false,
        posture: 'invalid',
        pathSegments: [],
        error:
          'SPIFFE ID must not contain query parameters, fragments, or userinfo.',
      };
    }

    const rest = trimmed.slice('spiffe://'.length);
    if (!rest || rest.endsWith('/')) {
      return {
        valid: false,
        posture: 'invalid',
        pathSegments: [],
        error: 'SPIFFE ID must specify a trust domain and must not have a trailing slash.',
      };
    }

    const slashIdx = rest.indexOf('/');
    const trustDomain = slashIdx === -1 ? rest : rest.slice(0, slashIdx);
    if (
      !trustDomain ||
      trustDomain.length > 255 ||
      trustDomain.includes('..') ||
      !TRUST_DOMAIN_RE.test(trustDomain)
    ) {
      return {
        valid: false,
        posture: 'invalid',
        pathSegments: [],
        error: `Invalid SPIFFE trust domain "${trustDomain}" (lowercase RFC 1123 [a-z0-9._-], no port).`,
      };
    }

    if (slashIdx === -1) {
      return {
        valid: true,
        posture: 'root-domain-unscoped',
        normalizedId: `spiffe://${trustDomain}`,
        trustDomain,
        workloadPath: '/',
        pathSegments: [],
      };
    }

    const rawPath = rest.slice(slashIdx + 1);
    const segments = rawPath.split('/');
    for (const seg of segments) {
      if (
        !seg ||
        seg === '.' ||
        seg === '..' ||
        FORBIDDEN_SEGMENTS.has(seg) ||
        !SEGMENT_RE.test(seg)
      ) {
        return {
          valid: false,
          posture: 'invalid',
          pathSegments: [],
          error: `Invalid SPIFFE workload path segment "${seg}".`,
        };
      }
    }

    let namespaceHint: string | undefined;
    let serviceAccountHint: string | undefined;
    for (let i = 0; i < segments.length - 1; i += 1) {
      if (segments[i] === 'ns') namespaceHint = segments[i + 1];
      if (segments[i] === 'sa') serviceAccountHint = segments[i + 1];
    }

    const hasWildcardOrDefault =
      segments.some((s) => s.includes('*') || s === 'shared') ||
      namespaceHint === 'default';

    const workloadPath = `/${segments.join('/')}`;
    return {
      valid: true,
      posture: hasWildcardOrDefault
        ? 'wildcard-namespace-watch'
        : 'scoped-workload-svid',
      normalizedId: `spiffe://${trustDomain}${workloadPath}`,
      trustDomain,
      workloadPath,
      pathSegments: segments,
      namespaceHint,
      serviceAccountHint,
    };
  }
</script>

<script lang="ts">
  import ShieldCheck from '@lucide/svelte/icons/shield-check';
  import { cn } from '../utils.js';

  export interface SpiffeIdInputProps {
    value?: string | undefined;
    presets?: readonly SpiffeIdPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((spiffeId: string, analysis: SpiffeIdValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable(
      'spiffe://prod.mesh.internal/ns/payments/sa/ledger-settler',
    ),
    presets = DEFAULT_SPIFFE_ID_PRESETS,
    placeholder = 'spiffe://trust-domain/ns/namespace/sa/workload',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'SPIFFE workload identity URI input',
    class: className = '',
    onchange,
  }: SpiffeIdInputProps = $props();

  const analysis = $derived(parseSpiffeIdSpec(value));

  function commitSpiffe(nextRaw: string, normalizeNow = false): void {
    if (disabled || readonly) return;
    const parsed = parseSpiffeIdSpec(nextRaw);
    const committed =
      normalizeNow && parsed.valid && parsed.normalizedId
        ? parsed.normalizedId
        : nextRaw;
    value = committed;
    onchange?.(committed, parseSpiffeIdSpec(committed));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="SpiffeIdInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-56 flex-1 items-center">
      <ShieldCheck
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
        data-testid="svadmin-spiffe-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) =>
          commitSpiffe((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitSpiffe(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-spiffe-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'scoped-workload-svid' &&
          'bg-success/15 text-success',
        analysis.posture === 'wildcard-namespace-watch' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'root-domain-unscoped' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'scoped-workload-svid'
        ? 'SCOPED SVID'
        : analysis.posture === 'wildcard-namespace-watch'
          ? 'SHARED NS WATCH'
          : analysis.posture === 'root-domain-unscoped'
            ? 'UNSCOPED ROOT'
            : 'INVALID SPIFFE'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-spiffe-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            analysis.normalizedId === preset.spiffeId || value === preset.spiffeId
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitSpiffe(preset.spiffeId, true)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-spiffe-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      domain={analysis.trustDomain} · segments={analysis.pathSegments.length} · ns={analysis.namespaceHint ?? 'n/a'} · sa={analysis.serviceAccountHint ?? 'n/a'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
