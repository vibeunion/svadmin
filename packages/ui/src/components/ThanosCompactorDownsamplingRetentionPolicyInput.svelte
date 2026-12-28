<script module lang="ts">
  export type ThanosCompactorDownsamplingRetentionPosture =
    | 'tiered-downsample-vertical-dedup-hardened'
    | 'extended-raw-retention-or-high-concurrency-watch'
    | 'unbounded-raw-blocks-or-dedup-disabled-risk'
    | 'invalid';

  export interface ThanosCompactorDownsamplingRetentionPresetOption {
    readonly label: string;
    readonly thanosSpec: string;
  }

  export interface ThanosCompactorDownsamplingRetentionInspectResult {
    readonly valid: boolean;
    readonly posture: ThanosCompactorDownsamplingRetentionPosture;
    readonly objstoreBucket: string;
    readonly retentionRawDays: number;
    readonly retention5mDays: number;
    readonly retention1hDays: number;
    readonly compactionConcurrency: number;
    readonly verticalCompactionDeduplication: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_THANOS_COMPACTOR_DOWNSAMPLING_RETENTION_PRESETS: readonly ThanosCompactorDownsamplingRetentionPresetOption[] =
    [
      {
        label: 'Hardened Tiered Retention (14d Raw / 90d 5m / 365d 1h + Vertical HA Dedup)',
        thanosSpec:
          'objstoreBucket=s3://thanos-metrics-prod; retentionRawDays=14; retention5mDays=90; retention1hDays=365; compactionConcurrency=4; verticalCompactionDeduplication=true',
      },
      {
        label: 'Extended 45d Raw Blocks & 10-Worker Compaction Watch',
        thanosSpec:
          'objstoreBucket=s3://thanos-observability-warm; retentionRawDays=45; retention5mDays=180; retention1hDays=730; compactionConcurrency=10; verticalCompactionDeduplication=true',
      },
      {
        label: 'Inverted Tier / 180d Raw Block Explosion & Disabled Vertical Dedup Risk',
        thanosSpec:
          'objstoreBucket=s3://legacy-prometheus-dump; retentionRawDays=180; retention5mDays=90; retention1hDays=365; compactionConcurrency=1; verticalCompactionDeduplication=false',
      },
    ];

  export function inspectThanosCompactorDownsamplingRetentionPolicySpec(
    raw: string | null | undefined,
  ): ThanosCompactorDownsamplingRetentionInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      objstoreBucket = '',
    ): ThanosCompactorDownsamplingRetentionInspectResult => ({
      valid: false,
      posture: 'invalid',
      objstoreBucket,
      retentionRawDays: 0,
      retention5mDays: 0,
      retention1hDays: 0,
      compactionConcurrency: 0,
      verticalCompactionDeduplication: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Thanos Compactor downsampling retention policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'Thanos Compactor downsampling retention policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Thanos Compactor downsampling retention policy spec.`,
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
        return invalidBase(`Malformed Thanos directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,42}$/u.test(key) || !val) {
        return invalidBase(`Invalid Thanos directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const objstoreBucket = kv['objstoreBucket'] ?? '';
    const retentionRawDays = Number(kv['retentionRawDays'] ?? NaN);
    const retention5mDays = Number(kv['retention5mDays'] ?? NaN);
    const retention1hDays = Number(kv['retention1hDays'] ?? NaN);
    const compactionConcurrency = Number(kv['compactionConcurrency'] ?? NaN);
    const verticalDedupRaw = kv['verticalCompactionDeduplication'] ?? '';

    if (
      !/^(?:s3|gcs|azblob|cos|oss):\/\/[a-z0-9](?:[a-z0-9._/-]{1,124}[a-z0-9])?$/u.test(
        objstoreBucket,
      ) ||
      !Number.isInteger(retentionRawDays) ||
      retentionRawDays < 1 ||
      retentionRawDays > 3650 ||
      !Number.isInteger(retention5mDays) ||
      retention5mDays < 1 ||
      retention5mDays > 3650 ||
      !Number.isInteger(retention1hDays) ||
      retention1hDays < 1 ||
      retention1hDays > 3650 ||
      !Number.isInteger(compactionConcurrency) ||
      compactionConcurrency < 1 ||
      compactionConcurrency > 32 ||
      (verticalDedupRaw !== 'true' && verticalDedupRaw !== 'false')
    ) {
      return invalidBase(
        'Thanos spec requires objstoreBucket (s3|gcs|azblob|cos|oss://...), retentionRawDays/retention5mDays/retention1hDays (1..3650), compactionConcurrency (1..32), and verticalCompactionDeduplication=true|false.',
        objstoreBucket,
      );
    }

    const verticalCompactionDeduplication = verticalDedupRaw === 'true';

    if (
      !verticalCompactionDeduplication ||
      retentionRawDays > retention5mDays ||
      retention5mDays > retention1hDays ||
      retentionRawDays > 60 ||
      compactionConcurrency < 2 ||
      compactionConcurrency > 12
    ) {
      return {
        valid: true,
        posture: 'unbounded-raw-blocks-or-dedup-disabled-risk',
        objstoreBucket,
        retentionRawDays,
        retention5mDays,
        retention1hDays,
        compactionConcurrency,
        verticalCompactionDeduplication,
      };
    }

    if (retentionRawDays > 30 || compactionConcurrency > 8) {
      return {
        valid: true,
        posture: 'extended-raw-retention-or-high-concurrency-watch',
        objstoreBucket,
        retentionRawDays,
        retention5mDays,
        retention1hDays,
        compactionConcurrency,
        verticalCompactionDeduplication,
      };
    }

    return {
      valid: true,
      posture: 'tiered-downsample-vertical-dedup-hardened',
      objstoreBucket,
      retentionRawDays,
      retention5mDays,
      retention1hDays,
      compactionConcurrency,
      verticalCompactionDeduplication,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface ThanosCompactorDownsamplingRetentionPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly ThanosCompactorDownsamplingRetentionPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((thanosSpec: string, analysis: ThanosCompactorDownsamplingRetentionInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'objstoreBucket=s3://thanos-metrics-prod; retentionRawDays=14; retention5mDays=90; retention1hDays=365; compactionConcurrency=4; verticalCompactionDeduplication=true',
    ),
    presets = DEFAULT_THANOS_COMPACTOR_DOWNSAMPLING_RETENTION_PRESETS,
    placeholder = 'objstoreBucket=s3://thanos-metrics-prod; retentionRawDays=14; retention5mDays=90; retention1hDays=365; compactionConcurrency=4; verticalCompactionDeduplication=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: ThanosCompactorDownsamplingRetentionPolicyInputProps = $props();

  const analysis = $derived(inspectThanosCompactorDownsamplingRetentionPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectThanosCompactorDownsamplingRetentionPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: ThanosCompactorDownsamplingRetentionPosture): string {
    if (p === 'tiered-downsample-vertical-dedup-hardened') return 'bg-success/15 text-success';
    if (p === 'extended-raw-retention-or-high-concurrency-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: ThanosCompactorDownsamplingRetentionPosture): string {
    if (p === 'tiered-downsample-vertical-dedup-hardened') return 'THANOS COMPACTOR HARDENED';
    if (p === 'extended-raw-retention-or-high-concurrency-watch') return 'EXTENDED RAW / IO WATCH';
    if (p === 'unbounded-raw-blocks-or-dedup-disabled-risk') return 'BLOCK BACKLOG / DEDUP RISK';
    return 'INVALID THANOS SPEC';
  }
</script>

<div
  class={cn('svadmin-thanos-compactor-downsampling-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="ThanosCompactorDownsamplingRetentionPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-thanos-compactor-downsampling-input-field"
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
      data-testid="svadmin-thanos-compactor-downsampling-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-thanos-compactor-downsampling-meta">
      {#if analysis.valid}
        {analysis.objstoreBucket} · raw={analysis.retentionRawDays}d · 5m={analysis.retention5mDays}d · 1h={analysis.retention1hDays}d · workers={analysis.compactionConcurrency} · verticalDedup={analysis.verticalCompactionDeduplication}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-thanos-compactor-downsampling-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.thanosSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
