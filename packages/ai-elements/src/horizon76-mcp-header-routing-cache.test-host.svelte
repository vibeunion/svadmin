<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpHeaderRoutingCacheScopeGuardCard, {
    type AiMcpHeaderRoutingCacheAuditFrame,
  } from './components/AiMcpHeaderRoutingCacheScopeGuardCard.svelte';

  interface Props {
    frames: readonly AiMcpHeaderRoutingCacheAuditFrame[];
    onFeedback: (payload: unknown) => void;
    onReject: (sessionId: string | undefined) => void;
    onClamp: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (frameId: string, sessionId: string | undefined) => void;
  }

  let {
    frames,
    onFeedback,
    onReject,
    onClamp,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpHeaderRoutingCacheScopeGuardCard
    sessionId="mcp-sess-76"
    title="MCP 2026-07-28 SEP-2243 Header 网关路由对齐 (-32020) 与 SEP-2549 cacheScope 跨租户缓存投毒防火墙"
    posture="header-body-desync-32020-or-public-cache-poisoning-blocked"
    maxPublicCacheTtlMs={300000}
    {frames}
    onRejectDesyncWith32020AndPurgeCache={onReject}
    onClampCacheScopeToPrivateZeroTtl={onClamp}
    onApproveVerifiedGatewayFrames={onApprove}
    onInspectGatewayFrame={onInspect}
  />
</AIProvider>
