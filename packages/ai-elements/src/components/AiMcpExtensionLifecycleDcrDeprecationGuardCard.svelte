<script module lang="ts">
  export type AiMcpExtensionLifecycleDcrDeprecationGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'flows'
    | 'actions';

  export type AiMcpExtensionNamespaceStage =
    | 'official-promoted'
    | 'vendor-reverse-dns-verified'
    | 'experimental-opted-in'
    | 'experimental-unapproved-prod'
    | 'invalid-unnamespaced';

  export type AiMcpDeprecatedCoreCapabilityUsage =
    | 'none-migrated-to-extensions'
    | 'deprecated-core-roots'
    | 'deprecated-core-sampling'
    | 'deprecated-core-logging';

  export type AiMcpClientRegistrationMechanism =
    | 'https-cimd-url'
    | 'pre-registered-confidential-client'
    | 'legacy-dcr-authenticated-software-statement'
    | 'open-unauthenticated-dcr';

  export type AiMcpDcrApplicationType = 'not-applicable-cimd' | 'web' | 'native';

  export type AiMcpExtensionDcrThreatVector =
    | 'promoted-extension-and-https-cimd-verified'
    | 'experimental-optin-or-legacy-signed-dcr-watch'
    | 'open-dcr-abuse-or-application-type-redirect-spoof'
    | 'unapproved-experimental-or-sep2577-core-capability';

  export type AiMcpExtensionDcrGuardVerdict =
    | 'extension-and-cimd-verified'
    | 'experimental-stage-or-signed-dcr-watch'
    | 'open-dcr-or-redirect-mismatch-blocked'
    | 'unapproved-experimental-or-deprecated-core-blocked';

  export type AiMcpExtensionDcrGuardPosture =
    | 'promoted-extensions-and-https-cimd-enforced'
    | 'experimental-sandbox-or-signed-dcr-migration-watch'
    | 'open-dcr-or-unapproved-experimental-blocked'
    | 'auditing-mcp-2026-extension-lifecycle-and-dcr';

  export interface AiMcpExtensionAndDcrAuditItem {
    readonly id: string;
    readonly extensionId: string;
    readonly namespaceStage: AiMcpExtensionNamespaceStage;
    readonly capabilityNegotiated: boolean;
    readonly deprecatedCoreUsage: AiMcpDeprecatedCoreCapabilityUsage;
    readonly registrationMechanism: AiMcpClientRegistrationMechanism;
    readonly dcrApplicationType: AiMcpDcrApplicationType;
    readonly redirectUri: string;
    readonly threatVector: AiMcpExtensionDcrThreatVector;
    readonly verdict: AiMcpExtensionDcrGuardVerdict;
  }

  export interface AiMcpExtensionLifecycleDcrDeprecationGuardSummaryInput {
    readonly posture: AiMcpExtensionDcrGuardPosture;
    readonly allowExperimentalInProd?: boolean | undefined;
    readonly flows?: readonly AiMcpExtensionAndDcrAuditItem[] | undefined;
  }

  export interface AiMcpExtensionLifecycleDcrDeprecationGuardSummary {
    readonly posture: AiMcpExtensionDcrGuardPosture;
    readonly flowCount: number;
    readonly verifiedPromotedCimdCount: number;
    readonly experimentalOrLegacyDcrWatchCount: number;
    readonly blockedDcrOrExtensionViolationCount: number;
    readonly safeToActivateMcpExtensions: boolean;
  }

  const PROMOTED_MCP_EXTENSION_RE =
    /^io\.modelcontextprotocol\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u;
  const EXPERIMENTAL_MCP_EXTENSION_RE =
    /^io\.modelcontextprotocol\.experimental\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u;
  const VENDOR_REVERSE_DNS_EXTENSION_RE =
    /^(?!io\.modelcontextprotocol(?:\.|\/))[a-z0-9-]+(?:\.[a-z0-9-]+)+\/[a-z0-9](?:[a-z0-9._-]{0,61}[a-z0-9])?$/u;

  function isValidRedirectUriForApplicationType(
    appType: AiMcpDcrApplicationType,
    rawUri: string,
  ): boolean {
    const trimmed = rawUri.trim();
    if (!trimmed) return false;
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return false;
    }

    const host = parsed.hostname.toLowerCase();
    const isLoopback =
      host === 'localhost' || host === '127.0.0.1' || host === '[::1]';

    if (appType === 'not-applicable-cimd') {
      return (
        parsed.protocol === 'https:' ||
        (parsed.protocol === 'http:' && isLoopback)
      );
    }

    if (appType === 'web') {
      // SEP-837: `web` clients MUST use TLS (`https:`) and MUST NOT use loopback or custom URI schemes.
      return parsed.protocol === 'https:' && !isLoopback;
    }

    // SEP-837: `native` clients MUST use loopback plain-HTTP or reverse-DNS custom URI schemes (never remote web origins).
    if (parsed.protocol === 'http:') {
      return isLoopback;
    }
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'javascript:' ||
      parsed.protocol === 'data:'
    ) {
      return false;
    }
    return /^[a-z][a-z0-9+.-]*\.[a-z0-9+.-]+:$/iu.test(parsed.protocol);
  }

  export function isUnsafeMcpExtensionOrDeprecatedDcrFlow(
    item: Pick<
      AiMcpExtensionAndDcrAuditItem,
      | 'extensionId'
      | 'namespaceStage'
      | 'capabilityNegotiated'
      | 'deprecatedCoreUsage'
      | 'registrationMechanism'
      | 'dcrApplicationType'
      | 'redirectUri'
    >,
    allowExperimentalInProd = false,
  ): boolean {
    if (!item.capabilityNegotiated) return true;
    if (item.deprecatedCoreUsage !== 'none-migrated-to-extensions') {
      return true;
    }
    if (item.registrationMechanism === 'open-unauthenticated-dcr') {
      return true;
    }

    const extId = item.extensionId.trim();
    if (
      item.namespaceStage === 'invalid-unnamespaced' ||
      item.namespaceStage === 'experimental-unapproved-prod'
    ) {
      return true;
    }
    if (item.namespaceStage === 'official-promoted') {
      if (!PROMOTED_MCP_EXTENSION_RE.test(extId)) return true;
    } else if (item.namespaceStage === 'experimental-opted-in') {
      if (!allowExperimentalInProd || !EXPERIMENTAL_MCP_EXTENSION_RE.test(extId)) {
        return true;
      }
    } else if (item.namespaceStage === 'vendor-reverse-dns-verified') {
      if (!VENDOR_REVERSE_DNS_EXTENSION_RE.test(extId)) return true;
    }

    if (
      (item.registrationMechanism === 'https-cimd-url' ||
        item.registrationMechanism === 'pre-registered-confidential-client') &&
      item.dcrApplicationType !== 'not-applicable-cimd' &&
      !isValidRedirectUriForApplicationType(
        item.dcrApplicationType,
        item.redirectUri,
      )
    ) {
      return true;
    }

    if (
      item.registrationMechanism ===
      'legacy-dcr-authenticated-software-statement'
    ) {
      if (item.dcrApplicationType === 'not-applicable-cimd') return true;
      if (
        !isValidRedirectUriForApplicationType(
          item.dcrApplicationType,
          item.redirectUri,
        )
      ) {
        return true;
      }
    }

    if (
      item.dcrApplicationType === 'not-applicable-cimd' &&
      !isValidRedirectUriForApplicationType(
        'not-applicable-cimd',
        item.redirectUri,
      )
    ) {
      return true;
    }

    return false;
  }

  export function computeAiMcpExtensionLifecycleDcrDeprecationGuardSummary(
    input: AiMcpExtensionLifecycleDcrDeprecationGuardSummaryInput,
  ): AiMcpExtensionLifecycleDcrDeprecationGuardSummary {
    const flows = input.flows ?? [];
    const allowExperimental = input.allowExperimentalInProd ?? false;
    let verifiedPromotedCimdCount = 0;
    let experimentalOrLegacyDcrWatchCount = 0;
    let blockedDcrOrExtensionViolationCount = 0;

    for (const f of flows) {
      const unsafe = isUnsafeMcpExtensionOrDeprecatedDcrFlow(
        f,
        allowExperimental,
      );
      if (
        unsafe ||
        f.verdict === 'open-dcr-or-redirect-mismatch-blocked' ||
        f.verdict === 'unapproved-experimental-or-deprecated-core-blocked' ||
        f.threatVector === 'open-dcr-abuse-or-application-type-redirect-spoof' ||
        f.threatVector === 'unapproved-experimental-or-sep2577-core-capability'
      ) {
        blockedDcrOrExtensionViolationCount += 1;
      } else if (
        f.verdict === 'experimental-stage-or-signed-dcr-watch' ||
        f.threatVector === 'experimental-optin-or-legacy-signed-dcr-watch' ||
        f.namespaceStage === 'experimental-opted-in' ||
        f.registrationMechanism ===
          'legacy-dcr-authenticated-software-statement'
      ) {
        experimentalOrLegacyDcrWatchCount += 1;
      } else {
        verifiedPromotedCimdCount += 1;
      }
    }

    return {
      posture: input.posture,
      flowCount: flows.length,
      verifiedPromotedCimdCount,
      experimentalOrLegacyDcrWatchCount,
      blockedDcrOrExtensionViolationCount,
      safeToActivateMcpExtensions:
        blockedDcrOrExtensionViolationCount === 0 &&
        experimentalOrLegacyDcrWatchCount === 0 &&
        input.posture === 'promoted-extensions-and-https-cimd-enforced',
    };
  }

  export interface AiMcpExtensionLifecycleDcrDeprecationGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    extensionPolicyProfile?: string | undefined;
    posture: AiMcpExtensionDcrGuardPosture;
    allowExperimentalInProd?: boolean | undefined;
    flows?: readonly AiMcpExtensionAndDcrAuditItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onBlockOpenDcrAndUnapprovedExtensions?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onMigrateDcrToHttpsCimd?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApprovePromotedExtensionFlows?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectExtensionDcrFlow?:
      | ((flowId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<
          Readonly<
            Record<AiMcpExtensionLifecycleDcrDeprecationGuardSlot, string>
          >
        >
      | undefined;
    styles?:
      | Partial<
          Readonly<
            Record<AiMcpExtensionLifecycleDcrDeprecationGuardSlot, string>
          >
        >
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    Blocks,
    ChevronDown,
    KeyRound,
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
    extensionPolicyProfile = 'mcp-2026-sep3392-extension-lifecycle-sep2577-pr2858-dcr-cimd-guard',
    posture,
    allowExperimentalInProd = false,
    flows = [],
    collapsible = true,
    defaultExpanded = true,
    onBlockOpenDcrAndUnapprovedExtensions,
    onMigrateDcrToHttpsCimd,
    onApprovePromotedExtensionFlows,
    onInspectExtensionDcrFlow,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpExtensionLifecycleDcrDeprecationGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpExtensionLifecycleDcrDeprecationGuardSlot>(
      aiContext,
      'AiMcpExtensionLifecycleDcrDeprecationGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let flowFilter = $state<'all' | 'blocked' | 'watch' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpExtensionLifecycleDcrDeprecationGuardSummary({
      posture,
      allowExperimentalInProd,
      flows,
    }),
  );

  const visibleFlows = $derived(
    flowFilter === 'all'
      ? flows
      : flowFilter === 'blocked'
        ? flows.filter(
            (f) =>
              isUnsafeMcpExtensionOrDeprecatedDcrFlow(
                f,
                allowExperimentalInProd,
              ) ||
              f.verdict === 'open-dcr-or-redirect-mismatch-blocked' ||
              f.verdict === 'unapproved-experimental-or-deprecated-core-blocked',
          )
        : flowFilter === 'watch'
          ? flows.filter(
              (f) =>
                !isUnsafeMcpExtensionOrDeprecatedDcrFlow(
                  f,
                  allowExperimentalInProd,
                ) &&
                (f.verdict === 'experimental-stage-or-signed-dcr-watch' ||
                  f.namespaceStage === 'experimental-opted-in' ||
                  f.registrationMechanism ===
                    'legacy-dcr-authenticated-software-statement'),
            )
          : flows.filter(
              (f) =>
                !isUnsafeMcpExtensionOrDeprecatedDcrFlow(
                  f,
                  allowExperimentalInProd,
                ) && f.verdict === 'extension-and-cimd-verified',
            ),
  );

  function postureBadgeClass(p: AiMcpExtensionDcrGuardPosture): string {
    if (p === 'promoted-extensions-and-https-cimd-enforced') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'experimental-sandbox-or-signed-dcr-migration-watch' ||
      p === 'auditing-mcp-2026-extension-lifecycle-and-dcr'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpExtensionDcrGuardPosture): string {
    if (!isZh) return p;
    if (p === 'promoted-extensions-and-https-cimd-enforced') {
      return '正式扩展命名空间与 HTTPS CIMD 客户端身份已锁定';
    }
    if (p === 'experimental-sandbox-or-signed-dcr-migration-watch') {
      return '实验态扩展沙箱或签名 DCR 迁移观察中';
    }
    if (p === 'auditing-mcp-2026-extension-lifecycle-and-dcr') {
      return 'MCP 2026 SEP-3392 扩展生命周期与 DCR 弃用审计中';
    }
    return '匿名开放 DCR、实验态越权或 SEP-2577 弃用核心能力已阻断';
  }

  function verdictBadgeClass(v: AiMcpExtensionDcrGuardVerdict): string {
    if (v === 'extension-and-cimd-verified') {
      return 'bg-success/15 text-success';
    }
    if (v === 'experimental-stage-or-signed-dcr-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function handleBlockViolations(): void {
    onBlockOpenDcrAndUnapprovedExtensions?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpExtensionLifecycleDcrDeprecationGuardCard',
      value: 'mcp_ext_dcr_block_open_dcr_and_unapproved_extensions',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleMigrateCimd(): void {
    onMigrateDcrToHttpsCimd?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpExtensionLifecycleDcrDeprecationGuardCard',
      value: 'mcp_ext_dcr_migrate_legacy_dcr_to_https_cimd',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApprovePromotedExtensionFlows?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpExtensionLifecycleDcrDeprecationGuardCard',
      value: 'mcp_ext_dcr_approve_promoted_extensions_and_cimd',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(flowId: string): void {
    onInspectExtensionDcrFlow?.(flowId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpExtensionLifecycleDcrDeprecationGuardCard',
      value: `mcp_ext_dcr_inspect_flow:${flowId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  data-slot="ai-mcp-extension-lifecycle-dcr-deprecation-guard-card"
  data-testid="ai-mcp-extension-lifecycle-dcr-deprecation-guard-card"
  data-posture={posture}
  data-mcp-ext-safe={summary.safeToActivateMcpExtensions}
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
      <Blocks class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {extensionPolicyProfile}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-ext-dcr-posture-badge"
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
            ? '折叠或展开 MCP 扩展生命周期与 DCR 弃用审计列表'
            : 'Toggle MCP extension lifecycle & DCR deprecation audit list'}
          data-testid="mcp-ext-dcr-collapse-toggle"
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
    data-testid="mcp-ext-dcr-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '正式扩展 / CIMD 已核验' : 'Promoted + CIMD Verified'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-ext-dcr-verified-count"
      >
        {summary.verifiedPromotedCimdCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '开放 DCR / 实验越权阻断' : 'Open DCR / Ext Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.blockedDcrOrExtensionViolationCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-ext-dcr-blocked-count"
      >
        {summary.blockedDcrOrExtensionViolationCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '实验沙箱 / 签名 DCR 观察' : 'Experimental / Signed DCR'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.experimentalOrLegacyDcrWatchCount > 0
            ? 'text-warning'
            : 'text-success',
        )}
        data-testid="mcp-ext-dcr-watch-count"
      >
        {summary.experimentalOrLegacyDcrWatchCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '审计扩展与注册流总数' : 'Total Audited Ext Flows'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-ext-dcr-total-count"
      >
        {summary.flowCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.flows)}
      style={semantic.styles.flows}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'watch', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={flowFilter === tab}
            data-testid="mcp-ext-dcr-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              flowFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (flowFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleFlows as item (item.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-ext-dcr-item-{item.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(item.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {item.extensionId} [stage={item.namespaceStage} · reg={item.registrationMechanism}]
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
                negotiated={item.capabilityNegotiated} · deprecatedCore={item.deprecatedCoreUsage} · appType={item.dcrApplicationType} · redirect={item.redirectUri} · vector={item.threatVector}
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
    {#if onMigrateDcrToHttpsCimd}
      <button
        type="button"
        data-testid="mcp-ext-dcr-migrate-cimd-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleMigrateCimd}
      >
        <KeyRound class="size-3.5" aria-hidden="true" />
        {isZh
          ? '迁移遗留 DCR 至 HTTPS CIMD 客户端文档'
          : 'Migrate Legacy DCR to HTTPS CIMD Metadata'}
      </button>
    {/if}

    {#if onBlockOpenDcrAndUnapprovedExtensions}
      <button
        type="button"
        data-testid="mcp-ext-dcr-block-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleBlockViolations}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh
          ? '阻断开放 DCR 与未晋升实验扩展'
          : 'Block Open DCR & Unpromoted Extensions'}
      </button>
    {/if}

    {#if onApprovePromotedExtensionFlows}
      <button
        type="button"
        data-testid="mcp-ext-dcr-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh
          ? '放行已晋升正式扩展与 HTTPS CIMD 流'
          : 'Activate Promoted Extensions & HTTPS CIMD'}
      </button>
    {/if}
  </footer>
</section>
