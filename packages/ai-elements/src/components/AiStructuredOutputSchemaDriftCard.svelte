<script module lang="ts">
  export type AiStructuredOutputSchemaSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'fields'
    | 'actions';

  export type AiSchemaDecodingMode =
    | 'strict-cfg-grammar'
    | 'json-schema-response-format'
    | 'prompt-coerced-json'
    | 'tool-call-unconstrained';

  export type AiSchemaFieldDriftVerdict =
    | 'conforms-strict'
    | 'coerced-type-fallback'
    | 'enum-hallucination-blocked'
    | 'required-field-omitted';

  export type AiStructuredOutputPosture =
    | 'grammar-locked-clean'
    | 'coercion-fallback-watch'
    | 'schema-violation-fenced'
    | 'validating-payload';

  export interface AiStructuredOutputFieldItem {
    readonly id: string;
    readonly jsonPointer: string;
    readonly expectedType: string;
    readonly decodingMode: AiSchemaDecodingMode;
    readonly coercionCount: number;
    readonly enumViolationCount: number;
    readonly requiredOmittedCount: number;
    readonly verdict: AiSchemaFieldDriftVerdict;
  }

  export interface AiStructuredOutputSchemaSummaryInput {
    readonly posture: AiStructuredOutputPosture;
    readonly maxCoercionBudget?: number | undefined;
    readonly fields?: readonly AiStructuredOutputFieldItem[] | undefined;
  }

  export interface AiStructuredOutputSchemaSummary {
    readonly posture: AiStructuredOutputPosture;
    readonly fieldCount: number;
    readonly strictGrammarCount: number;
    readonly totalCoercions: number;
    readonly enumHallucinationFields: number;
    readonly requiredOmittedFields: number;
    readonly safeToCommitPayload: boolean;
  }

  export function computeAiStructuredOutputSchemaSummary(
    input: AiStructuredOutputSchemaSummaryInput,
  ): AiStructuredOutputSchemaSummary {
    const fields = input.fields ?? [];
    const maxCoercionBudget = Math.max(0, input.maxCoercionBudget ?? 2);

    let strictGrammarCount = 0;
    let totalCoercions = 0;
    let enumHallucinationFields = 0;
    let requiredOmittedFields = 0;

    for (const f of fields) {
      if (f.decodingMode === 'strict-cfg-grammar') strictGrammarCount += 1;
      totalCoercions += Math.max(0, f.coercionCount);
      if (
        f.enumViolationCount > 0 ||
        f.verdict === 'enum-hallucination-blocked'
      ) {
        enumHallucinationFields += 1;
      }
      if (
        f.requiredOmittedCount > 0 ||
        f.verdict === 'required-field-omitted'
      ) {
        requiredOmittedFields += 1;
      }
    }

    return {
      posture: input.posture,
      fieldCount: fields.length,
      strictGrammarCount,
      totalCoercions,
      enumHallucinationFields,
      requiredOmittedFields,
      safeToCommitPayload:
        enumHallucinationFields === 0 &&
        requiredOmittedFields === 0 &&
        totalCoercions <= maxCoercionBudget &&
        input.posture !== 'schema-violation-fenced' &&
        input.posture !== 'validating-payload',
    };
  }

  export interface AiStructuredOutputSchemaDriftCardProps {
    contractId?: string | undefined;
    title: string;
    schemaDigest?: string | undefined;
    posture: AiStructuredOutputPosture;
    maxCoercionBudget?: number | undefined;
    fields?: readonly AiStructuredOutputFieldItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onPinStrictGrammar?: ((contractId: string | undefined) => void) | undefined;
    onQuarantineViolations?:
      | ((contractId: string | undefined) => void)
      | undefined;
    onRerunValidator?: ((contractId: string | undefined) => void) | undefined;
    onInspectField?:
      | ((fieldId: string, contractId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiStructuredOutputSchemaSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiStructuredOutputSchemaSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    Braces,
    ChevronDown,
    Lock,
    RefreshCw,
    ShieldAlert,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import {
    resolveAISemanticContext,
    useAIProviderContext,
  } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    contractId,
    title,
    schemaDigest = 'sha256:7f4e91c2',
    posture,
    maxCoercionBudget = 2,
    fields = [],
    collapsible = true,
    defaultExpanded = true,
    onPinStrictGrammar,
    onQuarantineViolations,
    onRerunValidator,
    onInspectField,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiStructuredOutputSchemaDriftCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiStructuredOutputSchemaSlot>(
      aiContext,
      'AiStructuredOutputSchemaDriftCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let fieldFilter = $state<'all' | 'violations' | 'coerced' | 'strict'>('all');

  const summary = $derived(
    computeAiStructuredOutputSchemaSummary({
      posture,
      maxCoercionBudget,
      fields,
    }),
  );

  const visibleFields = $derived(
    fieldFilter === 'all'
      ? fields
      : fieldFilter === 'violations'
        ? fields.filter(
            (f) =>
              f.enumViolationCount > 0 ||
              f.requiredOmittedCount > 0 ||
              f.verdict === 'enum-hallucination-blocked' ||
              f.verdict === 'required-field-omitted',
          )
        : fieldFilter === 'coerced'
          ? fields.filter(
              (f) =>
                f.coercionCount > 0 || f.verdict === 'coerced-type-fallback',
            )
          : fields.filter((f) => f.decodingMode === 'strict-cfg-grammar'),
  );

  function postureBadgeClass(p: AiStructuredOutputPosture): string {
    if (p === 'grammar-locked-clean') return 'bg-success/15 text-success';
    if (p === 'coercion-fallback-watch' || p === 'validating-payload') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiStructuredOutputPosture): string {
    if (!isZh) return p;
    if (p === 'grammar-locked-clean') return 'CFG 语法严格锁定';
    if (p === 'coercion-fallback-watch') return '隐式类型强转待审';
    if (p === 'validating-payload') return '结构化契约校验中';
    return '枚举幻觉/缺漏拦截';
  }

  function verdictBadgeClass(v: AiSchemaFieldDriftVerdict): string {
    if (v === 'conforms-strict') return 'bg-success/15 text-success';
    if (v === 'coerced-type-fallback') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handlePinGrammar(): void {
    onPinStrictGrammar?.(contractId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiStructuredOutputSchemaDriftCard',
      value: 'schema_drift_pin_strict_grammar',
      ...(contractId !== undefined ? { targetId: contractId } : {}),
    });
  }

  function handleQuarantine(): void {
    onQuarantineViolations?.(contractId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiStructuredOutputSchemaDriftCard',
      value: 'schema_drift_quarantine_violations',
      ...(contractId !== undefined ? { targetId: contractId } : {}),
    });
  }

  function handleRerun(): void {
    onRerunValidator?.(contractId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiStructuredOutputSchemaDriftCard',
      value: 'schema_drift_rerun_validator',
      ...(contractId !== undefined ? { targetId: contractId } : {}),
    });
  }

  function handleInspect(fieldId: string): void {
    onInspectField?.(fieldId, contractId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiStructuredOutputSchemaDriftCard',
      value: `schema_drift_inspect_field:${fieldId}`,
      ...(contractId !== undefined ? { targetId: contractId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="structured-output-schema-drift-card"
  data-posture={posture}
  data-commit-safe={summary.safeToCommitPayload ? 'true' : 'false'}
  data-testid="ai-structured-output-schema-drift-card"
  class={cn(
    'flex flex-col gap-3 rounded-[2px] border border-border bg-card p-4 text-card-foreground',
    semantic.classes.root,
    className,
  )}
  style={style ?? semantic.styles.root}
>
  <header
    class={cn(
      'flex flex-wrap items-center justify-between gap-2',
      semantic.classes.header,
    )}
    style={semantic.styles.header}
  >
    <div class="flex min-w-0 items-center gap-2">
      <Braces class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {schemaDigest} · strictCfg {summary.strictGrammarCount}/{summary.fieldCount} · coercions {summary.totalCoercions}/{maxCoercionBudget}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="schema-drift-posture-badge"
        class={cn(
          'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
          postureBadgeClass(posture),
        )}
      >
        {postureLabel(posture)}
      </span>

      {#if collapsible}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={isZh ? '折叠或展开字段契约列表' : 'Toggle schema fields'}
          data-testid="schema-drift-collapse-toggle"
          class="inline-flex size-7 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-muted/40 text-muted-foreground transition-colors hover:text-foreground"
          onclick={() => (expanded = !expanded)}
        >
          <ChevronDown
            class={cn(
              'size-3.5 transition-transform',
              !expanded && '-rotate-90',
            )}
            aria-hidden="true"
          />
        </button>
      {/if}
    </div>
  </header>

  <div
    data-testid="schema-drift-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? 'CFG 语法约束字段' : 'CFG Grammar Locked'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-success"
        data-testid="schema-drift-strict-count"
      >
        {summary.strictGrammarCount}/{summary.fieldCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '类型隐式强转' : 'Type Coercions'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.totalCoercions > maxCoercionBudget
            ? 'text-warning'
            : 'text-foreground',
        )}
        data-testid="schema-drift-coercion-count"
      >
        {summary.totalCoercions}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '枚举幻觉字段' : 'Enum Hallucinations'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.enumHallucinationFields > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="schema-drift-enum-count"
      >
        {summary.enumHallucinationFields}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '必填字段缺漏' : 'Required Omitted'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.requiredOmittedFields > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="schema-drift-omitted-count"
      >
        {summary.requiredOmittedFields}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.fields)}
      style={semantic.styles.fields}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'violations', 'coerced', 'strict'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={fieldFilter === tab}
            data-testid="schema-drift-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              fieldFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (fieldFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleFields as fld (fld.id)}
          <li>
            <button
              type="button"
              data-testid="schema-drift-item-{fld.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(fld.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {fld.jsonPointer} ({fld.expectedType}) [{fld.decodingMode}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(fld.verdict),
                  )}
                >
                  {fld.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                coercions={fld.coercionCount} · enumViolations={fld.enumViolationCount} · omitted={fld.requiredOmittedCount}
              </span>
            </button>
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  <footer
    class={cn(
      'flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5',
      semantic.classes.actions,
    )}
    style={semantic.styles.actions}
  >
    {#if onRerunValidator}
      <button
        type="button"
        data-testid="schema-drift-rerun-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleRerun}
      >
        <RefreshCw class="size-3.5" aria-hidden="true" />
        {isZh ? '重跑结构化校验' : 'Re-validate Payload'}
      </button>
    {/if}

    {#if onQuarantineViolations}
      <button
        type="button"
        data-testid="schema-drift-quarantine-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleQuarantine}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '隔离幻觉枚举负载' : 'Quarantine Drifted Output'}
      </button>
    {/if}

    {#if onPinStrictGrammar}
      <button
        type="button"
        disabled={!summary.safeToCommitPayload}
        data-testid="schema-drift-pin-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
        onclick={handlePinGrammar}
      >
        <Lock class="size-3.5" aria-hidden="true" />
        {isZh ? '锁定 CFG 并提交负载' : 'Lock CFG & Commit Payload'}
      </button>
    {/if}
  </footer>
</section>
