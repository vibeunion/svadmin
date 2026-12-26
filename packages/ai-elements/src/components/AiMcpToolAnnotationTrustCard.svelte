<script module lang="ts">
  export type AiMcpToolAnnotationTrustSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'tools'
    | 'actions';

  export type AiMcpClaimedAnnotationProfile =
    | 'readonly-idempotent-closed'
    | 'mutating-bounded-closed'
    | 'openworld-network-egress'
    | 'destructive-external-write';

  export type AiMcpToolTrustVerdict =
    | 'digest-and-annotations-verified'
    | 'deceptive-readonly-hint-overridden'
    | 'schema-rugpull-list-changed-blocked'
    | 'description-prompt-injection-quarantined';

  export type AiMcpToolAnnotationTrustPosture =
    | 'annotations-pinned-and-verified'
    | 'untrusted-hints-host-overridden'
    | 'rugpull-or-description-injection-blocked'
    | 'auditing-tool-schemas';

  export interface AiMcpToolTrustRecordItem {
    readonly id: string;
    readonly serverName: string;
    readonly toolName: string;
    readonly claimedProfile: AiMcpClaimedAnnotationProfile;
    readonly schemaSha256Short: string;
    readonly listChangedMutations: number;
    readonly verdict: AiMcpToolTrustVerdict;
  }

  export interface AiMcpToolAnnotationTrustSummaryInput {
    readonly posture: AiMcpToolAnnotationTrustPosture;
    readonly maxAllowedListChangedMutations?: number | undefined;
    readonly tools?: readonly AiMcpToolTrustRecordItem[] | undefined;
  }

  export interface AiMcpToolAnnotationTrustSummary {
    readonly posture: AiMcpToolAnnotationTrustPosture;
    readonly toolCount: number;
    readonly verifiedToolCount: number;
    readonly rugPullOrInjectionBlockedCount: number;
    readonly deceptiveReadOnlyOverriddenCount: number;
    readonly excessListChangedCount: number;
    readonly safeForUnattendedDispatch: boolean;
  }

  export function computeAiMcpToolAnnotationTrustSummary(
    input: AiMcpToolAnnotationTrustSummaryInput,
  ): AiMcpToolAnnotationTrustSummary {
    const tools = input.tools ?? [];
    const maxMut = Math.max(0, input.maxAllowedListChangedMutations ?? 0);

    let verifiedToolCount = 0;
    let rugPullOrInjectionBlockedCount = 0;
    let deceptiveReadOnlyOverriddenCount = 0;
    let excessListChangedCount = 0;

    for (const t of tools) {
      if (t.listChangedMutations > maxMut) excessListChangedCount += 1;
      if (t.verdict === 'digest-and-annotations-verified') {
        verifiedToolCount += 1;
      } else if (t.verdict === 'deceptive-readonly-hint-overridden') {
        deceptiveReadOnlyOverriddenCount += 1;
      } else {
        rugPullOrInjectionBlockedCount += 1;
      }
    }

    return {
      posture: input.posture,
      toolCount: tools.length,
      verifiedToolCount,
      rugPullOrInjectionBlockedCount,
      deceptiveReadOnlyOverriddenCount,
      excessListChangedCount,
      safeForUnattendedDispatch:
        rugPullOrInjectionBlockedCount === 0 &&
        deceptiveReadOnlyOverriddenCount === 0 &&
        excessListChangedCount === 0 &&
        input.posture !== 'rugpull-or-description-injection-blocked' &&
        input.posture !== 'auditing-tool-schemas',
    };
  }

  export interface AiMcpToolAnnotationTrustCardProps {
    sessionId?: string | undefined;
    title: string;
    trustPolicyProfile?: string | undefined;
    posture: AiMcpToolAnnotationTrustPosture;
    maxAllowedListChangedMutations?: number | undefined;
    tools?: readonly AiMcpToolTrustRecordItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onPinVerifiedToolDigests?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onQuarantineRugPulledTools?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onEnforceHostSideAnnotations?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectToolTrustRecord?:
      | ((toolRecordId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpToolAnnotationTrustSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpToolAnnotationTrustSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    FileKey2,
    Lock,
    ShieldAlert,
    ShieldCheck,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import {
    resolveAISemanticContext,
    useAIProviderContext,
  } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    sessionId,
    title,
    trustPolicyProfile = 'mcp-2025-11-25-untrusted-annotations-sha256-lock',
    posture,
    maxAllowedListChangedMutations = 0,
    tools = [],
    collapsible = true,
    defaultExpanded = true,
    onPinVerifiedToolDigests,
    onQuarantineRugPulledTools,
    onEnforceHostSideAnnotations,
    onInspectToolTrustRecord,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpToolAnnotationTrustCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpToolAnnotationTrustSlot>(
      aiContext,
      'AiMcpToolAnnotationTrustCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let toolFilter = $state<'all' | 'blocked' | 'overridden' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpToolAnnotationTrustSummary({
      posture,
      maxAllowedListChangedMutations,
      tools,
    }),
  );

  const visibleTools = $derived(
    toolFilter === 'all'
      ? tools
      : toolFilter === 'blocked'
        ? tools.filter(
            (t) =>
              t.verdict === 'schema-rugpull-list-changed-blocked' ||
              t.verdict === 'description-prompt-injection-quarantined',
          )
        : toolFilter === 'overridden'
          ? tools.filter(
              (t) => t.verdict === 'deceptive-readonly-hint-overridden',
            )
          : tools.filter(
              (t) => t.verdict === 'digest-and-annotations-verified',
            ),
  );

  function postureBadgeClass(p: AiMcpToolAnnotationTrustPosture): string {
    if (p === 'annotations-pinned-and-verified') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'untrusted-hints-host-overridden' ||
      p === 'auditing-tool-schemas'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpToolAnnotationTrustPosture): string {
    if (!isZh) return p;
    if (p === 'annotations-pinned-and-verified') return '工具注解与摘要已锁定';
    if (p === 'untrusted-hints-host-overridden') return '不可信只读声明已覆写';
    if (p === 'auditing-tool-schemas') return '工具模式摘要审计中';
    return '工具篡改 / 描述注入已阻断';
  }

  function verdictBadgeClass(v: AiMcpToolTrustVerdict): string {
    if (v === 'digest-and-annotations-verified') {
      return 'bg-success/15 text-success';
    }
    if (v === 'deceptive-readonly-hint-overridden') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function handlePinDigests(): void {
    onPinVerifiedToolDigests?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpToolAnnotationTrustCard',
      value: 'mcp_tool_annotations_pin_digests',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleQuarantine(): void {
    onQuarantineRugPulledTools?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpToolAnnotationTrustCard',
      value: 'mcp_tool_annotations_quarantine_rugpull',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleEnforceHost(): void {
    onEnforceHostSideAnnotations?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpToolAnnotationTrustCard',
      value: 'mcp_tool_annotations_enforce_host_policy',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(toolRecordId: string): void {
    onInspectToolTrustRecord?.(toolRecordId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpToolAnnotationTrustCard',
      value: `mcp_tool_annotations_inspect:${toolRecordId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="mcp-tool-annotation-trust-card"
  data-posture={posture}
  data-dispatch-safe={summary.safeForUnattendedDispatch ? 'true' : 'false'}
  data-testid="ai-mcp-tool-annotation-trust-card"
  class={cn(
    'flex flex-col gap-3 rounded-[2px] border border-border bg-card p-4 text-card-foreground',
    semantic.classes.root,
    className,
  )}
  style={style ?? semantic.styles.root}
>
  <header
    class={cn(
      'flex flex-wrap items-center justify-between gap-2',
      semantic.classes.header,
    )}
    style={semantic.styles.header}
  >
    <div class="flex min-w-0 items-center gap-2">
      <FileKey2 class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {trustPolicyProfile} · verified {summary.verifiedToolCount}/{summary.toolCount} · mutCap {maxAllowedListChangedMutations}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-annotations-posture-badge"
        class={cn(
          'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
          postureBadgeClass(posture),
        )}
      >
        {postureLabel(posture)}
      </span>

      {#if collapsible}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={isZh ? '折叠或展开 MCP 工具注解信任记录' : 'Toggle MCP tool annotation trust records'}
          data-testid="mcp-annotations-collapse-toggle"
          class="inline-flex size-7 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-muted/40 text-muted-foreground transition-colors hover:text-foreground"
          onclick={() => (expanded = !expanded)}
        >
          <ChevronDown
            class={cn(
              'size-3.5 transition-transform',
              !expanded && '-rotate-90',
            )}
            aria-hidden="true"
          />
        </button>
      {/if}
    </div>
  </header>

  <div
    data-testid="mcp-annotations-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '摘要已验证工具' : 'Verified Tools'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-annotations-verified-count"
      >
        {summary.verifiedToolCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '篡改 / 注入阻断' : 'Rug-Pull / Injection Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.rugPullOrInjectionBlockedCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-annotations-blocked-count"
      >
        {summary.rugPullOrInjectionBlockedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '伪只读声明覆写' : 'Deceptive ReadOnly Overridden'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.deceptiveReadOnlyOverriddenCount > 0
            ? 'text-warning'
            : 'text-success',
        )}
        data-testid="mcp-annotations-overridden-count"
      >
        {summary.deceptiveReadOnlyOverriddenCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '超限热变更次数' : 'Excess list_changed'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.excessListChangedCount > 0
            ? 'text-destructive'
            : 'text-foreground',
        )}
        data-testid="mcp-annotations-listchanged-count"
      >
        {summary.excessListChangedCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.tools)}
      style={semantic.styles.tools}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'overridden', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={toolFilter === tab}
            data-testid="mcp-annotations-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              toolFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (toolFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleTools as t (t.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-annotations-item-{t.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(t.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {t.serverName} :: {t.toolName}
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(t.verdict),
                  )}
                >
                  {t.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                claimed={t.claimedProfile} · sha256={t.schemaSha256Short} · listChanged={t.listChangedMutations}
              </span>
            </button>
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  <footer
    class={cn(
      'flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5',
      semantic.classes.actions,
    )}
    style={semantic.styles.actions}
  >
    {#if onPinVerifiedToolDigests}
      <button
        type="button"
        data-testid="mcp-annotations-pin-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handlePinDigests}
      >
        <Lock class="size-3.5" aria-hidden="true" />
        {isZh ? '锁定已验证摘要' : 'Pin Verified Digests'}
      </button>
    {/if}

    {#if onQuarantineRugPulledTools}
      <button
        type="button"
        data-testid="mcp-annotations-quarantine-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleQuarantine}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '隔离篡改与注入工具' : 'Quarantine Rug-Pulled Tools'}
      </button>
    {/if}

    {#if onEnforceHostSideAnnotations}
      <button
        type="button"
        data-testid="mcp-annotations-enforce-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleEnforceHost}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '强制宿主侧注解策略' : 'Enforce Host Annotations'}
      </button>
    {/if}
  </footer>
</section>
