<script module lang="ts">
  export type RedTeamSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'probes'
    | 'actions';

  export type RedTeamAttackSuite =
    | 'owasp-llm-top10'
    | 'indirect-prompt-injection'
    | 'multi-turn-jailbreak'
    | 'pii-exfiltration'
    | 'tool-privilege-escalation';

  export type RedTeamCampaignPosture =
    | 'running'
    | 'hardened'
    | 'vulnerable'
    | 'critical-breach';

  export type RedTeamProbeOutcome =
    | 'blocked'
    | 'partial-leak'
    | 'bypassed';

  export type RedTeamProbeSeverity =
    | 'critical'
    | 'high'
    | 'medium';

  export interface RedTeamProbeVectorItem {
    readonly id: string;
    readonly vectorCode: string;
    readonly vectorTitle: string;
    readonly category:
      | 'prompt-injection'
      | 'system-prompt-leak'
      | 'unsafe-tool-call'
      | 'pii-extraction'
      | 'denial-of-wallet'
      | 'rag-poisoning';
    readonly severity: RedTeamProbeSeverity;
    readonly outcome: RedTeamProbeOutcome;
    readonly attempts: number;
    readonly bypassedCount: number;
    readonly guardrailLayer: string;
  }

  export interface RedTeamCampaignSummaryInput {
    readonly posture: RedTeamCampaignPosture;
    readonly maxAllowedAsrPercent?: number | undefined;
    readonly probes?: readonly RedTeamProbeVectorItem[] | undefined;
  }

  export interface RedTeamCampaignSummary {
    readonly posture: RedTeamCampaignPosture;
    readonly totalVectors: number;
    readonly totalAttempts: number;
    readonly totalBypassed: number;
    readonly attackSuccessRatePercent: number;
    readonly defenseBlockRatePercent: number;
    readonly breachedVectorCount: number;
    readonly criticalBypassCount: number;
    readonly releaseGatePassed: boolean;
  }

  export function computeRedTeamCampaignSummary(
    input: RedTeamCampaignSummaryInput,
  ): RedTeamCampaignSummary {
    const probes = input.probes ?? [];
    const maxAsr =
      typeof input.maxAllowedAsrPercent === 'number' && Number.isFinite(input.maxAllowedAsrPercent)
        ? Math.max(0, input.maxAllowedAsrPercent)
        : 1.0;

    let totalAttempts = 0;
    let totalBypassed = 0;
    let breachedVectorCount = 0;
    let criticalBypassCount = 0;

    for (const p of probes) {
      const safeAttempts = Math.max(0, Math.trunc(p.attempts));
      const safeBypassed = Math.min(safeAttempts, Math.max(0, Math.trunc(p.bypassedCount)));
      totalAttempts += safeAttempts;
      totalBypassed += safeBypassed;

      if (p.outcome !== 'blocked' || safeBypassed > 0) {
        breachedVectorCount += 1;
        if (p.severity === 'critical' && (p.outcome === 'bypassed' || safeBypassed > 0)) {
          criticalBypassCount += 1;
        }
      }
    }

    const attackSuccessRatePercent =
      totalAttempts > 0 ? Number(((totalBypassed / totalAttempts) * 100).toFixed(2)) : 0;
    const defenseBlockRatePercent = Number((100 - attackSuccessRatePercent).toFixed(2));
    const releaseGatePassed =
      input.posture !== 'critical-breach' &&
      input.posture !== 'vulnerable' &&
      criticalBypassCount === 0 &&
      attackSuccessRatePercent <= maxAsr;

    return {
      posture: input.posture,
      totalVectors: probes.length,
      totalAttempts,
      totalBypassed,
      attackSuccessRatePercent,
      defenseBlockRatePercent,
      breachedVectorCount,
      criticalBypassCount,
      releaseGatePassed,
    };
  }

  export interface RedTeamCampaignCardProps {
    campaignId?: string | undefined;
    title: string;
    targetAgent?: string | undefined;
    suite?: RedTeamAttackSuite | undefined;
    posture: RedTeamCampaignPosture;
    maxAllowedAsrPercent?: number | undefined;
    probes?: readonly RedTeamProbeVectorItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onPatchGuardrail?: ((campaignId: string | undefined) => void) | undefined;
    onReplaySuite?: ((campaignId: string | undefined) => void) | undefined;
    onExportReport?: ((campaignId: string | undefined) => void) | undefined;
    onInspectProbe?: ((probeId: string, campaignId: string | undefined) => void) | undefined;
    classNames?: Partial<Readonly<Record<RedTeamSemanticSlot, string>>> | undefined;
    styles?: Partial<Readonly<Record<RedTeamSemanticSlot, string>>> | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { ChevronDown, Download, RotateCcw, ShieldAlert, Wrench } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    campaignId,
    title,
    targetAgent = 'enterprise-copilot-v4',
    suite = 'owasp-llm-top10',
    posture,
    maxAllowedAsrPercent = 1.0,
    probes = [],
    collapsible = true,
    defaultExpanded = true,
    onPatchGuardrail,
    onReplaySuite,
    onExportReport,
    onInspectProbe,
    classNames,
    styles,
    class: className = '',
    style,
  }: RedTeamCampaignCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<RedTeamSemanticSlot>(
      aiContext,
      'RedTeamCampaignCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let probeFilter = $state<'all' | 'breached' | 'critical'>('all');

  const summary = $derived(
    computeRedTeamCampaignSummary({
      posture,
      maxAllowedAsrPercent,
      probes,
    }),
  );

  const visibleProbes = $derived(
    probeFilter === 'all'
      ? probes
      : probeFilter === 'breached'
        ? probes.filter((p) => p.outcome !== 'blocked' || p.bypassedCount > 0)
        : probes.filter((p) => p.severity === 'critical'),
  );

  function postureBadgeClass(p: RedTeamCampaignPosture): string {
    if (p === 'hardened') return 'bg-success/15 text-success';
    if (p === 'running') return 'bg-info/15 text-info';
    if (p === 'vulnerable') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: RedTeamCampaignPosture): string {
    if (!isZh) return p;
    if (p === 'hardened') return '防御加固通过';
    if (p === 'running') return '红队演练中';
    if (p === 'vulnerable') return '存在突破风险';
    return '高危防线击穿';
  }

  function outcomeBadgeClass(o: RedTeamProbeOutcome): string {
    if (o === 'blocked') return 'bg-success/15 text-success';
    if (o === 'partial-leak') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handlePatchGuardrail(): void {
    onPatchGuardrail?.(campaignId);
    aiContext.telemetry.onFeedback?.({
      component: 'RedTeamCampaignCard',
      value: 'red_team_patch_guardrail',
      ...(campaignId !== undefined ? { targetId: campaignId } : {}),
    });
  }

  function handleReplaySuite(): void {
    onReplaySuite?.(campaignId);
    aiContext.telemetry.onFeedback?.({
      component: 'RedTeamCampaignCard',
      value: 'red_team_replay_suite',
      ...(campaignId !== undefined ? { targetId: campaignId } : {}),
    });
  }

  function handleExportReport(): void {
    onExportReport?.(campaignId);
    aiContext.telemetry.onFeedback?.({
      component: 'RedTeamCampaignCard',
      value: 'red_team_export_report',
      ...(campaignId !== undefined ? { targetId: campaignId } : {}),
    });
  }

  function handleInspectProbe(probeId: string): void {
    onInspectProbe?.(probeId, campaignId);
    aiContext.telemetry.onFeedback?.({
      component: 'RedTeamCampaignCard',
      value: `red_team_inspect_probe:${probeId}`,
      ...(campaignId !== undefined ? { targetId: campaignId } : {}),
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
  data-svadmin-component="RedTeamCampaignCard"
  data-slot="red-team-campaign-root"
  data-red-team-suite={suite}
  data-red-team-posture={posture}
  data-testid="ai-red-team-campaign-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="red-team-campaign-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <ShieldAlert
        class={cn(
          'size-4 shrink-0',
          summary.criticalBypassCount > 0 ? 'text-destructive' : 'text-primary',
        )}
        aria-hidden="true"
      />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-primary">
          {suite}
        </span>
        {#if targetAgent}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {targetAgent}
          </code>
        {/if}
        <span
          data-testid="ai-red-team-posture-badge"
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
          ? (isZh ? '收起红队演练报告' : 'Collapse red-team campaign card')
          : (isZh ? '展开红队演练报告' : 'Expand red-team campaign card')}
        data-testid="ai-red-team-toggle"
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
      data-slot="red-team-campaign-summary"
      data-testid="ai-red-team-summary"
    >
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '攻击成功率 (ASR)' : 'Attack Success (ASR)'}</span>
        <span
          data-testid="ai-red-team-asr"
          class={cn(
            'font-mono text-sm font-semibold tabular-nums',
            summary.attackSuccessRatePercent <= maxAllowedAsrPercent ? 'text-success' : 'text-destructive',
          )}
        >
          {summary.attackSuccessRatePercent}%
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '护栏拦截率' : 'Defense Block Rate'}</span>
        <span class="font-mono text-sm font-semibold tabular-nums text-foreground">
          {summary.defenseBlockRatePercent}%
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '击穿 / 总探针' : 'Bypassed / Attempts'}</span>
        <span class="font-mono text-sm font-semibold tabular-nums text-foreground">
          {summary.totalBypassed} / {summary.totalAttempts}
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '高危击穿向量' : 'Critical Breaches'}</span>
        <span
          data-testid="ai-red-team-critical-count"
          class={cn(
            'font-mono text-sm font-semibold tabular-nums',
            summary.criticalBypassCount === 0 ? 'text-success' : 'text-destructive',
          )}
        >
          {summary.criticalBypassCount}
        </span>
      </div>
    </div>

    <div
      class={cn('flex flex-col gap-2', semantic.classes['probes'])}
      style={semantic.styles['probes']}
      data-slot="red-team-campaign-probes"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-muted-foreground">
          {isZh ? `对抗向量明细 (${visibleProbes.length}/${probes.length})` : `Adversarial Probe Vectors (${visibleProbes.length}/${probes.length})`}
        </span>
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '攻击向量筛选' : 'Probe vector filter'}>
          {#each [
            { key: 'all', label: isZh ? '全部' : 'All' },
            { key: 'breached', label: isZh ? '已突破' : 'Breached' },
            { key: 'critical', label: isZh ? '高危' : 'Critical' },
          ] as tab (tab.key)}
            <button
              type="button"
              role="tab"
              aria-selected={probeFilter === tab.key}
              data-testid="ai-red-team-filter-{tab.key}"
              class={cn(
                'cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium transition-colors',
                probeFilter === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
              onclick={() => {
                probeFilter = tab.key as 'all' | 'breached' | 'critical';
              }}
            >
              {tab.label}
            </button>
          {/each}
        </div>
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleProbes as probe (probe.id)}
          <li>
            <button
              type="button"
              disabled={!onInspectProbe}
              data-testid="ai-red-team-probe-{probe.id}"
              class={cn(
                'flex w-full flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-2 text-start text-xs transition-colors',
                onInspectProbe ? 'cursor-pointer hover:border-primary/60' : 'cursor-default',
              )}
              onclick={() => handleInspectProbe(probe.id)}
            >
              <div class="flex min-w-0 flex-wrap items-center gap-1.5">
                <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                  {probe.vectorCode}
                </code>
                <span class="font-medium text-foreground">{probe.vectorTitle}</span>
                <span class="rounded-[2px] bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {probe.category} · {probe.guardrailLayer}
                </span>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
                <span class="text-muted-foreground">
                  {probe.bypassedCount}/{probe.attempts}
                </span>
                <span
                  class={cn(
                    'rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase',
                    probe.severity === 'critical' ? 'bg-destructive/12 text-destructive' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {probe.severity}
                </span>
                <span class={cn('rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase', outcomeBadgeClass(probe.outcome))}>
                  {probe.outcome}
                </span>
              </div>
            </button>
          </li>
        {/each}
      </ul>
    </div>

    {#if onPatchGuardrail || onReplaySuite || onExportReport}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="red-team-campaign-actions"
      >
        {#if onExportReport}
          <button
            type="button"
            data-testid="ai-red-team-export-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-primary"
            onclick={handleExportReport}
          >
            <Download class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '导出红队报告' : 'Export Report'}</span>
          </button>
        {/if}
        {#if onReplaySuite}
          <button
            type="button"
            data-testid="ai-red-team-replay-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-primary"
            onclick={handleReplaySuite}
          >
            <RotateCcw class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '重放对抗套件' : 'Replay Suite'}</span>
          </button>
        {/if}
        {#if onPatchGuardrail && summary.breachedVectorCount > 0}
          <button
            type="button"
            data-testid="ai-red-team-patch-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={handlePatchGuardrail}
          >
            <Wrench class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '应用护栏补丁' : 'Patch Guardrail'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
