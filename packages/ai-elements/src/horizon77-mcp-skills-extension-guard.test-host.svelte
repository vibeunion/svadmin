<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpSkillsExtensionIntegrityOriginGuardCard, {
    type AiMcpSkillExtensionAuditEntry,
  } from './components/AiMcpSkillsExtensionIntegrityOriginGuardCard.svelte';

  interface Props {
    skills: readonly AiMcpSkillExtensionAuditEntry[];
    onFeedback: (payload: unknown) => void;
    onQuarantine: (sessionId: string | undefined) => void;
    onRefresh: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (skillId: string, sessionId: string | undefined) => void;
  }

  let {
    skills,
    onFeedback,
    onQuarantine,
    onRefresh,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpSkillsExtensionIntegrityOriginGuardCard
    sessionId="mcp-sess-77"
    title="MCP SEP-2640 Skills 扩展 SHA-256 摘要校验、512/16MiB 配额、源命名空间反遮蔽与宿主执行授权防火墙"
    posture="digest-mismatch-shadowing-or-host-exec-escalation-blocked"
    allowDynamicUnverifiableSkills={false}
    {skills}
    onQuarantineTamperedOrShadowingSkills={onQuarantine}
    onRevokeStaleDigestAndRefreshSkillsGet={onRefresh}
    onApproveVerifiedOriginScopedSkills={onApprove}
    onInspectSkillEntry={onInspect}
  />
</AIProvider>
