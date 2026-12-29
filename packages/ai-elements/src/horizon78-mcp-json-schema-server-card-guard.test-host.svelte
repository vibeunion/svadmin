<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpJsonSchema2020ServerCardGuardCard, {
    type AiMcpJsonSchemaServerCardAuditEntry,
  } from './components/AiMcpJsonSchema2020ServerCardGuardCard.svelte';

  interface Props {
    entries: readonly AiMcpJsonSchemaServerCardAuditEntry[];
    onFeedback: (payload: unknown) => void;
    onQuarantine: (sessionId: string | undefined) => void;
    onStripSync: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (entryId: string, sessionId: string | undefined) => void;
  }

  let {
    entries,
    onFeedback,
    onQuarantine,
    onStripSync,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpJsonSchema2020ServerCardGuardCard
    sessionId="mcp-sess-78"
    title="MCP SEP-2106 JSON Schema 2020-12 外部 $ref 封锁、SEP-2127 Server Card 反伪造与 SEP-2207 PRM 作用域防火墙"
    posture="external-ref-ssrf-static-tool-spoof-or-prm-offline-access-blocked"
    {entries}
    onQuarantineExternalRefsOrSpoofedServerCards={onQuarantine}
    onStripPrmOfflineAccessAndSyncLiveDiscover={onStripSync}
    onApproveVerifiedSchema2020Tools={onApprove}
    onInspectSchemaDiscoveryEntry={onInspect}
  />
</AIProvider>
