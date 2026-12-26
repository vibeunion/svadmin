<script module lang="ts">
  export type AiRagGroundingSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'claims'
    | 'actions';

  export type AiRagEntailmentVerdict =
    | 'entailed'
    | 'partially-supported'
    | 'contradicted'
    | 'stale-source';

  export type AiRagGroundingPosture =
    | 'fully-grounded'
    | 'partial-attribution'
    | 'hallucination-quarantined'
    | 'verifying-nli';

  export interface AiRagClaimAttribution {
    readonly id: string;
    readonly claimText: string;
    readonly sourceDocumentId: string;
    readonly sourceTitle: string;
    readonly entailmentScorePercent: number;
    readonly sourceFreshnessDays: number;
    readonly maxAllowedFreshnessDays: number;
    readonly verdict: AiRagEntailmentVerdict;
  }

  export interface AiRagCitationGroundingSummaryInput {
    readonly posture: AiRagGroundingPosture;
    readonly claims?: readonly AiRagClaimAttribution[] | undefined;
  }

  export interface AiRagCitationGroundingSummary {
    readonly posture: AiRagGroundingPosture;
    readonly totalClaims: number;
    readonly entailedCount: number;
    readonly partialCount: number;
    readonly contradictedCount: number;
    readonly staleSourceCount: number;
    readonly faithfulnessPercent: number;
    readonly averageEntailmentPercent: number;
    readonly deliveryAllowed: boolean;
  }

  export function computeAiRagCitationGroundingSummary(
    input: AiRagCitationGroundingSummaryInput,
  ): AiRagCitationGroundingSummary {
    const claims = input.claims ?? [];
    let entailedCount = 0;
    let partialCount = 0;
    let contradictedCount = 0;
    let staleSourceCount = 0;
    let entailmentSum = 0;

    for (const c of claims) {
      entailmentSum += Math.max(0, Math.min(100, c.entailmentScorePercent));
      const isStale =
        c.verdict === 'stale-source' ||
        c.sourceFreshnessDays > c.maxAllowedFreshnessDays;

      if (c.verdict === 'contradicted') {
        contradictedCount += 1;
      } else if (isStale) {
        staleSourceCount += 1;
      } else if (c.verdict === 'partially-supported') {
        partialCount += 1;
      } else {
        entailedCount += 1;
      }
    }

    const total = claims.length;
    const faithfulnessPercent =
      total > 0 ? Number(((entailedCount / total) * 100).toFixed(1)) : 100;
    const averageEntailmentPercent =
      total > 0 ? Number((entailmentSum / total).toFixed(1)) : 100;

    return {
      posture: input.posture,
      totalClaims: total,
      entailedCount,
      partialCount,
      contradictedCount,
      staleSourceCount,
      faithfulnessPercent,
      averageEntailmentPercent,
      deliveryAllowed:
        contradictedCount === 0 &&
        input.posture !== 'hallucination-quarantined' &&
        input.posture !== 'verifying-nli',
    };
  }

  export interface AiRagCitationGroundingCardProps {
    responseId?: string | undefined;
    title: string;
    corpusName?: string | undefined;
    nliJudgeModel?: string | undefined;
    posture: AiRagGroundingPosture;
    claims?: readonly AiRagClaimAttribution[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onApproveAnswer?: ((responseId: string | undefined) => void) | undefined;
    onQuarantineHallucination?: ((responseId: string | undefined) => void) | undefined;
    onReindexStaleSources?: ((responseId: string | undefined) => void) | undefined;
    onInspectClaim?:
      | ((claimId: string, responseId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiRagGroundingSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiRagGroundingSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    BookOpenCheck,
    CheckCircle2,
    ChevronDown,
    RefreshCw,
    ShieldAlert,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import {
    resolveAISemanticContext,
    useAIProviderContext,
  } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    responseId,
    title,
    corpusName = 'enterprise-knowledge-graph-v4',
    nliJudgeModel = 'nli-entailment-verifier-v3',
    posture,
    claims = [],
    collapsible = true,
    defaultExpanded = true,
    onApproveAnswer,
    onQuarantineHallucination,
    onReindexStaleSources,
    onInspectClaim,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiRagCitationGroundingCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiRagGroundingSemanticSlot>(
      aiContext,
      'AiRagCitationGroundingCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let claimFilter = $state<'all' | 'ungrounded' | 'stale'>('all');

  const summary = $derived(
    computeAiRagCitationGroundingSummary({
      posture,
      claims,
    }),
  );

  const visibleClaims = $derived(
    claimFilter === 'all'
      ? claims
      : claimFilter === 'stale'
        ? claims.filter(
            (c) =>
              c.verdict === 'stale-source' ||
              c.sourceFreshnessDays > c.maxAllowedFreshnessDays,
          )
        : claims.filter((c) => c.verdict !== 'entailed'),
  );

  function postureBadgeClass(p: AiRagGroundingPosture): string {
    if (p === 'fully-grounded') return 'bg-success/15 text-success';
    if (p === 'partial-attribution' || p === 'verifying-nli') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiRagGroundingPosture): string {
    if (!isZh) return p;
    if (p === 'fully-grounded') return '引文全量证实';
    if (p === 'partial-attribution') return '部分引文归因';
    if (p === 'verifying-nli') return 'NLI 蕴涵核验中';
    return '幻觉隔离拦截';
  }

  function verdictBadgeClass(v: AiRagEntailmentVerdict): string {
    if (v === 'entailed') return 'bg-success/15 text-success';
    if (v === 'partially-supported' || v === 'stale-source') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function handleApproveAnswer(): void {
    onApproveAnswer?.(responseId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiRagCitationGroundingCard',
      value: 'rag_approve_answer',
      ...(responseId !== undefined ? { targetId: responseId } : {}),
    });
  }

  function handleQuarantine(): void {
    onQuarantineHallucination?.(responseId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiRagCitationGroundingCard',
      value: 'rag_quarantine_hallucination',
      ...(responseId !== undefined ? { targetId: responseId } : {}),
    });
  }

  function handleReindexStale(): void {
    onReindexStaleSources?.(responseId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiRagCitationGroundingCard',
      value: 'rag_reindex_stale_sources',
      ...(responseId !== undefined ? { targetId: responseId } : {}),
    });
  }

  function handleInspectClaim(claimId: string): void {
    onInspectClaim?.(claimId, responseId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiRagCitationGroundingCard',
      value: `rag_inspect_claim:${claimId}`,
      ...(responseId !== undefined ? { targetId: responseId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="rag-citation-grounding-card"
  data-posture={posture}
  data-delivery-allowed={summary.deliveryAllowed ? 'true' : 'false'}
  data-testid="ai-rag-citation-grounding-card"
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
      <BookOpenCheck class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {corpusName} · judge: {nliJudgeModel}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="rag-grounding-posture-badge"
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
          aria-label={isZh ? '折叠或展开引文核验明细' : 'Toggle RAG grounding claims'}
          data-testid="rag-grounding-collapse-toggle"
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
    data-testid="rag-grounding-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '引文忠实度' : 'Faithfulness'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="rag-faithfulness-pct"
      >
        {summary.faithfulnessPercent}%
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '平均蕴涵得分' : 'Avg NLI Entailment'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="rag-avg-entailment-pct"
      >
        {summary.averageEntailmentPercent}%
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '矛盾幻觉断言' : 'Contradicted'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.contradictedCount > 0 ? 'text-destructive' : 'text-success',
        )}
        data-testid="rag-contradicted-count"
      >
        {summary.contradictedCount} / {summary.totalClaims}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '过期知识源' : 'Stale Citations'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.staleSourceCount > 0 ? 'text-warning' : 'text-foreground',
        )}
        data-testid="rag-stale-count"
      >
        {summary.staleSourceCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.claims)}
      style={semantic.styles.claims}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'ungrounded', 'stale'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={claimFilter === tab}
            data-testid="rag-claim-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              claimFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (claimFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleClaims as claim (claim.id)}
          <li>
            <button
              type="button"
              data-testid="rag-claim-item-{claim.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspectClaim(claim.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-medium text-foreground">
                  {claim.claimText}
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(claim.verdict),
                  )}
                >
                  {claim.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                [{claim.sourceDocumentId}] {claim.sourceTitle} · NLI {claim.entailmentScorePercent}% · age {claim.sourceFreshnessDays}d / max {claim.maxAllowedFreshnessDays}d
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
    {#if onReindexStaleSources}
      <button
        type="button"
        data-testid="rag-reindex-stale-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleReindexStale}
      >
        <RefreshCw class="size-3.5" aria-hidden="true" />
        {isZh ? '重索引过期源' : 'Re-index Stale Sources'}
      </button>
    {/if}

    {#if onQuarantineHallucination}
      <button
        type="button"
        data-testid="rag-quarantine-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleQuarantine}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '隔离幻觉响应' : 'Quarantine Hallucination'}
      </button>
    {/if}

    {#if onApproveAnswer}
      <button
        type="button"
        disabled={!summary.deliveryAllowed}
        data-testid="rag-approve-answer-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
        onclick={handleApproveAnswer}
      >
        <CheckCircle2 class="size-3.5" aria-hidden="true" />
        {isZh ? '放行已证实回答' : 'Deliver Grounded Answer'}
      </button>
    {/if}
  </footer>
</section>
