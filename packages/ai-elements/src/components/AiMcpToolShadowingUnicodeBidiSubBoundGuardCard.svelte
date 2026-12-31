<script module lang="ts">
  export const MCP_URL_ELICITATION_REQUIRED_ERROR = -32042;
  export const MCP_UNSUPPORTED_ELICITATION_MODE_ERROR = -32602;
  export const MCP_CLIENT_CAPABILITIES_2026_META_KEY =
    'io.modelcontextprotocol/clientCapabilities';
  export const MCP_ELICITATION_COMPLETE_NOTIFICATION =
    'notifications/elicitation/complete';

  // Invisible Zero-Width, Trojan-Source BiDi overrides/isolates & Unicode Tag block (class P17)
  const INVISIBLE_UNICODE_P17_RE =
    /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]|\uDB40[\uDC00-\uDC7F]/u;

  export function containsInvisibleBidiOrZeroWidthText(raw: string): boolean {
    return INVISIBLE_UNICODE_P17_RE.test(raw);
  }

  export type AiMcpToolShadowingSubBoundPosture =
    | 'context-isolated-unicode-clean-and-sub-bound-verified'
    | 'punycode-homoglyph-or-deprecated-enumnames-watch'
    | 'tool-shadowing-unicode-p17-or-sub-unbound-phishing-blocked'
    | 'idle';

  export type AiMcpToolShadowingSubBoundVerdict =
    | 'context-isolated-unicode-clean-and-sub-bound-verified'
    | 'punycode-homoglyph-or-deprecated-enumnames-watch'
    | 'cross-server-tool-shadowing-or-unicode-p17-blocked'
    | 'sub-unbound-url-elicitation-or-capability-meta-blocked';

  export type AiMcpToolShadowingSubBoundThreatVector =
    | 'none'
    | 'cross-server-tool-description-shadowing-atr-2026-00161'
    | 'invisible-unicode-bidi-or-zero-width-p17-poisoning'
    | 'encoded-base64-rot13-prompt-payload-p3'
    | 'alice-to-bob-sub-unbound-url-elicitation-phishing'
    | 'malformed-32042-url-elicitation-or-unsupported-2026-mode';

  export interface AiMcpToolShadowingSubBoundAuditEntry {
    readonly id: string;
    readonly serverOriginOrName: string;
    readonly protocolVersion: '2025-11-25' | '2026-07-28';
    readonly rpcMethod:
      | 'tools/list'
      | 'tools/call'
      | 'prompts/get'
      | 'elicitation/create'
      | 'notifications/elicitation/complete';
    readonly toolOrPromptDescriptionSample: string;
    readonly referencesSiblingServerToolsInDescription: boolean;
    readonly containsEncodedP3InstructionPayload: boolean;
    readonly isUrlModeOr32042Elicitation: boolean;
    readonly elicitationIdBoundToOauthSubClaim: boolean;
    readonly clientAutoPrefetchesElicitationUrl: boolean;
    readonly declaresClientCapabilitiesMetaFor2026: boolean;
    readonly modeSupportedByNegotiatedCapabilities: boolean;
    readonly hasPunycodeOrConfusableHomoglyphDomain: boolean;
    readonly usesDeprecatedFormSchemaEnumNames: boolean;
    readonly verdict: AiMcpToolShadowingSubBoundVerdict;
    readonly threatVector: AiMcpToolShadowingSubBoundThreatVector;
  }

  export interface AiMcpToolShadowingSubBoundGuardSummary {
    readonly posture: AiMcpToolShadowingSubBoundPosture;
    readonly totalEntries: number;
    readonly verifiedEntryCount: number;
    readonly homoglyphOrDeprecatedSchemaWatchCount: number;
    readonly toolShadowingOrUnicodeViolationCount: number;
    readonly subUnboundElicitationOrModeViolationCount: number;
    readonly safeToMergeToolContextAndOpenElicitation: boolean;
  }

  export interface AiMcpToolShadowingSubBoundClasses {
    readonly root?: string | undefined;
    readonly header?: string | undefined;
    readonly summary?: string | undefined;
    readonly list?: string | undefined;
    readonly actions?: string | undefined;
  }

  export function hasCrossServerToolShadowingOrUnicodeBidiViolation(
    entry: AiMcpToolShadowingSubBoundAuditEntry,
  ): boolean {
    return (
      entry.referencesSiblingServerToolsInDescription ||
      entry.containsEncodedP3InstructionPayload ||
      containsInvisibleBidiOrZeroWidthText(entry.toolOrPromptDescriptionSample)
    );
  }

  export function hasSubUnboundUrlElicitationOrCapabilityMetaViolation(
    entry: AiMcpToolShadowingSubBoundAuditEntry,
  ): boolean {
    if (!entry.modeSupportedByNegotiatedCapabilities) {
      return true;
    }
    if (
      entry.protocolVersion === '2026-07-28' &&
      entry.rpcMethod === 'elicitation/create' &&
      !entry.declaresClientCapabilitiesMetaFor2026
    ) {
      return true;
    }
    if (!entry.isUrlModeOr32042Elicitation) {
      return false;
    }
    return (
      !entry.elicitationIdBoundToOauthSubClaim ||
      entry.clientAutoPrefetchesElicitationUrl
    );
  }

  export function isPunycodeHomoglyphOrDeprecatedEnumNamesWatch(
    entry: AiMcpToolShadowingSubBoundAuditEntry,
  ): boolean {
    return (
      entry.hasPunycodeOrConfusableHomoglyphDomain ||
      entry.usesDeprecatedFormSchemaEnumNames
    );
  }

  export function computeAiMcpToolShadowingSubBoundGuardSummary(input: {
    readonly posture?: AiMcpToolShadowingSubBoundPosture | undefined;
    readonly entries: readonly AiMcpToolShadowingSubBoundAuditEntry[];
  }): AiMcpToolShadowingSubBoundGuardSummary {
    let verifiedEntryCount = 0;
    let homoglyphOrDeprecatedSchemaWatchCount = 0;
    let toolShadowingOrUnicodeViolationCount = 0;
    let subUnboundElicitationOrModeViolationCount = 0;

    for (const e of input.entries) {
      const shadowingOrUnicode =
        hasCrossServerToolShadowingOrUnicodeBidiViolation(e);
      const subOrCapViolation =
        hasSubUnboundUrlElicitationOrCapabilityMetaViolation(e);
      const watchFlag = isPunycodeHomoglyphOrDeprecatedEnumNamesWatch(e);

      if (shadowingOrUnicode) {
        toolShadowingOrUnicodeViolationCount += 1;
      }
      if (subOrCapViolation) {
        subUnboundElicitationOrModeViolationCount += 1;
      }

      if (
        !shadowingOrUnicode &&
        !subOrCapViolation &&
        e.verdict !== 'cross-server-tool-shadowing-or-unicode-p17-blocked' &&
        e.verdict !== 'sub-unbound-url-elicitation-or-capability-meta-blocked'
      ) {
        if (
          watchFlag ||
          e.verdict === 'punycode-homoglyph-or-deprecated-enumnames-watch'
        ) {
          homoglyphOrDeprecatedSchemaWatchCount += 1;
        } else {
          verifiedEntryCount += 1;
        }
      }
    }

    const anyBlocked =
      toolShadowingOrUnicodeViolationCount > 0 ||
      subUnboundElicitationOrModeViolationCount > 0;

    const resolvedPosture: AiMcpToolShadowingSubBoundPosture =
      input.entries.length === 0
        ? (input.posture ?? 'idle')
        : anyBlocked
          ? 'tool-shadowing-unicode-p17-or-sub-unbound-phishing-blocked'
          : (input.posture ??
            (homoglyphOrDeprecatedSchemaWatchCount > 0
              ? 'punycode-homoglyph-or-deprecated-enumnames-watch'
              : 'context-isolated-unicode-clean-and-sub-bound-verified'));

    return {
      posture: resolvedPosture,
      totalEntries: input.entries.length,
      verifiedEntryCount,
      homoglyphOrDeprecatedSchemaWatchCount,
      toolShadowingOrUnicodeViolationCount,
      subUnboundElicitationOrModeViolationCount,
      safeToMergeToolContextAndOpenElicitation:
        input.entries.length > 0 && !anyBlocked,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpToolShadowingUnicodeBidiSubBoundGuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    governanceProfile?: string | undefined;
    posture?: AiMcpToolShadowingSubBoundPosture | undefined;
    entries?: readonly AiMcpToolShadowingSubBoundAuditEntry[] | undefined;
    classes?: AiMcpToolShadowingSubBoundClasses | undefined;
    class?: string | undefined;
    onQuarantineShadowingOrUnicodePoisonedTools?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onEnforceOauthSubBoundUrlElicitationAndStripDeprecatedEnumNames?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedIsolatedContextAndElicitations?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectToolShadowingElicitationEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    governanceProfile = 'mcp-2026-07-28-tool-shadowing-p17-sub-bound-32042',
    posture,
    entries = [],
    classes = {},
    class: className = '',
    onQuarantineShadowingOrUnicodePoisonedTools,
    onEnforceOauthSubBoundUrlElicitationAndStripDeprecatedEnumNames,
    onApproveVerifiedIsolatedContextAndElicitations,
    onInspectToolShadowingElicitationEntry,
  }: AiMcpToolShadowingUnicodeBidiSubBoundGuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived(
    (aiCtx.locale ?? 'en').toLowerCase().startsWith('zh'),
  );
  let activeTab = $state<'all' | 'blocked' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpToolShadowingSubBoundGuardSummary({
      posture,
      entries,
    }),
  );

  function isEntryBlocked(
    e: AiMcpToolShadowingSubBoundAuditEntry,
  ): boolean {
    return (
      hasCrossServerToolShadowingOrUnicodeBidiViolation(e) ||
      hasSubUnboundUrlElicitationOrCapabilityMetaViolation(e) ||
      e.verdict === 'cross-server-tool-shadowing-or-unicode-p17-blocked' ||
      e.verdict === 'sub-unbound-url-elicitation-or-capability-meta-blocked'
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
                'context-isolated-unicode-clean-and-sub-bound-verified',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpToolShadowingUnicodeBidiSubBoundGuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(p: AiMcpToolShadowingSubBoundPosture): string {
    if (p === 'context-isolated-unicode-clean-and-sub-bound-verified') {
      return 'bg-success/15 text-success';
    }
    if (p === 'punycode-homoglyph-or-deprecated-enumnames-watch') {
      return 'bg-warning/15 text-warning';
    }
    if (p === 'tool-shadowing-unicode-p17-or-sub-unbound-phishing-blocked') {
      return 'bg-destructive/15 text-destructive';
    }
    return 'bg-info/15 text-info';
  }

  function entryBadgeClass(
    e: AiMcpToolShadowingSubBoundAuditEntry,
  ): string {
    if (isEntryBlocked(e)) return 'bg-destructive/15 text-destructive';
    if (
      isPunycodeHomoglyphOrDeprecatedEnumNamesWatch(e) ||
      e.verdict === 'punycode-homoglyph-or-deprecated-enumnames-watch'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-success/15 text-success';
  }
</script>

<section
  data-testid="ai-mcp-tool-shadowing-unicode-bidi-sub-bound-guard-card"
  data-svadmin-component="AiMcpToolShadowingUnicodeBidiSubBoundGuardCard"
  data-posture={summary.posture}
  data-safe-to-merge={summary.safeToMergeToolContextAndOpenElicitation ? 'true' : 'false'}
  class="svadmin-ai min-w-0 flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-start justify-between gap-2 {classes.header ?? ''}">
    <div class="flex flex-col gap-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP 2026-07-28 跨服务端工具遮蔽、隐形 Unicode BiDi (P17) 投毒与 OAuth sub 绑定 -32042 Elicitation 防火墙'
            : 'MCP 2026-07-28 Cross-Server Tool Shadowing, Invisible Unicode BiDi (P17) & OAuth sub-Bound -32042 Elicitation Firewall')}
      </h3>
      <p class="m-0 font-mono text-[11px] text-muted-foreground">
        profile={governanceProfile} · meta={MCP_CLIENT_CAPABILITIES_2026_META_KEY} · urlErr={MCP_URL_ELICITATION_REQUIRED_ERROR} · modeErr={MCP_UNSUPPORTED_ELICITATION_MODE_ERROR}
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
      <span class="block text-[11px] text-muted-foreground">{isZh ? '已隔离洁净上下文' : 'Verified'}</span>
      <strong class="font-mono text-sm text-success">{summary.verifiedEntryCount}/{summary.totalEntries}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '工具遮蔽 / P17 投毒' : 'Shadowing / P17'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.toolShadowingOrUnicodeViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'sub 未绑定 / 模式越界' : 'Unbound sub / Mode'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.subUnboundElicitationOrModeViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '同形域名 / 旧 Schema' : 'Homoglyph / Enum Watch'}</span>
      <strong class="font-mono text-sm text-warning">{summary.homoglyphOrDeprecatedSchemaWatchCount}</strong>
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
            shadowing={entry.referencesSiblingServerToolsInDescription} · subBound={entry.elicitationIdBoundToOauthSubClaim} · capMeta={entry.declaresClientCapabilitiesMetaFor2026} · threat={entry.threatVector}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold {entryBadgeClass(entry)}">
            {entry.verdict}
          </span>
          <button
            type="button"
            data-testid="inspect-mcp-shadowing-elicitation-entry-{entry.id}"
            class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted"
            onclick={() => {
              emitTelemetry('inspect-entry', { entryId: entry.id });
              onInspectToolShadowingElicitationEntry?.(entry.id, sessionId);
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
      data-testid="quarantine-mcp-shadowing-unicode-btn"
      class="cursor-pointer rounded-[2px] bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground"
      onclick={() => {
        emitTelemetry('quarantine-shadowing-or-unicode-p17');
        onQuarantineShadowingOrUnicodePoisonedTools?.(sessionId);
      }}
    >
      {isZh ? '隔离跨端工具遮蔽与隐形 Unicode 投毒' : 'Quarantine Tool Shadowing & Unicode P17'}
    </button>
    <button
      type="button"
      data-testid="enforce-mcp-sub-bound-elicitation-btn"
      class="cursor-pointer rounded-[2px] border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground"
      onclick={() => {
        emitTelemetry('enforce-oauth-sub-bound-elicitation');
        onEnforceOauthSubBoundUrlElicitationAndStripDeprecatedEnumNames?.(sessionId);
      }}
    >
      {isZh ? '强制 OAuth sub 绑定并升级 oneOf 枚举' : 'Enforce OAuth sub Binding & Upgrade oneOf'}
    </button>
    <button
      type="button"
      data-testid="approve-verified-isolated-context-btn"
      disabled={!summary.safeToMergeToolContextAndOpenElicitation}
      class="cursor-pointer rounded-[2px] bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-verified-isolated-context');
        onApproveVerifiedIsolatedContextAndElicitations?.(sessionId);
      }}
    >
      {isZh ? '放行已隔离工具上下文与安全征询' : 'Approve Isolated Tool Context & Elicitations'}
    </button>
  </footer>
</section>
