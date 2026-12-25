<script module lang="ts">
  export type DlpRedactionSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'spans'
    | 'actions';

  export type DlpPolicyProfile =
    | 'hipaa-phi'
    | 'pci-dss-pan'
    | 'gdpr-pii'
    | 'source-secret'
    | 'legal-privilege';

  export type DlpTurnPosture =
    | 'clean'
    | 'sanitized'
    | 'blocked-egress'
    | 'leak-risk';

  export type DlpSpanAction =
    | 'redacted'
    | 'tokenized'
    | 'blocked'
    | 'passthrough';

  export interface DlpRedactionSpanItem {
    readonly id: string;
    readonly entityType: string;
    readonly detectorRule: string;
    readonly direction: 'prompt-ingress' | 'tool-payload' | 'response-egress';
    readonly confidencePercent: number;
    readonly occurrenceCount: number;
    readonly action: DlpSpanAction;
    readonly maskedSample: string;
  }

  export interface DlpRedactionSummaryInput {
    readonly posture: DlpTurnPosture;
    readonly spans?: readonly DlpRedactionSpanItem[] | undefined;
  }

  export interface DlpRedactionSummary {
    readonly posture: DlpTurnPosture;
    readonly totalSpans: number;
    readonly totalOccurrences: number;
    readonly sanitizedCount: number;
    readonly blockedCount: number;
    readonly unredactedLeakCount: number;
    readonly avgConfidencePercent: number;
    readonly egressSafe: boolean;
  }

  export function computeDlpRedactionSummary(
    input: DlpRedactionSummaryInput,
  ): DlpRedactionSummary {
    const spans = input.spans ?? [];
    let totalOccurrences = 0;
    let sanitizedCount = 0;
    let blockedCount = 0;
    let unredactedLeakCount = 0;
    let sumConfidence = 0;

    for (const sp of spans) {
      const occ = Math.max(1, Math.trunc(sp.occurrenceCount));
      totalOccurrences += occ;
      sumConfidence += Math.min(100, Math.max(0, sp.confidencePercent));
      if (sp.action === 'redacted' || sp.action === 'tokenized') {
        sanitizedCount += 1;
      } else if (sp.action === 'blocked') {
        blockedCount += 1;
      } else {
        unredactedLeakCount += 1;
      }
    }

    const avgConfidencePercent =
      spans.length > 0 ? Number((sumConfidence / spans.length).toFixed(1)) : 100;
    const egressSafe =
      unredactedLeakCount === 0 &&
      input.posture !== 'leak-risk' &&
      input.posture !== 'blocked-egress';

    return {
      posture: input.posture,
      totalSpans: spans.length,
      totalOccurrences,
      sanitizedCount,
      blockedCount,
      unredactedLeakCount,
      avgConfidencePercent,
      egressSafe,
    };
  }

  export interface DlpRedactionAuditCardProps {
    traceId?: string | undefined;
    title: string;
    policyProfile?: DlpPolicyProfile | undefined;
    channel?: string | undefined;
    posture: DlpTurnPosture;
    spans?: readonly DlpRedactionSpanItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onQuarantineTurn?: ((traceId: string | undefined) => void) | undefined;
    onAllowException?: ((traceId: string | undefined) => void) | undefined;
    onExportAuditLog?: ((traceId: string | undefined) => void) | undefined;
    onInspectSpan?: ((spanId: string, traceId: string | undefined) => void) | undefined;
    classNames?: Partial<Readonly<Record<DlpRedactionSemanticSlot, string>>> | undefined;
    styles?: Partial<Readonly<Record<DlpRedactionSemanticSlot, string>>> | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { ChevronDown, Download, Lock, ShieldCheck, Unlock } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    traceId,
    title,
    policyProfile = 'gdpr-pii',
    channel = 'copilot-gateway',
    posture,
    spans = [],
    collapsible = true,
    defaultExpanded = true,
    onQuarantineTurn,
    onAllowException,
    onExportAuditLog,
    onInspectSpan,
    classNames,
    styles,
    class: className = '',
    style,
  }: DlpRedactionAuditCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<DlpRedactionSemanticSlot>(
      aiContext,
      'DlpRedactionAuditCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let spanFilter = $state<'all' | 'blocked' | 'unredacted'>('all');

  const summary = $derived(
    computeDlpRedactionSummary({
      posture,
      spans,
    }),
  );

  const visibleSpans = $derived(
    spanFilter === 'all'
      ? spans
      : spanFilter === 'blocked'
        ? spans.filter((s) => s.action === 'blocked')
        : spans.filter((s) => s.action === 'passthrough'),
  );

  function postureBadgeClass(p: DlpTurnPosture): string {
    if (p === 'clean' || p === 'sanitized') return 'bg-success/15 text-success';
    if (p === 'blocked-egress') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: DlpTurnPosture): string {
    if (!isZh) return p;
    if (p === 'clean') return '无敏感命中';
    if (p === 'sanitized') return '已脱敏放行';
    if (p === 'blocked-egress') return '外发已阻断';
    return '存在泄露风险';
  }

  function actionBadgeClass(a: DlpSpanAction): string {
    if (a === 'redacted' || a === 'tokenized') return 'bg-success/15 text-success';
    if (a === 'blocked') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleQuarantine(): void {
    onQuarantineTurn?.(traceId);
    aiContext.telemetry.onFeedback?.({
      component: 'DlpRedactionAuditCard',
      value: 'dlp_quarantine_turn',
      ...(traceId !== undefined ? { targetId: traceId } : {}),
    });
  }

  function handleAllowException(): void {
    onAllowException?.(traceId);
    aiContext.telemetry.onFeedback?.({
      component: 'DlpRedactionAuditCard',
      value: 'dlp_allow_exception',
      ...(traceId !== undefined ? { targetId: traceId } : {}),
    });
  }

  function handleExport(): void {
    onExportAuditLog?.(traceId);
    aiContext.telemetry.onFeedback?.({
      component: 'DlpRedactionAuditCard',
      value: 'dlp_export_audit_log',
      ...(traceId !== undefined ? { targetId: traceId } : {}),
    });
  }

  function handleInspectSpan(spanId: string): void {
    onInspectSpan?.(spanId, traceId);
    aiContext.telemetry.onFeedback?.({
      component: 'DlpRedactionAuditCard',
      value: `dlp_inspect_span:${spanId}`,
      ...(traceId !== undefined ? { targetId: traceId } : {}),
    });
  }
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
  data-svadmin-component="DlpRedactionAuditCard"
  data-slot="dlp-redaction-root"
  data-dlp-profile={policyProfile}
  data-dlp-posture={posture}
  data-testid="ai-dlp-redaction-audit-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="dlp-redaction-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <ShieldCheck
        class={cn(
          'size-4 shrink-0',
          summary.unredactedLeakCount > 0 ? 'text-destructive' : 'text-primary',
        )}
        aria-hidden="true"
      />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-primary">
          {policyProfile}
        </span>
        {#if channel}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {channel}
          </code>
        {/if}
        <span
          data-testid="ai-dlp-posture-badge"
          class={cn(
            'rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
            postureBadgeClass(posture),
          )}
        >
          {postureLabel(posture)}
        </span>
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起数据脱敏审计卡片' : 'Collapse DLP redaction audit card')
          : (isZh ? '展开数据脱敏审计卡片' : 'Expand DLP redaction audit card')}
        data-testid="ai-dlp-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn('size-4 transition-transform', !expanded && '-rotate-90')}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  {#if expanded}
    <div
      class={cn(
        'grid grid-cols-2 gap-2 rounded-md border border-border bg-muted/35 p-2.5 sm:grid-cols-4',
        semantic.classes['summary'],
      )}
      style={semantic.styles['summary']}
      data-slot="dlp-redaction-summary"
      data-testid="ai-dlp-summary"
    >
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '已脱敏 / 令牌化' : 'Sanitized Spans'}</span>
        <span data-testid="ai-dlp-sanitized-count" class="font-mono text-sm font-semibold tabular-nums text-success">
          {summary.sanitizedCount}
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '拦截阻断项' : 'Blocked Spans'}</span>
        <span class="font-mono text-sm font-semibold tabular-nums text-foreground">
          {summary.blockedCount}
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '未脱敏暴露' : 'Unredacted Leaks'}</span>
        <span
          data-testid="ai-dlp-leak-count"
          class={cn(
            'font-mono text-sm font-semibold tabular-nums',
            summary.unredactedLeakCount === 0 ? 'text-success' : 'text-destructive',
          )}
        >
          {summary.unredactedLeakCount}
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '平均识别置信度' : 'Avg Confidence'}</span>
        <span class="font-mono text-sm font-semibold tabular-nums text-foreground">
          {summary.avgConfidencePercent}%
        </span>
      </div>
    </div>

    <div
      class={cn('flex flex-col gap-2', semantic.classes['spans'])}
      style={semantic.styles['spans']}
      data-slot="dlp-redaction-spans"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-muted-foreground">
          {isZh ? `敏感实体检测记录 (${visibleSpans.length}/${spans.length})` : `Detected Sensitive Spans (${visibleSpans.length}/${spans.length})`}
        </span>
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '敏感实体筛选' : 'Sensitive span filter'}>
          {#each [
            { key: 'all', label: isZh ? '全部' : 'All' },
            { key: 'blocked', label: isZh ? '已阻断' : 'Blocked' },
            { key: 'unredacted', label: isZh ? '未脱敏' : 'Unredacted' },
          ] as tab (tab.key)}
            <button
              type="button"
              role="tab"
              aria-selected={spanFilter === tab.key}
              data-testid="ai-dlp-filter-{tab.key}"
              class={cn(
                'cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium transition-colors',
                spanFilter === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
              onclick={() => {
                spanFilter = tab.key as 'all' | 'blocked' | 'unredacted';
              }}
            >
              {tab.label}
            </button>
          {/each}
        </div>
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleSpans as sp (sp.id)}
          <li>
            <button
              type="button"
              disabled={!onInspectSpan}
              data-testid="ai-dlp-span-{sp.id}"
              class={cn(
                'flex w-full flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-2 text-start text-xs transition-colors',
                onInspectSpan ? 'cursor-pointer hover:border-primary/60' : 'cursor-default',
              )}
              onclick={() => handleInspectSpan(sp.id)}
            >
              <div class="flex min-w-0 flex-wrap items-center gap-1.5">
                <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                  {sp.entityType}
                </code>
                <span class="font-mono text-xs text-foreground">{sp.maskedSample}</span>
                <span class="rounded-[2px] bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {sp.direction} · {sp.detectorRule}
                </span>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
                <span class="text-muted-foreground">
                  ×{sp.occurrenceCount} · {sp.confidencePercent}%
                </span>
                <span class={cn('rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase', actionBadgeClass(sp.action))}>
                  {sp.action}
                </span>
              </div>
            </button>
          </li>
        {/each}
      </ul>
    </div>

    {#if onQuarantineTurn || onAllowException || onExportAuditLog}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="dlp-redaction-actions"
      >
        {#if onExportAuditLog}
          <button
            type="button"
            data-testid="ai-dlp-export-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-primary"
            onclick={handleExport}
          >
            <Download class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '导出脱敏审计' : 'Export Audit Log'}</span>
          </button>
        {/if}
        {#if onAllowException}
          <button
            type="button"
            data-testid="ai-dlp-allow-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-primary"
            onclick={handleAllowException}
          >
            <Unlock class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '申请白名单豁免' : 'Grant Exception'}</span>
          </button>
        {/if}
        {#if onQuarantineTurn && (!summary.egressSafe || summary.blockedCount > 0)}
          <button
            type="button"
            data-testid="ai-dlp-quarantine-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={handleQuarantine}
          >
            <Lock class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '隔离敏感会话' : 'Quarantine Turn'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
