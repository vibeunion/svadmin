<script module lang="ts">
  export type CitationVerificationSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'filters'
    | 'claims'
    | 'actions';

  export type CitationClaimVerdict =
    | 'supported'
    | 'partial'
    | 'contradicted'
    | 'unverified';

  export interface CitationClaimEntry {
    readonly id: string;
    readonly claimText: string;
    readonly verdict: CitationClaimVerdict;
    readonly sourceId?: string | undefined;
    readonly sourceTitle?: string | undefined;
    readonly sourceUrl?: string | undefined;
    readonly sourceQuote?: string | undefined;
    readonly confidence?: number | undefined;
    readonly rationale?: string | undefined;
  }

  export interface CitationVerificationSummary {
    readonly totalClaims: number;
    readonly supportedCount: number;
    readonly partialCount: number;
    readonly contradictedCount: number;
    readonly unverifiedCount: number;
    readonly groundingScorePercent: number;
    readonly overallStatus: 'grounded' | 'caution' | 'hallucination-risk';
  }

  export function computeCitationVerificationSummary(
    claims: readonly CitationClaimEntry[],
  ): CitationVerificationSummary {
    let supportedCount = 0;
    let partialCount = 0;
    let contradictedCount = 0;
    let unverifiedCount = 0;

    for (const c of claims) {
      if (c.verdict === 'supported') supportedCount += 1;
      else if (c.verdict === 'partial') partialCount += 1;
      else if (c.verdict === 'contradicted') contradictedCount += 1;
      else unverifiedCount += 1;
    }

    const totalClaims = claims.length;
    const groundingScorePercent =
      totalClaims > 0
        ? Number((((supportedCount + partialCount * 0.5) / totalClaims) * 100).toFixed(1))
        : 100;

    const overallStatus =
      contradictedCount > 0
        ? 'hallucination-risk'
        : unverifiedCount > 0 || partialCount > 0
          ? 'caution'
          : 'grounded';

    return {
      totalClaims,
      supportedCount,
      partialCount,
      contradictedCount,
      unverifiedCount,
      groundingScorePercent,
      overallStatus,
    };
  }

  export interface CitationVerificationCardProps {
    verificationId?: string | undefined;
    title: string;
    subtitle?: string | undefined;
    claims: readonly CitationClaimEntry[];
    defaultFilter?: ('all' | CitationClaimVerdict) | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onInspectSource?: ((claim: CitationClaimEntry) => void) | undefined;
    onFlagClaim?: ((claim: CitationClaimEntry) => void) | undefined;
    onReverify?: (() => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<CitationVerificationSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<CitationVerificationSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    AlertTriangle,
    CheckCircle2,
    ChevronDown,
    ExternalLink,
    Flag,
    HelpCircle,
    RefreshCw,
    ShieldCheck,
    XCircle,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    verificationId,
    title,
    subtitle,
    claims,
    defaultFilter = 'all',
    collapsible = true,
    defaultExpanded = true,
    onInspectSource,
    onFlagClaim,
    onReverify,
    classNames,
    styles,
    class: className = '',
    style,
  }: CitationVerificationCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<CitationVerificationSemanticSlot>(
      aiContext,
      'CitationVerificationCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let activeFilter = $state<'all' | CitationClaimVerdict>(untrack(() => defaultFilter));
  let openQuoteIds = $state<Record<string, boolean>>({});
  let flaggedIds = $state<Record<string, boolean>>({});

  const summary = $derived(computeCitationVerificationSummary(claims));
  const filteredClaims = $derived(
    activeFilter === 'all'
      ? claims
      : claims.filter((c) => c.verdict === activeFilter),
  );

  function overallBadgeClass(status: CitationVerificationSummary['overallStatus']): string {
    if (status === 'hallucination-risk') return 'bg-destructive/15 text-destructive';
    if (status === 'caution') return 'bg-warning/15 text-warning';
    return 'bg-success/15 text-success';
  }

  function overallStatusLabel(status: CitationVerificationSummary['overallStatus']): string {
    if (status === 'hallucination-risk') return isZh ? '存在事实冲突' : 'Contradiction Risk';
    if (status === 'caution') return isZh ? '部分待核实' : 'Needs Review';
    return isZh ? '引用已对齐' : 'Grounded';
  }

  function verdictBadgeClass(verdict: CitationClaimVerdict): string {
    if (verdict === 'supported') return 'bg-success/15 text-success';
    if (verdict === 'partial') return 'bg-warning/15 text-warning';
    if (verdict === 'contradicted') return 'bg-destructive/15 text-destructive';
    return 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground';
  }

  function verdictLabel(verdict: CitationClaimVerdict): string {
    if (verdict === 'supported') return isZh ? '完全支撑' : 'Supported';
    if (verdict === 'partial') return isZh ? '部分支撑' : 'Partial';
    if (verdict === 'contradicted') return isZh ? '事实冲突' : 'Contradicted';
    return isZh ? '未检出依据' : 'Unverified';
  }

  function toggleQuoteDrawer(claimId: string): void {
    openQuoteIds = { ...openQuoteIds, [claimId]: !openQuoteIds[claimId] };
  }

  function handleInspectSource(claim: CitationClaimEntry): void {
    onInspectSource?.(claim);
    if (claim.sourceId) {
      aiContext.telemetry.onSourceClick?.({
        component: 'CitationVerificationCard',
        sourceKey: claim.sourceId,
        ...(claim.sourceTitle !== undefined ? { title: claim.sourceTitle } : {}),
        ...(claim.sourceUrl !== undefined ? { url: claim.sourceUrl } : {}),
      });
    }
    aiContext.telemetry.onFeedback?.({
      component: 'CitationVerificationCard',
      value: `inspect:${claim.id}`,
      ...(verificationId !== undefined ? { targetId: verificationId } : {}),
    });
  }

  function handleFlagClaim(claim: CitationClaimEntry): void {
    flaggedIds = { ...flaggedIds, [claim.id]: true };
    onFlagClaim?.(claim);
    aiContext.telemetry.onFeedback?.({
      component: 'CitationVerificationCard',
      value: `flag:${claim.id}`,
      ...(verificationId !== undefined ? { targetId: verificationId } : {}),
    });
  }

  function handleReverify(): void {
    onReverify?.();
    aiContext.telemetry.onFeedback?.({
      component: 'CitationVerificationCard',
      value: 'reverify',
      ...(verificationId !== undefined ? { targetId: verificationId } : {}),
    });
  }

  const filterTabs = $derived([
    { key: 'all' as const, label: isZh ? '全部' : 'All', count: summary.totalClaims },
    { key: 'supported' as const, label: isZh ? '已支撑' : 'Supported', count: summary.supportedCount },
    { key: 'partial' as const, label: isZh ? '部分' : 'Partial', count: summary.partialCount },
    { key: 'contradicted' as const, label: isZh ? '冲突' : 'Contradicted', count: summary.contradictedCount },
    { key: 'unverified' as const, label: isZh ? '待核实' : 'Unverified', count: summary.unverifiedCount },
  ]);
</script>

<section
  aria-label={title}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-3.5 text-foreground shadow-xs',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="CitationVerificationCard"
  data-slot="citation-verification-root"
  data-expanded={expanded ? 'true' : 'false'}
  data-status={summary.overallStatus}
  data-testid="ai-citation-verification-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="citation-verification-header"
  >
    <div class="flex min-w-0 flex-1 items-start gap-2">
      <ShieldCheck class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col gap-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
          <span
            data-testid="ai-citation-status-badge"
            class={cn(
              'rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums',
              overallBadgeClass(summary.overallStatus),
            )}
          >
            {summary.groundingScorePercent}% · {overallStatusLabel(summary.overallStatus)}
          </span>
        </div>
        {#if subtitle}
          <p class="m-0 text-xs text-muted-foreground">{subtitle}</p>
        {/if}
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起引用核验卡' : 'Collapse citation verification')
          : (isZh ? '展开引用核验卡' : 'Expand citation verification')}
        data-testid="ai-citation-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn(
            'size-3.5 transition-transform duration-150 motion-reduce:transition-none',
            !expanded && '-rotate-90',
          )}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-1.5', semantic.classes['summary'])}
      style={semantic.styles['summary']}
      data-slot="citation-verification-summary"
    >
      <div class="flex h-2 w-full overflow-hidden rounded-full bg-[var(--svadmin-fill-2,var(--muted))]" aria-hidden="true">
        {#if summary.totalClaims > 0}
          {#if summary.supportedCount > 0}
            <div
              class="h-full bg-success"
              style:width={`${(summary.supportedCount / summary.totalClaims) * 100}%`}
            ></div>
          {/if}
          {#if summary.partialCount > 0}
            <div
              class="h-full bg-warning"
              style:width={`${(summary.partialCount / summary.totalClaims) * 100}%`}
            ></div>
          {/if}
          {#if summary.contradictedCount > 0}
            <div
              class="h-full bg-destructive"
              style:width={`${(summary.contradictedCount / summary.totalClaims) * 100}%`}
            ></div>
          {/if}
        {/if}
      </div>
    </div>

    <div
      role="tablist"
      aria-label={isZh ? '按核验结论筛选' : 'Filter by verification verdict'}
      class={cn('flex flex-wrap items-center gap-1.5', semantic.classes['filters'])}
      style={semantic.styles['filters']}
      data-slot="citation-verification-filters"
    >
      {#each filterTabs as tab (tab.key)}
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === tab.key}
          data-testid="ai-citation-filter-{tab.key}"
          class={cn(
            'inline-flex cursor-pointer items-center gap-1 rounded-[2px] border-0 px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors',
            activeFilter === tab.key
              ? 'bg-primary text-primary-foreground'
              : 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground hover:text-foreground',
          )}
          onclick={() => {
            activeFilter = tab.key;
          }}
        >
          <span>{tab.label}</span>
          <span class="font-mono text-[10px] opacity-85">{tab.count}</span>
        </button>
      {/each}
    </div>

    <ul
      class={cn('m-0 flex list-none flex-col gap-2 p-0', semantic.classes['claims'])}
      style={semantic.styles['claims']}
      data-slot="citation-verification-claims"
    >
      {#each filteredClaims as claim (claim.id)}
        {@const quoteOpen = Boolean(openQuoteIds[claim.id])}
        {@const isFlagged = Boolean(flaggedIds[claim.id])}
        <li
          data-testid="ai-citation-claim-{claim.id}"
          class="flex flex-col gap-2 rounded-[4px] border border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/35 p-2.5 text-xs"
        >
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="flex min-w-0 flex-1 items-start gap-2">
              {#if claim.verdict === 'supported'}
                <CheckCircle2 class="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden="true" />
              {:else if claim.verdict === 'partial'}
                <AlertTriangle class="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden="true" />
              {:else if claim.verdict === 'contradicted'}
                <XCircle class="mt-0.5 size-3.5 shrink-0 text-destructive" aria-hidden="true" />
              {:else}
                <HelpCircle class="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              {/if}
              <div class="flex min-w-0 flex-1 flex-col gap-1">
                <p class="m-0 leading-relaxed font-medium text-foreground">{claim.claimText}</p>
                <div class="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span class={cn('rounded-[2px] px-1.5 py-0.5 font-medium', verdictBadgeClass(claim.verdict))}>
                    {verdictLabel(claim.verdict)}
                  </span>
                  {#if claim.sourceTitle || claim.sourceId}
                    <span class="truncate font-mono">
                      [{claim.sourceId ?? 'src'}] {claim.sourceTitle ?? ''}
                    </span>
                  {/if}
                  {#if typeof claim.confidence === 'number'}
                    <span class="font-mono tabular-nums">
                      {Math.round(claim.confidence * 100)}% conf
                    </span>
                  {/if}
                </div>
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-1">
              {#if claim.sourceQuote || claim.rationale}
                <button
                  type="button"
                  data-testid="ai-citation-expand-{claim.id}"
                  class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                  onclick={() => toggleQuoteDrawer(claim.id)}
                >
                  {quoteOpen ? (isZh ? '收起原文' : 'Hide quote') : (isZh ? '比对原文' : 'Evidence')}
                </button>
              {/if}
              {#if onInspectSource && (claim.sourceId || claim.sourceUrl)}
                <button
                  type="button"
                  data-testid="ai-citation-inspect-{claim.id}"
                  class="inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground transition-colors hover:border-primary/60"
                  onclick={() => handleInspectSource(claim)}
                >
                  <ExternalLink class="size-3" aria-hidden="true" />
                  <span>{isZh ? '溯源' : 'Source'}</span>
                </button>
              {/if}
              {#if onFlagClaim}
                <button
                  type="button"
                  data-testid="ai-citation-flag-{claim.id}"
                  class={cn(
                    'inline-flex cursor-pointer items-center gap-1 rounded-[2px] border px-2 py-0.5 text-[11px] transition-colors',
                    isFlagged
                      ? 'border-destructive/40 bg-destructive/15 text-destructive'
                      : 'border-border bg-card text-muted-foreground hover:text-destructive',
                  )}
                  onclick={() => handleFlagClaim(claim)}
                >
                  <Flag class="size-3" aria-hidden="true" />
                  <span>{isFlagged ? (isZh ? '已标记' : 'Flagged') : (isZh ? '标记异常' : 'Flag')}</span>
                </button>
              {/if}
            </div>
          </div>

          {#if quoteOpen && (claim.sourceQuote || claim.rationale)}
            <div
              data-testid="ai-citation-evidence-{claim.id}"
              class="flex flex-col gap-1 rounded-[2px] border-s-2 border-primary bg-card px-2.5 py-2 text-[11px]"
            >
              {#if claim.sourceQuote}
                <blockquote class="m-0 font-mono text-foreground italic">
                  "{claim.sourceQuote}"
                </blockquote>
              {/if}
              {#if claim.rationale}
                <p class="m-0 text-muted-foreground">{claim.rationale}</p>
              {/if}
            </div>
          {/if}
        </li>
      {/each}
    </ul>

    {#if onReverify}
      <footer
        class={cn('flex items-center justify-between gap-2 pt-0.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="citation-verification-actions"
      >
        <span class="text-[11px] text-muted-foreground">
          {isZh
            ? `共核验 ${summary.totalClaims} 条断言，支撑 ${summary.supportedCount} 条`
            : `${summary.supportedCount} of ${summary.totalClaims} claims fully supported`}
        </span>
        <button
          type="button"
          data-testid="ai-citation-reverify"
          class="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
          onclick={handleReverify}
        >
          <RefreshCw class="size-3" aria-hidden="true" />
          <span>{isZh ? '重新核验' : 'Re-verify Claims'}</span>
        </button>
      </footer>
    {/if}
  {/if}
</section>
