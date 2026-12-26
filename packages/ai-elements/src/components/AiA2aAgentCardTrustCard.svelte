<script module lang="ts">
  export type AiA2aAgentTrustSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'peers'
    | 'actions';

  export type AiA2aAuthScheme =
    | 'did-web-jws'
    | 'mtls-spiffe-svid'
    | 'bearer-unpinned';

  export type AiA2aPeerVerdict =
    | 'verified-peer'
    | 'unapproved-skill-claim'
    | 'jws-signature-invalid';

  export type AiA2aFederationPosture =
    | 'federation-verified'
    | 'capability-escalation-review'
    | 'peer-quarantined'
    | 'verifying-jws';

  export interface AiA2aPeerAgentItem {
    readonly id: string;
    readonly agentId: string;
    readonly wellKnownOrigin: string;
    readonly authScheme: AiA2aAuthScheme;
    readonly jwsSignatureValid: boolean;
    readonly claimedSkillCount: number;
    readonly maxDelegationDepth: number;
    readonly piiForwardingRequested: boolean;
    readonly verdict: AiA2aPeerVerdict;
  }

  export interface AiA2aAgentCardTrustSummaryInput {
    readonly posture: AiA2aFederationPosture;
    readonly maxAllowedDepth?: number | undefined;
    readonly peers?: readonly AiA2aPeerAgentItem[] | undefined;
  }

  export interface AiA2aAgentCardTrustSummary {
    readonly posture: AiA2aFederationPosture;
    readonly peerCount: number;
    readonly verifiedPeerCount: number;
    readonly escalatedSkillCount: number;
    readonly invalidSignatureCount: number;
    readonly piiForwardingPeerCount: number;
    readonly totalClaimedSkills: number;
    readonly delegationAllowed: boolean;
  }

  export function computeAiA2aAgentCardTrustSummary(
    input: AiA2aAgentCardTrustSummaryInput,
  ): AiA2aAgentCardTrustSummary {
    const peers = input.peers ?? [];
    const maxAllowedDepth = input.maxAllowedDepth ?? 3;
    let verifiedPeerCount = 0;
    let escalatedSkillCount = 0;
    let invalidSignatureCount = 0;
    let piiForwardingPeerCount = 0;
    let totalClaimedSkills = 0;

    for (const p of peers) {
      if (!p.jwsSignatureValid || p.verdict === 'jws-signature-invalid') {
        invalidSignatureCount += 1;
      } else if (
        p.verdict === 'unapproved-skill-claim' ||
        p.maxDelegationDepth > maxAllowedDepth
      ) {
        escalatedSkillCount += 1;
      } else {
        verifiedPeerCount += 1;
      }
      if (p.piiForwardingRequested) piiForwardingPeerCount += 1;
      totalClaimedSkills += Math.max(0, p.claimedSkillCount);
    }

    return {
      posture: input.posture,
      peerCount: peers.length,
      verifiedPeerCount,
      escalatedSkillCount,
      invalidSignatureCount,
      piiForwardingPeerCount,
      totalClaimedSkills,
      delegationAllowed:
        invalidSignatureCount === 0 &&
        input.posture !== 'peer-quarantined' &&
        input.posture !== 'verifying-jws',
    };
  }

  export interface AiA2aAgentCardTrustCardProps {
    federationId?: string | undefined;
    title: string;
    trustDomain?: string | undefined;
    posture: AiA2aFederationPosture;
    maxAllowedDepth?: number | undefined;
    peers?: readonly AiA2aPeerAgentItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onApproveFederation?: ((federationId: string | undefined) => void) | undefined;
    onQuarantineUntrustedPeers?:
      | ((federationId: string | undefined) => void)
      | undefined;
    onRefreshAgentCards?: ((federationId: string | undefined) => void) | undefined;
    onInspectPeer?:
      | ((peerId: string, federationId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiA2aAgentTrustSlot, string>>>
      | undefined;
    styles?: Partial<Readonly<Record<AiA2aAgentTrustSlot, string>>> | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    Network,
    RefreshCw,
    ShieldAlert,
    UserCheck,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import {
    resolveAISemanticContext,
    useAIProviderContext,
  } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    federationId,
    title,
    trustDomain = 'a2a-well-known-jws-v1',
    posture,
    maxAllowedDepth = 3,
    peers = [],
    collapsible = true,
    defaultExpanded = true,
    onApproveFederation,
    onQuarantineUntrustedPeers,
    onRefreshAgentCards,
    onInspectPeer,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiA2aAgentCardTrustCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiA2aAgentTrustSlot>(
      aiContext,
      'AiA2aAgentCardTrustCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let peerFilter = $state<'all' | 'untrusted' | 'pii'>('all');

  const summary = $derived(
    computeAiA2aAgentCardTrustSummary({
      posture,
      maxAllowedDepth,
      peers,
    }),
  );

  const visiblePeers = $derived(
    peerFilter === 'all'
      ? peers
      : peerFilter === 'pii'
        ? peers.filter((p) => p.piiForwardingRequested)
        : peers.filter(
            (p) =>
              !p.jwsSignatureValid ||
              p.verdict !== 'verified-peer' ||
              p.maxDelegationDepth > maxAllowedDepth,
          ),
  );

  function postureBadgeClass(p: AiA2aFederationPosture): string {
    if (p === 'federation-verified') return 'bg-success/15 text-success';
    if (p === 'capability-escalation-review' || p === 'verifying-jws') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiA2aFederationPosture): string {
    if (!isZh) return p;
    if (p === 'federation-verified') return 'A2A 联邦签名可信';
    if (p === 'capability-escalation-review') return '越权技能声明待审';
    if (p === 'verifying-jws') return 'JWS 卡片验签中';
    return '失信对端围栏隔离';
  }

  function verdictBadgeClass(v: AiA2aPeerVerdict): string {
    if (v === 'verified-peer') return 'bg-success/15 text-success';
    if (v === 'unapproved-skill-claim') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleApprove(): void {
    onApproveFederation?.(federationId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiA2aAgentCardTrustCard',
      value: 'a2a_trust_approve_federation',
      ...(federationId !== undefined ? { targetId: federationId } : {}),
    });
  }

  function handleQuarantine(): void {
    onQuarantineUntrustedPeers?.(federationId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiA2aAgentCardTrustCard',
      value: 'a2a_trust_quarantine_peers',
      ...(federationId !== undefined ? { targetId: federationId } : {}),
    });
  }

  function handleRefresh(): void {
    onRefreshAgentCards?.(federationId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiA2aAgentCardTrustCard',
      value: 'a2a_trust_refresh_cards',
      ...(federationId !== undefined ? { targetId: federationId } : {}),
    });
  }

  function handleInspect(peerId: string): void {
    onInspectPeer?.(peerId, federationId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiA2aAgentCardTrustCard',
      value: `a2a_trust_inspect_peer:${peerId}`,
      ...(federationId !== undefined ? { targetId: federationId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="a2a-agent-card-trust-card"
  data-posture={posture}
  data-delegation-allowed={summary.delegationAllowed ? 'true' : 'false'}
  data-testid="ai-a2a-agent-card-trust-card"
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
      <Network class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          domain: {trustDomain} · maxDepth={maxAllowedDepth}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="a2a-trust-posture-badge"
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
          aria-label={isZh ? '折叠或展开 A2A 对端代理列表' : 'Toggle A2A peer agent list'}
          data-testid="a2a-trust-collapse-toggle"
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
    data-testid="a2a-trust-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '验签可信对端' : 'Verified Peers'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-success"
        data-testid="a2a-trust-verified-count"
      >
        {summary.verifiedPeerCount}/{summary.peerCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '越权技能声明' : 'Skill Escalations'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.escalatedSkillCount > 0 ? 'text-warning' : 'text-foreground',
        )}
        data-testid="a2a-trust-escalated-count"
      >
        {summary.escalatedSkillCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? 'JWS 签名失效' : 'Invalid JWS'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.invalidSignatureCount > 0 ? 'text-destructive' : 'text-success',
        )}
        data-testid="a2a-trust-invalid-jws-count"
      >
        {summary.invalidSignatureCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '联邦技能总数' : 'Claimed Skills'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="a2a-trust-skills-count"
      >
        {summary.totalClaimedSkills}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.peers)}
      style={semantic.styles.peers}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'untrusted', 'pii'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={peerFilter === tab}
            data-testid="a2a-trust-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              peerFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (peerFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visiblePeers as p (p.id)}
          <li>
            <button
              type="button"
              data-testid="a2a-trust-item-{p.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(p.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {p.agentId} [{p.authScheme}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(p.verdict),
                  )}
                >
                  {p.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                origin={p.wellKnownOrigin} · jws={p.jwsSignatureValid ? 'valid' : 'invalid'} · skills={p.claimedSkillCount} · depth={p.maxDelegationDepth} · pii={p.piiForwardingRequested ? 'yes' : 'no'}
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
    {#if onRefreshAgentCards}
      <button
        type="button"
        data-testid="a2a-trust-refresh-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleRefresh}
      >
        <RefreshCw class="size-3.5" aria-hidden="true" />
        {isZh ? '刷新 Agent Card' : 'Refresh Agent Cards'}
      </button>
    {/if}

    {#if onQuarantineUntrustedPeers}
      <button
        type="button"
        data-testid="a2a-trust-quarantine-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleQuarantine}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '隔离失信对端' : 'Quarantine Untrusted Peers'}
      </button>
    {/if}

    {#if onApproveFederation}
      <button
        type="button"
        disabled={!summary.delegationAllowed}
        data-testid="a2a-trust-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
        onclick={handleApprove}
      >
        <UserCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '批准 A2A 联邦委派' : 'Approve Federation'}
      </button>
    {/if}
  </footer>
</section>
