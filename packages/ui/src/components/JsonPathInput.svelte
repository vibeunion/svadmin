<script module lang="ts">
  export type JsonPathSecurityPosture =
    | 'deterministic-path'
    | 'wildcard-fanout'
    | 'recursive-scan-risk'
    | 'invalid';

  export interface JsonPathPresetOption {
    readonly label: string;
    readonly path: string;
  }

  export interface JsonPathValidationResult {
    readonly valid: boolean;
    readonly posture: JsonPathSecurityPosture;
    readonly normalizedPath?: string | undefined;
    readonly segmentCount: number;
    readonly hasWildcard: boolean;
    readonly hasFilter: boolean;
    readonly hasRecursiveDescent: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_JSON_PATH_PRESETS: readonly JsonPathPresetOption[] = [
    { label: 'Direct Scalar', path: '$.data.order.id' },
    { label: 'Array Wildcard', path: '$.items[*].sku' },
    { label: 'Filter Predicate', path: '$.nodes[?@.healthy == true].endpoint' },
    { label: 'Recursive Scan', path: '$..credentials' },
  ];

  const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_-]*$/u;
  const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);

  export function validateJsonPathSpec(
    rawInput: string,
  ): JsonPathValidationResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        segmentCount: 0,
        hasWildcard: false,
        hasFilter: false,
        hasRecursiveDescent: false,
        error: 'RFC 9535 JSONPath expression is required (must start with $).',
      };
    }

    if (trimmed.length > 512 || /[\r\n\0]/u.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        segmentCount: 0,
        hasWildcard: false,
        hasFilter: false,
        hasRecursiveDescent: false,
        error: 'JSONPath expression exceeds 512 characters or contains control characters.',
      };
    }

    if (!trimmed.startsWith('$')) {
      return {
        valid: false,
        posture: 'invalid',
        segmentCount: 0,
        hasWildcard: false,
        hasFilter: false,
        hasRecursiveDescent: false,
        error: 'RFC 9535 JSONPath must begin with the root identifier "$".',
      };
    }

    if (trimmed.endsWith('.') || trimmed.includes('...')) {
      return {
        valid: false,
        posture: 'invalid',
        segmentCount: 0,
        hasWildcard: false,
        hasFilter: false,
        hasRecursiveDescent: false,
        error: 'Malformed dot or recursive-descent operator in JSONPath.',
      };
    }

    let i = 1;
    let segmentCount = 0;
    let hasWildcard = false;
    let hasFilter = false;
    let hasRecursiveDescent = false;

    while (i < trimmed.length) {
      const ch = trimmed[i];
      if (ch === '.') {
        let recursive = false;
        if (trimmed[i + 1] === '.') {
          recursive = true;
          hasRecursiveDescent = true;
          i += 2;
        } else {
          i += 1;
        }
        if (i >= trimmed.length) {
          return {
            valid: false,
            posture: 'invalid',
            segmentCount: 0,
            hasWildcard: false,
            hasFilter: false,
            hasRecursiveDescent: false,
            error: 'Unexpected trailing dot in JSONPath expression.',
          };
        }
        if (trimmed[i] === '*') {
          hasWildcard = true;
          segmentCount += 1;
          i += 1;
          continue;
        }
        if (recursive && trimmed[i] === '[') {
          continue;
        }
        let end = i;
        while (
          end < trimmed.length &&
          trimmed[end] !== '.' &&
          trimmed[end] !== '['
        ) {
          end += 1;
        }
        const member = trimmed.slice(i, end);
        if (!IDENT_RE.test(member) || FORBIDDEN_PROPS.has(member)) {
          return {
            valid: false,
            posture: 'invalid',
            segmentCount: 0,
            hasWildcard: false,
            hasFilter: false,
            hasRecursiveDescent: false,
            error: FORBIDDEN_PROPS.has(member)
              ? `Prototype-pollution segment "${member}" is forbidden in JSONPath.`
              : `Invalid member shorthand "${member}" in JSONPath.`,
          };
        }
        segmentCount += 1;
        i = end;
      } else if (ch === '[') {
        let depth = 1;
        let quote: '"' | "'" | null = null;
        let cursor = i + 1;
        while (cursor < trimmed.length && depth > 0) {
          const c = trimmed[cursor];
          if (quote !== null) {
            if (c === '\\') {
              cursor += 2;
              continue;
            }
            if (c === quote) quote = null;
          } else if (c === '"' || c === "'") {
            quote = c;
          } else if (c === '[') {
            depth += 1;
          } else if (c === ']') {
            depth -= 1;
          }
          cursor += 1;
        }
        if (depth !== 0 || quote !== null) {
          return {
            valid: false,
            posture: 'invalid',
            segmentCount: 0,
            hasWildcard: false,
            hasFilter: false,
            hasRecursiveDescent: false,
            error: 'Unclosed bracket selector or string literal in JSONPath.',
          };
        }
        const inner = trimmed.slice(i + 1, cursor - 1).trim();
        if (!inner) {
          return {
            valid: false,
            posture: 'invalid',
            segmentCount: 0,
            hasWildcard: false,
            hasFilter: false,
            hasRecursiveDescent: false,
            error: 'Empty bracket selector "[]" is invalid in RFC 9535 JSONPath.',
          };
        }
        for (const bad of FORBIDDEN_PROPS) {
          if (
            inner.includes(`'${bad}'`) ||
            inner.includes(`"${bad}"`) ||
            inner.includes(`.${bad}`)
          ) {
            return {
              valid: false,
              posture: 'invalid',
              segmentCount: 0,
              hasWildcard: false,
              hasFilter: false,
              hasRecursiveDescent: false,
              error: `Prototype-pollution selector "${bad}" is forbidden in JSONPath.`,
            };
          }
        }
        if (inner.startsWith('?')) {
          hasFilter = true;
        } else if (inner === '*' || inner.includes(':') || inner.includes(',')) {
          hasWildcard = true;
        }
        segmentCount += 1;
        i = cursor;
      } else {
        return {
          valid: false,
          posture: 'invalid',
          segmentCount: 0,
          hasWildcard: false,
          hasFilter: false,
          hasRecursiveDescent: false,
          error: `Unexpected character "${ch}" at offset ${i} in JSONPath.`,
        };
      }
    }

    let posture: JsonPathSecurityPosture = 'deterministic-path';
    if (hasRecursiveDescent) {
      posture = 'recursive-scan-risk';
    } else if (hasWildcard || hasFilter) {
      posture = 'wildcard-fanout';
    }

    return {
      valid: true,
      posture,
      normalizedPath: trimmed,
      segmentCount,
      hasWildcard,
      hasFilter,
      hasRecursiveDescent,
    };
  }
</script>

<script lang="ts">
  import Braces from '@lucide/svelte/icons/braces';
  import { cn } from '../utils.js';

  export interface JsonPathInputProps {
    value?: string | undefined;
    presets?: readonly JsonPathPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((jsonPath: string, analysis: JsonPathValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable('$.data.order.id'),
    presets = DEFAULT_JSON_PATH_PRESETS,
    placeholder = '$.data.items[*].id',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'RFC 9535 JSONPath query input',
    class: className = '',
    onchange,
  }: JsonPathInputProps = $props();

  const analysis = $derived(validateJsonPathSpec(value));

  function commitPath(nextRaw: string, normalizeNow = false): void {
    if (disabled || readonly) return;
    const parsed = validateJsonPathSpec(nextRaw);
    const committed =
      normalizeNow && parsed.valid && parsed.normalizedPath
        ? parsed.normalizedPath
        : nextRaw;
    value = committed;
    onchange?.(committed, validateJsonPathSpec(committed));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="JsonPathInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-52 flex-1 items-center">
      <Braces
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
        data-testid="svadmin-jsonpath-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitPath((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitPath(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-jsonpath-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'deterministic-path' &&
          'bg-success/15 text-success',
        analysis.posture === 'wildcard-fanout' && 'bg-warning/15 text-warning',
        (analysis.posture === 'recursive-scan-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'deterministic-path'
        ? 'RFC 9535 DIRECT'
        : analysis.posture === 'wildcard-fanout'
          ? 'MULTI-MATCH FANOUT'
          : analysis.posture === 'recursive-scan-risk'
            ? 'RECURSIVE SCAN (..)'
            : 'INVALID JSONPATH'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-jsonpath-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            analysis.normalizedPath === preset.path || value === preset.path
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitPath(preset.path, true)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-jsonpath-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      hops={analysis.segmentCount} · wildcard={analysis.hasWildcard ? 'yes' : 'no'} · filter={analysis.hasFilter ? 'yes' : 'no'} · recursive={analysis.hasRecursiveDescent ? 'yes' : 'no'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
