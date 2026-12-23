<script module lang="ts">
  export type SubagentTaskStatus = 'queued' | 'running' | 'completed' | 'blocked' | 'failed';
  export type SubagentTaskSemanticSlot =
    | 'root'
    | 'header'
    | 'progress'
    | 'list'
    | 'agent'
    | 'actions';

  export interface SubagentTaskItem {
    readonly id: string;
    readonly role: string;
    readonly task: string;
    readonly status: SubagentTaskStatus;
    readonly model?: string;
    readonly summary?: string;
    readonly errorText?: string;
    readonly durationMs?: number;
    readonly toolCalls?: number;
  }

  export interface SubagentGroupSummary {
    readonly total: number;
    readonly completed: number;
    readonly running: number;
    readonly queued: number;
    readonly blocked: number;
    readonly failed: number;
    readonly percent: number;
    readonly overallStatus: SubagentTaskStatus;
  }

  export function computeSubagentGroupSummary(
    agents: readonly SubagentTaskItem[],
  ): SubagentGroupSummary {
    const total = agents.length;
    let completed = 0;
    let running = 0;
    let queued = 0;
    let blocked = 0;
    let failed = 0;

    for (const item of agents) {
      if (item.status === 'completed') completed += 1;
      else if (item.status === 'running') running += 1;
      else if (item.status === 'blocked') blocked += 1;
      else if (item.status === 'failed') failed += 1;
      else queued += 1;
    }

    const percent = total > 0 ? Math.min(100, Math.max(0, Math.round((completed / total) * 100))) : 0;
    const overallStatus: SubagentTaskStatus =
      failed > 0
        ? 'failed'
        : blocked > 0
          ? 'blocked'
          : running > 0
            ? 'running'
            : total > 0 && completed === total
              ? 'completed'
              : 'queued';

    return { total, completed, running, queued, blocked, failed, percent, overallStatus };
  }

  export interface SubagentTaskCardProps {
    title?: string;
    subtitle?: string;
    agents: readonly SubagentTaskItem[];
    layout?: 'grid' | 'stack';
    collapsible?: boolean;
    defaultExpanded?: boolean;
    onInspectAgent?: (agent: SubagentTaskItem) => void;
    onRetryAgent?: (agent: SubagentTaskItem) => void;
    classNames?: Partial<Readonly<Record<SubagentTaskSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<SubagentTaskSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import { Bot, ChevronDown, ExternalLink, RotateCcw } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    title,
    subtitle,
    agents = [],
    layout = 'grid',
    collapsible = true,
    defaultExpanded = true,
    onInspectAgent,
    onRetryAgent,
    classNames,
    styles,
    class: className = '',
    style,
  }: SubagentTaskCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<SubagentTaskSemanticSlot>(
      aiContext,
      'SubagentTaskCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');
  let expanded = $state(untrack(() => defaultExpanded));

  const summary = $derived(computeSubagentGroupSummary(agents));

  function statusLabel(status: SubagentTaskStatus, zh: boolean): string {
    switch (status) {
      case 'completed':
        return zh ? '已完成' : 'Completed';
      case 'running':
        return zh ? '并行执行中' : 'Running';
      case 'blocked':
        return zh ? '等待确认' : 'Awaiting approval';
      case 'failed':
        return zh ? '执行失败' : 'Failed';
      case 'queued':
      default:
        return zh ? '排队中' : 'Queued';
    }
  }

  function statusBadgeClass(status: SubagentTaskStatus): string {
    if (status === 'completed') return 'bg-success/15 text-success';
    if (status === 'running') return 'bg-primary/12 text-primary';
    if (status === 'blocked') return 'bg-warning/15 text-warning';
    if (status === 'failed') return 'bg-destructive/15 text-destructive';
    return 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground';
  }

  function formatDurationText(ms?: number): string {
    if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return '';
    if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
    return `${Math.round(ms)}ms`;
  }

  function handleInspect(agent: SubagentTaskItem): void {
    onInspectAgent?.(agent);
    aiContext.telemetry.onFeedback?.({
      component: 'SubagentTaskCard',
      value: 'inspect',
      targetId: agent.id,
    });
  }

  function handleRetry(agent: SubagentTaskItem): void {
    onRetryAgent?.(agent);
    aiContext.telemetry.onFeedback?.({
      component: 'SubagentTaskCard',
      value: 'retry',
      targetId: agent.id,
    });
  }
</script>

<section
  aria-label={title ?? (isZh ? '并行子智能体委派' : 'Parallel subagent delegation')}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-foreground',
    summary.overallStatus === 'failed' && 'border-destructive/40',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="SubagentTaskCard"
  data-slot="subagent-task-root"
  data-status={summary.overallStatus}
  data-testid="ai-subagent-task-card"
>
  <header
    class={cn('flex flex-wrap items-center justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="subagent-task-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <span class="inline-flex size-6 shrink-0 items-center justify-center rounded-[2px] bg-primary/12 text-primary" aria-hidden="true">
        <Bot class="size-3.5" />
      </span>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-1.5">
          <strong class="truncate text-xs font-semibold text-foreground">
            {title ?? (isZh ? '子智能体协同任务' : 'Subagent Delegation')}
          </strong>
          <span
            class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-muted-foreground"
            data-testid="ai-subagent-fraction"
          >
            {summary.completed} / {summary.total}
          </span>
          <span
            class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {statusBadgeClass(summary.overallStatus)}"
            data-testid="ai-subagent-overall-status"
          >
            {statusLabel(summary.overallStatus, isZh)}
          </span>
        </div>
        {#if subtitle}
          <p class="m-0 mt-0.5 truncate text-[11px] text-muted-foreground">{subtitle}</p>
        {/if}
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded ? (isZh ? '收起子智能体列表' : 'Collapse subagents') : (isZh ? '展开子智能体列表' : 'Expand subagents')}
        data-testid="ai-subagent-toggle"
        class="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn('size-3.5 transition-transform duration-150', !expanded && '-rotate-90')}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  <div
    class={cn('h-1.5 w-full overflow-hidden rounded-full bg-[var(--svadmin-fill-2,var(--muted))]', semantic.classes['progress'])}
    style={semantic.styles['progress']}
    role="progressbar"
    aria-valuenow={summary.percent}
    aria-valuemin={0}
    aria-valuemax={100}
    data-testid="ai-subagent-progressbar"
  >
    <div
      class={cn(
        'h-full rounded-full transition-all duration-150',
        summary.overallStatus === 'failed'
          ? 'bg-destructive'
          : summary.overallStatus === 'blocked'
            ? 'bg-warning'
            : summary.overallStatus === 'completed'
              ? 'bg-success'
              : 'bg-primary',
      )}
      style="width: {summary.percent}%"
    ></div>
  </div>

  {#if !collapsible || expanded}
    <div
      class={cn(
        layout === 'grid'
          ? 'grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-2'
          : 'flex flex-col gap-2',
        semantic.classes['list'],
      )}
      style={semantic.styles['list']}
      data-slot="subagent-task-list"
      data-testid="ai-subagent-list"
    >
      {#each agents as agent (agent.id)}
        {@const durationText = formatDurationText(agent.durationMs)}
        <article
          class={cn(
            'flex min-w-0 flex-col justify-between gap-2 rounded-[2px] border border-border/80 bg-[var(--svadmin-fill-1,var(--muted))] p-2.5',
            agent.status === 'failed' && 'border-destructive/40',
            agent.status === 'blocked' && 'border-warning/40',
            semantic.classes['agent'],
          )}
          style={semantic.styles['agent']}
          data-slot="subagent-task-agent"
          data-subagent-id={agent.id}
          data-subagent-status={agent.status}
          data-testid="ai-subagent-item-{agent.id}"
        >
          <div class="flex flex-col gap-1">
            <div class="flex items-center justify-between gap-1.5">
              <span class="truncate text-xs font-semibold text-foreground">{agent.role}</span>
              <span class="shrink-0 rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium {statusBadgeClass(agent.status)}">
                {statusLabel(agent.status, isZh)}
              </span>
            </div>
            <p class="m-0 text-[11px] leading-relaxed text-muted-foreground">{agent.task}</p>
            {#if agent.summary}
              <p
                class="m-0 rounded-[2px] bg-card px-2 py-1 text-[11px] leading-relaxed text-foreground"
                data-testid="ai-subagent-summary-{agent.id}"
              >
                {agent.summary}
              </p>
            {/if}
            {#if agent.errorText}
              <p
                class="m-0 rounded-[2px] bg-destructive/12 px-2 py-1 font-mono text-[11px] text-destructive"
                role="alert"
                data-testid="ai-subagent-error-{agent.id}"
              >
                {agent.errorText}
              </p>
            {/if}
          </div>

          <div
            class={cn('flex flex-wrap items-center justify-between gap-1.5 pt-1 text-[10px] text-muted-foreground', semantic.classes['actions'])}
            style={semantic.styles['actions']}
          >
            <div class="flex flex-wrap items-center gap-1.5 font-mono tabular-nums">
              {#if agent.model}
                <span class="rounded-[2px] bg-card px-1.5 py-0.5">{agent.model}</span>
              {/if}
              {#if typeof agent.toolCalls === 'number'}
                <span>{agent.toolCalls} {isZh ? '次调用' : 'calls'}</span>
              {/if}
              {#if durationText}
                <span>{durationText}</span>
              {/if}
            </div>

            <div class="flex items-center gap-1">
              {#if onRetryAgent && (agent.status === 'failed' || agent.status === 'blocked')}
                <button
                  type="button"
                  data-testid="ai-subagent-retry-{agent.id}"
                  class="inline-flex h-5 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-1.5 text-[10px] font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                  onclick={() => handleRetry(agent)}
                >
                  <RotateCcw class="size-2.5" aria-hidden="true" />
                  <span>{isZh ? '重试' : 'Retry'}</span>
                </button>
              {/if}
              {#if onInspectAgent}
                <button
                  type="button"
                  data-testid="ai-subagent-inspect-{agent.id}"
                  class="inline-flex h-5 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-1.5 text-[10px] font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
                  onclick={() => handleInspect(agent)}
                >
                  <ExternalLink class="size-2.5" aria-hidden="true" />
                  <span>{isZh ? '查看线程' : 'Inspect'}</span>
                </button>
              {/if}
            </div>
          </div>
        </article>
      {/each}
    </div>
  {/if}
</section>
