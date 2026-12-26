<script module lang="ts">
  export type PromqlAlertExprPosture =
    | 'bounded-rate-threshold-hardened'
    | 'missing-threshold-or-short-window-watch'
    | 'unbounded-regex-cardinality-risk'
    | 'invalid';

  export interface PromqlAlertExprPresetOption {
    readonly label: string;
    readonly expr: string;
  }

  export interface PromqlAlertExprInspectResult {
    readonly valid: boolean;
    readonly posture: PromqlAlertExprPosture;
    readonly rangeWindowSec: number | null;
    readonly hasThresholdComparator: boolean;
    readonly hasUnboundedRegex: boolean;
    readonly hasRateOrAggregation: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_PROMQL_ALERT_EXPR_PRESETS: readonly PromqlAlertExprPresetOption[] =
    [
      {
        label: 'Bounded 5m Error-Rate SLO',
        expr: 'sum(rate(http_requests_total{job="api-gateway",status=~"5.."}[5m])) > 0.05',
      },
      {
        label: 'Short Window / No Threshold Watch',
        expr: 'rate(http_requests_total{job="api-gateway"}[10s])',
      },
      {
        label: 'Unbounded Regex Cardinality Risk',
        expr: 'sum(rate(http_requests_total{pod=~".*"}[5m])) > 10',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const UNBOUNDED_MATCHER_RE = /=~\s*["']\.\*["']|=~\s*["']\.\+["']/u;
  const RANGE_WINDOW_RE = /\[([0-9]+)(ms|s|m|h|d)\]/u;
  const COMPARATOR_RE = /(?:>=|<=|!=|==|>|<)\s*-?[0-9]/u;
  const RATE_AGG_RE =
    /\b(?:rate|irate|increase|sum|avg|max|min|quantile|histogram_quantile|avg_over_time|rate_over_time)\s*\(/u;

  function windowToSeconds(amount: number, unit: string): number {
    if (unit === 'ms') return amount / 1000;
    if (unit === 's') return amount;
    if (unit === 'm') return amount * 60;
    if (unit === 'h') return amount * 3600;
    if (unit === 'd') return amount * 86400;
    return amount;
  }

  export function inspectPromqlAlertExprSpec(
    rawInput: string,
  ): PromqlAlertExprInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        rangeWindowSec: null,
        hasThresholdComparator: false,
        hasUnboundedRegex: false,
        hasRateOrAggregation: false,
        error:
          'PromQL alert expression is required (e.g. sum(rate(http_requests_total{job="api"}[5m])) > 0.05).',
      };
    }

    if (trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        rangeWindowSec: null,
        hasThresholdComparator: false,
        hasUnboundedRegex: false,
        hasRateOrAggregation: false,
        error: 'PromQL expression exceeds 2,048-character rule limit.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          rangeWindowSec: null,
          hasThresholdComparator: false,
          hasUnboundedRegex: false,
          hasRateOrAggregation: false,
          error: `Unsafe prototype identifier "${bad}" rejected in PromQL expression.`,
        };
      }
    }

    if (!/[A-Za-z_:][A-Za-z0-9_:]*/u.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        rangeWindowSec: null,
        hasThresholdComparator: false,
        hasUnboundedRegex: false,
        hasRateOrAggregation: false,
        error: 'PromQL expression must reference at least one metric or aggregation function.',
      };
    }

    // Verify balanced (), [], {} outside double/single quotes
    const stack: string[] = [];
    const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
    let quote: string | null = null;
    let esc = false;
    for (const ch of trimmed) {
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === '\\') {
        esc = true;
        continue;
      }
      if (quote) {
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        continue;
      }
      if (ch === '(' || ch === '[' || ch === '{') {
        stack.push(ch);
      } else if (ch === ')' || ch === ']' || ch === '}') {
        if (stack.pop() !== pairs[ch]) {
          return {
            valid: false,
            posture: 'invalid',
            rangeWindowSec: null,
            hasThresholdComparator: false,
            hasUnboundedRegex: false,
            hasRateOrAggregation: false,
            error: `Unbalanced delimiter "${ch}" in PromQL alert expression.`,
          };
        }
      }
    }
    if (quote || stack.length > 0) {
      return {
        valid: false,
        posture: 'invalid',
        rangeWindowSec: null,
        hasThresholdComparator: false,
        hasUnboundedRegex: false,
        hasRateOrAggregation: false,
        error: 'Unclosed string literal or delimiter in PromQL alert expression.',
      };
    }

    const winMatch = RANGE_WINDOW_RE.exec(trimmed);
    const rangeWindowSec =
      winMatch && winMatch[1] && winMatch[2]
        ? windowToSeconds(Number(winMatch[1]), winMatch[2])
        : null;
    const hasThresholdComparator = COMPARATOR_RE.test(trimmed);
    const hasUnboundedRegex = UNBOUNDED_MATCHER_RE.test(trimmed);
    const hasRateOrAggregation = RATE_AGG_RE.test(trimmed);

    if (hasUnboundedRegex) {
      return {
        valid: true,
        posture: 'unbounded-regex-cardinality-risk',
        rangeWindowSec,
        hasThresholdComparator,
        hasUnboundedRegex,
        hasRateOrAggregation,
      };
    }

    if (
      !hasThresholdComparator ||
      !hasRateOrAggregation ||
      (rangeWindowSec !== null && rangeWindowSec < 30)
    ) {
      return {
        valid: true,
        posture: 'missing-threshold-or-short-window-watch',
        rangeWindowSec,
        hasThresholdComparator,
        hasUnboundedRegex,
        hasRateOrAggregation,
      };
    }

    return {
      valid: true,
      posture: 'bounded-rate-threshold-hardened',
      rangeWindowSec,
      hasThresholdComparator,
      hasUnboundedRegex,
      hasRateOrAggregation,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface PromqlAlertExprInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly PromqlAlertExprPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((expr: string, analysis: PromqlAlertExprInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'sum(rate(http_requests_total{job="api-gateway",status=~"5.."}[5m])) > 0.05',
    ),
    presets = DEFAULT_PROMQL_ALERT_EXPR_PRESETS,
    placeholder = 'sum(rate(http_requests_total{job="api"}[5m])) > 0.05',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: PromqlAlertExprInputProps = $props();

  const analysis = $derived(inspectPromqlAlertExprSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectPromqlAlertExprSpec(nextRaw));
  }

  function postureBadgeClass(p: PromqlAlertExprPosture): string {
    if (p === 'bounded-rate-threshold-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'missing-threshold-or-short-window-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: PromqlAlertExprPosture): string {
    if (p === 'bounded-rate-threshold-hardened') return 'BOUNDED SLO RULE';
    if (p === 'missing-threshold-or-short-window-watch') {
      return 'SHORT WINDOW / NO THRESHOLD';
    }
    if (p === 'unbounded-regex-cardinality-risk') {
      return 'UNBOUNDED CARDINALITY';
    }
    return 'INVALID PROMQL';
  }
</script>

<div
  class={cn('svadmin-promql-alert-expr-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="PromqlAlertExprInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-promql-input-field"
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
      data-testid="svadmin-promql-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-promql-meta">
      {#if analysis.valid}
        window {analysis.rangeWindowSec ?? 0}s · threshold {String(analysis.hasThresholdComparator)} · unboundedRegex {String(analysis.hasUnboundedRegex)}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-promql-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.expr)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
