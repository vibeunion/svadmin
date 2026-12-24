<script module lang="ts">
  export type ExecutionPlanSemanticSlot = 'root' | 'header' | 'progress' | 'list' | 'step' | 'actions';
  export type ExecutionPlanStepStatus = 'pending' | 'running' | 'completed' | 'skipped' | 'error';

  export interface ExecutionPlanStep {
    readonly id: string;
    readonly title: string;
    readonly description?: string;
    readonly status: ExecutionPlanStepStatus;
    readonly badge?: string;
    readonly durationText?: string;
  }

  export interface ExecutionPlanProgress {
    readonly total: number;
    readonly completed: number;
    readonly running: number;
    readonly failed: number;
    readonly percent: number;
  }

  export function computeExecutionPlanProgress(
    steps: readonly ExecutionPlanStep[],
  ): ExecutionPlanProgress {
    const total = steps.length;
    if (total === 0) {
      return { total: 0, completed: 0, running: 0, failed: 0, percent: 0 };
    }
    let completed = 0;
    let running = 0;
    let failed = 0;
    for (const s of steps) {
      if (s.status === 'completed' || s.status === 'skipped') completed += 1;
      else if (s.status === 'running') running += 1;
      else if (s.status === 'error') failed += 1;
    }
    const percent = Math.max(0, Math.min(100, Math.round((completed / total) * 100)));
    return { total, completed, running, failed, percent };
  }

  export interface ExecutionPlanCardProps {
    planId?: string;
    title: string;
    subtitle?: string;
    steps: readonly ExecutionPlanStep[];
    collapsible?: boolean;
    defaultExpanded?: boolean;
    onRetryStep?: (stepId: string, step: ExecutionPlanStep) => void;
    onCancelPlan?: (planId?: string) => void;
    classNames?: Partial<Readonly<Record<ExecutionPlanSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<ExecutionPlanSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import {
    AlertCircle,
    CheckCircle2,
    ChevronDown,
    Circle,
    Loader2,
    MinusCircle,
    RotateCcw,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    planId,
    title,
    subtitle,
    steps,
    collapsible = true,
    defaultExpanded = true,
    onRetryStep,
    onCancelPlan,
    classNames,
    styles,
    class: className = '',
    style,
  }: ExecutionPlanCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<ExecutionPlanSemanticSlot>(
      aiContext,
      'ExecutionPlanCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  const summary = $derived(computeExecutionPlanProgress(steps));

  function handleCancel(): void {
    onCancelPlan?.(planId);
    aiContext.telemetry.onFeedback?.({
      component: 'ExecutionPlanCard',
      value: 'cancelled',
      ...(planId !== undefined ? { targetId: planId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-2.5 rounded-lg border border-border bg-card p-3.5 text-foreground shadow-xs',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="ExecutionPlanCard"
  data-slot="execution-plan-root"
  data-expanded={expanded ? 'true' : 'false'}
  data-testid="ai-execution-plan"
>
  <div
    class={cn('flex items-center justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="execution-plan-header"
  >
    <div class="flex min-w-0 flex-1 flex-col gap-0.5">
      <div class="flex flex-wrap items-center gap-2">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span
          class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-muted-foreground"
          data-testid="ai-execution-plan-count"
        >
          {summary.completed}/{summary.total}
        </span>
        {#if summary.failed > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-[11px] font-medium text-destructive">
            {isZh ? `${summary.failed} 项失败` : `${summary.failed} failed`}
          </span>
        {/if}
      </div>
      {#if subtitle}
        <p class="m-0 text-xs text-muted-foreground">{subtitle}</p>
      {/if}
    </div>

    <div class={cn('flex shrink-0 items-center gap-1.5', semantic.classes['actions'])} style={semantic.styles['actions']}>
      {#if onCancelPlan && (summary.running > 0 || summary.completed < summary.total)}
        <button
          type="button"
          data-testid="ai-execution-plan-cancel"
          class="inline-flex h-6 items-center rounded-[2px] border border-border bg-card px-2 text-xs text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground cursor-pointer"
          onclick={handleCancel}
        >
          {isZh ? '终止计划' : 'Cancel'}
        </button>
      {/if}
      {#if collapsible}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded ? (isZh ? '收起步骤' : 'Collapse steps') : (isZh ? '展开步骤' : 'Expand steps')}
          data-testid="ai-execution-plan-toggle"
          class="inline-flex size-6 items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground cursor-pointer"
          onclick={() => {
            expanded = !expanded;
          }}
        >
          <ChevronDown
            class={cn('size-3.5 transition-transform duration-150 motion-reduce:transition-none', !expanded && '-rotate-90')}
            aria-hidden="true"
          />
        </button>
      {/if}
    </div>
  </div>

  <div
    class={cn('h-1.5 w-full overflow-hidden rounded-full bg-muted', semantic.classes['progress'])}
    style={semantic.styles['progress']}
    role="progressbar"
    aria-valuenow={summary.percent}
    aria-valuemin={0}
    aria-valuemax={100}
  >
    <div
      class={cn(
        'h-full rounded-full transition-all duration-200',
        summary.failed > 0 ? 'bg-destructive' : 'bg-primary',
      )}
      style="width: {summary.percent}%"
    ></div>
  </div>

  {#if expanded}
    <ol
      class={cn('m-0 flex list-none flex-col gap-1.5 p-0', semantic.classes['list'])}
      style={semantic.styles['list']}
      data-slot="execution-plan-list"
    >
      {#each steps as step (step.id)}
        <li
          class={cn(
            'flex items-start justify-between gap-2 rounded-[4px] px-2 py-1.5 text-xs transition-colors',
            step.status === 'running'
              ? 'bg-primary/8 text-foreground'
              : step.status === 'error'
                ? 'bg-[var(--danger-light-1,color-mix(in_oklab,var(--destructive)_10%,transparent))] text-foreground'
                : 'hover:bg-[var(--svadmin-fill-1,var(--muted))]/40',
            semantic.classes['step'],
          )}
          style={semantic.styles['step']}
          data-slot="execution-plan-step"
          data-status={step.status}
          data-testid="ai-execution-step-{step.id}"
        >
          <div class="flex min-w-0 flex-1 items-start gap-2">
            {#if step.status === 'completed'}
              <CheckCircle2 class="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden="true" />
            {:else if step.status === 'running'}
              <Loader2 class="mt-0.5 size-3.5 shrink-0 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
            {:else if step.status === 'error'}
              <AlertCircle class="mt-0.5 size-3.5 shrink-0 text-destructive" aria-hidden="true" />
            {:else if step.status === 'skipped'}
              <MinusCircle class="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            {:else}
              <Circle class="mt-0.5 size-3.5 shrink-0 text-muted-foreground/60" aria-hidden="true" />
            {/if}

            <div class="flex min-w-0 flex-col gap-0.5">
              <span
                class={cn(
                  'font-medium',
                  step.status === 'completed' || step.status === 'skipped'
                    ? 'text-muted-foreground'
                    : 'text-foreground',
                  step.status === 'skipped' && 'line-through',
                )}
              >
                {step.title}
              </span>
              {#if step.description}
                <span class="text-[11px] text-muted-foreground">{step.description}</span>
              {/if}
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-1.5">
            {#if step.badge}
              <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                {step.badge}
              </span>
            {/if}
            {#if step.durationText}
              <span class="font-mono text-[10px] tabular-nums text-muted-foreground">{step.durationText}</span>
            {/if}
            {#if step.status === 'error' && onRetryStep}
              <button
                type="button"
                data-testid="ai-execution-retry-{step.id}"
                class="inline-flex h-5 items-center gap-1 rounded-[2px] border border-destructive/40 bg-card px-1.5 text-[10px] font-medium text-destructive transition-colors hover:bg-destructive/10 cursor-pointer"
                onclick={() => onRetryStep(step.id, step)}
              >
                <RotateCcw class="size-2.5" aria-hidden="true" />
                <span>{isZh ? '重试' : 'Retry'}</span>
              </button>
            {/if}
          </div>
        </li>
      {/each}
    </ol>
  {/if}
</section>
