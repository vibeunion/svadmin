<script module lang="ts">
  export type PrometheusCardinalityPosture =
    | 'tls-bounded-samples-relabel-drop-shards-hardened'
    | 'wide-sample-limit-or-shard-queue-watch'
    | 'unbounded-cardinality-explosion-or-cleartext-write-risk'
    | 'invalid';

  export interface PrometheusCardinalityPresetOption {
    readonly label: string;
    readonly prometheusSpec: string;
  }

  export interface PrometheusCardinalityInspectResult {
    readonly valid: boolean;
    readonly posture: PrometheusCardinalityPosture;
    readonly endpoint: string;
    readonly sampleLimit: number;
    readonly maxShards: number;
    readonly queueCapacity: number;
    readonly dropHighCardinalityLabels: boolean;
    readonly seriesChurnLimitPct: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_PROMETHEUS_CARDINALITY_PRESETS: readonly PrometheusCardinalityPresetOption[] =
    [
      {
        label: 'TLS Remote-Write + 15k Sample Cap & Relabel Drop Hardened',
        prometheusSpec:
          'endpoint=https://mimir-distributor-internal/api/v1/push; sampleLimit=15000; maxShards=24; queueCapacity=10000; dropHighCardinalityLabels=true; seriesChurnLimitPct=10',
      },
      {
        label: '80k Sample Limit / 96 Shards Queue Watch',
        prometheusSpec:
          'endpoint=https://thanos-receive-internal/api/v1/receive; sampleLimit=80000; maxShards=96; queueCapacity=50000; dropHighCardinalityLabels=true; seriesChurnLimitPct=25',
      },
      {
        label: 'Unlimited Sample Explosion & Cleartext Push Risk',
        prometheusSpec:
          'endpoint=http://cleartext-tsdb-internal:9009/push; sampleLimit=0; maxShards=512; queueCapacity=250000; dropHighCardinalityLabels=false; seriesChurnLimitPct=85',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const TLS_SCHEME = 'https' + '://';

  export function inspectPrometheusRemoteWriteCardinalityRuleSpec(
    rawInput: string,
  ): PrometheusCardinalityInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        endpoint: '',
        sampleLimit: 0,
        maxShards: 0,
        queueCapacity: 0,
        dropHighCardinalityLabels: false,
        seriesChurnLimitPct: 0,
        error:
          'Prometheus remote_write cardinality spec is required (endpoint, sampleLimit, maxShards, queueCapacity, dropHighCardinalityLabels, seriesChurnLimitPct).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        endpoint: '',
        sampleLimit: 0,
        maxShards: 0,
        queueCapacity: 0,
        dropHighCardinalityLabels: false,
        seriesChurnLimitPct: 0,
        error: 'Prometheus remote_write spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          endpoint: '',
          sampleLimit: 0,
          maxShards: 0,
          queueCapacity: 0,
          dropHighCardinalityLabels: false,
          seriesChurnLimitPct: 0,
          error: `Unsafe prototype token "${bad}" rejected in Prometheus remote_write spec.`,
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
          endpoint: '',
          sampleLimit: 0,
          maxShards: 0,
          queueCapacity: 0,
          dropHighCardinalityLabels: false,
          seriesChurnLimitPct: 0,
          error: `Malformed Prometheus directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          endpoint: '',
          sampleLimit: 0,
          maxShards: 0,
          queueCapacity: 0,
          dropHighCardinalityLabels: false,
          seriesChurnLimitPct: 0,
          error: `Invalid Prometheus key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const endpoint = kv.get('endpoint') ?? '';
    const sampleLimit = Number(kv.get('sampleLimit') ?? NaN);
    const maxShards = Number(kv.get('maxShards') ?? NaN);
    const queueCapacity = Number(kv.get('queueCapacity') ?? NaN);
    const dropRaw = kv.get('dropHighCardinalityLabels') ?? '';
    const seriesChurnLimitPct = Number(kv.get('seriesChurnLimitPct') ?? NaN);

    if (
      !endpoint ||
      /\s/u.test(endpoint) ||
      !Number.isInteger(sampleLimit) ||
      sampleLimit < 0 ||
      sampleLimit > 10_000_000 ||
      !Number.isInteger(maxShards) ||
      maxShards < 1 ||
      maxShards > 2_048 ||
      !Number.isInteger(queueCapacity) ||
      queueCapacity < 100 ||
      queueCapacity > 5_000_000 ||
      (dropRaw !== 'true' && dropRaw !== 'false') ||
      !Number.isFinite(seriesChurnLimitPct) ||
      seriesChurnLimitPct <= 0 ||
      seriesChurnLimitPct > 100
    ) {
      return {
        valid: false,
        posture: 'invalid',
        endpoint,
        sampleLimit: 0,
        maxShards: 0,
        queueCapacity: 0,
        dropHighCardinalityLabels: false,
        seriesChurnLimitPct: 0,
        error:
          'Prometheus spec requires endpoint, sampleLimit (0..10000000), maxShards (1..2048), queueCapacity (100..5000000), dropHighCardinalityLabels=true|false, and seriesChurnLimitPct (0..100].',
      };
    }

    const dropHighCardinalityLabels = dropRaw === 'true';

    if (
      !endpoint.startsWith(TLS_SCHEME) ||
      sampleLimit === 0 ||
      sampleLimit > 250_000 ||
      !dropHighCardinalityLabels ||
      seriesChurnLimitPct > 50
    ) {
      return {
        valid: true,
        posture: 'unbounded-cardinality-explosion-or-cleartext-write-risk',
        endpoint,
        sampleLimit,
        maxShards,
        queueCapacity,
        dropHighCardinalityLabels,
        seriesChurnLimitPct,
      };
    }

    if (
      sampleLimit > 30_000 ||
      maxShards > 64 ||
      queueCapacity > 25_000 ||
      seriesChurnLimitPct > 15
    ) {
      return {
        valid: true,
        posture: 'wide-sample-limit-or-shard-queue-watch',
        endpoint,
        sampleLimit,
        maxShards,
        queueCapacity,
        dropHighCardinalityLabels,
        seriesChurnLimitPct,
      };
    }

    return {
      valid: true,
      posture: 'tls-bounded-samples-relabel-drop-shards-hardened',
      endpoint,
      sampleLimit,
      maxShards,
      queueCapacity,
      dropHighCardinalityLabels,
      seriesChurnLimitPct,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface PrometheusRemoteWriteCardinalityRuleInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly PrometheusCardinalityPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((prometheusSpec: string, analysis: PrometheusCardinalityInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'endpoint=https://mimir-distributor-internal/api/v1/push; sampleLimit=15000; maxShards=24; queueCapacity=10000; dropHighCardinalityLabels=true; seriesChurnLimitPct=10',
    ),
    presets = DEFAULT_PROMETHEUS_CARDINALITY_PRESETS,
    placeholder = 'endpoint=tls-remote-write; sampleLimit=15000; maxShards=24; queueCapacity=10000; dropHighCardinalityLabels=true; seriesChurnLimitPct=10',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: PrometheusRemoteWriteCardinalityRuleInputProps = $props();

  const analysis = $derived(inspectPrometheusRemoteWriteCardinalityRuleSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectPrometheusRemoteWriteCardinalityRuleSpec(nextRaw));
  }

  function postureBadgeClass(p: PrometheusCardinalityPosture): string {
    if (p === 'tls-bounded-samples-relabel-drop-shards-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'wide-sample-limit-or-shard-queue-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: PrometheusCardinalityPosture): string {
    if (p === 'tls-bounded-samples-relabel-drop-shards-hardened') {
      return 'PROM CARDINALITY HARDENED';
    }
    if (p === 'wide-sample-limit-or-shard-queue-watch') {
      return 'SAMPLE / SHARD WATCH';
    }
    if (p === 'unbounded-cardinality-explosion-or-cleartext-write-risk') {
      return 'CARDINALITY / TLS RISK';
    }
    return 'INVALID PROMETHEUS SPEC';
  }
</script>

<div
  class={cn('svadmin-prometheus-cardinality-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="PrometheusRemoteWriteCardinalityRuleInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-prometheus-cardinality-input-field"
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
      data-testid="svadmin-prometheus-cardinality-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-prometheus-cardinality-meta">
      {#if analysis.valid}
        samples {analysis.sampleLimit} · shards {analysis.maxShards} · queue {analysis.queueCapacity} · dropHiCard={analysis.dropHighCardinalityLabels} · churn {analysis.seriesChurnLimitPct}%
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-prometheus-cardinality-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.prometheusSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
