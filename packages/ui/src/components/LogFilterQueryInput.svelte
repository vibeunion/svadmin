<script module lang="ts">
  export type LogQueryPosture =
    | 'indexed-selective'
    | 'regex-bounded'
    | 'unbounded-scan-risk'
    | 'invalid';

  export interface LogFilterPresetOption {
    readonly label: string;
    readonly query: string;
  }

  export interface LogFilterPredicate {
    readonly field: string;
    readonly operator: '=' | '!=' | '=~' | '!~' | '>' | '>=' | '<' | '<=';
    readonly value: string;
  }

  export interface LogFilterValidationResult {
    readonly valid: boolean;
    readonly posture: LogQueryPosture;
    readonly normalizedQuery?: string | undefined;
    readonly predicates: readonly LogFilterPredicate[];
    readonly hasRegexMatcher: boolean;
    readonly hasUnboundedWildcard: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_LOG_FILTER_PRESETS: readonly LogFilterPresetOption[] = [
    {
      label: '5xx Gateway Errors',
      query: 'service="api-gateway" status>=500 duration_ms>250',
    },
    {
      label: 'Regex Route Filter',
      query: 'env="prod" route=~"^/v2/orders/.*" level!="DEBUG"',
    },
    {
      label: 'Unbounded Full Scan',
      query: 'message=~".*timeout.*"',
    },
  ];

  const PREDICATE_TOKEN_RE =
    /^([A-Za-z_][A-Za-z0-9_.-]*)(=~|!~|!=|>=|<=|=|>|<)("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[^\s"']+)$/u;
  const FORBIDDEN_FIELDS = new Set(['__proto__', 'prototype', 'constructor']);

  function tokenizeLogQuery(input: string): string[] | null {
    const tokens: string[] = [];
    let current = '';
    let quote: '"' | "'" | null = null;
    for (let i = 0; i < input.length; i += 1) {
      const ch = input[i] ?? '';
      if (quote !== null) {
        current += ch;
        if (ch === '\\' && i + 1 < input.length) {
          current += input[i + 1] ?? '';
          i += 1;
          continue;
        }
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
        current += ch;
      } else if (/\s/u.test(ch)) {
        if (current) {
          tokens.push(current);
          current = '';
        }
      } else {
        current += ch;
      }
    }
    if (quote !== null) return null;
    if (current) tokens.push(current);
    return tokens;
  }

  export function parseLogFilterQuerySpec(
    rawInput: string,
  ): LogFilterValidationResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        predicates: Object.freeze([]),
        hasRegexMatcher: false,
        hasUnboundedWildcard: false,
        error:
          'Structured log filter query is required (for example service="api" status>=500).',
      };
    }

    if (trimmed.length > 512 || /[\r\n\0]/u.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        predicates: Object.freeze([]),
        hasRegexMatcher: false,
        hasUnboundedWildcard: false,
        error: 'Log filter query exceeds 512 characters or contains control characters.',
      };
    }

    const tokens = tokenizeLogQuery(trimmed);
    if (!tokens || tokens.length === 0) {
      return {
        valid: false,
        posture: 'invalid',
        predicates: Object.freeze([]),
        hasRegexMatcher: false,
        hasUnboundedWildcard: false,
        error: 'Unclosed string quote in log filter query.',
      };
    }

    const predicates: LogFilterPredicate[] = [];
    let hasRegexMatcher = false;
    let hasUnboundedWildcard = false;

    for (const tok of tokens) {
      if (tok === 'AND' || tok === 'and') continue;
      const m = PREDICATE_TOKEN_RE.exec(tok);
      if (!m) {
        return {
          valid: false,
          posture: 'invalid',
          predicates: Object.freeze([]),
          hasRegexMatcher: false,
          hasUnboundedWildcard: false,
          error: `Malformed facet predicate "${tok}" (expected field=value or field>=number).`,
        };
      }
      const field = m[1] ?? '';
      const operator = (m[2] ?? '=') as LogFilterPredicate['operator'];
      let val = m[3] ?? '';
      if (FORBIDDEN_FIELDS.has(field)) {
        return {
          valid: false,
          posture: 'invalid',
          predicates: Object.freeze([]),
          hasRegexMatcher: false,
          hasUnboundedWildcard: false,
          error: `Forbidden field identifier "${field}" in log filter query.`,
        };
      }
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (operator === '=~' || operator === '!~') {
        hasRegexMatcher = true;
        if (val.startsWith('.*') || val === '.+' || val === '*') {
          hasUnboundedWildcard = true;
        }
      } else if (val === '*' || val.startsWith('*')) {
        hasUnboundedWildcard = true;
      }
      predicates.push({ field, operator, value: val });
    }

    if (predicates.length === 0) {
      return {
        valid: false,
        posture: 'invalid',
        predicates: Object.freeze([]),
        hasRegexMatcher: false,
        hasUnboundedWildcard: false,
        error: 'At least one key-operator-value log predicate is required.',
      };
    }

    const normalizedQuery = predicates
      .map((p) =>
        /^[0-9.]+$/u.test(p.value) &&
        (p.operator === '>' ||
          p.operator === '>=' ||
          p.operator === '<' ||
          p.operator === '<=')
          ? `${p.field}${p.operator}${p.value}`
          : `${p.field}${p.operator}"${p.value.replace(/"/gu, '\\"')}"`,
      )
      .join(' ');

    let posture: LogQueryPosture = 'indexed-selective';
    if (hasUnboundedWildcard) posture = 'unbounded-scan-risk';
    else if (hasRegexMatcher) posture = 'regex-bounded';

    return {
      valid: true,
      posture,
      normalizedQuery,
      predicates: Object.freeze(predicates),
      hasRegexMatcher,
      hasUnboundedWildcard,
    };
  }
</script>

<script lang="ts">
  import Filter from '@lucide/svelte/icons/filter';
  import { cn } from '../utils.js';

  export interface LogFilterQueryInputProps {
    value?: string | undefined;
    presets?: readonly LogFilterPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((query: string, analysis: LogFilterValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable('service="api-gateway" status>=500 duration_ms>250'),
    presets = DEFAULT_LOG_FILTER_PRESETS,
    placeholder = 'service="api-gateway" status>=500',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'Structured observability log filter query input',
    class: className = '',
    onchange,
  }: LogFilterQueryInputProps = $props();

  const analysis = $derived(parseLogFilterQuerySpec(value));

  function commitQuery(nextRaw: string, normalizeNow = false): void {
    if (disabled || readonly) return;
    const parsed = parseLogFilterQuerySpec(nextRaw);
    const committed =
      normalizeNow && parsed.valid && parsed.normalizedQuery
        ? parsed.normalizedQuery
        : nextRaw;
    value = committed;
    onchange?.(committed, parseLogFilterQuerySpec(committed));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="LogFilterQueryInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-52 flex-1 items-center">
      <Filter
        class="pointer-events-none absolute inset-inline-start-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        {id}
        {name}
        type="text"
        {value}
        {placeholder}
        {disabled}
        {readonly}
        {required}
        aria-label={ariaLabel}
        aria-invalid={!analysis.valid || undefined}
        data-testid="svadmin-logquery-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) =>
          commitQuery((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitQuery(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-logquery-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'indexed-selective' &&
          'bg-success/15 text-success',
        analysis.posture === 'regex-bounded' && 'bg-warning/15 text-warning',
        (analysis.posture === 'unbounded-scan-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'indexed-selective'
        ? 'INDEXED FACETS'
        : analysis.posture === 'regex-bounded'
          ? 'ANCHORED REGEX'
          : analysis.posture === 'unbounded-scan-risk'
            ? 'FULL-SCAN WILDCARD'
            : 'INVALID QUERY'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-logquery-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            analysis.normalizedQuery === preset.query || value === preset.query
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitQuery(preset.query, true)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-logquery-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      predicates={analysis.predicates.length} · fields=[{analysis.predicates.map((p) => p.field).join(',')}] · regex={analysis.hasRegexMatcher ? 'yes' : 'no'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
