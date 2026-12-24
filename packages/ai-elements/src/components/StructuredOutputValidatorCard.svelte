<script module lang="ts">
  export type StructuredOutputSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'issues'
    | 'payload'
    | 'actions';

  export type StructuredOutputSchemaFormat =
    | 'json-schema'
    | 'typebox'
    | 'zod'
    | 'openui-ast';

  export type StructuredOutputValidationStatus =
    | 'valid'
    | 'repaired'
    | 'invalid'
    | 'streaming';

  export type StructuredOutputIssueSeverity = 'error' | 'warning' | 'fixed';

  export interface StructuredOutputValidationIssue {
    readonly id: string;
    readonly path: string;
    readonly expected: string;
    readonly actual?: string | undefined;
    readonly message: string;
    readonly severity: StructuredOutputIssueSeverity;
  }

  export interface StructuredOutputSummaryInput {
    readonly status: StructuredOutputValidationStatus;
    readonly totalFields: number;
    readonly retryAttempts?: number | undefined;
    readonly latencyMs?: number | undefined;
    readonly issues?: readonly StructuredOutputValidationIssue[] | undefined;
  }

  export interface StructuredOutputSummary {
    readonly status: StructuredOutputValidationStatus;
    readonly totalFields: number;
    readonly validFields: number;
    readonly conformancePercent: number;
    readonly errorCount: number;
    readonly warningCount: number;
    readonly autoFixedCount: number;
    readonly retryAttempts: number;
    readonly latencyMs: number;
    readonly requiresIntervention: boolean;
  }

  export function computeStructuredOutputSummary(
    input: StructuredOutputSummaryInput,
  ): StructuredOutputSummary {
    const totalFields = Math.max(0, Math.trunc(input.totalFields));
    let errorCount = 0;
    let warningCount = 0;
    let autoFixedCount = 0;

    for (const issue of input.issues ?? []) {
      if (issue.severity === 'error') errorCount += 1;
      else if (issue.severity === 'warning') warningCount += 1;
      else if (issue.severity === 'fixed') autoFixedCount += 1;
    }

    const validFields = Math.max(0, totalFields - errorCount);
    const conformancePercent =
      totalFields > 0 ? Math.round((validFields / totalFields) * 100) : errorCount > 0 ? 0 : 100;

    const retryAttempts =
      typeof input.retryAttempts === 'number' && Number.isFinite(input.retryAttempts)
        ? Math.max(0, Math.trunc(input.retryAttempts))
        : 0;
    const latencyMs =
      typeof input.latencyMs === 'number' && Number.isFinite(input.latencyMs)
        ? Math.max(0, Math.round(input.latencyMs))
        : 0;

    return {
      status: input.status,
      totalFields,
      validFields,
      conformancePercent,
      errorCount,
      warningCount,
      autoFixedCount,
      retryAttempts,
      latencyMs,
      requiresIntervention: input.status === 'invalid' || errorCount > 0,
    };
  }

  export interface StructuredOutputValidatorCardProps {
    validationId?: string | undefined;
    title: string;
    schemaName?: string | undefined;
    format?: StructuredOutputSchemaFormat | undefined;
    status: StructuredOutputValidationStatus;
    totalFields: number;
    retryAttempts?: number | undefined;
    latencyMs?: number | undefined;
    issues?: readonly StructuredOutputValidationIssue[] | undefined;
    payloadPreview?: string | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onAutoRepair?: ((validationId: string | undefined) => void) | undefined;
    onAcceptFallback?: ((validationId: string | undefined) => void) | undefined;
    onCopyPayload?: ((payload: string) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<StructuredOutputSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<StructuredOutputSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { Check, ChevronDown, Copy, FileCheck2, ShieldAlert, WandSparkles } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    validationId,
    title,
    schemaName,
    format = 'json-schema',
    status,
    totalFields,
    retryAttempts,
    latencyMs,
    issues = [],
    payloadPreview,
    collapsible = true,
    defaultExpanded = true,
    onAutoRepair,
    onAcceptFallback,
    onCopyPayload,
    classNames,
    styles,
    class: className = '',
    style,
  }: StructuredOutputValidatorCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<StructuredOutputSemanticSlot>(
      aiContext,
      'StructuredOutputValidatorCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let issueFilter = $state<'all' | StructuredOutputIssueSeverity>('all');
  let copied = $state(false);

  const summary = $derived(
    computeStructuredOutputSummary({
      status,
      totalFields,
      retryAttempts,
      latencyMs,
      issues,
    }),
  );

  const visibleIssues = $derived(
    issueFilter === 'all'
      ? issues
      : issues.filter((it) => it.severity === issueFilter),
  );

  function statusBadgeClass(st: StructuredOutputValidationStatus): string {
    if (st === 'valid') return 'bg-success/15 text-success';
    if (st === 'repaired') return 'bg-info/15 text-info';
    if (st === 'streaming') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function statusLabel(st: StructuredOutputValidationStatus): string {
    if (!isZh) return st;
    if (st === 'valid') return '校验通过';
    if (st === 'repaired') return '已自动修复';
    if (st === 'streaming') return '流式校验中';
    return '契约违例';
  }

  function issueBadgeClass(sev: StructuredOutputIssueSeverity): string {
    if (sev === 'error') return 'bg-destructive/15 text-destructive';
    if (sev === 'warning') return 'bg-warning/15 text-warning';
    return 'bg-success/15 text-success';
  }

  function handleCopy(): void {
    if (!payloadPreview) return;
    copied = true;
    onCopyPayload?.(payloadPreview);
    aiContext.telemetry.onCopy?.({
      component: 'StructuredOutputValidatorCard',
      text: payloadPreview,
    });
  }

  function handleAutoRepair(): void {
    onAutoRepair?.(validationId);
    aiContext.telemetry.onFeedback?.({
      component: 'StructuredOutputValidatorCard',
      value: 'auto_repair_schema',
      ...(validationId !== undefined ? { targetId: validationId } : {}),
    });
  }

  function handleAcceptFallback(): void {
    onAcceptFallback?.(validationId);
    aiContext.telemetry.onFeedback?.({
      component: 'StructuredOutputValidatorCard',
      value: 'accept_fallback_payload',
      ...(validationId !== undefined ? { targetId: validationId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-3.5 text-foreground shadow-xs',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="StructuredOutputValidatorCard"
  data-slot="structured-output-root"
  data-schema-format={format}
  data-validation-status={status}
  data-testid="ai-structured-output-validator-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="structured-output-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      {#if summary.requiresIntervention}
        <ShieldAlert class="size-4 shrink-0 text-destructive" aria-hidden="true" />
      {:else}
        <FileCheck2 class="size-4 shrink-0 text-primary" aria-hidden="true" />
      {/if}
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
          {format}
        </span>
        {#if schemaName}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {schemaName}
          </code>
        {/if}
        <span
          data-testid="ai-structured-output-status-badge"
          class={cn(
            'rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
            statusBadgeClass(status),
          )}
        >
          {statusLabel(status)}
        </span>
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起结构化输出校验卡' : 'Collapse structured output validator card')
          : (isZh ? '展开结构化输出校验卡' : 'Expand structured output validator card')}
        data-testid="ai-structured-output-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn(
            'size-3.5 transition-transform duration-150',
            !expanded && '-rotate-90',
          )}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  <div
    class={cn(
      'flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums',
      semantic.classes['summary'],
    )}
    style={semantic.styles['summary']}
    data-slot="structured-output-summary"
  >
    <div class="flex flex-wrap items-center gap-2 text-muted-foreground">
      <span>
        {isZh ? '契约符合率' : 'conformance'}
        <strong class="text-foreground">{summary.conformancePercent}%</strong>
        ({summary.validFields}/{summary.totalFields})
      </span>
      {#if summary.errorCount > 0}
        <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-[10px] font-semibold text-destructive">
          {summary.errorCount} {isZh ? '项违例' : 'errors'}
        </span>
      {/if}
      {#if summary.autoFixedCount > 0}
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-[10px] font-semibold text-success">
          {summary.autoFixedCount} {isZh ? '项已自愈' : 'repaired'}
        </span>
      {/if}
    </div>

    <div class="flex flex-wrap items-center gap-1.5 text-muted-foreground">
      {#if summary.retryAttempts > 0}
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-[10px]">
          {isZh ? '重试' : 'retries'} ×{summary.retryAttempts}
        </span>
      {/if}
      {#if summary.latencyMs > 0}
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-[10px]">
          {summary.latencyMs}ms
        </span>
      {/if}
    </div>
  </div>

  {#if expanded}
    {#if issues.length > 0}
      <div
        class={cn('flex flex-col gap-2 rounded-[4px] border border-border bg-background p-2.5', semantic.classes['issues'])}
        style={semantic.styles['issues']}
        data-slot="structured-output-issues"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-medium text-muted-foreground">
            {isZh ? '路径级 Schema 诊断' : 'Field-Path Schema Diagnostics'}
          </span>
          <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '校验诊断筛选' : 'Schema diagnostic filter'}>
            {#each ['all', 'error', 'warning', 'fixed'] as fKey (fKey)}
              <button
                type="button"
                role="tab"
                aria-selected={issueFilter === fKey}
                data-testid="ai-structured-output-filter-{fKey}"
                class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {issueFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
                onclick={() => {
                  issueFilter = fKey as 'all' | StructuredOutputIssueSeverity;
                }}
              >
                {fKey}
              </button>
            {/each}
          </div>
        </div>

        <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
          {#each visibleIssues as issue (issue.id)}
            <li
              data-testid="ai-structured-output-issue-{issue.id}"
              class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-muted px-2.5 py-1.5 text-xs"
            >
              <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <code class="font-mono text-[11px] font-semibold text-foreground">{issue.path}</code>
                <span class="text-muted-foreground">{issue.message}</span>
              </div>
              <div class="flex items-center gap-2 font-mono text-[10px] tabular-nums">
                <span class="text-muted-foreground">
                  exp:{issue.expected}{#if issue.actual} · got:{issue.actual}{/if}
                </span>
                <span class={cn('rounded-[2px] px-1.5 py-0.5 font-semibold uppercase', issueBadgeClass(issue.severity))}>
                  {issue.severity}
                </span>
              </div>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if payloadPreview}
      <div
        class={cn('flex flex-col gap-1.5 rounded-[4px] border border-border bg-background p-2.5', semantic.classes['payload'])}
        style={semantic.styles['payload']}
        data-slot="structured-output-payload"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-medium text-muted-foreground">
            {isZh ? '结构化输出载荷预览' : 'Structured Payload Preview'}
          </span>
          <button
            type="button"
            data-testid="ai-structured-output-copy-btn"
            class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onclick={handleCopy}
          >
            {#if copied}
              <Check class="size-3 text-success" aria-hidden="true" />
              <span>{isZh ? '已复制' : 'Copied'}</span>
            {:else}
              <Copy class="size-3" aria-hidden="true" />
              <span>{isZh ? '复制载荷' : 'Copy JSON'}</span>
            {/if}
          </button>
        </div>
        <pre class="m-0 max-h-36 overflow-auto font-mono text-[11px] text-foreground"><code>{payloadPreview}</code></pre>
      </div>
    {/if}

    {#if onAutoRepair || onAcceptFallback}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 pt-0.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="structured-output-actions"
      >
        {#if onAcceptFallback}
          <button
            type="button"
            data-testid="ai-structured-output-fallback-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onclick={handleAcceptFallback}
          >
            <span>{isZh ? '采纳降级默认值' : 'Accept Fallback'}</span>
          </button>
        {/if}
        {#if onAutoRepair}
          <button
            type="button"
            data-testid="ai-structured-output-repair-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={handleAutoRepair}
          >
            <WandSparkles class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '触发语法约束自愈' : 'Run Auto-Repair'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
