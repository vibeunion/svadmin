<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpStatelessIssuerStateHandleGuardCard, {
    type AiMcpStatelessAuthFlowAuditItem,
  } from './components/AiMcpStatelessIssuerStateHandleGuardCard.svelte';

  interface Props {
    flows: readonly AiMcpStatelessAuthFlowAuditItem[];
    onFeedback: (payload: unknown) => void;
    onQuarantine: (sessionId: string | undefined) => void;
    onRekey: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (flowId: string, sessionId: string | undefined) => void;
  }

  let {
    flows,
    onFeedback,
    onQuarantine,
    onRekey,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpStatelessIssuerStateHandleGuardCard
    sessionId="mcp-sess-71"
    title="MCP 2026-07-28 RFC 9207 iss 防混淆、SEP-2352 双键凭据隔离与无状态 requestState 句柄防火墙"
    posture="iss-mixup-or-unbound-request-state-blocked"
    {flows}
    onQuarantineMixupAndTamperedHandles={onQuarantine}
    onRekeyIssuerScopedCredentialVault={onRekey}
    onApproveVerifiedStatelessFlows={onApprove}
    onInspectStatelessAuthFlow={onInspect}
  />
</AIProvider>
