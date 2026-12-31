<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpLocalhostRebindingJsonrpcBatchGuardCard, {
    type AiMcpLocalhostRebindingAuditEntry,
  } from './components/AiMcpLocalhostRebindingJsonrpcBatchGuardCard.svelte';

  interface Props {
    entries: readonly AiMcpLocalhostRebindingAuditEntry[];
    onFeedback: (payload: unknown) => void;
    onQuarantine: (sessionId: string | undefined) => void;
    onEnforceFirewall: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (entryId: string, sessionId: string | undefined) => void;
  }

  let {
    entries,
    onFeedback,
    onQuarantine,
    onEnforceFirewall,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpLocalhostRebindingJsonrpcBatchGuardCard
    sessionId="mcp-sess-88"
    title="MCP 2026-07-28 本地流式 HTTP 防 DNS 重绑定 (CVE-2025-49596)、禁止 JSON-RPC 数组批处理与 SEP-2567 405 防火墙"
    posture="wildcard-bind-dns-rebinding-jsonrpc-batch-or-legacy-sse-blocked"
    {entries}
    onQuarantineWildcardOrBatchSmugglingEndpoints={onQuarantine}
    onEnforceLoopbackOrigin403AndSep2567Firewall={onEnforceFirewall}
    onApproveVerifiedLocalHttpEndpoints={onApprove}
    onInspectLocalhostRebindingEntry={onInspect}
  />
</AIProvider>
