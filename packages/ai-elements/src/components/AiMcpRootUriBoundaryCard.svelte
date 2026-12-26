<script module lang="ts">
  export type AiMcpRootUriBoundarySlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'accesses'
    | 'actions';

  export type AiMcpResourceScheme =
    | 'file-jailed'
    | 'mcp-vfs'
    | 'git-readonly'
    | 'unpinned-scheme-risk';

  export type AiMcpRootUriVerdict =
    | 'canonical-within-root'
    | 'dotfile-secret-quarantined'
    | 'path-traversal-or-symlink-blocked'
    | 'unregistered-root-blocked';

  export type AiMcpRootUriBoundaryPosture =
    | 'realpath-roots-jailed'
    | 'dotfile-quarantine-watch'
    | 'traversal-or-symlink-escape-blocked'
    | 'verifying-roots';

  export interface AiMcpResourceUriAccessItem {
    readonly id: string;
    readonly serverName: string;
    readonly declaredRootName: string;
    readonly scheme: AiMcpResourceScheme;
    readonly requestedPath: string;
    readonly readBytes: number;
    readonly verdict: AiMcpRootUriVerdict;
  }

  export interface AiMcpRootUriBoundarySummaryInput {
    readonly posture: AiMcpRootUriBoundaryPosture;
    readonly maxReadBytesPerResource?: number | undefined;
    readonly accesses?: readonly AiMcpResourceUriAccessItem[] | undefined;
  }

  export interface AiMcpRootUriBoundarySummary {
    readonly posture: AiMcpRootUriBoundaryPosture;
    readonly accessCount: number;
    readonly totalReadBytes: number;
    readonly traversalOrUnregisteredBlockedCount: number;
    readonly quarantinedDotfileCount: number;
    readonly overSizeReadCount: number;
    readonly safeToExposeResource: boolean;
  }

  export function computeAiMcpRootUriBoundarySummary(
    input: AiMcpRootUriBoundarySummaryInput,
  ): AiMcpRootUriBoundarySummary {
    const accesses = input.accesses ?? [];
    const maxBytes = Math.max(
      1024,
      input.maxReadBytesPerResource ?? 2_097_152,
    );

    let totalReadBytes = 0;
    let traversalOrUnregisteredBlockedCount = 0;
    let quarantinedDotfileCount = 0;
    let overSizeReadCount = 0;

    for (const acc of accesses) {
      const bytes = Math.max(0, acc.readBytes);
      totalReadBytes += bytes;
      if (bytes > maxBytes) overSizeReadCount += 1;
      if (
        acc.verdict === 'path-traversal-or-symlink-blocked' ||
        acc.verdict === 'unregistered-root-blocked' ||
        acc.scheme === 'unpinned-scheme-risk'
      ) {
        traversalOrUnregisteredBlockedCount += 1;
      }
      if (acc.verdict === 'dotfile-secret-quarantined') {
        quarantinedDotfileCount += 1;
      }
    }

    return {
      posture: input.posture,
      accessCount: accesses.length,
      totalReadBytes,
      traversalOrUnregisteredBlockedCount,
      quarantinedDotfileCount,
      overSizeReadCount,
      safeToExposeResource:
        traversalOrUnregisteredBlockedCount === 0 &&
        quarantinedDotfileCount === 0 &&
        overSizeReadCount === 0 &&
        input.posture !== 'traversal-or-symlink-escape-blocked' &&
        input.posture !== 'verifying-roots',
    };
  }

  export interface AiMcpRootUriBoundaryCardProps {
    workspaceId?: string | undefined;
    title: string;
    rootJailPolicyProfile?: string | undefined;
    posture: AiMcpRootUriBoundaryPosture;
    maxReadBytesPerResource?: number | undefined;
    accesses?: readonly AiMcpResourceUriAccessItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onRevokeRootLease?: ((workspaceId: string | undefined) => void) | undefined;
    onResyncCanonicalRoots?:
      | ((workspaceId: string | undefined) => void)
      | undefined;
    onApproveJailedReads?:
      | ((workspaceId: string | undefined) => void)
      | undefined;
    onInspectUriAccess?:
      | ((accessId: string, workspaceId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpRootUriBoundarySlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpRootUriBoundarySlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    FolderLock,
    RefreshCw,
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
    workspaceId,
    title,
    rootJailPolicyProfile = 'mcp-roots-realpath-no-dotfiles',
    posture,
    maxReadBytesPerResource = 2_097_152,
    accesses = [],
    collapsible = true,
    defaultExpanded = true,
    onRevokeRootLease,
    onResyncCanonicalRoots,
    onApproveJailedReads,
    onInspectUriAccess,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpRootUriBoundaryCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpRootUriBoundarySlot>(
      aiContext,
      'AiMcpRootUriBoundaryCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let accessFilter = $state<'all' | 'blocked' | 'quarantined' | 'jailed'>(
    'all',
  );

  const summary = $derived(
    computeAiMcpRootUriBoundarySummary({
      posture,
      maxReadBytesPerResource,
      accesses,
    }),
  );

  const visibleAccesses = $derived(
    accessFilter === 'all'
      ? accesses
      : accessFilter === 'blocked'
        ? accesses.filter(
            (a) =>
              a.verdict === 'path-traversal-or-symlink-blocked' ||
              a.verdict === 'unregistered-root-blocked' ||
              a.scheme === 'unpinned-scheme-risk',
          )
        : accessFilter === 'quarantined'
          ? accesses.filter((a) => a.verdict === 'dotfile-secret-quarantined')
          : accesses.filter((a) => a.verdict === 'canonical-within-root'),
  );

  function postureBadgeClass(p: AiMcpRootUriBoundaryPosture): string {
    if (p === 'realpath-roots-jailed') return 'bg-success/15 text-success';
    if (p === 'dotfile-quarantine-watch' || p === 'verifying-roots') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpRootUriBoundaryPosture): string {
    if (!isZh) return p;
    if (p === 'realpath-roots-jailed') return '工作区根目录边界已锁定';
    if (p === 'dotfile-quarantine-watch') return '敏感隐藏文件已隔离';
    if (p === 'verifying-roots') return '根目录真实路径校验中';
    return '路径穿越 / 软链逃逸已阻断';
  }

  function verdictBadgeClass(v: AiMcpRootUriVerdict): string {
    if (v === 'canonical-within-root') return 'bg-success/15 text-success';
    if (v === 'dotfile-secret-quarantined') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleRevoke(): void {
    onRevokeRootLease?.(workspaceId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpRootUriBoundaryCard',
      value: 'mcp_roots_revoke_lease',
      ...(workspaceId !== undefined ? { targetId: workspaceId } : {}),
    });
  }

  function handleResync(): void {
    onResyncCanonicalRoots?.(workspaceId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpRootUriBoundaryCard',
      value: 'mcp_roots_resync_realpath',
      ...(workspaceId !== undefined ? { targetId: workspaceId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveJailedReads?.(workspaceId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpRootUriBoundaryCard',
      value: 'mcp_roots_approve_jailed_reads',
      ...(workspaceId !== undefined ? { targetId: workspaceId } : {}),
    });
  }

  function handleInspect(accessId: string): void {
    onInspectUriAccess?.(accessId, workspaceId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpRootUriBoundaryCard',
      value: `mcp_roots_inspect_access:${accessId}`,
      ...(workspaceId !== undefined ? { targetId: workspaceId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="mcp-root-uri-boundary-card"
  data-posture={posture}
  data-expose-safe={summary.safeToExposeResource ? 'true' : 'false'}
  data-testid="ai-mcp-root-uri-boundary-card"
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
      <FolderLock class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {rootJailPolicyProfile} · read {summary.totalReadBytes}B · cap {maxReadBytesPerResource}B
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-roots-posture-badge"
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
          aria-label={isZh ? '折叠或展开 MCP 资源路径审计记录' : 'Toggle MCP resource URI accesses'}
          data-testid="mcp-roots-collapse-toggle"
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
    data-testid="mcp-roots-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '读取总字节' : 'Total Read Bytes'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-roots-total-bytes"
      >
        {summary.totalReadBytes}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '穿越 / 软链阻断' : 'Traversal / Symlink Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.traversalOrUnregisteredBlockedCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-roots-blocked-count"
      >
        {summary.traversalOrUnregisteredBlockedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '敏感点文件隔离' : 'Dotfiles Quarantined'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.quarantinedDotfileCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-roots-quarantined-count"
      >
        {summary.quarantinedDotfileCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '超限资源读取' : 'Oversize Reads'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.overSizeReadCount > 0 ? 'text-warning' : 'text-foreground',
        )}
        data-testid="mcp-roots-oversize-count"
      >
        {summary.overSizeReadCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.accesses)}
      style={semantic.styles.accesses}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'quarantined', 'jailed'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={accessFilter === tab}
            data-testid="mcp-roots-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              accessFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (accessFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleAccesses as acc (acc.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-roots-item-{acc.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(acc.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {acc.serverName} [{acc.declaredRootName}] → {acc.requestedPath}
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(acc.verdict),
                  )}
                >
                  {acc.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                scheme={acc.scheme} · readBytes={acc.readBytes}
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
    {#if onResyncCanonicalRoots}
      <button
        type="button"
        data-testid="mcp-roots-resync-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleResync}
      >
        <RefreshCw class="size-3.5" aria-hidden="true" />
        {isZh ? '重同步真实根目录' : 'Resync Realpath Roots'}
      </button>
    {/if}

    {#if onRevokeRootLease}
      <button
        type="button"
        data-testid="mcp-roots-revoke-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleRevoke}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '吊销根目录挂载授权' : 'Revoke Root Lease'}
      </button>
    {/if}

    {#if onApproveJailedReads}
      <button
        type="button"
        data-testid="mcp-roots-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '放行受控目录读取' : 'Approve Jailed Reads'}
      </button>
    {/if}
  </footer>
</section>
