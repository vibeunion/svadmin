<script module lang="ts">
  export type KarpenterNodepoolConsolidationPosture =
    | 'consolidation-pdb-spot-fallback-hardened'
    | 'delayed-consolidation-or-moderate-disruption-watch'
    | 'unbounded-churn-or-disabled-consolidation-risk'
    | 'invalid';

  export interface KarpenterNodepoolConsolidationPresetOption {
    readonly label: string;
    readonly karpenterSpec: string;
  }

  export interface KarpenterNodepoolConsolidationInspectResult {
    readonly valid: boolean;
    readonly posture: KarpenterNodepoolConsolidationPosture;
    readonly nodepoolName: string;
    readonly consolidationPolicy: string;
    readonly consolidateAfterSec: number;
    readonly maxDisruptedNodesPct: number;
    readonly spotFallbackToOnDemand: boolean;
    readonly doNotDisruptPodBudgetEnforced: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_POLICIES = new Set(['WhenEmptyOrUnderutilized', 'WhenEmpty', 'Never']);

  export const DEFAULT_KARPENTER_NODEPOOL_CONSOLIDATION_PRESETS: readonly KarpenterNodepoolConsolidationPresetOption[] =
    [
      {
        label: 'Hardened NodePool (WhenEmptyOrUnderutilized + 30s + 10% Disruption Cap + Spot Fallback)',
        karpenterSpec:
          'nodepoolName=gpu-inference-spot; consolidationPolicy=WhenEmptyOrUnderutilized; consolidateAfterSec=30; maxDisruptedNodesPct=10; spotFallbackToOnDemand=true; doNotDisruptPodBudgetEnforced=true',
      },
      {
        label: 'Delayed 600s Consolidation & 25% Batch Disruption Watch',
        karpenterSpec:
          'nodepoolName=batch-etl-workers; consolidationPolicy=WhenEmptyOrUnderutilized; consolidateAfterSec=600; maxDisruptedNodesPct=25; spotFallbackToOnDemand=true; doNotDisruptPodBudgetEnforced=true',
      },
      {
        label: 'Unbounded Node Churn / Disabled PDB & Spot-Only Starvation Risk',
        karpenterSpec:
          'nodepoolName=legacy-unmanaged-pool; consolidationPolicy=Never; consolidateAfterSec=5; maxDisruptedNodesPct=80; spotFallbackToOnDemand=false; doNotDisruptPodBudgetEnforced=false',
      },
    ];

  export function inspectKarpenterNodepoolConsolidationPolicySpec(
    raw: string | null | undefined,
  ): KarpenterNodepoolConsolidationInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      nodepoolName = '',
    ): KarpenterNodepoolConsolidationInspectResult => ({
      valid: false,
      posture: 'invalid',
      nodepoolName,
      consolidationPolicy: '',
      consolidateAfterSec: 0,
      maxDisruptedNodesPct: 0,
      spotFallbackToOnDemand: true,
      doNotDisruptPodBudgetEnforced: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Karpenter NodePool consolidation policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'Karpenter NodePool consolidation policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Karpenter NodePool consolidation policy spec.`,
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
        return invalidBase(`Malformed Karpenter directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,42}$/u.test(key) || !val) {
        return invalidBase(`Invalid Karpenter directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const nodepoolName = kv['nodepoolName'] ?? '';
    const consolidationPolicy = kv['consolidationPolicy'] ?? '';
    const consolidateAfterSec = Number(kv['consolidateAfterSec'] ?? NaN);
    const maxDisruptedNodesPct = Number(kv['maxDisruptedNodesPct'] ?? NaN);
    const spotFallbackRaw = kv['spotFallbackToOnDemand'] ?? '';
    const pdbRaw = kv['doNotDisruptPodBudgetEnforced'] ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(nodepoolName) ||
      !ALLOWED_POLICIES.has(consolidationPolicy) ||
      !Number.isInteger(consolidateAfterSec) ||
      consolidateAfterSec < 0 ||
      consolidateAfterSec > 86400 ||
      !Number.isInteger(maxDisruptedNodesPct) ||
      maxDisruptedNodesPct < 1 ||
      maxDisruptedNodesPct > 100 ||
      (spotFallbackRaw !== 'true' && spotFallbackRaw !== 'false') ||
      (pdbRaw !== 'true' && pdbRaw !== 'false')
    ) {
      return invalidBase(
        'Karpenter spec requires nodepoolName, consolidationPolicy (WhenEmptyOrUnderutilized|WhenEmpty|Never), consolidateAfterSec (0..86400), maxDisruptedNodesPct (1..100), spotFallbackToOnDemand=true|false, and doNotDisruptPodBudgetEnforced=true|false.',
        nodepoolName,
      );
    }

    const spotFallbackToOnDemand = spotFallbackRaw === 'true';
    const doNotDisruptPodBudgetEnforced = pdbRaw === 'true';

    if (
      consolidationPolicy === 'Never' ||
      !spotFallbackToOnDemand ||
      !doNotDisruptPodBudgetEnforced ||
      consolidateAfterSec < 15 ||
      maxDisruptedNodesPct > 35
    ) {
      return {
        valid: true,
        posture: 'unbounded-churn-or-disabled-consolidation-risk',
        nodepoolName,
        consolidationPolicy,
        consolidateAfterSec,
        maxDisruptedNodesPct,
        spotFallbackToOnDemand,
        doNotDisruptPodBudgetEnforced,
      };
    }

    if (consolidateAfterSec > 300 || maxDisruptedNodesPct > 15) {
      return {
        valid: true,
        posture: 'delayed-consolidation-or-moderate-disruption-watch',
        nodepoolName,
        consolidationPolicy,
        consolidateAfterSec,
        maxDisruptedNodesPct,
        spotFallbackToOnDemand,
        doNotDisruptPodBudgetEnforced,
      };
    }

    return {
      valid: true,
      posture: 'consolidation-pdb-spot-fallback-hardened',
      nodepoolName,
      consolidationPolicy,
      consolidateAfterSec,
      maxDisruptedNodesPct,
      spotFallbackToOnDemand,
      doNotDisruptPodBudgetEnforced,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface KarpenterNodepoolConsolidationPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly KarpenterNodepoolConsolidationPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((karpenterSpec: string, analysis: KarpenterNodepoolConsolidationInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'nodepoolName=gpu-inference-spot; consolidationPolicy=WhenEmptyOrUnderutilized; consolidateAfterSec=30; maxDisruptedNodesPct=10; spotFallbackToOnDemand=true; doNotDisruptPodBudgetEnforced=true',
    ),
    presets = DEFAULT_KARPENTER_NODEPOOL_CONSOLIDATION_PRESETS,
    placeholder = 'nodepoolName=gpu-inference-spot; consolidationPolicy=WhenEmptyOrUnderutilized; consolidateAfterSec=30; maxDisruptedNodesPct=10; spotFallbackToOnDemand=true; doNotDisruptPodBudgetEnforced=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: KarpenterNodepoolConsolidationPolicyInputProps = $props();

  const analysis = $derived(inspectKarpenterNodepoolConsolidationPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectKarpenterNodepoolConsolidationPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: KarpenterNodepoolConsolidationPosture): string {
    if (p === 'consolidation-pdb-spot-fallback-hardened') return 'bg-success/15 text-success';
    if (p === 'delayed-consolidation-or-moderate-disruption-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: KarpenterNodepoolConsolidationPosture): string {
    if (p === 'consolidation-pdb-spot-fallback-hardened') return 'KARPENTER POOL HARDENED';
    if (p === 'delayed-consolidation-or-moderate-disruption-watch') return 'CONSOLIDATION WATCH';
    if (p === 'unbounded-churn-or-disabled-consolidation-risk') return 'CHURN / PDB BYPASS RISK';
    return 'INVALID KARPENTER SPEC';
  }
</script>

<div
  class={cn('svadmin-karpenter-nodepool-consolidation-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="KarpenterNodepoolConsolidationPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-karpenter-nodepool-consolidation-input-field"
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
      data-testid="svadmin-karpenter-nodepool-consolidation-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-karpenter-nodepool-consolidation-meta">
      {#if analysis.valid}
        {analysis.nodepoolName} · policy={analysis.consolidationPolicy} · after={analysis.consolidateAfterSec}s · budget={analysis.maxDisruptedNodesPct}% · spotFallback={analysis.spotFallbackToOnDemand} · pdb={analysis.doNotDisruptPodBudgetEnforced}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-karpenter-nodepool-consolidation-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.karpenterSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
