<script module lang="ts">
  export const MCP_TASKS_2026_EXTENSION_ID = 'io.modelcontextprotocol/tasks';
  export const MCP_SUBSCRIPTION_ID_META_KEY =
    'io.modelcontextprotocol/subscriptionId';
  export const MCP_TASKS_MISSING_CAPABILITY_ERROR = -32021;
  export const MCP_INVALID_PARAMS_ERROR = -32602;
  export const MCP_TASKS_HTTP_ROUTING_HEADER = 'Mcp-Name';

  export type AiMcpStructuredOutputTasks2026Posture =
    | 'output-schema-pinned-tools-and-tasks-2026-verified'
    | 'unpinned-list-changed-or-untrusted-annotation-watch'
    | 'structured-content-divergence-header-leak-or-tasks-violation-blocked'
    | 'idle';

  export type AiMcpStructuredOutputTasks2026Verdict =
    | 'output-schema-pinned-tools-and-tasks-2026-verified'
    | 'list-changed-reapproval-or-untrusted-annotation-watch'
    | 'structured-content-schema-or-text-divergence-blocked'
    | 'tasks-2026-routing-or-x-mcp-header-secret-leak-blocked';

  export type AiMcpStructuredOutputTasks2026ThreatVector =
    | 'none'
    | 'structured-content-fails-output-schema-2020-12'
    | 'text-content-vs-structured-content-ui-spoofing-divergence'
    | 'unpinned-list-changed-tool-description-rugpull'
    | 'x-mcp-header-sensitive-param-mirroring-leak'
    | 'tasks-2026-missing-mcp-name-header-or-is-error-failed-misclassification';

  export interface AiMcpStructuredOutputTasks2026AuditEntry {
    readonly id: string;
    readonly serverOriginOrName: string;
    readonly protocolVersion: '2025-11-25' | '2026-07-28';
    readonly rpcMethod:
      | 'tools/call'
      | 'tools/list'
      | 'subscriptions/listen'
      | 'tasks/get'
      | 'tasks/update'
      | 'tasks/cancel'
      | 'tasks/list';
    readonly declaresOutputSchema: boolean;
    readonly structuredContentMatchesOutputSchema: boolean;
    readonly textAndStructuredContentSemanticallyAligned: boolean;
    readonly listChangedSubscriptionAckedAndHashPinned: boolean;
    readonly reapprovedAfterToolSchemaDiff: boolean;
    readonly exposesSensitiveParamViaXMcpHeader: boolean;
    readonly trustsUnverifiedToolAnnotations: boolean;
    readonly isTaskLifecycleCall: boolean;
    readonly hasMcpNameTaskHeaderAndBearerEntropy: boolean;
    readonly mapsToolIsErrorToCompletedTaskResult: boolean;
    readonly usesRemovedTasksListOrNotificationsCancelled: boolean;
    readonly verdict: AiMcpStructuredOutputTasks2026Verdict;
    readonly threatVector: AiMcpStructuredOutputTasks2026ThreatVector;
  }

  export interface AiMcpStructuredOutputTasks2026GuardSummary {
    readonly posture: AiMcpStructuredOutputTasks2026Posture;
    readonly totalEntries: number;
    readonly verifiedEntryCount: number;
    readonly listChangedOrAnnotationWatchCount: number;
    readonly structuredOutputDivergenceViolationCount: number;
    readonly tasksOrHeaderLeakViolationCount: number;
    readonly safeToHydrateStructuredToolAndTasks: boolean;
  }

  export interface AiMcpStructuredOutputTasks2026Classes {
    readonly root?: string | undefined;
    readonly header?: string | undefined;
    readonly summary?: string | undefined;
    readonly list?: string | undefined;
    readonly actions?: string | undefined;
  }

  export function hasStructuredOutputSchemaOrDivergenceViolation(
    entry: AiMcpStructuredOutputTasks2026AuditEntry,
  ): boolean {
    if (!entry.declaresOutputSchema) return false;
    return (
      !entry.structuredContentMatchesOutputSchema ||
      !entry.textAndStructuredContentSemanticallyAligned
    );
  }

  export function hasTasks2026RoutingOrXMcpHeaderViolation(
    entry: AiMcpStructuredOutputTasks2026AuditEntry,
  ): boolean {
    const badTasksCall =
      entry.isTaskLifecycleCall &&
      (!entry.hasMcpNameTaskHeaderAndBearerEntropy ||
        (entry.protocolVersion === '2026-07-28' &&
          (!entry.mapsToolIsErrorToCompletedTaskResult ||
            entry.usesRemovedTasksListOrNotificationsCancelled ||
            entry.rpcMethod === 'tasks/list')));
    return entry.exposesSensitiveParamViaXMcpHeader || badTasksCall;
  }

  export function isListChangedRugpullOrUntrustedAnnotationWatch(
    entry: AiMcpStructuredOutputTasks2026AuditEntry,
  ): boolean {
    return (
      !entry.listChangedSubscriptionAckedAndHashPinned ||
      !entry.reapprovedAfterToolSchemaDiff ||
      entry.trustsUnverifiedToolAnnotations
    );
  }

  export function computeAiMcpStructuredOutputTasks2026GuardSummary(input: {
    readonly posture?: AiMcpStructuredOutputTasks2026Posture | undefined;
    readonly entries: readonly AiMcpStructuredOutputTasks2026AuditEntry[];
  }): AiMcpStructuredOutputTasks2026GuardSummary {
    let verifiedEntryCount = 0;
    let listChangedOrAnnotationWatchCount = 0;
    let structuredOutputDivergenceViolationCount = 0;
    let tasksOrHeaderLeakViolationCount = 0;

    for (const e of input.entries) {
      const outputViolation = hasStructuredOutputSchemaOrDivergenceViolation(e);
      const tasksOrHeaderViolation = hasTasks2026RoutingOrXMcpHeaderViolation(e);
      const watchFlag = isListChangedRugpullOrUntrustedAnnotationWatch(e);

      if (outputViolation) {
        structuredOutputDivergenceViolationCount += 1;
      }
      if (tasksOrHeaderViolation) {
        tasksOrHeaderLeakViolationCount += 1;
      }

      if (
        !outputViolation &&
        !tasksOrHeaderViolation &&
        e.verdict !== 'structured-content-schema-or-text-divergence-blocked' &&
        e.verdict !== 'tasks-2026-routing-or-x-mcp-header-secret-leak-blocked'
      ) {
        if (
          watchFlag ||
          e.verdict === 'list-changed-reapproval-or-untrusted-annotation-watch'
        ) {
          listChangedOrAnnotationWatchCount += 1;
        } else {
          verifiedEntryCount += 1;
        }
      }
    }

    const anyBlocked =
      structuredOutputDivergenceViolationCount > 0 ||
      tasksOrHeaderLeakViolationCount > 0;

    const resolvedPosture: AiMcpStructuredOutputTasks2026Posture =
      input.entries.length === 0
        ? (input.posture ?? 'idle')
        : anyBlocked
          ? 'structured-content-divergence-header-leak-or-tasks-violation-blocked'
          : (input.posture ??
            (listChangedOrAnnotationWatchCount > 0
              ? 'unpinned-list-changed-or-untrusted-annotation-watch'
              : 'output-schema-pinned-tools-and-tasks-2026-verified'));

    return {
      posture: resolvedPosture,
      totalEntries: input.entries.length,
      verifiedEntryCount,
      listChangedOrAnnotationWatchCount,
      structuredOutputDivergenceViolationCount,
      tasksOrHeaderLeakViolationCount,
      safeToHydrateStructuredToolAndTasks:
        input.entries.length > 0 && !anyBlocked,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpStructuredOutputDivergenceTasks2026GuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    governanceProfile?: string | undefined;
    posture?: AiMcpStructuredOutputTasks2026Posture | undefined;
    entries?: readonly AiMcpStructuredOutputTasks2026AuditEntry[] | undefined;
    classes?: AiMcpStructuredOutputTasks2026Classes | undefined;
    class?: string | undefined;
    onBlockDivergentOutputOrHeaderLeak?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onPinToolHashesAndReapproveListChanged?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedStructuredToolsAndTasks?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectStructuredOutputTasksEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    governanceProfile = 'mcp-2026-07-28-output-schema-list-changed-tasks-ext',
    posture,
    entries = [],
    classes = {},
    class: className = '',
    onBlockDivergentOutputOrHeaderLeak,
    onPinToolHashesAndReapproveListChanged,
    onApproveVerifiedStructuredToolsAndTasks,
    onInspectStructuredOutputTasksEntry,
  }: AiMcpStructuredOutputDivergenceTasks2026GuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived(
    (aiCtx.locale ?? 'en').toLowerCase().startsWith('zh'),
  );
  let activeTab = $state<'all' | 'blocked' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpStructuredOutputTasks2026GuardSummary({
      posture,
      entries,
    }),
  );

  function isEntryBlocked(
    e: AiMcpStructuredOutputTasks2026AuditEntry,
  ): boolean {
    return (
      hasStructuredOutputSchemaOrDivergenceViolation(e) ||
      hasTasks2026RoutingOrXMcpHeaderViolation(e) ||
      e.verdict === 'structured-content-schema-or-text-divergence-blocked' ||
      e.verdict === 'tasks-2026-routing-or-x-mcp-header-secret-leak-blocked'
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
              e.verdict === 'output-schema-pinned-tools-and-tasks-2026-verified',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpStructuredOutputDivergenceTasks2026GuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(
    p: AiMcpStructuredOutputTasks2026Posture,
  ): string {
    if (p === 'output-schema-pinned-tools-and-tasks-2026-verified') {
      return 'bg-success/15 text-success';
    }
    if (p === 'unpinned-list-changed-or-untrusted-annotation-watch') {
      return 'bg-warning/15 text-warning';
    }
    if (
      p ===
      'structured-content-divergence-header-leak-or-tasks-violation-blocked'
    ) {
      return 'bg-destructive/15 text-destructive';
    }
    return 'bg-info/15 text-info';
  }

  function entryBadgeClass(
    e: AiMcpStructuredOutputTasks2026AuditEntry,
  ): string {
    if (isEntryBlocked(e)) return 'bg-destructive/15 text-destructive';
    if (
      isListChangedRugpullOrUntrustedAnnotationWatch(e) ||
      e.verdict === 'list-changed-reapproval-or-untrusted-annotation-watch'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-success/15 text-success';
  }
</script>

<section
  data-testid="ai-mcp-structured-output-divergence-tasks-2026-guard-card"
  data-svadmin-component="AiMcpStructuredOutputDivergenceTasks2026GuardCard"
  data-posture={summary.posture}
  data-safe-to-hydrate={summary.safeToHydrateStructuredToolAndTasks ? 'true' : 'false'}
  class="svadmin-ai min-w-0 flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-start justify-between gap-2 {classes.header ?? ''}">
    <div class="flex flex-col gap-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP 2026-07-28 outputSchema 伪造分叉、工具列表 Rug-Pull 哈希钉扎与服务端 Tasks 防火墙'
            : 'MCP 2026-07-28 Structured Output Divergence, Tool Hash Pinning & Server-Directed Tasks Firewall')}
      </h3>
      <p class="m-0 font-mono text-[11px] text-muted-foreground">
        profile={governanceProfile} · ext={MCP_TASKS_2026_EXTENSION_ID} · header={MCP_TASKS_HTTP_ROUTING_HEADER} · err={MCP_TASKS_MISSING_CAPABILITY_ERROR}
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
      <span class="block text-[11px] text-muted-foreground">{isZh ? '已校验结构化调用' : 'Verified'}</span>
      <strong class="font-mono text-sm text-success">{summary.verifiedEntryCount}/{summary.totalEntries}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '结构化输出伪造分叉' : 'Output Divergence'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.structuredOutputDivergenceViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'Tasks 路由 / Header 泄露' : 'Tasks / Header Leak'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.tasksOrHeaderLeakViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'list_changed 哈希待审' : 'Hash Pin Watch'}</span>
      <strong class="font-mono text-sm text-warning">{summary.listChangedOrAnnotationWatchCount}</strong>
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
            {entry.serverOriginOrName} · {entry.protocolVersion} · {entry.rpcMethod}
          </span>
          <span class="font-mono text-[11px] text-muted-foreground">
            schemaOk={entry.structuredContentMatchesOutputSchema} · aligned={entry.textAndStructuredContentSemanticallyAligned} · pinned={entry.listChangedSubscriptionAckedAndHashPinned} · threat={entry.threatVector}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold {entryBadgeClass(entry)}">
            {entry.verdict}
          </span>
          <button
            type="button"
            data-testid="inspect-mcp-output-tasks-entry-{entry.id}"
            class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted"
            onclick={() => {
              emitTelemetry('inspect-entry', { entryId: entry.id });
              onInspectStructuredOutputTasksEntry?.(entry.id, sessionId);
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
      data-testid="block-mcp-output-divergence-header-leak-btn"
      class="cursor-pointer rounded-[2px] bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground"
      onclick={() => {
        emitTelemetry('block-output-divergence-or-header-leak');
        onBlockDivergentOutputOrHeaderLeak?.(sessionId);
      }}
    >
      {isZh ? '阻断输出伪造分叉与 Header 泄露' : 'Block Output Divergence & Header Leak'}
    </button>
    <button
      type="button"
      data-testid="pin-mcp-tool-hashes-reapprove-btn"
      class="cursor-pointer rounded-[2px] border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground"
      onclick={() => {
        emitTelemetry('pin-tool-hashes-and-reapprove');
        onPinToolHashesAndReapproveListChanged?.(sessionId);
      }}
    >
      {isZh ? '钉扎工具 Schema 哈希并重审变更' : 'Pin Tool Schema Hashes & Reapprove'}
    </button>
    <button
      type="button"
      data-testid="approve-verified-structured-tools-tasks-btn"
      disabled={!summary.safeToHydrateStructuredToolAndTasks}
      class="cursor-pointer rounded-[2px] bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-verified-structured-tools-tasks');
        onApproveVerifiedStructuredToolsAndTasks?.(sessionId);
      }}
    >
      {isZh ? '放行结构化工具结果与 Tasks' : 'Approve Verified Structured Tools & Tasks'}
    </button>
  </footer>
</section>
