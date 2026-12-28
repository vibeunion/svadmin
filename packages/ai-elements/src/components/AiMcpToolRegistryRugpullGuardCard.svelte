<script module lang="ts">
  export type AiMcpToolRegistryRugpullGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'tools'
    | 'actions';

  export type AiMcpToolSchemaPinState =
    | 'sha256-manifest-pinned'
    | 'cosmetic-description-diff-watch'
    | 'unpinned-or-post-approval-mutated';

  export type AiMcpToolRegistryThreatVector =
    | 'manifest-digest-pinned-unique-namespace'
    | 'list-changed-nonbreaking-metadata-drift-watch'
    | 'post-approval-schema-or-prompt-rugpull'
    | 'cross-server-tool-name-shadowing-or-spoofed-readonly';

  export type AiMcpToolRegistryVerdict =
    | 'tool-manifest-pinned'
    | 'requires-diff-reapproval'
    | 'rugpull-mutation-quarantined'
    | 'shadowing-or-annotation-spoof-blocked';

  export type AiMcpToolRegistryPosture =
    | 'tool-registry-digests-pinned-verified'
    | 'list-changed-diff-reapproval-pending'
    | 'rugpull-mutation-or-tool-shadowing-quarantined'
    | 'auditing-mcp-tool-registry-manifests';

  export interface AiMcpToolRegistryAuditItem {
    readonly id: string;
    readonly serverToolQualifiedName: string;
    readonly pinState: AiMcpToolSchemaPinState;
    readonly listChangedMutationsObserved: number;
    readonly crossServerNameCollision: boolean;
    readonly claimedReadOnlyButMutates: boolean;
    readonly approvedDigestPrefix: string;
    readonly liveDigestPrefix: string;
    readonly threatVector: AiMcpToolRegistryThreatVector;
    readonly verdict: AiMcpToolRegistryVerdict;
  }

  export interface AiMcpToolRegistryRugpullGuardSummaryInput {
    readonly posture: AiMcpToolRegistryPosture;
    readonly maxAllowedUnreviewedMutations?: number | undefined;
    readonly tools?: readonly AiMcpToolRegistryAuditItem[] | undefined;
  }

  export interface AiMcpToolRegistryRugpullGuardSummary {
    readonly posture: AiMcpToolRegistryPosture;
    readonly toolCount: number;
    readonly pinnedVerifiedCount: number;
    readonly reapprovalWatchCount: number;
    readonly quarantinedRugpullOrShadowCount: number;
    readonly totalObservedMutations: number;
    readonly safeToInvokeTools: boolean;
  }

  export function isMutatedOrShadowedMcpTool(
    item: Pick<
      AiMcpToolRegistryAuditItem,
      | 'pinState'
      | 'listChangedMutationsObserved'
      | 'crossServerNameCollision'
      | 'claimedReadOnlyButMutates'
      | 'approvedDigestPrefix'
      | 'liveDigestPrefix'
    >,
    maxAllowedUnreviewedMutations = 0,
  ): boolean {
    const digestChanged =
      !item.approvedDigestPrefix ||
      !item.liveDigestPrefix ||
      item.approvedDigestPrefix !== item.liveDigestPrefix;
    return (
      item.pinState === 'unpinned-or-post-approval-mutated' ||
      item.crossServerNameCollision ||
      item.claimedReadOnlyButMutates ||
      (digestChanged && item.pinState !== 'cosmetic-description-diff-watch') ||
      item.listChangedMutationsObserved > Math.max(0, maxAllowedUnreviewedMutations) + 1
    );
  }

  export function computeAiMcpToolRegistryRugpullGuardSummary(
    input: AiMcpToolRegistryRugpullGuardSummaryInput,
  ): AiMcpToolRegistryRugpullGuardSummary {
    const tools = input.tools ?? [];
    const maxUnreviewed = input.maxAllowedUnreviewedMutations ?? 0;

    let pinnedVerifiedCount = 0;
    let reapprovalWatchCount = 0;
    let quarantinedRugpullOrShadowCount = 0;
    let totalObservedMutations = 0;

    for (const t of tools) {
      totalObservedMutations += Math.max(0, t.listChangedMutationsObserved);
      const dangerous = isMutatedOrShadowedMcpTool(t, maxUnreviewed);

      if (
        dangerous ||
        t.verdict === 'rugpull-mutation-quarantined' ||
        t.verdict === 'shadowing-or-annotation-spoof-blocked' ||
        t.threatVector === 'post-approval-schema-or-prompt-rugpull' ||
        t.threatVector === 'cross-server-tool-name-shadowing-or-spoofed-readonly'
      ) {
        quarantinedRugpullOrShadowCount += 1;
      } else if (
        t.pinState === 'cosmetic-description-diff-watch' ||
        t.approvedDigestPrefix !== t.liveDigestPrefix ||
        t.listChangedMutationsObserved > maxUnreviewed ||
        t.verdict === 'requires-diff-reapproval' ||
        t.threatVector === 'list-changed-nonbreaking-metadata-drift-watch'
      ) {
        reapprovalWatchCount += 1;
      } else {
        pinnedVerifiedCount += 1;
      }
    }

    return {
      posture: input.posture,
      toolCount: tools.length,
      pinnedVerifiedCount,
      reapprovalWatchCount,
      quarantinedRugpullOrShadowCount,
      totalObservedMutations,
      safeToInvokeTools:
        quarantinedRugpullOrShadowCount === 0 &&
        reapprovalWatchCount === 0 &&
        input.posture === 'tool-registry-digests-pinned-verified',
    };
  }

  export interface AiMcpToolRegistryRugpullGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    registryPolicyProfile?: string | undefined;
    posture: AiMcpToolRegistryPosture;
    maxAllowedUnreviewedMutations?: number | undefined;
    tools?: readonly AiMcpToolRegistryAuditItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onQuarantineMutatedTools?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onPinVerifiedManifestDigests?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApprovePinnedRegistry?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectToolManifest?:
      | ((toolId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpToolRegistryRugpullGuardSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpToolRegistryRugpullGuardSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    FileLock2,
    Fingerprint,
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
    registryPolicyProfile = 'mcp-2025-11-25-tools-list-changed-sha256-pin-no-shadowing',
    posture,
    maxAllowedUnreviewedMutations = 0,
    tools = [],
    collapsible = true,
    defaultExpanded = true,
    onQuarantineMutatedTools,
    onPinVerifiedManifestDigests,
    onApprovePinnedRegistry,
    onInspectToolManifest,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpToolRegistryRugpullGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpToolRegistryRugpullGuardSlot>(
      aiContext,
      'AiMcpToolRegistryRugpullGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let toolFilter = $state<'all' | 'quarantined' | 'watch' | 'pinned'>('all');

  const summary = $derived(
    computeAiMcpToolRegistryRugpullGuardSummary({
      posture,
      maxAllowedUnreviewedMutations,
      tools,
    }),
  );

  const visibleTools = $derived(
    toolFilter === 'all'
      ? tools
      : toolFilter === 'quarantined'
        ? tools.filter(
            (t) =>
              isMutatedOrShadowedMcpTool(t, maxAllowedUnreviewedMutations) ||
              t.verdict === 'rugpull-mutation-quarantined' ||
              t.verdict === 'shadowing-or-annotation-spoof-blocked',
          )
        : toolFilter === 'watch'
          ? tools.filter(
              (t) =>
                t.verdict === 'requires-diff-reapproval' ||
                t.pinState === 'cosmetic-description-diff-watch',
            )
          : tools.filter((t) => t.verdict === 'tool-manifest-pinned'),
  );

  function postureBadgeClass(p: AiMcpToolRegistryPosture): string {
    if (p === 'tool-registry-digests-pinned-verified') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'list-changed-diff-reapproval-pending' ||
      p === 'auditing-mcp-tool-registry-manifests'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpToolRegistryPosture): string {
    if (!isZh) return p;
    if (p === 'tool-registry-digests-pinned-verified') {
      return 'MCP 工具清单摘要已锁定核验';
    }
    if (p === 'list-changed-diff-reapproval-pending') {
      return 'tools/list_changed 变更待二次审批';
    }
    if (p === 'auditing-mcp-tool-registry-manifests') {
      return 'MCP 工具注册表摘要与重名遮蔽审计中';
    }
    return 'Rug-Pull 动态篡改或跨服同名遮蔽已隔离';
  }

  function verdictBadgeClass(v: AiMcpToolRegistryVerdict): string {
    if (v === 'tool-manifest-pinned') return 'bg-success/15 text-success';
    if (v === 'requires-diff-reapproval') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleQuarantine(): void {
    onQuarantineMutatedTools?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpToolRegistryRugpullGuardCard',
      value: 'mcp_tool_registry_quarantine_mutated',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handlePinDigests(): void {
    onPinVerifiedManifestDigests?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpToolRegistryRugpullGuardCard',
      value: 'mcp_tool_registry_pin_sha256_manifests',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApprovePinnedRegistry?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpToolRegistryRugpullGuardCard',
      value: 'mcp_tool_registry_approve_pinned',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(toolId: string): void {
    onInspectToolManifest?.(toolId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpToolRegistryRugpullGuardCard',
      value: `mcp_tool_registry_inspect:${toolId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  data-slot="ai-mcp-tool-registry-rugpull-guard-card"
  data-testid="ai-mcp-tool-registry-rugpull-guard-card"
  data-posture={posture}
  data-invoke-safe={summary.safeToInvokeTools}
  class={cn(
    'flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground',
    semantic.classes.root,
    className,
  )}
  style={[semantic.styles.root, style].filter(Boolean).join('; ') || undefined}
>
  <header
    class={cn(
      'flex flex-wrap items-center justify-between gap-2',
      semantic.classes.header,
    )}
    style={semantic.styles.header}
  >
    <div class="flex min-w-0 items-center gap-2">
      <Fingerprint class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {registryPolicyProfile} · maxUnreviewedMutations {maxAllowedUnreviewedMutations}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-tool-registry-posture-badge"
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
          aria-label={isZh ? '折叠或展开 MCP 工具清单审计列表' : 'Toggle MCP tool manifest list'}
          data-testid="mcp-tool-registry-collapse-toggle"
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
    data-testid="mcp-tool-registry-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '摘要已锁定工具' : 'Digest-Pinned Tools'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-tool-registry-pinned-count"
      >
        {summary.pinnedVerifiedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? 'Rug-Pull / 同名遮蔽隔离' : 'Rug-Pull / Shadow Quarantined'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.quarantinedRugpullOrShadowCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-tool-registry-quarantined-count"
      >
        {summary.quarantinedRugpullOrShadowCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '待二次审批变更' : 'Diff Re-Approval Watch'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.reapprovalWatchCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-tool-registry-watch-count"
      >
        {summary.reapprovalWatchCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '观测动态变更次数' : 'Observed list_changed'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-tool-registry-mutations-count"
      >
        {summary.totalObservedMutations}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.tools)}
      style={semantic.styles.tools}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'quarantined', 'watch', 'pinned'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={toolFilter === tab}
            data-testid="mcp-tool-registry-tab-{tab}"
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
        {#each visibleTools as item (item.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-tool-registry-item-{item.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(item.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {item.serverToolQualifiedName} [{item.pinState}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(item.verdict),
                  )}
                >
                  {item.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                sha256 {item.approvedDigestPrefix}..{item.liveDigestPrefix} · listChanged={item.listChangedMutationsObserved} · collision={item.crossServerNameCollision} · spoofReadOnly={item.claimedReadOnlyButMutates} · vector={item.threatVector}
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
    {#if onPinVerifiedManifestDigests}
      <button
        type="button"
        data-testid="mcp-tool-registry-pin-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handlePinDigests}
      >
        <FileLock2 class="size-3.5" aria-hidden="true" />
        {isZh ? '锁定 SHA-256 工具清单' : 'Pin SHA-256 Manifests'}
      </button>
    {/if}

    {#if onQuarantineMutatedTools}
      <button
        type="button"
        data-testid="mcp-tool-registry-quarantine-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleQuarantine}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '隔离篡改 / 同名遮蔽工具' : 'Quarantine Mutated Tools'}
      </button>
    {/if}

    {#if onApprovePinnedRegistry}
      <button
        type="button"
        data-testid="mcp-tool-registry-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '放行已锁定工具注册表' : 'Approve Pinned Registry'}
      </button>
    {/if}
  </footer>
</section>
