<script module lang="ts">
  export const MCP_STATELESS_HTTP_METHOD_NOT_ALLOWED_STATUS = 405;
  export const MCP_STATELESS_ORIGIN_FORBIDDEN_STATUS = 403;
  export const MCP_SAMPLING_TOOL_BALANCE_INVALID_PARAMS_ERROR = -32602;
  export const MCP_SAMPLING_USER_REJECTED_ERROR = -1;
  export const A2UI_META_UI_EXTENSION_KEY = 'org.a2ui/ui';
  export const SEP2577_SUNSET_DEADLINE_ISO = '2027-07-28';

  export type AiMcpSep2577DeprecationSamplingA2uiPosture =
    | 'sep2577-mrtr-stateless-sampling-tools-and-a2ui-verified'
    | 'sep2577-legacy-push-deprecation-migration-watch'
    | 'sampling-context-injection-unbalanced-tool-result-or-a2ui-leak-blocked'
    | 'idle';

  export type AiMcpSep2577SamplingA2uiVerdict =
    | 'sep2577-mrtr-stateless-sampling-tools-and-a2ui-verified'
    | 'sep2577-deprecated-roots-sampling-or-logging-mrtr-watch'
    | 'sep2596-sampling-context-or-unbalanced-tool-result-blocked'
    | 'stateless-2026-07-28-transport-or-a2ui-renderer-leak-blocked';

  export type AiMcpSep2577ThreatVector =
    | 'none'
    | 'sep2577-deprecated-push-rpc-requires-sep2322-mrtr-migration'
    | 'sep2596-deprecated-sampling-include-context-cross-server-injection'
    | 'unbalanced-sampling-tool-use-or-mixed-tool-result-content-32602'
    | 'stateless-2026-07-28-session-header-or-sep2243-mismatch'
    | 'a2ui-renderer-only-function-leak-or-unvalidated-meta-envelope';

  export interface AiMcpSep2577DeprecationSamplingA2uiAuditEntry {
    readonly id: string;
    readonly serverOriginOrName: string;
    readonly protocolVersion: '2025-11-25' | '2026-07-28';
    readonly rpcOrHttpTarget:
      | 'tools/call'
      | 'sampling/createMessage'
      | 'roots/list'
      | 'logging/setLevel'
      | 'GET /mcp'
      | 'DELETE /mcp'
      | 'POST /mcp';
    readonly usesDeprecatedSep2577ServerPushCapability: boolean;
    readonly migratedToSep2322MrtrInputRequired: boolean;
    readonly samplingIncludeContext:
      | 'none'
      | 'thisServer'
      | 'allServers';
    readonly samplingToolUseCount: number;
    readonly samplingToolResultCount: number;
    readonly mixesToolResultWithTextOrMediaContent: boolean;
    readonly statelessServerReliesOnLegacySessionOrLastEventId: boolean;
    readonly validOriginAndSep2243HeaderMatch: boolean;
    readonly carriesA2uiMetaEnvelope: boolean;
    readonly a2uiCatalogNegotiatedAndRendererOnlyIsolated: boolean;
    readonly verdict: AiMcpSep2577SamplingA2uiVerdict;
    readonly threatVector: AiMcpSep2577ThreatVector;
  }

  export interface AiMcpSep2577DeprecationSamplingA2uiGuardSummary {
    readonly posture: AiMcpSep2577DeprecationSamplingA2uiPosture;
    readonly totalEntries: number;
    readonly verifiedEntryCount: number;
    readonly sep2577DeprecationMigrationWatchCount: number;
    readonly sep2596SamplingContextOrToolBalanceViolationCount: number;
    readonly statelessTransportOrA2uiMetaViolationCount: number;
    readonly safeToDispatchStatelessMcpAndA2ui: boolean;
  }

  export interface AiMcpSep2577DeprecationSamplingA2uiClasses {
    readonly root?: string | undefined;
    readonly header?: string | undefined;
    readonly summary?: string | undefined;
    readonly list?: string | undefined;
    readonly actions?: string | undefined;
  }

  export function hasSep2596SamplingContextOrToolBalanceViolation(
    entry: AiMcpSep2577DeprecationSamplingA2uiAuditEntry,
  ): boolean {
    const deprecatedCrossServerContext =
      entry.samplingIncludeContext === 'allServers' ||
      (entry.protocolVersion === '2026-07-28' &&
        entry.samplingIncludeContext === 'thisServer');
    const unbalancedToolLoop =
      entry.samplingToolUseCount !== entry.samplingToolResultCount;
    return (
      deprecatedCrossServerContext ||
      unbalancedToolLoop ||
      entry.mixesToolResultWithTextOrMediaContent
    );
  }

  export function hasStateless20260728TransportOrA2uiEnvelopeViolation(
    entry: AiMcpSep2577DeprecationSamplingA2uiAuditEntry,
  ): boolean {
    const badStatelessHttpMethod =
      entry.protocolVersion === '2026-07-28' &&
      (entry.rpcOrHttpTarget === 'GET /mcp' ||
        entry.rpcOrHttpTarget === 'DELETE /mcp');
    const badA2uiEnvelope =
      entry.carriesA2uiMetaEnvelope &&
      !entry.a2uiCatalogNegotiatedAndRendererOnlyIsolated;
    return (
      badStatelessHttpMethod ||
      entry.statelessServerReliesOnLegacySessionOrLastEventId ||
      !entry.validOriginAndSep2243HeaderMatch ||
      badA2uiEnvelope
    );
  }

  export function isSep2577DeprecatedPushCapabilityWatch(
    entry: AiMcpSep2577DeprecationSamplingA2uiAuditEntry,
  ): boolean {
    return (
      entry.usesDeprecatedSep2577ServerPushCapability &&
      !entry.migratedToSep2322MrtrInputRequired
    );
  }

  export function computeAiMcpSep2577DeprecationSamplingA2uiGuardSummary(input: {
    readonly posture?:
      | AiMcpSep2577DeprecationSamplingA2uiPosture
      | undefined;
    readonly entries: readonly AiMcpSep2577DeprecationSamplingA2uiAuditEntry[];
  }): AiMcpSep2577DeprecationSamplingA2uiGuardSummary {
    let verifiedEntryCount = 0;
    let sep2577DeprecationMigrationWatchCount = 0;
    let sep2596SamplingContextOrToolBalanceViolationCount = 0;
    let statelessTransportOrA2uiMetaViolationCount = 0;

    for (const e of input.entries) {
      const samplingViolation =
        hasSep2596SamplingContextOrToolBalanceViolation(e);
      const statelessOrA2uiViolation =
        hasStateless20260728TransportOrA2uiEnvelopeViolation(e);
      const sep2577Watch = isSep2577DeprecatedPushCapabilityWatch(e);

      if (samplingViolation) {
        sep2596SamplingContextOrToolBalanceViolationCount += 1;
      }
      if (statelessOrA2uiViolation) {
        statelessTransportOrA2uiMetaViolationCount += 1;
      }

      if (
        !samplingViolation &&
        !statelessOrA2uiViolation &&
        e.verdict !==
          'sep2596-sampling-context-or-unbalanced-tool-result-blocked' &&
        e.verdict !==
          'stateless-2026-07-28-transport-or-a2ui-renderer-leak-blocked'
      ) {
        if (
          sep2577Watch ||
          e.verdict === 'sep2577-deprecated-roots-sampling-or-logging-mrtr-watch'
        ) {
          sep2577DeprecationMigrationWatchCount += 1;
        } else {
          verifiedEntryCount += 1;
        }
      }
    }

    const anyBlocked =
      sep2596SamplingContextOrToolBalanceViolationCount > 0 ||
      statelessTransportOrA2uiMetaViolationCount > 0;

    const resolvedPosture: AiMcpSep2577DeprecationSamplingA2uiPosture =
      input.entries.length === 0
        ? (input.posture ?? 'idle')
        : anyBlocked
          ? 'sampling-context-injection-unbalanced-tool-result-or-a2ui-leak-blocked'
          : (input.posture ??
            (sep2577DeprecationMigrationWatchCount > 0
              ? 'sep2577-legacy-push-deprecation-migration-watch'
              : 'sep2577-mrtr-stateless-sampling-tools-and-a2ui-verified'));

    return {
      posture: resolvedPosture,
      totalEntries: input.entries.length,
      verifiedEntryCount,
      sep2577DeprecationMigrationWatchCount,
      sep2596SamplingContextOrToolBalanceViolationCount,
      statelessTransportOrA2uiMetaViolationCount,
      safeToDispatchStatelessMcpAndA2ui:
        input.entries.length > 0 && !anyBlocked,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpSep2577DeprecationSamplingContextA2uiMetaGuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    governanceProfile?: string | undefined;
    posture?: AiMcpSep2577DeprecationSamplingA2uiPosture | undefined;
    entries?: readonly AiMcpSep2577DeprecationSamplingA2uiAuditEntry[] | undefined;
    classes?: AiMcpSep2577DeprecationSamplingA2uiClasses | undefined;
    class?: string | undefined;
    onBlockSamplingContextOrA2uiLeak?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onMigrateSep2577PushToSep2322Mrtr?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedStatelessMcpAndA2ui?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectSep2577GovernanceEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    governanceProfile = 'mcp-2026-07-28-sep2575-sep2577-sep2596-a2ui-v1',
    posture,
    entries = [],
    classes = {},
    class: className = '',
    onBlockSamplingContextOrA2uiLeak,
    onMigrateSep2577PushToSep2322Mrtr,
    onApproveVerifiedStatelessMcpAndA2ui,
    onInspectSep2577GovernanceEntry,
  }: AiMcpSep2577DeprecationSamplingContextA2uiMetaGuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived(
    (aiCtx.locale ?? 'en').toLowerCase().startsWith('zh'),
  );
  let activeTab = $state<'all' | 'blocked' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpSep2577DeprecationSamplingA2uiGuardSummary({
      posture,
      entries,
    }),
  );

  function isEntryBlocked(
    e: AiMcpSep2577DeprecationSamplingA2uiAuditEntry,
  ): boolean {
    return (
      hasSep2596SamplingContextOrToolBalanceViolation(e) ||
      hasStateless20260728TransportOrA2uiEnvelopeViolation(e) ||
      e.verdict ===
        'sep2596-sampling-context-or-unbalanced-tool-result-blocked' ||
      e.verdict ===
        'stateless-2026-07-28-transport-or-a2ui-renderer-leak-blocked'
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
                'sep2577-mrtr-stateless-sampling-tools-and-a2ui-verified',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpSep2577DeprecationSamplingContextA2uiMetaGuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(
    p: AiMcpSep2577DeprecationSamplingA2uiPosture,
  ): string {
    if (p === 'sep2577-mrtr-stateless-sampling-tools-and-a2ui-verified') {
      return 'bg-success/15 text-success';
    }
    if (p === 'sep2577-legacy-push-deprecation-migration-watch') {
      return 'bg-warning/15 text-warning';
    }
    if (
      p ===
      'sampling-context-injection-unbalanced-tool-result-or-a2ui-leak-blocked'
    ) {
      return 'bg-destructive/15 text-destructive';
    }
    return 'bg-info/15 text-info';
  }

  function entryBadgeClass(
    e: AiMcpSep2577DeprecationSamplingA2uiAuditEntry,
  ): string {
    if (isEntryBlocked(e)) return 'bg-destructive/15 text-destructive';
    if (
      isSep2577DeprecatedPushCapabilityWatch(e) ||
      e.verdict === 'sep2577-deprecated-roots-sampling-or-logging-mrtr-watch'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-success/15 text-success';
  }
</script>

<section
  data-testid="ai-mcp-sep2577-deprecation-sampling-a2ui-guard-card"
  data-svadmin-component="AiMcpSep2577DeprecationSamplingContextA2uiMetaGuardCard"
  data-posture={summary.posture}
  data-safe-to-dispatch={summary.safeToDispatchStatelessMcpAndA2ui ? 'true' : 'false'}
  class="svadmin-ai min-w-0 flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-start justify-between gap-2 {classes.header ?? ''}">
    <div class="flex flex-col gap-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP 2026-07-28 SEP-2577 无状态退场、SEP-2596 Sampling 工具平衡与 A2UI 信封防火墙'
            : 'MCP 2026-07-28 SEP-2577 Stateless Sunset, SEP-2596 Sampling Balance & A2UI Envelope Firewall')}
      </h3>
      <p class="m-0 font-mono text-[11px] text-muted-foreground">
        profile={governanceProfile} · sunset={SEP2577_SUNSET_DEADLINE_ISO} · err={MCP_SAMPLING_TOOL_BALANCE_INVALID_PARAMS_ERROR} · a2ui={A2UI_META_UI_EXTENSION_KEY}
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
      <span class="block text-[11px] text-muted-foreground">{isZh ? '已校验无状态调用' : 'Verified'}</span>
      <strong class="font-mono text-sm text-success">{summary.verifiedEntryCount}/{summary.totalEntries}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'SEP-2596 / 工具失衡' : 'SEP-2596 / Balance'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.sep2596SamplingContextOrToolBalanceViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '无状态传输 / A2UI 越权' : 'Stateless / A2UI'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.statelessTransportOrA2uiMetaViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'SEP-2577 退场观察' : 'SEP-2577 Sunset'}</span>
      <strong class="font-mono text-sm text-warning">{summary.sep2577DeprecationMigrationWatchCount}</strong>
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
            {entry.serverOriginOrName} · {entry.protocolVersion} · {entry.rpcOrHttpTarget}
          </span>
          <span class="font-mono text-[11px] text-muted-foreground">
            includeContext={entry.samplingIncludeContext} · tools={entry.samplingToolUseCount}/{entry.samplingToolResultCount} · a2ui={entry.carriesA2uiMetaEnvelope} · threat={entry.threatVector}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold {entryBadgeClass(entry)}">
            {entry.verdict}
          </span>
          <button
            type="button"
            data-testid="inspect-mcp-sep2577-entry-{entry.id}"
            class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted"
            onclick={() => {
              emitTelemetry('inspect-entry', { entryId: entry.id });
              onInspectSep2577GovernanceEntry?.(entry.id, sessionId);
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
      data-testid="block-mcp-sampling-context-a2ui-leak-btn"
      class="cursor-pointer rounded-[2px] bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground"
      onclick={() => {
        emitTelemetry('block-sampling-context-or-a2ui-leak');
        onBlockSamplingContextOrA2uiLeak?.(sessionId);
      }}
    >
      {isZh ? '阻断跨服 Sampling 注入与 A2UI 越权' : 'Block Sampling Context & A2UI Leak'}
    </button>
    <button
      type="button"
      data-testid="migrate-sep2577-push-to-sep2322-mrtr-btn"
      class="cursor-pointer rounded-[2px] border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground"
      onclick={() => {
        emitTelemetry('migrate-sep2577-to-sep2322-mrtr');
        onMigrateSep2577PushToSep2322Mrtr?.(sessionId);
      }}
    >
      {isZh ? '迁移 SEP-2577 推送至 SEP-2322 MRTR' : 'Migrate SEP-2577 Push to SEP-2322 MRTR'}
    </button>
    <button
      type="button"
      data-testid="approve-verified-stateless-mcp-a2ui-btn"
      disabled={!summary.safeToDispatchStatelessMcpAndA2ui}
      class="cursor-pointer rounded-[2px] bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-verified-stateless-mcp-a2ui');
        onApproveVerifiedStatelessMcpAndA2ui?.(sessionId);
      }}
    >
      {isZh ? '放行无状态 MCP 与 A2UI 载荷' : 'Approve Verified Stateless MCP & A2UI'}
    </button>
  </footer>
</section>
