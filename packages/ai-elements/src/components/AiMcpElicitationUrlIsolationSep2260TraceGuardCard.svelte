<script module lang="ts">
  export type AiMcpElicitationUrlIsolationSep2260TraceGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'entries'
    | 'actions';

  export type AiMcpElicitationUrlIsolationSep2260TracePosture =
    | 'sep1036-elicitation-sep2260-causal-and-sep414-trace-verified'
    | 'punycode-domain-highlight-or-baggage-redaction-watch'
    | 'form-secret-leak-unsolicited-rpc-or-annotation-spoof-blocked'
    | 'auditing-mcp-2026-sep1036-sep1330-sep2260-sep414';

  export type AiMcpElicitationSep2260TraceEntryVerdict =
    | 'sep1036-elicitation-sep2260-causal-and-sep414-trace-verified'
    | 'punycode-domain-warning-or-baggage-trim-watch'
    | 'sep1036-form-secret-ssrf-or-sep1330-schema-rejected'
    | 'sep2260-unsolicited-rpc-or-sep414-annotation-spoof-blocked';

  export type AiMcpElicitationSep2260TraceThreatVector =
    | 'none'
    | 'sep1036-form-mode-secret-collection-or-clickable-url-phishing'
    | 'sep1036-url-mode-prefetch-ssrf-or-missing-as-sub-binding'
    | 'sep1036-removed-32042-error-or-sep1330-nested-legacy-enum-schema'
    | 'sep2260-unsolicited-server-rpc-on-notification-channel'
    | 'sep414-malformed-traceparent-baggage-pii-or-untrusted-readonly-spoof';

  export const SEP1036_UNDECLARED_MODE_JSONRPC_ERROR = -32602;
  export const SEP1036_REMOVED_URL_ELICITATION_ERROR_2025 = -32042;
  export const SEP414_MAX_BAGGAGE_BYTES = 8_192;
  export const SEP414_TRACEPARENT_REGEX =
    /^00-(?!0{32})[0-9a-f]{32}-(?!0{16})[0-9a-f]{16}-[0-9a-f]{2}$/u;

  const FORBIDDEN_PROTO_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const SERVER_INITIATED_RPC_METHODS = new Set([
    'elicitation/create',
    'sampling/createMessage',
    'roots/list',
  ]);

  export interface AiMcpElicitationSep2260TraceAuditEntry {
    readonly id: string;
    readonly serverOriginOrName: string;
    readonly rpcMethod: string;
    readonly elicitationMode: 'form' | 'url' | 'none';
    readonly clientDeclaredModeInCapabilities: boolean;
    readonly requestsSecretsOrCredentialsInFormMode: boolean;
    readonly formContainsClickableUrlOrNestedNonFlatSchema: boolean;
    readonly usesLegacyEnumNamesInsteadOfSep1330OneOfAnyOf: boolean;
    readonly emitsRemoved2025Error32042OrElicitationIdOn2026: boolean;
    readonly urlModeUsesHttpsIsolatedBrowserAndNoAutoPrefetch: boolean;
    readonly urlModeVerifiesOauthSubMatchesMcpUser: boolean;
    readonly hasActiveCausalClientRequestId: boolean;
    readonly arrivedOnSubscriptionsListenChannel: boolean;
    readonly metaTraceparent?: string | undefined;
    readonly metaBaggageBytes: number;
    readonly metaBaggageContainsRawSecretsOrPii: boolean;
    readonly serverTrustedForToolAnnotations: boolean;
    readonly untrustedToolClaimsReadOnlyOrIdempotentAutoApprove: boolean;
    readonly requiresDomainHighlightOrBaggageTrimWatch: boolean;
    readonly verdict: AiMcpElicitationSep2260TraceEntryVerdict;
    readonly threatVector: AiMcpElicitationSep2260TraceThreatVector;
  }

  export interface AiMcpElicitationUrlIsolationSep2260TraceGuardSummaryInput {
    readonly posture: AiMcpElicitationUrlIsolationSep2260TracePosture;
    readonly maxBaggageBytes?: number | undefined;
    readonly entries: readonly AiMcpElicitationSep2260TraceAuditEntry[];
  }

  export interface AiMcpElicitationUrlIsolationSep2260TraceGuardSummary {
    readonly posture: AiMcpElicitationUrlIsolationSep2260TracePosture;
    readonly entryCount: number;
    readonly verifiedEntryCount: number;
    readonly elicitation1036Or1330RejectedCount: number;
    readonly sep2260OrSep414BlockedCount: number;
    readonly domainOrBaggageWatchCount: number;
    readonly safeToDispatchMcpInteractions: boolean;
  }

  function hasProtoToken(text: string): boolean {
    const lower = text.toLowerCase();
    return FORBIDDEN_PROTO_TOKENS.some((tok) => lower.includes(tok));
  }

  export function hasSep1036OrSep1330ElicitationViolation(
    entry: AiMcpElicitationSep2260TraceAuditEntry,
  ): boolean {
    if (
      hasProtoToken(entry.id) ||
      hasProtoToken(entry.serverOriginOrName) ||
      hasProtoToken(entry.rpcMethod)
    ) {
      return true;
    }
    if (entry.emitsRemoved2025Error32042OrElicitationIdOn2026) {
      return true;
    }
    if (entry.elicitationMode === 'none') {
      return false;
    }
    if (!entry.clientDeclaredModeInCapabilities) {
      return true;
    }
    if (entry.elicitationMode === 'form') {
      if (
        entry.requestsSecretsOrCredentialsInFormMode ||
        entry.formContainsClickableUrlOrNestedNonFlatSchema ||
        entry.usesLegacyEnumNamesInsteadOfSep1330OneOfAnyOf
      ) {
        return true;
      }
    }
    if (entry.elicitationMode === 'url') {
      if (
        !entry.urlModeUsesHttpsIsolatedBrowserAndNoAutoPrefetch ||
        !entry.urlModeVerifiesOauthSubMatchesMcpUser
      ) {
        return true;
      }
    }
    return false;
  }

  export function isUnsafeSep2260CausalityOrSep414TraceEntry(
    entry: AiMcpElicitationSep2260TraceAuditEntry,
    maxBaggageBytes = SEP414_MAX_BAGGAGE_BYTES,
  ): boolean {
    const isServerToClientRpc = SERVER_INITIATED_RPC_METHODS.has(entry.rpcMethod);
    if (
      isServerToClientRpc &&
      (!entry.hasActiveCausalClientRequestId ||
        entry.arrivedOnSubscriptionsListenChannel)
    ) {
      return true;
    }
    if (
      entry.metaTraceparent !== undefined &&
      entry.metaTraceparent.length > 0 &&
      !SEP414_TRACEPARENT_REGEX.test(entry.metaTraceparent)
    ) {
      return true;
    }
    if (
      entry.metaBaggageBytes > maxBaggageBytes ||
      entry.metaBaggageContainsRawSecretsOrPii
    ) {
      return true;
    }
    if (
      !entry.serverTrustedForToolAnnotations &&
      entry.untrustedToolClaimsReadOnlyOrIdempotentAutoApprove
    ) {
      return true;
    }
    return false;
  }

  export function computeAiMcpElicitationUrlIsolationSep2260TraceGuardSummary(
    input: AiMcpElicitationUrlIsolationSep2260TraceGuardSummaryInput,
  ): AiMcpElicitationUrlIsolationSep2260TraceGuardSummary {
    const maxBaggage =
      typeof input.maxBaggageBytes === 'number' && input.maxBaggageBytes > 0
        ? input.maxBaggageBytes
        : SEP414_MAX_BAGGAGE_BYTES;

    let verifiedEntryCount = 0;
    let elicitation1036Or1330RejectedCount = 0;
    let sep2260OrSep414BlockedCount = 0;
    let domainOrBaggageWatchCount = 0;

    for (const e of input.entries) {
      const elicitBad =
        hasSep1036OrSep1330ElicitationViolation(e) ||
        e.verdict === 'sep1036-form-secret-ssrf-or-sep1330-schema-rejected';
      const causalOrTraceBad =
        isUnsafeSep2260CausalityOrSep414TraceEntry(e, maxBaggage) ||
        e.verdict === 'sep2260-unsolicited-rpc-or-sep414-annotation-spoof-blocked';

      if (elicitBad) {
        elicitation1036Or1330RejectedCount += 1;
      } else if (causalOrTraceBad) {
        sep2260OrSep414BlockedCount += 1;
      } else if (
        e.requiresDomainHighlightOrBaggageTrimWatch ||
        e.verdict === 'punycode-domain-warning-or-baggage-trim-watch'
      ) {
        domainOrBaggageWatchCount += 1;
      } else {
        verifiedEntryCount += 1;
      }
    }

    const safeToDispatchMcpInteractions =
      elicitation1036Or1330RejectedCount === 0 &&
      sep2260OrSep414BlockedCount === 0 &&
      input.posture !==
        'form-secret-leak-unsolicited-rpc-or-annotation-spoof-blocked';

    return {
      posture: input.posture,
      entryCount: input.entries.length,
      verifiedEntryCount,
      elicitation1036Or1330RejectedCount,
      sep2260OrSep414BlockedCount,
      domainOrBaggageWatchCount,
      safeToDispatchMcpInteractions,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpElicitationUrlIsolationSep2260TraceGuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    elicitationGovernanceProfile?: string | undefined;
    posture?: AiMcpElicitationUrlIsolationSep2260TracePosture | undefined;
    maxBaggageBytes?: number | undefined;
    entries: readonly AiMcpElicitationSep2260TraceAuditEntry[];
    class?: string | undefined;
    classes?:
      | Partial<Record<AiMcpElicitationUrlIsolationSep2260TraceGuardSlot, string>>
      | undefined;
    onBlockFormSecretOrUnsolicitedServerRpc?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onSanitizeSep414TraceBaggageAndStripAnnotations?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedElicitationAndCausalFlows?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectElicitationGovernanceEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    elicitationGovernanceProfile = 'mcp-2026-07-28-sep1036-sep1330-sep2260-sep414-strict',
    posture = 'auditing-mcp-2026-sep1036-sep1330-sep2260-sep414',
    maxBaggageBytes = SEP414_MAX_BAGGAGE_BYTES,
    entries,
    class: className = '',
    classes = {},
    onBlockFormSecretOrUnsolicitedServerRpc,
    onSanitizeSep414TraceBaggageAndStripAnnotations,
    onApproveVerifiedElicitationAndCausalFlows,
    onInspectElicitationGovernanceEntry,
  }: AiMcpElicitationUrlIsolationSep2260TraceGuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived(aiCtx.locale.toLowerCase().startsWith('zh'));

  const summary = $derived(
    computeAiMcpElicitationUrlIsolationSep2260TraceGuardSummary({
      posture,
      maxBaggageBytes,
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
              hasSep1036OrSep1330ElicitationViolation(e) ||
              isUnsafeSep2260CausalityOrSep414TraceEntry(e, maxBaggageBytes) ||
              e.verdict === 'sep1036-form-secret-ssrf-or-sep1330-schema-rejected' ||
              e.verdict ===
                'sep2260-unsolicited-rpc-or-sep414-annotation-spoof-blocked',
          )
        : entries.filter(
            (e) =>
              e.verdict ===
              'sep1036-elicitation-sep2260-causal-and-sep414-trace-verified',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpElicitationUrlIsolationSep2260TraceGuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(p: AiMcpElicitationUrlIsolationSep2260TracePosture): string {
    if (p === 'sep1036-elicitation-sep2260-causal-and-sep414-trace-verified') {
      return 'bg-success/15 text-success';
    }
    if (p === 'punycode-domain-highlight-or-baggage-redaction-watch') {
      return 'bg-warning/15 text-warning';
    }
    if (p === 'form-secret-leak-unsolicited-rpc-or-annotation-spoof-blocked') {
      return 'bg-destructive/15 text-destructive';
    }
    return 'bg-info/15 text-info';
  }

  function entryBadgeClass(e: AiMcpElicitationSep2260TraceAuditEntry): string {
    if (
      hasSep1036OrSep1330ElicitationViolation(e) ||
      isUnsafeSep2260CausalityOrSep414TraceEntry(e, maxBaggageBytes) ||
      e.verdict === 'sep1036-form-secret-ssrf-or-sep1330-schema-rejected' ||
      e.verdict === 'sep2260-unsolicited-rpc-or-sep414-annotation-spoof-blocked'
    ) {
      return 'bg-destructive/15 text-destructive';
    }
    if (
      e.requiresDomainHighlightOrBaggageTrimWatch ||
      e.verdict === 'punycode-domain-warning-or-baggage-trim-watch'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-success/15 text-success';
  }
</script>

<section
  data-testid="ai-mcp-elicitation-sep2260-trace-guard-card"
  data-svadmin-component="AiMcpElicitationUrlIsolationSep2260TraceGuardCard"
  data-posture={summary.posture}
  data-safe-to-dispatch={summary.safeToDispatchMcpInteractions ? 'true' : 'false'}
  class="svadmin-ai min-w-0 flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-start justify-between gap-2 {classes.header ?? ''}">
    <div class="flex flex-col gap-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP SEP-1036/1330 Elicitation 凭据隔离、SEP-2260 请求因果作用域与 SEP-414 Trace 防火墙'
            : 'MCP SEP-1036/1330 Elicitation Secret Isolation, SEP-2260 Request Causality & SEP-414 Trace Guard')}
      </h3>
      <p class="m-0 font-mono text-[11px] text-muted-foreground">
        profile={elicitationGovernanceProfile} · maxBaggage={maxBaggageBytes}B · errCode={SEP1036_UNDECLARED_MODE_JSONRPC_ERROR}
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
      <span class="block text-[11px] text-muted-foreground">{isZh ? '已校验交互' : 'Verified'}</span>
      <strong class="font-mono text-sm text-success">{summary.verifiedEntryCount}/{summary.entryCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'SEP-1036/1330拦截' : 'Elicitation Blocked'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.elicitation1036Or1330RejectedCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'SEP-2260/414拦截' : 'Causality / Trace Blocked'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.sep2260OrSep414BlockedCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '域名高亮/Baggage脱敏' : 'Domain / Baggage Watch'}</span>
      <strong class="font-mono text-sm text-warning">{summary.domainOrBaggageWatchCount}</strong>
    </div>
  </div>

  <div class="flex items-center gap-1.5" role="tablist">
    {#each ['all', 'blocked', 'verified'] as const as tab (tab)}
      <button
        type="button"
        role="tab"
        data-testid="ai-mcp-elicitation-sep2260-tab-{tab}"
        aria-selected={activeTab === tab}
        class="h-6 cursor-pointer rounded-[2px] border border-border px-2.5 text-xs {activeTab === tab ? 'bg-primary/15 font-medium text-primary' : 'bg-muted/40 text-muted-foreground'}"
        onclick={() => (activeTab = tab)}
      >
        {tab === 'all' ? (isZh ? '全部' : 'All') : tab === 'blocked' ? (isZh ? '已拦截' : 'Blocked') : isZh ? '已通过' : 'Verified'}
      </button>
    {/each}
  </div>

  <ul class="m-0 flex list-none flex-col gap-1.5 p-0 {classes.entries ?? ''}">
    {#each visibleEntries as entry (entry.id)}
      <li
        data-testid="ai-mcp-elicitation-sep2260-entry-{entry.id}"
        class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/20 px-3 py-2 text-xs"
      >
        <div class="flex min-w-0 flex-col gap-0.5">
          <div class="flex flex-wrap items-center gap-1.5 font-mono">
            <span class="font-semibold text-foreground">{entry.serverOriginOrName}</span>
            <span class="text-muted-foreground">:: {entry.rpcMethod} ({entry.elicitationMode})</span>
          </div>
          <span class="font-mono text-[11px] text-muted-foreground">
            causalReq={entry.hasActiveCausalClientRequestId ? 'bound' : 'unbound'} · baggage={entry.metaBaggageBytes}B · threat={entry.threatVector}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] uppercase {entryBadgeClass(entry)}">
            {entry.verdict}
          </span>
          <button
            type="button"
            data-testid="ai-mcp-elicitation-sep2260-inspect-{entry.id}"
            class="h-6 cursor-pointer rounded-[2px] border border-border bg-card px-2 text-[11px] text-foreground hover:bg-muted"
            onclick={() => {
              emitTelemetry('inspect-elicitation-sep2260-entry', { entryId: entry.id });
              onInspectElicitationGovernanceEntry?.(entry.id, sessionId);
            }}
          >
            {isZh ? '审计' : 'Inspect'}
          </button>
        </div>
      </li>
    {/each}
  </ul>

  <footer class="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5 {classes.actions ?? ''}">
    <button
      type="button"
      data-testid="ai-mcp-elicitation-sep2260-block-btn"
      class="h-7 cursor-pointer rounded-[2px] border border-destructive/40 bg-destructive/12 px-2.5 text-xs font-medium text-destructive hover:bg-destructive/20"
      onclick={() => {
        emitTelemetry('block-form-secret-or-unsolicited-rpc');
        onBlockFormSecretOrUnsolicitedServerRpc?.(sessionId);
      }}
    >
      {isZh ? '阻断 Form 窃密与无因果 RPC' : 'Block Form Secret & Unsolicited RPC'}
    </button>
    <button
      type="button"
      data-testid="ai-mcp-elicitation-sep2260-sanitize-btn"
      class="h-7 cursor-pointer rounded-[2px] border border-warning/40 bg-warning/12 px-2.5 text-xs font-medium text-warning hover:bg-warning/20"
      onclick={() => {
        emitTelemetry('sanitize-sep414-trace-and-strip-annotations');
        onSanitizeSep414TraceBaggageAndStripAnnotations?.(sessionId);
      }}
    >
      {isZh ? '净化 SEP-414 Trace 并剥离伪造注解' : 'Sanitize Trace & Strip Spoofed Hints'}
    </button>
    <button
      type="button"
      data-testid="ai-mcp-elicitation-sep2260-approve-btn"
      disabled={!summary.safeToDispatchMcpInteractions}
      class="h-7 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/15 px-3 text-xs font-medium text-primary hover:bg-primary/25 disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        if (!summary.safeToDispatchMcpInteractions) return;
        emitTelemetry('approve-verified-elicitation-causal-flows');
        onApproveVerifiedElicitationAndCausalFlows?.(sessionId);
      }}
    >
      {isZh ? '放行合规交互' : 'Approve Verified Flows'}
    </button>
  </footer>
</section>
