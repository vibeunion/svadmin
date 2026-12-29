<script module lang="ts">
  import {
    Kind,
    parse as parseGraphqlDocument,
    type ASTNode,
    type DocumentNode,
    type FragmentDefinitionNode,
    type OperationDefinitionNode,
    type SelectionSetNode,
    visit,
  } from 'graphql';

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

  const FORBIDDEN_GRAPHQL_NAMES = new Set(['__proto__', 'constructor', 'prototype']);

  /**
   * 基于 `graphql` 官方语法解析器构建真实 AST：
   * - 自动跳过 GraphQL 注释行，不再被注释内的花括号欺骗；
   * - 区分参数 Input Object 字面量 `{ filter: { ... } }` 与真实字段 `SelectionSet`，消除误报别名与虚高深度；
   * - 严格拦截非法词法标记（如 `query { !@$ }`）、SDL 类型定义与原型污染标识符。
   */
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

    let doc: DocumentNode;
    try {
      doc = parseGraphqlDocument(trimmed, { noLocation: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid GraphQL syntax.';
      return {
        valid: false,
        posture: 'invalid',
        operationType: 'anonymous',
        maxSelectionDepth: 0,
        aliasCount: 0,
        hasIntrospection: false,
        error: msg,
      };
    }

    let forbiddenHit: string | null = null;
    visit(doc, {
      Name(node: ASTNode & { readonly value: string }) {
        if (FORBIDDEN_GRAPHQL_NAMES.has(node.value)) {
          forbiddenHit = node.value;
          return false;
        }
        return undefined;
      },
    });
    if (forbiddenHit) {
      return {
        valid: false,
        posture: 'invalid',
        operationType: 'anonymous',
        maxSelectionDepth: 0,
        aliasCount: 0,
        hasIntrospection: false,
        error: `Unsafe prototype identifier "${forbiddenHit}" rejected in GraphQL selection set.`,
      };
    }

    const operations: OperationDefinitionNode[] = [];
    const fragments = new Map<string, FragmentDefinitionNode>();
    for (const def of doc.definitions) {
      if (def.kind === Kind.OPERATION_DEFINITION) {
        operations.push(def);
      } else if (def.kind === Kind.FRAGMENT_DEFINITION) {
        fragments.set(def.name.value, def);
      } else {
        return {
          valid: false,
          posture: 'invalid',
          operationType: 'anonymous',
          maxSelectionDepth: 0,
          aliasCount: 0,
          hasIntrospection: false,
          error: 'Only executable GraphQL operations and fragments are permitted (SDL definitions rejected).',
        };
      }
    }

    const primaryOp = operations[0];
    if (!primaryOp) {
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

    // 剥离前导注释与空白以准确识别匿名 `{ ... }` 简写查询与显式 `query { ... }`
    const strippedComments = trimmed.replace(/^(?:\s|#[^\r\n]*(?:\r?\n|$))+/u, '');
    const operationType: GraphqlSelectionSetParseResult['operationType'] =
      primaryOp.operation === 'query' && !primaryOp.name && strippedComments.startsWith('{')
        ? 'anonymous'
        : primaryOp.operation;

    let maxSelectionDepth = 0;
    let aliasCount = 0;
    let hasIntrospection = false;

    function walkSelectionSet(
      selSet: SelectionSetNode,
      depth: number,
      activeFragments: Set<string>,
    ): void {
      if (depth > maxSelectionDepth) maxSelectionDepth = depth;
      for (const sel of selSet.selections) {
        if (sel.kind === Kind.FIELD) {
          if (sel.alias) aliasCount += 1;
          if (sel.name.value === '__schema' || sel.name.value === '__type') {
            hasIntrospection = true;
          }
          if (sel.selectionSet) {
            walkSelectionSet(sel.selectionSet, depth + 1, activeFragments);
          }
        } else if (sel.kind === Kind.INLINE_FRAGMENT) {
          walkSelectionSet(sel.selectionSet, depth, activeFragments);
        } else if (sel.kind === Kind.FRAGMENT_SPREAD) {
          const fragName = sel.name.value;
          if (!activeFragments.has(fragName)) {
            const frag = fragments.get(fragName);
            if (frag) {
              const nextVisited = new Set(activeFragments);
              nextVisited.add(fragName);
              walkSelectionSet(frag.selectionSet, depth, nextVisited);
            }
          }
        }
      }
    }

    for (const op of operations) {
      walkSelectionSet(op.selectionSet, 1, new Set());
    }

    let posture: GraphqlSelectionSetPosture = 'bounded-persisted-query';
    if (hasIntrospection || maxSelectionDepth >= 6 || aliasCount >= 8) {
      posture = 'introspection-or-depth-bomb-risk';
    } else if (aliasCount >= 4 || maxSelectionDepth >= 4) {
      posture = 'alias-batch-amplification-watch';
    }

    return {
      valid: true,
      posture,
      operationType,
      maxSelectionDepth,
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
