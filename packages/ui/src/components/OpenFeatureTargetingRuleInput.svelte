<script module lang="ts">
  export type OpenFeatureTargetingPosture =
    | 'fractional-bucketed-canary-hardened'
    | 'unbucketed-or-skewed-split-watch'
    | 'full-blast-no-context-or-weight-mismatch-risk'
    | 'invalid';

  export interface OpenFeatureTargetingPresetOption {
    readonly label: string;
    readonly rule: string;
  }

  export interface OpenFeatureTargetingInspectResult {
    readonly valid: boolean;
    readonly posture: OpenFeatureTargetingPosture;
    readonly flagKey: string;
    readonly contextKey: string;
    readonly defaultVariant: string;
    readonly variantCount: number;
    readonly weightSumPct: number;
    readonly maxVariantWeightPct: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_OPENFEATURE_TARGETING_RULE_PRESETS: readonly OpenFeatureTargetingPresetOption[] =
    [
      {
        label: 'Fractional Bucketed Canary Hardened',
        rule: 'flag=checkout.v3-settlement; contextKey=targetingKey; defaultVariant=control; weights=control:85,treatment:15',
      },
      {
        label: 'High-Skew Canary Split Watch',
        rule: 'flag=search.hybrid-rerank; contextKey=tenantId; defaultVariant=control; weights=control:10,treatment:90',
      },
      {
        label: 'Unbucketed 100% Blast Radius Risk',
        rule: 'flag=billing.instant-payout; contextKey=none; defaultVariant=treatment; weights=treatment:100',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectOpenFeatureTargetingRuleSpec(
    rawInput: string,
  ): OpenFeatureTargetingInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        flagKey: '',
        contextKey: '',
        defaultVariant: '',
        variantCount: 0,
        weightSumPct: 0,
        maxVariantWeightPct: 0,
        error:
          'CNCF OpenFeature targeting rule is required (flag, contextKey, defaultVariant, weights).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        flagKey: '',
        contextKey: '',
        defaultVariant: '',
        variantCount: 0,
        weightSumPct: 0,
        maxVariantWeightPct: 0,
        error: 'OpenFeature targeting rule rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          flagKey: '',
          contextKey: '',
          defaultVariant: '',
          variantCount: 0,
          weightSumPct: 0,
          maxVariantWeightPct: 0,
          error: `Unsafe prototype token "${bad}" rejected in OpenFeature targeting rule.`,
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
          flagKey: '',
          contextKey: '',
          defaultVariant: '',
          variantCount: 0,
          weightSumPct: 0,
          maxVariantWeightPct: 0,
          error: `Malformed OpenFeature directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          flagKey: '',
          contextKey: '',
          defaultVariant: '',
          variantCount: 0,
          weightSumPct: 0,
          maxVariantWeightPct: 0,
          error: `Invalid OpenFeature attribute key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const flagKey = kv.get('flag') ?? '';
    const contextKey = kv.get('contextKey') ?? '';
    const defaultVariant = kv.get('defaultVariant') ?? '';
    const weightsRaw = kv.get('weights') ?? '';

    if (
      !/^[a-z0-9][a-z0-9._-]{2,120}$/iu.test(flagKey) ||
      !/^[A-Za-z][A-Za-z0-9_.-]{1,64}$/u.test(contextKey) ||
      !/^[A-Za-z0-9_-]{1,48}$/u.test(defaultVariant) ||
      !weightsRaw
    ) {
      return {
        valid: false,
        posture: 'invalid',
        flagKey,
        contextKey,
        defaultVariant,
        variantCount: 0,
        weightSumPct: 0,
        maxVariantWeightPct: 0,
        error:
          'OpenFeature rule requires valid flag, contextKey, defaultVariant, and weights=variant:pct,...',
      };
    }

    const pairs = weightsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const variants = new Map<string, number>();
    let weightSumPct = 0;
    let maxVariantWeightPct = 0;

    for (const pair of pairs) {
      const colon = pair.indexOf(':');
      if (colon <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          flagKey,
          contextKey,
          defaultVariant,
          variantCount: 0,
          weightSumPct: 0,
          maxVariantWeightPct: 0,
          error: `Malformed variant weight "${pair}"; expected variantName:percentage.`,
        };
      }
      const vName = pair.slice(0, colon).trim();
      const wNum = Number(pair.slice(colon + 1).trim());
      if (
        !/^[A-Za-z0-9_-]{1,48}$/u.test(vName) ||
        !Number.isFinite(wNum) ||
        wNum < 0 ||
        wNum > 100
      ) {
        return {
          valid: false,
          posture: 'invalid',
          flagKey,
          contextKey,
          defaultVariant,
          variantCount: 0,
          weightSumPct: 0,
          maxVariantWeightPct: 0,
          error: `Invalid variant identifier or weight percentage in "${pair}".`,
        };
      }
      variants.set(vName, wNum);
      weightSumPct += wNum;
      if (wNum > maxVariantWeightPct) maxVariantWeightPct = wNum;
    }

    weightSumPct = Number(weightSumPct.toFixed(2));
    if (Math.abs(weightSumPct - 100) > 0.01 || !variants.has(defaultVariant)) {
      return {
        valid: false,
        posture: 'invalid',
        flagKey,
        contextKey,
        defaultVariant,
        variantCount: variants.size,
        weightSumPct,
        maxVariantWeightPct,
        error:
          'OpenFeature fractional weights must sum to 100% and include defaultVariant.',
      };
    }

    const nonDefaultWeight = 100 - (variants.get(defaultVariant) ?? 0);

    if (
      contextKey.toLowerCase() === 'none' ||
      variants.size < 2 ||
      nonDefaultWeight >= 100
    ) {
      return {
        valid: true,
        posture: 'full-blast-no-context-or-weight-mismatch-risk',
        flagKey,
        contextKey,
        defaultVariant,
        variantCount: variants.size,
        weightSumPct,
        maxVariantWeightPct,
      };
    }

    if (nonDefaultWeight > 50 || contextKey !== 'targetingKey') {
      return {
        valid: true,
        posture: 'unbucketed-or-skewed-split-watch',
        flagKey,
        contextKey,
        defaultVariant,
        variantCount: variants.size,
        weightSumPct,
        maxVariantWeightPct,
      };
    }

    return {
      valid: true,
      posture: 'fractional-bucketed-canary-hardened',
      flagKey,
      contextKey,
      defaultVariant,
      variantCount: variants.size,
      weightSumPct,
      maxVariantWeightPct,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface OpenFeatureTargetingRuleInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly OpenFeatureTargetingPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((rule: string, analysis: OpenFeatureTargetingInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'flag=checkout.v3-settlement; contextKey=targetingKey; defaultVariant=control; weights=control:85,treatment:15',
    ),
    presets = DEFAULT_OPENFEATURE_TARGETING_RULE_PRESETS,
    placeholder = 'flag=domain.feature; contextKey=targetingKey; defaultVariant=control; weights=control:90,treatment:10',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: OpenFeatureTargetingRuleInputProps = $props();

  const analysis = $derived(inspectOpenFeatureTargetingRuleSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectOpenFeatureTargetingRuleSpec(nextRaw));
  }

  function postureBadgeClass(p: OpenFeatureTargetingPosture): string {
    if (p === 'fractional-bucketed-canary-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'unbucketed-or-skewed-split-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: OpenFeatureTargetingPosture): string {
    if (p === 'fractional-bucketed-canary-hardened') {
      return 'OPENFEATURE CANARY';
    }
    if (p === 'unbucketed-or-skewed-split-watch') return 'SKEWED SPLIT WATCH';
    if (p === 'full-blast-no-context-or-weight-mismatch-risk') {
      return 'UNBUCKETED 100% RISK';
    }
    return 'INVALID OPENFEATURE';
  }
</script>

<div
  class={cn('svadmin-openfeature-targeting-rule-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="OpenFeatureTargetingRuleInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-openfeature-input-field"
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
      data-testid="svadmin-openfeature-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-openfeature-meta">
      {#if analysis.valid}
        {analysis.flagKey} · bucket {analysis.contextKey} · variants {analysis.variantCount} · sum {analysis.weightSumPct}%
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-openfeature-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.rule)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
