<script module lang="ts">
  export type AiMcpMrtrInputRequiredLoopGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'exchanges'
    | 'actions';

  export type AiMcpMrtrResultType = 'complete' | 'input_required';

  export type AiMcpDeprecatedPushOrRemovedRpc =
    | 'none'
    | 'sampling/createMessage'
    | 'roots/list'
    | 'logging/setLevel'
    | 'tasks/list';

  export type AiMcpMrtrThreatVector =
    | 'mrtr-correlated-sep2567-handle-bounded'
    | 'multi-turn-input-required-near-cap-watch'
    | 'runaway-input-required-loop-or-uncorrelated-response'
    | 'sep2567-cross-tool-handle-replay-or-deprecated-push-rpc';

  export type AiMcpMrtrGuardVerdict =
    | 'mrtr-roundtrip-verified'
    | 'multi-turn-depth-watch'
    | 'input-required-loop-or-correlation-blocked'
    | 'sep2567-handle-replay-or-deprecated-rpc-blocked';

  export type AiMcpMrtrGuardPosture =
    | 'mrtr-correlated-and-sep2567-handles-bounded'
    | 'multi-turn-elicitation-roundtrip-watch'
    | 'runaway-mrtr-loop-or-deprecated-push-blocked'
    | 'auditing-mcp-2026-mrtr-exchanges';

  export interface AiMcpMrtrExchangeAuditItem {
    readonly id: string;
    readonly toolName: string;
    readonly resultType: AiMcpMrtrResultType;
    readonly roundTripDepth: number;
    readonly issuedInputRequestIds: readonly string[];
    readonly submittedInputResponseIds: readonly string[];
    readonly sep2567ToolArgHandleVerified: boolean;
    readonly callerPrincipalSub: string;
    readonly handleBoundToolName?: string | undefined;
    readonly handleBoundPrincipalSub?: string | undefined;
    readonly deprecatedPushOrRemovedRpcAttempt: AiMcpDeprecatedPushOrRemovedRpc;
    readonly threatVector: AiMcpMrtrThreatVector;
    readonly verdict: AiMcpMrtrGuardVerdict;
  }

  export interface AiMcpMrtrInputRequiredLoopGuardSummaryInput {
    readonly posture: AiMcpMrtrGuardPosture;
    readonly maxAllowedRoundTrips?: number | undefined;
    readonly exchanges?: readonly AiMcpMrtrExchangeAuditItem[] | undefined;
  }

  export interface AiMcpMrtrInputRequiredLoopGuardSummary {
    readonly posture: AiMcpMrtrGuardPosture;
    readonly exchangeCount: number;
    readonly verifiedMrtrCount: number;
    readonly multiTurnWatchCount: number;
    readonly blockedLoopOrReplayCount: number;
    readonly peakObservedRoundTrips: number;
    readonly safeToContinueMrtrExchanges: boolean;
  }

  export function isUnsafeOrDeprecatedMcpMrtrFlow(
    item: Pick<
      AiMcpMrtrExchangeAuditItem,
      | 'toolName'
      | 'resultType'
      | 'roundTripDepth'
      | 'issuedInputRequestIds'
      | 'submittedInputResponseIds'
      | 'sep2567ToolArgHandleVerified'
      | 'callerPrincipalSub'
      | 'handleBoundToolName'
      | 'handleBoundPrincipalSub'
      | 'deprecatedPushOrRemovedRpcAttempt'
    >,
    maxAllowedRoundTrips = 4,
  ): boolean {
    const cap = Math.max(1, Math.trunc(maxAllowedRoundTrips));
    if (item.roundTripDepth < 1 || item.roundTripDepth > cap) {
      return true;
    }

    if (item.deprecatedPushOrRemovedRpcAttempt !== 'none') {
      return true;
    }

    if (
      item.resultType === 'input_required' &&
      item.issuedInputRequestIds.length === 0
    ) {
      return true;
    }

    const issuedSet = new Set(item.issuedInputRequestIds);
    const seenResponses = new Set<string>();
    for (const respId of item.submittedInputResponseIds) {
      if (!respId || !issuedSet.has(respId) || seenResponses.has(respId)) {
        return true;
      }
      seenResponses.add(respId);
    }

    const sep2567ReplayOrUnbound =
      !item.sep2567ToolArgHandleVerified ||
      !item.callerPrincipalSub.trim() ||
      !item.handleBoundToolName ||
      item.handleBoundToolName !== item.toolName ||
      !item.handleBoundPrincipalSub ||
      item.handleBoundPrincipalSub !== item.callerPrincipalSub;

    return sep2567ReplayOrUnbound;
  }

  export function computeAiMcpMrtrInputRequiredLoopGuardSummary(
    input: AiMcpMrtrInputRequiredLoopGuardSummaryInput,
  ): AiMcpMrtrInputRequiredLoopGuardSummary {
    const exchanges = input.exchanges ?? [];
    const maxAllowedRoundTrips = Math.max(
      1,
      Math.trunc(input.maxAllowedRoundTrips ?? 4),
    );

    let verifiedMrtrCount = 0;
    let multiTurnWatchCount = 0;
    let blockedLoopOrReplayCount = 0;
    let peakObservedRoundTrips = 0;

    for (const ex of exchanges) {
      if (ex.roundTripDepth > peakObservedRoundTrips) {
        peakObservedRoundTrips = ex.roundTripDepth;
      }
      const unsafe = isUnsafeOrDeprecatedMcpMrtrFlow(ex, maxAllowedRoundTrips);
      if (
        unsafe ||
        ex.verdict === 'input-required-loop-or-correlation-blocked' ||
        ex.verdict === 'sep2567-handle-replay-or-deprecated-rpc-blocked' ||
        ex.threatVector ===
          'runaway-input-required-loop-or-uncorrelated-response' ||
        ex.threatVector ===
          'sep2567-cross-tool-handle-replay-or-deprecated-push-rpc'
      ) {
        blockedLoopOrReplayCount += 1;
      } else if (
        ex.verdict === 'multi-turn-depth-watch' ||
        ex.threatVector === 'multi-turn-input-required-near-cap-watch' ||
        (ex.resultType === 'input_required' &&
          ex.roundTripDepth >= Math.max(2, maxAllowedRoundTrips - 1))
      ) {
        multiTurnWatchCount += 1;
      } else {
        verifiedMrtrCount += 1;
      }
    }

    return {
      posture: input.posture,
      exchangeCount: exchanges.length,
      verifiedMrtrCount,
      multiTurnWatchCount,
      blockedLoopOrReplayCount,
      peakObservedRoundTrips,
      safeToContinueMrtrExchanges:
        blockedLoopOrReplayCount === 0 &&
        multiTurnWatchCount === 0 &&
        input.posture === 'mrtr-correlated-and-sep2567-handles-bounded',
    };
  }

  export interface AiMcpMrtrInputRequiredLoopGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    mrtrPolicyProfile?: string | undefined;
    posture: AiMcpMrtrGuardPosture;
    maxAllowedRoundTrips?: number | undefined;
    exchanges?: readonly AiMcpMrtrExchangeAuditItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onTerminateRunawayMrtrAndDeprecatedRpcs?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onRebindSep2567ToolArgHandles?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveBoundedMrtrExchanges?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectMrtrExchange?:
      | ((exchangeId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpMrtrInputRequiredLoopGuardSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpMrtrInputRequiredLoopGuardSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    GitCompareArrows,
    Repeat2,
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
    mrtrPolicyProfile = 'mcp-2026-07-28-mrtr-input-required-sep2567-tool-arg-handle-guard',
    posture,
    maxAllowedRoundTrips = 4,
    exchanges = [],
    collapsible = true,
    defaultExpanded = true,
    onTerminateRunawayMrtrAndDeprecatedRpcs,
    onRebindSep2567ToolArgHandles,
    onApproveBoundedMrtrExchanges,
    onInspectMrtrExchange,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpMrtrInputRequiredLoopGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpMrtrInputRequiredLoopGuardSlot>(
      aiContext,
      'AiMcpMrtrInputRequiredLoopGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let exchangeFilter = $state<'all' | 'blocked' | 'watch' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpMrtrInputRequiredLoopGuardSummary({
      posture,
      maxAllowedRoundTrips,
      exchanges,
    }),
  );

  const visibleExchanges = $derived(
    exchangeFilter === 'all'
      ? exchanges
      : exchangeFilter === 'blocked'
        ? exchanges.filter(
            (ex) =>
              isUnsafeOrDeprecatedMcpMrtrFlow(ex, maxAllowedRoundTrips) ||
              ex.verdict === 'input-required-loop-or-correlation-blocked' ||
              ex.verdict === 'sep2567-handle-replay-or-deprecated-rpc-blocked',
          )
        : exchangeFilter === 'watch'
          ? exchanges.filter(
              (ex) =>
                !isUnsafeOrDeprecatedMcpMrtrFlow(ex, maxAllowedRoundTrips) &&
                (ex.verdict === 'multi-turn-depth-watch' ||
                  (ex.resultType === 'input_required' &&
                    ex.roundTripDepth >= Math.max(2, maxAllowedRoundTrips - 1))),
            )
          : exchanges.filter(
              (ex) =>
                !isUnsafeOrDeprecatedMcpMrtrFlow(ex, maxAllowedRoundTrips) &&
                ex.verdict === 'mrtr-roundtrip-verified',
            ),
  );

  function postureBadgeClass(p: AiMcpMrtrGuardPosture): string {
    if (p === 'mrtr-correlated-and-sep2567-handles-bounded') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'multi-turn-elicitation-roundtrip-watch' ||
      p === 'auditing-mcp-2026-mrtr-exchanges'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpMrtrGuardPosture): string {
    if (!isZh) return p;
    if (p === 'mrtr-correlated-and-sep2567-handles-bounded') {
      return 'MRTR 关联校验与 SEP-2567 句柄受界合规';
    }
    if (p === 'multi-turn-elicitation-roundtrip-watch') {
      return 'MRTR 多轮 input_required 深度接近上限观察';
    }
    if (p === 'auditing-mcp-2026-mrtr-exchanges') {
      return 'MCP 2026-07-28 MRTR 多轮交互审计中';
    }
    return 'MRTR 递归风暴或已废弃反向推送 RPC 已阻断';
  }

  function verdictBadgeClass(v: AiMcpMrtrGuardVerdict): string {
    if (v === 'mrtr-roundtrip-verified') {
      return 'bg-success/15 text-success';
    }
    if (v === 'multi-turn-depth-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function handleTerminate(): void {
    onTerminateRunawayMrtrAndDeprecatedRpcs?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpMrtrInputRequiredLoopGuardCard',
      value: 'mcp_mrtr_terminate_runaway_loops_and_deprecated_rpcs',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleRebindHandles(): void {
    onRebindSep2567ToolArgHandles?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpMrtrInputRequiredLoopGuardCard',
      value: 'mcp_mrtr_rebind_sep2567_tool_arg_handles',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveBoundedMrtrExchanges?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpMrtrInputRequiredLoopGuardCard',
      value: 'mcp_mrtr_approve_bounded_exchanges',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(exchangeId: string): void {
    onInspectMrtrExchange?.(exchangeId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpMrtrInputRequiredLoopGuardCard',
      value: `mcp_mrtr_inspect_exchange:${exchangeId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  data-slot="ai-mcp-mrtr-input-required-loop-guard-card"
  data-testid="ai-mcp-mrtr-input-required-loop-guard-card"
  data-posture={posture}
  data-mrtr-safe={summary.safeToContinueMrtrExchanges}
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
      <Repeat2 class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {mrtrPolicyProfile} · maxRoundTrips={maxAllowedRoundTrips}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-mrtr-posture-badge"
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
          aria-label={isZh
            ? '折叠或展开 MCP MRTR 多轮交互审计列表'
            : 'Toggle MCP MRTR multi-round-trip exchange audit list'}
          data-testid="mcp-mrtr-collapse-toggle"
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
    data-testid="mcp-mrtr-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '已核验 MRTR 往返流' : 'Verified MRTR Flows'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-mrtr-verified-count"
      >
        {summary.verifiedMrtrCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '循环 / 句柄重放 / 废弃 RPC 阻断' : 'Loop / Replay / Push Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.blockedLoopOrReplayCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-mrtr-blocked-count"
      >
        {summary.blockedLoopOrReplayCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '多轮 input_required 观察' : 'Multi-Turn Depth Watch'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.multiTurnWatchCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-mrtr-watch-count"
      >
        {summary.multiTurnWatchCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '峰值 MRTR 往返轮次' : 'Peak MRTR Round-Trips'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-mrtr-peak-depth"
      >
        {summary.peakObservedRoundTrips}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.exchanges)}
      style={semantic.styles.exchanges}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'watch', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={exchangeFilter === tab}
            data-testid="mcp-mrtr-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              exchangeFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (exchangeFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleExchanges as item (item.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-mrtr-item-{item.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(item.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {item.toolName} [resultType={item.resultType} · depth={item.roundTripDepth}/{maxAllowedRoundTrips}]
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
                reqIds=[{item.issuedInputRequestIds.join(',')}] · respIds=[{item.submittedInputResponseIds.join(',')}] · sep2567={item.sep2567ToolArgHandleVerified} (tool={item.handleBoundToolName ?? 'unbound'}, sub={item.handleBoundPrincipalSub ?? 'unbound'}) · deprecatedRpc={item.deprecatedPushOrRemovedRpcAttempt} · vector={item.threatVector}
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
    {#if onRebindSep2567ToolArgHandles}
      <button
        type="button"
        data-testid="mcp-mrtr-rebind-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleRebindHandles}
      >
        <GitCompareArrows class="size-3.5" aria-hidden="true" />
        {isZh ? '重绑 SEP-2567 工具级状态句柄' : 'Rebind SEP-2567 Tool State Handles'}
      </button>
    {/if}

    {#if onTerminateRunawayMrtrAndDeprecatedRpcs}
      <button
        type="button"
        data-testid="mcp-mrtr-terminate-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleTerminate}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '终止 MRTR 死循环与废弃反向推送' : 'Terminate MRTR Loops & Deprecated RPCs'}
      </button>
    {/if}

    {#if onApproveBoundedMrtrExchanges}
      <button
        type="button"
        data-testid="mcp-mrtr-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '放行合规 MRTR 交互流' : 'Approve Bounded MRTR Exchanges'}
      </button>
    {/if}
  </footer>
</section>
