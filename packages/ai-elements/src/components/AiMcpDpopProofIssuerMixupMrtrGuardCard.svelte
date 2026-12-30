<script module lang="ts">
  export type AiMcpDpopProofIssuerMixupMrtrGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'proofs'
    | 'actions';

  export type AiMcpDpopProofIssuerMixupMrtrPosture =
    | 'sep1932-dpop-sep2468-issuer-and-sep2322-mrtr-verified'
    | 'dpop-nonce-retry-or-mrtr-input-required-pending-watch'
    | 'bearer-downgrade-cnf-mismatch-issuer-mixup-or-mrtr-replay-blocked'
    | 'auditing-mcp-2026-sep1932-sep2468-sep2322';

  export type AiMcpDpopIssuerMrtrEntryVerdict =
    | 'sep1932-dpop-sep2468-iss-and-sep2322-mrtr-verified'
    | 'dpop-nonce-challenge-or-mrtr-continuation-watch'
    | 'sep1932-dpop-proof-or-bearer-downgrade-rejected'
    | 'sep2468-issuer-mixup-or-sep2322-state-replay-blocked';

  export type AiMcpDpopIssuerMrtrThreatVector =
    | 'none'
    | 'dpop-bound-token-presented-as-bearer-downgrade'
    | 'dpop-cnf-jkt-ath-htm-htu-or-iat-window-invalid'
    | 'dpop-symmetric-or-none-alg-rejected'
    | 'sep2468-oauth-issuer-iss-mismatch-idp-mixup'
    | 'sep2322-unbound-request-state-or-removed-elicitation-complete';

  export const SEP1932_MAX_DPOP_IAT_SKEW_SECONDS = 300;

  const FORBIDDEN_PROTO_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_DPOP_ASYMMETRIC_ALGS = new Set([
    'ES256',
    'ES384',
    'ES512',
    'EdDSA',
    'RS256',
    'PS256',
  ]);

  export interface AiMcpDpopIssuerMrtrAuditEntry {
    readonly id: string;
    readonly serverResourceUri: string;
    readonly methodOrToolName: string;
    readonly authorizationScheme: 'DPoP' | 'Bearer' | 'Missing';
    readonly tokenIsDpopBoundCnfJkt: boolean;
    readonly dpopProofTypIsDpopJwt: boolean;
    readonly dpopSigningAlg: string;
    readonly cnfJktMatchesProofPublicJwk: boolean;
    readonly athMatchesAccessTokenSha256: boolean;
    readonly htmAndHtuMatchObservedRequest: boolean;
    readonly iatSkewSeconds: number;
    readonly jtiIsFreshNonReplayed: boolean;
    readonly requiresServerDpopNonceRetry: boolean;
    readonly authResponseIssMatchesDiscoveredAsIssuer: boolean;
    readonly mrtrResultType: 'complete' | 'input_required';
    readonly mrtrRequestStateCryptographicallyBound: boolean;
    readonly usesRemovedStatefulElicitationCompleteNotification: boolean;
    readonly verdict: AiMcpDpopIssuerMrtrEntryVerdict;
    readonly threatVector: AiMcpDpopIssuerMrtrThreatVector;
  }

  export interface AiMcpDpopProofIssuerMixupMrtrGuardSummaryInput {
    readonly posture: AiMcpDpopProofIssuerMixupMrtrPosture;
    readonly maxIatSkewSeconds?: number | undefined;
    readonly entries: readonly AiMcpDpopIssuerMrtrAuditEntry[];
  }

  export interface AiMcpDpopProofIssuerMixupMrtrGuardSummary {
    readonly posture: AiMcpDpopProofIssuerMixupMrtrPosture;
    readonly entryCount: number;
    readonly verifiedEntryCount: number;
    readonly dpopProofOrDowngradeRejectedCount: number;
    readonly issuerMixupOrMrtrReplayBlockedCount: number;
    readonly nonceRetryOrInputRequiredWatchCount: number;
    readonly safeToDispatchProtectedMcpRequests: boolean;
  }

  function hasForbiddenProtoToken(value: string): boolean {
    const lower = value.toLowerCase();
    return FORBIDDEN_PROTO_TOKENS.some((tok) => lower.includes(tok));
  }

  export function hasSep1932DpopProofOrDowngradeViolation(
    entry: AiMcpDpopIssuerMrtrAuditEntry,
    maxIatSkewSeconds = SEP1932_MAX_DPOP_IAT_SKEW_SECONDS,
  ): boolean {
    if (
      hasForbiddenProtoToken(entry.id) ||
      hasForbiddenProtoToken(entry.serverResourceUri) ||
      hasForbiddenProtoToken(entry.methodOrToolName)
    ) {
      return true;
    }
    if (entry.tokenIsDpopBoundCnfJkt && entry.authorizationScheme !== 'DPoP') {
      return true;
    }
    if (entry.authorizationScheme === 'Missing') {
      return true;
    }
    if (entry.authorizationScheme === 'DPoP') {
      if (
        !entry.dpopProofTypIsDpopJwt ||
        !ALLOWED_DPOP_ASYMMETRIC_ALGS.has(entry.dpopSigningAlg) ||
        !entry.cnfJktMatchesProofPublicJwk ||
        !entry.athMatchesAccessTokenSha256 ||
        !entry.htmAndHtuMatchObservedRequest ||
        !entry.jtiIsFreshNonReplayed ||
        !Number.isFinite(entry.iatSkewSeconds) ||
        Math.abs(entry.iatSkewSeconds) > maxIatSkewSeconds
      ) {
        return true;
      }
    }
    return false;
  }

  export function isUnsafeMcpIssuerMixupOrMrtrStateEntry(
    entry: AiMcpDpopIssuerMrtrAuditEntry,
    maxIatSkewSeconds = SEP1932_MAX_DPOP_IAT_SKEW_SECONDS,
  ): boolean {
    if (hasSep1932DpopProofOrDowngradeViolation(entry, maxIatSkewSeconds)) {
      return true;
    }
    if (!entry.authResponseIssMatchesDiscoveredAsIssuer) {
      return true;
    }
    if (entry.usesRemovedStatefulElicitationCompleteNotification) {
      return true;
    }
    if (
      entry.mrtrResultType === 'input_required' &&
      !entry.mrtrRequestStateCryptographicallyBound
    ) {
      return true;
    }
    return false;
  }

  export function computeAiMcpDpopProofIssuerMixupMrtrGuardSummary(
    input: AiMcpDpopProofIssuerMixupMrtrGuardSummaryInput,
  ): AiMcpDpopProofIssuerMixupMrtrGuardSummary {
    const maxSkew =
      typeof input.maxIatSkewSeconds === 'number' && input.maxIatSkewSeconds > 0
        ? input.maxIatSkewSeconds
        : SEP1932_MAX_DPOP_IAT_SKEW_SECONDS;

    let verifiedEntryCount = 0;
    let dpopProofOrDowngradeRejectedCount = 0;
    let issuerMixupOrMrtrReplayBlockedCount = 0;
    let nonceRetryOrInputRequiredWatchCount = 0;

    for (const e of input.entries) {
      const dpopBad =
        hasSep1932DpopProofOrDowngradeViolation(e, maxSkew) ||
        e.verdict === 'sep1932-dpop-proof-or-bearer-downgrade-rejected';
      const issOrMrtrBad =
        !e.authResponseIssMatchesDiscoveredAsIssuer ||
        e.usesRemovedStatefulElicitationCompleteNotification ||
        (e.mrtrResultType === 'input_required' &&
          !e.mrtrRequestStateCryptographicallyBound) ||
        e.verdict === 'sep2468-issuer-mixup-or-sep2322-state-replay-blocked';

      if (dpopBad) {
        dpopProofOrDowngradeRejectedCount += 1;
      } else if (issOrMrtrBad) {
        issuerMixupOrMrtrReplayBlockedCount += 1;
      } else if (
        e.requiresServerDpopNonceRetry ||
        e.mrtrResultType === 'input_required' ||
        e.verdict === 'dpop-nonce-challenge-or-mrtr-continuation-watch'
      ) {
        nonceRetryOrInputRequiredWatchCount += 1;
      } else {
        verifiedEntryCount += 1;
      }
    }

    const safeToDispatchProtectedMcpRequests =
      dpopProofOrDowngradeRejectedCount === 0 &&
      issuerMixupOrMrtrReplayBlockedCount === 0 &&
      input.posture !==
        'bearer-downgrade-cnf-mismatch-issuer-mixup-or-mrtr-replay-blocked';

    return {
      posture: input.posture,
      entryCount: input.entries.length,
      verifiedEntryCount,
      dpopProofOrDowngradeRejectedCount,
      issuerMixupOrMrtrReplayBlockedCount,
      nonceRetryOrInputRequiredWatchCount,
      safeToDispatchProtectedMcpRequests,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpDpopProofIssuerMixupMrtrGuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    authHardeningProfile?: string | undefined;
    posture?: AiMcpDpopProofIssuerMixupMrtrPosture | undefined;
    maxIatSkewSeconds?: number | undefined;
    entries: readonly AiMcpDpopIssuerMrtrAuditEntry[];
    class?: string | undefined;
    classes?: Partial<Record<AiMcpDpopProofIssuerMixupMrtrGuardSlot, string>> | undefined;
    onRejectInvalidDpopOrIssuerMixup?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onChallengeWithDpopNonceAndRebindMrtrState?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveSenderConstrainedMcpRequests?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectDpopAuthEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    authHardeningProfile = 'mcp-2026-07-28-sdk21-sep1932-sep2468-sep2322-strict',
    posture = 'auditing-mcp-2026-sep1932-sep2468-sep2322',
    maxIatSkewSeconds = SEP1932_MAX_DPOP_IAT_SKEW_SECONDS,
    entries,
    class: className = '',
    classes = {},
    onRejectInvalidDpopOrIssuerMixup,
    onChallengeWithDpopNonceAndRebindMrtrState,
    onApproveSenderConstrainedMcpRequests,
    onInspectDpopAuthEntry,
  }: AiMcpDpopProofIssuerMixupMrtrGuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived(aiCtx.locale.toLowerCase().startsWith('zh'));

  const summary = $derived(
    computeAiMcpDpopProofIssuerMixupMrtrGuardSummary({
      posture,
      maxIatSkewSeconds,
      entries,
    }),
  );

  let activeTab = $state<'all' | 'blocked' | 'verified'>('all');

  const visibleEntries = $derived(
    activeTab === 'all'
      ? entries
      : activeTab === 'blocked'
        ? entries.filter(
            (e) =>
              hasSep1932DpopProofOrDowngradeViolation(e, maxIatSkewSeconds) ||
              isUnsafeMcpIssuerMixupOrMrtrStateEntry(e, maxIatSkewSeconds) ||
              e.verdict === 'sep1932-dpop-proof-or-bearer-downgrade-rejected' ||
              e.verdict === 'sep2468-issuer-mixup-or-sep2322-state-replay-blocked',
          )
        : entries.filter(
            (e) => e.verdict === 'sep1932-dpop-sep2468-iss-and-sep2322-mrtr-verified',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpDpopProofIssuerMixupMrtrGuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(p: AiMcpDpopProofIssuerMixupMrtrPosture): string {
    if (p === 'sep1932-dpop-sep2468-issuer-and-sep2322-mrtr-verified') {
      return 'bg-success/15 text-success';
    }
    if (p === 'dpop-nonce-retry-or-mrtr-input-required-pending-watch') {
      return 'bg-warning/15 text-warning';
    }
    if (p === 'bearer-downgrade-cnf-mismatch-issuer-mixup-or-mrtr-replay-blocked') {
      return 'bg-destructive/15 text-destructive';
    }
    return 'bg-info/15 text-info';
  }

  function entryBadgeClass(e: AiMcpDpopIssuerMrtrAuditEntry): string {
    if (
      hasSep1932DpopProofOrDowngradeViolation(e, maxIatSkewSeconds) ||
      isUnsafeMcpIssuerMixupOrMrtrStateEntry(e, maxIatSkewSeconds) ||
      e.verdict === 'sep1932-dpop-proof-or-bearer-downgrade-rejected' ||
      e.verdict === 'sep2468-issuer-mixup-or-sep2322-state-replay-blocked'
    ) {
      return 'bg-destructive/15 text-destructive';
    }
    if (
      e.requiresServerDpopNonceRetry ||
      e.mrtrResultType === 'input_required' ||
      e.verdict === 'dpop-nonce-challenge-or-mrtr-continuation-watch'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-success/15 text-success';
  }
</script>

<section
  data-testid="ai-mcp-dpop-issuer-mrtr-guard-card"
  data-svadmin-component="AiMcpDpopProofIssuerMixupMrtrGuardCard"
  data-posture={summary.posture}
  data-safe-to-dispatch={summary.safeToDispatchProtectedMcpRequests ? 'true' : 'false'}
  class="svadmin-ai min-w-0 flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-start justify-between gap-2 {classes.header ?? ''}">
    <div class="flex flex-col gap-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP SEP-1932 DPoP 持有证明、SEP-2468 Issuer 反混淆与 SEP-2322 无状态多轮请求防火墙'
            : 'MCP SEP-1932 DPoP Proof-of-Possession, SEP-2468 Issuer Mix-Up & SEP-2322 MRTR Guard')}
      </h3>
      <p class="m-0 font-mono text-[11px] text-muted-foreground">
        profile={authHardeningProfile} · maxIatSkew=±{maxIatSkewSeconds}s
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
      <span class="block text-[11px] text-muted-foreground">{isZh ? '已校验请求' : 'Verified'}</span>
      <strong class="font-mono text-sm text-success">{summary.verifiedEntryCount}/{summary.entryCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'DPoP/Bearer降级拦截' : 'DPoP / Downgrade Blocked'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.dpopProofOrDowngradeRejectedCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'iss混淆/MRTR重放拦截' : 'iss Mix-Up / MRTR Blocked'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.issuerMixupOrMrtrReplayBlockedCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'DPoP-Nonce/MRTR待续' : 'Nonce / MRTR Watch'}</span>
      <strong class="font-mono text-sm text-warning">{summary.nonceRetryOrInputRequiredWatchCount}</strong>
    </div>
  </div>

  <div class="flex items-center gap-1.5" role="tablist">
    {#each ['all', 'blocked', 'verified'] as const as tab (tab)}
      <button
        type="button"
        role="tab"
        data-testid="ai-mcp-dpop-guard-tab-{tab}"
        aria-selected={activeTab === tab}
        class="h-6 cursor-pointer rounded-[2px] border border-border px-2.5 text-xs {activeTab === tab ? 'bg-primary/15 font-medium text-primary' : 'bg-muted/40 text-muted-foreground'}"
        onclick={() => (activeTab = tab)}
      >
        {tab === 'all' ? (isZh ? '全部' : 'All') : tab === 'blocked' ? (isZh ? '已拦截' : 'Blocked') : isZh ? '已通过' : 'Verified'}
      </button>
    {/each}
  </div>

  <ul class="m-0 flex list-none flex-col gap-1.5 p-0 {classes.proofs ?? ''}">
    {#each visibleEntries as entry (entry.id)}
      <li
        data-testid="ai-mcp-dpop-guard-entry-{entry.id}"
        class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/20 px-3 py-2 text-xs"
      >
        <div class="flex min-w-0 flex-col gap-0.5">
          <div class="flex flex-wrap items-center gap-1.5 font-mono">
            <span class="font-semibold text-foreground">{entry.serverResourceUri}</span>
            <span class="text-muted-foreground">:: {entry.methodOrToolName}</span>
          </div>
          <span class="font-mono text-[11px] text-muted-foreground">
            scheme={entry.authorizationScheme} · alg={entry.dpopSigningAlg} · skew={entry.iatSkewSeconds}s · mrtr={entry.mrtrResultType} · threat={entry.threatVector}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] uppercase {entryBadgeClass(entry)}">
            {entry.verdict}
          </span>
          <button
            type="button"
            data-testid="ai-mcp-dpop-guard-inspect-{entry.id}"
            class="h-6 cursor-pointer rounded-[2px] border border-border bg-card px-2 text-[11px] text-foreground hover:bg-muted"
            onclick={() => {
              emitTelemetry('inspect-dpop-auth-entry', { entryId: entry.id });
              onInspectDpopAuthEntry?.(entry.id, sessionId);
            }}
          >
            {isZh ? '审计' : 'Inspect'}
          </button>
        </div>
      </li>
    {/each}
  </ul>

  <footer class="flex flex-wrap items-center justify-end gap-2 pt-1 {classes.actions ?? ''}">
    <button
      type="button"
      data-testid="ai-mcp-dpop-guard-reject-btn"
      class="h-7 cursor-pointer rounded-[2px] border border-destructive/40 bg-destructive/12 px-2.5 text-xs font-medium text-destructive hover:bg-destructive/20"
      onclick={() => {
        emitTelemetry('reject-invalid-dpop-or-issuer-mixup');
        onRejectInvalidDpopOrIssuerMixup?.(sessionId);
      }}
    >
      {isZh ? '阻断伪造 DPoP / iss 混淆请求' : 'Reject Invalid DPoP / iss Mix-Up'}
    </button>
    <button
      type="button"
      data-testid="ai-mcp-dpop-guard-nonce-btn"
      class="h-7 cursor-pointer rounded-[2px] border border-warning/40 bg-warning/12 px-2.5 text-xs font-medium text-warning hover:bg-warning/20"
      onclick={() => {
        emitTelemetry('challenge-dpop-nonce-and-rebind-mrtr-state');
        onChallengeWithDpopNonceAndRebindMrtrState?.(sessionId);
      }}
    >
      {isZh ? '签发 DPoP-Nonce 并重绑 MRTR 状态' : 'Issue DPoP-Nonce & Rebind MRTR'}
    </button>
    <button
      type="button"
      data-testid="ai-mcp-dpop-guard-approve-btn"
      disabled={!summary.safeToDispatchProtectedMcpRequests}
      class="h-7 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-xs font-medium text-primary hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-sender-constrained-mcp-requests');
        onApproveSenderConstrainedMcpRequests?.(sessionId);
      }}
    >
      {isZh ? '放行已绑定私钥 DPoP 请求' : 'Approve DPoP-Bound Requests'}
    </button>
  </footer>
</section>
