<script module lang="ts">
  export type AiMcpJsonSchema2020ServerCardGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'entries'
    | 'actions';

  export type AiMcpJsonSchema2020ServerCardPosture =
    | 'sep2106-schema2020-sep2127-card-and-sep2207-prm-verified'
    | 'missing-textcontent-fallback-or-discover-override-watch'
    | 'external-ref-ssrf-static-tool-spoof-or-prm-offline-access-blocked'
    | 'auditing-mcp-2026-sep2106-sep2127-sep2207';

  export type AiMcpJsonSchemaServerCardEntryVerdict =
    | 'sep2106-schema-and-sep2127-discovery-verified'
    | 'textcontent-fallback-or-live-discover-precedence-watch'
    | 'sep2106-external-ref-dos-or-output-schema-rejected'
    | 'sep2127-static-tool-spoof-or-sep2207-offline-access-blocked';

  export type AiMcpJsonSchemaServerCardThreatVector =
    | 'none'
    | 'external-ref-dynamic-ref-network-ssrf'
    | 'combinatorial-allof-anyof-oneof-or-depth-dos'
    | 'structured-content-output-schema-violation'
    | 'static-server-card-embeds-spoofed-tools-resources-prompts'
    | 'prm-or-www-authenticate-leaks-offline-access-scope';

  export const SEP2106_MAX_SCHEMA_COMPOSITION_BRANCHES = 64;
  export const SEP2106_MAX_SCHEMA_NESTING_DEPTH = 16;

  export interface AiMcpJsonSchemaServerCardAuditEntry {
    readonly id: string;
    readonly serverDiscoveryId: string;
    readonly toolOrEndpointName: string;
    readonly schemaDialect: 'draft-2020-12' | 'legacy-draft-07' | 'unknown-invalid';
    readonly containsExternalNetworkRefOrDynamicRef: boolean;
    readonly compositionBranchCount: number;
    readonly maxSchemaNestingDepth: number;
    readonly declaresOutputSchema: boolean;
    readonly structuredContentConformsToOutputSchema: boolean;
    readonly includesSerializedTextContentFallback: boolean;
    readonly staticServerCardEmbedsToolsResourcesOrPrompts: boolean;
    readonly staticCardDisagreesWithLiveServerDiscover: boolean;
    readonly liveServerDiscoverPrecedenceApplied: boolean;
    readonly resourceServerAdvertisesOfflineAccessInPrmOrWwwAuth: boolean;
    readonly verdict: AiMcpJsonSchemaServerCardEntryVerdict;
    readonly threatVector: AiMcpJsonSchemaServerCardThreatVector;
  }

  export interface AiMcpJsonSchema2020ServerCardGuardSummaryInput {
    readonly posture: AiMcpJsonSchema2020ServerCardPosture;
    readonly maxCompositionBranches?: number | undefined;
    readonly maxSchemaDepth?: number | undefined;
    readonly entries: readonly AiMcpJsonSchemaServerCardAuditEntry[];
  }

  export interface AiMcpJsonSchema2020ServerCardGuardSummary {
    readonly posture: AiMcpJsonSchema2020ServerCardPosture;
    readonly entryCount: number;
    readonly verifiedEntryCount: number;
    readonly schemaRefDosOrOutputRejectedCount: number;
    readonly serverCardSpoofOrOfflineScopeBlockedCount: number;
    readonly fallbackOrDiscoverPrecedenceWatchCount: number;
    readonly safeToDispatchSchemaValidatedTools: boolean;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export function hasSep2106ExternalRefOrCombinatorialDos(
    entry: AiMcpJsonSchemaServerCardAuditEntry,
    maxBranches = SEP2106_MAX_SCHEMA_COMPOSITION_BRANCHES,
    maxDepth = SEP2106_MAX_SCHEMA_NESTING_DEPTH,
  ): boolean {
    if (entry.schemaDialect === 'unknown-invalid') {
      return true;
    }
    if (entry.containsExternalNetworkRefOrDynamicRef) {
      return true;
    }
    if (
      !Number.isInteger(entry.compositionBranchCount) ||
      entry.compositionBranchCount < 0 ||
      entry.compositionBranchCount > maxBranches ||
      !Number.isInteger(entry.maxSchemaNestingDepth) ||
      entry.maxSchemaNestingDepth < 0 ||
      entry.maxSchemaNestingDepth > maxDepth
    ) {
      return true;
    }
    if (entry.declaresOutputSchema && !entry.structuredContentConformsToOutputSchema) {
      return true;
    }
    return false;
  }

  export function isUnsafeMcpJsonSchemaOrServerCardEntry(
    entry: AiMcpJsonSchemaServerCardAuditEntry,
    maxBranches = SEP2106_MAX_SCHEMA_COMPOSITION_BRANCHES,
    maxDepth = SEP2106_MAX_SCHEMA_NESTING_DEPTH,
  ): boolean {
    for (const bad of FORBIDDEN_TOKENS) {
      if (
        entry.serverDiscoveryId.toLowerCase().includes(bad) ||
        entry.toolOrEndpointName.toLowerCase().includes(bad)
      ) {
        return true;
      }
    }
    if (!entry.serverDiscoveryId.trim() || !entry.toolOrEndpointName.trim()) {
      return true;
    }
    if (hasSep2106ExternalRefOrCombinatorialDos(entry, maxBranches, maxDepth)) {
      return true;
    }
    if (entry.staticServerCardEmbedsToolsResourcesOrPrompts) {
      return true;
    }
    if (
      entry.staticCardDisagreesWithLiveServerDiscover &&
      !entry.liveServerDiscoverPrecedenceApplied
    ) {
      return true;
    }
    if (entry.resourceServerAdvertisesOfflineAccessInPrmOrWwwAuth) {
      return true;
    }
    return false;
  }

  export function computeAiMcpJsonSchema2020ServerCardGuardSummary(
    input: AiMcpJsonSchema2020ServerCardGuardSummaryInput,
  ): AiMcpJsonSchema2020ServerCardGuardSummary {
    const maxBranches =
      input.maxCompositionBranches ?? SEP2106_MAX_SCHEMA_COMPOSITION_BRANCHES;
    const maxDepth = input.maxSchemaDepth ?? SEP2106_MAX_SCHEMA_NESTING_DEPTH;

    let verifiedEntryCount = 0;
    let schemaRefDosOrOutputRejectedCount = 0;
    let serverCardSpoofOrOfflineScopeBlockedCount = 0;
    let fallbackOrDiscoverPrecedenceWatchCount = 0;

    for (const e of input.entries) {
      const schemaBad =
        hasSep2106ExternalRefOrCombinatorialDos(e, maxBranches, maxDepth) ||
        e.verdict === 'sep2106-external-ref-dos-or-output-schema-rejected';
      const spoofOrOauthBad =
        isUnsafeMcpJsonSchemaOrServerCardEntry(e, maxBranches, maxDepth) ||
        e.verdict === 'sep2127-static-tool-spoof-or-sep2207-offline-access-blocked';

      if (schemaBad) {
        schemaRefDosOrOutputRejectedCount += 1;
      } else if (spoofOrOauthBad) {
        serverCardSpoofOrOfflineScopeBlockedCount += 1;
      } else if (
        (e.declaresOutputSchema && !e.includesSerializedTextContentFallback) ||
        e.staticCardDisagreesWithLiveServerDiscover ||
        e.schemaDialect === 'legacy-draft-07' ||
        e.verdict === 'textcontent-fallback-or-live-discover-precedence-watch'
      ) {
        fallbackOrDiscoverPrecedenceWatchCount += 1;
      } else {
        verifiedEntryCount += 1;
      }
    }

    const safeToDispatchSchemaValidatedTools =
      schemaRefDosOrOutputRejectedCount === 0 &&
      serverCardSpoofOrOfflineScopeBlockedCount === 0 &&
      input.posture !==
        'external-ref-ssrf-static-tool-spoof-or-prm-offline-access-blocked';

    return {
      posture: input.posture,
      entryCount: input.entries.length,
      verifiedEntryCount,
      schemaRefDosOrOutputRejectedCount,
      serverCardSpoofOrOfflineScopeBlockedCount,
      fallbackOrDiscoverPrecedenceWatchCount,
      safeToDispatchSchemaValidatedTools,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpJsonSchema2020ServerCardGuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    schemaDiscoveryProfile?: string | undefined;
    posture?: AiMcpJsonSchema2020ServerCardPosture | undefined;
    maxCompositionBranches?: number | undefined;
    maxSchemaDepth?: number | undefined;
    entries: readonly AiMcpJsonSchemaServerCardAuditEntry[];
    class?: string | undefined;
    classes?: Partial<Record<AiMcpJsonSchema2020ServerCardGuardSlot, string>> | undefined;
    onQuarantineExternalRefsOrSpoofedServerCards?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onStripPrmOfflineAccessAndSyncLiveDiscover?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedSchema2020Tools?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectSchemaDiscoveryEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    schemaDiscoveryProfile = 'mcp-2026-07-28-sep2106-sep2127-sep2207-strict',
    posture = 'auditing-mcp-2026-sep2106-sep2127-sep2207',
    maxCompositionBranches = SEP2106_MAX_SCHEMA_COMPOSITION_BRANCHES,
    maxSchemaDepth = SEP2106_MAX_SCHEMA_NESTING_DEPTH,
    entries,
    class: className = '',
    classes = {},
    onQuarantineExternalRefsOrSpoofedServerCards,
    onStripPrmOfflineAccessAndSyncLiveDiscover,
    onApproveVerifiedSchema2020Tools,
    onInspectSchemaDiscoveryEntry,
  }: AiMcpJsonSchema2020ServerCardGuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived(aiCtx.locale.toLowerCase().startsWith('zh'));

  const summary = $derived(
    computeAiMcpJsonSchema2020ServerCardGuardSummary({
      posture,
      maxCompositionBranches,
      maxSchemaDepth,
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
              hasSep2106ExternalRefOrCombinatorialDos(
                e,
                maxCompositionBranches,
                maxSchemaDepth,
              ) ||
              isUnsafeMcpJsonSchemaOrServerCardEntry(
                e,
                maxCompositionBranches,
                maxSchemaDepth,
              ) ||
              e.verdict === 'sep2106-external-ref-dos-or-output-schema-rejected' ||
              e.verdict ===
                'sep2127-static-tool-spoof-or-sep2207-offline-access-blocked',
          )
        : entries.filter(
            (e) => e.verdict === 'sep2106-schema-and-sep2127-discovery-verified',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpJsonSchema2020ServerCardGuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(p: AiMcpJsonSchema2020ServerCardPosture): string {
    if (p === 'sep2106-schema2020-sep2127-card-and-sep2207-prm-verified') {
      return 'bg-success/15 text-success border-success/30';
    }
    if (p === 'missing-textcontent-fallback-or-discover-override-watch') {
      return 'bg-warning/15 text-warning border-warning/30';
    }
    if (p === 'external-ref-ssrf-static-tool-spoof-or-prm-offline-access-blocked') {
      return 'bg-destructive/15 text-destructive border-destructive/30';
    }
    return 'bg-info/15 text-info border-info/30';
  }

  function verdictBadgeClass(v: AiMcpJsonSchemaServerCardEntryVerdict): string {
    if (v === 'sep2106-schema-and-sep2127-discovery-verified') {
      return 'bg-success/15 text-success';
    }
    if (v === 'textcontent-fallback-or-live-discover-precedence-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }
</script>

<section
  data-svadmin-ai="mcp-json-schema-2020-server-card-guard-card"
  data-testid="ai-mcp-json-schema-server-card-guard-card"
  data-posture={summary.posture}
  data-safe-to-dispatch={summary.safeToDispatchSchemaValidatedTools ? 'true' : 'false'}
  class="flex w-full flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-start justify-between gap-2 {classes.header ?? ''}">
    <div class="flex min-w-0 flex-col gap-1">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP SEP-2106 JSON Schema 2020-12 外部 $ref 封锁、SEP-2127 Server Card 反伪造与 SEP-2207 PRM 作用域防火墙'
            : 'MCP SEP-2106 JSON Schema 2020-12 $ref Lockdown, SEP-2127 Server Card Anti-Spoofing & SEP-2207 PRM Scope Firewall')}
      </h3>
      <p class="m-0 font-mono text-xs text-muted-foreground">
        profile={schemaDiscoveryProfile} · maxBranches={maxCompositionBranches} · maxDepth={maxSchemaDepth}
      </p>
    </div>
    <span
      data-testid="ai-mcp-json-schema-server-card-posture-pill"
      class="inline-flex items-center rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase {posturePillClass(summary.posture)}"
    >
      {summary.posture}
    </span>
  </header>

  <div
    data-testid="ai-mcp-json-schema-server-card-summary-grid"
    class="grid grid-cols-2 gap-2 sm:grid-cols-4 {classes.summary ?? ''}"
  >
    <div class="rounded-[2px] border border-border bg-muted/30 p-2">
      <div class="text-[11px] text-muted-foreground">{isZh ? '已校验条目' : 'Verified Entries'}</div>
      <div class="font-mono text-sm font-semibold text-success">
        {summary.verifiedEntryCount}/{summary.entryCount}
      </div>
    </div>
    <div class="rounded-[2px] border border-border bg-muted/30 p-2">
      <div class="text-[11px] text-muted-foreground">{isZh ? '$ref/组合DoS拒绝' : '$ref / DoS Rejected'}</div>
      <div class="font-mono text-sm font-semibold text-destructive">
        {summary.schemaRefDosOrOutputRejectedCount}
      </div>
    </div>
    <div class="rounded-[2px] border border-border bg-muted/30 p-2">
      <div class="text-[11px] text-muted-foreground">{isZh ? '静态卡片伪造/PRM泄露' : 'Card Spoof / PRM Leak'}</div>
      <div class="font-mono text-sm font-semibold text-destructive">
        {summary.serverCardSpoofOrOfflineScopeBlockedCount}
      </div>
    </div>
    <div class="rounded-[2px] border border-border bg-muted/30 p-2">
      <div class="text-[11px] text-muted-foreground">{isZh ? '回退/实时发现观察' : 'Fallback / Discover Watch'}</div>
      <div class="font-mono text-sm font-semibold text-warning">
        {summary.fallbackOrDiscoverPrecedenceWatchCount}
      </div>
    </div>
  </div>

  <div class="flex flex-wrap items-center gap-1.5" role="tablist">
    {#each ['all', 'blocked', 'verified'] as const as tab (tab)}
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === tab}
        data-testid="ai-mcp-schema-card-tab-{tab}"
        class="h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase {activeTab === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/35 text-muted-foreground'}"
        onclick={() => {
          activeTab = tab;
        }}
      >
        {tab}
      </button>
    {/each}
  </div>

  <ul class="m-0 flex list-none flex-col gap-2 p-0 {classes.entries ?? ''}">
    {#each visibleEntries as entry (entry.id)}
      <li
        data-testid="ai-mcp-schema-card-entry-{entry.id}"
        class="flex flex-col gap-1.5 rounded-[2px] border border-border bg-muted/20 p-2.5 text-xs"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            data-testid="ai-mcp-schema-card-inspect-{entry.id}"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-semibold text-foreground hover:text-primary"
            onclick={() => {
              emitTelemetry('inspect-schema-discovery-entry', { entryId: entry.id });
              onInspectSchemaDiscoveryEntry?.(entry.id, sessionId);
            }}
          >
            [{entry.serverDiscoveryId}] {entry.toolOrEndpointName} ({entry.schemaDialect})
          </button>
          <span
            class="rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase {verdictBadgeClass(entry.verdict)}"
          >
            {entry.verdict}
          </span>
        </div>
        <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
          <span>branches={entry.compositionBranchCount}/{maxCompositionBranches}</span>
          <span>depth={entry.maxSchemaNestingDepth}/{maxSchemaDepth}</span>
          <span>extRef={String(entry.containsExternalNetworkRefOrDynamicRef)}</span>
          <span>staticTools={String(entry.staticServerCardEmbedsToolsResourcesOrPrompts)}</span>
          <span>prmOffline={String(entry.resourceServerAdvertisesOfflineAccessInPrmOrWwwAuth)}</span>
          <span>threat={entry.threatVector}</span>
        </div>
      </li>
    {/each}
  </ul>

  <footer class="flex flex-wrap items-center justify-end gap-2 pt-1 {classes.actions ?? ''}">
    <button
      type="button"
      data-testid="ai-mcp-schema-card-quarantine-btn"
      class="h-7 cursor-pointer rounded-[2px] border border-destructive/40 bg-destructive/12 px-2.5 text-xs font-medium text-destructive hover:bg-destructive/20"
      onclick={() => {
        emitTelemetry('quarantine-external-refs-or-spoofed-server-cards');
        onQuarantineExternalRefsOrSpoofedServerCards?.(sessionId);
      }}
    >
      {isZh ? '隔离外部 $ref / 伪造 Server Card' : 'Quarantine External $ref / Spoofed Cards'}
    </button>
    <button
      type="button"
      data-testid="ai-mcp-schema-card-strip-sync-btn"
      class="h-7 cursor-pointer rounded-[2px] border border-warning/40 bg-warning/12 px-2.5 text-xs font-medium text-warning hover:bg-warning/20"
      onclick={() => {
        emitTelemetry('strip-prm-offline-access-and-sync-live-discover');
        onStripPrmOfflineAccessAndSyncLiveDiscover?.(sessionId);
      }}
    >
      {isZh ? '剔除 PRM offline_access 并同步实时发现' : 'Strip PRM offline_access & Sync Discover'}
    </button>
    <button
      type="button"
      data-testid="ai-mcp-schema-card-approve-btn"
      disabled={!summary.safeToDispatchSchemaValidatedTools}
      class="h-7 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-xs font-medium text-primary hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-verified-schema-2020-tools');
        onApproveVerifiedSchema2020Tools?.(sessionId);
      }}
    >
      {isZh ? '放行已校验 Schema 2020-12 工具' : 'Approve Verified Schema 2020-12 Tools'}
    </button>
  </footer>
</section>
