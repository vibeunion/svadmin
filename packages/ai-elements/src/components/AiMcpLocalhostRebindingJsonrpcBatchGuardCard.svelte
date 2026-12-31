<script lang="ts" module>
  export const MCP_STREAMABLE_HTTP_PROTOCOL_VERSION_2026 = '2026-07-28' as const;
  export const MCP_LOOPBACK_BIND_ALLOWLIST = ['127.0.0.1', '::1', '[::1]'] as const;
  export const MCP_FORBIDDEN_WILDCARD_BIND_ADDRESSES = ['0.0.0.0', '::', '[::]', '*'] as const;

  const LOOPBACK_SET = new Set<string>(MCP_LOOPBACK_BIND_ALLOWLIST);
  const WILDCARD_SET = new Set<string>(MCP_FORBIDDEN_WILDCARD_BIND_ADDRESSES);

  export type AiMcpLocalhostRebindingGuardPosture =
    | 'idle'
    | 'loopback-origin-pinned-single-jsonrpc-and-sep2567-405-verified'
    | 'unauthenticated-loopback-dev-or-missing-cors-expose-watch'
    | 'wildcard-bind-dns-rebinding-jsonrpc-batch-or-legacy-sse-blocked';

  export type AiMcpLocalhostRebindingGuardVerdict =
    | 'loopback-origin-pinned-single-jsonrpc-and-sep2567-405-verified'
    | 'unauthenticated-loopback-dev-or-missing-cors-expose-watch'
    | 'wildcard-0000-bind-or-dns-rebinding-origin-blocked'
    | 'jsonrpc-array-batch-or-sep2567-legacy-method-blocked';

  export type AiMcpLocalhostRebindingThreatVector =
    | 'none'
    | 'cve-2025-49596-wildcard-0000-bind-or-missing-proxy-auth-rce'
    | 'hackerone-3883702-dns-rebinding-host-or-origin-403-bypass'
    | 'mcp-pr-416-forbidden-jsonrpc-array-batch-smuggling'
    | 'mcp-2026-07-28-forbidden-client-jsonrpc-response-on-post'
    | 'sep-2567-legacy-get-sse-or-delete-session-missing-405'
    | 'unauthenticated-local-loopback-without-bearer-token';

  export interface AiMcpLocalhostRebindingAuditEntry {
    readonly id: string;
    readonly serverName: string;
    readonly bindAddress: string;
    readonly bindPort: number;
    readonly validatesHostLoopbackAllowlist: boolean;
    readonly enforcesOrigin403Rejection: boolean;
    readonly requiresProxyOrSessionAuthToken: boolean;
    readonly rejectsJsonRpcArrayBatchPayloads: boolean;
    readonly rejectsClientJsonRpcResponsesOnPost: boolean;
    readonly returns405OnLegacyGetSseAndDelete: boolean;
    readonly exposesMcpSessionIdCorsHeader: boolean;
    readonly verdict: AiMcpLocalhostRebindingGuardVerdict;
    readonly threatVector: AiMcpLocalhostRebindingThreatVector;
  }

  export interface AiMcpLocalhostRebindingGuardSummary {
    readonly posture: AiMcpLocalhostRebindingGuardPosture;
    readonly totalEntries: number;
    readonly verifiedEntryCount: number;
    readonly loopbackAuthOrCorsWatchCount: number;
    readonly wildcardBindOrDnsRebindingViolationCount: number;
    readonly jsonRpcBatchOrSep2567MethodViolationCount: number;
    readonly safeToExposeLocalStreamableHttpEndpoints: boolean;
  }

  export interface AiMcpLocalhostRebindingGuardClasses {
    readonly root?: string | undefined;
    readonly header?: string | undefined;
    readonly summary?: string | undefined;
    readonly list?: string | undefined;
    readonly actions?: string | undefined;
  }

  export function isLoopbackOnlyBindAddress(bindAddress: string): boolean {
    const normalized = bindAddress.trim().toLowerCase();
    if (!normalized || WILDCARD_SET.has(normalized)) return false;
    return LOOPBACK_SET.has(normalized);
  }

  export function hasWildcardBindOrDnsRebindingOriginViolation(
    e: AiMcpLocalhostRebindingAuditEntry,
  ): boolean {
    return (
      !isLoopbackOnlyBindAddress(e.bindAddress) ||
      !e.validatesHostLoopbackAllowlist ||
      !e.enforcesOrigin403Rejection
    );
  }

  export function hasJsonRpcArrayBatchOrSep2567MethodViolation(
    e: AiMcpLocalhostRebindingAuditEntry,
  ): boolean {
    return (
      !e.rejectsJsonRpcArrayBatchPayloads ||
      !e.rejectsClientJsonRpcResponsesOnPost ||
      !e.returns405OnLegacyGetSseAndDelete
    );
  }

  export function isUnauthenticatedLoopbackOrMissingCorsExposeWatch(
    e: AiMcpLocalhostRebindingAuditEntry,
  ): boolean {
    return !e.requiresProxyOrSessionAuthToken || !e.exposesMcpSessionIdCorsHeader;
  }

  export function computeAiMcpLocalhostRebindingGuardSummary(input: {
    readonly posture?: AiMcpLocalhostRebindingGuardPosture | undefined;
    readonly entries: readonly AiMcpLocalhostRebindingAuditEntry[];
  }): AiMcpLocalhostRebindingGuardSummary {
    let verifiedEntryCount = 0;
    let loopbackAuthOrCorsWatchCount = 0;
    let wildcardBindOrDnsRebindingViolationCount = 0;
    let jsonRpcBatchOrSep2567MethodViolationCount = 0;

    for (const e of input.entries) {
      const bindOrOriginViolation = hasWildcardBindOrDnsRebindingOriginViolation(e);
      const batchOrMethodViolation = hasJsonRpcArrayBatchOrSep2567MethodViolation(e);
      const watchFlag = isUnauthenticatedLoopbackOrMissingCorsExposeWatch(e);

      if (bindOrOriginViolation) {
        wildcardBindOrDnsRebindingViolationCount += 1;
      }
      if (batchOrMethodViolation) {
        jsonRpcBatchOrSep2567MethodViolationCount += 1;
      }

      if (
        !bindOrOriginViolation &&
        !batchOrMethodViolation &&
        e.verdict !== 'wildcard-0000-bind-or-dns-rebinding-origin-blocked' &&
        e.verdict !== 'jsonrpc-array-batch-or-sep2567-legacy-method-blocked'
      ) {
        if (
          watchFlag ||
          e.verdict === 'unauthenticated-loopback-dev-or-missing-cors-expose-watch'
        ) {
          loopbackAuthOrCorsWatchCount += 1;
        } else {
          verifiedEntryCount += 1;
        }
      }
    }

    const anyBlocked =
      wildcardBindOrDnsRebindingViolationCount > 0 ||
      jsonRpcBatchOrSep2567MethodViolationCount > 0;

    const resolvedPosture: AiMcpLocalhostRebindingGuardPosture =
      input.entries.length === 0
        ? (input.posture ?? 'idle')
        : anyBlocked
          ? 'wildcard-bind-dns-rebinding-jsonrpc-batch-or-legacy-sse-blocked'
          : (input.posture ??
            (loopbackAuthOrCorsWatchCount > 0
              ? 'unauthenticated-loopback-dev-or-missing-cors-expose-watch'
              : 'loopback-origin-pinned-single-jsonrpc-and-sep2567-405-verified'));

    return {
      posture: resolvedPosture,
      totalEntries: input.entries.length,
      verifiedEntryCount,
      loopbackAuthOrCorsWatchCount,
      wildcardBindOrDnsRebindingViolationCount,
      jsonRpcBatchOrSep2567MethodViolationCount,
      safeToExposeLocalStreamableHttpEndpoints:
        input.entries.length > 0 && !anyBlocked,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpLocalhostRebindingJsonrpcBatchGuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    governanceProfile?: string | undefined;
    posture?: AiMcpLocalhostRebindingGuardPosture | undefined;
    entries?: readonly AiMcpLocalhostRebindingAuditEntry[] | undefined;
    classes?: AiMcpLocalhostRebindingGuardClasses | undefined;
    class?: string | undefined;
    onQuarantineWildcardOrBatchSmugglingEndpoints?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onEnforceLoopbackOrigin403AndSep2567Firewall?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedLocalHttpEndpoints?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectLocalhostRebindingEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    governanceProfile = 'mcp-2026-07-28-loopback-origin-403-no-batch-sep2567-405',
    posture,
    entries = [],
    classes = {},
    class: className = '',
    onQuarantineWildcardOrBatchSmugglingEndpoints,
    onEnforceLoopbackOrigin403AndSep2567Firewall,
    onApproveVerifiedLocalHttpEndpoints,
    onInspectLocalhostRebindingEntry,
  }: AiMcpLocalhostRebindingJsonrpcBatchGuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived(
    (aiCtx.locale ?? 'en').toLowerCase().startsWith('zh'),
  );
  let activeTab = $state<'all' | 'blocked' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpLocalhostRebindingGuardSummary({
      posture,
      entries,
    }),
  );

  function isEntryBlocked(e: AiMcpLocalhostRebindingAuditEntry): boolean {
    return (
      hasWildcardBindOrDnsRebindingOriginViolation(e) ||
      hasJsonRpcArrayBatchOrSep2567MethodViolation(e) ||
      e.verdict === 'wildcard-0000-bind-or-dns-rebinding-origin-blocked' ||
      e.verdict === 'jsonrpc-array-batch-or-sep2567-legacy-method-blocked'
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
                'loopback-origin-pinned-single-jsonrpc-and-sep2567-405-verified',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpLocalhostRebindingJsonrpcBatchGuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(p: AiMcpLocalhostRebindingGuardPosture): string {
    if (p === 'loopback-origin-pinned-single-jsonrpc-and-sep2567-405-verified') {
      return 'bg-success/15 text-success';
    }
    if (p === 'unauthenticated-loopback-dev-or-missing-cors-expose-watch') {
      return 'bg-warning/15 text-warning';
    }
    if (p === 'wildcard-bind-dns-rebinding-jsonrpc-batch-or-legacy-sse-blocked') {
      return 'bg-destructive/15 text-destructive';
    }
    return 'bg-muted text-muted-foreground';
  }

  function entryBadgeClass(e: AiMcpLocalhostRebindingAuditEntry): string {
    if (isEntryBlocked(e)) return 'bg-destructive/15 text-destructive';
    if (
      isUnauthenticatedLoopbackOrMissingCorsExposeWatch(e) ||
      e.verdict === 'unauthenticated-loopback-dev-or-missing-cors-expose-watch'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-success/15 text-success';
  }
</script>

<section
  data-svadmin-ai="mcp-localhost-rebinding-jsonrpc-batch-guard-card"
  data-posture={summary.posture}
  data-protocol-version={MCP_STREAMABLE_HTTP_PROTOCOL_VERSION_2026}
  class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-center justify-between gap-2 {classes.header ?? ''}">
    <div class="flex flex-col gap-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP 本地流式 HTTP 防 DNS 重绑定 (CVE-2025-49596)、禁止 JSON-RPC 数组批处理与 SEP-2567 405 防火墙'
            : 'MCP Localhost Streamable HTTP DNS-Rebinding (CVE-2025-49596), JSON-RPC Array-Batch & SEP-2567 405 Firewall')}
      </h3>
      <span class="font-mono text-[11px] text-muted-foreground">
        profile={governanceProfile} · spec={MCP_STREAMABLE_HTTP_PROTOCOL_VERSION_2026}
      </span>
    </div>
    <span
      data-testid="mcp-localhost-rebinding-posture-pill"
      class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold {posturePillClass(summary.posture)}"
    >
      {summary.posture}
    </span>
  </header>

  <div
    class="grid grid-cols-2 gap-2 rounded-[2px] border border-border bg-muted/30 p-2.5 text-xs sm:grid-cols-4 {classes.summary ?? ''}"
  >
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '回环锁定与单帧就绪' : 'Loopback & Single-Frame'}</span>
      <strong class="font-mono text-sm text-success">{summary.verifiedEntryCount}/{summary.totalEntries}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '0.0.0.0 / DNS 重绑定' : '0.0.0.0 / DNS Rebinding'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.wildcardBindOrDnsRebindingViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'JSON-RPC 数组批处理 / 405' : 'Array Batch / SEP-2567 405'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.jsonRpcBatchOrSep2567MethodViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '缺失令牌 / CORS 关注' : 'Auth / CORS Header Watch'}</span>
      <strong class="font-mono text-sm text-warning">{summary.loopbackAuthOrCorsWatchCount}</strong>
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
            {entry.serverName} · bind={entry.bindAddress}:{entry.bindPort}
          </span>
          <span class="font-mono text-[11px] text-muted-foreground">
            hostCheck={entry.validatesHostLoopbackAllowlist} · origin403={entry.enforcesOrigin403Rejection} · noBatch={entry.rejectsJsonRpcArrayBatchPayloads} · sep2567_405={entry.returns405OnLegacyGetSseAndDelete} · threat={entry.threatVector}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold {entryBadgeClass(entry)}">
            {entry.verdict}
          </span>
          <button
            type="button"
            data-testid="inspect-mcp-localhost-rebinding-entry-{entry.id}"
            class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted"
            onclick={() => {
              emitTelemetry('inspect-entry', { entryId: entry.id });
              onInspectLocalhostRebindingEntry?.(entry.id, sessionId);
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
      data-testid="quarantine-mcp-wildcard-or-batch-endpoints-btn"
      class="cursor-pointer rounded-[2px] bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground"
      onclick={() => {
        emitTelemetry('quarantine-wildcard-or-batch-smuggling-endpoints');
        onQuarantineWildcardOrBatchSmugglingEndpoints?.(sessionId);
      }}
    >
      {isZh ? '阻断 0.0.0.0 重绑定与 JSON-RPC 批处理端点' : 'Quarantine Wildcard Rebinding or Batch Endpoints'}
    </button>
    <button
      type="button"
      data-testid="enforce-mcp-loopback-origin403-and-sep2567-btn"
      class="cursor-pointer rounded-[2px] border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground"
      onclick={() => {
        emitTelemetry('enforce-loopback-origin-403-and-sep2567-firewall');
        onEnforceLoopbackOrigin403AndSep2567Firewall?.(sessionId);
      }}
    >
      {isZh ? '强制 127.0.0.1 回环绑定、Origin 403 与 SEP-2567 405' : 'Enforce 127.0.0.1 Bind, Origin 403 & SEP-2567 405'}
    </button>
    <button
      type="button"
      data-testid="approve-verified-mcp-local-http-endpoints-btn"
      disabled={!summary.safeToExposeLocalStreamableHttpEndpoints}
      class="cursor-pointer rounded-[2px] bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-verified-local-http-endpoints');
        onApproveVerifiedLocalHttpEndpoints?.(sessionId);
      }}
    >
      {isZh ? '放行已加固本地 Streamable HTTP 端点' : 'Approve Verified Local Streamable HTTP Endpoints'}
    </button>
  </footer>
</section>
