<script module lang="ts">
  export type AiMcpEnterpriseIdJagCimdTasks2663GuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'entries'
    | 'actions';

  export type AiMcpEnterpriseIdJagCimdTasks2663Posture =
    | 'sep990-idjag-sep991-cimd-and-sep2663-tasks-verified'
    | 'cimd-cache-refresh-or-tasks-poll-backoff-watch'
    | 'idjag-confused-deputy-cimd-ssrf-or-sep2663-task-idor-blocked'
    | 'auditing-mcp-2026-sep990-sep991-sep2663';

  export type AiMcpIdJagCimdTasksEntryVerdict =
    | 'sep990-idjag-sep991-cimd-and-sep2663-tasks-verified'
    | 'cimd-cache-refresh-or-task-poll-interval-watch'
    | 'sep990-idjag-or-sep991-cimd-ssrf-spoof-rejected'
    | 'sep2663-removed-task-method-idor-or-header-mismatch-blocked';

  export type AiMcpIdJagCimdTasksThreatVector =
    | 'none'
    | 'sep990-idjag-audience-mismatch-or-unverified-enterprise-idp'
    | 'sep991-cimd-private-ip-ssrf-or-doc-client-id-mismatch'
    | 'sep991-issue3590-loopback-missing-native-application-type'
    | 'sep2663-removed-tasks-result-list-or-unsolicited-task-create'
    | 'sep2663-low-entropy-task-id-or-sep2243-header-mismatch';

  export const SEP991_MAX_CIMD_CACHE_TTL_SECONDS = 86_400;
  export const SEP2663_MIN_TASK_ID_ENTROPY_BITS = 128;
  export const SEP990_ID_JAG_TOKEN_TYPE = 'urn:ietf:params:oauth:token-type:id-jag';

  const FORBIDDEN_PROTO_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const REMOVED_SEP2663_METHODS = new Set(['tasks/result', 'tasks/list']);
  const FORBIDDEN_TASK_STREAM_NOTIFICATIONS = new Set([
    'notifications/cancelled',
    'notifications/progress',
    'notifications/message',
  ]);

  export interface AiMcpIdJagCimdTasksAuditEntry {
    readonly id: string;
    readonly serverResourceUri: string;
    readonly methodOrOperation: string;
    readonly usesEnterpriseIdJagFlow: boolean;
    readonly idJagRequestedTokenType: string;
    readonly idJagResourceAudienceMatchesServer: boolean;
    readonly cimdClientIdHttpsUrl: string;
    readonly cimdHasHttpsSchemeAndNonRootPath: boolean;
    readonly cimdDocClientIdMatchesFetchedUrl: boolean;
    readonly cimdResolvesToPrivateOrLoopbackIp: boolean;
    readonly isLoopbackRedirectUri: boolean;
    readonly cimdApplicationType: 'web' | 'native' | 'unspecified';
    readonly cimdCacheTtlSeconds: number;
    readonly isTasksExtensionOperation: boolean;
    readonly clientDeclaredTasksExtensionInMeta: boolean;
    readonly taskIdEntropyBits: number;
    readonly mcpNameAndMethodHeadersMatchTaskCall: boolean;
    readonly taskStreamNotificationMethod?: string | undefined;
    readonly requiresCimdCacheRefreshOrPollBackoff: boolean;
    readonly verdict: AiMcpIdJagCimdTasksEntryVerdict;
    readonly threatVector: AiMcpIdJagCimdTasksThreatVector;
  }

  export interface AiMcpEnterpriseIdJagCimdTasks2663GuardSummaryInput {
    readonly posture: AiMcpEnterpriseIdJagCimdTasks2663Posture;
    readonly maxCimdCacheTtlSeconds?: number | undefined;
    readonly minTaskIdEntropyBits?: number | undefined;
    readonly entries: readonly AiMcpIdJagCimdTasksAuditEntry[];
  }

  export interface AiMcpEnterpriseIdJagCimdTasks2663GuardSummary {
    readonly posture: AiMcpEnterpriseIdJagCimdTasks2663Posture;
    readonly entryCount: number;
    readonly verifiedEntryCount: number;
    readonly idJagOrCimdRejectedCount: number;
    readonly tasks2663BlockedCount: number;
    readonly cacheRefreshOrPollWatchCount: number;
    readonly safeToAuthorizeEnterpriseMcpFlows: boolean;
  }

  function hasForbiddenProtoToken(value: string): boolean {
    const lower = value.toLowerCase();
    return FORBIDDEN_PROTO_TOKENS.some((tok) => lower.includes(tok));
  }

  export function hasSep990IdJagOrSep991CimdViolation(
    entry: AiMcpIdJagCimdTasksAuditEntry,
    maxCimdCacheTtlSeconds = SEP991_MAX_CIMD_CACHE_TTL_SECONDS,
  ): boolean {
    if (
      hasForbiddenProtoToken(entry.id) ||
      hasForbiddenProtoToken(entry.serverResourceUri) ||
      hasForbiddenProtoToken(entry.methodOrOperation) ||
      hasForbiddenProtoToken(entry.cimdClientIdHttpsUrl)
    ) {
      return true;
    }
    if (entry.usesEnterpriseIdJagFlow) {
      if (
        entry.idJagRequestedTokenType !== SEP990_ID_JAG_TOKEN_TYPE ||
        !entry.idJagResourceAudienceMatchesServer
      ) {
        return true;
      }
    }
    if (
      !entry.cimdHasHttpsSchemeAndNonRootPath ||
      entry.cimdResolvesToPrivateOrLoopbackIp ||
      !entry.cimdDocClientIdMatchesFetchedUrl ||
      !Number.isFinite(entry.cimdCacheTtlSeconds) ||
      entry.cimdCacheTtlSeconds < 0 ||
      entry.cimdCacheTtlSeconds > maxCimdCacheTtlSeconds
    ) {
      return true;
    }
    if (entry.isLoopbackRedirectUri && entry.cimdApplicationType !== 'native') {
      return true;
    }
    return false;
  }

  export function isUnsafeSep2663TasksExtensionEntry(
    entry: AiMcpIdJagCimdTasksAuditEntry,
    minTaskIdEntropyBits = SEP2663_MIN_TASK_ID_ENTROPY_BITS,
  ): boolean {
    if (REMOVED_SEP2663_METHODS.has(entry.methodOrOperation)) {
      return true;
    }
    if (!entry.isTasksExtensionOperation) {
      return false;
    }
    if (
      !entry.clientDeclaredTasksExtensionInMeta ||
      !Number.isFinite(entry.taskIdEntropyBits) ||
      entry.taskIdEntropyBits < minTaskIdEntropyBits ||
      !entry.mcpNameAndMethodHeadersMatchTaskCall
    ) {
      return true;
    }
    if (
      entry.taskStreamNotificationMethod !== undefined &&
      FORBIDDEN_TASK_STREAM_NOTIFICATIONS.has(entry.taskStreamNotificationMethod)
    ) {
      return true;
    }
    return false;
  }

  export function computeAiMcpEnterpriseIdJagCimdTasks2663GuardSummary(
    input: AiMcpEnterpriseIdJagCimdTasks2663GuardSummaryInput,
  ): AiMcpEnterpriseIdJagCimdTasks2663GuardSummary {
    const maxCacheTtl =
      typeof input.maxCimdCacheTtlSeconds === 'number' &&
      input.maxCimdCacheTtlSeconds > 0
        ? input.maxCimdCacheTtlSeconds
        : SEP991_MAX_CIMD_CACHE_TTL_SECONDS;
    const minEntropy =
      typeof input.minTaskIdEntropyBits === 'number' &&
      input.minTaskIdEntropyBits > 0
        ? input.minTaskIdEntropyBits
        : SEP2663_MIN_TASK_ID_ENTROPY_BITS;

    let verifiedEntryCount = 0;
    let idJagOrCimdRejectedCount = 0;
    let tasks2663BlockedCount = 0;
    let cacheRefreshOrPollWatchCount = 0;

    for (const e of input.entries) {
      const idJagOrCimdBad =
        hasSep990IdJagOrSep991CimdViolation(e, maxCacheTtl) ||
        e.verdict === 'sep990-idjag-or-sep991-cimd-ssrf-spoof-rejected';
      const tasksBad =
        isUnsafeSep2663TasksExtensionEntry(e, minEntropy) ||
        e.verdict === 'sep2663-removed-task-method-idor-or-header-mismatch-blocked';

      if (idJagOrCimdBad) {
        idJagOrCimdRejectedCount += 1;
      } else if (tasksBad) {
        tasks2663BlockedCount += 1;
      } else if (
        e.requiresCimdCacheRefreshOrPollBackoff ||
        e.verdict === 'cimd-cache-refresh-or-task-poll-interval-watch'
      ) {
        cacheRefreshOrPollWatchCount += 1;
      } else {
        verifiedEntryCount += 1;
      }
    }

    const safeToAuthorizeEnterpriseMcpFlows =
      idJagOrCimdRejectedCount === 0 &&
      tasks2663BlockedCount === 0 &&
      input.posture !==
        'idjag-confused-deputy-cimd-ssrf-or-sep2663-task-idor-blocked';

    return {
      posture: input.posture,
      entryCount: input.entries.length,
      verifiedEntryCount,
      idJagOrCimdRejectedCount,
      tasks2663BlockedCount,
      cacheRefreshOrPollWatchCount,
      safeToAuthorizeEnterpriseMcpFlows,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpEnterpriseIdJagCimdTasks2663GuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    enterpriseGovernanceProfile?: string | undefined;
    posture?: AiMcpEnterpriseIdJagCimdTasks2663Posture | undefined;
    maxCimdCacheTtlSeconds?: number | undefined;
    minTaskIdEntropyBits?: number | undefined;
    entries: readonly AiMcpIdJagCimdTasksAuditEntry[];
    class?: string | undefined;
    classes?:
      | Partial<Record<AiMcpEnterpriseIdJagCimdTasks2663GuardSlot, string>>
      | undefined;
    onQuarantineCimdSsrfOrRemovedTasksCall?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onEnforceLoopbackNativeAndRebindTaskHeaders?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedIdJagCimdTasksFlows?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectEnterpriseGovernanceEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    enterpriseGovernanceProfile = 'mcp-2026-07-28-sep990-sep991-sep2663-strict',
    posture = 'auditing-mcp-2026-sep990-sep991-sep2663',
    maxCimdCacheTtlSeconds = SEP991_MAX_CIMD_CACHE_TTL_SECONDS,
    minTaskIdEntropyBits = SEP2663_MIN_TASK_ID_ENTROPY_BITS,
    entries,
    class: className = '',
    classes = {},
    onQuarantineCimdSsrfOrRemovedTasksCall,
    onEnforceLoopbackNativeAndRebindTaskHeaders,
    onApproveVerifiedIdJagCimdTasksFlows,
    onInspectEnterpriseGovernanceEntry,
  }: AiMcpEnterpriseIdJagCimdTasks2663GuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived(aiCtx.locale.toLowerCase().startsWith('zh'));

  const summary = $derived(
    computeAiMcpEnterpriseIdJagCimdTasks2663GuardSummary({
      posture,
      maxCimdCacheTtlSeconds,
      minTaskIdEntropyBits,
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
              hasSep990IdJagOrSep991CimdViolation(e, maxCimdCacheTtlSeconds) ||
              isUnsafeSep2663TasksExtensionEntry(e, minTaskIdEntropyBits) ||
              e.verdict === 'sep990-idjag-or-sep991-cimd-ssrf-spoof-rejected' ||
              e.verdict ===
                'sep2663-removed-task-method-idor-or-header-mismatch-blocked',
          )
        : entries.filter(
            (e) =>
              e.verdict === 'sep990-idjag-sep991-cimd-and-sep2663-tasks-verified',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpEnterpriseIdJagCimdTasks2663GuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(p: AiMcpEnterpriseIdJagCimdTasks2663Posture): string {
    if (p === 'sep990-idjag-sep991-cimd-and-sep2663-tasks-verified') {
      return 'bg-success/15 text-success';
    }
    if (p === 'cimd-cache-refresh-or-tasks-poll-backoff-watch') {
      return 'bg-warning/15 text-warning';
    }
    if (p === 'idjag-confused-deputy-cimd-ssrf-or-sep2663-task-idor-blocked') {
      return 'bg-destructive/15 text-destructive';
    }
    return 'bg-info/15 text-info';
  }

  function entryBadgeClass(e: AiMcpIdJagCimdTasksAuditEntry): string {
    if (
      hasSep990IdJagOrSep991CimdViolation(e, maxCimdCacheTtlSeconds) ||
      isUnsafeSep2663TasksExtensionEntry(e, minTaskIdEntropyBits) ||
      e.verdict === 'sep990-idjag-or-sep991-cimd-ssrf-spoof-rejected' ||
      e.verdict === 'sep2663-removed-task-method-idor-or-header-mismatch-blocked'
    ) {
      return 'bg-destructive/15 text-destructive';
    }
    if (
      e.requiresCimdCacheRefreshOrPollBackoff ||
      e.verdict === 'cimd-cache-refresh-or-task-poll-interval-watch'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-success/15 text-success';
  }
</script>

<section
  data-testid="ai-mcp-idjag-cimd-tasks2663-guard-card"
  data-svadmin-component="AiMcpEnterpriseIdJagCimdTasks2663GuardCard"
  data-posture={summary.posture}
  data-safe-to-authorize={summary.safeToAuthorizeEnterpriseMcpFlows ? 'true' : 'false'}
  class="svadmin-ai min-w-0 flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-start justify-between gap-2 {classes.header ?? ''}">
    <div class="flex flex-col gap-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP SEP-990 企业 ID-JAG 跨应用授权、SEP-991 CIMD 元数据反 SSRF 与 SEP-2663 Tasks 扩展防火墙'
            : 'MCP SEP-990 Enterprise ID-JAG, SEP-991 CIMD Anti-SSRF & SEP-2663 Tasks Extension Guard')}
      </h3>
      <p class="m-0 font-mono text-[11px] text-muted-foreground">
        profile={enterpriseGovernanceProfile} · maxCimdTtl={maxCimdCacheTtlSeconds}s · minTaskEntropy={minTaskIdEntropyBits}b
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
      <span class="block text-[11px] text-muted-foreground">{isZh ? '已校验流程' : 'Verified'}</span>
      <strong class="font-mono text-sm text-success">{summary.verifiedEntryCount}/{summary.entryCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'ID-JAG/CIMD拦截' : 'ID-JAG / CIMD Blocked'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.idJagOrCimdRejectedCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'SEP-2663 Tasks拦截' : 'SEP-2663 Tasks Blocked'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.tasks2663BlockedCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '缓存刷新/轮询退避' : 'Cache / Poll Watch'}</span>
      <strong class="font-mono text-sm text-warning">{summary.cacheRefreshOrPollWatchCount}</strong>
    </div>
  </div>

  <div class="flex items-center gap-1.5" role="tablist">
    {#each ['all', 'blocked', 'verified'] as const as tab (tab)}
      <button
        type="button"
        role="tab"
        data-testid="ai-mcp-idjag-cimd-guard-tab-{tab}"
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
        data-testid="ai-mcp-idjag-cimd-guard-entry-{entry.id}"
        class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/20 px-3 py-2 text-xs"
      >
        <div class="flex min-w-0 flex-col gap-0.5">
          <div class="flex flex-wrap items-center gap-1.5 font-mono">
            <span class="font-semibold text-foreground">{entry.serverResourceUri}</span>
            <span class="text-muted-foreground">:: {entry.methodOrOperation}</span>
          </div>
          <span class="font-mono text-[11px] text-muted-foreground">
            cimd={entry.cimdClientIdHttpsUrl} · appType={entry.cimdApplicationType} · entropy={entry.taskIdEntropyBits}b · threat={entry.threatVector}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] uppercase {entryBadgeClass(entry)}">
            {entry.verdict}
          </span>
          <button
            type="button"
            data-testid="ai-mcp-idjag-cimd-guard-inspect-{entry.id}"
            class="h-6 cursor-pointer rounded-[2px] border border-border bg-card px-2 text-[11px] text-foreground hover:bg-muted"
            onclick={() => {
              emitTelemetry('inspect-enterprise-idjag-cimd-tasks-entry', { entryId: entry.id });
              onInspectEnterpriseGovernanceEntry?.(entry.id, sessionId);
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
      data-testid="ai-mcp-idjag-cimd-guard-quarantine-btn"
      class="h-7 cursor-pointer rounded-[2px] border border-destructive/40 bg-destructive/12 px-2.5 text-xs font-medium text-destructive hover:bg-destructive/20"
      onclick={() => {
        emitTelemetry('quarantine-cimd-ssrf-or-removed-tasks-call');
        onQuarantineCimdSsrfOrRemovedTasksCall?.(sessionId);
      }}
    >
      {isZh ? '隔离 CIMD SSRF / 废弃 Tasks 调用' : 'Quarantine CIMD SSRF / Legacy Tasks'}
    </button>
    <button
      type="button"
      data-testid="ai-mcp-idjag-cimd-guard-rebind-btn"
      class="h-7 cursor-pointer rounded-[2px] border border-warning/40 bg-warning/12 px-2.5 text-xs font-medium text-warning hover:bg-warning/20"
      onclick={() => {
        emitTelemetry('enforce-loopback-native-and-rebind-task-headers');
        onEnforceLoopbackNativeAndRebindTaskHeaders?.(sessionId);
      }}
    >
      {isZh ? '强制 Loopback Native 并重绑 Mcp-Name 头' : 'Enforce Native CIMD & Rebind Mcp-Name'}
    </button>
    <button
      type="button"
      data-testid="ai-mcp-idjag-cimd-guard-approve-btn"
      disabled={!summary.safeToAuthorizeEnterpriseMcpFlows}
      class="h-7 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-xs font-medium text-primary hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-verified-idjag-cimd-tasks-flows');
        onApproveVerifiedIdJagCimdTasksFlows?.(sessionId);
      }}
    >
      {isZh ? '放行合规 ID-JAG / SEP-2663 流程' : 'Approve Verified ID-JAG & SEP-2663 Flows'}
    </button>
  </footer>
</section>
