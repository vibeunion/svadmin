<script module lang="ts">
  export type AiMcpStatelessIssuerStateHandleGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'flows'
    | 'actions';

  export type AiMcpCredentialVaultKeyScheme =
    | 'resource-and-issuer-keyed'
    | 'legacy-resource-only-keyed';

  export type AiMcpStatelessAuthThreatVector =
    | 'rfc9207-iss-verified-issuer-keyed-principal-bound'
    | 'issuer-rotation-reauth-watch'
    | 'rfc9207-missing-or-mismatched-iss-mixup'
    | 'unbound-or-parallel-reused-request-state-or-legacy-session-id';

  export type AiMcpStatelessAuthGuardVerdict =
    | 'stateless-iss-and-handle-verified'
    | 'issuer-rotation-reauth-watch'
    | 'oauth-iss-mixup-or-vault-leak-blocked'
    | 'request-state-tamper-or-session-id-blocked';

  export type AiMcpStatelessIssuerStatePosture =
    | 'stateless-iss-keyed-and-handle-principal-bound'
    | 'protected-resource-issuer-rotation-watch'
    | 'iss-mixup-or-unbound-request-state-blocked'
    | 'auditing-mcp-stateless-iss-and-state-handles';

  export interface AiMcpStatelessAuthFlowAuditItem {
    readonly id: string;
    readonly resourceEndpointUri: string;
    readonly expectedIssuer: string;
    readonly callbackIssParam?: string | undefined;
    readonly credentialVaultKeyScheme: AiMcpCredentialVaultKeyScheme;
    readonly protectedResourceIssuerRotated: boolean;
    readonly authenticatedPrincipalSub: string;
    readonly requestStateBoundPrincipalSub?: string | undefined;
    readonly requestStateParallelInFlightCount: number;
    readonly deprecatedMcpSessionIdHeaderPresent: boolean;
    readonly threatVector: AiMcpStatelessAuthThreatVector;
    readonly verdict: AiMcpStatelessAuthGuardVerdict;
  }

  export interface AiMcpStatelessIssuerStateHandleGuardSummaryInput {
    readonly posture: AiMcpStatelessIssuerStatePosture;
    readonly requireIssuerKeyedVault?: boolean | undefined;
    readonly flows?: readonly AiMcpStatelessAuthFlowAuditItem[] | undefined;
  }

  export interface AiMcpStatelessIssuerStateHandleGuardSummary {
    readonly posture: AiMcpStatelessIssuerStatePosture;
    readonly flowCount: number;
    readonly verifiedStatelessFlowCount: number;
    readonly issuerRotationWatchCount: number;
    readonly blockedMixupOrHandleTamperCount: number;
    readonly issuerKeyedVaultFlowCount: number;
    readonly safeToAuthorizeStatelessFlows: boolean;
  }

  function isValidHttpsIssuerIdentifier(issuerRaw: string | undefined): boolean {
    if (!issuerRaw) return false;
    const trimmed = issuerRaw.trim();
    if (!trimmed) return false;
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return false;
    }
    if (parsed.protocol !== 'https:') return false;
    if (parsed.search || parsed.hash || parsed.username || parsed.password) {
      return false;
    }
    return true;
  }

  export function isMixupOrUnboundStatelessMcpAuthFlow(
    item: Pick<
      AiMcpStatelessAuthFlowAuditItem,
      | 'expectedIssuer'
      | 'callbackIssParam'
      | 'credentialVaultKeyScheme'
      | 'authenticatedPrincipalSub'
      | 'requestStateBoundPrincipalSub'
      | 'requestStateParallelInFlightCount'
      | 'deprecatedMcpSessionIdHeaderPresent'
    >,
    requireIssuerKeyedVault = true,
  ): boolean {
    // RFC 9207 / MCP 2026-07-28 SEP-2468: exact character-by-character HTTPS iss check
    const rfc9207IssMixup =
      !isValidHttpsIssuerIdentifier(item.expectedIssuer) ||
      !item.callbackIssParam ||
      item.callbackIssParam !== item.expectedIssuer;

    // MCP 2026-07-28 SEP-2352: credentials MUST be keyed by (resourceUri, expectedIssuer)
    const resourceOnlyVaultLeak =
      requireIssuerKeyedVault &&
      item.credentialVaultKeyScheme === 'legacy-resource-only-keyed';

    // MCP 2026-07-28 stateless requestState handle: attacker-controlled at rest on client;
    // MUST match authenticated caller principal and MUST NOT be reused across parallel requests
    const unboundOrParallelRequestState =
      !item.authenticatedPrincipalSub.trim() ||
      !item.requestStateBoundPrincipalSub ||
      item.requestStateBoundPrincipalSub !== item.authenticatedPrincipalSub ||
      item.requestStateParallelInFlightCount > 1;

    return (
      rfc9207IssMixup ||
      resourceOnlyVaultLeak ||
      unboundOrParallelRequestState ||
      item.deprecatedMcpSessionIdHeaderPresent
    );
  }

  export function computeAiMcpStatelessIssuerStateHandleGuardSummary(
    input: AiMcpStatelessIssuerStateHandleGuardSummaryInput,
  ): AiMcpStatelessIssuerStateHandleGuardSummary {
    const flows = input.flows ?? [];
    const requireIssuerKeyedVault = input.requireIssuerKeyedVault ?? true;

    let verifiedStatelessFlowCount = 0;
    let issuerRotationWatchCount = 0;
    let blockedMixupOrHandleTamperCount = 0;
    let issuerKeyedVaultFlowCount = 0;

    for (const f of flows) {
      if (f.credentialVaultKeyScheme === 'resource-and-issuer-keyed') {
        issuerKeyedVaultFlowCount += 1;
      }
      const dangerous = isMixupOrUnboundStatelessMcpAuthFlow(
        f,
        requireIssuerKeyedVault,
      );
      if (
        dangerous ||
        f.verdict === 'oauth-iss-mixup-or-vault-leak-blocked' ||
        f.verdict === 'request-state-tamper-or-session-id-blocked' ||
        f.threatVector === 'rfc9207-missing-or-mismatched-iss-mixup' ||
        f.threatVector ===
          'unbound-or-parallel-reused-request-state-or-legacy-session-id'
      ) {
        blockedMixupOrHandleTamperCount += 1;
      } else if (
        f.protectedResourceIssuerRotated ||
        f.verdict === 'issuer-rotation-reauth-watch' ||
        f.threatVector === 'issuer-rotation-reauth-watch'
      ) {
        issuerRotationWatchCount += 1;
      } else {
        verifiedStatelessFlowCount += 1;
      }
    }

    return {
      posture: input.posture,
      flowCount: flows.length,
      verifiedStatelessFlowCount,
      issuerRotationWatchCount,
      blockedMixupOrHandleTamperCount,
      issuerKeyedVaultFlowCount,
      safeToAuthorizeStatelessFlows:
        blockedMixupOrHandleTamperCount === 0 &&
        issuerRotationWatchCount === 0 &&
        input.posture === 'stateless-iss-keyed-and-handle-principal-bound',
    };
  }

  export interface AiMcpStatelessIssuerStateHandleGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    statelessAuthPolicyProfile?: string | undefined;
    posture: AiMcpStatelessIssuerStatePosture;
    requireIssuerKeyedVault?: boolean | undefined;
    flows?: readonly AiMcpStatelessAuthFlowAuditItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onQuarantineMixupAndTamperedHandles?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onRekeyIssuerScopedCredentialVault?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedStatelessFlows?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectStatelessAuthFlow?:
      | ((flowId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<
          Readonly<Record<AiMcpStatelessIssuerStateHandleGuardSlot, string>>
        >
      | undefined;
    styles?:
      | Partial<
          Readonly<Record<AiMcpStatelessIssuerStateHandleGuardSlot, string>>
        >
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    KeyRound,
    LockKeyhole,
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
    statelessAuthPolicyProfile = 'mcp-2026-07-28-sep2468-rfc9207-iss-sep2352-vault-request-state-guard',
    posture,
    requireIssuerKeyedVault = true,
    flows = [],
    collapsible = true,
    defaultExpanded = true,
    onQuarantineMixupAndTamperedHandles,
    onRekeyIssuerScopedCredentialVault,
    onApproveVerifiedStatelessFlows,
    onInspectStatelessAuthFlow,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpStatelessIssuerStateHandleGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpStatelessIssuerStateHandleGuardSlot>(
      aiContext,
      'AiMcpStatelessIssuerStateHandleGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let flowFilter = $state<'all' | 'blocked' | 'watch' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpStatelessIssuerStateHandleGuardSummary({
      posture,
      requireIssuerKeyedVault,
      flows,
    }),
  );

  const visibleFlows = $derived(
    flowFilter === 'all'
      ? flows
      : flowFilter === 'blocked'
        ? flows.filter(
            (f) =>
              isMixupOrUnboundStatelessMcpAuthFlow(f, requireIssuerKeyedVault) ||
              f.verdict === 'oauth-iss-mixup-or-vault-leak-blocked' ||
              f.verdict === 'request-state-tamper-or-session-id-blocked',
          )
        : flowFilter === 'watch'
          ? flows.filter(
              (f) =>
                !isMixupOrUnboundStatelessMcpAuthFlow(
                  f,
                  requireIssuerKeyedVault,
                ) &&
                (f.verdict === 'issuer-rotation-reauth-watch' ||
                  f.protectedResourceIssuerRotated),
            )
          : flows.filter(
              (f) =>
                !isMixupOrUnboundStatelessMcpAuthFlow(
                  f,
                  requireIssuerKeyedVault,
                ) && f.verdict === 'stateless-iss-and-handle-verified',
            ),
  );

  function postureBadgeClass(p: AiMcpStatelessIssuerStatePosture): string {
    if (p === 'stateless-iss-keyed-and-handle-principal-bound') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'protected-resource-issuer-rotation-watch' ||
      p === 'auditing-mcp-stateless-iss-and-state-handles'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpStatelessIssuerStatePosture): string {
    if (!isZh) return p;
    if (p === 'stateless-iss-keyed-and-handle-principal-bound') {
      return 'RFC 9207 iss 隔离且无状态句柄已绑定主体';
    }
    if (p === 'protected-resource-issuer-rotation-watch') {
      return 'PRM 授权签发方切换重认证观察';
    }
    if (p === 'auditing-mcp-stateless-iss-and-state-handles') {
      return 'MCP 2026-07-28 iss 与 requestState 审计中';
    }
    return 'AS 混淆或未绑定 requestState 句柄已阻断';
  }

  function verdictBadgeClass(v: AiMcpStatelessAuthGuardVerdict): string {
    if (v === 'stateless-iss-and-handle-verified') {
      return 'bg-success/15 text-success';
    }
    if (v === 'issuer-rotation-reauth-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function handleQuarantine(): void {
    onQuarantineMixupAndTamperedHandles?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpStatelessIssuerStateHandleGuardCard',
      value: 'mcp_stateless_quarantine_iss_mixup_or_tampered_handle',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleRekeyVault(): void {
    onRekeyIssuerScopedCredentialVault?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpStatelessIssuerStateHandleGuardCard',
      value: 'mcp_stateless_rekey_issuer_scoped_credential_vault',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveVerifiedStatelessFlows?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpStatelessIssuerStateHandleGuardCard',
      value: 'mcp_stateless_approve_verified_flows',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(flowId: string): void {
    onInspectStatelessAuthFlow?.(flowId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpStatelessIssuerStateHandleGuardCard',
      value: `mcp_stateless_inspect_flow:${flowId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  data-slot="ai-mcp-stateless-issuer-state-handle-guard-card"
  data-testid="ai-mcp-stateless-issuer-state-handle-guard-card"
  data-posture={posture}
  data-auth-safe={summary.safeToAuthorizeStatelessFlows}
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
      <KeyRound class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {statelessAuthPolicyProfile} · issuerKeyedVault={requireIssuerKeyedVault}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-stateless-iss-posture-badge"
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
            ? '折叠或展开 MCP 无状态 iss 与 requestState 审计列表'
            : 'Toggle MCP stateless issuer and requestState audit list'}
          data-testid="mcp-stateless-iss-collapse-toggle"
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
    data-testid="mcp-stateless-iss-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '已绑定主体无状态流' : 'Verified Stateless Flows'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-stateless-iss-verified-count"
      >
        {summary.verifiedStatelessFlowCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? 'iss 混淆 / 句柄篡改阻断' : 'iss Mix-Up / Handle Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.blockedMixupOrHandleTamperCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-stateless-iss-blocked-count"
      >
        {summary.blockedMixupOrHandleTamperCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? 'PRM 签发方轮换观察' : 'PRM Issuer Rotation Watch'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.issuerRotationWatchCount > 0
            ? 'text-warning'
            : 'text-success',
        )}
        data-testid="mcp-stateless-iss-watch-count"
      >
        {summary.issuerRotationWatchCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '(Resource, Issuer) 双键凭据' : 'SEP-2352 Issuer-Keyed'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-stateless-iss-vault-count"
      >
        {summary.issuerKeyedVaultFlowCount}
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
            data-testid="mcp-stateless-iss-tab-{tab}"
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
              data-testid="mcp-stateless-iss-item-{item.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(item.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {item.resourceEndpointUri} [iss={item.callbackIssParam ?? 'missing'} / exp={item.expectedIssuer}]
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
                vault={item.credentialVaultKeyScheme} · sub={item.authenticatedPrincipalSub} (handle={item.requestStateBoundPrincipalSub ?? 'unbound'}, inFlight={item.requestStateParallelInFlightCount}) · legacySessionHdr={item.deprecatedMcpSessionIdHeaderPresent} · vector={item.threatVector}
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
    {#if onRekeyIssuerScopedCredentialVault}
      <button
        type="button"
        data-testid="mcp-stateless-iss-rekey-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleRekeyVault}
      >
        <LockKeyhole class="size-3.5" aria-hidden="true" />
        {isZh ? '重建 (Resource, Issuer) 凭据隔离' : 'Re-Key Issuer-Scoped Vault'}
      </button>
    {/if}

    {#if onQuarantineMixupAndTamperedHandles}
      <button
        type="button"
        data-testid="mcp-stateless-iss-quarantine-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleQuarantine}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '阻断 iss 混淆与越权句柄' : 'Quarantine Mix-Up & Tampered Handles'}
      </button>
    {/if}

    {#if onApproveVerifiedStatelessFlows}
      <button
        type="button"
        data-testid="mcp-stateless-iss-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '放行合规无状态授权流' : 'Approve Verified Stateless Flows'}
      </button>
    {/if}
  </footer>
</section>
