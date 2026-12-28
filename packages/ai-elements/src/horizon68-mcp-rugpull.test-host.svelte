<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpToolRegistryRugpullGuardCard, {
    type AiMcpToolRegistryAuditItem,
  } from './components/AiMcpToolRegistryRugpullGuardCard.svelte';

  interface Props {
    tools: readonly AiMcpToolRegistryAuditItem[];
    onFeedback: (payload: unknown) => void;
    onQuarantine: (sessionId: string | undefined) => void;
    onPin: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (toolId: string, sessionId: string | undefined) => void;
  }

  let {
    tools,
    onFeedback,
    onQuarantine,
    onPin,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpToolRegistryRugpullGuardCard
    sessionId="mcp-sess-68"
    title="MCP 2025-11-25 工具清单 Rug-Pull 防护网关"
    posture="rugpull-mutation-or-tool-shadowing-quarantined"
    {tools}
    onQuarantineMutatedTools={onQuarantine}
    onPinVerifiedManifestDigests={onPin}
    onApprovePinnedRegistry={onApprove}
    onInspectToolManifest={onInspect}
  />
</AIProvider>
