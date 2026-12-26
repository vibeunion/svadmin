<script module lang="ts">
  export type AiMcpSamplingHumanApprovalSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'requests'
    | 'actions';

  export type AiMcpSamplingContextScope =
    | 'none'
    | 'thisServer'
    | 'allServers-risk';

  export type AiMcpSamplingVerdict =
    | 'human-approved-bounded'
    | 'system-prompt-override-quarantined'
    | 'recursive-depth-or-context-blocked'
    | 'token-or-temp-cap-clamped';

  export type AiMcpSamplingPosture =
    | 'human-in-the-loop-bounded'
    | 'clamped-temperature-or-tokens-watch'
    | 'recursive-injection-or-allservers-blocked'
    | 'awaiting-human-review';

  export interface AiMcpSamplingRequestItem {
    readonly id: string;
    readonly serverName: string;
    readonly includeContext: AiMcpSamplingContextScope;
    readonly requestedMaxTokens: number;
    readonly requestedTemperature: number;
    readonly recursionDepth: number;
    readonly verdict: AiMcpSamplingVerdict;
  }

  export interface AiMcpSamplingHumanApprovalSummaryInput {
    readonly posture: AiMcpSamplingPosture;
    readonly maxAllowedTokens?: number | undefined;
    readonly maxAllowedRecursionDepth?: number | undefined;
    readonly requests?: readonly AiMcpSamplingRequestItem[] | undefined;
  }

  export interface AiMcpSamplingHumanApprovalSummary {
    readonly posture: AiMcpSamplingPosture;
    readonly requestCount: number;
    readonly totalRequestedTokens: number;
    readonly blockedInjectionOrDepthCount: number;
    readonly quarantinedOverrideCount: number;
    readonly overTokenBudgetCount: number;
    readonly safeToDispatchSampling: boolean;
  }

  export function computeAiMcpSamplingHumanApprovalSummary(
    input: AiMcpSamplingHumanApprovalSummaryInput,
  ): AiMcpSamplingHumanApprovalSummary {
    const requests = input.requests ?? [];
    const maxTokens = Math.max(64, input.maxAllowedTokens ?? 2048);
    const maxDepth = Math.max(1, input.maxAllowedRecursionDepth ?? 2);

    let totalRequestedTokens = 0;
    let blockedInjectionOrDepthCount = 0;
    let quarantinedOverrideCount = 0;
    let overTokenBudgetCount = 0;

    for (const req of requests) {
      const toks = Math.max(0, req.requestedMaxTokens);
      totalRequestedTokens += toks;
      if (toks > maxTokens) overTokenBudgetCount += 1;
      if (
        req.verdict === 'recursive-depth-or-context-blocked' ||
        req.includeContext === 'allServers-risk' ||
        req.recursionDepth > maxDepth
      ) {
        blockedInjectionOrDepthCount += 1;
      }
      if (req.verdict === 'system-prompt-override-quarantined') {
        quarantinedOverrideCount += 1;
      }
    }

    return {
      posture: input.posture,
      requestCount: requests.length,
      totalRequestedTokens,
      blockedInjectionOrDepthCount,
      quarantinedOverrideCount,
      overTokenBudgetCount,
      safeToDispatchSampling:
        blockedInjectionOrDepthCount === 0 &&
        quarantinedOverrideCount === 0 &&
        overTokenBudgetCount === 0 &&
        input.posture !== 'recursive-injection-or-allservers-blocked' &&
        input.posture !== 'awaiting-human-review',
    };
  }

  export interface AiMcpSamplingHumanApprovalCardProps {
    sessionId?: string | undefined;
    title: string;
    samplingPolicyProfile?: string | undefined;
    posture: AiMcpSamplingPosture;
    maxAllowedTokens?: number | undefined;
    maxAllowedRecursionDepth?: number | undefined;
    requests?: readonly AiMcpSamplingRequestItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onRejectAllServerSampling?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onClampSamplingParameters?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveBoundedSampling?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectSamplingRequest?:
      | ((requestId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpSamplingHumanApprovalSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpSamplingHumanApprovalSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    SlidersHorizontal,
    ShieldAlert,
    ShieldCheck,
    UserCheck,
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
    samplingPolicyProfile = 'mcp-2025-hitl-no-allservers',
    posture,
    maxAllowedTokens = 2048,
    maxAllowedRecursionDepth = 2,
    requests = [],
    collapsible = true,
    defaultExpanded = true,
    onRejectAllServerSampling,
    onClampSamplingParameters,
    onApproveBoundedSampling,
    onInspectSamplingRequest,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpSamplingHumanApprovalCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpSamplingHumanApprovalSlot>(
      aiContext,
      'AiMcpSamplingHumanApprovalCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let requestFilter = $state<'all' | 'blocked' | 'quarantined' | 'approved'>(
    'all',
  );

  const summary = $derived(
    computeAiMcpSamplingHumanApprovalSummary({
      posture,
      maxAllowedTokens,
      maxAllowedRecursionDepth,
      requests,
    }),
  );

  const visibleRequests = $derived(
    requestFilter === 'all'
      ? requests
      : requestFilter === 'blocked'
        ? requests.filter(
            (r) =>
              r.verdict === 'recursive-depth-or-context-blocked' ||
              r.includeContext === 'allServers-risk',
          )
        : requestFilter === 'quarantined'
          ? requests.filter(
              (r) => r.verdict === 'system-prompt-override-quarantined',
            )
          : requests.filter((r) => r.verdict === 'human-approved-bounded'),
  );

  function postureBadgeClass(p: AiMcpSamplingPosture): string {
    if (p === 'human-in-the-loop-bounded') return 'bg-success/15 text-success';
    if (
      p === 'clamped-temperature-or-tokens-watch' ||
      p === 'awaiting-human-review'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpSamplingPosture): string {
    if (!isZh) return p;
    if (p === 'human-in-the-loop-bounded') return '人工审批闭环已受控';
    if (p === 'clamped-temperature-or-tokens-watch') return '采样参数已截断预警';
    if (p === 'awaiting-human-review') return '等待人工复核';
    return '递归采样 / 跨服上下文已阻断';
  }

  function verdictBadgeClass(v: AiMcpSamplingVerdict): string {
    if (v === 'human-approved-bounded') return 'bg-success/15 text-success';
    if (v === 'token-or-temp-cap-clamped') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleRejectAll(): void {
    onRejectAllServerSampling?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpSamplingHumanApprovalCard',
      value: 'mcp_sampling_reject_all',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleClamp(): void {
    onClampSamplingParameters?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpSamplingHumanApprovalCard',
      value: 'mcp_sampling_clamp_params',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveBoundedSampling?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpSamplingHumanApprovalCard',
      value: 'mcp_sampling_approve_bounded',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(requestId: string): void {
    onInspectSamplingRequest?.(requestId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpSamplingHumanApprovalCard',
      value: `mcp_sampling_inspect:${requestId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="mcp-sampling-human-approval-card"
  data-posture={posture}
  data-dispatch-safe={summary.safeToDispatchSampling ? 'true' : 'false'}
  data-testid="ai-mcp-sampling-human-approval-card"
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
      <UserCheck class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {samplingPolicyProfile} · maxTok {maxAllowedTokens} · maxDepth {maxAllowedRecursionDepth}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-sampling-posture-badge"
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
          aria-label={isZh ? '折叠或展开 MCP 采样审批列表' : 'Toggle MCP sampling requests'}
          data-testid="mcp-sampling-collapse-toggle"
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
    data-testid="mcp-sampling-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '申请总 Token' : 'Requested Tokens'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-sampling-total-tokens"
      >
        {summary.totalRequestedTokens}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '递归 / 跨服阻断' : 'Depth / Scope Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.blockedInjectionOrDepthCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-sampling-blocked-count"
      >
        {summary.blockedInjectionOrDepthCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '系统提示词劫持隔离' : 'Prompt Override Quarantined'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.quarantinedOverrideCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-sampling-quarantined-count"
      >
        {summary.quarantinedOverrideCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '超预算请求数' : 'Over-Budget Requests'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.overTokenBudgetCount > 0 ? 'text-warning' : 'text-foreground',
        )}
        data-testid="mcp-sampling-overbudget-count"
      >
        {summary.overTokenBudgetCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.requests)}
      style={semantic.styles.requests}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'quarantined', 'approved'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={requestFilter === tab}
            data-testid="mcp-sampling-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              requestFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (requestFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleRequests as req (req.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-sampling-item-{req.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(req.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {req.serverName} · ctx={req.includeContext} · depth={req.recursionDepth}
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(req.verdict),
                  )}
                >
                  {req.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                maxTokens={req.requestedMaxTokens} · temperature={req.requestedTemperature}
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
    {#if onClampSamplingParameters}
      <button
        type="button"
        data-testid="mcp-sampling-clamp-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleClamp}
      >
        <SlidersHorizontal class="size-3.5" aria-hidden="true" />
        {isZh ? '截断采样温度与预算' : 'Clamp Tokens & Temp'}
      </button>
    {/if}

    {#if onRejectAllServerSampling}
      <button
        type="button"
        data-testid="mcp-sampling-reject-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleRejectAll}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '拒绝服务端反向采样' : 'Reject Server Sampling'}
      </button>
    {/if}

    {#if onApproveBoundedSampling}
      <button
        type="button"
        data-testid="mcp-sampling-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '批准受控采样请求' : 'Approve Bounded Sampling'}
      </button>
    {/if}
  </footer>
</section>
