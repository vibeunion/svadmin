<script module lang="ts">
  export type KueueClusterQueueGpuCohortPreemptionPosture =
    | 'kueue-tas-gang-fairshare-bounded-borrowing-hardened'
    | 'high-cohort-borrowing-or-gang-wait-timeout-watch'
    | 'unbounded-borrowing-starvation-or-missing-tas-gang-deadlock-risk'
    | 'invalid';

  export interface KueueClusterQueuePresetOption {
    readonly label: string;
    readonly kueueSpec: string;
  }

  export interface KueueClusterQueueInspectResult {
    readonly valid: boolean;
    readonly posture: KueueClusterQueueGpuCohortPreemptionPosture;
    readonly clusterQueueCohort: string;
    readonly reclaimWithinCohort: 'Any' | 'LowerPriority' | 'Never';
    readonly maxBorrowingLimitPct: number;
    readonly waitForPodsReadyTimeoutSec: number;
    readonly fairSharingWeight: number;
    readonly requireTopologyAwareTasDomain: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_RECLAIM = new Set(['Any', 'LowerPriority', 'Never']);

  export const DEFAULT_KUEUE_CLUSTER_QUEUE_GPU_COHORT_PREEMPTION_PRESETS: readonly KueueClusterQueuePresetOption[] =
    [
      {
        label: 'Hardened Kueue GPU Cohort (LowerPriority Reclaim + 40% Borrow Cap + TAS NVLink + 300s Gang Ready)',
        kueueSpec:
          'clusterQueueCohort=kueue-h200-training-prod; reclaimWithinCohort=LowerPriority; maxBorrowingLimitPct=40; waitForPodsReadyTimeoutSec=300; fairSharingWeight=100; requireTopologyAwareTasDomain=true',
      },
      {
        label: 'High Cohort GPU Borrowing or Extended Gang Scheduling Wait Watch',
        kueueSpec:
          'clusterQueueCohort=kueue-eval-batch-stage; reclaimWithinCohort=Any; maxBorrowingLimitPct=75; waitForPodsReadyTimeoutSec=720; fairSharingWeight=50; requireTopologyAwareTasDomain=true',
      },
      {
        label: 'Unbounded Cohort Borrowing Starvation & Missing TAS Gang Deadlock Risk',
        kueueSpec:
          'clusterQueueCohort=kueue-shared-unsafe; reclaimWithinCohort=Never; maxBorrowingLimitPct=100; waitForPodsReadyTimeoutSec=2400; fairSharingWeight=10; requireTopologyAwareTasDomain=false',
      },
    ];

  export function inspectKueueClusterQueueGpuCohortPreemptionPolicySpec(
    raw: string | null | undefined,
  ): KueueClusterQueueInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      clusterQueueCohort = '',
    ): KueueClusterQueueInspectResult => ({
      valid: false,
      posture: 'invalid',
      clusterQueueCohort,
      reclaimWithinCohort: 'LowerPriority',
      maxBorrowingLimitPct: 40,
      waitForPodsReadyTimeoutSec: 300,
      fairSharingWeight: 100,
      requireTopologyAwareTasDomain: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Kueue ClusterQueue GPU cohort preemption policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Kueue policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Kueue policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Kueue directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(`Invalid Kueue directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const clusterQueueCohort = kv['clusterQueueCohort'] ?? '';
    const reclaimRaw = kv['reclaimWithinCohort'] ?? '';
    const borrowPct = Number(kv['maxBorrowingLimitPct'] ?? NaN);
    const gangWaitSec = Number(kv['waitForPodsReadyTimeoutSec'] ?? NaN);
    const fairWeight = Number(kv['fairSharingWeight'] ?? NaN);
    const tasRaw = kv['requireTopologyAwareTasDomain'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(clusterQueueCohort) ||
      !ALLOWED_RECLAIM.has(reclaimRaw) ||
      !Number.isInteger(borrowPct) ||
      borrowPct < 0 ||
      borrowPct > 100 ||
      !Number.isInteger(gangWaitSec) ||
      gangWaitSec < 30 ||
      gangWaitSec > 3600 ||
      !Number.isInteger(fairWeight) ||
      fairWeight < 1 ||
      fairWeight > 1000 ||
      (tasRaw !== 'true' && tasRaw !== 'false')
    ) {
      return invalidBase(
        'Kueue policy requires valid clusterQueueCohort, reclaimWithinCohort (Any|LowerPriority|Never), maxBorrowingLimitPct [0..100], waitForPodsReadyTimeoutSec [30..3600], fairSharingWeight [1..1000], and boolean requireTopologyAwareTasDomain.',
        clusterQueueCohort,
      );
    }

    const reclaimWithinCohort = reclaimRaw as KueueClusterQueueInspectResult['reclaimWithinCohort'];
    const requireTopologyAwareTasDomain = tasRaw === 'true';

    if (
      reclaimWithinCohort === 'Never' ||
      !requireTopologyAwareTasDomain ||
      borrowPct > 85 ||
      gangWaitSec > 1200
    ) {
      return {
        valid: true,
        posture: 'unbounded-borrowing-starvation-or-missing-tas-gang-deadlock-risk',
        clusterQueueCohort,
        reclaimWithinCohort,
        maxBorrowingLimitPct: borrowPct,
        waitForPodsReadyTimeoutSec: gangWaitSec,
        fairSharingWeight: fairWeight,
        requireTopologyAwareTasDomain,
      };
    }

    if (borrowPct > 55 || gangWaitSec > 600) {
      return {
        valid: true,
        posture: 'high-cohort-borrowing-or-gang-wait-timeout-watch',
        clusterQueueCohort,
        reclaimWithinCohort,
        maxBorrowingLimitPct: borrowPct,
        waitForPodsReadyTimeoutSec: gangWaitSec,
        fairSharingWeight: fairWeight,
        requireTopologyAwareTasDomain,
      };
    }

    return {
      valid: true,
      posture: 'kueue-tas-gang-fairshare-bounded-borrowing-hardened',
      clusterQueueCohort,
      reclaimWithinCohort,
      maxBorrowingLimitPct: borrowPct,
      waitForPodsReadyTimeoutSec: gangWaitSec,
      fairSharingWeight: fairWeight,
      requireTopologyAwareTasDomain,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface KueueClusterQueueGpuCohortPreemptionPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly KueueClusterQueuePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((kueueSpec: string, analysis: KueueClusterQueueInspectResult) => void)
      | undefined;
  }

  const DEFAULT_KUEUE_SPEC =
    'clusterQueueCohort=kueue-h200-training-prod; reclaimWithinCohort=LowerPriority; maxBorrowingLimitPct=40; waitForPodsReadyTimeoutSec=300; fairSharingWeight=100; requireTopologyAwareTasDomain=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_KUEUE_SPEC),
    presets = DEFAULT_KUEUE_CLUSTER_QUEUE_GPU_COHORT_PREEMPTION_PRESETS,
    placeholder = DEFAULT_KUEUE_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: KueueClusterQueueGpuCohortPreemptionPolicyInputProps = $props();

  const analysis = $derived(inspectKueueClusterQueueGpuCohortPreemptionPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectKueueClusterQueueGpuCohortPreemptionPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: KueueClusterQueueGpuCohortPreemptionPosture): string {
    if (p === 'kueue-tas-gang-fairshare-bounded-borrowing-hardened') return 'bg-success/15 text-success';
    if (p === 'high-cohort-borrowing-or-gang-wait-timeout-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: KueueClusterQueueGpuCohortPreemptionPosture): string {
    if (p === 'kueue-tas-gang-fairshare-bounded-borrowing-hardened') return 'KUEUE GPU COHORT HARDENED';
    if (p === 'high-cohort-borrowing-or-gang-wait-timeout-watch') return 'BORROW / GANG WAIT WATCH';
    if (p === 'unbounded-borrowing-starvation-or-missing-tas-gang-deadlock-risk') return 'STARVATION / DEADLOCK RISK';
    return 'INVALID KUEUE SPEC';
  }
</script>

<div
  class={cn('svadmin-kueue-gpu-cohort-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="KueueClusterQueueGpuCohortPreemptionPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-kueue-gpu-cohort-input-field"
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
      data-testid="svadmin-kueue-gpu-cohort-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Kueue ClusterQueue presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.kueueSpec)}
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
      cohort={analysis.clusterQueueCohort} · reclaim={analysis.reclaimWithinCohort} · borrow={analysis.maxBorrowingLimitPct}% · gangReady={analysis.waitForPodsReadyTimeoutSec}s
    </p>
  {/if}
</div>
