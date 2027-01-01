<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpOauthProtectedResourcePkceRotationGuardCard, {
    type AiMcpOauthProtectedResourcePkceAuditEntry,
  } from './components/AiMcpOauthProtectedResourcePkceRotationGuardCard.svelte';

  interface Props {
    entries: readonly AiMcpOauthProtectedResourcePkceAuditEntry[];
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
  <AiMcpOauthProtectedResourcePkceRotationGuardCard
    sessionId="mcp-sess-90"
    title="MCP 2026-07-28 OAuth 2.1 RFC 9728 受保护资源元数据、PKCE S256 强制校验与刷新令牌轮换防火墙"
    posture="rfc9728-mismatch-pkce-downgrade-or-replay-risk-blocked"
    {entries}
    onQuarantineNonCompliantOauthMcpEndpoints={onQuarantine}
    onEnforceRfc9728PkceS256CimdAndTokenRotation={onEnforceGuards}
    onApproveVerifiedOauth21McpResourceServers={onApprove}
    onInspectOauthProtectedResourcePkceEntry={onInspect}
  />
</AIProvider>
