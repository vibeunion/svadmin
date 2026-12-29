<script module lang="ts">
  export type CockroachdbMultiRegionSurvivalGoalPosture =
    | 'region-survival-domicile-closedts-hardened'
    | 'zone-survival-or-wide-closedts-watch'
    | 'quorum-loss-under-region-failure-or-domicile-leak-risk'
    | 'invalid';

  export interface CockroachdbMultiRegionSurvivalGoalPresetOption {
    readonly label: string;
    readonly cockroachdbSpec: string;
  }

  export interface CockroachdbMultiRegionSurvivalGoalInspectResult {
    readonly valid: boolean;
    readonly posture: CockroachdbMultiRegionSurvivalGoalPosture;
    readonly databaseName: string;
    readonly survivalGoal: 'region' | 'zone';
    readonly numRegions: number;
    readonly replicationFactor: 3 | 5 | 7;
    readonly closedTimestampTargetMs: number;
    readonly followerReadStalenessSec: number;
    readonly requireSuperRegionDataDomicile: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_SURVIVAL = new Set(['region', 'zone']);
  const ALLOWED_RF = new Set([3, 5, 7]);

  export const DEFAULT_COCKROACHDB_MULTI_REGION_SURVIVAL_GOAL_PRESETS: readonly CockroachdbMultiRegionSurvivalGoalPresetOption[] =
    [
      {
        label: 'Hardened Multi-Region (REGION Survival + 3 Regions + RF=5 + 3000ms Closed-TS + Super-Region Domicile)',
        cockroachdbSpec:
          'databaseName=ledger_global_prod; survivalGoal=region; numRegions=3; replicationFactor=5; closedTimestampTargetMs=3000; followerReadStalenessSec=5; requireSuperRegionDataDomicile=true',
      },
      {
        label: 'ZONE Survival & 8s Closed-Timestamp Watch',
        cockroachdbSpec:
          'databaseName=catalog_regional_stage; survivalGoal=zone; numRegions=3; replicationFactor=3; closedTimestampTargetMs=8000; followerReadStalenessSec=20; requireSuperRegionDataDomicile=true',
      },
      {
        label: 'Under-Replicated REGION Survival (RF=3 / 2 Regions) & Unpinned Super-Region Risk',
        cockroachdbSpec:
          'databaseName=payments_unpinned_legacy; survivalGoal=region; numRegions=2; replicationFactor=3; closedTimestampTargetMs=30000; followerReadStalenessSec=60; requireSuperRegionDataDomicile=false',
      },
    ];

  export function inspectCockroachdbMultiRegionSurvivalGoalPolicySpec(
    raw: string | null | undefined,
  ): CockroachdbMultiRegionSurvivalGoalInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      databaseName = '',
    ): CockroachdbMultiRegionSurvivalGoalInspectResult => ({
      valid: false,
      posture: 'invalid',
      databaseName,
      survivalGoal: 'region',
      numRegions: 0,
      replicationFactor: 5,
      closedTimestampTargetMs: 0,
      followerReadStalenessSec: 0,
      requireSuperRegionDataDomicile: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('CockroachDB multi-region survival-goal policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'CockroachDB multi-region survival-goal policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in CockroachDB survival-goal policy spec.`,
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
        return invalidBase(`Malformed CockroachDB directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid CockroachDB directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const databaseName = kv['databaseName'] ?? '';
    const survivalGoalRaw = kv['survivalGoal'] ?? '';
    const numRegions = Number(kv['numRegions'] ?? NaN);
    const replicationFactor = Number(kv['replicationFactor'] ?? NaN);
    const closedTimestampTargetMs = Number(kv['closedTimestampTargetMs'] ?? NaN);
    const followerReadStalenessSec = Number(kv['followerReadStalenessSec'] ?? NaN);
    const domicileRaw = kv['requireSuperRegionDataDomicile'] ?? '';

    if (
      !/^[a-z][a-z0-9_]{1,62}$/u.test(databaseName) ||
      !ALLOWED_SURVIVAL.has(survivalGoalRaw) ||
      !Number.isInteger(numRegions) ||
      numRegions < 1 ||
      numRegions > 15 ||
      !ALLOWED_RF.has(replicationFactor) ||
      !Number.isInteger(closedTimestampTargetMs) ||
      closedTimestampTargetMs < 500 ||
      closedTimestampTargetMs > 60000 ||
      !Number.isInteger(followerReadStalenessSec) ||
      followerReadStalenessSec < 1 ||
      followerReadStalenessSec > 300 ||
      (domicileRaw !== 'true' && domicileRaw !== 'false')
    ) {
      return invalidBase(
        'CockroachDB spec requires databaseName, survivalGoal=region|zone, numRegions (1..15), replicationFactor=3|5|7, closedTimestampTargetMs (500..60000), followerReadStalenessSec (1..300), and requireSuperRegionDataDomicile=true|false.',
        databaseName,
      );
    }

    const survivalGoal = survivalGoalRaw as 'region' | 'zone';
    const rf = replicationFactor as 3 | 5 | 7;
    const requireSuperRegionDataDomicile = domicileRaw === 'true';

    if (
      !requireSuperRegionDataDomicile ||
      (survivalGoal === 'region' && (numRegions < 3 || rf < 5)) ||
      closedTimestampTargetMs > 20000
    ) {
      return {
        valid: true,
        posture: 'quorum-loss-under-region-failure-or-domicile-leak-risk',
        databaseName,
        survivalGoal,
        numRegions,
        replicationFactor: rf,
        closedTimestampTargetMs,
        followerReadStalenessSec,
        requireSuperRegionDataDomicile,
      };
    }

    if (
      survivalGoal === 'zone' ||
      closedTimestampTargetMs > 5000 ||
      followerReadStalenessSec > 15
    ) {
      return {
        valid: true,
        posture: 'zone-survival-or-wide-closedts-watch',
        databaseName,
        survivalGoal,
        numRegions,
        replicationFactor: rf,
        closedTimestampTargetMs,
        followerReadStalenessSec,
        requireSuperRegionDataDomicile,
      };
    }

    return {
      valid: true,
      posture: 'region-survival-domicile-closedts-hardened',
      databaseName,
      survivalGoal,
      numRegions,
      replicationFactor: rf,
      closedTimestampTargetMs,
      followerReadStalenessSec,
      requireSuperRegionDataDomicile,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface CockroachdbMultiRegionSurvivalGoalPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly CockroachdbMultiRegionSurvivalGoalPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          cockroachdbSpec: string,
          analysis: CockroachdbMultiRegionSurvivalGoalInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_CRDB_SPEC =
    'databaseName=ledger_global_prod; survivalGoal=region; numRegions=3; replicationFactor=5; closedTimestampTargetMs=3000; followerReadStalenessSec=5; requireSuperRegionDataDomicile=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_CRDB_SPEC),
    presets = DEFAULT_COCKROACHDB_MULTI_REGION_SURVIVAL_GOAL_PRESETS,
    placeholder = DEFAULT_CRDB_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: CockroachdbMultiRegionSurvivalGoalPolicyInputProps = $props();

  const analysis = $derived(inspectCockroachdbMultiRegionSurvivalGoalPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectCockroachdbMultiRegionSurvivalGoalPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: CockroachdbMultiRegionSurvivalGoalPosture): string {
    if (p === 'region-survival-domicile-closedts-hardened') return 'bg-success/15 text-success';
    if (p === 'zone-survival-or-wide-closedts-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: CockroachdbMultiRegionSurvivalGoalPosture): string {
    if (p === 'region-survival-domicile-closedts-hardened') return 'CRDB SURVIVAL HARDENED';
    if (p === 'zone-survival-or-wide-closedts-watch') return 'ZONE / CLOSED-TS WATCH';
    if (p === 'quorum-loss-under-region-failure-or-domicile-leak-risk') return 'QUORUM / DOMICILE RISK';
    return 'INVALID CRDB SPEC';
  }
</script>

<div
  class={cn('svadmin-cockroachdb-multi-region-survival-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="CockroachdbMultiRegionSurvivalGoalPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-cockroachdb-survival-input-field"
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
      data-testid="svadmin-cockroachdb-survival-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-cockroachdb-survival-meta">
      {#if analysis.valid}
        {analysis.databaseName} · survival={analysis.survivalGoal} · regions={analysis.numRegions} · rf={analysis.replicationFactor} · closedTs={analysis.closedTimestampTargetMs}ms · stale={analysis.followerReadStalenessSec}s
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-cockroachdb-survival-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.cockroachdbSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
