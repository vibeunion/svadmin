<script module lang="ts">
  export type AiMcpAsyncTaskLifecycleQuotaGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'tasks'
    | 'actions';

  export type AiMcpAsyncTaskStatus =
    | 'working'
    | 'input_required'
    | 'completed'
    | 'failed'
    | 'cancelled';

  export type AiMcpAsyncTaskThreatVector =
    | 'session-principal-bound-ttl-compliant'
    | 'input-required-idle-hold-or-poll-watch'
    | 'ttl-lease-expired-runaway-compute'
    | 'cross-session-task-hijack-or-poll-storm';

  export type AiMcpAsyncTaskVerdict =
    | 'task-lease-healthy'
    | 'poll-backoff-or-input-watch'
    | 'ttl-runaway-cancel-enforced'
    | 'cross-session-hijack-blocked';

  export type AiMcpAsyncTaskPosture =
    | 'async-task-leases-principal-bound-healthy'
    | 'input-required-stall-or-poll-rate-watch'
    | 'runaway-ttl-or-cross-session-hijack-blocked'
    | 'auditing-mcp-async-task-leases';

  export interface AiMcpAsyncTaskAuditItem {
    readonly id: string;
    readonly serverTaskQualifiedName: string;
    readonly status: AiMcpAsyncTaskStatus;
    readonly elapsedMs: number;
    readonly ttlMs: number;
    readonly clientPollIntervalMs: number;
    readonly serverAdvisedPollIntervalMs: number;
    readonly crossSessionAccessAttempted: boolean;
    readonly threatVector: AiMcpAsyncTaskThreatVector;
    readonly verdict: AiMcpAsyncTaskVerdict;
  }

  export interface AiMcpAsyncTaskLifecycleQuotaGuardSummaryInput {
    readonly posture: AiMcpAsyncTaskPosture;
    readonly minAllowedPollIntervalMs?: number | undefined;
    readonly tasks?: readonly AiMcpAsyncTaskAuditItem[] | undefined;
  }

  export interface AiMcpAsyncTaskLifecycleQuotaGuardSummary {
    readonly posture: AiMcpAsyncTaskPosture;
    readonly taskCount: number;
    readonly healthyBoundCount: number;
    readonly pollOrInputWatchCount: number;
    readonly blockedRunawayOrHijackCount: number;
    readonly activeWorkingOrWaitingCount: number;
    readonly safeToDispatchAsyncTasks: boolean;
  }

  export function isRunawayOrHijackedMcpTask(
    item: Pick<
      AiMcpAsyncTaskAuditItem,
      | 'status'
      | 'elapsedMs'
      | 'ttlMs'
      | 'clientPollIntervalMs'
      | 'serverAdvisedPollIntervalMs'
      | 'crossSessionAccessAttempted'
    >,
    minAllowedPollIntervalMs = 1000,
  ): boolean {
    const active =
      item.status === 'working' || item.status === 'input_required';
    const ttlExceeded = item.ttlMs <= 0 || (active && item.elapsedMs > item.ttlMs);
    const pollStorm =
      item.clientPollIntervalMs < Math.max(100, minAllowedPollIntervalMs / 2) ||
      (item.serverAdvisedPollIntervalMs > 0 &&
        item.clientPollIntervalMs < item.serverAdvisedPollIntervalMs * 0.25);
    return item.crossSessionAccessAttempted || ttlExceeded || pollStorm;
  }

  export function computeAiMcpAsyncTaskLifecycleQuotaGuardSummary(
    input: AiMcpAsyncTaskLifecycleQuotaGuardSummaryInput,
  ): AiMcpAsyncTaskLifecycleQuotaGuardSummary {
    const tasks = input.tasks ?? [];
    const minPollMs = input.minAllowedPollIntervalMs ?? 1000;

    let healthyBoundCount = 0;
    let pollOrInputWatchCount = 0;
    let blockedRunawayOrHijackCount = 0;
    let activeWorkingOrWaitingCount = 0;

    for (const t of tasks) {
      if (t.status === 'working' || t.status === 'input_required') {
        activeWorkingOrWaitingCount += 1;
      }
      const dangerous = isRunawayOrHijackedMcpTask(t, minPollMs);

      if (
        dangerous ||
        t.verdict === 'ttl-runaway-cancel-enforced' ||
        t.verdict === 'cross-session-hijack-blocked' ||
        t.threatVector === 'ttl-lease-expired-runaway-compute' ||
        t.threatVector === 'cross-session-task-hijack-or-poll-storm'
      ) {
        blockedRunawayOrHijackCount += 1;
      } else if (
        t.status === 'input_required' ||
        t.clientPollIntervalMs < Math.max(minPollMs, t.serverAdvisedPollIntervalMs) ||
        (t.ttlMs > 0 && t.elapsedMs >= t.ttlMs * 0.8) ||
        t.verdict === 'poll-backoff-or-input-watch' ||
        t.threatVector === 'input-required-idle-hold-or-poll-watch'
      ) {
        pollOrInputWatchCount += 1;
      } else {
        healthyBoundCount += 1;
      }
    }

    return {
      posture: input.posture,
      taskCount: tasks.length,
      healthyBoundCount,
      pollOrInputWatchCount,
      blockedRunawayOrHijackCount,
      activeWorkingOrWaitingCount,
      safeToDispatchAsyncTasks:
        blockedRunawayOrHijackCount === 0 &&
        pollOrInputWatchCount === 0 &&
        input.posture === 'async-task-leases-principal-bound-healthy',
    };
  }

  export interface AiMcpAsyncTaskLifecycleQuotaGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    taskPolicyProfile?: string | undefined;
    posture: AiMcpAsyncTaskPosture;
    minAllowedPollIntervalMs?: number | undefined;
    tasks?: readonly AiMcpAsyncTaskAuditItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onCancelRunawayTasks?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onEnforcePollIntervalBackoff?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveHealthyTaskPool?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectAsyncTask?:
      | ((taskId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpAsyncTaskLifecycleQuotaGuardSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpAsyncTaskLifecycleQuotaGuardSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    ClockAlert,
    Gauge,
    ShieldAlert,
    ShieldCheck,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import {
    resolveAISemanticContext,
    useAIProviderContext,
  } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    sessionId,
    title,
    taskPolicyProfile = 'mcp-2025-11-25-sep1686-tasks-ttl-session-bound-poll-floor',
    posture,
    minAllowedPollIntervalMs = 1000,
    tasks = [],
    collapsible = true,
    defaultExpanded = true,
    onCancelRunawayTasks,
    onEnforcePollIntervalBackoff,
    onApproveHealthyTaskPool,
    onInspectAsyncTask,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpAsyncTaskLifecycleQuotaGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpAsyncTaskLifecycleQuotaGuardSlot>(
      aiContext,
      'AiMcpAsyncTaskLifecycleQuotaGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let taskFilter = $state<'all' | 'blocked' | 'watch' | 'healthy'>('all');

  const summary = $derived(
    computeAiMcpAsyncTaskLifecycleQuotaGuardSummary({
      posture,
      minAllowedPollIntervalMs,
      tasks,
    }),
  );

  const visibleTasks = $derived(
    taskFilter === 'all'
      ? tasks
      : taskFilter === 'blocked'
        ? tasks.filter(
            (t) =>
              isRunawayOrHijackedMcpTask(t, minAllowedPollIntervalMs) ||
              t.verdict === 'ttl-runaway-cancel-enforced' ||
              t.verdict === 'cross-session-hijack-blocked',
          )
        : taskFilter === 'watch'
          ? tasks.filter(
              (t) =>
                t.verdict === 'poll-backoff-or-input-watch' ||
                t.status === 'input_required',
            )
          : tasks.filter((t) => t.verdict === 'task-lease-healthy'),
  );

  function postureBadgeClass(p: AiMcpAsyncTaskPosture): string {
    if (p === 'async-task-leases-principal-bound-healthy') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'input-required-stall-or-poll-rate-watch' ||
      p === 'auditing-mcp-async-task-leases'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpAsyncTaskPosture): string {
    if (!isZh) return p;
    if (p === 'async-task-leases-principal-bound-healthy') {
      return 'MCP 异步任务租约与会话绑定正常';
    }
    if (p === 'input-required-stall-or-poll-rate-watch') {
      return 'input_required 挂起或高频轮询待退避';
    }
    if (p === 'auditing-mcp-async-task-leases') {
      return 'MCP SEP-1686 异步任务 TTL 与会话归属审计中';
    }
    return 'TTL 超时失控任务或跨会话劫持已阻断';
  }

  function verdictBadgeClass(v: AiMcpAsyncTaskVerdict): string {
    if (v === 'task-lease-healthy') return 'bg-success/15 text-success';
    if (v === 'poll-backoff-or-input-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleCancelRunaway(): void {
    onCancelRunawayTasks?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpAsyncTaskLifecycleQuotaGuardCard',
      value: 'mcp_async_task_cancel_runaway_or_hijacked',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleEnforceBackoff(): void {
    onEnforcePollIntervalBackoff?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpAsyncTaskLifecycleQuotaGuardCard',
      value: 'mcp_async_task_enforce_poll_backoff',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveHealthyTaskPool?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpAsyncTaskLifecycleQuotaGuardCard',
      value: 'mcp_async_task_approve_healthy_pool',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(taskId: string): void {
    onInspectAsyncTask?.(taskId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpAsyncTaskLifecycleQuotaGuardCard',
      value: `mcp_async_task_inspect:${taskId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  data-slot="ai-mcp-async-task-lifecycle-quota-guard-card"
  data-testid="ai-mcp-async-task-lifecycle-quota-guard-card"
  data-posture={posture}
  data-dispatch-safe={summary.safeToDispatchAsyncTasks}
  class={cn(
    'flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground',
    semantic.classes.root,
    className,
  )}
  style={[semantic.styles.root, style].filter(Boolean).join('; ') || undefined}
>
  <header
    class={cn(
      'flex flex-wrap items-center justify-between gap-2',
      semantic.classes.header,
    )}
    style={semantic.styles.header}
  >
    <div class="flex min-w-0 items-center gap-2">
      <ClockAlert class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {taskPolicyProfile} · minPollFloor {minAllowedPollIntervalMs}ms
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-async-task-posture-badge"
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
          aria-label={isZh ? '折叠或展开 MCP 异步任务审计列表' : 'Toggle MCP async task audit list'}
          data-testid="mcp-async-task-collapse-toggle"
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
    data-testid="mcp-async-task-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '租约合规任务' : 'Lease-Compliant Tasks'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-async-task-healthy-count"
      >
        {summary.healthyBoundCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '超时失控 / 跨会话阻断' : 'TTL Runaway / Hijack Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.blockedRunawayOrHijackCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-async-task-blocked-count"
      >
        {summary.blockedRunawayOrHijackCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '挂起输入 / 轮询关注' : 'Input Hold / Poll Watch'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.pollOrInputWatchCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-async-task-watch-count"
      >
        {summary.pollOrInputWatchCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '活跃占用槽位' : 'Active Working / Waiting'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-async-task-active-count"
      >
        {summary.activeWorkingOrWaitingCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.tasks)}
      style={semantic.styles.tasks}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'watch', 'healthy'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={taskFilter === tab}
            data-testid="mcp-async-task-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              taskFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (taskFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleTasks as item (item.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-async-task-item-{item.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(item.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {item.serverTaskQualifiedName} [{item.status}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(item.verdict),
                  )}
                >
                  {item.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                elapsed {item.elapsedMs}ms / ttl {item.ttlMs}ms · poll {item.clientPollIntervalMs}ms (advised {item.serverAdvisedPollIntervalMs}ms) · crossSession={item.crossSessionAccessAttempted} · vector={item.threatVector}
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
    {#if onEnforcePollIntervalBackoff}
      <button
        type="button"
        data-testid="mcp-async-task-backoff-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleEnforceBackoff}
      >
        <Gauge class="size-3.5" aria-hidden="true" />
        {isZh ? '强制 pollInterval 退避' : 'Enforce Poll Backoff'}
      </button>
    {/if}

    {#if onCancelRunawayTasks}
      <button
        type="button"
        data-testid="mcp-async-task-cancel-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleCancelRunaway}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '终止超时 / 跨会话任务' : 'Cancel Runaway Tasks'}
      </button>
    {/if}

    {#if onApproveHealthyTaskPool}
      <button
        type="button"
        data-testid="mcp-async-task-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '放行合规异步任务池' : 'Approve Healthy Task Pool'}
      </button>
    {/if}
  </footer>
</section>
