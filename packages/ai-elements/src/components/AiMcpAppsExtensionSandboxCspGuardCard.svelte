<script module lang="ts">
  export type AiMcpAppsExtensionSandboxCspGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'views'
    | 'actions';

  export type AiMcpAppsCspConnectOrScriptPolicy =
    | 'none-locked'
    | 'explicit-https-allowlist'
    | 'wildcard-or-unsafe-eval';

  export type AiMcpAppsDualElicitationFlow =
    | 'none'
    | 'form-non-sensitive'
    | 'form-secret-harvesting'
    | 'url-https-verified'
    | 'url-non-https-or-phishing';

  export type AiMcpAppsSandboxThreatVector =
    | 'opaque-origin-csp-locked-elicitation-clean'
    | 'external-https-connect-or-url-elicitation-watch'
    | 'same-origin-script-escape-or-wildcard-csp'
    | 'unnegotiated-extension-or-form-secret-harvesting';

  export type AiMcpAppsGuardVerdict =
    | 'mcp-app-sandbox-verified'
    | 'external-connect-or-url-consent-watch'
    | 'sandbox-escape-or-csp-wildcard-blocked'
    | 'form-secret-elicitation-or-unopted-ext-blocked';

  export type AiMcpAppsExtensionGuardPosture =
    | 'mcp-apps-opaque-sandbox-and-csp-locked'
    | 'external-connect-allowlist-or-url-elicitation-watch'
    | 'sandbox-escape-or-secret-form-elicitation-blocked'
    | 'auditing-mcp-2026-apps-ui-views';

  export interface AiMcpAppsViewAuditItem {
    readonly id: string;
    readonly viewResourceUri: string;
    readonly extensionNegotiated: boolean;
    readonly sandboxFlags: readonly string[];
    readonly cspPolicy: AiMcpAppsCspConnectOrScriptPolicy;
    readonly frameAncestorsLockedToHost: boolean;
    readonly hostBridgeOriginPinned: boolean;
    readonly elicitationFlow: AiMcpAppsDualElicitationFlow;
    readonly threatVector: AiMcpAppsSandboxThreatVector;
    readonly verdict: AiMcpAppsGuardVerdict;
  }

  export interface AiMcpAppsExtensionSandboxCspGuardSummaryInput {
    readonly posture: AiMcpAppsExtensionGuardPosture;
    readonly views?: readonly AiMcpAppsViewAuditItem[] | undefined;
  }

  export interface AiMcpAppsExtensionSandboxCspGuardSummary {
    readonly posture: AiMcpAppsExtensionGuardPosture;
    readonly viewCount: number;
    readonly verifiedOpaqueSandboxCount: number;
    readonly externalConnectOrUrlWatchCount: number;
    readonly blockedEscapeOrSecretHarvestCount: number;
    readonly safeToMountMcpAppsViews: boolean;
  }

  const ESCAPE_SANDBOX_FLAGS = new Set([
    'allow-top-navigation',
    'allow-top-navigation-by-user-activation',
    'allow-popups-to-escape-sandbox',
  ]);

  export function isUnsafeMcpAppsSandboxOrCspView(
    item: Pick<
      AiMcpAppsViewAuditItem,
      | 'viewResourceUri'
      | 'extensionNegotiated'
      | 'sandboxFlags'
      | 'cspPolicy'
      | 'frameAncestorsLockedToHost'
      | 'hostBridgeOriginPinned'
      | 'elicitationFlow'
    >,
  ): boolean {
    if (!item.extensionNegotiated) return true;
    if (!/^ui:\/\/[a-z0-9](?:[a-z0-9._/-]{1,126}[a-z0-9])?$/iu.test(item.viewResourceUri.trim())) {
      return true;
    }
    if (!item.frameAncestorsLockedToHost || !item.hostBridgeOriginPinned) {
      return true;
    }
    if (item.cspPolicy === 'wildcard-or-unsafe-eval') {
      return true;
    }
    if (
      item.elicitationFlow === 'form-secret-harvesting' ||
      item.elicitationFlow === 'url-non-https-or-phishing'
    ) {
      return true;
    }

    const flags = new Set(item.sandboxFlags.map((f) => f.trim().toLowerCase()).filter(Boolean));
    if (flags.has('allow-scripts') && flags.has('allow-same-origin')) {
      return true;
    }
    for (const forbidden of ESCAPE_SANDBOX_FLAGS) {
      if (flags.has(forbidden)) return true;
    }
    return false;
  }

  export function computeAiMcpAppsExtensionSandboxCspGuardSummary(
    input: AiMcpAppsExtensionSandboxCspGuardSummaryInput,
  ): AiMcpAppsExtensionSandboxCspGuardSummary {
    const views = input.views ?? [];
    let verifiedOpaqueSandboxCount = 0;
    let externalConnectOrUrlWatchCount = 0;
    let blockedEscapeOrSecretHarvestCount = 0;

    for (const v of views) {
      const unsafe = isUnsafeMcpAppsSandboxOrCspView(v);
      if (
        unsafe ||
        v.verdict === 'sandbox-escape-or-csp-wildcard-blocked' ||
        v.verdict === 'form-secret-elicitation-or-unopted-ext-blocked' ||
        v.threatVector === 'same-origin-script-escape-or-wildcard-csp' ||
        v.threatVector === 'unnegotiated-extension-or-form-secret-harvesting'
      ) {
        blockedEscapeOrSecretHarvestCount += 1;
      } else if (
        v.verdict === 'external-connect-or-url-consent-watch' ||
        v.threatVector === 'external-https-connect-or-url-elicitation-watch' ||
        v.cspPolicy === 'explicit-https-allowlist' ||
        v.elicitationFlow === 'url-https-verified'
      ) {
        externalConnectOrUrlWatchCount += 1;
      } else {
        verifiedOpaqueSandboxCount += 1;
      }
    }

    return {
      posture: input.posture,
      viewCount: views.length,
      verifiedOpaqueSandboxCount,
      externalConnectOrUrlWatchCount,
      blockedEscapeOrSecretHarvestCount,
      safeToMountMcpAppsViews:
        blockedEscapeOrSecretHarvestCount === 0 &&
        externalConnectOrUrlWatchCount === 0 &&
        input.posture === 'mcp-apps-opaque-sandbox-and-csp-locked',
    };
  }

  export interface AiMcpAppsExtensionSandboxCspGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    mcpAppsPolicyProfile?: string | undefined;
    posture: AiMcpAppsExtensionGuardPosture;
    views?: readonly AiMcpAppsViewAuditItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onQuarantineUnsafeMcpAppViews?: ((sessionId: string | undefined) => void) | undefined;
    onConvertSecretFormToUrlElicitation?: ((sessionId: string | undefined) => void) | undefined;
    onApproveVerifiedMcpAppViews?: ((sessionId: string | undefined) => void) | undefined;
    onInspectMcpAppView?:
      | ((viewId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpAppsExtensionSandboxCspGuardSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpAppsExtensionSandboxCspGuardSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    AppWindow,
    ChevronDown,
    ExternalLink,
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
    mcpAppsPolicyProfile = 'mcp-2026-07-28-io.modelcontextprotocol/apps-opaque-sandbox-csp-guard',
    posture,
    views = [],
    collapsible = true,
    defaultExpanded = true,
    onQuarantineUnsafeMcpAppViews,
    onConvertSecretFormToUrlElicitation,
    onApproveVerifiedMcpAppViews,
    onInspectMcpAppView,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpAppsExtensionSandboxCspGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpAppsExtensionSandboxCspGuardSlot>(
      aiContext,
      'AiMcpAppsExtensionSandboxCspGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let viewFilter = $state<'all' | 'blocked' | 'watch' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpAppsExtensionSandboxCspGuardSummary({
      posture,
      views,
    }),
  );

  const visibleViews = $derived(
    viewFilter === 'all'
      ? views
      : viewFilter === 'blocked'
        ? views.filter(
            (v) =>
              isUnsafeMcpAppsSandboxOrCspView(v) ||
              v.verdict === 'sandbox-escape-or-csp-wildcard-blocked' ||
              v.verdict === 'form-secret-elicitation-or-unopted-ext-blocked',
          )
        : viewFilter === 'watch'
          ? views.filter(
              (v) =>
                !isUnsafeMcpAppsSandboxOrCspView(v) &&
                (v.verdict === 'external-connect-or-url-consent-watch' ||
                  v.cspPolicy === 'explicit-https-allowlist' ||
                  v.elicitationFlow === 'url-https-verified'),
            )
          : views.filter(
              (v) =>
                !isUnsafeMcpAppsSandboxOrCspView(v) &&
                v.verdict === 'mcp-app-sandbox-verified',
            ),
  );

  function postureBadgeClass(p: AiMcpAppsExtensionGuardPosture): string {
    if (p === 'mcp-apps-opaque-sandbox-and-csp-locked') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'external-connect-allowlist-or-url-elicitation-watch' ||
      p === 'auditing-mcp-2026-apps-ui-views'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpAppsExtensionGuardPosture): string {
    if (!isZh) return p;
    if (p === 'mcp-apps-opaque-sandbox-and-csp-locked') {
      return 'MCP Apps 不透明沙箱与 CSP 严格锁定合规';
    }
    if (p === 'external-connect-allowlist-or-url-elicitation-watch') {
      return '外部 HTTPS 连接白名单或 URL 模式授权待确认';
    }
    if (p === 'auditing-mcp-2026-apps-ui-views') {
      return 'MCP 2026-07-28 MCP Apps 视图安全审计中';
    }
    return '沙箱同源逃逸、通配 CSP 或表单窃密已阻断';
  }

  function verdictBadgeClass(v: AiMcpAppsGuardVerdict): string {
    if (v === 'mcp-app-sandbox-verified') {
      return 'bg-success/15 text-success';
    }
    if (v === 'external-connect-or-url-consent-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function handleQuarantine(): void {
    onQuarantineUnsafeMcpAppViews?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpAppsExtensionSandboxCspGuardCard',
      value: 'mcp_apps_quarantine_unsafe_sandbox_or_csp_views',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleConvertUrlMode(): void {
    onConvertSecretFormToUrlElicitation?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpAppsExtensionSandboxCspGuardCard',
      value: 'mcp_apps_convert_secret_form_to_url_elicitation',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveVerifiedMcpAppViews?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpAppsExtensionSandboxCspGuardCard',
      value: 'mcp_apps_approve_verified_ui_views',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(viewId: string): void {
    onInspectMcpAppView?.(viewId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpAppsExtensionSandboxCspGuardCard',
      value: `mcp_apps_inspect_view:${viewId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  data-slot="ai-mcp-apps-extension-sandbox-csp-guard-card"
  data-testid="ai-mcp-apps-extension-sandbox-csp-guard-card"
  data-posture={posture}
  data-mcp-apps-safe={summary.safeToMountMcpAppsViews}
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
      <AppWindow class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {mcpAppsPolicyProfile}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-apps-posture-badge"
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
          aria-label={isZh
            ? '折叠或展开 MCP Apps 沙箱与 CSP 审计列表'
            : 'Toggle MCP Apps sandbox & CSP view audit list'}
          data-testid="mcp-apps-collapse-toggle"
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
    data-testid="mcp-apps-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '不透明沙箱已核验视图' : 'Verified Opaque Views'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-apps-verified-count"
      >
        {summary.verifiedOpaqueSandboxCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '沙箱逃逸 / 表单窃密阻断' : 'Escape / Secret Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.blockedEscapeOrSecretHarvestCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-apps-blocked-count"
      >
        {summary.blockedEscapeOrSecretHarvestCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '外联白名单 / URL 授权观察' : 'Connect / URL Watch'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.externalConnectOrUrlWatchCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-apps-watch-count"
      >
        {summary.externalConnectOrUrlWatchCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '审计 UI 视图总数' : 'Total Audited UI Views'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-apps-total-count"
      >
        {summary.viewCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.views)}
      style={semantic.styles.views}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'watch', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={viewFilter === tab}
            data-testid="mcp-apps-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              viewFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (viewFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleViews as item (item.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-apps-item-{item.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(item.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {item.viewResourceUri} [extOptIn={item.extensionNegotiated} · csp={item.cspPolicy}]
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
                sandbox=[{item.sandboxFlags.join(' ')}] · frameAncestorsHost={item.frameAncestorsLockedToHost} · bridgeOriginPinned={item.hostBridgeOriginPinned} · elicitation={item.elicitationFlow} · vector={item.threatVector}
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
    {#if onConvertSecretFormToUrlElicitation}
      <button
        type="button"
        data-testid="mcp-apps-convert-url-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleConvertUrlMode}
      >
        <ExternalLink class="size-3.5" aria-hidden="true" />
        {isZh ? '降级敏感表单为 HTTPS URL 外部授权' : 'Redirect Secret Form to HTTPS URL Elicitation'}
      </button>
    {/if}

    {#if onQuarantineUnsafeMcpAppViews}
      <button
        type="button"
        data-testid="mcp-apps-quarantine-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleQuarantine}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '隔离同源沙箱逃逸与通配 CSP 视图' : 'Quarantine Sandbox-Escape & Wildcard CSP Views'}
      </button>
    {/if}

    {#if onApproveVerifiedMcpAppViews}
      <button
        type="button"
        data-testid="mcp-apps-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '挂载已核验 MCP Apps 沙箱视图' : 'Mount Verified MCP Apps Views'}
      </button>
    {/if}
  </footer>
</section>
