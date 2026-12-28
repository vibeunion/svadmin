<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpMrtrInputRequiredLoopGuardCard, {
    type AiMcpMrtrExchangeAuditItem,
  } from './components/AiMcpMrtrInputRequiredLoopGuardCard.svelte';

  interface Props {
    exchanges: readonly AiMcpMrtrExchangeAuditItem[];
    onFeedback: (payload: unknown) => void;
    onTerminate: (sessionId: string | undefined) => void;
    onRebind: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (exchangeId: string, sessionId: string | undefined) => void;
  }

  let {
    exchanges,
    onFeedback,
    onTerminate,
    onRebind,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpMrtrInputRequiredLoopGuardCard
    sessionId="mcp-sess-72"
    title="MCP 2026-07-28 MRTR 多轮 input_required 死循环、SEP-2567 工具参数状态句柄与废弃反向 RPC 防火墙"
    posture="runaway-mrtr-loop-or-deprecated-push-blocked"
    maxAllowedRoundTrips={4}
    {exchanges}
    onTerminateRunawayMrtrAndDeprecatedRpcs={onTerminate}
    onRebindSep2567ToolArgHandles={onRebind}
    onApproveBoundedMrtrExchanges={onApprove}
    onInspectMrtrExchange={onInspect}
  />
</AIProvider>
