<script lang="ts" module>
  export const MCP_REGISTRY_MIN_FAIL_CLOSED_VERSION = '1.7.9' as const;
  export const MCP_REGISTRY_WELL_KNOWN_AUTH_PATH =
    '/.well-known/mcp-registry-auth' as const;
  export const MCP_WELL_KNOWN_DISCOVERY_PATH = '/.well-known/mcp.json' as const;
  export const MCP_OCI_SERVER_NAME_LABEL_KEY =
    'io.modelcontextprotocol.server.name' as const;
  export const MCP_NPM_PACKAGE_NAME_FIELD = 'mcpName' as const;

  export type AiMcpRegistryNamespaceOwnershipPosture =
    | 'idle'
    | 'namespace-verified-digest-pinned-and-4tuple-bound'
    | 'unlogged-rekor-transparency-or-tag-drift-watch'
    | 'saf-t1004-impersonation-or-fail-open-registry-blocked';

  export type AiMcpRegistryNamespaceOwnershipVerdict =
    | 'namespace-verified-digest-pinned-and-4tuple-bound'
    | 'unlogged-rekor-transparency-or-tag-drift-watch'
    | 'saf-t1004-namespace-or-display-name-impersonation-blocked'
    | 'package-ownership-or-fail-open-registry-blocked';

  export type AiMcpRegistryNamespaceOwnershipThreatVector =
    | 'none'
    | 'saf-t1004-reverse-dns-namespace-impersonation'
    | 'saf-t1004-serverinfo-name-only-allowlist-collision'
    | 'oci-label-or-npm-mcpname-package-ownership-mismatch'
    | 'mutable-image-tag-without-sha256-digest-pin'
    | 'registry-429-timeout-fail-open-skipped-bypass'
    | 'endpoint-tls-san-4tuple-drift'
    | 'missing-rekor-transparency-provenance';

  export type AiMcpRegistryVerificationStatus =
    | 'verified'
    | 'skipped'
    | 'unknown'
    | 'failed';

  export interface AiMcpRegistryNamespaceOwnershipAuditEntry {
    readonly id: string;
    readonly reverseDnsNamespace: string;
    readonly registryVersion: string;
    readonly packageRegistryType: 'oci' | 'npm' | 'pypi';
    readonly packageIdentifier: string;
    readonly wellKnownNamespaceProofVerified: boolean;
    readonly allowlistMatchedStrictlyBy4Tuple: boolean;
    readonly ociServerNameLabelOrNpmMcpNameMatches: boolean;
    readonly pinnedImmutableSha256Digest: boolean;
    readonly registryVerificationStatus: AiMcpRegistryVerificationStatus;
    readonly endpointMatchesExpectedTlsSanIdentity: boolean;
    readonly hasRekorTransparencyLogProvenance: boolean;
    readonly usesMutableFloatingSemverTagAlongsideDigest: boolean;
    readonly verdict: AiMcpRegistryNamespaceOwnershipVerdict;
    readonly threatVector: AiMcpRegistryNamespaceOwnershipThreatVector;
  }

  export interface AiMcpRegistryNamespaceOwnershipGuardSummary {
    readonly posture: AiMcpRegistryNamespaceOwnershipPosture;
    readonly totalEntries: number;
    readonly verifiedEntryCount: number;
    readonly transparencyOrTagWatchCount: number;
    readonly namespaceOrAllowlistImpersonationCount: number;
    readonly packageOwnershipOrFailOpenViolationCount: number;
    readonly safeToInstallAndConnectMcpServers: boolean;
  }

  export interface AiMcpRegistryNamespaceOwnershipClasses {
    readonly root?: string | undefined;
    readonly header?: string | undefined;
    readonly summary?: string | undefined;
    readonly list?: string | undefined;
    readonly actions?: string | undefined;
  }

  const REVERSE_DNS_NAMESPACE_RE =
    /^[a-z0-9-]+(\.[a-z0-9-]+)+\/[A-Za-z0-9._-]+$/;

  export function isValidReverseDnsMcpNamespace(namespace: string): boolean {
    return REVERSE_DNS_NAMESPACE_RE.test(namespace.trim());
  }

  export function isRegistryVersionFailClosedCompliant(
    version: string,
  ): boolean {
    const parts = version
      .trim()
      .replace(/^v/i, '')
      .split('.')
      .map((n) => Number.parseInt(n, 10));
    const major = parts[0] ?? 0;
    const minor = parts[1] ?? 0;
    const patch = parts[2] ?? 0;
    if (
      !Number.isFinite(major) ||
      !Number.isFinite(minor) ||
      !Number.isFinite(patch)
    ) {
      return false;
    }
    if (major !== 1) return major > 1;
    if (minor !== 7) return minor > 7;
    return patch >= 9;
  }

  export function hasSafT1004NamespaceOr4TupleImpersonationViolation(
    e: AiMcpRegistryNamespaceOwnershipAuditEntry,
  ): boolean {
    return (
      !isValidReverseDnsMcpNamespace(e.reverseDnsNamespace) ||
      !e.wellKnownNamespaceProofVerified ||
      !e.allowlistMatchedStrictlyBy4Tuple ||
      !e.endpointMatchesExpectedTlsSanIdentity
    );
  }

  export function hasPackageOwnershipOrFailOpenRegistryViolation(
    e: AiMcpRegistryNamespaceOwnershipAuditEntry,
  ): boolean {
    return (
      !e.ociServerNameLabelOrNpmMcpNameMatches ||
      !e.pinnedImmutableSha256Digest ||
      e.registryVerificationStatus !== 'verified' ||
      !isRegistryVersionFailClosedCompliant(e.registryVersion)
    );
  }

  export function isUnloggedRekorTransparencyOrMutableTagWatch(
    e: AiMcpRegistryNamespaceOwnershipAuditEntry,
  ): boolean {
    return (
      !e.hasRekorTransparencyLogProvenance ||
      e.usesMutableFloatingSemverTagAlongsideDigest
    );
  }

  export function computeAiMcpRegistryNamespaceOwnershipGuardSummary(input: {
    readonly posture?: AiMcpRegistryNamespaceOwnershipPosture | undefined;
    readonly entries: readonly AiMcpRegistryNamespaceOwnershipAuditEntry[];
  }): AiMcpRegistryNamespaceOwnershipGuardSummary {
    let verifiedEntryCount = 0;
    let transparencyOrTagWatchCount = 0;
    let namespaceOrAllowlistImpersonationCount = 0;
    let packageOwnershipOrFailOpenViolationCount = 0;

    for (const e of input.entries) {
      const nsViolation = hasSafT1004NamespaceOr4TupleImpersonationViolation(e);
      const pkgViolation = hasPackageOwnershipOrFailOpenRegistryViolation(e);
      const watchFlag = isUnloggedRekorTransparencyOrMutableTagWatch(e);

      if (nsViolation) {
        namespaceOrAllowlistImpersonationCount += 1;
      }
      if (pkgViolation) {
        packageOwnershipOrFailOpenViolationCount += 1;
      }

      if (
        !nsViolation &&
        !pkgViolation &&
        e.verdict !==
          'saf-t1004-namespace-or-display-name-impersonation-blocked' &&
        e.verdict !== 'package-ownership-or-fail-open-registry-blocked'
      ) {
        if (
          watchFlag ||
          e.verdict === 'unlogged-rekor-transparency-or-tag-drift-watch'
        ) {
          transparencyOrTagWatchCount += 1;
        } else {
          verifiedEntryCount += 1;
        }
      }
    }

    const anyBlocked =
      namespaceOrAllowlistImpersonationCount > 0 ||
      packageOwnershipOrFailOpenViolationCount > 0;

    const resolvedPosture: AiMcpRegistryNamespaceOwnershipPosture =
      input.entries.length === 0
        ? (input.posture ?? 'idle')
        : anyBlocked
          ? 'saf-t1004-impersonation-or-fail-open-registry-blocked'
          : (input.posture ??
            (transparencyOrTagWatchCount > 0
              ? 'unlogged-rekor-transparency-or-tag-drift-watch'
              : 'namespace-verified-digest-pinned-and-4tuple-bound'));

    return {
      posture: resolvedPosture,
      totalEntries: input.entries.length,
      verifiedEntryCount,
      transparencyOrTagWatchCount,
      namespaceOrAllowlistImpersonationCount,
      packageOwnershipOrFailOpenViolationCount,
      safeToInstallAndConnectMcpServers:
        input.entries.length > 0 && !anyBlocked,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpRegistryNamespacePackageOwnershipGuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    governanceProfile?: string | undefined;
    posture?: AiMcpRegistryNamespaceOwnershipPosture | undefined;
    entries?: readonly AiMcpRegistryNamespaceOwnershipAuditEntry[] | undefined;
    classes?: AiMcpRegistryNamespaceOwnershipClasses | undefined;
    class?: string | undefined;
    onQuarantineImpersonatedOrUnownedPackages?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onEnforceFailClosedRegistryDigestAnd4TuplePinning?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedRegistryServers?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectRegistryOwnershipEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    governanceProfile = 'mcp-registry-1.7.9-saf-t1004-4tuple-fail-closed',
    posture,
    entries = [],
    classes = {},
    class: className = '',
    onQuarantineImpersonatedOrUnownedPackages,
    onEnforceFailClosedRegistryDigestAnd4TuplePinning,
    onApproveVerifiedRegistryServers,
    onInspectRegistryOwnershipEntry,
  }: AiMcpRegistryNamespacePackageOwnershipGuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived(
    (aiCtx.locale ?? 'en').toLowerCase().startsWith('zh'),
  );
  let activeTab = $state<'all' | 'blocked' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpRegistryNamespaceOwnershipGuardSummary({
      posture,
      entries,
    }),
  );

  function isEntryBlocked(
    e: AiMcpRegistryNamespaceOwnershipAuditEntry,
  ): boolean {
    return (
      hasSafT1004NamespaceOr4TupleImpersonationViolation(e) ||
      hasPackageOwnershipOrFailOpenRegistryViolation(e) ||
      e.verdict ===
        'saf-t1004-namespace-or-display-name-impersonation-blocked' ||
      e.verdict === 'package-ownership-or-fail-open-registry-blocked'
    );
  }

  const visibleEntries = $derived(
    activeTab === 'all'
      ? entries
      : activeTab === 'blocked'
        ? entries.filter((e) => isEntryBlocked(e))
        : entries.filter(
            (e) =>
              !isEntryBlocked(e) &&
              e.verdict ===
                'namespace-verified-digest-pinned-and-4tuple-bound',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpRegistryNamespacePackageOwnershipGuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(
    p: AiMcpRegistryNamespaceOwnershipPosture,
  ): string {
    if (p === 'namespace-verified-digest-pinned-and-4tuple-bound') {
      return 'bg-success/15 text-success';
    }
    if (p === 'unlogged-rekor-transparency-or-tag-drift-watch') {
      return 'bg-warning/15 text-warning';
    }
    if (p === 'saf-t1004-impersonation-or-fail-open-registry-blocked') {
      return 'bg-destructive/15 text-destructive';
    }
    return 'bg-info/15 text-info';
  }

  function entryBadgeClass(
    e: AiMcpRegistryNamespaceOwnershipAuditEntry,
  ): string {
    if (isEntryBlocked(e)) return 'bg-destructive/15 text-destructive';
    if (
      isUnloggedRekorTransparencyOrMutableTagWatch(e) ||
      e.verdict === 'unlogged-rekor-transparency-or-tag-drift-watch'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-success/15 text-success';
  }
</script>

<section
  data-testid="ai-mcp-registry-namespace-package-ownership-guard-card"
  data-svadmin-component="AiMcpRegistryNamespacePackageOwnershipGuardCard"
  data-posture={summary.posture}
  data-safe-to-install={summary.safeToInstallAndConnectMcpServers ? 'true' : 'false'}
  class="svadmin-ai min-w-0 flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-start justify-between gap-2 {classes.header ?? ''}">
    <div class="flex flex-col gap-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP Registry 1.7.9+ server.json 反向域名命名空间、OCI/npm 包所有权签名与 SAF-T1004 防冒充防火墙'
            : 'MCP Registry 1.7.9+ server.json Reverse-DNS Namespace, OCI/npm Package-Ownership & SAF-T1004 Anti-Impersonation Firewall')}
      </h3>
      <p class="m-0 font-mono text-[11px] text-muted-foreground">
        profile={governanceProfile} · minRegistry={MCP_REGISTRY_MIN_FAIL_CLOSED_VERSION} · auth={MCP_REGISTRY_WELL_KNOWN_AUTH_PATH} · oci={MCP_OCI_SERVER_NAME_LABEL_KEY}
      </p>
    </div>
    <span class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase {posturePillClass(summary.posture)}">
      {summary.posture}
    </span>
  </header>

  <div
    class="grid grid-cols-2 gap-2 rounded-[2px] border border-border bg-muted/30 p-2.5 text-xs sm:grid-cols-4 {classes.summary ?? ''}"
  >
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '已绑定四元组与摘要' : 'Verified 4-Tuple'}</span>
      <strong class="font-mono text-sm text-success">{summary.verifiedEntryCount}/{summary.totalEntries}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'SAF-T1004 命名冒充' : 'SAF-T1004 Collision'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.namespaceOrAllowlistImpersonationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '包失配 / Fail-Open' : 'Unowned / Fail-Open'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.packageOwnershipOrFailOpenViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'Rekor 透明日志关注' : 'Rekor / Tag Watch'}</span>
      <strong class="font-mono text-sm text-warning">{summary.transparencyOrTagWatchCount}</strong>
    </div>
  </div>

  <div class="flex items-center gap-1.5" role="tablist">
    {#each ['all', 'blocked', 'verified'] as const as tab (tab)}
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === tab}
        class="cursor-pointer rounded-[2px] border border-border px-2.5 py-1 text-xs {activeTab === tab ? 'bg-primary text-primary-foreground' : 'bg-muted/40 text-muted-foreground'}"
        onclick={() => {
          activeTab = tab;
          emitTelemetry(`filter:${tab}`);
        }}
      >
        {tab}
      </button>
    {/each}
  </div>

  <ul class="m-0 flex list-none flex-col gap-1.5 p-0 {classes.list ?? ''}">
    {#each visibleEntries as entry (entry.id)}
      <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/20 px-3 py-2 text-xs">
        <div class="flex flex-col gap-0.5">
          <span class="font-mono font-medium text-foreground">
            {entry.reverseDnsNamespace} · {entry.packageRegistryType}:{entry.packageIdentifier} · reg={entry.registryVersion}
          </span>
          <span class="font-mono text-[11px] text-muted-foreground">
            4tuple={entry.allowlistMatchedStrictlyBy4Tuple} · sha256={entry.pinnedImmutableSha256Digest} · status={entry.registryVerificationStatus} · threat={entry.threatVector}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold {entryBadgeClass(entry)}">
            {entry.verdict}
          </span>
          <button
            type="button"
            data-testid="inspect-mcp-registry-ownership-entry-{entry.id}"
            class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted"
            onclick={() => {
              emitTelemetry('inspect-entry', { entryId: entry.id });
              onInspectRegistryOwnershipEntry?.(entry.id, sessionId);
            }}
          >
            {isZh ? '审计详情' : 'Inspect'}
          </button>
        </div>
      </li>
    {/each}
  </ul>

  <footer class="flex flex-wrap items-center gap-2 {classes.actions ?? ''}">
    <button
      type="button"
      data-testid="quarantine-mcp-impersonated-packages-btn"
      class="cursor-pointer rounded-[2px] bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground"
      onclick={() => {
        emitTelemetry('quarantine-saf-t1004-impersonated-packages');
        onQuarantineImpersonatedOrUnownedPackages?.(sessionId);
      }}
    >
      {isZh ? '隔离 SAF-T1004 命名冒充与未确权包' : 'Quarantine SAF-T1004 Impersonated Packages'}
    </button>
    <button
      type="button"
      data-testid="enforce-mcp-registry-fail-closed-4tuple-btn"
      class="cursor-pointer rounded-[2px] border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground"
      onclick={() => {
        emitTelemetry('enforce-fail-closed-registry-4tuple-digest');
        onEnforceFailClosedRegistryDigestAnd4TuplePinning?.(sessionId);
      }}
    >
      {isZh ? '强制 Registry 1.7.9+ Fail-Closed 与四元组 sha256 锁定' : 'Enforce Fail-Closed Registry & 4-Tuple Digest Pin'}
    </button>
    <button
      type="button"
      data-testid="approve-verified-mcp-registry-servers-btn"
      disabled={!summary.safeToInstallAndConnectMcpServers}
      class="cursor-pointer rounded-[2px] bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-verified-mcp-registry-servers');
        onApproveVerifiedRegistryServers?.(sessionId);
      }}
    >
      {isZh ? '放行已确权四元组 MCP 服务包' : 'Approve Verified 4-Tuple MCP Servers'}
    </button>
  </footer>
</section>
