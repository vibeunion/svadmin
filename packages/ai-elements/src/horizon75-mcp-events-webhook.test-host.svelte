<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpEventsSubscriptionWebhookSignatureGuardCard, {
    type AiMcpEventsSubscriptionDeliveryAuditItem,
  } from './components/AiMcpEventsSubscriptionWebhookSignatureGuardCard.svelte';

  interface Props {
    deliveries: readonly AiMcpEventsSubscriptionDeliveryAuditItem[];
    onFeedback: (payload: unknown) => void;
    onQuarantine: (sessionId: string | undefined) => void;
    onReconcile: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (deliveryId: string, sessionId: string | undefined) => void;
  }

  let {
    deliveries,
    onFeedback,
    onQuarantine,
    onReconcile,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpEventsSubscriptionWebhookSignatureGuardCard
    sessionId="mcp-sess-75"
    title="MCP 2026-07-28 SEP-3415 事件订阅、Standard Webhooks HMAC 签名与触发非授权隔离防火墙"
    posture="unsigned-webhook-replay-ssrf-or-ambient-escalation-blocked"
    maxWebhookTimestampSkewSec={300}
    {deliveries}
    onQuarantineUnsignedOrEscalatingEvents={onQuarantine}
    onReconcileTruncatedEventCursors={onReconcile}
    onApproveVerifiedEventDeliveries={onApprove}
    onInspectEventDelivery={onInspect}
  />
</AIProvider>
