<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpToolShadowingUnicodeBidiSubBoundGuardCard, {
    type AiMcpToolShadowingSubBoundAuditEntry,
  } from './components/AiMcpToolShadowingUnicodeBidiSubBoundGuardCard.svelte';

  interface Props {
    entries: readonly AiMcpToolShadowingSubBoundAuditEntry[];
    onFeedback: (payload: unknown) => void;
    onQuarantine: (sessionId: string | undefined) => void;
    onEnforceSub: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (entryId: string, sessionId: string | undefined) => void;
  }

  let {
    entries,
    onFeedback,
    onQuarantine,
    onEnforceSub,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpToolShadowingUnicodeBidiSubBoundGuardCard
    sessionId="mcp-sess-85"
    title="MCP 2026-07-28 跨服务端工具遮蔽、隐形 Unicode BiDi (P17) 投毒与 OAuth sub 绑定 -32042 Elicitation 防火墙"
    posture="tool-shadowing-unicode-p17-or-sub-unbound-phishing-blocked"
    {entries}
    onQuarantineShadowingOrUnicodePoisonedTools={onQuarantine}
    onEnforceOauthSubBoundUrlElicitationAndStripDeprecatedEnumNames={onEnforceSub}
    onApproveVerifiedIsolatedContextAndElicitations={onApprove}
    onInspectToolShadowingElicitationEntry={onInspect}
  />
</AIProvider>
