<script module lang="ts">
  export type GatewayApiInferencePoolEppKvPosture =
    | 'gateway-inferencepool-epp-kv-objective-failclosed-hardened'
    | 'elevated-kv-saturation-or-default-priority-zero-watch'
    | 'failopen-epp-shedding-or-legacy-inferencemodel-crd-mix-risk'
    | 'invalid';

  export interface GatewayApiInferencePoolPresetOption {
    readonly label: string;
    readonly inferencePoolSpec: string;
  }

  export interface GatewayApiInferencePoolInspectResult {
    readonly valid: boolean;
    readonly posture: GatewayApiInferencePoolEppKvPosture;
    readonly inferencePoolProfile: string;
    readonly eppFailureMode: 'FailClose' | 'FailOpen';
    readonly kvCacheSaturationThresholdPct: number;
    readonly objectivePriorityTier: number;
    readonly prefixCacheScorerWeight: number;
    readonly requireObjectiveHeaderMatch: boolean;
    readonly rejectLegacyInferenceModelCrdMix: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_EPP_MODES = new Set(['FailClose', 'FailOpen']);

  export const DEFAULT_GATEWAY_API_INFERENCE_POOL_EPP_KV_PRESETS: readonly GatewayApiInferencePoolPresetOption[] =
    [
      {
        label: 'Hardened Gateway InferencePool (FailClose EPP + 82% KV Cap + Priority 100 + Prefix Weight 60)',
        inferencePoolSpec:
          'inferencePoolProfile=gw-epp-llm-prod; eppFailureMode=FailClose; kvCacheSaturationThresholdPct=82; objectivePriorityTier=100; prefixCacheScorerWeight=60; requireObjectiveHeaderMatch=true; rejectLegacyInferenceModelCrdMix=true',
      },
      {
        label: 'Default Priority 0 Header Collapse or Elevated 90% KV Saturation Watch',
        inferencePoolSpec:
          'inferencePoolProfile=gw-epp-batch-stage; eppFailureMode=FailClose; kvCacheSaturationThresholdPct=90; objectivePriorityTier=0; prefixCacheScorerWeight=30; requireObjectiveHeaderMatch=false; rejectLegacyInferenceModelCrdMix=true',
      },
      {
        label: 'FailOpen EPP Queue Overload & Legacy InferenceModel CRD Mix Risk',
        inferencePoolSpec:
          'inferencePoolProfile=gw-epp-legacy-unsafe; eppFailureMode=FailOpen; kvCacheSaturationThresholdPct=97; objectivePriorityTier=-10; prefixCacheScorerWeight=10; requireObjectiveHeaderMatch=false; rejectLegacyInferenceModelCrdMix=false',
      },
    ];

  export function inspectGatewayApiInferencePoolEppKvPolicySpec(
    raw: string | null | undefined,
  ): GatewayApiInferencePoolInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      inferencePoolProfile = '',
    ): GatewayApiInferencePoolInspectResult => ({
      valid: false,
      posture: 'invalid',
      inferencePoolProfile,
      eppFailureMode: 'FailClose',
      kvCacheSaturationThresholdPct: 82,
      objectivePriorityTier: 100,
      prefixCacheScorerWeight: 60,
      requireObjectiveHeaderMatch: true,
      rejectLegacyInferenceModelCrdMix: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Gateway API InferencePool EPP & KV-cache policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Gateway API InferencePool policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in InferencePool policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed InferencePool directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(`Invalid InferencePool directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const inferencePoolProfile = kv['inferencePoolProfile'] ?? '';
    const eppModeRaw = kv['eppFailureMode'] ?? '';
    const kvPct = Number(kv['kvCacheSaturationThresholdPct'] ?? NaN);
    const priorityTier = Number(kv['objectivePriorityTier'] ?? NaN);
    const prefixWeight = Number(kv['prefixCacheScorerWeight'] ?? NaN);
    const reqHeaderRaw = kv['requireObjectiveHeaderMatch'] ?? '';
    const rejectLegacyRaw = kv['rejectLegacyInferenceModelCrdMix'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(inferencePoolProfile) ||
      !ALLOWED_EPP_MODES.has(eppModeRaw) ||
      !Number.isInteger(kvPct) ||
      kvPct < 30 ||
      kvPct > 99 ||
      !Number.isInteger(priorityTier) ||
      priorityTier < -100 ||
      priorityTier > 1000 ||
      !Number.isInteger(prefixWeight) ||
      prefixWeight < 1 ||
      prefixWeight > 100 ||
      (reqHeaderRaw !== 'true' && reqHeaderRaw !== 'false') ||
      (rejectLegacyRaw !== 'true' && rejectLegacyRaw !== 'false')
    ) {
      return invalidBase(
        'InferencePool policy requires valid inferencePoolProfile, eppFailureMode (FailClose|FailOpen), kvCacheSaturationThresholdPct [30..99], objectivePriorityTier [-100..1000], prefixCacheScorerWeight [1..100], and boolean flags.',
        inferencePoolProfile,
      );
    }

    const eppFailureMode = eppModeRaw as GatewayApiInferencePoolInspectResult['eppFailureMode'];
    const requireObjectiveHeaderMatch = reqHeaderRaw === 'true';
    const rejectLegacyInferenceModelCrdMix = rejectLegacyRaw === 'true';

    if (
      eppFailureMode === 'FailOpen' ||
      !rejectLegacyInferenceModelCrdMix ||
      kvPct >= 95 ||
      priorityTier < 0
    ) {
      return {
        valid: true,
        posture: 'failopen-epp-shedding-or-legacy-inferencemodel-crd-mix-risk',
        inferencePoolProfile,
        eppFailureMode,
        kvCacheSaturationThresholdPct: kvPct,
        objectivePriorityTier: priorityTier,
        prefixCacheScorerWeight: prefixWeight,
        requireObjectiveHeaderMatch,
        rejectLegacyInferenceModelCrdMix,
      };
    }

    if (!requireObjectiveHeaderMatch || priorityTier === 0 || kvPct > 86 || prefixWeight < 35) {
      return {
        valid: true,
        posture: 'elevated-kv-saturation-or-default-priority-zero-watch',
        inferencePoolProfile,
        eppFailureMode,
        kvCacheSaturationThresholdPct: kvPct,
        objectivePriorityTier: priorityTier,
        prefixCacheScorerWeight: prefixWeight,
        requireObjectiveHeaderMatch,
        rejectLegacyInferenceModelCrdMix,
      };
    }

    return {
      valid: true,
      posture: 'gateway-inferencepool-epp-kv-objective-failclosed-hardened',
      inferencePoolProfile,
      eppFailureMode,
      kvCacheSaturationThresholdPct: kvPct,
      objectivePriorityTier: priorityTier,
      prefixCacheScorerWeight: prefixWeight,
      requireObjectiveHeaderMatch,
      rejectLegacyInferenceModelCrdMix,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface GatewayApiInferencePoolEppKvPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly GatewayApiInferencePoolPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((inferencePoolSpec: string, analysis: GatewayApiInferencePoolInspectResult) => void)
      | undefined;
  }

  const DEFAULT_INFERENCE_POOL_SPEC =
    'inferencePoolProfile=gw-epp-llm-prod; eppFailureMode=FailClose; kvCacheSaturationThresholdPct=82; objectivePriorityTier=100; prefixCacheScorerWeight=60; requireObjectiveHeaderMatch=true; rejectLegacyInferenceModelCrdMix=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_INFERENCE_POOL_SPEC),
    presets = DEFAULT_GATEWAY_API_INFERENCE_POOL_EPP_KV_PRESETS,
    placeholder = DEFAULT_INFERENCE_POOL_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: GatewayApiInferencePoolEppKvPolicyInputProps = $props();

  const analysis = $derived(inspectGatewayApiInferencePoolEppKvPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectGatewayApiInferencePoolEppKvPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: GatewayApiInferencePoolEppKvPosture): string {
    if (p === 'gateway-inferencepool-epp-kv-objective-failclosed-hardened') return 'bg-success/15 text-success';
    if (p === 'elevated-kv-saturation-or-default-priority-zero-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: GatewayApiInferencePoolEppKvPosture): string {
    if (p === 'gateway-inferencepool-epp-kv-objective-failclosed-hardened') return 'INFERENCEPOOL EPP HARDENED';
    if (p === 'elevated-kv-saturation-or-default-priority-zero-watch') return 'KV / PRIORITY-0 WATCH';
    if (p === 'failopen-epp-shedding-or-legacy-inferencemodel-crd-mix-risk') return 'FAILOPEN EPP / CRD MIX RISK';
    return 'INVALID INFERENCEPOOL SPEC';
  }
</script>

<div
  class={cn('svadmin-gateway-inferencepool-epp-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="GatewayApiInferencePoolEppKvPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-gateway-inferencepool-epp-input-field"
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
      data-testid="svadmin-gateway-inferencepool-epp-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Gateway API InferencePool presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.inferencePoolSpec)}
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
      pool={analysis.inferencePoolProfile} · epp={analysis.eppFailureMode} · kvCap={analysis.kvCacheSaturationThresholdPct}% · priority={analysis.objectivePriorityTier}
    </p>
  {/if}
</div>
