<script module lang="ts">
  export type HarborOciArtifactImmutabilityPosture =
    | 'cosign-cve-immutable-oci-hardened'
    | 'critical-only-or-wide-gc-watch'
    | 'unsigned-pull-or-mutable-tag-risk'
    | 'invalid';

  export interface HarborOciArtifactImmutabilityPresetOption {
    readonly label: string;
    readonly harborSpec: string;
  }

  export interface HarborOciArtifactImmutabilityInspectResult {
    readonly valid: boolean;
    readonly posture: HarborOciArtifactImmutabilityPosture;
    readonly projectRepo: string;
    readonly severityGate: 'medium' | 'high' | 'critical' | 'none';
    readonly requireCosignSignature: boolean;
    readonly immutableReleaseTags: boolean;
    readonly preventUnsignedPull: boolean;
    readonly untaggedGcWindowHours: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_HARBOR_OCI_ARTIFACT_IMMUTABILITY_PRESETS: readonly HarborOciArtifactImmutabilityPresetOption[] =
    [
      {
        label: 'Hardened Harbor OCI Gate (High CVE Block + Cosign + Immutable Release Tags)',
        harborSpec:
          'projectRepo=prod-core/payment-gateway; severityGate=high; requireCosignSignature=true; immutableReleaseTags=true; preventUnsignedPull=true; untaggedGcWindowHours=72',
      },
      {
        label: 'Critical-Only CVE Threshold & Wide 30-Day Untagged GC Watch',
        harborSpec:
          'projectRepo=staging-apps/batch-worker; severityGate=critical; requireCosignSignature=true; immutableReleaseTags=true; preventUnsignedPull=true; untaggedGcWindowHours=720',
      },
      {
        label: 'Unsigned OCI Pull & Mutable Release Tag Supply-Chain Tamper Risk',
        harborSpec:
          'projectRepo=legacy-ci/unverified-app; severityGate=none; requireCosignSignature=false; immutableReleaseTags=false; preventUnsignedPull=false; untaggedGcWindowHours=24',
      },
    ];

  export function inspectHarborOciArtifactImmutabilityPolicySpec(
    raw: string | null | undefined,
  ): HarborOciArtifactImmutabilityInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      projectRepo = '',
    ): HarborOciArtifactImmutabilityInspectResult => ({
      valid: false,
      posture: 'invalid',
      projectRepo,
      severityGate: 'high',
      requireCosignSignature: true,
      immutableReleaseTags: true,
      preventUnsignedPull: true,
      untaggedGcWindowHours: 0,
      error,
    });
    if (!trimmed) {
      return invalidBase('Harbor OCI artifact immutability policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'Harbor OCI artifact immutability policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Harbor OCI artifact immutability policy spec.`,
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
        return invalidBase(`Malformed Harbor OCI directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return invalidBase(`Invalid Harbor OCI directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const projectRepo = kv['projectRepo'] ?? '';
    const severityRaw = kv['severityGate'] ?? '';
    const cosignRaw = kv['requireCosignSignature'] ?? '';
    const immutableRaw = kv['immutableReleaseTags'] ?? '';
    const preventRaw = kv['preventUnsignedPull'] ?? '';
    const untaggedGcWindowHours = Number(kv['untaggedGcWindowHours'] ?? NaN);

    const validSeverity = ['medium', 'high', 'critical', 'none'] as const;
    const isBool = (v: string): boolean => v === 'true' || v === 'false';

    if (
      !/^[a-z0-9](?:[a-z0-9._/-]{0,125}[a-z0-9])?$/u.test(projectRepo) ||
      !(validSeverity as readonly string[]).includes(severityRaw) ||
      !isBool(cosignRaw) ||
      !isBool(immutableRaw) ||
      !isBool(preventRaw) ||
      !Number.isInteger(untaggedGcWindowHours) ||
      untaggedGcWindowHours < 6 ||
      untaggedGcWindowHours > 2160
    ) {
      return invalidBase(
        'Harbor OCI spec requires projectRepo, severityGate=medium|high|critical|none, requireCosignSignature/immutableReleaseTags/preventUnsignedPull booleans, and untaggedGcWindowHours (6..2160).',
        projectRepo,
      );
    }

    const severityGate = severityRaw as HarborOciArtifactImmutabilityInspectResult['severityGate'];
    const requireCosignSignature = cosignRaw === 'true';
    const immutableReleaseTags = immutableRaw === 'true';
    const preventUnsignedPull = preventRaw === 'true';

    if (
      severityGate === 'none' ||
      !requireCosignSignature ||
      !immutableReleaseTags ||
      !preventUnsignedPull
    ) {
      return {
        valid: true,
        posture: 'unsigned-pull-or-mutable-tag-risk',
        projectRepo,
        severityGate,
        requireCosignSignature,
        immutableReleaseTags,
        preventUnsignedPull,
        untaggedGcWindowHours,
      };
    }

    if (severityGate === 'critical' || untaggedGcWindowHours > 336) {
      return {
        valid: true,
        posture: 'critical-only-or-wide-gc-watch',
        projectRepo,
        severityGate,
        requireCosignSignature,
        immutableReleaseTags,
        preventUnsignedPull,
        untaggedGcWindowHours,
      };
    }

    return {
      valid: true,
      posture: 'cosign-cve-immutable-oci-hardened',
      projectRepo,
      severityGate,
      requireCosignSignature,
      immutableReleaseTags,
      preventUnsignedPull,
      untaggedGcWindowHours,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface HarborOciArtifactImmutabilityPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly HarborOciArtifactImmutabilityPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((harborSpec: string, analysis: HarborOciArtifactImmutabilityInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'projectRepo=prod-core/payment-gateway; severityGate=high; requireCosignSignature=true; immutableReleaseTags=true; preventUnsignedPull=true; untaggedGcWindowHours=72',
    ),
    presets = DEFAULT_HARBOR_OCI_ARTIFACT_IMMUTABILITY_PRESETS,
    placeholder = 'projectRepo=prod-core/payment-gateway; severityGate=high; requireCosignSignature=true; immutableReleaseTags=true; preventUnsignedPull=true; untaggedGcWindowHours=72',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: HarborOciArtifactImmutabilityPolicyInputProps = $props();

  const analysis = $derived(inspectHarborOciArtifactImmutabilityPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectHarborOciArtifactImmutabilityPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: HarborOciArtifactImmutabilityPosture): string {
    if (p === 'cosign-cve-immutable-oci-hardened') return 'bg-success/15 text-success';
    if (p === 'critical-only-or-wide-gc-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: HarborOciArtifactImmutabilityPosture): string {
    if (p === 'cosign-cve-immutable-oci-hardened') return 'HARBOR OCI COSIGN HARDENED';
    if (p === 'critical-only-or-wide-gc-watch') return 'CRITICAL-ONLY / GC WATCH';
    if (p === 'unsigned-pull-or-mutable-tag-risk') return 'UNSIGNED / MUTABLE TAG RISK';
    return 'INVALID HARBOR SPEC';
  }
</script>

<div
  class={cn('svadmin-harbor-oci-immutability-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="HarborOciArtifactImmutabilityPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-harbor-oci-immutability-input-field"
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
      data-testid="svadmin-harbor-oci-immutability-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-harbor-oci-immutability-meta">
      {#if analysis.valid}
        {analysis.projectRepo} · cve={analysis.severityGate} · cosign={analysis.requireCosignSignature} · immutable={analysis.immutableReleaseTags} · gc={analysis.untaggedGcWindowHours}h
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-harbor-oci-immutability-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.harborSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
