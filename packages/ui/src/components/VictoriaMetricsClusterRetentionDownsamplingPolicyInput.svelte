<script module lang="ts">
  export type VictoriaMetricsClusterRetentionDownsamplingPosture =
    | 'tiered-retention-dedup-cardinality-hardened'
    | 'extended-raw-window-or-high-series-ceiling-watch'
    | 'cardinality-oom-or-disabled-dedup-downsample-risk'
    | 'invalid';

  export interface VictoriaMetricsClusterRetentionDownsamplingPresetOption {
    readonly label: string;
    readonly victoriametricsSpec: string;
  }

  export interface VictoriaMetricsClusterRetentionDownsamplingInspectResult {
    readonly valid: boolean;
    readonly posture: VictoriaMetricsClusterRetentionDownsamplingPosture;
    readonly vmClusterName: string;
    readonly retentionPeriodMonths: number;
    readonly downsample5mAfterDays: number;
    readonly downsample1hAfterDays: number;
    readonly dedupMinScrapeIntervalSec: number;
    readonly maxUniqueTimeseriesPerTenant: number;
    readonly denyHighCardinalityLabelDropEnforced: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_VICTORIAMETRICS_CLUSTER_RETENTION_DOWNSAMPLING_PRESETS: readonly VictoriaMetricsClusterRetentionDownsamplingPresetOption[] =
    [
      {
        label: 'Hardened vmstorage (18m Retention + 14d->5m / 90d->1h + 15s Dedup + 2M Series Cap)',
        victoriametricsSpec:
          'vmClusterName=vmcluster-telemetry-prod; retentionPeriodMonths=18; downsample5mAfterDays=14; downsample1hAfterDays=90; dedupMinScrapeIntervalSec=15; maxUniqueTimeseriesPerTenant=2000000; denyHighCardinalityLabelDropEnforced=true',
      },
      {
        label: 'Extended 45d Raw Window & 10M Tenant Series Ceiling Watch',
        victoriametricsSpec:
          'vmClusterName=vmcluster-finops-archive; retentionPeriodMonths=48; downsample5mAfterDays=45; downsample1hAfterDays=180; dedupMinScrapeIntervalSec=30; maxUniqueTimeseriesPerTenant=10000000; denyHighCardinalityLabelDropEnforced=true',
      },
      {
        label: 'Unbounded Cardinality OOM / Inverted Downsample & Zero Dedup Risk',
        victoriametricsSpec:
          'vmClusterName=vmcluster-legacy-unbounded; retentionPeriodMonths=60; downsample5mAfterDays=180; downsample1hAfterDays=60; dedupMinScrapeIntervalSec=0; maxUniqueTimeseriesPerTenant=50000000; denyHighCardinalityLabelDropEnforced=false',
      },
    ];

  export function inspectVictoriaMetricsClusterRetentionDownsamplingPolicySpec(
    raw: string | null | undefined,
  ): VictoriaMetricsClusterRetentionDownsamplingInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      vmClusterName = '',
    ): VictoriaMetricsClusterRetentionDownsamplingInspectResult => ({
      valid: false,
      posture: 'invalid',
      vmClusterName,
      retentionPeriodMonths: 0,
      downsample5mAfterDays: 0,
      downsample1hAfterDays: 0,
      dedupMinScrapeIntervalSec: 0,
      maxUniqueTimeseriesPerTenant: 0,
      denyHighCardinalityLabelDropEnforced: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('VictoriaMetrics cluster retention & downsampling policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'VictoriaMetrics cluster retention & downsampling policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in VictoriaMetrics cluster policy spec.`,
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
        return invalidBase(`Malformed VictoriaMetrics directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid VictoriaMetrics directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const vmClusterName = kv['vmClusterName'] ?? '';
    const retentionPeriodMonths = Number(kv['retentionPeriodMonths'] ?? NaN);
    const downsample5mAfterDays = Number(kv['downsample5mAfterDays'] ?? NaN);
    const downsample1hAfterDays = Number(kv['downsample1hAfterDays'] ?? NaN);
    const dedupMinScrapeIntervalSec = Number(kv['dedupMinScrapeIntervalSec'] ?? NaN);
    const maxUniqueTimeseriesPerTenant = Number(kv['maxUniqueTimeseriesPerTenant'] ?? NaN);
    const labelDropRaw = kv['denyHighCardinalityLabelDropEnforced'] ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(vmClusterName) ||
      !Number.isInteger(retentionPeriodMonths) ||
      retentionPeriodMonths < 1 ||
      retentionPeriodMonths > 120 ||
      !Number.isInteger(downsample5mAfterDays) ||
      downsample5mAfterDays < 1 ||
      downsample5mAfterDays > 3650 ||
      !Number.isInteger(downsample1hAfterDays) ||
      downsample1hAfterDays < 1 ||
      downsample1hAfterDays > 3650 ||
      !Number.isInteger(dedupMinScrapeIntervalSec) ||
      dedupMinScrapeIntervalSec < 0 ||
      dedupMinScrapeIntervalSec > 3600 ||
      !Number.isInteger(maxUniqueTimeseriesPerTenant) ||
      maxUniqueTimeseriesPerTenant < 1000 ||
      maxUniqueTimeseriesPerTenant > 100000000 ||
      (labelDropRaw !== 'true' && labelDropRaw !== 'false')
    ) {
      return invalidBase(
        'VictoriaMetrics spec requires vmClusterName, retentionPeriodMonths (1..120), downsample5mAfterDays (1..3650), downsample1hAfterDays (1..3650), dedupMinScrapeIntervalSec (0..3600), maxUniqueTimeseriesPerTenant (1000..100000000), and denyHighCardinalityLabelDropEnforced=true|false.',
        vmClusterName,
      );
    }

    const denyHighCardinalityLabelDropEnforced = labelDropRaw === 'true';

    if (
      !denyHighCardinalityLabelDropEnforced ||
      dedupMinScrapeIntervalSec === 0 ||
      downsample5mAfterDays > downsample1hAfterDays ||
      maxUniqueTimeseriesPerTenant > 25000000
    ) {
      return {
        valid: true,
        posture: 'cardinality-oom-or-disabled-dedup-downsample-risk',
        vmClusterName,
        retentionPeriodMonths,
        downsample5mAfterDays,
        downsample1hAfterDays,
        dedupMinScrapeIntervalSec,
        maxUniqueTimeseriesPerTenant,
        denyHighCardinalityLabelDropEnforced,
      };
    }

    if (
      downsample5mAfterDays > 30 ||
      maxUniqueTimeseriesPerTenant > 5000000 ||
      retentionPeriodMonths > 36
    ) {
      return {
        valid: true,
        posture: 'extended-raw-window-or-high-series-ceiling-watch',
        vmClusterName,
        retentionPeriodMonths,
        downsample5mAfterDays,
        downsample1hAfterDays,
        dedupMinScrapeIntervalSec,
        maxUniqueTimeseriesPerTenant,
        denyHighCardinalityLabelDropEnforced,
      };
    }

    return {
      valid: true,
      posture: 'tiered-retention-dedup-cardinality-hardened',
      vmClusterName,
      retentionPeriodMonths,
      downsample5mAfterDays,
      downsample1hAfterDays,
      dedupMinScrapeIntervalSec,
      maxUniqueTimeseriesPerTenant,
      denyHighCardinalityLabelDropEnforced,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface VictoriaMetricsClusterRetentionDownsamplingPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly VictoriaMetricsClusterRetentionDownsamplingPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          victoriametricsSpec: string,
          analysis: VictoriaMetricsClusterRetentionDownsamplingInspectResult,
        ) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'vmClusterName=vmcluster-telemetry-prod; retentionPeriodMonths=18; downsample5mAfterDays=14; downsample1hAfterDays=90; dedupMinScrapeIntervalSec=15; maxUniqueTimeseriesPerTenant=2000000; denyHighCardinalityLabelDropEnforced=true',
    ),
    presets = DEFAULT_VICTORIAMETRICS_CLUSTER_RETENTION_DOWNSAMPLING_PRESETS,
    placeholder = 'vmClusterName=vmcluster-telemetry-prod; retentionPeriodMonths=18; downsample5mAfterDays=14; downsample1hAfterDays=90; dedupMinScrapeIntervalSec=15; maxUniqueTimeseriesPerTenant=2000000; denyHighCardinalityLabelDropEnforced=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: VictoriaMetricsClusterRetentionDownsamplingPolicyInputProps = $props();

  const analysis = $derived(inspectVictoriaMetricsClusterRetentionDownsamplingPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectVictoriaMetricsClusterRetentionDownsamplingPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: VictoriaMetricsClusterRetentionDownsamplingPosture): string {
    if (p === 'tiered-retention-dedup-cardinality-hardened') return 'bg-success/15 text-success';
    if (p === 'extended-raw-window-or-high-series-ceiling-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: VictoriaMetricsClusterRetentionDownsamplingPosture): string {
    if (p === 'tiered-retention-dedup-cardinality-hardened') return 'VICTORIAMETRICS HARDENED';
    if (p === 'extended-raw-window-or-high-series-ceiling-watch') return 'RETENTION / SERIES WATCH';
    if (p === 'cardinality-oom-or-disabled-dedup-downsample-risk') return 'CARDINALITY / DEDUP RISK';
    return 'INVALID VMSTORAGE SPEC';
  }
</script>

<div
  class={cn(
    'svadmin-victoriametrics-cluster-retention-downsampling-input flex w-full flex-col gap-1.5',
    className,
  )}
  data-svadmin-component="VictoriaMetricsClusterRetentionDownsamplingPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-victoriametrics-cluster-retention-input-field"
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
      data-testid="svadmin-victoriametrics-cluster-retention-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-victoriametrics-cluster-retention-meta">
      {#if analysis.valid}
        {analysis.vmClusterName} · ret={analysis.retentionPeriodMonths}m · ds5m={analysis.downsample5mAfterDays}d · ds1h={analysis.downsample1hAfterDays}d · dedup={analysis.dedupMinScrapeIntervalSec}s · maxSeries={analysis.maxUniqueTimeseriesPerTenant}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-victoriametrics-cluster-retention-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.victoriametricsSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
