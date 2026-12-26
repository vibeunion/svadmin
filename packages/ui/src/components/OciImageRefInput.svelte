<script module lang="ts">
  export type OciImagePinPosture =
    | 'digest-pinned-immutable'
    | 'tag-unpinned'
    | 'mutable-floating-risk'
    | 'invalid';

  export interface OciImagePresetOption {
    readonly label: string;
    readonly imageRef: string;
  }

  export interface OciImageRefValidationResult {
    readonly valid: boolean;
    readonly posture: OciImagePinPosture;
    readonly normalizedRef?: string | undefined;
    readonly registry?: string | undefined;
    readonly repository?: string | undefined;
    readonly tag?: string | undefined;
    readonly digest?: string | undefined;
    readonly hasDigest: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_OCI_IMAGE_PRESETS: readonly OciImagePresetOption[] = [
    {
      label: 'Immutable SHA-256 Pin',
      imageRef:
        'ghcr.io/org/ledger-api:1.24.2@sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    },
    {
      label: 'SemVer Tag Only',
      imageRef: 'registry.internal:5000/payments/checkout-worker:2.8.1',
    },
    {
      label: 'Floating Latest Tag',
      imageRef: 'docker.io/library/nginx:latest',
    },
  ];

  const FLOATING_TAGS = new Set([
    'latest',
    'main',
    'master',
    'dev',
    'edge',
    'nightly',
    'canary',
    'staging',
  ]);
  const REPO_PATH_RE = /^[a-z0-9]+(?:[._-][a-z0-9]+)*(?:\/[a-z0-9]+(?:[._-][a-z0-9]+)*)*$/u;
  const REGISTRY_RE =
    /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+|localhost)(?::[0-9]{2,5})?$/u;
  const TAG_RE = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/u;
  const DIGEST_RE = /^sha(?:256:[0-9a-f]{64}|512:[0-9a-f]{128})$/u;

  export function parseOciImageRefSpec(
    rawInput: string,
  ): OciImageRefValidationResult {
    const trimmed = rawInput.trim();
    if (!trimmed || /\s/u.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        hasDigest: false,
        error:
          'OCI container image reference is required without whitespace (e.g. ghcr.io/org/app:1.0.0@sha256:...).',
      };
    }

    let remainder = trimmed;
    let digest: string | undefined;
    const atIdx = remainder.indexOf('@');
    if (atIdx !== -1) {
      if (remainder.indexOf('@', atIdx + 1) !== -1) {
        return {
          valid: false,
          posture: 'invalid',
          hasDigest: false,
          error: 'Multiple "@" digest separators are not valid in OCI references.',
        };
      }
      const rawDigest = remainder.slice(atIdx + 1).toLowerCase();
      remainder = remainder.slice(0, atIdx);
      if (!DIGEST_RE.test(rawDigest)) {
        return {
          valid: false,
          posture: 'invalid',
          hasDigest: false,
          error:
            'OCI digest must be sha256:<64 hex chars> or sha512:<128 hex chars>.',
        };
      }
      digest = rawDigest;
    }

    if (!remainder) {
      return {
        valid: false,
        posture: 'invalid',
        hasDigest: Boolean(digest),
        error: 'Missing OCI repository path before digest.',
      };
    }

    const lastSlash = remainder.lastIndexOf('/');
    const lastColon = remainder.lastIndexOf(':');
    let tag: string | undefined;
    if (lastColon > lastSlash) {
      tag = remainder.slice(lastColon + 1);
      remainder = remainder.slice(0, lastColon);
      if (!tag || !TAG_RE.test(tag)) {
        return {
          valid: false,
          posture: 'invalid',
          hasDigest: Boolean(digest),
          error: `Invalid OCI tag "${tag ?? ''}" (1..128 alphanumeric/._- chars).`,
        };
      }
    }

    const firstSlash = remainder.indexOf('/');
    let registry = 'docker.io';
    let repository = remainder;
    if (firstSlash !== -1) {
      const candidateHost = remainder.slice(0, firstSlash);
      if (
        candidateHost.includes('.') ||
        candidateHost.includes(':') ||
        candidateHost === 'localhost'
      ) {
        if (!REGISTRY_RE.test(candidateHost)) {
          return {
            valid: false,
            posture: 'invalid',
            hasDigest: Boolean(digest),
            error: `Invalid OCI registry host "${candidateHost}".`,
          };
        }
        registry = candidateHost.toLowerCase();
        repository = remainder.slice(firstSlash + 1);
      }
    } else {
      repository = `library/${remainder}`;
    }

    if (!repository || !REPO_PATH_RE.test(repository)) {
      return {
        valid: false,
        posture: 'invalid',
        hasDigest: Boolean(digest),
        error:
          'OCI repository path must be lowercase alphanumeric segments separated by "/", ".", "_", or "-".',
      };
    }

    const effectiveTag = !digest && !tag ? 'latest' : tag;
    const normalizedRef = `${registry}/${repository}${effectiveTag ? `:${effectiveTag}` : ''}${digest ? `@${digest}` : ''}`;

    let posture: OciImagePinPosture = 'tag-unpinned';
    if (digest) {
      posture = 'digest-pinned-immutable';
    } else if (!effectiveTag || FLOATING_TAGS.has(effectiveTag.toLowerCase())) {
      posture = 'mutable-floating-risk';
    }

    return {
      valid: true,
      posture,
      normalizedRef,
      registry,
      repository,
      tag: effectiveTag,
      digest,
      hasDigest: Boolean(digest),
    };
  }
</script>

<script lang="ts">
  import PackageCheck from '@lucide/svelte/icons/package-check';
  import { cn } from '../utils.js';

  export interface OciImageRefInputProps {
    value?: string | undefined;
    presets?: readonly OciImagePresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((imageRef: string, analysis: OciImageRefValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable(
      'ghcr.io/org/ledger-api:1.24.2@sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    ),
    presets = DEFAULT_OCI_IMAGE_PRESETS,
    placeholder = 'ghcr.io/org/service:1.0.0@sha256:...',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'OCI container image reference input',
    class: className = '',
    onchange,
  }: OciImageRefInputProps = $props();

  const analysis = $derived(parseOciImageRefSpec(value));

  function commitRef(nextRaw: string, normalizeNow = false): void {
    if (disabled || readonly) return;
    const parsed = parseOciImageRefSpec(nextRaw);
    const committed =
      normalizeNow && parsed.valid && parsed.normalizedRef
        ? parsed.normalizedRef
        : nextRaw;
    value = committed;
    onchange?.(committed, parseOciImageRefSpec(committed));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="OciImageRefInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-56 flex-1 items-center">
      <PackageCheck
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
        data-testid="svadmin-oci-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitRef((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitRef(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-oci-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'digest-pinned-immutable' &&
          'bg-success/15 text-success',
        analysis.posture === 'tag-unpinned' && 'bg-warning/15 text-warning',
        (analysis.posture === 'mutable-floating-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'digest-pinned-immutable'
        ? 'DIGEST PINNED'
        : analysis.posture === 'tag-unpinned'
          ? 'TAG UNPINNED'
          : analysis.posture === 'mutable-floating-risk'
            ? 'FLOATING TAG RISK'
            : 'INVALID OCI REF'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-oci-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            analysis.normalizedRef === preset.imageRef || value === preset.imageRef
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitRef(preset.imageRef, true)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-oci-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      reg={analysis.registry} · repo={analysis.repository} · tag={analysis.tag ?? 'none'} · digest={analysis.digest ? `${analysis.digest.slice(0, 15)}…` : 'unpinned'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
