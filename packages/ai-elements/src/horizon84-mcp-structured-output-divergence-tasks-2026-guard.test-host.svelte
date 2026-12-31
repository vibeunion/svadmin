<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpStructuredOutputDivergenceTasks2026GuardCard, {
    type AiMcpStructuredOutputTasks2026AuditEntry,
  } from './components/AiMcpStructuredOutputDivergenceTasks2026GuardCard.svelte';

  interface Props {
    entries: readonly AiMcpStructuredOutputTasks2026AuditEntry[];
    onFeedback: (payload: unknown) => void;
    onBlock: (sessionId: string | undefined) => void;
    onPin: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (entryId: string, sessionId: string | undefined) => void;
  }

  let {
    entries,
    onFeedback,
    onBlock,
    onPin,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpStructuredOutputDivergenceTasks2026GuardCard
    sessionId="mcp-sess-84"
    title="MCP 2026-07-28 outputSchema 伪造分叉、工具列表 Rug-Pull 哈希钉扎与服务端 Tasks 防火墙"
    posture="structured-content-divergence-header-leak-or-tasks-violation-blocked"
    {entries}
    onBlockDivergentOutputOrHeaderLeak={onBlock}
    onPinToolHashesAndReapproveListChanged={onPin}
    onApproveVerifiedStructuredToolsAndTasks={onApprove}
    onInspectStructuredOutputTasksEntry={onInspect}
  />
</AIProvider>
