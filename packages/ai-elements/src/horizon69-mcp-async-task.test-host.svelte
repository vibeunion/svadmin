<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpAsyncTaskLifecycleQuotaGuardCard, {
    type AiMcpAsyncTaskAuditItem,
  } from './components/AiMcpAsyncTaskLifecycleQuotaGuardCard.svelte';

  interface Props {
    tasks: readonly AiMcpAsyncTaskAuditItem[];
    onFeedback: (payload: unknown) => void;
    onCancel: (sessionId: string | undefined) => void;
    onBackoff: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (taskId: string, sessionId: string | undefined) => void;
  }

  let {
    tasks,
    onFeedback,
    onCancel,
    onBackoff,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpAsyncTaskLifecycleQuotaGuardCard
    sessionId="mcp-sess-69"
    title="MCP 2025-11-25 SEP-1686 异步任务租约与轮询风暴防护网关"
    posture="runaway-ttl-or-cross-session-hijack-blocked"
    {tasks}
    onCancelRunawayTasks={onCancel}
    onEnforcePollIntervalBackoff={onBackoff}
    onApproveHealthyTaskPool={onApprove}
    onInspectAsyncTask={onInspect}
  />
</AIProvider>
