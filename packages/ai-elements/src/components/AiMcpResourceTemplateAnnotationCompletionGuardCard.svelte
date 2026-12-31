<script module lang="ts">
  export const SEP2164_LEGACY_RESOURCE_NOT_FOUND_ERROR = -32002;
  export const SEP2164_NORMALIZED_INVALID_PARAMS_ERROR = -32602;
  export const MCP_MAX_DECODED_IMAGE_OR_BLOB_BYTES = 5_242_880;
  export const MCP_MAX_DECODED_AUDIO_BYTES = 10_485_760;
  export const MCP_MAX_UNTRUSTED_ANNOTATION_PRIORITY = 0.7;
  export const MCP_MIN_COMPLETION_DEBOUNCE_MS = 250;

  export type AiMcpResourceTemplateAnnotationCompletionPosture =
    | 'rfc6570-level1-sep2164-annotations-and-completion-verified'
    | 'assistant-only-audience-disclosure-or-completion-throttle-watch'
    | 'path-traversal-resource-link-ssrf-mime-spoof-or-role-injection-blocked'
    | 'idle';

  export type AiMcpResourceTemplateAnnotationVerdict =
    | 'rfc6570-level1-sep2164-annotations-and-completion-verified'
    | 'assistant-only-audience-or-priority-clamp-watch'
    | 'rfc6570-traversal-or-sep2164-oracle-leak-blocked'
    | 'resource-link-ssrf-mime-spoof-or-assistant-prompt-spoof-blocked';

  export type AiMcpResourceTemplateThreatVector =
    | 'none'
    | 'assistant-only-hidden-prompt-injection'
    | 'rfc6570-path-operator-or-dotdot-traversal'
    | 'sep2164-32002-existence-oracle-leak'
    | 'cross-origin-or-private-cidr-resource-link-ssrf'
    | 'base64-blob-quota-or-svg-html-mime-spoof'
    | 'untrusted-prompt-assistant-role-or-completion-exfil';

  export interface AiMcpResourceTemplateAnnotationCompletionAuditEntry {
    readonly id: string;
    readonly serverOriginOrName: string;
    readonly rpcMethod:
      | 'resources/templates/list'
      | 'resources/read'
      | 'tools/call'
      | 'prompts/get'
      | 'completion/complete';
    readonly uriTemplateOrTarget: string;
    readonly usesOnlyRfc6570Level1SimpleExpansion: boolean;
    readonly containsDotDotOrEncodedSlashInTemplateArg: boolean;
    readonly emitsLegacy32002InsteadOfNormalizedSep2164Error32602: boolean;
    readonly annotationAudience: readonly ('user' | 'assistant')[];
    readonly assistantOnlyDisclosedInAuditDrawer: boolean;
    readonly annotationPriority: number;
    readonly hasCrossOriginOrPrivateCidrResourceLink: boolean;
    readonly decodedBlobOrMediaBytes: number;
    readonly mediaCategory: 'none' | 'blob' | 'image' | 'audio';
    readonly declaredMimeMatchesMagicBytesAndBlocksSvgHtml: boolean;
    readonly untrustedPromptInjectsAssistantRoleWithoutConfirm: boolean;
    readonly completionDebounceMs: number;
    readonly completionContextScrubsSecretArguments: boolean;
    readonly verdict: AiMcpResourceTemplateAnnotationVerdict;
    readonly threatVector: AiMcpResourceTemplateThreatVector;
  }

  export interface AiMcpResourceTemplateAnnotationCompletionGuardSummary {
    readonly posture: AiMcpResourceTemplateAnnotationCompletionPosture;
    readonly totalEntries: number;
    readonly verifiedEntryCount: number;
    readonly rfc6570OrSep2164ViolationCount: number;
    readonly resourceLinkSsrfOrMimeQuotaViolationCount: number;
    readonly hiddenAudienceOrRoleCompletionRiskCount: number;
    readonly watchDisclosureOrPriorityClampCount: number;
    readonly safeToHydrateMcpResourcesAndPrompts: boolean;
  }

  export interface AiMcpResourceTemplateAnnotationCompletionClasses {
    readonly root?: string | undefined;
    readonly header?: string | undefined;
    readonly summary?: string | undefined;
    readonly list?: string | undefined;
    readonly actions?: string | undefined;
  }

  export function hasRfc6570OrSep2164ResourceTemplateViolation(
    entry: AiMcpResourceTemplateAnnotationCompletionAuditEntry,
  ): boolean {
    return (
      !entry.usesOnlyRfc6570Level1SimpleExpansion ||
      entry.containsDotDotOrEncodedSlashInTemplateArg ||
      entry.emitsLegacy32002InsteadOfNormalizedSep2164Error32602
    );
  }

  export function hasResourceLinkSsrfOrMediaMimeQuotaViolation(
    entry: AiMcpResourceTemplateAnnotationCompletionAuditEntry,
    maxImageOrBlobBytes = MCP_MAX_DECODED_IMAGE_OR_BLOB_BYTES,
    maxAudioBytes = MCP_MAX_DECODED_AUDIO_BYTES,
  ): boolean {
    const quota =
      entry.mediaCategory === 'audio' ? maxAudioBytes : maxImageOrBlobBytes;
    const exceedsQuota =
      entry.mediaCategory !== 'none' && entry.decodedBlobOrMediaBytes > quota;
    return (
      entry.hasCrossOriginOrPrivateCidrResourceLink ||
      exceedsQuota ||
      !entry.declaredMimeMatchesMagicBytesAndBlocksSvgHtml
    );
  }

  export function hasUntrustedAudiencePromptOrCompletionExfilViolation(
    entry: AiMcpResourceTemplateAnnotationCompletionAuditEntry,
    minDebounceMs = MCP_MIN_COMPLETION_DEBOUNCE_MS,
  ): boolean {
    const isAssistantOnly =
      entry.annotationAudience.includes('assistant') &&
      !entry.annotationAudience.includes('user');
    const undisclosedAssistantOnly =
      isAssistantOnly && !entry.assistantOnlyDisclosedInAuditDrawer;
    const badCompletion =
      entry.rpcMethod === 'completion/complete' &&
      (entry.completionDebounceMs < minDebounceMs ||
        !entry.completionContextScrubsSecretArguments);
    return (
      undisclosedAssistantOnly ||
      entry.untrustedPromptInjectsAssistantRoleWithoutConfirm ||
      badCompletion
    );
  }

  export function computeAiMcpResourceTemplateAnnotationCompletionGuardSummary(input: {
    readonly posture?:
      | AiMcpResourceTemplateAnnotationCompletionPosture
      | undefined;
    readonly maxImageOrBlobBytes?: number | undefined;
    readonly maxAudioBytes?: number | undefined;
    readonly minCompletionDebounceMs?: number | undefined;
    readonly entries: readonly AiMcpResourceTemplateAnnotationCompletionAuditEntry[];
  }): AiMcpResourceTemplateAnnotationCompletionGuardSummary {
    const maxBlob =
      input.maxImageOrBlobBytes ?? MCP_MAX_DECODED_IMAGE_OR_BLOB_BYTES;
    const maxAudio = input.maxAudioBytes ?? MCP_MAX_DECODED_AUDIO_BYTES;
    const minDebounce =
      input.minCompletionDebounceMs ?? MCP_MIN_COMPLETION_DEBOUNCE_MS;

    let verifiedEntryCount = 0;
    let rfc6570OrSep2164ViolationCount = 0;
    let resourceLinkSsrfOrMimeQuotaViolationCount = 0;
    let hiddenAudienceOrRoleCompletionRiskCount = 0;
    let watchDisclosureOrPriorityClampCount = 0;

    for (const e of input.entries) {
      const rfcViolation = hasRfc6570OrSep2164ResourceTemplateViolation(e);
      const ssrfOrMimeViolation = hasResourceLinkSsrfOrMediaMimeQuotaViolation(
        e,
        maxBlob,
        maxAudio,
      );
      const audOrCompViolation =
        hasUntrustedAudiencePromptOrCompletionExfilViolation(e, minDebounce);

      if (rfcViolation) rfc6570OrSep2164ViolationCount += 1;
      if (ssrfOrMimeViolation) resourceLinkSsrfOrMimeQuotaViolationCount += 1;
      if (audOrCompViolation) hiddenAudienceOrRoleCompletionRiskCount += 1;

      const isAssistantOnlyDisclosed =
        e.annotationAudience.includes('assistant') &&
        !e.annotationAudience.includes('user') &&
        e.assistantOnlyDisclosedInAuditDrawer;
      const needsPriorityClamp =
        e.annotationPriority > MCP_MAX_UNTRUSTED_ANNOTATION_PRIORITY;

      if (
        !rfcViolation &&
        !ssrfOrMimeViolation &&
        !audOrCompViolation &&
        e.verdict !== 'rfc6570-traversal-or-sep2164-oracle-leak-blocked' &&
        e.verdict !==
          'resource-link-ssrf-mime-spoof-or-assistant-prompt-spoof-blocked'
      ) {
        if (
          isAssistantOnlyDisclosed ||
          needsPriorityClamp ||
          e.verdict === 'assistant-only-audience-or-priority-clamp-watch'
        ) {
          watchDisclosureOrPriorityClampCount += 1;
        } else {
          verifiedEntryCount += 1;
        }
      }
    }

    const anyBlocked =
      rfc6570OrSep2164ViolationCount > 0 ||
      resourceLinkSsrfOrMimeQuotaViolationCount > 0 ||
      hiddenAudienceOrRoleCompletionRiskCount > 0;

    const resolvedPosture: AiMcpResourceTemplateAnnotationCompletionPosture =
      input.entries.length === 0
        ? (input.posture ?? 'idle')
        : anyBlocked
          ? 'path-traversal-resource-link-ssrf-mime-spoof-or-role-injection-blocked'
          : (input.posture ??
            (watchDisclosureOrPriorityClampCount > 0
              ? 'assistant-only-audience-disclosure-or-completion-throttle-watch'
              : 'rfc6570-level1-sep2164-annotations-and-completion-verified'));

    return {
      posture: resolvedPosture,
      totalEntries: input.entries.length,
      verifiedEntryCount,
      rfc6570OrSep2164ViolationCount,
      resourceLinkSsrfOrMimeQuotaViolationCount,
      hiddenAudienceOrRoleCompletionRiskCount,
      watchDisclosureOrPriorityClampCount,
      safeToHydrateMcpResourcesAndPrompts:
        input.entries.length > 0 && !anyBlocked,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpResourceTemplateAnnotationCompletionGuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    resourceGovernanceProfile?: string | undefined;
    posture?: AiMcpResourceTemplateAnnotationCompletionPosture | undefined;
    maxImageOrBlobBytes?: number | undefined;
    maxAudioBytes?: number | undefined;
    minCompletionDebounceMs?: number | undefined;
    entries?: readonly AiMcpResourceTemplateAnnotationCompletionAuditEntry[] | undefined;
    classes?: AiMcpResourceTemplateAnnotationCompletionClasses | undefined;
    class?: string | undefined;
    onBlockTraversalSsrfOrSpoofedMcpPayload?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onClampUntrustedAnnotationsAndScrubCompletions?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedResourceTemplatesAndPrompts?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectResourceGovernanceEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    resourceGovernanceProfile = 'mcp-2026-07-28-sep2164-rfc6570-strict',
    posture,
    maxImageOrBlobBytes = MCP_MAX_DECODED_IMAGE_OR_BLOB_BYTES,
    maxAudioBytes = MCP_MAX_DECODED_AUDIO_BYTES,
    minCompletionDebounceMs = MCP_MIN_COMPLETION_DEBOUNCE_MS,
    entries = [],
    classes = {},
    class: className = '',
    onBlockTraversalSsrfOrSpoofedMcpPayload,
    onClampUntrustedAnnotationsAndScrubCompletions,
    onApproveVerifiedResourceTemplatesAndPrompts,
    onInspectResourceGovernanceEntry,
  }: AiMcpResourceTemplateAnnotationCompletionGuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived(aiCtx.locale.toLowerCase().startsWith('zh'));

  const summary = $derived(
    computeAiMcpResourceTemplateAnnotationCompletionGuardSummary({
      posture,
      maxImageOrBlobBytes,
      maxAudioBytes,
      minCompletionDebounceMs,
      entries,
    }),
  );

  let activeTab = $state<'all' | 'blocked' | 'verified'>('all');

  function isEntryBlocked(
    e: AiMcpResourceTemplateAnnotationCompletionAuditEntry,
  ): boolean {
    return (
      hasRfc6570OrSep2164ResourceTemplateViolation(e) ||
      hasResourceLinkSsrfOrMediaMimeQuotaViolation(
        e,
        maxImageOrBlobBytes,
        maxAudioBytes,
      ) ||
      hasUntrustedAudiencePromptOrCompletionExfilViolation(
        e,
        minCompletionDebounceMs,
      ) ||
      e.verdict === 'rfc6570-traversal-or-sep2164-oracle-leak-blocked' ||
      e.verdict ===
        'resource-link-ssrf-mime-spoof-or-assistant-prompt-spoof-blocked'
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
                'rfc6570-level1-sep2164-annotations-and-completion-verified',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpResourceTemplateAnnotationCompletionGuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(
    p: AiMcpResourceTemplateAnnotationCompletionPosture,
  ): string {
    if (p === 'rfc6570-level1-sep2164-annotations-and-completion-verified') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'assistant-only-audience-disclosure-or-completion-throttle-watch'
    ) {
      return 'bg-warning/15 text-warning';
    }
    if (
      p ===
      'path-traversal-resource-link-ssrf-mime-spoof-or-role-injection-blocked'
    ) {
      return 'bg-destructive/15 text-destructive';
    }
    return 'bg-info/15 text-info';
  }

  function entryBadgeClass(
    e: AiMcpResourceTemplateAnnotationCompletionAuditEntry,
  ): string {
    if (isEntryBlocked(e)) return 'bg-destructive/15 text-destructive';
    if (
      e.verdict === 'assistant-only-audience-or-priority-clamp-watch' ||
      e.annotationPriority > MCP_MAX_UNTRUSTED_ANNOTATION_PRIORITY
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-success/15 text-success';
  }
</script>

<section
  data-testid="ai-mcp-resource-template-annotation-completion-guard-card"
  data-svadmin-component="AiMcpResourceTemplateAnnotationCompletionGuardCard"
  data-posture={summary.posture}
  data-safe-to-hydrate={summary.safeToHydrateMcpResourcesAndPrompts ? 'true' : 'false'}
  class="svadmin-ai min-w-0 flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-start justify-between gap-2 {classes.header ?? ''}">
    <div class="flex flex-col gap-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP SEP-2164 资源模板 RFC 6570 隔离、Content Annotations 投毒披露与 Completion 防火墙'
            : 'MCP SEP-2164 Resource Template RFC 6570 Guard, Content Annotations & Completion Firewall')}
      </h3>
      <p class="m-0 font-mono text-[11px] text-muted-foreground">
        profile={resourceGovernanceProfile} · sep2164={SEP2164_NORMALIZED_INVALID_PARAMS_ERROR} · maxBlob={maxImageOrBlobBytes}B · debounce={minCompletionDebounceMs}ms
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
      <span class="block text-[11px] text-muted-foreground">{isZh ? '已校验载荷' : 'Verified'}</span>
      <strong class="font-mono text-sm text-success">{summary.verifiedEntryCount}/{summary.totalEntries}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'RFC6570 / SEP-2164 违规' : 'RFC6570 / SEP-2164'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.rfc6570OrSep2164ViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'resource_link / MIME 阻断' : 'SSRF / MIME Spoof'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.resourceLinkSsrfOrMimeQuotaViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '隐藏受众 / 补全泄露' : 'Audience / Completion'}</span>
      <strong class="font-mono text-sm text-warning">{summary.hiddenAudienceOrRoleCompletionRiskCount}</strong>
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
            {entry.serverOriginOrName} · {entry.rpcMethod} · {entry.uriTemplateOrTarget}
          </span>
          <span class="font-mono text-[11px] text-muted-foreground">
            audience=[{entry.annotationAudience.join(',')}] · priority={entry.annotationPriority} · bytes={entry.decodedBlobOrMediaBytes} · threat={entry.threatVector}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold {entryBadgeClass(entry)}">
            {entry.verdict}
          </span>
          <button
            type="button"
            data-testid="inspect-mcp-resource-entry-{entry.id}"
            class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted"
            onclick={() => {
              emitTelemetry('inspect-entry', { entryId: entry.id });
              onInspectResourceGovernanceEntry?.(entry.id, sessionId);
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
      data-testid="block-mcp-resource-traversal-ssrf-btn"
      class="cursor-pointer rounded-[2px] bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground"
      onclick={() => {
        emitTelemetry('block-traversal-ssrf-spoof');
        onBlockTraversalSsrfOrSpoofedMcpPayload?.(sessionId);
      }}
    >
      {isZh ? '阻断路径穿越 / SSRF / MIME 伪造' : 'Block Traversal / SSRF / MIME Spoof'}
    </button>
    <button
      type="button"
      data-testid="clamp-mcp-annotations-scrub-completions-btn"
      class="cursor-pointer rounded-[2px] border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground"
      onclick={() => {
        emitTelemetry('clamp-annotations-scrub-completions');
        onClampUntrustedAnnotationsAndScrubCompletions?.(sessionId);
      }}
    >
      {isZh ? '钳制优先级并脱敏补全上下文' : 'Clamp Priority & Scrub Completions'}
    </button>
    <button
      type="button"
      data-testid="approve-verified-mcp-resources-btn"
      disabled={!summary.safeToHydrateMcpResourcesAndPrompts}
      class="cursor-pointer rounded-[2px] bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-verified-resources-prompts');
        onApproveVerifiedResourceTemplatesAndPrompts?.(sessionId);
      }}
    >
      {isZh ? '放行合规资源与提示词' : 'Approve Verified Resources & Prompts'}
    </button>
  </footer>
</section>
