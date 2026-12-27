<script module lang="ts">
  export type AiMcpSamplingTokenBudgetLoopGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'requests'
    | 'actions';

  export type AiMcpSamplingIncludeContext = 'none' | 'thisServer' | 'allServers';

  export type AiMcpSamplingThreatVector =
    | 'bounded-isolated-sampling'
    | 'elevated-tokens-or-frontier-tier-watch'
    | 'all-servers-context-bleed'
    | 'recursive-sampling-loop-or-runaway-tokens';

  export type AiMcpSamplingGuardVerdict =
    | 'sampling-budget-approved'
    | 'requires-token-clamp-or-small-model'
    | 'context-bleed-blocked'
    | 'recursive-loop-terminated';

  export type AiMcpSamplingBudgetPosture =
    | 'sampling-budget-context-verified'
    | 'token-cap-or-model-downgrade-pending'
    | 'recursive-loop-or-allservers-context-blocked'
    | 'auditing-mcp-sampling-requests';

  export interface AiMcpSamplingRequestAuditItem {
    readonly id: string;
    readonly serverName: string;
    readonly modelHint: string;
    readonly includeContext: AiMcpSamplingIncludeContext;
    readonly recursionDepth: number;
    readonly requestedMaxTokens: number;
    readonly threatVector: AiMcpSamplingThreatVector;
    readonly verdict: AiMcpSamplingGuardVerdict;
  }

  export interface AiMcpSamplingTokenBudgetLoopGuardSummaryInput {
    readonly posture: AiMcpSamplingBudgetPosture;
    readonly maxAllowedRecursionDepth?: number | undefined;
    readonly maxAllowedTokensPerCall?: number | undefined;
    readonly requests?: readonly AiMcpSamplingRequestAuditItem[] | undefined;
  }

  export interface AiMcpSamplingTokenBudgetLoopGuardSummary {
    readonly posture: AiMcpSamplingBudgetPosture;
    readonly requestCount: number;
    readonly approvedBoundedCount: number;
    readonly clampReviewCount: number;
    readonly loopOrContextBlockedCount: number;
    readonly totalRequestedTokens: number;
    readonly safeToDispatchSampling: boolean;
  }

  export function isRunawaySamplingRequest(
    req: Pick<
      AiMcpSamplingRequestAuditItem,
      'includeContext' | 'recursionDepth' | 'requestedMaxTokens'
    >,
    maxAllowedRecursionDepth = 2,
    maxAllowedTokensPerCall = 4096,
  ): boolean {
    return (
      req.includeContext === 'allServers' ||
      req.recursionDepth > maxAllowedRecursionDepth ||
      req.requestedMaxTokens > maxAllowedTokensPerCall ||
      req.requestedMaxTokens <= 0
    );
  }

  export function computeAiMcpSamplingTokenBudgetLoopGuardSummary(
    input: AiMcpSamplingTokenBudgetLoopGuardSummaryInput,
  ): AiMcpSamplingTokenBudgetLoopGuardSummary {
    const requests = input.requests ?? [];
    const maxDepth = input.maxAllowedRecursionDepth ?? 2;
    const maxTokens = input.maxAllowedTokensPerCall ?? 4096;

    let approvedBoundedCount = 0;
    let clampReviewCount = 0;
    let loopOrContextBlockedCount = 0;
    let totalRequestedTokens = 0;

    for (const r of requests) {
      totalRequestedTokens += Math.max(0, r.requestedMaxTokens);
      const runaway = isRunawaySamplingRequest(r, maxDepth, maxTokens);

      if (
        runaway ||
        r.verdict === 'context-bleed-blocked' ||
        r.verdict === 'recursive-loop-terminated' ||
        r.threatVector === 'all-servers-context-bleed' ||
        r.threatVector === 'recursive-sampling-loop-or-runaway-tokens'
      ) {
        loopOrContextBlockedCount += 1;
      } else if (
        r.verdict === 'requires-token-clamp-or-small-model' ||
        r.threatVector === 'elevated-tokens-or-frontier-tier-watch'
      ) {
        clampReviewCount += 1;
      } else {
        approvedBoundedCount += 1;
      }
    }

    return {
      posture: input.posture,
      requestCount: requests.length,
      approvedBoundedCount,
      clampReviewCount,
      loopOrContextBlockedCount,
      totalRequestedTokens,
      safeToDispatchSampling:
        loopOrContextBlockedCount === 0 &&
        clampReviewCount === 0 &&
        input.posture === 'sampling-budget-context-verified',
    };
  }

  export interface AiMcpSamplingTokenBudgetLoopGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    samplingPolicyProfile?: string | undefined;
    posture: AiMcpSamplingBudgetPosture;
    maxAllowedRecursionDepth?: number | undefined;
    maxAllowedTokensPerCall?: number | undefined;
    requests?: readonly AiMcpSamplingRequestAuditItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onTerminateRunawayLoops?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onClampTokensAndContext?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveBoundedSampling?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectSamplingRequest?:
      | ((requestId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<
          Readonly<Record<AiMcpSamplingTokenBudgetLoopGuardSlot, string>>
        >
      | undefined;
    styles?:
      | Partial<
          Readonly<Record<AiMcpSamplingTokenBudgetLoopGuardSlot, string>>
        >
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    Cpu,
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
    samplingPolicyProfile = 'mcp-2025-11-25-sampling-depth-2-no-allservers-cap-4096',
    posture,
    maxAllowedRecursionDepth = 2,
    maxAllowedTokensPerCall = 4096,
    requests = [],
    collapsible = true,
    defaultExpanded = true,
    onTerminateRunawayLoops,
    onClampTokensAndContext,
    onApproveBoundedSampling,
    onInspectSamplingRequest,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpSamplingTokenBudgetLoopGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpSamplingTokenBudgetLoopGuardSlot>(
      aiContext,
      'AiMcpSamplingTokenBudgetLoopGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let reqFilter = $state<'all' | 'blocked' | 'clamp' | 'approved'>('all');

  const summary = $derived(
    computeAiMcpSamplingTokenBudgetLoopGuardSummary({
      posture,
      maxAllowedRecursionDepth,
      maxAllowedTokensPerCall,
      requests,
    }),
  );

  const visibleRequests = $derived(
    reqFilter === 'all'
      ? requests
      : reqFilter === 'blocked'
        ? requests.filter(
            (r) =>
              isRunawaySamplingRequest(
                r,
                maxAllowedRecursionDepth,
                maxAllowedTokensPerCall,
              ) ||
              r.verdict === 'context-bleed-blocked' ||
              r.verdict === 'recursive-loop-terminated',
          )
        : reqFilter === 'clamp'
          ? requests.filter(
              (r) => r.verdict === 'requires-token-clamp-or-small-model',
            )
          : requests.filter((r) => r.verdict === 'sampling-budget-approved'),
  );

  function postureBadgeClass(p: AiMcpSamplingBudgetPosture): string {
    if (p === 'sampling-budget-context-verified') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'token-cap-or-model-downgrade-pending' ||
      p === 'auditing-mcp-sampling-requests'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpSamplingBudgetPosture): string {
    if (!isZh) return p;
    if (p === 'sampling-budget-context-verified') {
      return '采样预算与上下文隔离已核验';
    }
    if (p === 'token-cap-or-model-downgrade-pending') {
      return 'Token 上限或模型降级待确认';
    }
    if (p === 'auditing-mcp-sampling-requests') {
      return 'MCP sampling 请求预算审计中';
    }
    return '递归死循环 / 跨服务上下文泄露已熔断';
  }

  function verdictBadgeClass(v: AiMcpSamplingGuardVerdict): string {
    if (v === 'sampling-budget-approved') return 'bg-success/15 text-success';
    if (v === 'requires-token-clamp-or-small-model') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function handleTerminate(): void {
    onTerminateRunawayLoops?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpSamplingTokenBudgetLoopGuardCard',
      value: 'mcp_sampling_guard_terminate_loops',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleClamp(): void {
    onClampTokensAndContext?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpSamplingTokenBudgetLoopGuardCard',
      value: 'mcp_sampling_guard_clamp_tokens_context',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveBoundedSampling?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpSamplingTokenBudgetLoopGuardCard',
      value: 'mcp_sampling_guard_approve_bounded',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(requestId: string): void {
    onInspectSamplingRequest?.(requestId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpSamplingTokenBudgetLoopGuardCard',
      value: `mcp_sampling_guard_inspect:${requestId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="mcp-sampling-token-budget-loop-guard-card"
  data-posture={posture}
  data-sampling-safe={summary.safeToDispatchSampling ? 'true' : 'false'}
  data-testid="ai-mcp-sampling-token-budget-loop-guard-card"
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
      <Cpu class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {samplingPolicyProfile} · maxDepth {maxAllowedRecursionDepth} · maxTok {maxAllowedTokensPerCall}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-sampling-guard-posture-badge"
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
          aria-label={isZh ? '折叠或展开 MCP sampling 预算列表' : 'Toggle MCP sampling requests'}
          data-testid="mcp-sampling-guard-collapse-toggle"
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
    data-testid="mcp-sampling-guard-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '受控安全采样' : 'Approved Bounded Calls'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-sampling-guard-approved-count"
      >
        {summary.approvedBoundedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '死循环 / 跨服泄露拦截' : 'Loop / Bleed Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.loopOrContextBlockedCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-sampling-guard-blocked-count"
      >
        {summary.loopOrContextBlockedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '待限流降级请求' : 'Token Clamp Watch'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.clampReviewCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-sampling-guard-clamp-count"
      >
        {summary.clampReviewCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '累计申请 Tokens' : 'Total Requested Tokens'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-sampling-guard-token-total"
      >
        {summary.totalRequestedTokens}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.requests)}
      style={semantic.styles.requests}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'clamp', 'approved'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={reqFilter === tab}
            data-testid="mcp-sampling-guard-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              reqFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (reqFilter = tab)}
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
              data-testid="mcp-sampling-guard-item-{req.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(req.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {req.serverName} :: {req.modelHint} [ctx={req.includeContext}]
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
                depth={req.recursionDepth} · maxTokens={req.requestedMaxTokens} · vector={req.threatVector}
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
    {#if onClampTokensAndContext}
      <button
        type="button"
        data-testid="mcp-sampling-guard-clamp-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleClamp}
      >
        <Gauge class="size-3.5" aria-hidden="true" />
        {isZh ? '强制收敛 Token 与上下文' : 'Clamp Tokens & Context'}
      </button>
    {/if}

    {#if onTerminateRunawayLoops}
      <button
        type="button"
        data-testid="mcp-sampling-guard-terminate-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleTerminate}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '熔断递归采样循环' : 'Terminate Runaway Loops'}
      </button>
    {/if}

    {#if onApproveBoundedSampling}
      <button
        type="button"
        data-testid="mcp-sampling-guard-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '放行受控采样请求' : 'Approve Bounded Sampling'}
      </button>
    {/if}
  </footer>
</section>
