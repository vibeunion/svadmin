<script module lang="ts">
  export type GravitinoMetalakeFilesetCredentialVendingPosture =
    | 'metalake-rbac-owner-pinned-vended-fileset-credential-hardened'
    | 'extended-credential-ttl-or-deprecated-model-privilege-watch'
    | 'authorization-disabled-passthrough-ownerless-or-static-aksk-risk'
    | 'invalid';

  export interface GravitinoMetalakePolicyPresetOption {
    readonly label: string;
    readonly gravitinoMetalakePolicySpec: string;
  }

  export interface GravitinoMetalakePolicyInspectResult {
    readonly valid: boolean;
    readonly posture: GravitinoMetalakeFilesetCredentialVendingPosture;
    readonly metalakeProfile: string;
    readonly authorizationEnabled: boolean;
    readonly authorizerMode: 'rbac-dac-enforced' | 'passthrough-migration';
    readonly metalakeOwnerAssigned: boolean;
    readonly credentialVendingProvider: 's3-sts' | 'gcs-token' | 'adls-sas' | 'oss-sts' | 'static-aksk';
    readonly vendedCredentialTtlSec: number;
    readonly filesetLocationPrefixConfined: boolean;
    readonly staticSecretsExcludedFromGetCredentials: boolean;
    readonly modelPrivilegeMode: 'register-link-v2' | 'deprecated-create-model';
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_AUTHORIZERS = new Set(['rbac-dac-enforced', 'passthrough-migration']);
  const ALLOWED_PROVIDERS = new Set(['s3-sts', 'gcs-token', 'adls-sas', 'oss-sts', 'static-aksk']);
  const ALLOWED_MODEL_MODES = new Set(['register-link-v2', 'deprecated-create-model']);

  export const DEFAULT_GRAVITINO_METALAKE_FILESET_CREDENTIAL_VENDING_PRESETS: readonly GravitinoMetalakePolicyPresetOption[] =
    [
      {
        label:
          'Hardened Gravitino 2.0 Metalake RBAC+DAC (Owner Pinned + S3 STS 1800s + Fileset Prefix Confined + Static AKSK Excluded)',
        gravitinoMetalakePolicySpec:
          'metalakeProfile=gravitino-ai-lakehouse-prod; authorizationEnabled=true; authorizerMode=rbac-dac-enforced; metalakeOwnerAssigned=true; credentialVendingProvider=s3-sts; vendedCredentialTtlSec=1800; filesetLocationPrefixConfined=true; staticSecretsExcludedFromGetCredentials=true; modelPrivilegeMode=register-link-v2',
      },
      {
        label:
          'Extended 7200s Vended Token TTL & Deprecated CREATE_MODEL Privilege Compatibility Watch',
        gravitinoMetalakePolicySpec:
          'metalakeProfile=gravitino-ml-staging; authorizationEnabled=true; authorizerMode=rbac-dac-enforced; metalakeOwnerAssigned=true; credentialVendingProvider=gcs-token; vendedCredentialTtlSec=7200; filesetLocationPrefixConfined=true; staticSecretsExcludedFromGetCredentials=true; modelPrivilegeMode=deprecated-create-model',
      },
      {
        label:
          'PassThrough/Disabled Authorization, Ownerless Metalake & Static AKSK Credential Leak Risk',
        gravitinoMetalakePolicySpec:
          'metalakeProfile=gravitino-legacy-unsafe; authorizationEnabled=false; authorizerMode=passthrough-migration; metalakeOwnerAssigned=false; credentialVendingProvider=static-aksk; vendedCredentialTtlSec=43200; filesetLocationPrefixConfined=false; staticSecretsExcludedFromGetCredentials=false; modelPrivilegeMode=deprecated-create-model',
      },
    ];

  export function inspectGravitinoMetalakeFilesetCredentialVendingPolicySpec(
    raw: string | null | undefined,
  ): GravitinoMetalakePolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      metalakeProfile = '',
    ): GravitinoMetalakePolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      metalakeProfile,
      authorizationEnabled: true,
      authorizerMode: 'rbac-dac-enforced',
      metalakeOwnerAssigned: true,
      credentialVendingProvider: 's3-sts',
      vendedCredentialTtlSec: 1800,
      filesetLocationPrefixConfined: true,
      staticSecretsExcludedFromGetCredentials: true,
      modelPrivilegeMode: 'register-link-v2',
      error,
    });

    if (!trimmed) {
      return invalidBase('Apache Gravitino metalake & credential vending policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Apache Gravitino policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Apache Gravitino policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Apache Gravitino directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,56}$/u.test(key) || !val) {
        return invalidBase(`Invalid Apache Gravitino directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const metalakeProfile = kv['metalakeProfile'] ?? '';
    const authRaw = kv['authorizationEnabled'] ?? '';
    const authorizerRaw = kv['authorizerMode'] ?? '';
    const ownerRaw = kv['metalakeOwnerAssigned'] ?? '';
    const providerRaw = kv['credentialVendingProvider'] ?? '';
    const vendedCredentialTtlSec = Number(kv['vendedCredentialTtlSec'] ?? NaN);
    const prefixRaw = kv['filesetLocationPrefixConfined'] ?? '';
    const staticExcludedRaw = kv['staticSecretsExcludedFromGetCredentials'] ?? '';
    const modelModeRaw = kv['modelPrivilegeMode'] ?? '';

    const boolsOk =
      (authRaw === 'true' || authRaw === 'false') &&
      (ownerRaw === 'true' || ownerRaw === 'false') &&
      (prefixRaw === 'true' || prefixRaw === 'false') &&
      (staticExcludedRaw === 'true' || staticExcludedRaw === 'false');

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(metalakeProfile) ||
      !ALLOWED_AUTHORIZERS.has(authorizerRaw) ||
      !ALLOWED_PROVIDERS.has(providerRaw) ||
      !ALLOWED_MODEL_MODES.has(modelModeRaw) ||
      !Number.isInteger(vendedCredentialTtlSec) ||
      vendedCredentialTtlSec < 300 ||
      vendedCredentialTtlSec > 86400 ||
      !boolsOk
    ) {
      return invalidBase(
        'Gravitino policy requires valid metalakeProfile, authorizerMode, credentialVendingProvider, vendedCredentialTtlSec [300..86400], modelPrivilegeMode, and boolean security flags.',
        metalakeProfile,
      );
    }

    const authorizationEnabled = authRaw === 'true';
    const authorizerMode = authorizerRaw as GravitinoMetalakePolicyInspectResult['authorizerMode'];
    const metalakeOwnerAssigned = ownerRaw === 'true';
    const credentialVendingProvider =
      providerRaw as GravitinoMetalakePolicyInspectResult['credentialVendingProvider'];
    const filesetLocationPrefixConfined = prefixRaw === 'true';
    const staticSecretsExcludedFromGetCredentials = staticExcludedRaw === 'true';
    const modelPrivilegeMode =
      modelModeRaw as GravitinoMetalakePolicyInspectResult['modelPrivilegeMode'];

    if (
      !authorizationEnabled ||
      authorizerMode === 'passthrough-migration' ||
      !metalakeOwnerAssigned ||
      credentialVendingProvider === 'static-aksk' ||
      !filesetLocationPrefixConfined ||
      !staticSecretsExcludedFromGetCredentials ||
      vendedCredentialTtlSec > 14400
    ) {
      return {
        valid: true,
        posture: 'authorization-disabled-passthrough-ownerless-or-static-aksk-risk',
        metalakeProfile,
        authorizationEnabled,
        authorizerMode,
        metalakeOwnerAssigned,
        credentialVendingProvider,
        vendedCredentialTtlSec,
        filesetLocationPrefixConfined,
        staticSecretsExcludedFromGetCredentials,
        modelPrivilegeMode,
      };
    }

    if (vendedCredentialTtlSec > 3600 || modelPrivilegeMode === 'deprecated-create-model') {
      return {
        valid: true,
        posture: 'extended-credential-ttl-or-deprecated-model-privilege-watch',
        metalakeProfile,
        authorizationEnabled,
        authorizerMode,
        metalakeOwnerAssigned,
        credentialVendingProvider,
        vendedCredentialTtlSec,
        filesetLocationPrefixConfined,
        staticSecretsExcludedFromGetCredentials,
        modelPrivilegeMode,
      };
    }

    return {
      valid: true,
      posture: 'metalake-rbac-owner-pinned-vended-fileset-credential-hardened',
      metalakeProfile,
      authorizationEnabled,
      authorizerMode,
      metalakeOwnerAssigned,
      credentialVendingProvider,
      vendedCredentialTtlSec,
      filesetLocationPrefixConfined,
      staticSecretsExcludedFromGetCredentials,
      modelPrivilegeMode,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface GravitinoMetalakeFilesetCredentialVendingPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly GravitinoMetalakePolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          gravitinoMetalakePolicySpec: string,
          analysis: GravitinoMetalakePolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_GRAVITINO_SPEC =
    'metalakeProfile=gravitino-ai-lakehouse-prod; authorizationEnabled=true; authorizerMode=rbac-dac-enforced; metalakeOwnerAssigned=true; credentialVendingProvider=s3-sts; vendedCredentialTtlSec=1800; filesetLocationPrefixConfined=true; staticSecretsExcludedFromGetCredentials=true; modelPrivilegeMode=register-link-v2';

  let {
    id,
    name,
    value = $bindable(DEFAULT_GRAVITINO_SPEC),
    presets = DEFAULT_GRAVITINO_METALAKE_FILESET_CREDENTIAL_VENDING_PRESETS,
    placeholder = DEFAULT_GRAVITINO_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: GravitinoMetalakeFilesetCredentialVendingPolicyInputProps = $props();

  const analysis = $derived(inspectGravitinoMetalakeFilesetCredentialVendingPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectGravitinoMetalakeFilesetCredentialVendingPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: GravitinoMetalakeFilesetCredentialVendingPosture): string {
    if (p === 'metalake-rbac-owner-pinned-vended-fileset-credential-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'extended-credential-ttl-or-deprecated-model-privilege-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: GravitinoMetalakeFilesetCredentialVendingPosture): string {
    if (p === 'metalake-rbac-owner-pinned-vended-fileset-credential-hardened') {
      return 'GRAVITINO RBAC + VENDING HARDENED';
    }
    if (p === 'extended-credential-ttl-or-deprecated-model-privilege-watch') {
      return 'TTL / MODEL PRIVILEGE WATCH';
    }
    if (p === 'authorization-disabled-passthrough-ownerless-or-static-aksk-risk') {
      return 'AUTH / OWNER / STATIC AKSK RISK';
    }
    return 'INVALID GRAVITINO POLICY';
  }
</script>

<div
  class={cn('svadmin-gravitino-metalake-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="GravitinoMetalakeFilesetCredentialVendingPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-gravitino-metalake-policy-input-field"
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
      data-testid="svadmin-gravitino-metalake-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Apache Gravitino policy presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.gravitinoMetalakePolicySpec)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  {#if !analysis.valid && analysis.error}
    <p class="m-0 text-xs text-destructive" role="alert">{analysis.error}</p>
  {:else if analysis.valid}
    <p class="m-0 font-mono text-[11px] text-muted-foreground">
      metalake={analysis.metalakeProfile} · provider={analysis.credentialVendingProvider} · ttl={analysis.vendedCredentialTtlSec}s · mode={analysis.authorizerMode}
    </p>
  {/if}
</div>
