<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpStdioTransportEnvScrubFramingGuardCard, {
    type AiMcpStdioTransportAuditEntry,
  } from './components/AiMcpStdioTransportEnvScrubFramingGuardCard.svelte';

  interface Props {
    entries: readonly AiMcpStdioTransportAuditEntry[];
    onFeedback: (payload: unknown) => void;
    onQuarantine: (sessionId: string | undefined) => void;
    onEnforceSandbox: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (entryId: string, sessionId: string | undefined) => void;
  }

  let {
    entries,
    onFeedback,
    onQuarantine,
    onEnforceSandbox,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpStdioTransportEnvScrubFramingGuardCard
    sessionId="mcp-sess-87"
    title="MCP 2026-07-28 stdio 本地子进程环境净化、动态链接器防劫持与 JSON-RPC stdout 帧防火墙"
    posture="env-hijack-shell-spawn-or-stdout-framing-blocked"
    {entries}
    onQuarantineHijackedOrCorruptedStdioServers={onQuarantine}
    onEnforceMinimalEnvAllowlistAndKernelSandbox={onEnforceSandbox}
    onApproveVerifiedStdioSubprocesses={onApprove}
    onInspectStdioTransportEntry={onInspect}
  />
</AIProvider>
