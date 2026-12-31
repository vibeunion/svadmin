<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import AiMcpRegistryNamespacePackageOwnershipGuardCard, {
    type AiMcpRegistryNamespaceOwnershipAuditEntry,
  } from './components/AiMcpRegistryNamespacePackageOwnershipGuardCard.svelte';

  interface Props {
    entries: readonly AiMcpRegistryNamespaceOwnershipAuditEntry[];
    onFeedback: (payload: unknown) => void;
    onQuarantine: (sessionId: string | undefined) => void;
    onEnforcePin: (sessionId: string | undefined) => void;
    onApprove: (sessionId: string | undefined) => void;
    onInspect: (entryId: string, sessionId: string | undefined) => void;
  }

  let {
    entries,
    onFeedback,
    onQuarantine,
    onEnforcePin,
    onApprove,
    onInspect,
  }: Props = $props();
</script>

<AIProvider locale="zh-CN" telemetry={{ onFeedback }}>
  <AiMcpRegistryNamespacePackageOwnershipGuardCard
    sessionId="mcp-sess-86"
    title="MCP Registry 1.7.9+ server.json 反向域名命名空间、OCI/npm 包所有权签名与 SAF-T1004 防冒充防火墙"
    posture="saf-t1004-impersonation-or-fail-open-registry-blocked"
    {entries}
    onQuarantineImpersonatedOrUnownedPackages={onQuarantine}
    onEnforceFailClosedRegistryDigestAnd4TuplePinning={onEnforcePin}
    onApproveVerifiedRegistryServers={onApprove}
    onInspectRegistryOwnershipEntry={onInspect}
  />
</AIProvider>
