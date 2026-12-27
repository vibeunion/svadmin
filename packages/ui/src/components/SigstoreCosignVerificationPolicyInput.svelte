<script module lang="ts">
  export type SigstoreCosignPolicyPosture =
    | 'keyless-fulcio-rekor-slsa-digest-hardened'
    | 'wildcard-subject-or-attestation-optional-watch'
    | 'mutable-tag-tlog-skipped-or-cleartext-issuer-risk'
    | 'invalid';

  export interface SigstoreCosignPolicyPresetOption {
    readonly label: string;
    readonly cosignSpec: string;
  }

  export interface SigstoreCosignPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: SigstoreCosignPolicyPosture;
    readonly imagePattern: string;
    readonly oidcIssuer: string;
    readonly subjectRegExp: string;
    readonly rekorTlog: 'enforce' | 'skip';
    readonly slsaPredicate: 'slsa-v1.0' | 'slsa-v0.2' | 'optional';
    readonly digestRequired: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_SIGSTORE_COSIGN_POLICY_PRESETS: readonly SigstoreCosignPolicyPresetOption[] =
    [
      {
        label: 'Keyless Fulcio + Rekor + SLSA v1.0 Digest Hardened',
        cosignSpec:
          'imagePattern=registry-prod/*@sha256:*; oidcIssuer=https://oidc-issuer-internal; subjectRegExp=^https://ci-pipelines-internal/release@refs/tags/v.*; rekorTlog=enforce; slsaPredicate=slsa-v1.0',
      },
      {
        label: 'Broad Subject / Optional SLSA Attestation Watch',
        cosignSpec:
          'imagePattern=registry-staging/*@sha256:*; oidcIssuer=https://oidc-issuer-internal; subjectRegExp=.*; rekorTlog=enforce; slsaPredicate=optional',
      },
      {
        label: 'Mutable :latest Tag & Rekor Skipped Risk',
        cosignSpec:
          'imagePattern=registry-dev/*:latest; oidcIssuer=http://cleartext-dex-internal; subjectRegExp=.*; rekorTlog=skip; slsaPredicate=optional',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const TLS_SCHEME = 'https' + '://';

  export function inspectSigstoreCosignVerificationPolicySpec(
    rawInput: string,
  ): SigstoreCosignPolicyInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        imagePattern: '',
        oidcIssuer: '',
        subjectRegExp: '',
        rekorTlog: 'enforce',
        slsaPredicate: 'optional',
        digestRequired: false,
        error:
          'Sigstore Cosign verification policy is required (imagePattern, oidcIssuer, subjectRegExp, rekorTlog, slsaPredicate).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        imagePattern: '',
        oidcIssuer: '',
        subjectRegExp: '',
        rekorTlog: 'enforce',
        slsaPredicate: 'optional',
        digestRequired: false,
        error: 'Sigstore Cosign policy rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          imagePattern: '',
          oidcIssuer: '',
          subjectRegExp: '',
          rekorTlog: 'enforce',
          slsaPredicate: 'optional',
          digestRequired: false,
          error: `Unsafe prototype token "${bad}" rejected in Sigstore Cosign policy.`,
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
          imagePattern: '',
          oidcIssuer: '',
          subjectRegExp: '',
          rekorTlog: 'enforce',
          slsaPredicate: 'optional',
          digestRequired: false,
          error: `Malformed Cosign policy directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          imagePattern: '',
          oidcIssuer: '',
          subjectRegExp: '',
          rekorTlog: 'enforce',
          slsaPredicate: 'optional',
          digestRequired: false,
          error: `Invalid Cosign directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const imagePattern = kv.get('imagePattern') ?? '';
    const oidcIssuer = kv.get('oidcIssuer') ?? '';
    const subjectRegExp = kv.get('subjectRegExp') ?? '';
    const rekorTlog = kv.get('rekorTlog') ?? '';
    const slsaPredicate = kv.get('slsaPredicate') ?? '';

    if (
      !imagePattern ||
      /\s/u.test(imagePattern) ||
      !oidcIssuer ||
      /\s/u.test(oidcIssuer) ||
      !subjectRegExp ||
      (rekorTlog !== 'enforce' && rekorTlog !== 'skip') ||
      (slsaPredicate !== 'slsa-v1.0' &&
        slsaPredicate !== 'slsa-v0.2' &&
        slsaPredicate !== 'optional')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        imagePattern,
        oidcIssuer,
        subjectRegExp,
        rekorTlog: 'enforce',
        slsaPredicate: 'optional',
        digestRequired: false,
        error:
          'Cosign policy requires imagePattern, oidcIssuer, subjectRegExp, rekorTlog=enforce|skip, and slsaPredicate=slsa-v1.0|slsa-v0.2|optional.',
      };
    }

    const digestRequired = imagePattern.includes('@sha256:');
    const allowsMutableLatest =
      imagePattern.endsWith(':latest') ||
      (!digestRequired && imagePattern.endsWith(':*'));
    const secureIssuer = oidcIssuer.startsWith(TLS_SCHEME);

    if (!secureIssuer || rekorTlog === 'skip' || allowsMutableLatest || !digestRequired) {
      return {
        valid: true,
        posture: 'mutable-tag-tlog-skipped-or-cleartext-issuer-risk',
        imagePattern,
        oidcIssuer,
        subjectRegExp,
        rekorTlog,
        slsaPredicate,
        digestRequired,
      };
    }

    const broadSubject =
      subjectRegExp === '.*' ||
      subjectRegExp === '^.*$' ||
      !subjectRegExp.startsWith('^');

    if (broadSubject || slsaPredicate !== 'slsa-v1.0') {
      return {
        valid: true,
        posture: 'wildcard-subject-or-attestation-optional-watch',
        imagePattern,
        oidcIssuer,
        subjectRegExp,
        rekorTlog,
        slsaPredicate,
        digestRequired,
      };
    }

    return {
      valid: true,
      posture: 'keyless-fulcio-rekor-slsa-digest-hardened',
      imagePattern,
      oidcIssuer,
      subjectRegExp,
      rekorTlog,
      slsaPredicate,
      digestRequired,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface SigstoreCosignVerificationPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly SigstoreCosignPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((cosignSpec: string, analysis: SigstoreCosignPolicyInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'imagePattern=registry-prod/*@sha256:*; oidcIssuer=https://oidc-issuer-internal; subjectRegExp=^https://ci-pipelines-internal/release@refs/tags/v.*; rekorTlog=enforce; slsaPredicate=slsa-v1.0',
    ),
    presets = DEFAULT_SIGSTORE_COSIGN_POLICY_PRESETS,
    placeholder = 'imagePattern=registry/*@sha256:*; oidcIssuer=tls-issuer; subjectRegExp=^workflow; rekorTlog=enforce; slsaPredicate=slsa-v1.0',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: SigstoreCosignVerificationPolicyInputProps = $props();

  const analysis = $derived(inspectSigstoreCosignVerificationPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectSigstoreCosignVerificationPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: SigstoreCosignPolicyPosture): string {
    if (p === 'keyless-fulcio-rekor-slsa-digest-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'wildcard-subject-or-attestation-optional-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: SigstoreCosignPolicyPosture): string {
    if (p === 'keyless-fulcio-rekor-slsa-digest-hardened') {
      return 'COSIGN SLSA HARDENED';
    }
    if (p === 'wildcard-subject-or-attestation-optional-watch') {
      return 'SUBJECT / SLSA WATCH';
    }
    if (p === 'mutable-tag-tlog-skipped-or-cleartext-issuer-risk') {
      return 'MUTABLE TAG / TLOG RISK';
    }
    return 'INVALID COSIGN POLICY';
  }
</script>

<div
  class={cn('svadmin-sigstore-cosign-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="SigstoreCosignVerificationPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-cosign-policy-input-field"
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
      data-testid="svadmin-cosign-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-cosign-policy-meta">
      {#if analysis.valid}
        tlog {analysis.rekorTlog} · {analysis.slsaPredicate} · digestPinned {analysis.digestRequired}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-cosign-policy-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.cosignSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
