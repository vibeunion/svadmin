<script module lang="ts">
  export type LokiLogStreamCardinalityPosture =
    | 'structured-metadata-bounded-streams-hardened'
    | 'high-stream-cap-or-long-retention-watch'
    | 'stream-explosion-or-unbounded-label-oom-risk'
    | 'invalid';

  export interface LokiLogStreamCardinalityPresetOption {
    readonly label: string;
    readonly lokiSpec: string;
  }

  export interface LokiLogStreamCardinalityInspectResult {
    readonly valid: boolean;
    readonly posture: LokiLogStreamCardinalityPosture;
    readonly tenantId: string;
    readonly maxActiveStreamsPerUser: number;
    readonly ingestionRateMbPerSec: number;
    readonly maxLabelNamesPerSeries: number;
    readonly structuredMetadataEnabled: boolean;
    readonly retentionPeriodDays: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_LOKI_LOG_STREAM_CARDINALITY_PRESETS: readonly LokiLogStreamCardinalityPresetOption[] =
    [
      {
        label: 'Hardened Loki 3.x (Structured Metadata Offload + <=12 Labels + 20k Streams)',
        lokiSpec:
          'tenantId=prod-observability; maxActiveStreamsPerUser=20000; ingestionRateMbPerSec=32; maxLabelNamesPerSeries=12; structuredMetadataEnabled=true; retentionPeriodDays=30',
      },
      {
        label: 'High Stream Cap + 365d Retention Watch',
        lokiSpec:
          'tenantId=audit-archive; maxActiveStreamsPerUser=60000; ingestionRateMbPerSec=64; maxLabelNamesPerSeries=16; structuredMetadataEnabled=true; retentionPeriodDays=365',
      },
      {
        label: 'Disabled Structured Metadata & High-Cardinality Ingester OOM Risk',
        lokiSpec:
          'tenantId=unbounded-debug; maxActiveStreamsPerUser=250000; ingestionRateMbPerSec=256; maxLabelNamesPerSeries=36; structuredMetadataEnabled=false; retentionPeriodDays=90',
      },
    ];

  export function inspectLokiLogStreamCardinalityPolicySpec(
    raw: string | null | undefined,
  ): LokiLogStreamCardinalityInspectResult {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        tenantId: '',
        maxActiveStreamsPerUser: 0,
        ingestionRateMbPerSec: 0,
        maxLabelNamesPerSeries: 0,
        structuredMetadataEnabled: false,
        retentionPeriodDays: 0,
        error: 'Loki log stream cardinality policy spec cannot be empty.',
      };
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        tenantId: '',
        maxActiveStreamsPerUser: 0,
        ingestionRateMbPerSec: 0,
        maxLabelNamesPerSeries: 0,
        structuredMetadataEnabled: false,
        retentionPeriodDays: 0,
        error: 'Loki cardinality policy spec rejects CRLF and >2,048 characters.',
      };
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          tenantId: '',
          maxActiveStreamsPerUser: 0,
          ingestionRateMbPerSec: 0,
          maxLabelNamesPerSeries: 0,
          structuredMetadataEnabled: false,
          retentionPeriodDays: 0,
          error: `Unsafe prototype token "${bad}" rejected in Loki cardinality policy spec.`,
        };
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          tenantId: '',
          maxActiveStreamsPerUser: 0,
          ingestionRateMbPerSec: 0,
          maxLabelNamesPerSeries: 0,
          structuredMetadataEnabled: false,
          retentionPeriodDays: 0,
          error: `Malformed Loki cardinality directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          tenantId: '',
          maxActiveStreamsPerUser: 0,
          ingestionRateMbPerSec: 0,
          maxLabelNamesPerSeries: 0,
          structuredMetadataEnabled: false,
          retentionPeriodDays: 0,
          error: `Invalid Loki cardinality directive key or empty value in "${clause}".`,
        };
      }
      kv[key] = val;
    }

    const tenantId = kv['tenantId'] ?? '';
    const maxStreams = Number(kv['maxActiveStreamsPerUser'] ?? NaN);
    const rateMb = Number(kv['ingestionRateMbPerSec'] ?? NaN);
    const maxLabels = Number(kv['maxLabelNamesPerSeries'] ?? NaN);
    const smRaw = kv['structuredMetadataEnabled'] ?? '';
    const retentionDays = Number(kv['retentionPeriodDays'] ?? NaN);

    if (
      !/^[a-z0-9](?:[a-z0-9_-]{0,62}[a-z0-9])?$/u.test(tenantId) ||
      !Number.isInteger(maxStreams) ||
      maxStreams < 500 ||
      maxStreams > 500_000 ||
      !Number.isFinite(rateMb) ||
      rateMb < 1 ||
      rateMb > 512 ||
      !Number.isInteger(maxLabels) ||
      maxLabels < 4 ||
      maxLabels > 64 ||
      (smRaw !== 'true' && smRaw !== 'false') ||
      !Number.isInteger(retentionDays) ||
      retentionDays < 1 ||
      retentionDays > 730
    ) {
      return {
        valid: false,
        posture: 'invalid',
        tenantId,
        maxActiveStreamsPerUser: 0,
        ingestionRateMbPerSec: 0,
        maxLabelNamesPerSeries: 0,
        structuredMetadataEnabled: false,
        retentionPeriodDays: 0,
        error:
          'Loki cardinality spec requires tenantId, maxActiveStreamsPerUser (500..500000), ingestionRateMbPerSec (1..512), maxLabelNamesPerSeries (4..64), structuredMetadataEnabled=true|false, and retentionPeriodDays (1..730).',
      };
    }

    const structuredMetadataEnabled = smRaw === 'true';

    if (
      maxStreams > 100_000 ||
      maxLabels > 24 ||
      rateMb > 128 ||
      (!structuredMetadataEnabled && maxStreams > 50_000)
    ) {
      return {
        valid: true,
        posture: 'stream-explosion-or-unbounded-label-oom-risk',
        tenantId,
        maxActiveStreamsPerUser: maxStreams,
        ingestionRateMbPerSec: rateMb,
        maxLabelNamesPerSeries: maxLabels,
        structuredMetadataEnabled,
        retentionPeriodDays: retentionDays,
      };
    }

    if (
      !structuredMetadataEnabled ||
      maxStreams > 30_000 ||
      maxLabels > 15 ||
      retentionDays > 180
    ) {
      return {
        valid: true,
        posture: 'high-stream-cap-or-long-retention-watch',
        tenantId,
        maxActiveStreamsPerUser: maxStreams,
        ingestionRateMbPerSec: rateMb,
        maxLabelNamesPerSeries: maxLabels,
        structuredMetadataEnabled,
        retentionPeriodDays: retentionDays,
      };
    }

    return {
      valid: true,
      posture: 'structured-metadata-bounded-streams-hardened',
      tenantId,
      maxActiveStreamsPerUser: maxStreams,
      ingestionRateMbPerSec: rateMb,
      maxLabelNamesPerSeries: maxLabels,
      structuredMetadataEnabled,
      retentionPeriodDays: retentionDays,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface LokiLogStreamCardinalityPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly LokiLogStreamCardinalityPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          lokiSpec: string,
          analysis: LokiLogStreamCardinalityInspectResult,
        ) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'tenantId=prod-observability; maxActiveStreamsPerUser=20000; ingestionRateMbPerSec=32; maxLabelNamesPerSeries=12; structuredMetadataEnabled=true; retentionPeriodDays=30',
    ),
    presets = DEFAULT_LOKI_LOG_STREAM_CARDINALITY_PRESETS,
    placeholder = 'tenantId=prod-observability; maxActiveStreamsPerUser=20000; ingestionRateMbPerSec=32; maxLabelNamesPerSeries=12; structuredMetadataEnabled=true; retentionPeriodDays=30',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: LokiLogStreamCardinalityPolicyInputProps = $props();

  const analysis = $derived(inspectLokiLogStreamCardinalityPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectLokiLogStreamCardinalityPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: LokiLogStreamCardinalityPosture): string {
    if (p === 'structured-metadata-bounded-streams-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'high-stream-cap-or-long-retention-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: LokiLogStreamCardinalityPosture): string {
    if (p === 'structured-metadata-bounded-streams-hardened') {
      return 'LOKI 3.X STREAMS HARDENED';
    }
    if (p === 'high-stream-cap-or-long-retention-watch') {
      return 'HIGH STREAM / RETENTION WATCH';
    }
    if (p === 'stream-explosion-or-unbounded-label-oom-risk') {
      return 'STREAM EXPLOSION / OOM RISK';
    }
    return 'INVALID LOKI SPEC';
  }
</script>

<div
  class={cn('svadmin-loki-cardinality-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="LokiLogStreamCardinalityPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-loki-cardinality-input-field"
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
      data-testid="svadmin-loki-cardinality-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-loki-cardinality-meta">
      {#if analysis.valid}
        {analysis.tenantId} · streams={analysis.maxActiveStreamsPerUser} · rate={analysis.ingestionRateMbPerSec}MB/s · labels={analysis.maxLabelNamesPerSeries} · structMeta={analysis.structuredMetadataEnabled} · ret={analysis.retentionPeriodDays}d
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-loki-cardinality-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.lokiSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
