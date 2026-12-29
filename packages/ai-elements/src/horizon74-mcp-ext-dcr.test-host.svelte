<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpExtensionLifecycleDcrDeprecationGuardCard, {
    type AiMcpExtensionAndDcrAuditItem,
  } from './components/AiMcpExtensionLifecycleDcrDeprecationGuardCard.svelte';

  interface Props {
    flows: readonly AiMcpExtensionAndDcrAuditItem[];
    onFeedback: (payload: unknown) => void;
    onBlock: (sessionId: string | undefined) => void;
    onMigrateCimd: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (flowId: string, sessionId: string | undefined) => void;
  }

  let {
    flows,
    onFeedback,
    onBlock,
    onMigrateCimd,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpExtensionLifecycleDcrDeprecationGuardCard
    sessionId="mcp-sess-74"
    title="MCP 2026 SEP-3392 扩展生命周期、SEP-2577 弃用核心能力隔离与 DCR 弃用 / CIMD 迁移防火墙"
    posture="open-dcr-or-unapproved-experimental-blocked"
    allowExperimentalInProd={false}
    {flows}
    onBlockOpenDcrAndUnapprovedExtensions={onBlock}
    onMigrateDcrToHttpsCimd={onMigrateCimd}
    onApprovePromotedExtensionFlows={onApprove}
    onInspectExtensionDcrFlow={onInspect}
  />
</AIProvider>
