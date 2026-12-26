<script module lang="ts">
  export type ClickHouseMergeTreePosture =
    | 'low-cardinality-prefix-monthly-hardened'
    | 'daily-partition-or-custom-granularity-watch'
    | 'high-cardinality-prefix-or-part-explosion-risk'
    | 'invalid';

  export interface ClickHouseMergeTreePresetOption {
    readonly label: string;
    readonly ddlSpec: string;
  }

  export interface ClickHouseMergeTreeInspectResult {
    readonly valid: boolean;
    readonly posture: ClickHouseMergeTreePosture;
    readonly engine: string;
    readonly partitionExpr: string;
    readonly orderColumns: readonly string[];
    readonly indexGranularity: number;
    readonly ttlDays: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_CLICKHOUSE_MERGETREE_ORDER_PRESETS: readonly ClickHouseMergeTreePresetOption[] =
    [
      {
        label: 'Low-Cardinality Prefix Monthly Hardened',
        ddlSpec:
          'engine=ReplacingMergeTree; partitionBy=toYYYYMM(event_ts); orderBy=tenant_id,service_name,event_ts; indexGranularity=8192; ttlDays=90',
      },
      {
        label: 'Daily Partition Custom Granularity Watch',
        ddlSpec:
          'engine=MergeTree; partitionBy=toYYYYMMDD(event_ts); orderBy=region,event_ts; indexGranularity=4096; ttlDays=365',
      },
      {
        label: 'UUID Leading Key / Sub-Day Part Explosion Risk',
        ddlSpec:
          'engine=MergeTree; partitionBy=toStartOfHour(event_ts); orderBy=trace_uuid,span_id; indexGranularity=256; ttlDays=0',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const ALLOWED_ENGINES = new Set([
    'MergeTree',
    'ReplacingMergeTree',
    'SummingMergeTree',
    'AggregatingMergeTree',
    'CollapsingMergeTree',
  ]);
  const HIGH_CARDINALITY_PREFIX_RE =
    /(?:^|_)(?:uuid|guid|trace_id|span_id|request_id|event_id|hash|nonce)$/iu;

  export function inspectClickHouseMergeTreeOrderSpec(
    rawInput: string,
  ): ClickHouseMergeTreeInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        engine: '',
        partitionExpr: '',
        orderColumns: [],
        indexGranularity: 0,
        ttlDays: 0,
        error:
          'ClickHouse MergeTree spec is required (engine, partitionBy, orderBy, indexGranularity, ttlDays).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        engine: '',
        partitionExpr: '',
        orderColumns: [],
        indexGranularity: 0,
        ttlDays: 0,
        error: 'ClickHouse MergeTree spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          engine: '',
          partitionExpr: '',
          orderColumns: [],
          indexGranularity: 0,
          ttlDays: 0,
          error: `Unsafe prototype token "${bad}" rejected in ClickHouse MergeTree spec.`,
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
          engine: '',
          partitionExpr: '',
          orderColumns: [],
          indexGranularity: 0,
          ttlDays: 0,
          error: `Malformed ClickHouse MergeTree directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          engine: '',
          partitionExpr: '',
          orderColumns: [],
          indexGranularity: 0,
          ttlDays: 0,
          error: `Invalid ClickHouse MergeTree key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const engine = kv.get('engine') ?? '';
    const partitionExpr = kv.get('partitionBy') ?? '';
    const orderRaw = kv.get('orderBy') ?? '';
    const indexGranularity = Number(kv.get('indexGranularity') ?? NaN);
    const ttlDays = Number(kv.get('ttlDays') ?? NaN);

    const orderColumns = orderRaw
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    if (
      !ALLOWED_ENGINES.has(engine) ||
      !/^[A-Za-z0-9_(), ]{2,96}$/u.test(partitionExpr) ||
      orderColumns.length === 0 ||
      orderColumns.some((c) => !/^[A-Za-z_][A-Za-z0-9_]{0,63}$/u.test(c)) ||
      !Number.isInteger(indexGranularity) ||
      indexGranularity < 64 ||
      indexGranularity > 1_048_576 ||
      !Number.isInteger(ttlDays) ||
      ttlDays < 0 ||
      ttlDays > 36_500
    ) {
      return {
        valid: false,
        posture: 'invalid',
        engine,
        partitionExpr,
        orderColumns: [],
        indexGranularity: 0,
        ttlDays: 0,
        error:
          'ClickHouse spec requires valid *MergeTree engine, partitionBy expression, comma-separated orderBy columns, indexGranularity (64..1048576), and ttlDays (0..36500).',
      };
    }

    const leadingCol = orderColumns[0] ?? '';
    const subDayPartition =
      /toStartOf(?:Hour|Minute|Second)|toUnixTimestamp/iu.test(partitionExpr);

    if (
      HIGH_CARDINALITY_PREFIX_RE.test(leadingCol) ||
      subDayPartition ||
      indexGranularity < 1024
    ) {
      return {
        valid: true,
        posture: 'high-cardinality-prefix-or-part-explosion-risk',
        engine,
        partitionExpr,
        orderColumns,
        indexGranularity,
        ttlDays,
      };
    }

    const isMonthlyPartition = /toYYYYMM\(/u.test(partitionExpr);
    if (
      !isMonthlyPartition ||
      indexGranularity !== 8192 ||
      ttlDays === 0 ||
      orderColumns.length < 2
    ) {
      return {
        valid: true,
        posture: 'daily-partition-or-custom-granularity-watch',
        engine,
        partitionExpr,
        orderColumns,
        indexGranularity,
        ttlDays,
      };
    }

    return {
      valid: true,
      posture: 'low-cardinality-prefix-monthly-hardened',
      engine,
      partitionExpr,
      orderColumns,
      indexGranularity,
      ttlDays,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface ClickHouseMergeTreeOrderInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly ClickHouseMergeTreePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((ddlSpec: string, analysis: ClickHouseMergeTreeInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'engine=ReplacingMergeTree; partitionBy=toYYYYMM(event_ts); orderBy=tenant_id,service_name,event_ts; indexGranularity=8192; ttlDays=90',
    ),
    presets = DEFAULT_CLICKHOUSE_MERGETREE_ORDER_PRESETS,
    placeholder = 'engine=MergeTree; partitionBy=toYYYYMM(ts); orderBy=tenant_id,ts; indexGranularity=8192; ttlDays=90',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: ClickHouseMergeTreeOrderInputProps = $props();

  const analysis = $derived(inspectClickHouseMergeTreeOrderSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectClickHouseMergeTreeOrderSpec(nextRaw));
  }

  function postureBadgeClass(p: ClickHouseMergeTreePosture): string {
    if (p === 'low-cardinality-prefix-monthly-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'daily-partition-or-custom-granularity-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: ClickHouseMergeTreePosture): string {
    if (p === 'low-cardinality-prefix-monthly-hardened') {
      return 'MERGETREE HARDENED';
    }
    if (p === 'daily-partition-or-custom-granularity-watch') {
      return 'PARTITION / GRANULARITY WATCH';
    }
    if (p === 'high-cardinality-prefix-or-part-explosion-risk') {
      return 'PART EXPLOSION / KEY RISK';
    }
    return 'INVALID MERGETREE';
  }
</script>

<div
  class={cn('svadmin-clickhouse-mergetree-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="ClickHouseMergeTreeOrderInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-clickhouse-mergetree-input-field"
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
      data-testid="svadmin-clickhouse-mergetree-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-clickhouse-mergetree-meta">
      {#if analysis.valid}
        {analysis.engine} · {analysis.partitionExpr} · key ({analysis.orderColumns.join(', ')}) · gran {analysis.indexGranularity} · TTL {analysis.ttlDays}d
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-clickhouse-mergetree-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.ddlSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
