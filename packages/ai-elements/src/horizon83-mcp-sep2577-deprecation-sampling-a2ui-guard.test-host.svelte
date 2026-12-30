<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpSep2577DeprecationSamplingContextA2uiMetaGuardCard, {
    type AiMcpSep2577DeprecationSamplingA2uiAuditEntry,
  } from './components/AiMcpSep2577DeprecationSamplingContextA2uiMetaGuardCard.svelte';

  interface Props {
    entries: readonly AiMcpSep2577DeprecationSamplingA2uiAuditEntry[];
    onFeedback: (payload: unknown) => void;
    onBlock: (sessionId: string | undefined) => void;
    onMigrate: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (entryId: string, sessionId: string | undefined) => void;
  }

  let {
    entries,
    onFeedback,
    onBlock,
    onMigrate,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpSep2577DeprecationSamplingContextA2uiMetaGuardCard
    sessionId="mcp-sess-83"
    title="MCP 2026-07-28 SEP-2577 无状态退场、SEP-2596 Sampling 工具平衡与 A2UI 信封防火墙"
    posture="sampling-context-injection-unbalanced-tool-result-or-a2ui-leak-blocked"
    {entries}
    onBlockSamplingContextOrA2uiLeak={onBlock}
    onMigrateSep2577PushToSep2322Mrtr={onMigrate}
    onApproveVerifiedStatelessMcpAndA2ui={onApprove}
    onInspectSep2577GovernanceEntry={onInspect}
  />
</AIProvider>
