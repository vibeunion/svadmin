<script module lang="ts">
  export type PaimonDeletionVectorLookupChangelogPosture =
    | 'paimon-dv-lookup-bounded-lsm-compaction-hardened'
    | 'elevated-sorted-run-stop-trigger-or-mor-latency-watch'
    | 'unbounded-stop-trigger-infinite-lookup-disk-or-changelog-conflict-risk'
    | 'invalid';

  export interface PaimonDeletionVectorPolicyPresetOption {
    readonly label: string;
    readonly paimonPolicySpec: string;
  }

  export interface PaimonDeletionVectorPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: PaimonDeletionVectorLookupChangelogPosture;
    readonly tableProfile: string;
    readonly deletionVectorsEnabled: boolean;
    readonly mergeEngine: 'deduplicate' | 'partial-update' | 'aggregation' | 'first-row';
    readonly changelogProducer: 'none' | 'input' | 'lookup' | 'full-compaction';
    readonly fullCompactionDeltaCommits: number;
    readonly numSortedRunCompactionTrigger: number;
    readonly numSortedRunStopTrigger: number;
    readonly lookupCacheMaxMemoryMb: number;
    readonly lookupCacheDiskBounded: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_MERGE_ENGINES = new Set([
    'deduplicate',
    'partial-update',
    'aggregation',
    'first-row',
  ]);
  const ALLOWED_CHANGELOG_PRODUCERS = new Set([
    'none',
    'input',
    'lookup',
    'full-compaction',
  ]);

  export const DEFAULT_PAIMON_DELETION_VECTOR_LOOKUP_CHANGELOG_PRESETS: readonly PaimonDeletionVectorPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Apache Paimon v1.3/v2.1 (MOW Deletion Vectors + Lookup Changelog + Bounded 5/10 LSM Runs + Disk-Capped Cache)',
        paimonPolicySpec:
          'tableProfile=paimon-orders-rt-prod; deletionVectorsEnabled=true; mergeEngine=deduplicate; changelogProducer=lookup; fullCompactionDeltaCommits=0; numSortedRunCompactionTrigger=5; numSortedRunStopTrigger=10; lookupCacheMaxMemoryMb=512; lookupCacheDiskBounded=true',
      },
      {
        label:
          'Merge-on-Read Without Deletion Vectors & Elevated 24 Sorted-Run Backpressure Watch',
        paimonPolicySpec:
          'tableProfile=paimon-events-stage; deletionVectorsEnabled=false; mergeEngine=partial-update; changelogProducer=input; fullCompactionDeltaCommits=0; numSortedRunCompactionTrigger=6; numSortedRunStopTrigger=24; lookupCacheMaxMemoryMb=2560; lookupCacheDiskBounded=true',
      },
      {
        label:
          'Unbounded INT_MAX Stop-Trigger, Infinite Lookup Disk Cache & Lookup+FullCompaction Conflict Risk',
        paimonPolicySpec:
          'tableProfile=paimon-legacy-unbounded; deletionVectorsEnabled=true; mergeEngine=partial-update; changelogProducer=lookup; fullCompactionDeltaCommits=10; numSortedRunCompactionTrigger=5; numSortedRunStopTrigger=2147483647; lookupCacheMaxMemoryMb=1024; lookupCacheDiskBounded=false',
      },
    ];

  export function inspectPaimonDeletionVectorLookupChangelogPolicySpec(
    raw: string | null | undefined,
  ): PaimonDeletionVectorPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      tableProfile = '',
    ): PaimonDeletionVectorPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      tableProfile,
      deletionVectorsEnabled: true,
      mergeEngine: 'deduplicate',
      changelogProducer: 'lookup',
      fullCompactionDeltaCommits: 0,
      numSortedRunCompactionTrigger: 5,
      numSortedRunStopTrigger: 10,
      lookupCacheMaxMemoryMb: 512,
      lookupCacheDiskBounded: true,
      error,
    });
    if (!trimmed) {
      return invalidBase(
        'Apache Paimon Deletion Vectors & Lookup Changelog policy spec cannot be empty.',
      );
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'Apache Paimon policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Apache Paimon policy spec.`,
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
          `Malformed Apache Paimon directive "${clause}"; expected key=value.`,
        );
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(
          `Invalid Apache Paimon directive key or empty value in "${clause}".`,
        );
      }
      kv[key] = val;
    }

    const tableProfile = kv['tableProfile'] ?? '';
    const dvRaw = kv['deletionVectorsEnabled'] ?? '';
    const mergeRaw = kv['mergeEngine'] ?? '';
    const changelogRaw = kv['changelogProducer'] ?? '';
    const fullCompactionDeltaCommits = Number(
      kv['fullCompactionDeltaCommits'] ?? NaN,
    );
    const numSortedRunCompactionTrigger = Number(
      kv['numSortedRunCompactionTrigger'] ?? NaN,
    );
    const numSortedRunStopTrigger = Number(
      kv['numSortedRunStopTrigger'] ?? NaN,
    );
    const lookupCacheMaxMemoryMb = Number(kv['lookupCacheMaxMemoryMb'] ?? NaN);
    const diskBoundedRaw = kv['lookupCacheDiskBounded'] ?? '';

    const validStopTrigger =
      Number.isInteger(numSortedRunStopTrigger) &&
      ((numSortedRunStopTrigger >= 4 && numSortedRunStopTrigger <= 64) ||
        numSortedRunStopTrigger === 2147483647);

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(tableProfile) ||
      (dvRaw !== 'true' && dvRaw !== 'false') ||
      !ALLOWED_MERGE_ENGINES.has(mergeRaw) ||
      !ALLOWED_CHANGELOG_PRODUCERS.has(changelogRaw) ||
      !Number.isInteger(fullCompactionDeltaCommits) ||
      fullCompactionDeltaCommits < 0 ||
      fullCompactionDeltaCommits > 1000 ||
      !Number.isInteger(numSortedRunCompactionTrigger) ||
      numSortedRunCompactionTrigger < 2 ||
      numSortedRunCompactionTrigger > 32 ||
      !validStopTrigger ||
      !Number.isInteger(lookupCacheMaxMemoryMb) ||
      lookupCacheMaxMemoryMb < 64 ||
      lookupCacheMaxMemoryMb > 8192 ||
      (diskBoundedRaw !== 'true' && diskBoundedRaw !== 'false')
    ) {
      return invalidBase(
        'Apache Paimon policy requires valid tableProfile, deletionVectorsEnabled, mergeEngine, changelogProducer, fullCompactionDeltaCommits [0..1000], numSortedRunCompactionTrigger [2..32], numSortedRunStopTrigger ([4..64] or 2147483647), lookupCacheMaxMemoryMb [64..8192], and boolean lookupCacheDiskBounded.',
        tableProfile,
      );
    }

    const deletionVectorsEnabled = dvRaw === 'true';
    const mergeEngine =
      mergeRaw as PaimonDeletionVectorPolicyInspectResult['mergeEngine'];
    const changelogProducer =
      changelogRaw as PaimonDeletionVectorPolicyInspectResult['changelogProducer'];
    const lookupCacheDiskBounded = diskBoundedRaw === 'true';

    if (
      numSortedRunStopTrigger >= 2147483647 ||
      numSortedRunStopTrigger <= numSortedRunCompactionTrigger ||
      !lookupCacheDiskBounded ||
      (changelogProducer === 'lookup' && fullCompactionDeltaCommits > 0)
    ) {
      return {
        valid: true,
        posture:
          'unbounded-stop-trigger-infinite-lookup-disk-or-changelog-conflict-risk',
        tableProfile,
        deletionVectorsEnabled,
        mergeEngine,
        changelogProducer,
        fullCompactionDeltaCommits,
        numSortedRunCompactionTrigger,
        numSortedRunStopTrigger,
        lookupCacheMaxMemoryMb,
        lookupCacheDiskBounded,
      };
    }

    if (
      !deletionVectorsEnabled ||
      numSortedRunStopTrigger > 16 ||
      numSortedRunStopTrigger < numSortedRunCompactionTrigger + 2 ||
      lookupCacheMaxMemoryMb > 2048
    ) {
      return {
        valid: true,
        posture: 'elevated-sorted-run-stop-trigger-or-mor-latency-watch',
        tableProfile,
        deletionVectorsEnabled,
        mergeEngine,
        changelogProducer,
        fullCompactionDeltaCommits,
        numSortedRunCompactionTrigger,
        numSortedRunStopTrigger,
        lookupCacheMaxMemoryMb,
        lookupCacheDiskBounded,
      };
    }

    return {
      valid: true,
      posture: 'paimon-dv-lookup-bounded-lsm-compaction-hardened',
      tableProfile,
      deletionVectorsEnabled,
      mergeEngine,
      changelogProducer,
      fullCompactionDeltaCommits,
      numSortedRunCompactionTrigger,
      numSortedRunStopTrigger,
      lookupCacheMaxMemoryMb,
      lookupCacheDiskBounded,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface PaimonDeletionVectorLookupChangelogPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly PaimonDeletionVectorPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          paimonPolicySpec: string,
          analysis: PaimonDeletionVectorPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_PAIMON_SPEC =
    'tableProfile=paimon-orders-rt-prod; deletionVectorsEnabled=true; mergeEngine=deduplicate; changelogProducer=lookup; fullCompactionDeltaCommits=0; numSortedRunCompactionTrigger=5; numSortedRunStopTrigger=10; lookupCacheMaxMemoryMb=512; lookupCacheDiskBounded=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_PAIMON_SPEC),
    presets = DEFAULT_PAIMON_DELETION_VECTOR_LOOKUP_CHANGELOG_PRESETS,
    placeholder = DEFAULT_PAIMON_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: PaimonDeletionVectorLookupChangelogPolicyInputProps = $props();

  const analysis = $derived(
    inspectPaimonDeletionVectorLookupChangelogPolicySpec(value),
  );
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(
      nextRaw,
      inspectPaimonDeletionVectorLookupChangelogPolicySpec(nextRaw),
    );
  }

  function postureBadgeClass(
    p: PaimonDeletionVectorLookupChangelogPosture,
  ): string {
    if (p === 'paimon-dv-lookup-bounded-lsm-compaction-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'elevated-sorted-run-stop-trigger-or-mor-latency-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(
    p: PaimonDeletionVectorLookupChangelogPosture,
  ): string {
    if (p === 'paimon-dv-lookup-bounded-lsm-compaction-hardened') {
      return 'PAIMON DV + LSM HARDENED';
    }
    if (p === 'elevated-sorted-run-stop-trigger-or-mor-latency-watch') {
      return 'MOR / LSM RUNS WATCH';
    }
    if (
      p ===
      'unbounded-stop-trigger-infinite-lookup-disk-or-changelog-conflict-risk'
    ) {
      return 'LSM OOM / CHANGELOG RISK';
    }
    return 'INVALID PAIMON SPEC';
  }
</script>

<div
  class={cn('svadmin-paimon-dv-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="PaimonDeletionVectorLookupChangelogPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-paimon-dv-policy-input-field"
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
      data-testid="svadmin-paimon-dv-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Apache Paimon policy presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.paimonPolicySpec)}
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
      table={analysis.tableProfile} · dv={analysis.deletionVectorsEnabled} · merge={analysis.mergeEngine} · runs={analysis.numSortedRunCompactionTrigger}/{analysis.numSortedRunStopTrigger}
    </p>
  {/if}
</div>
