<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpAppsExtensionSandboxCspGuardCard, {
    type AiMcpAppsViewAuditItem,
  } from './components/AiMcpAppsExtensionSandboxCspGuardCard.svelte';

  interface Props {
    views: readonly AiMcpAppsViewAuditItem[];
    onFeedback: (payload: unknown) => void;
    onQuarantine: (sessionId: string | undefined) => void;
    onConvertUrl: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (viewId: string, sessionId: string | undefined) => void;
  }

  let {
    views,
    onFeedback,
    onQuarantine,
    onConvertUrl,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpAppsExtensionSandboxCspGuardCard
    sessionId="mcp-sess-73"
    title="MCP 2026-07-28 MCP Apps 官方沙箱 UI 扩展、CSP 锁定与双模 Elicitation 凭据防窃取防火墙"
    posture="sandbox-escape-or-secret-form-elicitation-blocked"
    {views}
    onQuarantineUnsafeMcpAppViews={onQuarantine}
    onConvertSecretFormToUrlElicitation={onConvertUrl}
    onApproveVerifiedMcpAppViews={onApprove}
    onInspectMcpAppView={onInspect}
  />
</AIProvider>
