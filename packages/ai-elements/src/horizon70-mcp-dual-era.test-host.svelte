<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpDualEraProtocolDiscoveryGuardCard, {
    type AiMcpDualEraDiscoveryPeerAuditItem,
  } from './components/AiMcpDualEraProtocolDiscoveryGuardCard.svelte';

  interface Props {
    peers: readonly AiMcpDualEraDiscoveryPeerAuditItem[];
    onFeedback: (payload: unknown) => void;
    onBlock: (sessionId: string | undefined) => void;
    onPin: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (peerId: string, sessionId: string | undefined) => void;
  }

  let {
    peers,
    onFeedback,
    onBlock,
    onPin,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpDualEraProtocolDiscoveryGuardCard
    sessionId="mcp-sess-70"
    title="MCP 2025-11-25 / 2026-07-28 双纪元无状态发现与 CIMD SSRF 防火墙"
    posture="protocol-downgrade-or-cimd-ssrf-blocked"
    {peers}
    onBlockDowngradeAndSsrfPeers={onBlock}
    onPinProtocolEraVersions={onPin}
    onApproveVerifiedDiscoveryPeers={onApprove}
    onInspectDiscoveryPeer={onInspect}
  />
</AIProvider>
