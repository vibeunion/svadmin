<script lang="ts" module>
  export const MCP_SECURITY_BEST_PRACTICES_VERSION_2026 = '2026-07-28' as const;
  export const MCP_LIFECYCLE_UTILITIES_SPEC_VERSION = '2025-11-25' as const;
  export const MCP_FORBIDDEN_WILDCARD_SCOPES = [
    '*',
    'all',
    'full-access',
    'admin:*',
    'mcp:*',
  ] as const;
  export const MCP_RFC5424_LOGGING_LEVELS = [
    'debug',
    'info',
    'notice',
    'warning',
    'error',
    'critical',
    'alert',
    'emergency',
  ] as const;

  const WILDCARD_SCOPE_SET = new Set<string>(MCP_FORBIDDEN_WILDCARD_SCOPES);
  const RFC5424_LEVEL_SET = new Set<string>(MCP_RFC5424_LOGGING_LEVELS);

  export type AiMcpTokenPassthroughConfusedDeputyPosture =
    | 'idle'
    | 'rfc9068-aud-obo-consent-bound-and-lifecycle-32602-verified'
    | 'broad-initial-scope-or-missing-www-authenticate-stepup-watch'
    | 'token-passthrough-confused-deputy-or-lifecycle-violation-blocked';

  export type AiMcpTokenPassthroughConfusedDeputyVerdict =
    | 'rfc9068-aud-obo-consent-bound-and-lifecycle-32602-verified'
    | 'broad-initial-scope-or-missing-www-authenticate-stepup-watch'
    | 'token-passthrough-or-missing-rfc9068-aud-blocked'
    | 'confused-deputy-proxy-consent-or-lifecycle-32602-blocked';

  export type AiMcpTokenPassthroughThreatVector =
    | 'none'
    | 'mcp-2026-07-28-forbidden-raw-upstream-token-passthrough'
    | 'rfc9068-unverified-token-audience-confused-resource-replay'
    | 'confused-deputy-static-client-id-silent-consent-cookie-bypass'
    | 'mcp-2025-11-25-initialize-cancel-or-nonmonotonic-progress-spoof'
    | 'mcp-2025-11-25-unvalidated-cursor-or-unredacted-log-secret-leak'
    | 'overbroad-wildcard-initial-scope-without-stepup-challenge';

  export interface AiMcpTokenPassthroughConfusedDeputyAuditEntry {
    readonly id: string;
    readonly serverName: string;
    readonly expectedAudienceUri: string;
    readonly validatesRfc9068TokenAudience: boolean;
    readonly forwardsRawClientTokenUpstream: boolean;
    readonly usesStaticOauthProxyClientId: boolean;
    readonly verifiesPerClientConsentBeforeAuthorize: boolean;
    readonly consentCookieName: string;
    readonly enforcesExactRedirectUriAndPostConsentCsprngState: boolean;
    readonly setsFrameAncestorsNoneAntiClickjacking: boolean;
    readonly advertisedScopes: readonly string[];
    readonly supportsWwwAuthenticateStepUpDownscoping: boolean;
    readonly blocksInitializeCancellationAndEnforcesMonotonicProgress: boolean;
    readonly returns32602OnInvalidOpaqueCursorAndRedactsLogSecrets: boolean;
    readonly minimumLogLevel: string;
    readonly verdict: AiMcpTokenPassthroughConfusedDeputyVerdict;
    readonly threatVector: AiMcpTokenPassthroughThreatVector;
  }

  export interface AiMcpTokenPassthroughConfusedDeputyGuardSummary {
    readonly posture: AiMcpTokenPassthroughConfusedDeputyPosture;
    readonly totalEntries: number;
    readonly verifiedEntryCount: number;
    readonly scopeDownscopingWatchCount: number;
    readonly tokenPassthroughOrAudienceViolationCount: number;
    readonly confusedDeputyOrLifecycleViolationCount: number;
    readonly safeToAuthorizeMcpProxyAndDownstreamTools: boolean;
  }

  export interface AiMcpTokenPassthroughConfusedDeputyGuardClasses {
    readonly root?: string | undefined;
    readonly header?: string | undefined;
    readonly summary?: string | undefined;
    readonly list?: string | undefined;
    readonly actions?: string | undefined;
  }

  export function isHostPrefixedConsentCookieName(cookieName: string): boolean {
    const trimmed = cookieName.trim();
    return trimmed.startsWith('__Host-') && trimmed.length >= 10 && !/\s/u.test(trimmed);
  }

  export function isValidRfc5424McpLogLevel(level: string): boolean {
    return RFC5424_LEVEL_SET.has(level.trim().toLowerCase());
  }

  export function hasForbiddenWildcardScopeBundle(scopes: readonly string[]): boolean {
    if (scopes.length === 0) return true;
    for (const raw of scopes) {
      const s = raw.trim().toLowerCase();
      if (!s || WILDCARD_SCOPE_SET.has(s) || s.endsWith(':*') || s.includes('*')) {
        return true;
      }
    }
    return false;
  }

  export function hasTokenPassthroughOrAudienceViolation(
    e: AiMcpTokenPassthroughConfusedDeputyAuditEntry,
  ): boolean {
    return (
      !e.expectedAudienceUri.trim().startsWith('https://') ||
      !e.validatesRfc9068TokenAudience ||
      e.forwardsRawClientTokenUpstream
    );
  }

  export function hasConfusedDeputyOrLifecycleViolation(
    e: AiMcpTokenPassthroughConfusedDeputyAuditEntry,
  ): boolean {
    const proxyViolation =
      e.usesStaticOauthProxyClientId &&
      (!e.verifiesPerClientConsentBeforeAuthorize ||
        !isHostPrefixedConsentCookieName(e.consentCookieName) ||
        !e.enforcesExactRedirectUriAndPostConsentCsprngState ||
        !e.setsFrameAncestorsNoneAntiClickjacking);
    const lifecycleViolation =
      !e.blocksInitializeCancellationAndEnforcesMonotonicProgress ||
      !e.returns32602OnInvalidOpaqueCursorAndRedactsLogSecrets ||
      !isValidRfc5424McpLogLevel(e.minimumLogLevel);
    return proxyViolation || lifecycleViolation;
  }

  export function isOverbroadScopeOrMissingStepUpWatch(
    e: AiMcpTokenPassthroughConfusedDeputyAuditEntry,
  ): boolean {
    return (
      hasForbiddenWildcardScopeBundle(e.advertisedScopes) ||
      !e.supportsWwwAuthenticateStepUpDownscoping
    );
  }

  export function computeAiMcpTokenPassthroughConfusedDeputyGuardSummary(input: {
    readonly posture?: AiMcpTokenPassthroughConfusedDeputyPosture | undefined;
    readonly entries: readonly AiMcpTokenPassthroughConfusedDeputyAuditEntry[];
  }): AiMcpTokenPassthroughConfusedDeputyGuardSummary {
    let verifiedEntryCount = 0;
    let scopeDownscopingWatchCount = 0;
    let tokenPassthroughOrAudienceViolationCount = 0;
    let confusedDeputyOrLifecycleViolationCount = 0;

    for (const e of input.entries) {
      const passthroughViolation = hasTokenPassthroughOrAudienceViolation(e);
      const deputyOrLifecycleViolation = hasConfusedDeputyOrLifecycleViolation(e);
      const scopeWatch = isOverbroadScopeOrMissingStepUpWatch(e);

      if (passthroughViolation) {
        tokenPassthroughOrAudienceViolationCount += 1;
      }
      if (deputyOrLifecycleViolation) {
        confusedDeputyOrLifecycleViolationCount += 1;
      }

      if (
        !passthroughViolation &&
        !deputyOrLifecycleViolation &&
        e.verdict !== 'token-passthrough-or-missing-rfc9068-aud-blocked' &&
        e.verdict !== 'confused-deputy-proxy-consent-or-lifecycle-32602-blocked'
      ) {
        if (
          scopeWatch ||
          e.verdict === 'broad-initial-scope-or-missing-www-authenticate-stepup-watch'
        ) {
          scopeDownscopingWatchCount += 1;
        } else {
          verifiedEntryCount += 1;
        }
      }
    }

    const anyBlocked =
      tokenPassthroughOrAudienceViolationCount > 0 ||
      confusedDeputyOrLifecycleViolationCount > 0;

    const resolvedPosture: AiMcpTokenPassthroughConfusedDeputyPosture =
      input.entries.length === 0
        ? (input.posture ?? 'idle')
        : anyBlocked
          ? 'token-passthrough-confused-deputy-or-lifecycle-violation-blocked'
          : (input.posture ??
            (scopeDownscopingWatchCount > 0
              ? 'broad-initial-scope-or-missing-www-authenticate-stepup-watch'
              : 'rfc9068-aud-obo-consent-bound-and-lifecycle-32602-verified'));

    return {
      posture: resolvedPosture,
      totalEntries: input.entries.length,
      verifiedEntryCount,
      scopeDownscopingWatchCount,
      tokenPassthroughOrAudienceViolationCount,
      confusedDeputyOrLifecycleViolationCount,
      safeToAuthorizeMcpProxyAndDownstreamTools: input.entries.length > 0 && !anyBlocked,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpTokenPassthroughConfusedDeputyLifecycleGuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    governanceProfile?: string | undefined;
    posture?: AiMcpTokenPassthroughConfusedDeputyPosture | undefined;
    entries?: readonly AiMcpTokenPassthroughConfusedDeputyAuditEntry[] | undefined;
    classes?: AiMcpTokenPassthroughConfusedDeputyGuardClasses | undefined;
    class?: string | undefined;
    onQuarantinePassthroughOrConfusedDeputyProxies?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onEnforceRfc9068OboConsentCookieAndLifecycleGuards?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedOboScopedMcpServers?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectTokenPassthroughDeputyEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    governanceProfile = 'mcp-2026-07-28-no-passthrough-confused-deputy-lifecycle-32602',
    posture,
    entries = [],
    classes = {},
    class: className = '',
    onQuarantinePassthroughOrConfusedDeputyProxies,
    onEnforceRfc9068OboConsentCookieAndLifecycleGuards,
    onApproveVerifiedOboScopedMcpServers,
    onInspectTokenPassthroughDeputyEntry,
  }: AiMcpTokenPassthroughConfusedDeputyLifecycleGuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived((aiCtx.locale ?? 'en').toLowerCase().startsWith('zh'));
  let activeTab = $state<'all' | 'blocked' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpTokenPassthroughConfusedDeputyGuardSummary({
      posture,
      entries,
    }),
  );

  function isEntryBlocked(e: AiMcpTokenPassthroughConfusedDeputyAuditEntry): boolean {
    return (
      hasTokenPassthroughOrAudienceViolation(e) ||
      hasConfusedDeputyOrLifecycleViolation(e) ||
      e.verdict === 'token-passthrough-or-missing-rfc9068-aud-blocked' ||
      e.verdict === 'confused-deputy-proxy-consent-or-lifecycle-32602-blocked'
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
              e.verdict === 'rfc9068-aud-obo-consent-bound-and-lifecycle-32602-verified',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpTokenPassthroughConfusedDeputyLifecycleGuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(p: AiMcpTokenPassthroughConfusedDeputyPosture): string {
    if (p === 'rfc9068-aud-obo-consent-bound-and-lifecycle-32602-verified') {
      return 'bg-success/15 text-success';
    }
    if (p === 'broad-initial-scope-or-missing-www-authenticate-stepup-watch') {
      return 'bg-warning/15 text-warning';
    }
    if (p === 'token-passthrough-confused-deputy-or-lifecycle-violation-blocked') {
      return 'bg-destructive/15 text-destructive';
    }
    return 'bg-muted text-muted-foreground';
  }

  function entryBadgeClass(e: AiMcpTokenPassthroughConfusedDeputyAuditEntry): string {
    if (isEntryBlocked(e)) return 'bg-destructive/15 text-destructive';
    if (
      isOverbroadScopeOrMissingStepUpWatch(e) ||
      e.verdict === 'broad-initial-scope-or-missing-www-authenticate-stepup-watch'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-success/15 text-success';
  }
</script>

<section
  data-svadmin-ai="mcp-token-passthrough-confused-deputy-lifecycle-guard-card"
  data-posture={summary.posture}
  data-protocol-version={MCP_SECURITY_BEST_PRACTICES_VERSION_2026}
  class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-center justify-between gap-2 {classes.header ?? ''}">
    <div class="flex flex-col gap-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP 禁止 Token 透传 (RFC 9068 aud)、OAuth 代理 Confused Deputy 防护与生命周期 -32602 防火墙'
            : 'MCP Token-Passthrough Prohibition (RFC 9068 aud), Confused-Deputy OAuth Proxy & Lifecycle -32602 Firewall')}
      </h3>
      <span class="font-mono text-[11px] text-muted-foreground">
        profile={governanceProfile} · sec={MCP_SECURITY_BEST_PRACTICES_VERSION_2026} · util={MCP_LIFECYCLE_UTILITIES_SPEC_VERSION}
      </span>
    </div>
    <span
      data-testid="mcp-token-passthrough-deputy-posture-pill"
      class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold {posturePillClass(summary.posture)}"
    >
      {summary.posture}
    </span>
  </header>

  <div
    class="grid grid-cols-2 gap-2 rounded-[2px] border border-border bg-muted/30 p-2.5 text-xs sm:grid-cols-4 {classes.summary ?? ''}"
  >
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'OBO 与授权绑定就绪' : 'OBO & Consent Verified'}</span>
      <strong class="font-mono text-sm text-success">{summary.verifiedEntryCount}/{summary.totalEntries}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'Token 透传 / aud 违规' : 'Token Passthrough / aud'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.tokenPassthroughOrAudienceViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'Confused Deputy / 生命周期' : 'Confused Deputy / Lifecycle'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.confusedDeputyOrLifecycleViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '渐进 Scope 降权关注' : 'Scope Step-Up Watch'}</span>
      <strong class="font-mono text-sm text-warning">{summary.scopeDownscopingWatchCount}</strong>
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
            {entry.serverName} ({entry.expectedAudienceUri})
          </span>
          <span class="font-mono text-[11px] text-muted-foreground">
            audCheck={entry.validatesRfc9068TokenAudience} · rawPassthrough={entry.forwardsRawClientTokenUpstream} · cookie={entry.consentCookieName} · cursor32602={entry.returns32602OnInvalidOpaqueCursorAndRedactsLogSecrets} · threat={entry.threatVector}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold {entryBadgeClass(entry)}">
            {entry.verdict}
          </span>
          <button
            type="button"
            data-testid="inspect-mcp-token-passthrough-deputy-entry-{entry.id}"
            class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted"
            onclick={() => {
              emitTelemetry('inspect-entry', { entryId: entry.id });
              onInspectTokenPassthroughDeputyEntry?.(entry.id, sessionId);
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
      data-testid="quarantine-mcp-passthrough-or-deputy-proxies-btn"
      class="cursor-pointer rounded-[2px] bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground"
      onclick={() => {
        emitTelemetry('quarantine-passthrough-or-confused-deputy-proxies');
        onQuarantinePassthroughOrConfusedDeputyProxies?.(sessionId);
      }}
    >
      {isZh ? '隔离 Token 透传与 Confused Deputy 代理端点' : 'Quarantine Token-Passthrough & Confused-Deputy Proxies'}
    </button>
    <button
      type="button"
      data-testid="enforce-mcp-rfc9068-obo-consent-lifecycle-btn"
      class="cursor-pointer rounded-[2px] border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground"
      onclick={() => {
        emitTelemetry('enforce-rfc9068-obo-consent-cookie-and-lifecycle-guards');
        onEnforceRfc9068OboConsentCookieAndLifecycleGuards?.(sessionId);
      }}
    >
      {isZh ? '强制 RFC 9068 aud、__Host- 授权绑定与 -32602 游标脱敏' : 'Enforce RFC 9068 aud, __Host- Consent & -32602 Redaction'}
    </button>
    <button
      type="button"
      data-testid="approve-verified-mcp-obo-scoped-servers-btn"
      disabled={!summary.safeToAuthorizeMcpProxyAndDownstreamTools}
      class="cursor-pointer rounded-[2px] bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-verified-obo-scoped-mcp-servers');
        onApproveVerifiedOboScopedMcpServers?.(sessionId);
      }}
    >
      {isZh ? '放行已通过 OBO 交换与最小 Scope 验证的 MCP 服务' : 'Approve Verified OBO & Scoped MCP Servers'}
    </button>
  </footer>
</section>
