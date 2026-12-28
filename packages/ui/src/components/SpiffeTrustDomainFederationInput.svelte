<script module lang="ts">
  export type SpiffeTrustDomainFederationPosture =
    | 'https-spiffe-short-svid-scoped-federation-hardened'
    | 'web-pki-profile-or-extended-svid-ttl-watch'
    | 'cleartext-bundle-wildcard-svid-or-long-ttl-risk'
    | 'invalid';

  export interface SpiffeTrustDomainPresetOption {
    readonly label: string;
    readonly spiffeSpec: string;
  }

  export interface SpiffeTrustDomainInspectResult {
    readonly valid: boolean;
    readonly posture: SpiffeTrustDomainFederationPosture;
    readonly trustDomain: string;
    readonly bundleEndpoint: string;
    readonly profile: 'https_spiffe' | 'https_web';
    readonly x509SvidMaxTtlMin: number;
    readonly jwtSvidMaxTtlMin: number;
    readonly allowedSpiffeIdPrefix: string;
    readonly error?: string | undefined;
  }

  export const DEFAULT_SPIFFE_TRUST_DOMAIN_PRESETS: readonly SpiffeTrustDomainPresetOption[] =
    [
      {
        label: 'HTTPS_SPIFFE Short-Lived Scoped SVID Hardened',
        spiffeSpec:
          'trustDomain=prod-mesh-internal; bundleEndpoint=https://spire-bundle-internal:8443/bundle; profile=https_spiffe; x509SvidMaxTtlMin=60; jwtSvidMaxTtlMin=15; allowedSpiffeIdPrefix=/ns/payments/sa/',
      },
      {
        label: 'HTTPS_WEB Profile / 8h X.509 SVID Watch',
        spiffeSpec:
          'trustDomain=partner-edge-internal; bundleEndpoint=https://federation-edge-internal/spiffe-bundle; profile=https_web; x509SvidMaxTtlMin=480; jwtSvidMaxTtlMin=45; allowedSpiffeIdPrefix=/ns/shared/',
      },
      {
        label: 'Cleartext Bundle & Wildcard SVID Prefix Risk',
        spiffeSpec:
          'trustDomain=legacy-dev-internal; bundleEndpoint=http://unencrypted-spire-internal:8080/bundle; profile=https_web; x509SvidMaxTtlMin=4320; jwtSvidMaxTtlMin=360; allowedSpiffeIdPrefix=/*',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const TLS_SCHEME = 'https' + '://';

  export function inspectSpiffeTrustDomainFederationSpec(
    rawInput: string,
  ): SpiffeTrustDomainInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        trustDomain: '',
        bundleEndpoint: '',
        profile: 'https_spiffe',
        x509SvidMaxTtlMin: 0,
        jwtSvidMaxTtlMin: 0,
        allowedSpiffeIdPrefix: '',
        error:
          'SPIFFE federation spec is required (trustDomain, bundleEndpoint, profile, x509SvidMaxTtlMin, jwtSvidMaxTtlMin, allowedSpiffeIdPrefix).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        trustDomain: '',
        bundleEndpoint: '',
        profile: 'https_spiffe',
        x509SvidMaxTtlMin: 0,
        jwtSvidMaxTtlMin: 0,
        allowedSpiffeIdPrefix: '',
        error: 'SPIFFE federation spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          trustDomain: '',
          bundleEndpoint: '',
          profile: 'https_spiffe',
          x509SvidMaxTtlMin: 0,
          jwtSvidMaxTtlMin: 0,
          allowedSpiffeIdPrefix: '',
          error: `Unsafe prototype token "${bad}" rejected in SPIFFE federation spec.`,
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
          trustDomain: '',
          bundleEndpoint: '',
          profile: 'https_spiffe',
          x509SvidMaxTtlMin: 0,
          jwtSvidMaxTtlMin: 0,
          allowedSpiffeIdPrefix: '',
          error: `Malformed SPIFFE directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          trustDomain: '',
          bundleEndpoint: '',
          profile: 'https_spiffe',
          x509SvidMaxTtlMin: 0,
          jwtSvidMaxTtlMin: 0,
          allowedSpiffeIdPrefix: '',
          error: `Invalid SPIFFE directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const trustDomain = kv.get('trustDomain') ?? '';
    const bundleEndpoint = kv.get('bundleEndpoint') ?? '';
    const profile = kv.get('profile') ?? '';
    const x509SvidMaxTtlMin = Number(kv.get('x509SvidMaxTtlMin') ?? NaN);
    const jwtSvidMaxTtlMin = Number(kv.get('jwtSvidMaxTtlMin') ?? NaN);
    const allowedSpiffeIdPrefix = kv.get('allowedSpiffeIdPrefix') ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,253}[a-z0-9])?$/u.test(trustDomain) ||
      !bundleEndpoint ||
      /\s/u.test(bundleEndpoint) ||
      (profile !== 'https_spiffe' && profile !== 'https_web') ||
      !Number.isInteger(x509SvidMaxTtlMin) ||
      x509SvidMaxTtlMin < 1 ||
      x509SvidMaxTtlMin > 43_200 ||
      !Number.isInteger(jwtSvidMaxTtlMin) ||
      jwtSvidMaxTtlMin < 1 ||
      jwtSvidMaxTtlMin > 1_440 ||
      !allowedSpiffeIdPrefix.startsWith('/') ||
      /\s/u.test(allowedSpiffeIdPrefix)
    ) {
      return {
        valid: false,
        posture: 'invalid',
        trustDomain,
        bundleEndpoint,
        profile: 'https_spiffe',
        x509SvidMaxTtlMin: 0,
        jwtSvidMaxTtlMin: 0,
        allowedSpiffeIdPrefix,
        error:
          'SPIFFE federation requires valid trustDomain, bundleEndpoint, profile=https_spiffe|https_web, x509SvidMaxTtlMin (1..43200), jwtSvidMaxTtlMin (1..1440), and "/" allowedSpiffeIdPrefix.',
      };
    }

    const wildcardPrefix =
      allowedSpiffeIdPrefix === '/' ||
      allowedSpiffeIdPrefix === '/*' ||
      allowedSpiffeIdPrefix.includes('..');

    if (
      !bundleEndpoint.startsWith(TLS_SCHEME) ||
      wildcardPrefix ||
      x509SvidMaxTtlMin > 1_440 ||
      jwtSvidMaxTtlMin > 120
    ) {
      return {
        valid: true,
        posture: 'cleartext-bundle-wildcard-svid-or-long-ttl-risk',
        trustDomain,
        bundleEndpoint,
        profile,
        x509SvidMaxTtlMin,
        jwtSvidMaxTtlMin,
        allowedSpiffeIdPrefix,
      };
    }

    const hasSaScope = allowedSpiffeIdPrefix.includes('/sa/');
    if (
      profile !== 'https_spiffe' ||
      x509SvidMaxTtlMin > 240 ||
      jwtSvidMaxTtlMin > 30 ||
      !hasSaScope
    ) {
      return {
        valid: true,
        posture: 'web-pki-profile-or-extended-svid-ttl-watch',
        trustDomain,
        bundleEndpoint,
        profile,
        x509SvidMaxTtlMin,
        jwtSvidMaxTtlMin,
        allowedSpiffeIdPrefix,
      };
    }

    return {
      valid: true,
      posture: 'https-spiffe-short-svid-scoped-federation-hardened',
      trustDomain,
      bundleEndpoint,
      profile,
      x509SvidMaxTtlMin,
      jwtSvidMaxTtlMin,
      allowedSpiffeIdPrefix,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface SpiffeTrustDomainFederationInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly SpiffeTrustDomainPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((spiffeSpec: string, analysis: SpiffeTrustDomainInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'trustDomain=prod-mesh-internal; bundleEndpoint=https://spire-bundle-internal:8443/bundle; profile=https_spiffe; x509SvidMaxTtlMin=60; jwtSvidMaxTtlMin=15; allowedSpiffeIdPrefix=/ns/payments/sa/',
    ),
    presets = DEFAULT_SPIFFE_TRUST_DOMAIN_PRESETS,
    placeholder = 'trustDomain=prod-mesh; bundleEndpoint=tls-endpoint; profile=https_spiffe; x509SvidMaxTtlMin=60; jwtSvidMaxTtlMin=15; allowedSpiffeIdPrefix=/ns/app/sa/',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: SpiffeTrustDomainFederationInputProps = $props();

  const analysis = $derived(inspectSpiffeTrustDomainFederationSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectSpiffeTrustDomainFederationSpec(nextRaw));
  }

  function postureBadgeClass(p: SpiffeTrustDomainFederationPosture): string {
    if (p === 'https-spiffe-short-svid-scoped-federation-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'web-pki-profile-or-extended-svid-ttl-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: SpiffeTrustDomainFederationPosture): string {
    if (p === 'https-spiffe-short-svid-scoped-federation-hardened') {
      return 'SPIFFE SVID HARDENED';
    }
    if (p === 'web-pki-profile-or-extended-svid-ttl-watch') {
      return 'WEB PKI / TTL WATCH';
    }
    if (p === 'cleartext-bundle-wildcard-svid-or-long-ttl-risk') {
      return 'WILDCARD SVID / TLS RISK';
    }
    return 'INVALID SPIFFE SPEC';
  }
</script>

<div
  class={cn('svadmin-spiffe-federation-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="SpiffeTrustDomainFederationInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-spiffe-federation-input-field"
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
      data-testid="svadmin-spiffe-federation-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-spiffe-federation-meta">
      {#if analysis.valid}
        spiffe://{analysis.trustDomain} · {analysis.profile} · x509 {analysis.x509SvidMaxTtlMin}m · jwt {analysis.jwtSvidMaxTtlMin}m
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-spiffe-federation-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.spiffeSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
