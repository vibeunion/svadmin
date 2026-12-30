<script module lang="ts">
  export type PolarisIcebergRestVendedCredentialPosture =
    | 'polaris-iceberg-vended-sts-structured-location-hardened'
    | 'client-location-long-sts-lease-or-no-delegation-watch'
    | 'cve2026-42812-unstructured-overlap-or-remote-signing-risk'
    | 'invalid';

  export interface PolarisIcebergPolicyPresetOption {
    readonly label: string;
    readonly polarisPolicySpec: string;
  }

  export interface PolarisIcebergPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: PolarisIcebergRestVendedCredentialPosture;
    readonly catalogProfile: string;
    readonly accessDelegationMode: 'vended-credentials' | 'none' | 'remote-signing';
    readonly credentialDurationSec: number;
    readonly allowUnstructuredTableLocation: boolean;
    readonly allowClientSpecifiedTableLocation: boolean;
    readonly allowTableLocationOverlap: boolean;
    readonly commitRetryCount: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_DELEGATION_MODES = new Set([
    'vended-credentials',
    'none',
    'remote-signing',
  ]);

  export const DEFAULT_POLARIS_ICEBERG_REST_VENDED_CREDENTIAL_PRESETS: readonly PolarisIcebergPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Apache Polaris v1.10 (vended-credentials + 900s STS + Structured Prefix + Overlap Blocked)',
        polarisPolicySpec:
          'catalogProfile=polaris-lakehouse-prod; accessDelegationMode=vended-credentials; credentialDurationSec=900; allowUnstructuredTableLocation=false; allowClientSpecifiedTableLocation=false; allowTableLocationOverlap=false; commitRetryCount=4',
      },
      {
        label:
          'Client-Specified Table Location & 3600s Extended STS Lease Watch',
        polarisPolicySpec:
          'catalogProfile=polaris-analytics-stage; accessDelegationMode=vended-credentials; credentialDurationSec=3600; allowUnstructuredTableLocation=false; allowClientSpecifiedTableLocation=true; allowTableLocationOverlap=false; commitRetryCount=8',
      },
      {
        label:
          'CVE-2026-42812 Unstructured write.metadata.path Escape, Location Overlap & remote-signing Risk',
        polarisPolicySpec:
          'catalogProfile=polaris-legacy-unsafe; accessDelegationMode=remote-signing; credentialDurationSec=21600; allowUnstructuredTableLocation=true; allowClientSpecifiedTableLocation=true; allowTableLocationOverlap=true; commitRetryCount=16',
      },
    ];

  export function inspectPolarisIcebergRestVendedCredentialPolicySpec(
    raw: string | null | undefined,
  ): PolarisIcebergPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      catalogProfile = '',
    ): PolarisIcebergPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      catalogProfile,
      accessDelegationMode: 'vended-credentials',
      credentialDurationSec: 900,
      allowUnstructuredTableLocation: false,
      allowClientSpecifiedTableLocation: false,
      allowTableLocationOverlap: false,
      commitRetryCount: 4,
      error,
    });
    if (!trimmed) {
      return invalidBase(
        'Apache Polaris Iceberg REST vended-credential policy spec cannot be empty.',
      );
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'Apache Polaris policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Apache Polaris policy spec.`,
        );
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(
          `Malformed Polaris directive "${clause}"; expected key=value.`,
        );
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(
          `Invalid Polaris directive key or empty value in "${clause}".`,
        );
      }
      kv[key] = val;
    }

    const catalogProfile = kv['catalogProfile'] ?? '';
    const delegationRaw = kv['accessDelegationMode'] ?? '';
    const credentialDurationSec = Number(kv['credentialDurationSec'] ?? NaN);
    const unstructuredRaw = kv['allowUnstructuredTableLocation'] ?? '';
    const clientLocRaw = kv['allowClientSpecifiedTableLocation'] ?? '';
    const overlapRaw = kv['allowTableLocationOverlap'] ?? '';
    const commitRetryCount = Number(kv['commitRetryCount'] ?? NaN);

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(catalogProfile) ||
      !ALLOWED_DELEGATION_MODES.has(delegationRaw) ||
      !Number.isInteger(credentialDurationSec) ||
      credentialDurationSec < 900 ||
      credentialDurationSec > 43200 ||
      (unstructuredRaw !== 'true' && unstructuredRaw !== 'false') ||
      (clientLocRaw !== 'true' && clientLocRaw !== 'false') ||
      (overlapRaw !== 'true' && overlapRaw !== 'false') ||
      !Number.isInteger(commitRetryCount) ||
      commitRetryCount < 1 ||
      commitRetryCount > 20
    ) {
      return invalidBase(
        'Apache Polaris policy requires valid catalogProfile, accessDelegationMode (vended-credentials|none|remote-signing), credentialDurationSec [900..43200], commitRetryCount [1..20], and boolean storage layout flags.',
        catalogProfile,
      );
    }

    const accessDelegationMode =
      delegationRaw as PolarisIcebergPolicyInspectResult['accessDelegationMode'];
    const allowUnstructuredTableLocation = unstructuredRaw === 'true';
    const allowClientSpecifiedTableLocation = clientLocRaw === 'true';
    const allowTableLocationOverlap = overlapRaw === 'true';

    if (
      allowUnstructuredTableLocation ||
      allowTableLocationOverlap ||
      accessDelegationMode === 'remote-signing' ||
      credentialDurationSec > 14400
    ) {
      return {
        valid: true,
        posture: 'cve2026-42812-unstructured-overlap-or-remote-signing-risk',
        catalogProfile,
        accessDelegationMode,
        credentialDurationSec,
        allowUnstructuredTableLocation,
        allowClientSpecifiedTableLocation,
        allowTableLocationOverlap,
        commitRetryCount,
      };
    }

    if (
      allowClientSpecifiedTableLocation ||
      credentialDurationSec > 1800 ||
      accessDelegationMode === 'none' ||
      commitRetryCount > 12
    ) {
      return {
        valid: true,
        posture: 'client-location-long-sts-lease-or-no-delegation-watch',
        catalogProfile,
        accessDelegationMode,
        credentialDurationSec,
        allowUnstructuredTableLocation,
        allowClientSpecifiedTableLocation,
        allowTableLocationOverlap,
        commitRetryCount,
      };
    }

    return {
      valid: true,
      posture: 'polaris-iceberg-vended-sts-structured-location-hardened',
      catalogProfile,
      accessDelegationMode,
      credentialDurationSec,
      allowUnstructuredTableLocation,
      allowClientSpecifiedTableLocation,
      allowTableLocationOverlap,
      commitRetryCount,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface PolarisIcebergRestVendedCredentialPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly PolarisIcebergPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          polarisPolicySpec: string,
          analysis: PolarisIcebergPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_POLARIS_SPEC =
    'catalogProfile=polaris-lakehouse-prod; accessDelegationMode=vended-credentials; credentialDurationSec=900; allowUnstructuredTableLocation=false; allowClientSpecifiedTableLocation=false; allowTableLocationOverlap=false; commitRetryCount=4';

  let {
    id,
    name,
    value = $bindable(DEFAULT_POLARIS_SPEC),
    presets = DEFAULT_POLARIS_ICEBERG_REST_VENDED_CREDENTIAL_PRESETS,
    placeholder = DEFAULT_POLARIS_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: PolarisIcebergRestVendedCredentialPolicyInputProps = $props();

  const analysis = $derived(
    inspectPolarisIcebergRestVendedCredentialPolicySpec(value),
  );
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(
      nextRaw,
      inspectPolarisIcebergRestVendedCredentialPolicySpec(nextRaw),
    );
  }

  function postureBadgeClass(
    p: PolarisIcebergRestVendedCredentialPosture,
  ): string {
    if (p === 'polaris-iceberg-vended-sts-structured-location-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'client-location-long-sts-lease-or-no-delegation-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: PolarisIcebergRestVendedCredentialPosture): string {
    if (p === 'polaris-iceberg-vended-sts-structured-location-hardened') {
      return 'POLARIS STS HARDENED';
    }
    if (p === 'client-location-long-sts-lease-or-no-delegation-watch') {
      return 'STS LEASE / LOCATION WATCH';
    }
    if (p === 'cve2026-42812-unstructured-overlap-or-remote-signing-risk') {
      return 'CVE-2026-42812 / OVERLAP RISK';
    }
    return 'INVALID POLARIS SPEC';
  }
</script>

<div
  class={cn('svadmin-polaris-iceberg-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="PolarisIcebergRestVendedCredentialPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-polaris-iceberg-policy-input-field"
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
      data-testid="svadmin-polaris-iceberg-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Apache Polaris Iceberg REST presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.polarisPolicySpec)}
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
      catalog={analysis.catalogProfile} · delegation={analysis.accessDelegationMode} · sts={analysis.credentialDurationSec}s · retries={analysis.commitRetryCount}
    </p>
  {/if}
</div>
