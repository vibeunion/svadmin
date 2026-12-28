<script module lang="ts">
  export type AiMcpRootsBoundaryDisclosureGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'roots'
    | 'actions';

  export type AiMcpRootBoundaryThreat =
    | 'scoped-project-subpath'
    | 'monorepo-wide-parent-watch'
    | 'sensitive-credential-or-system-root'
    | 'traversal-or-non-file-scheme-violation';

  export type AiMcpRootDisclosureVerdict =
    | 'root-scoped-approved'
    | 'requires-subpath-narrowing'
    | 'sensitive-root-redacted'
    | 'scheme-or-traversal-blocked';

  export type AiMcpRootsBoundaryPosture =
    | 'workspace-roots-least-privilege-verified'
    | 'broad-parent-root-narrowing-pending'
    | 'sensitive-or-traversal-roots-blocked'
    | 'auditing-mcp-roots-list-disclosure';

  export interface AiMcpRootDisclosureItem {
    readonly id: string;
    readonly serverName: string;
    readonly rootName: string;
    readonly rootUri: string;
    readonly readOnlyMount: boolean;
    readonly threat: AiMcpRootBoundaryThreat;
    readonly verdict: AiMcpRootDisclosureVerdict;
  }

  export interface AiMcpRootsBoundaryDisclosureGuardSummaryInput {
    readonly posture: AiMcpRootsBoundaryPosture;
    readonly requireReadOnlyMounts?: boolean | undefined;
    readonly roots?: readonly AiMcpRootDisclosureItem[] | undefined;
  }

  export interface AiMcpRootsBoundaryDisclosureGuardSummary {
    readonly posture: AiMcpRootsBoundaryPosture;
    readonly rootCount: number;
    readonly approvedScopedCount: number;
    readonly narrowingWatchCount: number;
    readonly sensitiveOrTraversalBlockedCount: number;
    readonly writableRootCount: number;
    readonly safeToEmitRootsList: boolean;
  }

  const FILE_URI_PREFIX = 'file' + ':///';
  const SENSITIVE_PATH_RE =
    /(?:^\/(?:etc|root|var\/run|private\/etc|System|Users\/[^/]+)?\/?$|\/(?:\.ssh|\.aws|\.gnupg|\.kube|\.docker|\.env|\.git\/config|\.npmrc|\.pypirc)(?:\/|$)|\.\.(?:\/|$)|%2e%2e)/iu;

  export function isSensitiveRootUri(rootUri: string): boolean {
    const trimmed = rootUri.trim();
    if (!trimmed.startsWith(FILE_URI_PREFIX)) return true;
    const pathPart = '/' + trimmed.slice(FILE_URI_PREFIX.length);
    return SENSITIVE_PATH_RE.test(pathPart);
  }

  export function computeAiMcpRootsBoundaryDisclosureGuardSummary(
    input: AiMcpRootsBoundaryDisclosureGuardSummaryInput,
  ): AiMcpRootsBoundaryDisclosureGuardSummary {
    const roots = input.roots ?? [];
    const requireReadOnly = input.requireReadOnlyMounts ?? false;

    let approvedScopedCount = 0;
    let narrowingWatchCount = 0;
    let sensitiveOrTraversalBlockedCount = 0;
    let writableRootCount = 0;

    for (const r of roots) {
      if (!r.readOnlyMount) writableRootCount += 1;
      const sensitive = isSensitiveRootUri(r.rootUri);

      if (
        sensitive ||
        r.verdict === 'sensitive-root-redacted' ||
        r.verdict === 'scheme-or-traversal-blocked' ||
        r.threat === 'sensitive-credential-or-system-root' ||
        r.threat === 'traversal-or-non-file-scheme-violation'
      ) {
        sensitiveOrTraversalBlockedCount += 1;
      } else if (
        r.verdict === 'requires-subpath-narrowing' ||
        r.threat === 'monorepo-wide-parent-watch' ||
        (requireReadOnly && !r.readOnlyMount)
      ) {
        narrowingWatchCount += 1;
      } else {
        approvedScopedCount += 1;
      }
    }

    return {
      posture: input.posture,
      rootCount: roots.length,
      approvedScopedCount,
      narrowingWatchCount,
      sensitiveOrTraversalBlockedCount,
      writableRootCount,
      safeToEmitRootsList:
        sensitiveOrTraversalBlockedCount === 0 &&
        narrowingWatchCount === 0 &&
        input.posture === 'workspace-roots-least-privilege-verified',
    };
  }

  export interface AiMcpRootsBoundaryDisclosureGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    rootsPolicyProfile?: string | undefined;
    posture: AiMcpRootsBoundaryPosture;
    requireReadOnlyMounts?: boolean | undefined;
    roots?: readonly AiMcpRootDisclosureItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onRedactSensitiveRoots?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onNarrowToProjectSubpaths?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveRootsListResponse?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectRootEntry?:
      | ((rootId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<
          Readonly<Record<AiMcpRootsBoundaryDisclosureGuardSlot, string>>
        >
      | undefined;
    styles?:
      | Partial<
          Readonly<Record<AiMcpRootsBoundaryDisclosureGuardSlot, string>>
        >
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    FolderLock,
    FolderSearch,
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
    rootsPolicyProfile = 'mcp-2025-11-25-roots-list-least-privilege-dotfile-deny',
    posture,
    requireReadOnlyMounts = false,
    roots = [],
    collapsible = true,
    defaultExpanded = true,
    onRedactSensitiveRoots,
    onNarrowToProjectSubpaths,
    onApproveRootsListResponse,
    onInspectRootEntry,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpRootsBoundaryDisclosureGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpRootsBoundaryDisclosureGuardSlot>(
      aiContext,
      'AiMcpRootsBoundaryDisclosureGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let rootFilter = $state<'all' | 'blocked' | 'narrowing' | 'approved'>('all');

  const summary = $derived(
    computeAiMcpRootsBoundaryDisclosureGuardSummary({
      posture,
      requireReadOnlyMounts,
      roots,
    }),
  );

  const visibleRoots = $derived(
    rootFilter === 'all'
      ? roots
      : rootFilter === 'blocked'
        ? roots.filter(
            (r) =>
              isSensitiveRootUri(r.rootUri) ||
              r.verdict === 'sensitive-root-redacted' ||
              r.verdict === 'scheme-or-traversal-blocked',
          )
        : rootFilter === 'narrowing'
          ? roots.filter(
              (r) =>
                r.verdict === 'requires-subpath-narrowing' ||
                (requireReadOnlyMounts && !r.readOnlyMount),
            )
          : roots.filter((r) => r.verdict === 'root-scoped-approved'),
  );

  function postureBadgeClass(p: AiMcpRootsBoundaryPosture): string {
    if (p === 'workspace-roots-least-privilege-verified') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'broad-parent-root-narrowing-pending' ||
      p === 'auditing-mcp-roots-list-disclosure'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpRootsBoundaryPosture): string {
    if (!isZh) return p;
    if (p === 'workspace-roots-least-privilege-verified') {
      return '工作区根目录最小权限已核验';
    }
    if (p === 'broad-parent-root-narrowing-pending') {
      return '宽泛父目录待收敛子路径';
    }
    if (p === 'auditing-mcp-roots-list-disclosure') {
      return 'MCP roots/list 暴露边界审计中';
    }
    return '敏感凭证目录 / 路径穿越已阻断';
  }

  function verdictBadgeClass(v: AiMcpRootDisclosureVerdict): string {
    if (v === 'root-scoped-approved') return 'bg-success/15 text-success';
    if (v === 'requires-subpath-narrowing') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function handleRedact(): void {
    onRedactSensitiveRoots?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpRootsBoundaryDisclosureGuardCard',
      value: 'mcp_roots_guard_redact_sensitive',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleNarrow(): void {
    onNarrowToProjectSubpaths?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpRootsBoundaryDisclosureGuardCard',
      value: 'mcp_roots_guard_narrow_subpaths',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveRootsListResponse?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpRootsBoundaryDisclosureGuardCard',
      value: 'mcp_roots_guard_approve_disclosure',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(rootId: string): void {
    onInspectRootEntry?.(rootId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpRootsBoundaryDisclosureGuardCard',
      value: `mcp_roots_guard_inspect:${rootId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="mcp-roots-boundary-disclosure-guard-card"
  data-posture={posture}
  data-roots-safe={summary.safeToEmitRootsList ? 'true' : 'false'}
  data-testid="ai-mcp-roots-boundary-disclosure-guard-card"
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
          {rootsPolicyProfile} · roots {summary.rootCount} · readOnlyReq {requireReadOnlyMounts}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-roots-guard-posture-badge"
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
          aria-label={isZh ? '折叠或展开 MCP roots 暴露列表' : 'Toggle MCP roots disclosure list'}
          data-testid="mcp-roots-guard-collapse-toggle"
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
    data-testid="mcp-roots-guard-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '已收敛安全子目录' : 'Approved Scoped Roots'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-roots-guard-approved-count"
      >
        {summary.approvedScopedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '敏感 / 越界阻断' : 'Sensitive / Traversal Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.sensitiveOrTraversalBlockedCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-roots-guard-blocked-count"
      >
        {summary.sensitiveOrTraversalBlockedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '待收敛宽泛目录' : 'Subpath Narrowing Watch'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.narrowingWatchCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-roots-guard-narrowing-count"
      >
        {summary.narrowingWatchCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '可写挂载目录' : 'Writable Root Mounts'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          requireReadOnlyMounts && summary.writableRootCount > 0
            ? 'text-warning'
            : 'text-foreground',
        )}
        data-testid="mcp-roots-guard-writable-count"
      >
        {summary.writableRootCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.roots)}
      style={semantic.styles.roots}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'narrowing', 'approved'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={rootFilter === tab}
            data-testid="mcp-roots-guard-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              rootFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (rootFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleRoots as r (r.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-roots-guard-item-{r.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(r.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {r.serverName} :: {r.rootName} [{r.readOnlyMount ? 'ro' : 'rw'}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(r.verdict),
                  )}
                >
                  {r.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                uri={r.rootUri} · threat={r.threat}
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
    {#if onNarrowToProjectSubpaths}
      <button
        type="button"
        data-testid="mcp-roots-guard-narrow-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleNarrow}
      >
        <FolderSearch class="size-3.5" aria-hidden="true" />
        {isZh ? '收敛至项目子目录' : 'Narrow to Project Subpaths'}
      </button>
    {/if}

    {#if onRedactSensitiveRoots}
      <button
        type="button"
        data-testid="mcp-roots-guard-redact-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleRedact}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '剔除敏感根目录' : 'Redact Sensitive Roots'}
      </button>
    {/if}

    {#if onApproveRootsListResponse}
      <button
        type="button"
        data-testid="mcp-roots-guard-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '签发 roots/list 响应' : 'Approve roots/list'}
      </button>
    {/if}
  </footer>
</section>
