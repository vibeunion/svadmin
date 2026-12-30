<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpDpopProofIssuerMixupMrtrGuardCard, {
    type AiMcpDpopIssuerMrtrAuditEntry,
  } from './components/AiMcpDpopProofIssuerMixupMrtrGuardCard.svelte';

  interface Props {
    entries: readonly AiMcpDpopIssuerMrtrAuditEntry[];
    onFeedback: (payload: unknown) => void;
    onReject: (sessionId: string | undefined) => void;
    onNonceChallenge: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (entryId: string, sessionId: string | undefined) => void;
  }

  let {
    entries,
    onFeedback,
    onReject,
    onNonceChallenge,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpDpopProofIssuerMixupMrtrGuardCard
    sessionId="mcp-sess-79"
    title="MCP SEP-1932 DPoP 持有证明、SEP-2468 Issuer 反混淆与 SEP-2322 无状态多轮请求防火墙"
    posture="bearer-downgrade-cnf-mismatch-issuer-mixup-or-mrtr-replay-blocked"
    {entries}
    onRejectInvalidDpopOrIssuerMixup={onReject}
    onChallengeWithDpopNonceAndRebindMrtrState={onNonceChallenge}
    onApproveSenderConstrainedMcpRequests={onApprove}
    onInspectDpopAuthEntry={onInspect}
  />
</AIProvider>
