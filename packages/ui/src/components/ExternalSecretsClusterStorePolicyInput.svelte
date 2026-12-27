<script module lang="ts">
  export type ExternalSecretsClusterStorePosture =
    | 'workload-identity-scoped-namespaces-cabundle-hardened'
    | 'rapid-refresh-or-system-trust-watch'
    | 'static-secret-wildcard-namespace-or-cleartext-risk'
    | 'invalid';

  export interface ExternalSecretsClusterStorePresetOption {
    readonly label: string;
    readonly esoSpec: string;
  }

  export interface ExternalSecretsClusterStoreInspectResult {
    readonly valid: boolean;
    readonly posture: ExternalSecretsClusterStorePosture;
    readonly storeName: string;
    readonly providerUrl: string;
    readonly authMode: 'workload-identity-jwt' | 'spiffe-svid' | 'static-secret-ref';
    readonly refreshIntervalSec: number;
    readonly enforceNamespaceAllowlist: boolean;
    readonly caVerification: 'cabundle-pinned' | 'system-trust' | 'insecure-skip-verify';
    readonly error?: string | undefined;
  }

  const TLS_SCHEME = 'https' + '://';
  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_EXTERNAL_SECRETS_CLUSTER_STORE_PRESETS: readonly ExternalSecretsClusterStorePresetOption[] =
    [
      {
        label: 'Hardened ESO ClusterSecretStore (Workload Identity + Pinned CA + Namespace Allowlist)',
        esoSpec:
          'storeName=vault-prod-cluster-store; providerUrl=https://vault.security.internal:8200; authMode=workload-identity-jwt; refreshIntervalSec=300; enforceNamespaceAllowlist=true; caVerification=cabundle-pinned',
      },
      {
        label: '30s Rapid Poll + System Trust Watch',
        esoSpec:
          'storeName=openbao-staging-store; providerUrl=https://openbao.staging.internal:8200; authMode=spiffe-svid; refreshIntervalSec=30; enforceNamespaceAllowlist=true; caVerification=system-trust',
      },
      {
        label: 'Static Secret + Wildcard Namespace Exfiltration & Skip-Verify Risk',
        esoSpec:
          'storeName=legacy-global-store; providerUrl=http://vault-legacy.internal:8200; authMode=static-secret-ref; refreshIntervalSec=5; enforceNamespaceAllowlist=false; caVerification=insecure-skip-verify',
      },
    ];

  export function inspectExternalSecretsClusterStorePolicySpec(
    raw: string | null | undefined,
  ): ExternalSecretsClusterStoreInspectResult {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        storeName: '',
        providerUrl: '',
        authMode: 'workload-identity-jwt',
        refreshIntervalSec: 0,
        enforceNamespaceAllowlist: false,
        caVerification: 'cabundle-pinned',
        error: 'External Secrets ClusterSecretStore spec cannot be empty.',
      };
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        storeName: '',
        providerUrl: '',
        authMode: 'workload-identity-jwt',
        refreshIntervalSec: 0,
        enforceNamespaceAllowlist: false,
        caVerification: 'cabundle-pinned',
        error: 'ClusterSecretStore spec rejects CRLF and >2,048 characters.',
      };
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          storeName: '',
          providerUrl: '',
          authMode: 'workload-identity-jwt',
          refreshIntervalSec: 0,
          enforceNamespaceAllowlist: false,
          caVerification: 'cabundle-pinned',
          error: `Unsafe prototype token "${bad}" rejected in ClusterSecretStore spec.`,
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
          storeName: '',
          providerUrl: '',
          authMode: 'workload-identity-jwt',
          refreshIntervalSec: 0,
          enforceNamespaceAllowlist: false,
          caVerification: 'cabundle-pinned',
          error: `Malformed ClusterSecretStore directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          storeName: '',
          providerUrl: '',
          authMode: 'workload-identity-jwt',
          refreshIntervalSec: 0,
          enforceNamespaceAllowlist: false,
          caVerification: 'cabundle-pinned',
          error: `Invalid ClusterSecretStore directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const storeName = kv.get('storeName') ?? '';
    const providerUrl = kv.get('providerUrl') ?? '';
    const authMode = kv.get('authMode') ?? '';
    const refreshIntervalSec = Number(kv.get('refreshIntervalSec') ?? NaN);
    const nsRaw = kv.get('enforceNamespaceAllowlist') ?? '';
    const caVerification = kv.get('caVerification') ?? '';

    const validAuth = ['workload-identity-jwt', 'spiffe-svid', 'static-secret-ref'] as const;
    const validCa = ['cabundle-pinned', 'system-trust', 'insecure-skip-verify'] as const;

    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,125}[a-z0-9])?$/u.test(storeName) ||
      !providerUrl ||
      /\s/u.test(providerUrl) ||
      !(validAuth as readonly string[]).includes(authMode) ||
      !Number.isInteger(refreshIntervalSec) ||
      refreshIntervalSec < 1 ||
      refreshIntervalSec > 86400 ||
      (nsRaw !== 'true' && nsRaw !== 'false') ||
      !(validCa as readonly string[]).includes(caVerification)
    ) {
      return {
        valid: false,
        posture: 'invalid',
        storeName,
        providerUrl,
        authMode: 'workload-identity-jwt',
        refreshIntervalSec: 0,
        enforceNamespaceAllowlist: false,
        caVerification: 'cabundle-pinned',
        error:
          'ClusterSecretStore spec requires DNS storeName, providerUrl, authMode=workload-identity-jwt|spiffe-svid|static-secret-ref, refreshIntervalSec (1..86400), enforceNamespaceAllowlist=true|false, and caVerification=cabundle-pinned|system-trust|insecure-skip-verify.',
      };
    }

    const typedAuth = authMode as ExternalSecretsClusterStoreInspectResult['authMode'];
    const typedCa = caVerification as ExternalSecretsClusterStoreInspectResult['caVerification'];
    const enforceNamespaceAllowlist = nsRaw === 'true';

    if (
      !providerUrl.startsWith(TLS_SCHEME) ||
      typedAuth === 'static-secret-ref' ||
      !enforceNamespaceAllowlist ||
      typedCa === 'insecure-skip-verify' ||
      refreshIntervalSec < 15
    ) {
      return {
        valid: true,
        posture: 'static-secret-wildcard-namespace-or-cleartext-risk',
        storeName,
        providerUrl,
        authMode: typedAuth,
        refreshIntervalSec,
        enforceNamespaceAllowlist,
        caVerification: typedCa,
      };
    }

    if (
      refreshIntervalSec < 60 ||
      refreshIntervalSec > 3600 ||
      typedCa === 'system-trust'
    ) {
      return {
        valid: true,
        posture: 'rapid-refresh-or-system-trust-watch',
        storeName,
        providerUrl,
        authMode: typedAuth,
        refreshIntervalSec,
        enforceNamespaceAllowlist,
        caVerification: typedCa,
      };
    }

    return {
      valid: true,
      posture: 'workload-identity-scoped-namespaces-cabundle-hardened',
      storeName,
      providerUrl,
      authMode: typedAuth,
      refreshIntervalSec,
      enforceNamespaceAllowlist,
      caVerification: typedCa,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface ExternalSecretsClusterStorePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly ExternalSecretsClusterStorePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((esoSpec: string, analysis: ExternalSecretsClusterStoreInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'storeName=vault-prod-cluster-store; providerUrl=https://vault.security.internal:8200; authMode=workload-identity-jwt; refreshIntervalSec=300; enforceNamespaceAllowlist=true; caVerification=cabundle-pinned',
    ),
    presets = DEFAULT_EXTERNAL_SECRETS_CLUSTER_STORE_PRESETS,
    placeholder = 'storeName=vault-prod-cluster-store; providerUrl=tls-vault; authMode=workload-identity-jwt; refreshIntervalSec=300; enforceNamespaceAllowlist=true; caVerification=cabundle-pinned',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: ExternalSecretsClusterStorePolicyInputProps = $props();

  const analysis = $derived(inspectExternalSecretsClusterStorePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectExternalSecretsClusterStorePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: ExternalSecretsClusterStorePosture): string {
    if (p === 'workload-identity-scoped-namespaces-cabundle-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'rapid-refresh-or-system-trust-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: ExternalSecretsClusterStorePosture): string {
    if (p === 'workload-identity-scoped-namespaces-cabundle-hardened') {
      return 'ESO STORE HARDENED';
    }
    if (p === 'rapid-refresh-or-system-trust-watch') {
      return 'REFRESH / CA WATCH';
    }
    if (p === 'static-secret-wildcard-namespace-or-cleartext-risk') {
      return 'WILDCARD NS / SECRET RISK';
    }
    return 'INVALID ESO SPEC';
  }
</script>

<div
  class={cn('svadmin-eso-store-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="ExternalSecretsClusterStorePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-eso-store-input-field"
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
      data-testid="svadmin-eso-store-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-eso-store-meta">
      {#if analysis.valid}
        {analysis.storeName} · {analysis.authMode} · refresh {analysis.refreshIntervalSec}s · nsAllowlist={analysis.enforceNamespaceAllowlist} · {analysis.caVerification}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-eso-store-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.esoSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
