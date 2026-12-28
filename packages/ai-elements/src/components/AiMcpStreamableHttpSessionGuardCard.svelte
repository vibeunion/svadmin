<script module lang="ts">
  export type AiMcpStreamableHttpSessionGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'sessions'
    | 'actions';

  export type AiMcpStreamableHttpOriginState =
    | 'allowlisted-origin-verified'
    | 'missing-origin-nonbrowser'
    | 'untrusted-origin-mismatch';

  export type AiMcpStreamableHttpThreatVector =
    | 'pinned-origin-high-entropy-session'
    | 'stale-session-rotation-or-stream-cap-watch'
    | 'cross-tenant-last-event-id-replay-mismatch'
    | 'untrusted-origin-or-low-entropy-session-id';

  export type AiMcpStreamableHttpGuardVerdict =
    | 'streamable-session-verified'
    | 'requires-session-id-rotation'
    | 'sse-replay-cursor-rejected'
    | 'origin-or-session-blocked';

  export type AiMcpStreamableHttpPosture =
    | 'streamable-http-sessions-verified'
    | 'session-rotation-or-stream-quota-pending'
    | 'untrusted-origin-or-replay-session-blocked'
    | 'auditing-mcp-streamable-http-sessions';

  export interface AiMcpStreamableHttpSessionAuditItem {
    readonly id: string;
    readonly endpointName: string;
    readonly originHeaderState: AiMcpStreamableHttpOriginState;
    readonly sessionIdEntropyBits: number;
    readonly activeSseStreams: number;
    readonly lastEventIdTenantMatched: boolean;
    readonly threatVector: AiMcpStreamableHttpThreatVector;
    readonly verdict: AiMcpStreamableHttpGuardVerdict;
  }

  export interface AiMcpStreamableHttpSessionGuardSummaryInput {
    readonly posture: AiMcpStreamableHttpPosture;
    readonly minRequiredEntropyBits?: number | undefined;
    readonly maxConcurrentSseStreams?: number | undefined;
    readonly sessions?: readonly AiMcpStreamableHttpSessionAuditItem[] | undefined;
  }

  export interface AiMcpStreamableHttpSessionGuardSummary {
    readonly posture: AiMcpStreamableHttpPosture;
    readonly sessionCount: number;
    readonly verifiedSessionCount: number;
    readonly rotationWatchCount: number;
    readonly blockedOriginOrReplayCount: number;
    readonly totalActiveSseStreams: number;
    readonly safeToAcceptTransportStream: boolean;
  }

  export function isUnsafeStreamableHttpSession(
    item: Pick<
      AiMcpStreamableHttpSessionAuditItem,
      | 'originHeaderState'
      | 'sessionIdEntropyBits'
      | 'activeSseStreams'
      | 'lastEventIdTenantMatched'
    >,
    minRequiredEntropyBits = 128,
    maxConcurrentSseStreams = 4,
  ): boolean {
    return (
      item.originHeaderState === 'untrusted-origin-mismatch' ||
      !item.lastEventIdTenantMatched ||
      item.sessionIdEntropyBits < minRequiredEntropyBits ||
      item.activeSseStreams > maxConcurrentSseStreams ||
      item.activeSseStreams < 0
    );
  }

  export function computeAiMcpStreamableHttpSessionGuardSummary(
    input: AiMcpStreamableHttpSessionGuardSummaryInput,
  ): AiMcpStreamableHttpSessionGuardSummary {
    const sessions = input.sessions ?? [];
    const minBits = input.minRequiredEntropyBits ?? 128;
    const maxStreams = input.maxConcurrentSseStreams ?? 4;

    let verifiedSessionCount = 0;
    let rotationWatchCount = 0;
    let blockedOriginOrReplayCount = 0;
    let totalActiveSseStreams = 0;

    for (const s of sessions) {
      totalActiveSseStreams += Math.max(0, s.activeSseStreams);
      const unsafe = isUnsafeStreamableHttpSession(s, minBits, maxStreams);

      if (
        unsafe ||
        s.verdict === 'sse-replay-cursor-rejected' ||
        s.verdict === 'origin-or-session-blocked' ||
        s.threatVector === 'cross-tenant-last-event-id-replay-mismatch' ||
        s.threatVector === 'untrusted-origin-or-low-entropy-session-id'
      ) {
        blockedOriginOrReplayCount += 1;
      } else if (
        s.verdict === 'requires-session-id-rotation' ||
        s.threatVector === 'stale-session-rotation-or-stream-cap-watch'
      ) {
        rotationWatchCount += 1;
      } else {
        verifiedSessionCount += 1;
      }
    }

    return {
      posture: input.posture,
      sessionCount: sessions.length,
      verifiedSessionCount,
      rotationWatchCount,
      blockedOriginOrReplayCount,
      totalActiveSseStreams,
      safeToAcceptTransportStream:
        blockedOriginOrReplayCount === 0 &&
        rotationWatchCount === 0 &&
        input.posture === 'streamable-http-sessions-verified',
    };
  }

  export interface AiMcpStreamableHttpSessionGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    transportPolicyProfile?: string | undefined;
    posture: AiMcpStreamableHttpPosture;
    minRequiredEntropyBits?: number | undefined;
    maxConcurrentSseStreams?: number | undefined;
    sessions?: readonly AiMcpStreamableHttpSessionAuditItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onTerminateUntrustedSessions?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onRotateSessionIdentifiers?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedSessions?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectTransportSession?:
      | ((auditItemId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpStreamableHttpSessionGuardSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpStreamableHttpSessionGuardSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    Network,
    RefreshCw,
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
    transportPolicyProfile = 'mcp-2025-11-25-streamable-http-origin-128bit-session-4-sse',
    posture,
    minRequiredEntropyBits = 128,
    maxConcurrentSseStreams = 4,
    sessions = [],
    collapsible = true,
    defaultExpanded = true,
    onTerminateUntrustedSessions,
    onRotateSessionIdentifiers,
    onApproveVerifiedSessions,
    onInspectTransportSession,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpStreamableHttpSessionGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpStreamableHttpSessionGuardSlot>(
      aiContext,
      'AiMcpStreamableHttpSessionGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let sessFilter = $state<'all' | 'blocked' | 'rotate' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpStreamableHttpSessionGuardSummary({
      posture,
      minRequiredEntropyBits,
      maxConcurrentSseStreams,
      sessions,
    }),
  );

  const visibleSessions = $derived(
    sessFilter === 'all'
      ? sessions
      : sessFilter === 'blocked'
        ? sessions.filter(
            (s) =>
              isUnsafeStreamableHttpSession(
                s,
                minRequiredEntropyBits,
                maxConcurrentSseStreams,
              ) ||
              s.verdict === 'sse-replay-cursor-rejected' ||
              s.verdict === 'origin-or-session-blocked',
          )
        : sessFilter === 'rotate'
          ? sessions.filter((s) => s.verdict === 'requires-session-id-rotation')
          : sessions.filter((s) => s.verdict === 'streamable-session-verified'),
  );

  function postureBadgeClass(p: AiMcpStreamableHttpPosture): string {
    if (p === 'streamable-http-sessions-verified') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'session-rotation-or-stream-quota-pending' ||
      p === 'auditing-mcp-streamable-http-sessions'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpStreamableHttpPosture): string {
    if (!isZh) return p;
    if (p === 'streamable-http-sessions-verified') {
      return 'Streamable HTTP 会话与来源已核验';
    }
    if (p === 'session-rotation-or-stream-quota-pending') {
      return '会话 ID 轮换或 SSE 并发配额待确认';
    }
    if (p === 'auditing-mcp-streamable-http-sessions') {
      return 'MCP Streamable HTTP 传输审计中';
    }
    return '非法 Origin 或跨租户重放会话已拦截';
  }

  function verdictBadgeClass(v: AiMcpStreamableHttpGuardVerdict): string {
    if (v === 'streamable-session-verified') return 'bg-success/15 text-success';
    if (v === 'requires-session-id-rotation') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function handleTerminate(): void {
    onTerminateUntrustedSessions?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpStreamableHttpSessionGuardCard',
      value: 'mcp_streamable_http_terminate_untrusted',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleRotate(): void {
    onRotateSessionIdentifiers?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpStreamableHttpSessionGuardCard',
      value: 'mcp_streamable_http_rotate_session_ids',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveVerifiedSessions?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpStreamableHttpSessionGuardCard',
      value: 'mcp_streamable_http_approve_verified',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(auditItemId: string): void {
    onInspectTransportSession?.(auditItemId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpStreamableHttpSessionGuardCard',
      value: `mcp_streamable_http_inspect:${auditItemId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="mcp-streamable-http-session-guard-card"
  data-posture={posture}
  data-transport-safe={summary.safeToAcceptTransportStream ? 'true' : 'false'}
  data-testid="ai-mcp-streamable-http-session-guard-card"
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
      <Network class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {transportPolicyProfile} · minEntropy {minRequiredEntropyBits}b · maxSSE {maxConcurrentSseStreams}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-streamable-http-posture-badge"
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
          aria-label={isZh ? '折叠或展开 Streamable HTTP 会话列表' : 'Toggle Streamable HTTP sessions'}
          data-testid="mcp-streamable-http-collapse-toggle"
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
    data-testid="mcp-streamable-http-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '已核验安全会话' : 'Verified Sessions'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-streamable-http-verified-count"
      >
        {summary.verifiedSessionCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '来源 / 重放拦截' : 'Origin / Replay Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.blockedOriginOrReplayCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-streamable-http-blocked-count"
      >
        {summary.blockedOriginOrReplayCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '待轮换会话标识' : 'Session Rotation Watch'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.rotationWatchCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-streamable-http-rotate-count"
      >
        {summary.rotationWatchCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '活跃并发 SSE 流' : 'Active SSE Streams'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-streamable-http-sse-total"
      >
        {summary.totalActiveSseStreams}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.sessions)}
      style={semantic.styles.sessions}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'rotate', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={sessFilter === tab}
            data-testid="mcp-streamable-http-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              sessFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (sessFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleSessions as sess (sess.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-streamable-http-item-{sess.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(sess.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {sess.endpointName} [{sess.originHeaderState}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(sess.verdict),
                  )}
                >
                  {sess.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                entropy={sess.sessionIdEntropyBits}b · sse={sess.activeSseStreams} · tenantCursorOk={sess.lastEventIdTenantMatched} · vector={sess.threatVector}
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
    {#if onRotateSessionIdentifiers}
      <button
        type="button"
        data-testid="mcp-streamable-http-rotate-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleRotate}
      >
        <RefreshCw class="size-3.5" aria-hidden="true" />
        {isZh ? '轮换 Mcp-Session-Id' : 'Rotate Session IDs'}
      </button>
    {/if}

    {#if onTerminateUntrustedSessions}
      <button
        type="button"
        data-testid="mcp-streamable-http-terminate-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleTerminate}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '终止不可信传输会话' : 'Terminate Untrusted Sessions'}
      </button>
    {/if}

    {#if onApproveVerifiedSessions}
      <button
        type="button"
        data-testid="mcp-streamable-http-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '放行已核验传输流' : 'Approve Verified Sessions'}
      </button>
    {/if}
  </footer>
</section>
