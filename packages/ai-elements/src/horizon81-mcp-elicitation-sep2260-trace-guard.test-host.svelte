<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpElicitationUrlIsolationSep2260TraceGuardCard, {
    type AiMcpElicitationSep2260TraceAuditEntry,
  } from './components/AiMcpElicitationUrlIsolationSep2260TraceGuardCard.svelte';

  interface Props {
    entries: readonly AiMcpElicitationSep2260TraceAuditEntry[];
    onFeedback: (payload: unknown) => void;
    onBlock: (sessionId: string | undefined) => void;
    onSanitize: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (entryId: string, sessionId: string | undefined) => void;
  }

  let {
    entries,
    onFeedback,
    onBlock,
    onSanitize,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpElicitationUrlIsolationSep2260TraceGuardCard
    sessionId="mcp-sess-81"
    title="MCP SEP-1036/1330 Elicitation 凭据隔离、SEP-2260 请求因果作用域与 SEP-414 Trace 防火墙"
    posture="form-secret-leak-unsolicited-rpc-or-annotation-spoof-blocked"
    {entries}
    onBlockFormSecretOrUnsolicitedServerRpc={onBlock}
    onSanitizeSep414TraceBaggageAndStripAnnotations={onSanitize}
    onApproveVerifiedElicitationAndCausalFlows={onApprove}
    onInspectElicitationGovernanceEntry={onInspect}
  />
</AIProvider>
