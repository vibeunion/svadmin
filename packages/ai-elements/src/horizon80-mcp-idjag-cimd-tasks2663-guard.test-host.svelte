<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpEnterpriseIdJagCimdTasks2663GuardCard, {
    type AiMcpIdJagCimdTasksAuditEntry,
  } from './components/AiMcpEnterpriseIdJagCimdTasks2663GuardCard.svelte';

  interface Props {
    entries: readonly AiMcpIdJagCimdTasksAuditEntry[];
    onFeedback: (payload: unknown) => void;
    onQuarantine: (sessionId: string | undefined) => void;
    onRebind: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (entryId: string, sessionId: string | undefined) => void;
  }

  let {
    entries,
    onFeedback,
    onQuarantine,
    onRebind,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpEnterpriseIdJagCimdTasks2663GuardCard
    sessionId="mcp-sess-80"
    title="MCP SEP-990 企业 ID-JAG 跨应用授权、SEP-991 CIMD 元数据反 SSRF 与 SEP-2663 Tasks 扩展防火墙"
    posture="idjag-confused-deputy-cimd-ssrf-or-sep2663-task-idor-blocked"
    {entries}
    onQuarantineCimdSsrfOrRemovedTasksCall={onQuarantine}
    onEnforceLoopbackNativeAndRebindTaskHeaders={onRebind}
    onApproveVerifiedIdJagCimdTasksFlows={onApprove}
    onInspectEnterpriseGovernanceEntry={onInspect}
  />
</AIProvider>
