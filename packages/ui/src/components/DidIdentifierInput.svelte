<script module lang="ts">
  export type DidIdentifierPosture =
    | 'verifiable-anchored-did'
    | 'ephemeral-self-certifying-watch'
    | 'localhost-or-unpinned-web-risk'
    | 'invalid';

  export interface DidIdentifierPresetOption {
    readonly label: string;
    readonly did: string;
  }

  export interface DidIdentifierParseResult {
    readonly valid: boolean;
    readonly posture: DidIdentifierPosture;
    readonly method?: string | undefined;
    readonly methodSpecificId?: string | undefined;
    readonly fragment?: string | undefined;
    readonly error?: string | undefined;
  }

  export const DEFAULT_DID_IDENTIFIER_PRESETS: readonly DidIdentifierPresetOption[] =
    [
      {
        label: 'Anchored Enterprise did:web',
        did: 'did:web:trust.corp.example:agents:treasury-signer#key-1',
      },
      {
        label: 'Self-Certifying did:key',
        did: 'did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK',
      },
      {
        label: 'Localhost did:web Risk',
        did: 'did:web:localhost%3A8443:dev-agent',
      },
    ];

  const DID_CORE_RE =
    /^did:([a-z0-9]{2,24}):([A-Za-z0-9._:%-]+)(?:#([A-Za-z0-9._-]+))?$/u;
  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function parseDidIdentifierSpec(
    rawInput: string,
  ): DidIdentifierParseResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        error:
          'W3C Decentralized Identifier (DID) is required (e.g. did:web:trust.example:agents:api or did:key:z6Mk...).',
      };
    }

    const match = DID_CORE_RE.exec(trimmed);
    if (!match || !match[1] || !match[2]) {
      return {
        valid: false,
        posture: 'invalid',
        error: `Invalid W3C DID Core 1.0 syntax "${trimmed}". Expected did:<method>:<method-specific-id>[#fragment].`,
      };
    }

    const method = match[1];
    const methodSpecificId = match[2];
    const fragment = match[3];

    if (
      methodSpecificId.startsWith(':') ||
      methodSpecificId.endsWith(':') ||
      methodSpecificId.includes('::')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        method,
        error: 'DID method-specific identifier cannot start/end with ":" or contain empty "::" segments.',
      };
    }

    const lowerId = methodSpecificId.toLowerCase();
    for (const bad of FORBIDDEN_TOKENS) {
      if (lowerId.includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          method,
          error: `Unsafe prototype token "${bad}" rejected in DID identifier.`,
        };
      }
    }

    if (method === 'key' && (!methodSpecificId.startsWith('z') || methodSpecificId.length < 24)) {
      return {
        valid: false,
        posture: 'invalid',
        method,
        error: 'did:key identifier must be base58btc multibase-encoded starting with "z" (>= 24 chars).',
      };
    }

    let posture: DidIdentifierPosture = 'verifiable-anchored-did';
    if (method === 'web') {
      const hostSeg = (methodSpecificId.split(':')[0] ?? '').toLowerCase();
      if (
        hostSeg.startsWith('localhost') ||
        hostSeg.startsWith('127.') ||
        hostSeg.endsWith('.local') ||
        hostSeg.includes('%3a')
      ) {
        posture = 'localhost-or-unpinned-web-risk';
      }
    } else if (method === 'key' || method === 'jwk' || method === 'peer') {
      posture = 'ephemeral-self-certifying-watch';
    }

    return {
      valid: true,
      posture,
      method,
      methodSpecificId,
      fragment,
    };
  }
</script>

<script lang="ts">
  import Fingerprint from '@lucide/svelte/icons/fingerprint';
  import { cn } from '../utils.js';

  export interface DidIdentifierInputProps {
    value?: string | undefined;
    presets?: readonly DidIdentifierPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((did: string, analysis: DidIdentifierParseResult) => void)
      | undefined;
  }

  let {
    value = $bindable(
      'did:web:trust.corp.example:agents:treasury-signer#key-1',
    ),
    presets = DEFAULT_DID_IDENTIFIER_PRESETS,
    placeholder = 'did:web:trust.example:agents:signer#key-1',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'W3C Decentralized Identifier input',
    class: className = '',
    onchange,
  }: DidIdentifierInputProps = $props();

  const analysis = $derived(parseDidIdentifierSpec(value));

  function commitDid(nextRaw: string): void {
    if (disabled || readonly) return;
    value = nextRaw;
    onchange?.(nextRaw, parseDidIdentifierSpec(nextRaw));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="DidIdentifierInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-56 flex-1 items-center">
      <Fingerprint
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
        data-testid="svadmin-did-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitDid((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-did-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'verifiable-anchored-did' &&
          'bg-success/15 text-success',
        analysis.posture === 'ephemeral-self-certifying-watch' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'localhost-or-unpinned-web-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'verifiable-anchored-did'
        ? 'ANCHORED DID'
        : analysis.posture === 'ephemeral-self-certifying-watch'
          ? 'SELF-CERTIFYING'
          : analysis.posture === 'localhost-or-unpinned-web-risk'
            ? 'UNPINNED WEB RISK'
            : 'INVALID DID'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-did-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.did
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitDid(preset.did)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-did-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      method=did:{analysis.method} · id={analysis.methodSpecificId}{analysis.fragment ? ` · keyRef=#${analysis.fragment}` : ''}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
