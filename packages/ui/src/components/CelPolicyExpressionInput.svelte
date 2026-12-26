<script module lang="ts">
  export type CelPolicyExpressionPosture =
    | 'deterministic-bounded-cel'
    | 'nested-comprehension-watch'
    | 'tautology-or-unsafe-ident-risk'
    | 'invalid';

  export interface CelPolicyExpressionPresetOption {
    readonly label: string;
    readonly expression: string;
  }

  export interface CelPolicyExpressionParseResult {
    readonly valid: boolean;
    readonly posture: CelPolicyExpressionPosture;
    readonly macroCount: number;
    readonly maxNestingDepth: number;
    readonly isTautology: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_CEL_POLICY_EXPRESSION_PRESETS: readonly CelPolicyExpressionPresetOption[] =
    [
      {
        label: 'Deterministic mTLS RBAC',
        expression:
          'request.auth.claims.iss == "https://idp.corp.example" && resource.tenant_id == request.auth.claims.tid',
      },
      {
        label: 'Nested Macro Comprehension Watch',
        expression:
          'request.roles.exists(r, r.permissions.all(p, p.scopes.exists(s, s == "ledger:approve")))',
      },
      {
        label: 'Tautology Allow-All Risk',
        expression: 'true',
      },
    ];

  const FORBIDDEN_CEL_TOKENS = [
    '__proto__',
    'constructor',
    'prototype',
    'eval(',
    'Function(',
  ];
  const CEL_MACRO_RE = /\.(?:all|exists|exists_one|filter|map)\s*\(/gu;

  export function parseCelPolicyExpressionSpec(
    rawInput: string,
  ): CelPolicyExpressionParseResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        macroCount: 0,
        maxNestingDepth: 0,
        isTautology: false,
        error:
          'CEL policy expression is required (e.g. request.auth.claims.tid == resource.tenant_id).',
      };
    }

    if (trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        macroCount: 0,
        maxNestingDepth: 0,
        isTautology: false,
        error: 'CEL policy expression exceeds 2,048-character admission limit.',
      };
    }

    for (const bad of FORBIDDEN_CEL_TOKENS) {
      if (trimmed.includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          macroCount: 0,
          maxNestingDepth: 0,
          isTautology: false,
          error: `Unsafe prototype or dynamic-eval identifier "${bad}" rejected in CEL expression.`,
        };
      }
    }

    // Verify balanced quotes & parentheses/brackets/braces
    const stack: string[] = [];
    let inQuote: '"' | "'" | null = null;
    let escaped = false;
    let maxDepth = 0;

    for (const ch of trimmed) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (inQuote) {
        if (ch === inQuote) inQuote = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        inQuote = ch;
        continue;
      }
      if (ch === '(' || ch === '[' || ch === '{') {
        stack.push(ch);
        if (stack.length > maxDepth) maxDepth = stack.length;
      } else if (ch === ')' || ch === ']' || ch === '}') {
        const open = stack.pop();
        const ok =
          (open === '(' && ch === ')') ||
          (open === '[' && ch === ']') ||
          (open === '{' && ch === '}');
        if (!ok) {
          return {
            valid: false,
            posture: 'invalid',
            macroCount: 0,
            maxNestingDepth: maxDepth,
            isTautology: false,
            error: `Unbalanced closing delimiter "${ch}" in CEL policy expression.`,
          };
        }
      }
    }

    if (inQuote || stack.length > 0) {
      return {
        valid: false,
        posture: 'invalid',
        macroCount: 0,
        maxNestingDepth: maxDepth,
        isTautology: false,
        error: inQuote
          ? 'Unterminated string literal in CEL policy expression.'
          : 'Unclosed parenthesis, bracket, or map literal in CEL policy expression.',
      };
    }

    const macroMatches = trimmed.match(CEL_MACRO_RE) ?? [];
    const macroCount = macroMatches.length;
    const compact = trimmed.replace(/\s+/gu, '');
    const isTautology =
      compact === 'true' ||
      compact === '!false' ||
      compact === '1==1' ||
      compact.endsWith('||true');

    let posture: CelPolicyExpressionPosture = 'deterministic-bounded-cel';
    if (isTautology) {
      posture = 'tautology-or-unsafe-ident-risk';
    } else if (macroCount >= 3 || maxDepth > 6) {
      posture = 'nested-comprehension-watch';
    }

    return {
      valid: true,
      posture,
      macroCount,
      maxNestingDepth: maxDepth,
      isTautology,
    };
  }
</script>

<script lang="ts">
  import ShieldCheck from '@lucide/svelte/icons/shield-check';
  import { cn } from '../utils.js';

  export interface CelPolicyExpressionInputProps {
    value?: string | undefined;
    presets?: readonly CelPolicyExpressionPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((expression: string, analysis: CelPolicyExpressionParseResult) => void)
      | undefined;
  }

  let {
    value = $bindable(
      'request.auth.claims.iss == "https://idp.corp.example" && resource.tenant_id == request.auth.claims.tid',
    ),
    presets = DEFAULT_CEL_POLICY_EXPRESSION_PRESETS,
    placeholder = 'request.auth.claims.tid == resource.tenant_id',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'CEL admission policy expression input',
    class: className = '',
    onchange,
  }: CelPolicyExpressionInputProps = $props();

  const analysis = $derived(parseCelPolicyExpressionSpec(value));

  function commitExpr(nextRaw: string): void {
    if (disabled || readonly) return;
    value = nextRaw;
    onchange?.(nextRaw, parseCelPolicyExpressionSpec(nextRaw));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="CelPolicyExpressionInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-56 flex-1 items-center">
      <ShieldCheck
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
        data-testid="svadmin-cel-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitExpr((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-cel-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'deterministic-bounded-cel' &&
          'bg-success/15 text-success',
        analysis.posture === 'nested-comprehension-watch' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'tautology-or-unsafe-ident-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'deterministic-bounded-cel'
        ? 'BOUNDED CEL'
        : analysis.posture === 'nested-comprehension-watch'
          ? 'COMPREHENSION WATCH'
          : analysis.posture === 'tautology-or-unsafe-ident-risk'
            ? 'TAUTOLOGY ALLOW-ALL'
            : 'INVALID CEL'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-cel-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.expression
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitExpr(preset.expression)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-cel-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      macros={analysis.macroCount} · depth={analysis.maxNestingDepth} · tautology={analysis.isTautology ? 'yes' : 'no'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
