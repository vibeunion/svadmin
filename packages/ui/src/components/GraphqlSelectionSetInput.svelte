<script module lang="ts">
  export type GraphqlSelectionSetPosture =
    | 'bounded-persisted-query'
    | 'alias-batch-amplification-watch'
    | 'introspection-or-depth-bomb-risk'
    | 'invalid';

  export interface GraphqlSelectionSetPresetOption {
    readonly label: string;
    readonly query: string;
  }

  export interface GraphqlSelectionSetParseResult {
    readonly valid: boolean;
    readonly posture: GraphqlSelectionSetPosture;
    readonly operationType: 'query' | 'mutation' | 'subscription' | 'anonymous';
    readonly maxSelectionDepth: number;
    readonly aliasCount: number;
    readonly hasIntrospection: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_GRAPHQL_SELECTION_SET_PRESETS: readonly GraphqlSelectionSetPresetOption[] =
    [
      {
        label: 'Bounded Persisted Query',
        query:
          'query GetTenantInvoice($id: ID!) { invoice(id: $id) { id totalMinor status } }',
      },
      {
        label: 'Alias Amplification Watch',
        query:
          'query BatchLookup { a1: user(id: "1") { id } a2: user(id: "2") { id } a3: user(id: "3") { id } a4: user(id: "4") { id } }',
      },
      {
        label: 'Introspection & Depth Bomb Risk',
        query:
          'query SchemaProbe { __schema { types { name fields { name type { name ofType { name } } } } } }',
      },
    ];

  const FORBIDDEN_GRAPHQL_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const INTROSPECTION_RE = /\b__(?:schema|type)\b/u;
  const ALIAS_RE = /\b[A-Za-z_][A-Za-z0-9_]*\s*:\s*[A-Za-z_][A-Za-z0-9_]*\s*(?:\(|\{)/gu;

  export function parseGraphqlSelectionSetSpec(
    rawInput: string,
  ): GraphqlSelectionSetParseResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        operationType: 'anonymous',
        maxSelectionDepth: 0,
        aliasCount: 0,
        hasIntrospection: false,
        error:
          'GraphQL operation or selection set is required (e.g. query GetOrder($id: ID!) { order(id: $id) { id } }).',
      };
    }

    if (trimmed.length > 4096) {
      return {
        valid: false,
        posture: 'invalid',
        operationType: 'anonymous',
        maxSelectionDepth: 0,
        aliasCount: 0,
        hasIntrospection: false,
        error: 'GraphQL query exceeds 4,096-character persisted-operation limit.',
      };
    }

    for (const bad of FORBIDDEN_GRAPHQL_TOKENS) {
      if (trimmed.includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          operationType: 'anonymous',
          maxSelectionDepth: 0,
          aliasCount: 0,
          hasIntrospection: false,
          error: `Unsafe prototype identifier "${bad}" rejected in GraphQL selection set.`,
        };
      }
    }

    const opMatch = /^\s*(?:(query|mutation|subscription)\b|\{)/u.exec(trimmed);
    if (!opMatch) {
      return {
        valid: false,
        posture: 'invalid',
        operationType: 'anonymous',
        maxSelectionDepth: 0,
        aliasCount: 0,
        hasIntrospection: false,
        error:
          'Expected GraphQL operation keyword (query, mutation, subscription) or anonymous selection set "{ ... }".',
      };
    }

    const operationType = (opMatch[1] ?? 'anonymous') as
      | 'query'
      | 'mutation'
      | 'subscription'
      | 'anonymous';

    let braceDepth = 0;
    let parenDepth = 0;
    let maxDepth = 0;
    let sawBrace = false;
    let inString = false;
    let escaped = false;

    for (const ch of trimmed) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (inString) continue;
      if (ch === '{') {
        sawBrace = true;
        braceDepth += 1;
        if (braceDepth > maxDepth) maxDepth = braceDepth;
      } else if (ch === '}') {
        braceDepth -= 1;
        if (braceDepth < 0) {
          return {
            valid: false,
            posture: 'invalid',
            operationType,
            maxSelectionDepth: maxDepth,
            aliasCount: 0,
            hasIntrospection: false,
            error: 'Unbalanced closing brace "}" in GraphQL selection set.',
          };
        }
      } else if (ch === '(') {
        parenDepth += 1;
      } else if (ch === ')') {
        parenDepth -= 1;
        if (parenDepth < 0) {
          return {
            valid: false,
            posture: 'invalid',
            operationType,
            maxSelectionDepth: maxDepth,
            aliasCount: 0,
            hasIntrospection: false,
            error: 'Unbalanced closing parenthesis ")" in GraphQL arguments.',
          };
        }
      }
    }

    if (inString || !sawBrace || braceDepth !== 0 || parenDepth !== 0) {
      return {
        valid: false,
        posture: 'invalid',
        operationType,
        maxSelectionDepth: maxDepth,
        aliasCount: 0,
        hasIntrospection: false,
        error: inString
          ? 'Unterminated string literal in GraphQL operation.'
          : 'Unbalanced braces or missing selection set "{ ... }" in GraphQL operation.',
      };
    }

    // Strip variable header ($id: ID!) before counting field aliases
    const bodyStart = trimmed.indexOf('{');
    const selectionBody = bodyStart >= 0 ? trimmed.slice(bodyStart) : trimmed;
    const aliasCount = (selectionBody.match(ALIAS_RE) ?? []).length;
    const hasIntrospection = INTROSPECTION_RE.test(selectionBody);

    let posture: GraphqlSelectionSetPosture = 'bounded-persisted-query';
    if (hasIntrospection || maxDepth >= 6 || aliasCount >= 8) {
      posture = 'introspection-or-depth-bomb-risk';
    } else if (aliasCount >= 4 || maxDepth >= 4) {
      posture = 'alias-batch-amplification-watch';
    }

    return {
      valid: true,
      posture,
      operationType,
      maxSelectionDepth: maxDepth,
      aliasCount,
      hasIntrospection,
    };
  }
</script>

<script lang="ts">
  import Braces from '@lucide/svelte/icons/braces';
  import { cn } from '../utils.js';

  export interface GraphqlSelectionSetInputProps {
    value?: string | undefined;
    presets?: readonly GraphqlSelectionSetPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((query: string, analysis: GraphqlSelectionSetParseResult) => void)
      | undefined;
  }

  let {
    value = $bindable(
      'query GetTenantInvoice($id: ID!) { invoice(id: $id) { id totalMinor status } }',
    ),
    presets = DEFAULT_GRAPHQL_SELECTION_SET_PRESETS,
    placeholder = 'query GetOrder($id: ID!) { order(id: $id) { id status } }',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'GraphQL operation selection-set input',
    class: className = '',
    onchange,
  }: GraphqlSelectionSetInputProps = $props();

  const analysis = $derived(parseGraphqlSelectionSetSpec(value));

  function commitQuery(nextRaw: string): void {
    if (disabled || readonly) return;
    value = nextRaw;
    onchange?.(nextRaw, parseGraphqlSelectionSetSpec(nextRaw));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="GraphqlSelectionSetInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-56 flex-1 items-center">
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
        data-testid="svadmin-graphql-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitQuery((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-graphql-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'bounded-persisted-query' &&
          'bg-success/15 text-success',
        analysis.posture === 'alias-batch-amplification-watch' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'introspection-or-depth-bomb-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'bounded-persisted-query'
        ? 'BOUNDED GRAPHQL'
        : analysis.posture === 'alias-batch-amplification-watch'
          ? 'ALIAS BATCH WATCH'
          : analysis.posture === 'introspection-or-depth-bomb-risk'
            ? 'INTROSPECTION / DEPTH RISK'
            : 'INVALID GRAPHQL'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-graphql-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.query
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitQuery(preset.query)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-graphql-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      op={analysis.operationType} · depth={analysis.maxSelectionDepth} · aliases={analysis.aliasCount} · introspection={analysis.hasIntrospection ? 'yes' : 'no'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
