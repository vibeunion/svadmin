<script module lang="ts">
  export type AiMcpResourceSubscriptionFloodSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'subscriptions'
    | 'actions';

  export type AiMcpResourceUriClass =
    | 'workspace-jailed-uri'
    | 'https-pinned-origin'
    | 'unpinned-remote-ssrf'
    | 'local-file-outside-root';

  export type AiMcpResourceSubscriptionVerdict =
    | 'coalesced-within-quota'
    | 'debounce-throttled-watch'
    | 'notification-storm-circuit-broken'
    | 'ssrf-or-unjailed-uri-blocked';

  export type AiMcpResourceSubscriptionPosture =
    | 'subscriptions-coalesced-and-jailed'
    | 'high-churn-debounce-throttled'
    | 'flood-or-ssrf-uri-blocked'
    | 'auditing-resource-streams';

  export interface AiMcpResourceSubscriptionItem {
    readonly id: string;
    readonly serverName: string;
    readonly resourceUri: string;
    readonly uriClass: AiMcpResourceUriClass;
    readonly updatesPerMin: number;
    readonly coalesceWindowMs: number;
    readonly verdict: AiMcpResourceSubscriptionVerdict;
  }

  export interface AiMcpResourceSubscriptionFloodSummaryInput {
    readonly posture: AiMcpResourceSubscriptionPosture;
    readonly maxUpdatesPerMinPerResource?: number | undefined;
    readonly maxTotalSubscriptions?: number | undefined;
    readonly subscriptions?: readonly AiMcpResourceSubscriptionItem[] | undefined;
  }

  export interface AiMcpResourceSubscriptionFloodSummary {
    readonly posture: AiMcpResourceSubscriptionPosture;
    readonly subscriptionCount: number;
    readonly healthySubscriptionCount: number;
    readonly stormOrSsrfBlockedCount: number;
    readonly throttledSubscriptionCount: number;
    readonly overRateLimitCount: number;
    readonly quotaExceeded: boolean;
    readonly safeForLiveContextSync: boolean;
  }

  export function computeAiMcpResourceSubscriptionFloodSummary(
    input: AiMcpResourceSubscriptionFloodSummaryInput,
  ): AiMcpResourceSubscriptionFloodSummary {
    const subscriptions = input.subscriptions ?? [];
    const maxRate = Math.max(1, input.maxUpdatesPerMinPerResource ?? 60);
    const maxSubs = Math.max(1, input.maxTotalSubscriptions ?? 32);

    let healthySubscriptionCount = 0;
    let stormOrSsrfBlockedCount = 0;
    let throttledSubscriptionCount = 0;
    let overRateLimitCount = 0;

    for (const sub of subscriptions) {
      if (sub.updatesPerMin > maxRate) overRateLimitCount += 1;
      if (sub.verdict === 'coalesced-within-quota') {
        healthySubscriptionCount += 1;
      } else if (sub.verdict === 'debounce-throttled-watch') {
        throttledSubscriptionCount += 1;
      } else {
        stormOrSsrfBlockedCount += 1;
      }
    }

    const quotaExceeded = subscriptions.length > maxSubs;

    return {
      posture: input.posture,
      subscriptionCount: subscriptions.length,
      healthySubscriptionCount,
      stormOrSsrfBlockedCount,
      throttledSubscriptionCount,
      overRateLimitCount,
      quotaExceeded,
      safeForLiveContextSync:
        stormOrSsrfBlockedCount === 0 &&
        overRateLimitCount === 0 &&
        !quotaExceeded &&
        input.posture !== 'flood-or-ssrf-uri-blocked' &&
        input.posture !== 'auditing-resource-streams',
    };
  }

  export interface AiMcpResourceSubscriptionFloodCardProps {
    sessionId?: string | undefined;
    title: string;
    subscriptionPolicyProfile?: string | undefined;
    posture: AiMcpResourceSubscriptionPosture;
    maxUpdatesPerMinPerResource?: number | undefined;
    maxTotalSubscriptions?: number | undefined;
    subscriptions?: readonly AiMcpResourceSubscriptionItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onCircuitBreakFloodStreams?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onTightenCoalesceDebounce?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onPruneStaleSubscriptions?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectSubscription?:
      | ((subscriptionId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpResourceSubscriptionFloodSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpResourceSubscriptionFloodSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    Activity,
    ChevronDown,
    Radio,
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
    subscriptionPolicyProfile = 'mcp-2025-11-25-resource-subscribe-coalesce-ssrf-lock',
    posture,
    maxUpdatesPerMinPerResource = 60,
    maxTotalSubscriptions = 32,
    subscriptions = [],
    collapsible = true,
    defaultExpanded = true,
    onCircuitBreakFloodStreams,
    onTightenCoalesceDebounce,
    onPruneStaleSubscriptions,
    onInspectSubscription,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpResourceSubscriptionFloodCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpResourceSubscriptionFloodSlot>(
      aiContext,
      'AiMcpResourceSubscriptionFloodCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let subFilter = $state<'all' | 'blocked' | 'throttled' | 'healthy'>('all');

  const summary = $derived(
    computeAiMcpResourceSubscriptionFloodSummary({
      posture,
      maxUpdatesPerMinPerResource,
      maxTotalSubscriptions,
      subscriptions,
    }),
  );

  const visibleSubscriptions = $derived(
    subFilter === 'all'
      ? subscriptions
      : subFilter === 'blocked'
        ? subscriptions.filter(
            (s) =>
              s.verdict === 'notification-storm-circuit-broken' ||
              s.verdict === 'ssrf-or-unjailed-uri-blocked',
          )
        : subFilter === 'throttled'
          ? subscriptions.filter(
              (s) => s.verdict === 'debounce-throttled-watch',
            )
          : subscriptions.filter(
              (s) => s.verdict === 'coalesced-within-quota',
            ),
  );

  function postureBadgeClass(p: AiMcpResourceSubscriptionPosture): string {
    if (p === 'subscriptions-coalesced-and-jailed') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'high-churn-debounce-throttled' ||
      p === 'auditing-resource-streams'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpResourceSubscriptionPosture): string {
    if (!isZh) return p;
    if (p === 'subscriptions-coalesced-and-jailed') return '资源订阅已合并且边界受控';
    if (p === 'high-churn-debounce-throttled') return '高频变更流已防抖限流';
    if (p === 'auditing-resource-streams') return '资源订阅流审计中';
    return '通知风暴 / 越界 URI 已熔断';
  }

  function verdictBadgeClass(v: AiMcpResourceSubscriptionVerdict): string {
    if (v === 'coalesced-within-quota') return 'bg-success/15 text-success';
    if (v === 'debounce-throttled-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleCircuitBreak(): void {
    onCircuitBreakFloodStreams?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpResourceSubscriptionFloodCard',
      value: 'mcp_resource_sub_circuit_break',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleTightenDebounce(): void {
    onTightenCoalesceDebounce?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpResourceSubscriptionFloodCard',
      value: 'mcp_resource_sub_tighten_debounce',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handlePruneStale(): void {
    onPruneStaleSubscriptions?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpResourceSubscriptionFloodCard',
      value: 'mcp_resource_sub_prune_stale',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(subscriptionId: string): void {
    onInspectSubscription?.(subscriptionId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpResourceSubscriptionFloodCard',
      value: `mcp_resource_sub_inspect:${subscriptionId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="mcp-resource-subscription-flood-card"
  data-posture={posture}
  data-sync-safe={summary.safeForLiveContextSync ? 'true' : 'false'}
  data-testid="ai-mcp-resource-subscription-flood-card"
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
      <Radio class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {subscriptionPolicyProfile} · subs {summary.subscriptionCount}/{maxTotalSubscriptions} · rateCap {maxUpdatesPerMinPerResource}/min
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-sub-flood-posture-badge"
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
          aria-label={isZh ? '折叠或展开 MCP 资源订阅流列表' : 'Toggle MCP resource subscription stream list'}
          data-testid="mcp-sub-flood-collapse-toggle"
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
    data-testid="mcp-sub-flood-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '合规合并订阅' : 'Healthy Coalesced'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-sub-flood-healthy-count"
      >
        {summary.healthySubscriptionCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '风暴 / SSRF 阻断' : 'Flood / SSRF Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.stormOrSsrfBlockedCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-sub-flood-blocked-count"
      >
        {summary.stormOrSsrfBlockedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '防抖限流订阅' : 'Debounce Throttled'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.throttledSubscriptionCount > 0
            ? 'text-warning'
            : 'text-success',
        )}
        data-testid="mcp-sub-flood-throttled-count"
      >
        {summary.throttledSubscriptionCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '超频资源流数' : 'Over Rate Cap'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.overRateLimitCount > 0
            ? 'text-destructive'
            : 'text-foreground',
        )}
        data-testid="mcp-sub-flood-overrate-count"
      >
        {summary.overRateLimitCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.subscriptions)}
      style={semantic.styles.subscriptions}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'throttled', 'healthy'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={subFilter === tab}
            data-testid="mcp-sub-flood-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              subFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (subFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleSubscriptions as sub (sub.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-sub-flood-item-{sub.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(sub.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {sub.serverName} :: {sub.resourceUri}
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(sub.verdict),
                  )}
                >
                  {sub.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                uriClass={sub.uriClass} · rate={sub.updatesPerMin}/min · coalesce={sub.coalesceWindowMs}ms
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
    {#if onPruneStaleSubscriptions}
      <button
        type="button"
        data-testid="mcp-sub-flood-prune-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handlePruneStale}
      >
        <Activity class="size-3.5" aria-hidden="true" />
        {isZh ? '清理闲置订阅' : 'Prune Stale Subscriptions'}
      </button>
    {/if}

    {#if onCircuitBreakFloodStreams}
      <button
        type="button"
        data-testid="mcp-sub-flood-circuitbreak-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleCircuitBreak}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '熔断风暴与 SSRF 流' : 'Circuit-Break Flood Streams'}
      </button>
    {/if}

    {#if onTightenCoalesceDebounce}
      <button
        type="button"
        data-testid="mcp-sub-flood-debounce-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleTightenDebounce}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '收紧防抖合并窗口' : 'Tighten Coalesce Debounce'}
      </button>
    {/if}
  </footer>
</section>
