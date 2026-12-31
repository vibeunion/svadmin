<script module lang="ts">
  export type AmoroLakehouseSelfOptimizingQuotaPosture =
    | 'layered-self-optimizing-full-rewrite-single-compactor-hardened'
    | 'weekly-full-pass-or-elevated-small-file-trigger-watch'
    | 'full-pass-disabled-dual-compactor-collision-or-short-snapshot-risk'
    | 'invalid';

  export interface AmoroSelfOptimizingPolicyPresetOption {
    readonly label: string;
    readonly amoroSelfOptimizingPolicySpec: string;
  }

  export interface AmoroSelfOptimizingPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: AmoroLakehouseSelfOptimizingQuotaPosture;
    readonly optimizerGroupProfile: string;
    readonly targetFileSizeMb: number;
    readonly minorTriggerSmallFileCount: number;
    readonly fullOptimizingScheduleMode: 'daily-offpeak' | 'weekly' | 'disabled-dangling-deletes';
    readonly snapshotKeepHours: number;
    readonly externalConcurrentCompactorDisabled: boolean;
    readonly optimizerFailoverMaxRetries: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_FULL_MODES = new Set([
    'daily-offpeak',
    'weekly',
    'disabled-dangling-deletes',
  ]);

  export const DEFAULT_AMORO_LAKEHOUSE_SELF_OPTIMIZING_QUOTA_PRESETS: readonly AmoroSelfOptimizingPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Amoro 0.9+ Layered Self-Optimizing (128MB Target + Minor@12 + Daily Full Delete-Cleanup + 72h Flink Snapshot Guard)',
        amoroSelfOptimizingPolicySpec:
          'optimizerGroupProfile=amoro-flink-iceberg-prod; targetFileSizeMb=128; minorTriggerSmallFileCount=12; fullOptimizingScheduleMode=daily-offpeak; snapshotKeepHours=72; externalConcurrentCompactorDisabled=true; optimizerFailoverMaxRetries=4',
      },
      {
        label:
          'Weekly Full Rewrite & 36-File Minor Trigger Batch Lakehouse Watch',
        amoroSelfOptimizingPolicySpec:
          'optimizerGroupProfile=amoro-spark-warehouse-staging; targetFileSizeMb=256; minorTriggerSmallFileCount=36; fullOptimizingScheduleMode=weekly; snapshotKeepHours=24; externalConcurrentCompactorDisabled=true; optimizerFailoverMaxRetries=4',
      },
      {
        label:
          'Disabled Full Pass (Dangling Position-Deletes), Dual-Compactor OCC Collision & 2h Snapshot Expiry Risk',
        amoroSelfOptimizingPolicySpec:
          'optimizerGroupProfile=amoro-unmanaged-unsafe; targetFileSizeMb=512; minorTriggerSmallFileCount=120; fullOptimizingScheduleMode=disabled-dangling-deletes; snapshotKeepHours=2; externalConcurrentCompactorDisabled=false; optimizerFailoverMaxRetries=1',
      },
    ];

  export function inspectAmoroLakehouseSelfOptimizingQuotaPolicySpec(
    raw: string | null | undefined,
  ): AmoroSelfOptimizingPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      optimizerGroupProfile = '',
    ): AmoroSelfOptimizingPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      optimizerGroupProfile,
      targetFileSizeMb: 128,
      minorTriggerSmallFileCount: 12,
      fullOptimizingScheduleMode: 'daily-offpeak',
      snapshotKeepHours: 72,
      externalConcurrentCompactorDisabled: true,
      optimizerFailoverMaxRetries: 4,
      error,
    });

    if (!trimmed) {
      return invalidBase('Apache Amoro self-optimizing lakehouse policy spec is required.');
    }
    if (trimmed.length > 2048 || /[\r\n]/u.test(trimmed)) {
      return invalidBase('Apache Amoro policy spec must be a single line <= 2048 chars.');
    }
    const lower = trimmed.toLowerCase();
    for (const bad of FORBIDDEN_TOKENS) {
      if (lower.includes(bad)) {
        return invalidBase(`Forbidden prototype keyword "${bad}" in Apache Amoro policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const part of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = part.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed directive "${part}"; expected key=value.`);
      }
      const k = part.slice(0, eq).trim();
      const v = part.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,56}$/u.test(k) || !v) {
        return invalidBase(`Invalid directive key "${k}".`);
      }
      kv[k] = v;
    }

    const optimizerGroupProfile = kv['optimizerGroupProfile'] ?? '';
    if (!/^[a-z0-9][a-z0-9._-]{2,63}$/u.test(optimizerGroupProfile)) {
      return invalidBase('optimizerGroupProfile must be a lowercase slug (3..64 chars).');
    }

    const fullMode = kv['fullOptimizingScheduleMode'] ?? '';
    if (!ALLOWED_FULL_MODES.has(fullMode)) {
      return invalidBase(
        'fullOptimizingScheduleMode must be daily-offpeak, weekly, or disabled-dangling-deletes.',
        optimizerGroupProfile,
      );
    }

    const targetMb = Number(kv['targetFileSizeMb']);
    const minorFiles = Number(kv['minorTriggerSmallFileCount']);
    const keepHours = Number(kv['snapshotKeepHours']);
    const retries = Number(kv['optimizerFailoverMaxRetries']);
    if (
      !Number.isInteger(targetMb) ||
      targetMb < 32 ||
      targetMb > 1024 ||
      !Number.isInteger(minorFiles) ||
      minorFiles < 4 ||
      minorFiles > 200 ||
      !Number.isInteger(keepHours) ||
      keepHours < 1 ||
      keepHours > 720 ||
      !Number.isInteger(retries) ||
      retries < 1 ||
      retries > 10
    ) {
      return invalidBase(
        'targetFileSizeMb (32..1024), minorTriggerSmallFileCount (4..200), snapshotKeepHours (1..720), and optimizerFailoverMaxRetries (1..10) must be integers.',
        optimizerGroupProfile,
      );
    }

    const extDisabledRaw = kv['externalConcurrentCompactorDisabled'];
    if (extDisabledRaw !== 'true' && extDisabledRaw !== 'false') {
      return invalidBase(
        'externalConcurrentCompactorDisabled must be true or false.',
        optimizerGroupProfile,
      );
    }
    const extDisabled = extDisabledRaw === 'true';

    let posture: AmoroLakehouseSelfOptimizingQuotaPosture =
      'layered-self-optimizing-full-rewrite-single-compactor-hardened';
    if (
      fullMode === 'disabled-dangling-deletes' ||
      !extDisabled ||
      keepHours < 12 ||
      minorFiles >= 80 ||
      retries < 2
    ) {
      posture = 'full-pass-disabled-dual-compactor-collision-or-short-snapshot-risk';
    } else if (fullMode === 'weekly' || minorFiles > 24 || keepHours < 48) {
      posture = 'weekly-full-pass-or-elevated-small-file-trigger-watch';
    }

    return {
      valid: true,
      posture,
      optimizerGroupProfile,
      targetFileSizeMb: targetMb,
      minorTriggerSmallFileCount: minorFiles,
      fullOptimizingScheduleMode:
        fullMode as AmoroSelfOptimizingPolicyInspectResult['fullOptimizingScheduleMode'],
      snapshotKeepHours: keepHours,
      externalConcurrentCompactorDisabled: extDisabled,
      optimizerFailoverMaxRetries: retries,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface AmoroLakehouseSelfOptimizingQuotaPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly AmoroSelfOptimizingPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          amoroSelfOptimizingPolicySpec: string,
          analysis: AmoroSelfOptimizingPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_AMORO_SPEC =
    'optimizerGroupProfile=amoro-flink-iceberg-prod; targetFileSizeMb=128; minorTriggerSmallFileCount=12; fullOptimizingScheduleMode=daily-offpeak; snapshotKeepHours=72; externalConcurrentCompactorDisabled=true; optimizerFailoverMaxRetries=4';

  let {
    id,
    name,
    value = $bindable(DEFAULT_AMORO_SPEC),
    presets = DEFAULT_AMORO_LAKEHOUSE_SELF_OPTIMIZING_QUOTA_PRESETS,
    placeholder = DEFAULT_AMORO_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: AmoroLakehouseSelfOptimizingQuotaPolicyInputProps = $props();

  const analysis = $derived(inspectAmoroLakehouseSelfOptimizingQuotaPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectAmoroLakehouseSelfOptimizingQuotaPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: AmoroLakehouseSelfOptimizingQuotaPosture): string {
    if (p === 'layered-self-optimizing-full-rewrite-single-compactor-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'weekly-full-pass-or-elevated-small-file-trigger-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AmoroLakehouseSelfOptimizingQuotaPosture): string {
    if (p === 'layered-self-optimizing-full-rewrite-single-compactor-hardened') {
      return 'AMORO OPTIMIZER HARDENED';
    }
    if (p === 'weekly-full-pass-or-elevated-small-file-trigger-watch') {
      return 'WEEKLY FULL / TRIGGER WATCH';
    }
    if (p === 'full-pass-disabled-dual-compactor-collision-or-short-snapshot-risk') {
      return 'DANGLING DELETE / OCC RISK';
    }
    return 'INVALID AMORO POLICY';
  }
</script>

<div
  class={cn('svadmin-amoro-self-optimizing-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="AmoroLakehouseSelfOptimizingQuotaPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-amoro-self-optimizing-policy-input-field"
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
      data-testid="svadmin-amoro-self-optimizing-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Apache Amoro self-optimizing policy presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.amoroSelfOptimizingPolicySpec)}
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
      group={analysis.optimizerGroupProfile} · target={analysis.targetFileSizeMb}MB · minor={analysis.minorTriggerSmallFileCount} · full={analysis.fullOptimizingScheduleMode} · keep={analysis.snapshotKeepHours}h
    </p>
  {/if}
</div>
