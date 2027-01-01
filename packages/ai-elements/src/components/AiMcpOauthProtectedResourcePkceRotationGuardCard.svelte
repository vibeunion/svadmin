<script lang="ts" module>
  export const MCP_OAUTH_AUTHORIZATION_SPEC_VERSION_2026 = '2026-07-28' as const;
  export const MCP_OAUTH_PROTECTED_RESOURCE_RFC = 'RFC 9728' as const;
  export const MCP_OAUTH_AS_METADATA_RFC = 'RFC 8414' as const;
  export const MCP_PKCE_REQUIRED_CHALLENGE_METHOD = 'S256' as const;
  export const MCP_ALLOWED_LOOPBACK_REDIRECT_HOSTS = ['127.0.0.1', '[::1]'] as const;

  export type AiMcpOauthProtectedResourcePkcePosture =
    | 'idle'
    | 'rfc9728-prm-pkce-s256-cimd-and-rotation-verified'
    | 'legacy-dcr-or-unconstrained-refresh-token-watch'
    | 'rfc9728-mismatch-pkce-downgrade-or-replay-risk-blocked';

  export type AiMcpOauthProtectedResourcePkceVerdict =
    | 'rfc9728-prm-pkce-s256-cimd-and-rotation-verified'
    | 'legacy-dcr-or-unconstrained-refresh-token-watch'
    | 'rfc9728-prm-or-www-authenticate-401-blocked'
    | 'pkce-s256-redirect-uri-or-refresh-rotation-blocked';

  export type AiMcpOauthProtectedResourceThreatVector =
    | 'none'
    | 'ghsa-gvpj-vm2f-2m23-rfc9728-resource-uri-mismatch-token-theft'
    | 'missing-401-www-authenticate-resource-metadata-or-empty-as-list'
    | 'rfc8414-missing-s256-or-plain-pkce-downgrade-exposure'
    | 'non-https-or-non-loopback-open-redirect-uri-injection'
    | 'public-client-unrotated-refresh-token-family-replay-exposure'
    | 'deprecated-open-dcr-without-cimd-or-dpop-sender-constraint';

  export interface AiMcpOauthProtectedResourcePkceAuditEntry {
    readonly id: string;
    readonly serverName: string;
    readonly canonicalMcpResourceUri: string;
    readonly prmAdvertisedResourceUri: string;
    readonly emits401WwwAuthenticateResourceMetadata: boolean;
    readonly authorizationServers: readonly string[];
    readonly advertisedPkceChallengeMethods: readonly string[];
    readonly registeredRedirectUri: string;
    readonly enforcesExactRedirectUriHttp400OnMismatch: boolean;
    readonly isPublicOauthClient: boolean;
    readonly enforcesRefreshTokenRotationAndReplayRevocation: boolean;
    readonly supportsSenderConstrainedDpopOrMtls: boolean;
    readonly usesHttpsClientIdMetadataDocumentCimd: boolean;
    readonly verdict: AiMcpOauthProtectedResourcePkceVerdict;
    readonly threatVector: AiMcpOauthProtectedResourceThreatVector;
  }

  export interface AiMcpOauthProtectedResourcePkceGuardSummary {
    readonly posture: AiMcpOauthProtectedResourcePkcePosture;
    readonly totalEntries: number;
    readonly verifiedEntryCount: number;
    readonly cimdOrSenderConstraintWatchCount: number;
    readonly rfc9728OrChallengeViolationCount: number;
    readonly pkceRedirectOrRotationViolationCount: number;
    readonly safeToInitiateMcpOauthAuthorizationFlow: boolean;
  }

  export interface AiMcpOauthProtectedResourcePkceGuardClasses {
    readonly root?: string | undefined;
    readonly header?: string | undefined;
    readonly summary?: string | undefined;
    readonly list?: string | undefined;
    readonly actions?: string | undefined;
  }

  export function isCanonicalRfc9728ResourceUri(uriRaw: string): boolean {
    const trimmed = uriRaw.trim();
    if (!trimmed || trimmed.includes('#') || trimmed.includes('?') || trimmed.includes('*')) {
      return false;
    }
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' && parsed.hostname.length > 0;
    } catch {
      return false;
    }
  }

  export function isAllowedMcpOauthRedirectUri(uriRaw: string): boolean {
    const trimmed = uriRaw.trim();
    if (!trimmed || trimmed.includes('*') || trimmed.includes('#')) return false;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:') {
        return parsed.hostname.length > 0 && parsed.hostname !== '0.0.0.0';
      }
      if (parsed.protocol === 'http:') {
        return (
          parsed.hostname === '127.0.0.1' ||
          parsed.hostname === '[::1]' ||
          parsed.hostname === '::1'
        );
      }
      return false;
    } catch {
      return false;
    }
  }

  export function supportsFailClosedPkceS256Only(methods: readonly string[]): boolean {
    if (methods.length === 0) return false;
    let hasS256 = false;
    for (const m of methods) {
      const norm = m.trim();
      if (norm.toLowerCase() === 'plain' || norm.toLowerCase() === 'none') {
        return false;
      }
      if (norm === MCP_PKCE_REQUIRED_CHALLENGE_METHOD) {
        hasS256 = true;
      }
    }
    return hasS256;
  }

  export function hasRfc9728ProtectedResourceOrChallengeViolation(
    e: AiMcpOauthProtectedResourcePkceAuditEntry,
  ): boolean {
    const canonical = e.canonicalMcpResourceUri.trim().replace(/\/+$/u, '');
    const advertised = e.prmAdvertisedResourceUri.trim().replace(/\/+$/u, '');
    const validAuthServers =
      e.authorizationServers.length > 0 &&
      e.authorizationServers.every((asUri) => isCanonicalRfc9728ResourceUri(asUri));
    return (
      !e.emits401WwwAuthenticateResourceMetadata ||
      !isCanonicalRfc9728ResourceUri(e.canonicalMcpResourceUri) ||
      !isCanonicalRfc9728ResourceUri(e.prmAdvertisedResourceUri) ||
      canonical !== advertised ||
      !validAuthServers
    );
  }

  export function hasPkceS256RedirectOrTokenRotationViolation(
    e: AiMcpOauthProtectedResourcePkceAuditEntry,
  ): boolean {
    const rotationMissingForPublicClient =
      e.isPublicOauthClient &&
      !e.enforcesRefreshTokenRotationAndReplayRevocation &&
      !e.supportsSenderConstrainedDpopOrMtls;
    return (
      !supportsFailClosedPkceS256Only(e.advertisedPkceChallengeMethods) ||
      !isAllowedMcpOauthRedirectUri(e.registeredRedirectUri) ||
      !e.enforcesExactRedirectUriHttp400OnMismatch ||
      rotationMissingForPublicClient
    );
  }

  export function isLegacyDcrWithoutCimdOrSenderConstraintWatch(
    e: AiMcpOauthProtectedResourcePkceAuditEntry,
  ): boolean {
    return !e.usesHttpsClientIdMetadataDocumentCimd || !e.supportsSenderConstrainedDpopOrMtls;
  }

  export function computeAiMcpOauthProtectedResourcePkceRotationGuardSummary(input: {
    readonly posture?: AiMcpOauthProtectedResourcePkcePosture | undefined;
    readonly entries: readonly AiMcpOauthProtectedResourcePkceAuditEntry[];
  }): AiMcpOauthProtectedResourcePkceGuardSummary {
    let verifiedEntryCount = 0;
    let cimdOrSenderConstraintWatchCount = 0;
    let rfc9728OrChallengeViolationCount = 0;
    let pkceRedirectOrRotationViolationCount = 0;

    for (const e of input.entries) {
      const rfc9728Bad =
        hasRfc9728ProtectedResourceOrChallengeViolation(e) ||
        e.verdict === 'rfc9728-prm-or-www-authenticate-401-blocked';
      const pkceOrRotBad =
        hasPkceS256RedirectOrTokenRotationViolation(e) ||
        e.verdict === 'pkce-s256-redirect-uri-or-refresh-rotation-blocked';
      if (rfc9728Bad) rfc9728OrChallengeViolationCount += 1;
      if (pkceOrRotBad) pkceRedirectOrRotationViolationCount += 1;
      if (!rfc9728Bad && !pkceOrRotBad) {
        if (
          isLegacyDcrWithoutCimdOrSenderConstraintWatch(e) ||
          e.verdict === 'legacy-dcr-or-unconstrained-refresh-token-watch'
        ) {
          cimdOrSenderConstraintWatchCount += 1;
        } else {
          verifiedEntryCount += 1;
        }
      }
    }

    const anyBlocked =
      rfc9728OrChallengeViolationCount > 0 || pkceRedirectOrRotationViolationCount > 0;

    const resolvedPosture: AiMcpOauthProtectedResourcePkcePosture =
      input.entries.length === 0
        ? (input.posture ?? 'idle')
        : anyBlocked
          ? 'rfc9728-mismatch-pkce-downgrade-or-replay-risk-blocked'
          : (input.posture ??
            (cimdOrSenderConstraintWatchCount > 0
              ? 'legacy-dcr-or-unconstrained-refresh-token-watch'
              : 'rfc9728-prm-pkce-s256-cimd-and-rotation-verified'));

    return {
      posture: resolvedPosture,
      totalEntries: input.entries.length,
      verifiedEntryCount,
      cimdOrSenderConstraintWatchCount,
      rfc9728OrChallengeViolationCount,
      pkceRedirectOrRotationViolationCount,
      safeToInitiateMcpOauthAuthorizationFlow: input.entries.length > 0 && !anyBlocked,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpOauthProtectedResourcePkceRotationGuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    governanceProfile?: string | undefined;
    posture?: AiMcpOauthProtectedResourcePkcePosture | undefined;
    entries?: readonly AiMcpOauthProtectedResourcePkceAuditEntry[] | undefined;
    classes?: AiMcpOauthProtectedResourcePkceGuardClasses | undefined;
    class?: string | undefined;
    onQuarantineNonCompliantOauthMcpEndpoints?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onEnforceRfc9728PkceS256CimdAndTokenRotation?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedOauth21McpResourceServers?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectOauthProtectedResourcePkceEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    governanceProfile = 'mcp-2026-07-28-oauth21-rfc9728-pkce-s256-cimd-rotation',
    posture,
    entries = [],
    classes = {},
    class: className = '',
    onQuarantineNonCompliantOauthMcpEndpoints,
    onEnforceRfc9728PkceS256CimdAndTokenRotation,
    onApproveVerifiedOauth21McpResourceServers,
    onInspectOauthProtectedResourcePkceEntry,
  }: AiMcpOauthProtectedResourcePkceRotationGuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived((aiCtx.locale ?? 'en').toLowerCase().startsWith('zh'));
  let activeTab = $state<'all' | 'blocked' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpOauthProtectedResourcePkceRotationGuardSummary({
      posture,
      entries,
    }),
  );

  function isEntryBlocked(e: AiMcpOauthProtectedResourcePkceAuditEntry): boolean {
    return (
      hasRfc9728ProtectedResourceOrChallengeViolation(e) ||
      hasPkceS256RedirectOrTokenRotationViolation(e) ||
      e.verdict === 'rfc9728-prm-or-www-authenticate-401-blocked' ||
      e.verdict === 'pkce-s256-redirect-uri-or-refresh-rotation-blocked'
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
              e.verdict === 'rfc9728-prm-pkce-s256-cimd-and-rotation-verified',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpOauthProtectedResourcePkceRotationGuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(p: AiMcpOauthProtectedResourcePkcePosture): string {
    if (p === 'rfc9728-prm-pkce-s256-cimd-and-rotation-verified') {
      return 'bg-success/15 text-success';
    }
    if (p === 'legacy-dcr-or-unconstrained-refresh-token-watch') {
      return 'bg-warning/15 text-warning';
    }
    if (p === 'rfc9728-mismatch-pkce-downgrade-or-replay-risk-blocked') {
      return 'bg-destructive/15 text-destructive';
    }
    return 'bg-muted text-muted-foreground';
  }

  function entryBadgeClass(e: AiMcpOauthProtectedResourcePkceAuditEntry): string {
    if (isEntryBlocked(e)) return 'bg-destructive/15 text-destructive';
    if (
      isLegacyDcrWithoutCimdOrSenderConstraintWatch(e) ||
      e.verdict === 'legacy-dcr-or-unconstrained-refresh-token-watch'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-success/15 text-success';
  }
</script>

<section
  data-svadmin-ai="mcp-oauth-protected-resource-pkce-rotation-guard-card"
  data-posture={summary.posture}
  data-protocol-version={MCP_OAUTH_AUTHORIZATION_SPEC_VERSION_2026}
  class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-center justify-between gap-2 {classes.header ?? ''}">
    <div class="flex flex-col gap-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP OAuth 2.1 受保护资源元数据 (RFC 9728)、PKCE S256 强制校验与刷新令牌轮换防火墙'
            : 'MCP OAuth 2.1 Protected Resource Metadata (RFC 9728), Fail-Closed PKCE S256 & Refresh-Token Rotation Firewall')}
      </h3>
      <span class="font-mono text-[11px] text-muted-foreground">
        profile={governanceProfile} · auth={MCP_OAUTH_AUTHORIZATION_SPEC_VERSION_2026} · prm={MCP_OAUTH_PROTECTED_RESOURCE_RFC} · as={MCP_OAUTH_AS_METADATA_RFC}
      </span>
    </div>
    <span
      data-testid="mcp-oauth-rfc9728-pkce-posture-pill"
      class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold {posturePillClass(summary.posture)}"
    >
      {summary.posture}
    </span>
  </header>

  <div
    class="grid grid-cols-2 gap-2 rounded-[2px] border border-border bg-muted/30 p-2.5 text-xs sm:grid-cols-4 {classes.summary ?? ''}"
  >
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'RFC 9728 与 S256 验证就绪' : 'RFC 9728 & S256 Verified'}</span>
      <strong class="font-mono text-sm text-success">{summary.verifiedEntryCount}/{summary.totalEntries}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'RFC 9728 / 401 挑战违规' : 'RFC 9728 / 401 Challenge'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.rfc9728OrChallengeViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'PKCE S256 / 令牌轮换违规' : 'PKCE S256 / Rotation'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.pkceRedirectOrRotationViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'CIMD / DPoP 升级关注' : 'CIMD / DPoP Watch'}</span>
      <strong class="font-mono text-sm text-warning">{summary.cimdOrSenderConstraintWatchCount}</strong>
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
            {entry.serverName} ({entry.canonicalMcpResourceUri})
          </span>
          <span class="font-mono text-[11px] text-muted-foreground">
            prm={entry.prmAdvertisedResourceUri} · pkce={entry.advertisedPkceChallengeMethods.join(',') || 'none'} · rot={entry.enforcesRefreshTokenRotationAndReplayRevocation} · cimd={entry.usesHttpsClientIdMetadataDocumentCimd} · threat={entry.threatVector}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold {entryBadgeClass(entry)}">
            {entry.verdict}
          </span>
          <button
            type="button"
            data-testid="inspect-mcp-oauth-rfc9728-pkce-entry-{entry.id}"
            class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted"
            onclick={() => {
              emitTelemetry('inspect-entry', { entryId: entry.id });
              onInspectOauthProtectedResourcePkceEntry?.(entry.id, sessionId);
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
      data-testid="quarantine-mcp-oauth-rfc9728-pkce-endpoints-btn"
      class="cursor-pointer rounded-[2px] bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground"
      onclick={() => {
        emitTelemetry('quarantine-noncompliant-oauth-mcp-endpoints');
        onQuarantineNonCompliantOauthMcpEndpoints?.(sessionId);
      }}
    >
      {isZh ? '隔离违规 OAuth 端点' : 'Quarantine Violating Endpoints'}
    </button>
    <button
      type="button"
      data-testid="enforce-mcp-rfc9728-pkce-s256-cimd-rotation-btn"
      class="cursor-pointer rounded-[2px] border border-border bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground"
      onclick={() => {
        emitTelemetry('enforce-rfc9728-pkce-s256-cimd-and-token-rotation');
        onEnforceRfc9728PkceS256CimdAndTokenRotation?.(sessionId);
      }}
    >
      {isZh ? '强制启用 RFC 9728 + S256 + 令牌轮换' : 'Enforce RFC 9728 + S256 + Rotation'}
    </button>
    <button
      type="button"
      data-testid="approve-verified-mcp-oauth21-servers-btn"
      disabled={!summary.safeToInitiateMcpOauthAuthorizationFlow}
      class="cursor-pointer rounded-[2px] bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-verified-oauth21-mcp-resource-servers');
        onApproveVerifiedOauth21McpResourceServers?.(sessionId);
      }}
    >
      {isZh ? '批准 OAuth 2.1 授权握手' : 'Approve OAuth 2.1 Handshake'}
    </button>
  </footer>
</section>
