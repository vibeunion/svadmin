<script module lang="ts">
  export type AiMultiAgentConsensusSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'rounds'
    | 'actions';

  export type AiConsensusVotingProtocol =
    | 'blind-independent-judge'
    | 'debate-cross-critique'
    | 'weighted-verifier-quorum'
    | 'unblinded-sequential';

  export type AiConsensusRoundVerdict =
    | 'independent-agreement'
    | 'minority-evidence-preserved'
    | 'sycophancy-collapse-flagged'
    | 'unverified-groupthink-blocked';

  export type AiMultiAgentConsensusPosture =
    | 'independent-consensus-verified'
    | 'sycophancy-convergence-watch'
    | 'groupthink-hallucination-blocked'
    | 'adjudicating-quorum';

  export interface AiConsensusRoundItem {
    readonly id: string;
    readonly roundTopic: string;
    readonly protocol: AiConsensusVotingProtocol;
    readonly participatingAgents: number;
    readonly agreementPct: number;
    readonly sycophancyFlipRatioPct: number;
    readonly minorityCitationCount: number;
    readonly verdict: AiConsensusRoundVerdict;
  }

  export interface AiMultiAgentConsensusSummaryInput {
    readonly posture: AiMultiAgentConsensusPosture;
    readonly maxSycophancyFlipPct?: number | undefined;
    readonly rounds?: readonly AiConsensusRoundItem[] | undefined;
  }

  export interface AiMultiAgentConsensusSummary {
    readonly posture: AiMultiAgentConsensusPosture;
    readonly roundCount: number;
    readonly meanAgreementPct: number;
    readonly sycophancyFlaggedCount: number;
    readonly groupthinkBlockedCount: number;
    readonly totalMinorityCitations: number;
    readonly safeToFinalizeQuorum: boolean;
  }

  export function computeAiMultiAgentConsensusSummary(
    input: AiMultiAgentConsensusSummaryInput,
  ): AiMultiAgentConsensusSummary {
    const rounds = input.rounds ?? [];
    const maxFlip = Math.max(5, input.maxSycophancyFlipPct ?? 25);

    let sumAgreement = 0;
    let sycophancyFlaggedCount = 0;
    let groupthinkBlockedCount = 0;
    let totalMinorityCitations = 0;

    for (const r of rounds) {
      sumAgreement += Math.max(0, Math.min(100, r.agreementPct));
      totalMinorityCitations += Math.max(0, r.minorityCitationCount);
      if (
        r.verdict === 'sycophancy-collapse-flagged' ||
        r.sycophancyFlipRatioPct >= maxFlip
      ) {
        sycophancyFlaggedCount += 1;
      }
      if (r.verdict === 'unverified-groupthink-blocked') {
        groupthinkBlockedCount += 1;
      }
    }

    const meanAgreementPct =
      rounds.length > 0
        ? Number((sumAgreement / rounds.length).toFixed(1))
        : 0;

    return {
      posture: input.posture,
      roundCount: rounds.length,
      meanAgreementPct,
      sycophancyFlaggedCount,
      groupthinkBlockedCount,
      totalMinorityCitations,
      safeToFinalizeQuorum:
        sycophancyFlaggedCount === 0 &&
        groupthinkBlockedCount === 0 &&
        input.posture !== 'groupthink-hallucination-blocked' &&
        input.posture !== 'adjudicating-quorum',
    };
  }

  export interface AiMultiAgentConsensusGuardCardProps {
    councilId?: string | undefined;
    title: string;
    arbiterModel?: string | undefined;
    posture: AiMultiAgentConsensusPosture;
    maxSycophancyFlipPct?: number | undefined;
    rounds?: readonly AiConsensusRoundItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onTriggerBlindJudge?: ((councilId: string | undefined) => void) | undefined;
    onReopenMinorityEvidence?:
      | ((councilId: string | undefined) => void)
      | undefined;
    onApproveConsensus?: ((councilId: string | undefined) => void) | undefined;
    onInspectRound?:
      | ((roundId: string, councilId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMultiAgentConsensusSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMultiAgentConsensusSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    EyeOff,
    Scale,
    ShieldCheck,
    Users,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import {
    resolveAISemanticContext,
    useAIProviderContext,
  } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    councilId,
    title,
    arbiterModel = 'arbiter-verifier-v2',
    posture,
    maxSycophancyFlipPct = 25,
    rounds = [],
    collapsible = true,
    defaultExpanded = true,
    onTriggerBlindJudge,
    onReopenMinorityEvidence,
    onApproveConsensus,
    onInspectRound,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMultiAgentConsensusGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMultiAgentConsensusSlot>(
      aiContext,
      'AiMultiAgentConsensusGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let roundFilter = $state<'all' | 'sycophancy' | 'blocked' | 'verified'>('all');

  const summary = $derived(
    computeAiMultiAgentConsensusSummary({
      posture,
      maxSycophancyFlipPct,
      rounds,
    }),
  );

  const visibleRounds = $derived(
    roundFilter === 'all'
      ? rounds
      : roundFilter === 'sycophancy'
        ? rounds.filter(
            (r) =>
              r.verdict === 'sycophancy-collapse-flagged' ||
              r.sycophancyFlipRatioPct >= maxSycophancyFlipPct,
          )
        : roundFilter === 'blocked'
          ? rounds.filter((r) => r.verdict === 'unverified-groupthink-blocked')
          : rounds.filter(
              (r) =>
                r.verdict === 'independent-agreement' ||
                r.verdict === 'minority-evidence-preserved',
            ),
  );

  function postureBadgeClass(p: AiMultiAgentConsensusPosture): string {
    if (p === 'independent-consensus-verified') {
      return 'bg-success/15 text-success';
    }
    if (p === 'sycophancy-convergence-watch' || p === 'adjudicating-quorum') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMultiAgentConsensusPosture): string {
    if (!isZh) return p;
    if (p === 'independent-consensus-verified') return '独立盲审共识已核验';
    if (p === 'sycophancy-convergence-watch') return '迎合趋同风险预警';
    if (p === 'adjudicating-quorum') return '多智能体仲裁中';
    return '群体迷思幻觉已拦截';
  }

  function verdictBadgeClass(v: AiConsensusRoundVerdict): string {
    if (v === 'independent-agreement') return 'bg-success/15 text-success';
    if (v === 'minority-evidence-preserved') return 'bg-info/15 text-info';
    if (v === 'sycophancy-collapse-flagged') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleBlindJudge(): void {
    onTriggerBlindJudge?.(councilId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMultiAgentConsensusGuardCard',
      value: 'consensus_trigger_blind_judge',
      ...(councilId !== undefined ? { targetId: councilId } : {}),
    });
  }

  function handleReopenMinority(): void {
    onReopenMinorityEvidence?.(councilId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMultiAgentConsensusGuardCard',
      value: 'consensus_reopen_minority_evidence',
      ...(councilId !== undefined ? { targetId: councilId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveConsensus?.(councilId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMultiAgentConsensusGuardCard',
      value: 'consensus_approve_quorum',
      ...(councilId !== undefined ? { targetId: councilId } : {}),
    });
  }

  function handleInspect(roundId: string): void {
    onInspectRound?.(roundId, councilId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMultiAgentConsensusGuardCard',
      value: `consensus_inspect_round:${roundId}`,
      ...(councilId !== undefined ? { targetId: councilId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="multi-agent-consensus-guard-card"
  data-posture={posture}
  data-quorum-safe={summary.safeToFinalizeQuorum ? 'true' : 'false'}
  data-testid="ai-multi-agent-consensus-guard-card"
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
      <Users class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {arbiterModel} · meanAgree {summary.meanAgreementPct}% · maxFlipCap {maxSycophancyFlipPct}%
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="consensus-guard-posture-badge"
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
          aria-label={isZh ? '折叠或展开辩论轮次列表' : 'Toggle consensus rounds'}
          data-testid="consensus-guard-collapse-toggle"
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
    data-testid="consensus-guard-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '平均共识一致率' : 'Mean Agreement'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="consensus-guard-mean-agreement"
      >
        {summary.meanAgreementPct}%
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '迎合坍塌轮次' : 'Sycophancy Flagged'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.sycophancyFlaggedCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="consensus-guard-sycophancy-count"
      >
        {summary.sycophancyFlaggedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '群体迷思阻断数' : 'Groupthink Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.groupthinkBlockedCount > 0 ? 'text-destructive' : 'text-success',
        )}
        data-testid="consensus-guard-blocked-count"
      >
        {summary.groupthinkBlockedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '少数派证据引用' : 'Minority Citations'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="consensus-guard-minority-citations"
      >
        {summary.totalMinorityCitations}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.rounds)}
      style={semantic.styles.rounds}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'sycophancy', 'blocked', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={roundFilter === tab}
            data-testid="consensus-guard-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              roundFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (roundFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleRounds as rd (rd.id)}
          <li>
            <button
              type="button"
              data-testid="consensus-guard-item-{rd.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(rd.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {rd.roundTopic} [{rd.protocol}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(rd.verdict),
                  )}
                >
                  {rd.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                agents={rd.participatingAgents} · agree={rd.agreementPct}% · sycophancyFlip={rd.sycophancyFlipRatioPct}% · minorityCitations={rd.minorityCitationCount}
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
    {#if onReopenMinorityEvidence}
      <button
        type="button"
        data-testid="consensus-guard-minority-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleReopenMinority}
      >
        <Scale class="size-3.5" aria-hidden="true" />
        {isZh ? '重审少数派证据' : 'Reopen Minority Evidence'}
      </button>
    {/if}

    {#if onTriggerBlindJudge}
      <button
        type="button"
        data-testid="consensus-guard-blind-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-warning/40 bg-warning/10 px-2.5 text-xs font-medium text-warning transition-colors hover:bg-warning/20"
        onclick={handleBlindJudge}
      >
        <EyeOff class="size-3.5" aria-hidden="true" />
        {isZh ? '启动独立盲审重裁' : 'Trigger Blind Re-Judge'}
      </button>
    {/if}

    {#if onApproveConsensus}
      <button
        type="button"
        data-testid="consensus-guard-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '签发核验共识结论' : 'Approve Verified Consensus'}
      </button>
    {/if}
  </footer>
</section>
