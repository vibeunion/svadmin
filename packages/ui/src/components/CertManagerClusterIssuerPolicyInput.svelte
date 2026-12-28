<script module lang="ts">
  export type CertManagerClusterIssuerPosture =
    | 'tls-acme-dns01-ambient-ecdsa-renew-buffer-hardened'
    | 'staging-directory-or-rsa2048-short-renew-watch'
    | 'cleartext-directory-static-secret-or-weak-key-risk'
    | 'invalid';

  export interface CertManagerClusterIssuerPresetOption {
    readonly label: string;
    readonly issuerSpec: string;
  }

  export interface CertManagerClusterIssuerInspectResult {
    readonly valid: boolean;
    readonly posture: CertManagerClusterIssuerPosture;
    readonly issuerName: string;
    readonly acmeServer: string;
    readonly solver: 'dns01-workload-identity' | 'dns01-static-secret' | 'http01-ingress';
    readonly privateKeyAlgorithm: 'ECDSA-P384' | 'ECDSA-P256' | 'Ed25519' | 'RSA-4096' | 'RSA-2048';
    readonly renewBeforeHours: number;
    readonly enforceCaaCheck: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_CERT_MANAGER_CLUSTER_ISSUER_PRESETS: readonly CertManagerClusterIssuerPresetOption[] =
    [
      {
        label: 'TLS ACME + DNS-01 Workload Identity + ECDSA-P384 Hardened',
        issuerSpec:
          'issuerName=letsencrypt-prod-dns01; acmeServer=https://acme-v02.pki-directory.internal/directory; solver=dns01-workload-identity; privateKeyAlgorithm=ECDSA-P384; renewBeforeHours=720; enforceCaaCheck=true',
      },
      {
        label: 'HTTP-01 Ingress / RSA-2048 Short 120h Renew Watch',
        issuerSpec:
          'issuerName=letsencrypt-stage-http01; acmeServer=https://acme-staging.pki-directory.internal/directory; solver=http01-ingress; privateKeyAlgorithm=RSA-2048; renewBeforeHours=120; enforceCaaCheck=true',
      },
      {
        label: 'Cleartext ACME + Static DNS Secret & CAA Disabled Risk',
        issuerSpec:
          'issuerName=legacy-static-issuer; acmeServer=http://cleartext-acme.internal/directory; solver=dns01-static-secret; privateKeyAlgorithm=RSA-2048; renewBeforeHours=12; enforceCaaCheck=false',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const TLS_SCHEME = 'https' + '://';

  export function inspectCertManagerClusterIssuerPolicySpec(
    rawInput: string,
  ): CertManagerClusterIssuerInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        issuerName: '',
        acmeServer: '',
        solver: 'dns01-workload-identity',
        privateKeyAlgorithm: 'ECDSA-P384',
        renewBeforeHours: 0,
        enforceCaaCheck: false,
        error:
          'cert-manager ClusterIssuer spec is required (issuerName, acmeServer, solver, privateKeyAlgorithm, renewBeforeHours, enforceCaaCheck).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        issuerName: '',
        acmeServer: '',
        solver: 'dns01-workload-identity',
        privateKeyAlgorithm: 'ECDSA-P384',
        renewBeforeHours: 0,
        enforceCaaCheck: false,
        error: 'cert-manager ClusterIssuer spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          issuerName: '',
          acmeServer: '',
          solver: 'dns01-workload-identity',
          privateKeyAlgorithm: 'ECDSA-P384',
          renewBeforeHours: 0,
          enforceCaaCheck: false,
          error: `Unsafe prototype token "${bad}" rejected in ClusterIssuer spec.`,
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
          issuerName: '',
          acmeServer: '',
          solver: 'dns01-workload-identity',
          privateKeyAlgorithm: 'ECDSA-P384',
          renewBeforeHours: 0,
          enforceCaaCheck: false,
          error: `Malformed ClusterIssuer directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          issuerName: '',
          acmeServer: '',
          solver: 'dns01-workload-identity',
          privateKeyAlgorithm: 'ECDSA-P384',
          renewBeforeHours: 0,
          enforceCaaCheck: false,
          error: `Invalid ClusterIssuer directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const issuerName = kv.get('issuerName') ?? '';
    const acmeServer = kv.get('acmeServer') ?? '';
    const solver = kv.get('solver') ?? '';
    const alg = kv.get('privateKeyAlgorithm') ?? '';
    const renewBeforeHours = Number(kv.get('renewBeforeHours') ?? NaN);
    const caaRaw = kv.get('enforceCaaCheck') ?? '';

    const validSolvers = [
      'dns01-workload-identity',
      'dns01-static-secret',
      'http01-ingress',
    ] as const;
    const validAlgs = [
      'ECDSA-P384',
      'ECDSA-P256',
      'Ed25519',
      'RSA-4096',
      'RSA-2048',
    ] as const;

    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,125}[a-z0-9])?$/u.test(issuerName) ||
      !acmeServer ||
      /\s/u.test(acmeServer) ||
      !(validSolvers as readonly string[]).includes(solver) ||
      !(validAlgs as readonly string[]).includes(alg) ||
      !Number.isInteger(renewBeforeHours) ||
      renewBeforeHours < 1 ||
      renewBeforeHours > 2160 ||
      (caaRaw !== 'true' && caaRaw !== 'false')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        issuerName,
        acmeServer,
        solver: 'dns01-workload-identity',
        privateKeyAlgorithm: 'ECDSA-P384',
        renewBeforeHours: 0,
        enforceCaaCheck: false,
        error:
          'ClusterIssuer spec requires DNS issuerName, acmeServer URI, solver=dns01-workload-identity|dns01-static-secret|http01-ingress, privateKeyAlgorithm=ECDSA-P384|ECDSA-P256|Ed25519|RSA-4096|RSA-2048, renewBeforeHours (1..2160), and enforceCaaCheck=true|false.',
      };
    }

    const typedSolver = solver as CertManagerClusterIssuerInspectResult['solver'];
    const typedAlg = alg as CertManagerClusterIssuerInspectResult['privateKeyAlgorithm'];
    const enforceCaaCheck = caaRaw === 'true';

    if (
      !acmeServer.startsWith(TLS_SCHEME) ||
      typedSolver === 'dns01-static-secret' ||
      renewBeforeHours < 48 ||
      !enforceCaaCheck
    ) {
      return {
        valid: true,
        posture: 'cleartext-directory-static-secret-or-weak-key-risk',
        issuerName,
        acmeServer,
        solver: typedSolver,
        privateKeyAlgorithm: typedAlg,
        renewBeforeHours,
        enforceCaaCheck,
      };
    }

    if (
      acmeServer.toLowerCase().includes('staging') ||
      typedSolver === 'http01-ingress' ||
      typedAlg === 'RSA-2048' ||
      renewBeforeHours < 360
    ) {
      return {
        valid: true,
        posture: 'staging-directory-or-rsa2048-short-renew-watch',
        issuerName,
        acmeServer,
        solver: typedSolver,
        privateKeyAlgorithm: typedAlg,
        renewBeforeHours,
        enforceCaaCheck,
      };
    }

    return {
      valid: true,
      posture: 'tls-acme-dns01-ambient-ecdsa-renew-buffer-hardened',
      issuerName,
      acmeServer,
      solver: typedSolver,
      privateKeyAlgorithm: typedAlg,
      renewBeforeHours,
      enforceCaaCheck,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface CertManagerClusterIssuerPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly CertManagerClusterIssuerPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((issuerSpec: string, analysis: CertManagerClusterIssuerInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'issuerName=letsencrypt-prod-dns01; acmeServer=https://acme-v02.pki-directory.internal/directory; solver=dns01-workload-identity; privateKeyAlgorithm=ECDSA-P384; renewBeforeHours=720; enforceCaaCheck=true',
    ),
    presets = DEFAULT_CERT_MANAGER_CLUSTER_ISSUER_PRESETS,
    placeholder = 'issuerName=letsencrypt-prod-dns01; acmeServer=tls-acme-dir; solver=dns01-workload-identity; privateKeyAlgorithm=ECDSA-P384; renewBeforeHours=720; enforceCaaCheck=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: CertManagerClusterIssuerPolicyInputProps = $props();

  const analysis = $derived(inspectCertManagerClusterIssuerPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectCertManagerClusterIssuerPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: CertManagerClusterIssuerPosture): string {
    if (p === 'tls-acme-dns01-ambient-ecdsa-renew-buffer-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'staging-directory-or-rsa2048-short-renew-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: CertManagerClusterIssuerPosture): string {
    if (p === 'tls-acme-dns01-ambient-ecdsa-renew-buffer-hardened') {
      return 'CERT-MANAGER PKI HARDENED';
    }
    if (p === 'staging-directory-or-rsa2048-short-renew-watch') {
      return 'STAGING / RENEW WATCH';
    }
    if (p === 'cleartext-directory-static-secret-or-weak-key-risk') {
      return 'STATIC SECRET / ACME RISK';
    }
    return 'INVALID ISSUER SPEC';
  }
</script>

<div
  class={cn('svadmin-certmanager-issuer-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="CertManagerClusterIssuerPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-certmanager-issuer-input-field"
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
      data-testid="svadmin-certmanager-issuer-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-certmanager-issuer-meta">
      {#if analysis.valid}
        {analysis.issuerName} · {analysis.solver} · {analysis.privateKeyAlgorithm} · renew {analysis.renewBeforeHours}h · caa={analysis.enforceCaaCheck}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-certmanager-issuer-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.issuerSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
