<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpResourceTemplateAnnotationCompletionGuardCard, {
    type AiMcpResourceTemplateAnnotationCompletionAuditEntry,
  } from './components/AiMcpResourceTemplateAnnotationCompletionGuardCard.svelte';

  interface Props {
    entries: readonly AiMcpResourceTemplateAnnotationCompletionAuditEntry[];
    onFeedback: (payload: unknown) => void;
    onBlock: (sessionId: string | undefined) => void;
    onClamp: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (entryId: string, sessionId: string | undefined) => void;
  }

  let {
    entries,
    onFeedback,
    onBlock,
    onClamp,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpResourceTemplateAnnotationCompletionGuardCard
    sessionId="mcp-sess-82"
    title="MCP SEP-2164 资源模板 RFC 6570 隔离、Content Annotations 投毒披露与 Completion 防火墙"
    posture="path-traversal-resource-link-ssrf-mime-spoof-or-role-injection-blocked"
    {entries}
    onBlockTraversalSsrfOrSpoofedMcpPayload={onBlock}
    onClampUntrustedAnnotationsAndScrubCompletions={onClamp}
    onApproveVerifiedResourceTemplatesAndPrompts={onApprove}
    onInspectResourceGovernanceEntry={onInspect}
  />
</AIProvider>
