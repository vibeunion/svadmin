<script module lang="ts">
  export type OpencostFocusIdleAllocationResolutionPosture =
    | 'opencost-1m-node-idle-focus-reconciled-hardened'
    | '5m-resolution-or-unreconciled-on-demand-pricing-watch'
    | 'coarse-resolution-short-pod-skew-or-cluster-gpu-idle-bleed-risk'
    | 'invalid';

  export interface OpencostAllocationPolicyPresetOption {
    readonly label: string;
    readonly opencostAllocationPolicySpec: string;
  }

  export interface OpencostAllocationPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: OpencostFocusIdleAllocationResolutionPosture;
    readonly clusterBillingProfile: string;
    readonly scrapeResolution: '1m' | '5m' | '15m' | '30m';
    readonly includeIdle: boolean;
    readonly shareIdle: boolean;
    readonly idleByNode: boolean;
    readonly gpuHeterogeneousNodes: boolean;
    readonly cloudCostFocusReconciliation: boolean;
    readonly maxLabelAggregationKeys: number;
    readonly carbonEstimatesEnabled: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_OPENCOST_FOCUS_IDLE_ALLOCATION_RESOLUTION_PRESETS: readonly OpencostAllocationPolicyPresetOption[] =
    [
      {
        label:
          'Hardened CNCF OpenCost v1.114+ / FOCUS 1.x (1m Scrape Resolution + idleByNode=true GPU Isolation + FOCUS Cloud Reconciliation + Bounded Labels)',
        opencostAllocationPolicySpec:
          'clusterBillingProfile=prod_ai_eks_focus; scrapeResolution=1m; includeIdle=true; shareIdle=true; idleByNode=true; gpuHeterogeneousNodes=true; cloudCostFocusReconciliation=true; maxLabelAggregationKeys=4; carbonEstimatesEnabled=true',
      },
      {
        label:
          '5m Scrape Resolution Short-Pod Variance & Unreconciled List-Price Watch',
        opencostAllocationPolicySpec:
          'clusterBillingProfile=staging_batch_gke; scrapeResolution=5m; includeIdle=true; shareIdle=true; idleByNode=true; gpuHeterogeneousNodes=false; cloudCostFocusReconciliation=false; maxLabelAggregationKeys=6; carbonEstimatesEnabled=false',
      },
      {
        label:
          'Coarse 30m Scrape Short-Pod +6000% Skew, Cluster-Wide GPU Idle Bleed (idleByNode=false) & Label Cardinality Risk',
        opencostAllocationPolicySpec:
          'clusterBillingProfile=shared_gpu_aks_raw; scrapeResolution=30m; includeIdle=true; shareIdle=true; idleByNode=false; gpuHeterogeneousNodes=true; cloudCostFocusReconciliation=false; maxLabelAggregationKeys=18; carbonEstimatesEnabled=false',
      },
    ];

  export function inspectOpencostFocusIdleAllocationResolutionPolicySpec(
    raw: string | null | undefined,
  ): OpencostAllocationPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      clusterBillingProfile = '',
    ): OpencostAllocationPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      clusterBillingProfile,
      scrapeResolution: '1m',
      includeIdle: true,
      shareIdle: true,
      idleByNode: true,
      gpuHeterogeneousNodes: true,
      cloudCostFocusReconciliation: true,
      maxLabelAggregationKeys: 4,
      carbonEstimatesEnabled: true,
      error,
    });

    if (!trimmed) {
      return invalidBase('CNCF OpenCost v1.114+ FOCUS & idle allocation policy specification is required.');
    }
    const lower = trimmed.toLowerCase();
    for (const tok of FORBIDDEN_TOKENS) {
      if (lower.includes(tok)) {
        return invalidBase(`Forbidden prototype-pollution token "${tok}" rejected.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const seg of trimmed.split(';')) {
      const part = seg.trim();
      if (!part) continue;
      const eq = part.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed policy segment "${part}" (expected key=value).`);
      }
      const k = part.slice(0, eq).trim();
      const v = part.slice(eq + 1).trim();
      if (!k || !v) {
        return invalidBase(`Empty key or value in segment "${part}".`);
      }
      kv[k] = v;
    }

    const parseBool = (key: string): boolean | null => {
      const v = kv[key];
      if (v === 'true') return true;
      if (v === 'false') return false;
      return null;
    };

    const profile = kv['clusterBillingProfile'] ?? '';
    if (!/^[A-Za-z0-9_.-]{3,80}$/.test(profile)) {
      return invalidBase('clusterBillingProfile must be 3..80 alphanumeric/dot/underscore/hyphen characters.');
    }

    const res = kv['scrapeResolution'];
    if (res !== '1m' && res !== '5m' && res !== '15m' && res !== '30m') {
      return invalidBase('scrapeResolution must be 1m, 5m, 15m, or 30m.', profile);
    }

    const incIdle = parseBool('includeIdle');
    const shIdle = parseBool('shareIdle');
    const byNode = parseBool('idleByNode');
    const gpuNodes = parseBool('gpuHeterogeneousNodes');
    const focusRecon = parseBool('cloudCostFocusReconciliation');
    const carbon = parseBool('carbonEstimatesEnabled');
    if (
      incIdle === null ||
      shIdle === null ||
      byNode === null ||
      gpuNodes === null ||
      focusRecon === null ||
      carbon === null
    ) {
      return invalidBase(
        'includeIdle, shareIdle, idleByNode, gpuHeterogeneousNodes, cloudCostFocusReconciliation, and carbonEstimatesEnabled must be explicit booleans.',
        profile,
      );
    }

    if (shIdle && !incIdle) {
      return invalidBase(
        'OpenCost shareIdle=true requires includeIdle=true so idle pool coefficients are defined.',
        profile,
      );
    }
    if (byNode && !incIdle) {
      return invalidBase(
        'OpenCost idleByNode=true requires includeIdle=true.',
        profile,
      );
    }

    const maxLabels = Number(kv['maxLabelAggregationKeys']);
    if (!Number.isInteger(maxLabels) || maxLabels < 0 || maxLabels > 32) {
      return invalidBase('maxLabelAggregationKeys must be an integer in 0..32.', profile);
    }

    let posture: OpencostFocusIdleAllocationResolutionPosture =
      'opencost-1m-node-idle-focus-reconciled-hardened';
    if (
      res === '15m' ||
      res === '30m' ||
      (gpuNodes && shIdle && !byNode) ||
      maxLabels > 10
    ) {
      posture = 'coarse-resolution-short-pod-skew-or-cluster-gpu-idle-bleed-risk';
    } else if (res === '5m' || !focusRecon || maxLabels > 5 || (shIdle && !byNode)) {
      posture = '5m-resolution-or-unreconciled-on-demand-pricing-watch';
    }

    return {
      valid: true,
      posture,
      clusterBillingProfile: profile,
      scrapeResolution: res,
      includeIdle: incIdle,
      shareIdle: shIdle,
      idleByNode: byNode,
      gpuHeterogeneousNodes: gpuNodes,
      cloudCostFocusReconciliation: focusRecon,
      maxLabelAggregationKeys: maxLabels,
      carbonEstimatesEnabled: carbon,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface OpencostFocusIdleAllocationResolutionPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly OpencostAllocationPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          opencostAllocationPolicySpec: string,
          analysis: OpencostAllocationPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_OPENCOST_SPEC =
    'clusterBillingProfile=prod_ai_eks_focus; scrapeResolution=1m; includeIdle=true; shareIdle=true; idleByNode=true; gpuHeterogeneousNodes=true; cloudCostFocusReconciliation=true; maxLabelAggregationKeys=4; carbonEstimatesEnabled=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_OPENCOST_SPEC),
    presets = DEFAULT_OPENCOST_FOCUS_IDLE_ALLOCATION_RESOLUTION_PRESETS,
    placeholder = DEFAULT_OPENCOST_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: OpencostFocusIdleAllocationResolutionPolicyInputProps = $props();

  const analysis = $derived(inspectOpencostFocusIdleAllocationResolutionPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectOpencostFocusIdleAllocationResolutionPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: OpencostFocusIdleAllocationResolutionPosture): string {
    if (p === 'opencost-1m-node-idle-focus-reconciled-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === '5m-resolution-or-unreconciled-on-demand-pricing-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: OpencostFocusIdleAllocationResolutionPosture): string {
    if (p === 'opencost-1m-node-idle-focus-reconciled-hardened') {
      return 'OPENCOST FOCUS+1M HARDENED';
    }
    if (p === '5m-resolution-or-unreconciled-on-demand-pricing-watch') {
      return '5M SCRAPE / LIST-PRICE WATCH';
    }
    if (p === 'coarse-resolution-short-pod-skew-or-cluster-gpu-idle-bleed-risk') {
      return 'SHORT-POD SKEW / GPU BLEED RISK';
    }
    return 'INVALID OPENCOST POLICY';
  }
</script>

<div
  class={cn('svadmin-opencost-allocation-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="OpencostFocusIdleAllocationResolutionPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-opencost-allocation-policy-input-field"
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
      data-testid="svadmin-opencost-allocation-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="CNCF OpenCost FOCUS and idle allocation presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.opencostAllocationPolicySpec)}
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
      cluster={analysis.clusterBillingProfile} · res={analysis.scrapeResolution} · idleByNode={analysis.idleByNode} (gpu={analysis.gpuHeterogeneousNodes}) · focus={analysis.cloudCostFocusReconciliation} · labels&lt;={analysis.maxLabelAggregationKeys}
    </p>
  {/if}
</div>
