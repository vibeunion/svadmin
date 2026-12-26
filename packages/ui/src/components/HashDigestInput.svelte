<script module lang="ts">
  export type HashDigestAlgorithm =
    | 'sha256'
    | 'sha384'
    | 'sha512'
    | 'blake3'
    | 'sha1'
    | 'md5';

  export type HashDigestSecurityPosture =
    | 'fips-strong'
    | 'legacy-weak-deprecated'
    | 'invalid';

  export interface HashDigestPresetOption {
    readonly label: string;
    readonly digest: string;
  }

  export interface HashDigestValidationResult {
    readonly valid: boolean;
    readonly posture: HashDigestSecurityPosture;
    readonly algorithm?: HashDigestAlgorithm | undefined;
    readonly hexDigest?: string | undefined;
    readonly canonicalDigest?: string | undefined;
    readonly bitLength?: number | undefined;
    readonly error?: string | undefined;
  }

  export const DEFAULT_HASH_DIGEST_PRESETS: readonly HashDigestPresetOption[] = [
    {
      label: 'SHA-256 Empty Artifact',
      digest:
        'sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    },
    {
      label: 'BLAKE3 Bundle',
      digest:
        'blake3:af1349b9f5f9a1a6a0404dea36dcc9499bcb25c9adc112b7cc9a93cae41f3262',
    },
    {
      label: 'Legacy SHA-1 (Weak)',
      digest: 'sha1:da39a3ee5e6b4b0d3255bfef95601890afd80709',
    },
  ];

  const ALGO_HEX_LEN: Readonly<Record<HashDigestAlgorithm, number>> = {
    md5: 32,
    sha1: 40,
    sha256: 64,
    blake3: 64,
    sha384: 96,
    sha512: 128,
  };

  const WEAK_ALGOS = new Set<HashDigestAlgorithm>(['md5', 'sha1']);
  const HEX_RE = /^[0-9a-fA-F]+$/u;

  export function validateHashDigestSpec(
    rawInput: string,
    defaultAlgorithm: HashDigestAlgorithm = 'sha256',
  ): HashDigestValidationResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        error:
          'Cryptographic digest is required (format: sha256:<64-hex> or sha512:<128-hex>).',
      };
    }

    let algo: HashDigestAlgorithm = defaultAlgorithm;
    let hexPart = trimmed;

    const sepIdx = trimmed.indexOf(':');
    const dashSepIdx = sepIdx < 0 ? trimmed.indexOf('-') : -1;
    const activeSep = sepIdx >= 0 ? sepIdx : dashSepIdx;

    if (activeSep > 0) {
      const prefix = trimmed
        .slice(0, activeSep)
        .trim()
        .toLowerCase()
        .replace(/^sha-/u, 'sha');
      if (!Object.prototype.hasOwnProperty.call(ALGO_HEX_LEN, prefix)) {
        return {
          valid: false,
          posture: 'invalid',
          error: `Unsupported hash algorithm "${prefix}" (supported: sha256, sha384, sha512, blake3, sha1, md5).`,
        };
      }
      algo = prefix as HashDigestAlgorithm;
      hexPart = trimmed.slice(activeSep + 1).trim();
    }

    const expectedHexLen = ALGO_HEX_LEN[algo];
    if (hexPart.length !== expectedHexLen || !HEX_RE.test(hexPart)) {
      return {
        valid: false,
        posture: 'invalid',
        algorithm: algo,
        error: `Expected ${expectedHexLen} hexadecimal characters for ${algo.toUpperCase()} (got ${hexPart.length}).`,
      };
    }

    const lowerHex = hexPart.toLowerCase();
    const posture: HashDigestSecurityPosture = WEAK_ALGOS.has(algo)
      ? 'legacy-weak-deprecated'
      : 'fips-strong';

    return {
      valid: true,
      posture,
      algorithm: algo,
      hexDigest: lowerHex,
      canonicalDigest: `${algo}:${lowerHex}`,
      bitLength: expectedHexLen * 4,
    };
  }
</script>

<script lang="ts">
  import Fingerprint from '@lucide/svelte/icons/fingerprint';
  import { cn } from '../utils.js';

  export interface HashDigestInputProps {
    value?: string | undefined;
    presets?: readonly HashDigestPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((digest: string, validation: HashDigestValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable(
      'sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    ),
    presets = DEFAULT_HASH_DIGEST_PRESETS,
    placeholder = 'sha256:<64-char-hex-digest>',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'Cryptographic artifact hash digest input',
    class: className = '',
    onchange,
  }: HashDigestInputProps = $props();

  const validation = $derived(validateHashDigestSpec(value));

  function commitDigest(nextRaw: string, canonicalizeNow = false): void {
    if (disabled || readonly) return;
    const check = validateHashDigestSpec(nextRaw);
    const committed =
      canonicalizeNow && check.valid && check.canonicalDigest
        ? check.canonicalDigest
        : nextRaw;
    value = committed;
    onchange?.(committed, validateHashDigestSpec(committed));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="HashDigestInput"
  data-valid={validation.valid ? 'true' : 'false'}
  data-posture={validation.posture}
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
        aria-invalid={!validation.valid || undefined}
        data-testid="svadmin-digest-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !validation.valid && 'border-destructive',
        )}
        oninput={(e) =>
          commitDigest((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitDigest(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-digest-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        validation.posture === 'fips-strong' && 'bg-success/15 text-success',
        validation.posture === 'legacy-weak-deprecated' &&
          'bg-warning/15 text-warning',
        validation.posture === 'invalid' &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {#if validation.posture === 'fips-strong'}
        STRONG · {validation.algorithm?.toUpperCase()} ({validation.bitLength}b)
      {:else if validation.posture === 'legacy-weak-deprecated'}
        COLLISION-WEAK · {validation.algorithm?.toUpperCase()}
      {:else}
        INVALID DIGEST
      {/if}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-digest-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            validation.canonicalDigest === preset.digest ||
              value === preset.digest
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitDigest(preset.digest, true)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-digest-summary"
    class={cn(
      'm-0 font-mono text-xs',
      validation.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if validation.valid}
      algo={validation.algorithm} · bits={validation.bitLength} · prefix={validation.hexDigest?.slice(0, 12)}…
    {:else}
      {validation.error}
    {/if}
  </p>
</div>
