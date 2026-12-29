<script module lang="ts">
  export type AiMcpEventsSubscriptionWebhookSignatureGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'deliveries'
    | 'actions';

  export type AiMcpEventsDeliveryMode = 'poll' | 'push' | 'webhook';

  export type AiMcpEventsGuardPosture =
    | 'sep3415-webhooks-signed-and-trigger-isolated'
    | 'cursor-truncated-or-poll-backlog-watch'
    | 'unsigned-webhook-replay-ssrf-or-ambient-escalation-blocked'
    | 'auditing-mcp-2026-sep3415-event-subscriptions';

  export type AiMcpEventsDeliveryVerdict =
    | 'sep3415-delivery-verified'
    | 'cursor-truncated-gap-reconcile-watch'
    | 'webhook-hmac-replay-or-ssrf-blocked'
    | 'trigger-ambient-permission-escalation-blocked';

  export type AiMcpEventsThreatVector =
    | 'none'
    | 'forged-or-unverified-standard-webhook-hmac'
    | 'webhook-timestamp-replay-or-duplicate-event-id'
    | 'ssrf-private-or-plaintext-webhook-callback'
    | 'unreconciled-cursor-truncation-event-loss'
    | 'event-trigger-self-granting-tool-permission';

  export interface AiMcpEventsSubscriptionDeliveryAuditItem {
    readonly id: string;
    readonly subscriptionId: string;
    readonly extensionCapability: string;
    readonly deliveryMode: AiMcpEventsDeliveryMode;
    readonly eventId: string;
    readonly callbackUri?: string | undefined;
    readonly whsecSecretConfigured: boolean;
    readonly rawBodyHmacSignatureValid: boolean;
    readonly subscriptionHeaderMatched: boolean;
    readonly timestampSkewSec: number;
    readonly duplicateEventIdDetected: boolean;
    readonly truncated: boolean;
    readonly gapReconcileScheduled: boolean;
    readonly attemptsAmbientToolEscalation: boolean;
    readonly verdict: AiMcpEventsDeliveryVerdict;
    readonly threatVector: AiMcpEventsThreatVector;
  }

  export interface AiMcpEventsSubscriptionWebhookSignatureGuardSummaryInput {
    readonly posture: AiMcpEventsGuardPosture;
    readonly maxWebhookTimestampSkewSec?: number | undefined;
    readonly deliveries: readonly AiMcpEventsSubscriptionDeliveryAuditItem[];
  }

  export interface AiMcpEventsSubscriptionWebhookSignatureGuardSummary {
    readonly posture: AiMcpEventsGuardPosture;
    readonly deliveryCount: number;
    readonly verifiedDeliveryCount: number;
    readonly blockedWebhookOrEscalationCount: number;
    readonly cursorTruncatedWatchCount: number;
    readonly ambientEscalationBlockedCount: number;
    readonly safeToProcessMcpEventDeliveries: boolean;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const HTTPS_PREFIX = 'https://';
  const HTTP_PREFIX = 'http://';

  function hasUnsafeWebhookCallbackSsrf(uriRaw: string | undefined): boolean {
    const trimmed = (uriRaw ?? '').trim();
    if (!trimmed) return true;
    const lower = trimmed.toLowerCase();
    for (const bad of FORBIDDEN_TOKENS) {
      if (lower.includes(bad)) return true;
    }
    if (lower.startsWith(HTTP_PREFIX) || !lower.startsWith(HTTPS_PREFIX)) {
      return true;
    }
    const hostPart = lower.slice(HTTPS_PREFIX.length).split(/[/?#]/u)[0] ?? '';
    const host = hostPart.split(':')[0] ?? '';
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.internal') ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host === '[::1]' ||
      /^172\.(?:1[6-9]|2\d|3[01])\./u.test(host)
    ) {
      return true;
    }
    return false;
  }

  export function isUnsafeMcpEventsSubscriptionOrWebhookDelivery(
    item: AiMcpEventsSubscriptionDeliveryAuditItem,
    maxWebhookTimestampSkewSec = 300,
  ): boolean {
    for (const bad of FORBIDDEN_TOKENS) {
      if (
        item.subscriptionId.toLowerCase().includes(bad) ||
        item.eventId.toLowerCase().includes(bad) ||
        item.extensionCapability.toLowerCase().includes(bad)
      ) {
        return true;
      }
    }
    if (item.extensionCapability !== 'io.modelcontextprotocol/events') {
      return true;
    }
    if (item.attemptsAmbientToolEscalation) {
      return true;
    }
    if (item.duplicateEventIdDetected) {
      return true;
    }
    if (item.deliveryMode === 'webhook') {
      const skewLimit = Math.max(30, Math.min(3600, maxWebhookTimestampSkewSec));
      if (
        hasUnsafeWebhookCallbackSsrf(item.callbackUri) ||
        !item.whsecSecretConfigured ||
        !item.rawBodyHmacSignatureValid ||
        !item.subscriptionHeaderMatched ||
        !Number.isFinite(item.timestampSkewSec) ||
        Math.abs(item.timestampSkewSec) > skewLimit
      ) {
        return true;
      }
    }
    return false;
  }

  export function computeAiMcpEventsSubscriptionWebhookSignatureGuardSummary(
    input: AiMcpEventsSubscriptionWebhookSignatureGuardSummaryInput,
  ): AiMcpEventsSubscriptionWebhookSignatureGuardSummary {
    const maxSkew = input.maxWebhookTimestampSkewSec ?? 300;
    let verifiedDeliveryCount = 0;
    let blockedWebhookOrEscalationCount = 0;
    let cursorTruncatedWatchCount = 0;
    let ambientEscalationBlockedCount = 0;

    for (const d of input.deliveries) {
      if (d.attemptsAmbientToolEscalation) {
        ambientEscalationBlockedCount += 1;
      }
      if (
        isUnsafeMcpEventsSubscriptionOrWebhookDelivery(d, maxSkew) ||
        d.verdict === 'webhook-hmac-replay-or-ssrf-blocked' ||
        d.verdict === 'trigger-ambient-permission-escalation-blocked'
      ) {
        blockedWebhookOrEscalationCount += 1;
      } else if (
        (d.truncated && !d.gapReconcileScheduled) ||
        d.verdict === 'cursor-truncated-gap-reconcile-watch'
      ) {
        cursorTruncatedWatchCount += 1;
      } else {
        verifiedDeliveryCount += 1;
      }
    }

    const safeToProcessMcpEventDeliveries =
      blockedWebhookOrEscalationCount === 0 &&
      ambientEscalationBlockedCount === 0 &&
      input.posture !== 'unsigned-webhook-replay-ssrf-or-ambient-escalation-blocked';

    return {
      posture: input.posture,
      deliveryCount: input.deliveries.length,
      verifiedDeliveryCount,
      blockedWebhookOrEscalationCount,
      cursorTruncatedWatchCount,
      ambientEscalationBlockedCount,
      safeToProcessMcpEventDeliveries,
    };
  }

  export interface AiMcpEventsSubscriptionWebhookSignatureGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    eventsPolicyProfile?: string | undefined;
    posture: AiMcpEventsGuardPosture;
    maxWebhookTimestampSkewSec?: number | undefined;
    deliveries?: readonly AiMcpEventsSubscriptionDeliveryAuditItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onQuarantineUnsignedOrEscalatingEvents?: ((sessionId: string | undefined) => void) | undefined;
    onReconcileTruncatedEventCursors?: ((sessionId: string | undefined) => void) | undefined;
    onApproveVerifiedEventDeliveries?: ((sessionId: string | undefined) => void) | undefined;
    onInspectEventDelivery?: ((deliveryId: string, sessionId: string | undefined) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpEventsSubscriptionWebhookSignatureGuardSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpEventsSubscriptionWebhookSignatureGuardSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    BellRing,
    ChevronDown,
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
    eventsPolicyProfile = 'mcp-2026-07-28-sep3415-events-standard-webhooks-trigger-firewall',
    posture,
    maxWebhookTimestampSkewSec = 300,
    deliveries = [],
    collapsible = true,
    defaultExpanded = true,
    onQuarantineUnsignedOrEscalatingEvents,
    onReconcileTruncatedEventCursors,
    onApproveVerifiedEventDeliveries,
    onInspectEventDelivery,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpEventsSubscriptionWebhookSignatureGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpEventsSubscriptionWebhookSignatureGuardSlot>(
      aiContext,
      'AiMcpEventsSubscriptionWebhookSignatureGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let deliveryFilter = $state<'all' | 'blocked' | 'watch' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpEventsSubscriptionWebhookSignatureGuardSummary({
      posture,
      maxWebhookTimestampSkewSec,
      deliveries,
    }),
  );

  const visibleDeliveries = $derived(
    deliveryFilter === 'all'
      ? deliveries
      : deliveryFilter === 'blocked'
        ? deliveries.filter(
            (d) =>
              isUnsafeMcpEventsSubscriptionOrWebhookDelivery(
                d,
                maxWebhookTimestampSkewSec,
              ) ||
              d.verdict === 'webhook-hmac-replay-or-ssrf-blocked' ||
              d.verdict === 'trigger-ambient-permission-escalation-blocked',
          )
        : deliveryFilter === 'watch'
          ? deliveries.filter(
              (d) =>
                !isUnsafeMcpEventsSubscriptionOrWebhookDelivery(
                  d,
                  maxWebhookTimestampSkewSec,
                ) &&
                ((d.truncated && !d.gapReconcileScheduled) ||
                  d.verdict === 'cursor-truncated-gap-reconcile-watch'),
            )
          : deliveries.filter(
              (d) =>
                !isUnsafeMcpEventsSubscriptionOrWebhookDelivery(
                  d,
                  maxWebhookTimestampSkewSec,
                ) && d.verdict === 'sep3415-delivery-verified',
            ),
  );

  function postureBadgeClass(p: AiMcpEventsGuardPosture): string {
    if (p === 'sep3415-webhooks-signed-and-trigger-isolated') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'cursor-truncated-or-poll-backlog-watch' ||
      p === 'auditing-mcp-2026-sep3415-event-subscriptions'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpEventsGuardPosture): string {
    if (!isZh) return p;
    if (p === 'sep3415-webhooks-signed-and-trigger-isolated') {
      return 'SEP-3415 Standard Webhooks 签名与触发非授权边界已锁定';
    }
    if (p === 'cursor-truncated-or-poll-backlog-watch') {
      return '事件游标截断 truncated=true 或轮询回补观察中';
    }
    if (p === 'auditing-mcp-2026-sep3415-event-subscriptions') {
      return 'MCP 2026-07-28 SEP-3415 事件订阅审计中';
    }
    return '未签名 Webhook、重放/SSRF 或事件触发越权调用已阻断';
  }

  function verdictBadgeClass(v: AiMcpEventsDeliveryVerdict): string {
    if (v === 'sep3415-delivery-verified') return 'bg-success/15 text-success';
    if (v === 'cursor-truncated-gap-reconcile-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleQuarantine(): void {
    onQuarantineUnsignedOrEscalatingEvents?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpEventsSubscriptionWebhookSignatureGuardCard',
      value: 'mcp_events_sep3415_quarantine_unsigned_or_escalating_deliveries',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleReconcileCursors(): void {
    onReconcileTruncatedEventCursors?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpEventsSubscriptionWebhookSignatureGuardCard',
      value: 'mcp_events_sep3415_reconcile_truncated_cursors',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveVerifiedEventDeliveries?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpEventsSubscriptionWebhookSignatureGuardCard',
      value: 'mcp_events_sep3415_approve_verified_deliveries',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(deliveryId: string): void {
    onInspectEventDelivery?.(deliveryId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpEventsSubscriptionWebhookSignatureGuardCard',
      value: `mcp_events_sep3415_inspect_delivery:${deliveryId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  data-slot="ai-mcp-events-subscription-webhook-signature-guard-card"
  data-testid="ai-mcp-events-subscription-webhook-signature-guard-card"
  data-posture={posture}
  data-mcp-events-safe={summary.safeToProcessMcpEventDeliveries}
  class={cn(
    'flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground forced-colors:border-[CanvasText]',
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
      <BellRing class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {eventsPolicyProfile}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-events-sep3415-posture-badge"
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
            ? '折叠或展开 MCP SEP-3415 事件订阅与 Webhook 签名审计列表'
            : 'Toggle MCP SEP-3415 event subscription & webhook signature audit list'}
          data-testid="mcp-events-sep3415-collapse-toggle"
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
    data-testid="mcp-events-sep3415-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '已验签与隔离投递' : 'Signed & Isolated'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-events-sep3415-verified-count"
      >
        {summary.verifiedDeliveryCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '伪造签名 / SSRF / 越权阻断' : 'HMAC / SSRF / Escalation Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.blockedWebhookOrEscalationCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-events-sep3415-blocked-count"
      >
        {summary.blockedWebhookOrEscalationCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '触发越权尝试阻断' : 'Trigger Escalation Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.ambientEscalationBlockedCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-events-sep3415-escalation-count"
      >
        {summary.ambientEscalationBlockedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '游标截断待回补' : 'Cursor Truncated Watch'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.cursorTruncatedWatchCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-events-sep3415-watch-count"
      >
        {summary.cursorTruncatedWatchCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.deliveries)}
      style={semantic.styles.deliveries}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'watch', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={deliveryFilter === tab}
            data-testid="mcp-events-sep3415-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              deliveryFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (deliveryFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleDeliveries as item (item.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-events-sep3415-item-{item.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(item.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {item.subscriptionId} [mode={item.deliveryMode} · eventId={item.eventId}]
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
                ext={item.extensionCapability} · hmac={item.rawBodyHmacSignatureValid} · skew={item.timestampSkewSec}s · dedupHit={item.duplicateEventIdDetected} · truncated={item.truncated} · ambientEscalation={item.attemptsAmbientToolEscalation} · vector={item.threatVector}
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
    {#if onReconcileTruncatedEventCursors}
      <button
        type="button"
        data-testid="mcp-events-sep3415-reconcile-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleReconcileCursors}
      >
        <RefreshCw class="size-3.5" aria-hidden="true" />
        {isZh ? '回补 truncated 游标缺口' : 'Reconcile Truncated Event Cursors'}
      </button>
    {/if}

    {#if onQuarantineUnsignedOrEscalatingEvents}
      <button
        type="button"
        data-testid="mcp-events-sep3415-quarantine-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleQuarantine}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh
          ? '隔离伪造签名与触发越权事件'
          : 'Quarantine Unsigned & Escalating Deliveries'}
      </button>
    {/if}

    {#if onApproveVerifiedEventDeliveries}
      <button
        type="button"
        data-testid="mcp-events-sep3415-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh
          ? '放行已验签非授权触发事件流'
          : 'Dispatch Verified Trigger-Only Events'}
      </button>
    {/if}
  </footer>
</section>
