<script module lang="ts">
  export type ComputerUseSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'steps'
    | 'actions';

  export type ComputerUseEngineKind =
    | 'playwright-cdp'
    | 'cloud-browser'
    | 'desktop-vm'
    | 'webmcp-dom';

  export type ComputerUseSessionStatus =
    | 'running'
    | 'paused-auth'
    | 'completed'
    | 'blocked'
    | 'failed';

  export type ComputerUseActionKind =
    | 'navigate'
    | 'click'
    | 'type'
    | 'scroll'
    | 'screenshot'
    | 'extract'
    | 'wait-auth';

  export interface ComputerUseActionStep {
    readonly id: string;
    readonly kind: ComputerUseActionKind;
    readonly target: string;
    readonly coordinates?: { readonly x: number; readonly y: number } | undefined;
    readonly durationMs: number;
    readonly mutating?: boolean | undefined;
    readonly blocked?: boolean | undefined;
    readonly note?: string | undefined;
  }

  export interface ComputerUseSummaryInput {
    readonly status: ComputerUseSessionStatus;
    readonly steps?: readonly ComputerUseActionStep[] | undefined;
  }

  export interface ComputerUseSummary {
    readonly status: ComputerUseSessionStatus;
    readonly totalSteps: number;
    readonly mutatingCount: number;
    readonly blockedCount: number;
    readonly screenshotCount: number;
    readonly totalDurationMs: number;
    readonly avgStepLatencyMs: number;
    readonly requiresHumanTakeover: boolean;
  }

  export function computeComputerUseSummary(
    input: ComputerUseSummaryInput,
  ): ComputerUseSummary {
    const steps = input.steps ?? [];
    let mutatingCount = 0;
    let blockedCount = 0;
    let screenshotCount = 0;
    let totalDurationMs = 0;

    for (const step of steps) {
      if (step.mutating === true || step.kind === 'click' || step.kind === 'type') {
        mutatingCount += 1;
      }
      if (step.blocked === true || step.kind === 'wait-auth') {
        blockedCount += 1;
      }
      if (step.kind === 'screenshot') {
        screenshotCount += 1;
      }
      totalDurationMs += Math.max(0, Math.round(step.durationMs));
    }

    const avgStepLatencyMs =
      steps.length > 0 ? Math.round(totalDurationMs / steps.length) : 0;

    const requiresHumanTakeover =
      input.status === 'paused-auth' ||
      input.status === 'blocked' ||
      blockedCount > 0;

    return {
      status: input.status,
      totalSteps: steps.length,
      mutatingCount,
      blockedCount,
      screenshotCount,
      totalDurationMs,
      avgStepLatencyMs,
      requiresHumanTakeover,
    };
  }

  export interface BrowserComputerUseCardProps {
    sessionId?: string | undefined;
    title: string;
    currentUrl?: string | undefined;
    viewportLabel?: string | undefined;
    engine?: ComputerUseEngineKind | undefined;
    status: ComputerUseSessionStatus;
    steps?: readonly ComputerUseActionStep[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onTakeOver?: ((sessionId: string | undefined) => void) | undefined;
    onResumeAgent?: ((sessionId: string | undefined) => void) | undefined;
    onInspectStep?: ((stepId: string, sessionId: string | undefined) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<ComputerUseSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<ComputerUseSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { ChevronDown, Globe, Hand, MousePointerClick, Play } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    sessionId,
    title,
    currentUrl,
    viewportLabel = '1440×900',
    engine = 'playwright-cdp',
    status,
    steps = [],
    collapsible = true,
    defaultExpanded = true,
    onTakeOver,
    onResumeAgent,
    onInspectStep,
    classNames,
    styles,
    class: className = '',
    style,
  }: BrowserComputerUseCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<ComputerUseSemanticSlot>(
      aiContext,
      'BrowserComputerUseCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let stepFilter = $state<'all' | 'mutating' | 'blocked'>('all');

  const summary = $derived(
    computeComputerUseSummary({
      status,
      steps,
    }),
  );

  const visibleSteps = $derived(
    stepFilter === 'all'
      ? steps
      : stepFilter === 'mutating'
        ? steps.filter((s) => s.mutating === true || s.kind === 'click' || s.kind === 'type')
        : steps.filter((s) => s.blocked === true || s.kind === 'wait-auth'),
  );

  function statusBadgeClass(st: ComputerUseSessionStatus): string {
    if (st === 'completed') return 'bg-success/15 text-success';
    if (st === 'running') return 'bg-info/15 text-info';
    if (st === 'paused-auth') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function statusLabel(st: ComputerUseSessionStatus): string {
    if (!isZh) return st;
    if (st === 'running') return '执行中';
    if (st === 'paused-auth') return '待人工鉴权';
    if (st === 'completed') return '已完成';
    if (st === 'blocked') return '策略拦截';
    return '执行失败';
  }

  function handleTakeOver(): void {
    onTakeOver?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'BrowserComputerUseCard',
      value: 'computer_use_takeover',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleResumeAgent(): void {
    onResumeAgent?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'BrowserComputerUseCard',
      value: 'computer_use_resume',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspectStep(stepId: string): void {
    onInspectStep?.(stepId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'BrowserComputerUseCard',
      value: 'computer_use_inspect_step',
      targetId: stepId,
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
  data-svadmin-component="BrowserComputerUseCard"
  data-slot="computer-use-root"
  data-computer-use-engine={engine}
  data-computer-use-status={status}
  data-testid="ai-browser-computer-use-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="computer-use-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <MousePointerClick
        class={cn(
          'size-4 shrink-0',
          summary.requiresHumanTakeover ? 'text-warning' : 'text-primary',
        )}
        aria-hidden="true"
      />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-primary">
          {engine}
        </span>
        {#if viewportLabel}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {viewportLabel}
          </code>
        {/if}
        <span
          data-testid="ai-computer-use-status-badge"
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
          ? (isZh ? '收起浏览器操控轨迹卡' : 'Collapse browser computer-use card')
          : (isZh ? '展开浏览器操控轨迹卡' : 'Expand browser computer-use card')}
        data-testid="ai-computer-use-toggle"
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
    data-slot="computer-use-summary"
  >
    <div class="flex min-w-0 flex-wrap items-center gap-2 text-muted-foreground">
      {#if currentUrl}
        <span class="inline-flex items-center gap-1 text-foreground">
          <Globe class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <code class="truncate rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px]">{currentUrl}</code>
        </span>
      {/if}
      <span>
        {isZh ? '步骤' : 'steps'} <strong class="text-foreground">{summary.totalSteps}</strong>
      </span>
      <span>
        {isZh ? '写操作' : 'mutations'} <strong class="text-foreground">{summary.mutatingCount}</strong>
      </span>
      <span>
        {isZh ? '总耗时' : 'wall'} <strong class="text-foreground">{summary.totalDurationMs}ms</strong>
      </span>
    </div>

    <div class="flex flex-wrap items-center gap-1.5 text-muted-foreground">
      {#if summary.screenshotCount > 0}
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-[10px]">
          frames ×{summary.screenshotCount}
        </span>
      {/if}
      {#if summary.requiresHumanTakeover}
        <span
          data-testid="ai-computer-use-hitl-badge"
          class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold text-warning"
        >
          HITL TAKEOVER
        </span>
      {/if}
    </div>
  </div>

  {#if expanded}
    {#if steps.length > 0}
      <div
        class={cn('flex flex-col gap-2 rounded-[4px] border border-border bg-background p-2.5', semantic.classes['steps'])}
        style={semantic.styles['steps']}
        data-slot="computer-use-steps"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-medium text-muted-foreground">
            {isZh ? 'DOM / 坐标操控动作轨迹' : 'GUI & DOM Action Trajectory'}
          </span>
          <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '动作筛选' : 'Action step filter'}>
            {#each ['all', 'mutating', 'blocked'] as fKey (fKey)}
              <button
                type="button"
                role="tab"
                aria-selected={stepFilter === fKey}
                data-testid="ai-computer-use-filter-{fKey}"
                class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {stepFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
                onclick={() => {
                  stepFilter = fKey as 'all' | 'mutating' | 'blocked';
                }}
              >
                {fKey}
              </button>
            {/each}
          </div>
        </div>

        <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
          {#each visibleSteps as step (step.id)}
            <li data-testid="ai-computer-use-step-{step.id}">
              {#if onInspectStep}
                <button
                  type="button"
                  class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border-0 bg-muted px-2.5 py-1.5 text-xs text-foreground transition-opacity hover:opacity-90"
                  onclick={() => handleInspectStep(step.id)}
                >
                  <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <code class="font-mono text-[10px] font-semibold uppercase text-primary">{step.kind}</code>
                    <span class="truncate font-mono text-[11px] text-foreground">{step.target}</span>
                    {#if step.note}
                      <span class="truncate text-muted-foreground">({step.note})</span>
                    {/if}
                  </div>
                  <div class="flex items-center gap-2 font-mono text-[10px] tabular-nums">
                    {#if step.coordinates}
                      <span class="text-muted-foreground">({step.coordinates.x}, {step.coordinates.y})</span>
                    {/if}
                    {#if step.blocked || step.kind === 'wait-auth'}
                      <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-semibold text-warning">AUTH-GATE</span>
                    {/if}
                    <span class="font-semibold text-foreground">{step.durationMs}ms</span>
                  </div>
                </button>
              {:else}
                <div class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-muted px-2.5 py-1.5 text-xs">
                  <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <code class="font-mono text-[10px] font-semibold uppercase text-primary">{step.kind}</code>
                    <span class="truncate font-mono text-[11px] text-foreground">{step.target}</span>
                    {#if step.note}
                      <span class="truncate text-muted-foreground">({step.note})</span>
                    {/if}
                  </div>
                  <div class="flex items-center gap-2 font-mono text-[10px] tabular-nums">
                    {#if step.coordinates}
                      <span class="text-muted-foreground">({step.coordinates.x}, {step.coordinates.y})</span>
                    {/if}
                    {#if step.blocked || step.kind === 'wait-auth'}
                      <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-semibold text-warning">AUTH-GATE</span>
                    {/if}
                    <span class="font-semibold text-foreground">{step.durationMs}ms</span>
                  </div>
                </div>
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if onTakeOver || onResumeAgent}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 pt-0.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="computer-use-actions"
      >
        {#if onTakeOver}
          <button
            type="button"
            data-testid="ai-computer-use-takeover-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onclick={handleTakeOver}
          >
            <Hand class="size-3.5 text-warning" aria-hidden="true" />
            <span>{isZh ? '人工接管会话' : 'Human Takeover'}</span>
          </button>
        {/if}
        {#if onResumeAgent}
          <button
            type="button"
            data-testid="ai-computer-use-resume-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={handleResumeAgent}
          >
            <Play class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '继续代理执行' : 'Resume Agent'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
