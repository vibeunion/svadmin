<script module lang="ts">
  export type K8sSelectorPosture =
    | 'exact-equality-pinned'
    | 'set-scoped'
    | 'match-all-unbounded'
    | 'invalid';

  export interface K8sLabelRequirement {
    readonly key: string;
    readonly operator: '=' | '!=' | 'in' | 'notin' | 'exists' | 'does-not-exist';
    readonly values: readonly string[];
  }

  export interface K8sLabelSelectorPresetOption {
    readonly label: string;
    readonly selector: string;
  }

  export interface K8sLabelSelectorValidationResult {
    readonly valid: boolean;
    readonly posture: K8sSelectorPosture;
    readonly normalizedSelector?: string | undefined;
    readonly requirements: readonly K8sLabelRequirement[];
    readonly error?: string | undefined;
  }

  export const DEFAULT_K8S_LABEL_SELECTOR_PRESETS: readonly K8sLabelSelectorPresetOption[] =
    [
      {
        label: 'Exact Workload Match',
        selector: 'app.kubernetes.io/name=ledger-api,tier=backend',
      },
      {
        label: 'Multi-Env Set Scope',
        selector: 'app=checkout,env in (prod,staging),!canary',
      },
      {
        label: 'Wildcard Match-All Risk',
        selector: '!spot-preemptible',
      },
    ];

  const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
  const DNS_SUBDOMAIN_RE =
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/u;
  const LABEL_NAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9_.-]{0,61}[A-Za-z0-9])?$/u;
  const LABEL_VALUE_RE = /^(?:[A-Za-z0-9](?:[A-Za-z0-9_.-]{0,61}[A-Za-z0-9])?)?$/u;

  function isValidK8sLabelKey(rawKey: string): boolean {
    if (!rawKey || FORBIDDEN_KEYS.has(rawKey)) return false;
    const parts = rawKey.split('/');
    if (parts.length > 2) return false;
    if (parts.length === 2) {
      const [prefix, name] = parts;
      if (!prefix || prefix.length > 253 || !DNS_SUBDOMAIN_RE.test(prefix)) {
        return false;
      }
      return Boolean(name && name.length <= 63 && LABEL_NAME_RE.test(name));
    }
    return rawKey.length <= 63 && LABEL_NAME_RE.test(rawKey);
  }

  function splitSelectorClauses(expr: string): string[] | null {
    const out: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < expr.length; i += 1) {
      const ch = expr[i];
      if (ch === '(') depth += 1;
      else if (ch === ')') {
        depth -= 1;
        if (depth < 0) return null;
      } else if (ch === ',' && depth === 0) {
        out.push(expr.slice(start, i).trim());
        start = i + 1;
      }
    }
    if (depth !== 0) return null;
    out.push(expr.slice(start).trim());
    return out;
  }

  export function parseK8sLabelSelectorSpec(
    rawInput: string,
  ): K8sLabelSelectorValidationResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: true,
        posture: 'match-all-unbounded',
        normalizedSelector: '',
        requirements: [],
      };
    }

    const clauses = splitSelectorClauses(trimmed);
    if (!clauses || clauses.some((c) => c.length === 0)) {
      return {
        valid: false,
        posture: 'invalid',
        requirements: [],
        error: 'Malformed comma-separated or parenthesized Kubernetes label selector.',
      };
    }

    const requirements: K8sLabelRequirement[] = [];
    const normalizedParts: string[] = [];

    for (const clause of clauses) {
      const setMatch =
        /^([^\s,!=()]+)\s+(in|notin)\s*\(([^)]*)\)$/u.exec(clause);
      if (setMatch) {
        const key = setMatch[1] ?? '';
        const op = setMatch[2] as 'in' | 'notin';
        const rawVals = (setMatch[3] ?? '')
          .split(',')
          .map((v) => v.trim())
          .filter((v) => v.length > 0);
        if (!isValidK8sLabelKey(key) || rawVals.length === 0) {
          return {
            valid: false,
            posture: 'invalid',
            requirements: [],
            error: `Invalid Kubernetes set selector clause "${clause}".`,
          };
        }
        for (const val of rawVals) {
          if (!LABEL_VALUE_RE.test(val)) {
            return {
              valid: false,
              posture: 'invalid',
              requirements: [],
              error: `Invalid RFC 1123 label value "${val}" in "${clause}".`,
            };
          }
        }
        requirements.push({ key, operator: op, values: rawVals });
        normalizedParts.push(`${key} ${op} (${rawVals.join(',')})`);
        continue;
      }

      const eqMatch = /^([^\s,!=()]+)\s*(!=|==|=)\s*([^\s,!=()]*)$/u.exec(clause);
      if (eqMatch) {
        const key = eqMatch[1] ?? '';
        const opRaw = eqMatch[2] ?? '=';
        const val = eqMatch[3] ?? '';
        if (!isValidK8sLabelKey(key) || !LABEL_VALUE_RE.test(val)) {
          return {
            valid: false,
            posture: 'invalid',
            requirements: [],
            error: `Invalid Kubernetes equality selector "${clause}".`,
          };
        }
        const op: '=' | '!=' = opRaw === '!=' ? '!=' : '=';
        requirements.push({ key, operator: op, values: [val] });
        normalizedParts.push(`${key}${op}${val}`);
        continue;
      }

      if (clause.startsWith('!')) {
        const key = clause.slice(1).trim();
        if (!isValidK8sLabelKey(key)) {
          return {
            valid: false,
            posture: 'invalid',
            requirements: [],
            error: `Invalid negative existence key "${clause}".`,
          };
        }
        requirements.push({ key, operator: 'does-not-exist', values: [] });
        normalizedParts.push(`!${key}`);
        continue;
      }

      if (!isValidK8sLabelKey(clause)) {
        return {
          valid: false,
          posture: 'invalid',
          requirements: [],
          error: `Invalid Kubernetes label key "${clause}".`,
        };
      }
      requirements.push({ key: clause, operator: 'exists', values: [] });
      normalizedParts.push(clause);
    }

    const hasPositiveAnchor = requirements.some(
      (r) => r.operator === '=' || r.operator === 'in' || r.operator === 'exists',
    );
    const hasSetOrNegation = requirements.some((r) => r.operator !== '=');
    let posture: K8sSelectorPosture = 'exact-equality-pinned';
    if (!hasPositiveAnchor) {
      posture = 'match-all-unbounded';
    } else if (hasSetOrNegation) {
      posture = 'set-scoped';
    }

    return {
      valid: true,
      posture,
      normalizedSelector: normalizedParts.join(','),
      requirements,
    };
  }
</script>

<script lang="ts">
  import Tags from '@lucide/svelte/icons/tags';
  import { cn } from '../utils.js';

  export interface K8sLabelSelectorInputProps {
    value?: string | undefined;
    presets?: readonly K8sLabelSelectorPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          selector: string,
          analysis: K8sLabelSelectorValidationResult,
        ) => void)
      | undefined;
  }

  let {
    value = $bindable('app.kubernetes.io/name=ledger-api,tier=backend'),
    presets = DEFAULT_K8S_LABEL_SELECTOR_PRESETS,
    placeholder = 'app.kubernetes.io/name=api,env in (prod,staging)',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'Kubernetes label selector input',
    class: className = '',
    onchange,
  }: K8sLabelSelectorInputProps = $props();

  const analysis = $derived(parseK8sLabelSelectorSpec(value));

  function commitSelector(nextRaw: string, normalizeNow = false): void {
    if (disabled || readonly) return;
    const parsed = parseK8sLabelSelectorSpec(nextRaw);
    const committed =
      normalizeNow && parsed.valid && parsed.normalizedSelector !== undefined
        ? parsed.normalizedSelector
        : nextRaw;
    value = committed;
    onchange?.(committed, parseK8sLabelSelectorSpec(committed));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="K8sLabelSelectorInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-56 flex-1 items-center">
      <Tags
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
        data-testid="svadmin-k8sselector-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) =>
          commitSelector((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitSelector(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-k8sselector-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'exact-equality-pinned' &&
          'bg-success/15 text-success',
        analysis.posture === 'set-scoped' && 'bg-warning/15 text-warning',
        (analysis.posture === 'match-all-unbounded' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'exact-equality-pinned'
        ? 'EXACT EQUALITY'
        : analysis.posture === 'set-scoped'
          ? 'SET SCOPED'
          : analysis.posture === 'match-all-unbounded'
            ? 'UNBOUNDED MATCH-ALL'
            : 'INVALID SELECTOR'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-k8sselector-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            analysis.normalizedSelector === preset.selector ||
              value === preset.selector
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitSelector(preset.selector, true)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-k8sselector-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      clauses={analysis.requirements.length} · keys={analysis.requirements.map((r) => r.key).join(',') || 'match-all'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
