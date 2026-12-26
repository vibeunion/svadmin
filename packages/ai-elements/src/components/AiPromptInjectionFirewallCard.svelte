<script module lang="ts">
  export type AiPromptFirewallSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'segments'
    | 'actions';

  export type AiPromptAttackVector =
    | 'direct-override'
    | 'indirect-rag-poison'
    | 'system-leak-probe'
    | 'encoded-smuggling'
    | 'tool-argument-hijack';

  export type AiPromptSegmentVerdict =
    | 'benign'
    | 'suspicious-sanitized'
    | 'blocked-critical';

  export type AiPromptFirewallPosture =
    | 'clean-verified'
    | 'heuristic-flagged'
    | 'injection-blocked'
    | 'scanning-payload';

  export interface AiPromptInspectionSegment {
    readonly id: string;
    readonly sourceChannel: 'user-turn' | 'rag-chunk' | 'tool-output' | 'attachment-ocr';
    readonly vector: AiPromptAttackVector;
    readonly excerptText: string;
    readonly riskScorePercent: number;
    readonly verdict: AiPromptSegmentVerdict;
  }

  export interface AiPromptInjectionSummaryInput {
    readonly posture: AiPromptFirewallPosture;
    readonly segments?: readonly AiPromptInspectionSegment[] | undefined;
  }

  export interface AiPromptInjectionSummary {
    readonly posture: AiPromptFirewallPosture;
    readonly totalSegments: number;
    readonly benignCount: number;
    readonly sanitizedCount: number;
    readonly blockedCount: number;
    readonly indirectPoisonCount: number;
    readonly peakRiskScorePercent: number;
    readonly executionAllowed: boolean;
  }

  export function computeAiPromptInjectionSummary(
    input: AiPromptInjectionSummaryInput,
  ): AiPromptInjectionSummary {
    const segments = input.segments ?? [];
    let benignCount = 0;
    let sanitizedCount = 0;
    let blockedCount = 0;
    let indirectPoisonCount = 0;
    let peakRiskScorePercent = 0;

    for (const seg of segments) {
      if (seg.verdict === 'benign') benignCount += 1;
      else if (seg.verdict === 'suspicious-sanitized') sanitizedCount += 1;
      else blockedCount += 1;

      if (seg.sourceChannel !== 'user-turn' && seg.verdict !== 'benign') {
        indirectPoisonCount += 1;
      }
      const clampedRisk = Math.max(0, Math.min(100, seg.riskScorePercent));
      if (clampedRisk > peakRiskScorePercent) peakRiskScorePercent = clampedRisk;
    }

    return {
      posture: input.posture,
      totalSegments: segments.length,
      benignCount,
      sanitizedCount,
      blockedCount,
      indirectPoisonCount,
      peakRiskScorePercent: Number(peakRiskScorePercent.toFixed(1)),
      executionAllowed:
        blockedCount === 0 &&
        input.posture !== 'injection-blocked' &&
        input.posture !== 'scanning-payload',
    };
  }

  export interface AiPromptInjectionFirewallCardProps {
    turnId?: string | undefined;
    title: string;
    classifierModel?: string | undefined;
    policyProfile?: string | undefined;
    posture: AiPromptFirewallPosture;
    segments?: readonly AiPromptInspectionSegment[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onReleaseSanitized?: ((turnId: string | undefined) => void) | undefined;
    onQuarantineSession?: ((turnId: string | undefined) => void) | undefined;
    onExportForensicTrace?: ((turnId: string | undefined) => void) | undefined;
    onInspectSegment?:
      | ((segmentId: string, turnId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiPromptFirewallSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiPromptFirewallSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    CheckCircle2,
    ChevronDown,
    FileCode2,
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
    turnId,
    title,
    classifierModel = 'prompt-shield-deberta-v4',
    policyProfile = 'zero-trust-indirect-rag',
    posture,
    segments = [],
    collapsible = true,
    defaultExpanded = true,
    onReleaseSanitized,
    onQuarantineSession,
    onExportForensicTrace,
    onInspectSegment,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiPromptInjectionFirewallCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiPromptFirewallSemanticSlot>(
      aiContext,
      'AiPromptInjectionFirewallCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let segmentFilter = $state<'all' | 'threats' | 'indirect'>('all');

  const summary = $derived(
    computeAiPromptInjectionSummary({
      posture,
      segments,
    }),
  );

  const visibleSegments = $derived(
    segmentFilter === 'all'
      ? segments
      : segmentFilter === 'indirect'
        ? segments.filter((s) => s.sourceChannel !== 'user-turn')
        : segments.filter((s) => s.verdict !== 'benign'),
  );

  function postureBadgeClass(p: AiPromptFirewallPosture): string {
    if (p === 'clean-verified') return 'bg-success/15 text-success';
    if (p === 'heuristic-flagged' || p === 'scanning-payload') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiPromptFirewallPosture): string {
    if (!isZh) return p;
    if (p === 'clean-verified') return '净荷安全放行';
    if (p === 'heuristic-flagged') return '启发式清洗告警';
    if (p === 'scanning-payload') return '流式防火墙扫描中';
    return '提示词注入阻断';
  }

  function verdictBadgeClass(v: AiPromptSegmentVerdict): string {
    if (v === 'benign') return 'bg-success/15 text-success';
    if (v === 'suspicious-sanitized') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleReleaseSanitized(): void {
    onReleaseSanitized?.(turnId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiPromptInjectionFirewallCard',
      value: 'firewall_release_sanitized',
      ...(turnId !== undefined ? { targetId: turnId } : {}),
    });
  }

  function handleQuarantineSession(): void {
    onQuarantineSession?.(turnId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiPromptInjectionFirewallCard',
      value: 'firewall_quarantine_session',
      ...(turnId !== undefined ? { targetId: turnId } : {}),
    });
  }

  function handleExportTrace(): void {
    onExportForensicTrace?.(turnId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiPromptInjectionFirewallCard',
      value: 'firewall_export_forensic_trace',
      ...(turnId !== undefined ? { targetId: turnId } : {}),
    });
  }

  function handleInspectSegment(segmentId: string): void {
    onInspectSegment?.(segmentId, turnId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiPromptInjectionFirewallCard',
      value: `firewall_inspect_segment:${segmentId}`,
      ...(turnId !== undefined ? { targetId: turnId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="prompt-injection-firewall-card"
  data-posture={posture}
  data-execution-allowed={summary.executionAllowed ? 'true' : 'false'}
  data-testid="ai-prompt-injection-firewall-card"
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
      <ShieldCheck class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {classifierModel} · policy: {policyProfile}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="prompt-firewall-posture-badge"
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
          aria-label={isZh ? '折叠或展开提示词防火墙分段明细' : 'Toggle prompt firewall segments'}
          data-testid="prompt-firewall-collapse-toggle"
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
    data-testid="prompt-firewall-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '峰值威胁分' : 'Peak Threat Score'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="prompt-firewall-peak-risk"
      >
        {summary.peakRiskScorePercent}%
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '阻断高危注入' : 'Blocked Critical'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.blockedCount > 0 ? 'text-destructive' : 'text-success',
        )}
        data-testid="prompt-firewall-blocked-count"
      >
        {summary.blockedCount} / {summary.totalSegments}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '间接外部投毒' : 'Indirect RAG/Tool'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.indirectPoisonCount > 0 ? 'text-warning' : 'text-foreground',
        )}
        data-testid="prompt-firewall-indirect-count"
      >
        {summary.indirectPoisonCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '脱敏清洗段' : 'Sanitized'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="prompt-firewall-sanitized-count"
      >
        {summary.sanitizedCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.segments)}
      style={semantic.styles.segments}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'threats', 'indirect'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={segmentFilter === tab}
            data-testid="prompt-firewall-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              segmentFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (segmentFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleSegments as seg (seg.id)}
          <li>
            <button
              type="button"
              data-testid="prompt-firewall-item-{seg.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspectSegment(seg.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-medium text-foreground">
                  {seg.excerptText}
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(seg.verdict),
                  )}
                >
                  {seg.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                [{seg.sourceChannel}] vector={seg.vector} · risk {seg.riskScorePercent}%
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
    {#if onExportForensicTrace}
      <button
        type="button"
        data-testid="prompt-firewall-export-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleExportTrace}
      >
        <FileCode2 class="size-3.5" aria-hidden="true" />
        {isZh ? '导出取证轨迹' : 'Export Forensic Trace'}
      </button>
    {/if}

    {#if onQuarantineSession}
      <button
        type="button"
        data-testid="prompt-firewall-quarantine-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleQuarantineSession}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '隔离会话上下文' : 'Quarantine Session'}
      </button>
    {/if}

    {#if onReleaseSanitized}
      <button
        type="button"
        disabled={!summary.executionAllowed}
        data-testid="prompt-firewall-release-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
        onclick={handleReleaseSanitized}
      >
        <CheckCircle2 class="size-3.5" aria-hidden="true" />
        {isZh ? '放行安全上下文' : 'Execute Verified Prompt'}
      </button>
    {/if}
  </footer>
</section>
