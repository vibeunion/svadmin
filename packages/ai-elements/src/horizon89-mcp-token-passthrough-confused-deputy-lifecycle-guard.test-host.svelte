<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpTokenPassthroughConfusedDeputyLifecycleGuardCard, {
    type AiMcpTokenPassthroughConfusedDeputyAuditEntry,
  } from './components/AiMcpTokenPassthroughConfusedDeputyLifecycleGuardCard.svelte';

  interface Props {
    entries: readonly AiMcpTokenPassthroughConfusedDeputyAuditEntry[];
    onFeedback: (payload: unknown) => void;
    onQuarantine: (sessionId: string | undefined) => void;
    onEnforceGuards: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (entryId: string, sessionId: string | undefined) => void;
  }

  let {
    entries,
    onFeedback,
    onQuarantine,
    onEnforceGuards,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpTokenPassthroughConfusedDeputyLifecycleGuardCard
    sessionId="mcp-sess-89"
    title="MCP 2026-07-28 禁止 Token 透传 (RFC 9068 aud)、OAuth 代理 Confused Deputy 防护与生命周期 -32602 防火墙"
    posture="token-passthrough-confused-deputy-or-lifecycle-violation-blocked"
    {entries}
    onQuarantinePassthroughOrConfusedDeputyProxies={onQuarantine}
    onEnforceRfc9068OboConsentCookieAndLifecycleGuards={onEnforceGuards}
    onApproveVerifiedOboScopedMcpServers={onApprove}
    onInspectTokenPassthroughDeputyEntry={onInspect}
  />
</AIProvider>
