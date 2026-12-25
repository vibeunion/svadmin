<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeA11yContrastSummary,
    computeAgentHandoffSummary,
    computeCssBundleBudgetSummary,
    computeDesignTokenAuditSummary,
    type A11yContrastMatrixTableWidgetProps,
    type AgentHandoffTopologyCardWidgetProps,
    type CssBundleBudgetCardWidgetProps,
    type DesignTokenAuditCardWidgetProps,
  } from '../design-a11y-bundle-handoff-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props: widgetProps,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedId = $state('');

  const cleanParamKey = (raw: unknown): string | undefined => {
    if (typeof raw !== 'string') return undefined;
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    return trimmed.startsWith('$') ? trimmed.slice(1) : trimmed;
  };

  const title = $derived(typeof widgetProps['title'] === 'string' ? widgetProps['title'] : '');
  const paramKey = $derived(cleanParamKey(widgetProps['param']));
  const actionParamKey = $derived(cleanParamKey(widgetProps['actionParam']));
  const actionLabel = $derived(
    typeof widgetProps['actionLabel'] === 'string' && widgetProps['actionLabel'].trim()
      ? widgetProps['actionLabel']
      : 'Run Check',
  );

  function selectId(id: string): void {
    selectedId = id;
    if (!paramKey) return;
    onSubmitValues?.({ [paramKey]: id });
  }

  function triggerAction(value: string): void {
    if (!actionParamKey) return;
    onSubmitValues?.({ [actionParamKey]: value });
  }

  function toneBadgeClass(status: string): string {
    if (status === 'compliant' || status === 'aaa' || status === 'within-budget' || status === 'completed') {
      return 'border-success/30 bg-success/10 text-success';
    }
    if (status === 'migrating' || status === 'aa' || status === 'near-limit' || status === 'active' || status === 'gated') {
      return 'border-warning/30 bg-warning/10 text-warning';
    }
    return 'border-destructive/30 bg-destructive/10 text-destructive';
  }
</script>

{#if widgetType === 'design-token-audit-card'}
  {@const packages = (Array.isArray(widgetProps['packages']) ? widgetProps['packages'] : []) as DesignTokenAuditCardWidgetProps['packages']}
  {@const summary = computeDesignTokenAuditSummary(packages)}
  <section
    class="rounded-md border border-border bg-card p-3.5 text-card-foreground shadow-none"
    data-surface-widget="design-token-audit-card"
    data-surface-widget-id={widgetId}
    data-testid="surface-design-token-audit-card"
  >
    <header class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <p class="m-0 font-mono text-[11px] text-muted-foreground">
          {summary.zeroStyleCoveragePercent}% zero-style · {summary.compliantCount}/{summary.totalPackages} compliant · {summary.totalHardcodedLiterals} literals
        </p>
      </div>
      {#if actionParamKey}
        <button
          type="button"
          data-testid={`surface-token-audit-action-${widgetId}`}
          class="cursor-pointer rounded-[var(--radius-sm)] border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          onclick={() => triggerAction('run_token_audit')}
        >
          {actionLabel}
        </button>
      {/if}
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0 text-xs">
      {#each packages as pkg (pkg.id)}
        <li>
          <button
            type="button"
            data-testid={`surface-token-audit-row-${widgetId}-${pkg.id}`}
            aria-pressed={selectedId === pkg.id}
            class={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-start transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring ${selectedId === pkg.id ? 'border-primary bg-accent/50' : 'border-border bg-background'}`}
            onclick={() => selectId(pkg.id)}
          >
            <div class="min-w-0">
              <div class="truncate font-mono font-medium text-foreground">{pkg.packageName}</div>
              <div class="font-mono text-[11px] text-muted-foreground">
                {pkg.zeroStyleComponents}/{pkg.totalComponents} zero-style · {pkg.legacyVarCount} legacy vars
              </div>
            </div>
            <span class={`shrink-0 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase ${toneBadgeClass(pkg.status)}`}>
              {pkg.status}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'a11y-contrast-matrix-table'}
  {@const pairs = (Array.isArray(widgetProps['pairs']) ? widgetProps['pairs'] : []) as A11yContrastMatrixTableWidgetProps['pairs']}
  {@const summary = computeA11yContrastSummary(pairs)}
  <section
    class="rounded-md border border-border bg-card p-3.5 text-card-foreground shadow-none"
    data-surface-widget="a11y-contrast-matrix-table"
    data-surface-widget-id={widgetId}
    data-testid="surface-a11y-contrast-matrix-table"
  >
    <header class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <p class="m-0 font-mono text-[11px] text-muted-foreground">
          {summary.passRatePercent}% pass · AAA {summary.aaaCount} · AA {summary.aaCount} · min {summary.minContrastRatio}:1
        </p>
      </div>
    </header>
    <div class="overflow-x-auto">
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-border text-start text-[11px] text-muted-foreground">
            <th class="px-2 py-1.5 text-start font-medium">Pair</th>
            <th class="px-2 py-1.5 text-start font-medium">Ratio</th>
            <th class="px-2 py-1.5 text-start font-medium">APCA</th>
            <th class="px-2 py-1.5 text-end font-medium">Grade</th>
          </tr>
        </thead>
        <tbody>
          {#each pairs as pair (pair.id)}
            <tr
              data-testid={`surface-contrast-row-${widgetId}-${pair.id}`}
              class={`cursor-pointer border-b border-border/60 transition-colors hover:bg-muted/50 ${selectedId === pair.id ? 'bg-accent/50' : ''}`}
              onclick={() => selectId(pair.id)}
            >
              <td class="px-2 py-1.5">
                <div class="font-medium text-foreground">{pair.pairName}</div>
                <div class="font-mono text-[10px] text-muted-foreground">{pair.foregroundToken} / {pair.backgroundToken}</div>
              </td>
              <td class="px-2 py-1.5 font-mono tabular-nums">{pair.contrastRatio}:1</td>
              <td class="px-2 py-1.5 font-mono tabular-nums">Lc {pair.apcaLc}</td>
              <td class="px-2 py-1.5 text-end">
                <span class={`inline-flex rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase ${toneBadgeClass(pair.status)}`}>
                  {pair.status}
                </span>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
{:else if widgetType === 'css-bundle-budget-card'}
  {@const bundles = (Array.isArray(widgetProps['bundles']) ? widgetProps['bundles'] : []) as CssBundleBudgetCardWidgetProps['bundles']}
  {@const summary = computeCssBundleBudgetSummary(bundles)}
  <section
    class="rounded-md border border-border bg-card p-3.5 text-card-foreground shadow-none"
    data-surface-widget="css-bundle-budget-card"
    data-surface-widget-id={widgetId}
    data-testid="surface-css-bundle-budget-card"
  >
    <header class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <p class="m-0 font-mono text-[11px] text-muted-foreground">
          {summary.totalBrotliKb} / {summary.totalBudgetKb} KB ({summary.budgetUtilizationPercent}%) · {summary.totalUnlayeredRules} unlayered
        </p>
      </div>
      {#if actionParamKey}
        <button
          type="button"
          data-testid={`surface-bundle-action-${widgetId}`}
          class="cursor-pointer rounded-[var(--radius-sm)] border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          onclick={() => triggerAction('recheck_css_budgets')}
        >
          {actionLabel}
        </button>
      {/if}
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0 text-xs">
      {#each bundles as bundle (bundle.id)}
        {@const pct = Math.min(100, Math.round((bundle.brotliKb / Math.max(0.1, bundle.budgetKb)) * 100))}
        <li class="rounded-[var(--radius-sm)] border border-border bg-background px-2.5 py-2">
          <div class="mb-1 flex items-center justify-between gap-2">
            <span class="truncate font-mono font-medium text-foreground">{bundle.entryName}</span>
            <span class={`shrink-0 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase ${toneBadgeClass(bundle.status)}`}>
              {bundle.status}
            </span>
          </div>
          <div class="mb-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              class={`h-full rounded-full ${bundle.status === 'over-budget' ? 'bg-destructive' : bundle.status === 'near-limit' ? 'bg-warning' : 'bg-success'}`}
              style={`width:${pct}%`}
            ></div>
          </div>
          <div class="flex items-center justify-between font-mono text-[10px] text-muted-foreground tabular-nums">
            <span>raw {bundle.rawKb} KB · br {bundle.brotliKb} KB / {bundle.budgetKb} KB</span>
            <span>{bundle.unlayeredRules} unlayered</span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'agent-handoff-topology-card'}
  {@const handoffs = (Array.isArray(widgetProps['handoffs']) ? widgetProps['handoffs'] : []) as AgentHandoffTopologyCardWidgetProps['handoffs']}
  {@const summary = computeAgentHandoffSummary(handoffs)}
  <section
    class="rounded-md border border-border bg-card p-3.5 text-card-foreground shadow-none"
    data-surface-widget="agent-handoff-topology-card"
    data-surface-widget-id={widgetId}
    data-testid="surface-agent-handoff-topology-card"
  >
    <header class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <p class="m-0 font-mono text-[11px] text-muted-foreground">
          {summary.totalHandoffs} hops · {summary.totalTransferredTokens} tokens · {summary.totalRedactedKeys} redacted
        </p>
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0 text-xs">
      {#each handoffs as hop (hop.id)}
        <li>
          <button
            type="button"
            data-testid={`surface-handoff-row-${widgetId}-${hop.id}`}
            aria-pressed={selectedId === hop.id}
            class={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-start transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring ${selectedId === hop.id ? 'border-primary bg-accent/50' : 'border-border bg-background'}`}
            onclick={() => selectId(hop.id)}
          >
            <div class="min-w-0">
              <div class="truncate font-mono font-medium text-foreground">{hop.fromAgent} → {hop.toAgent}</div>
              <div class="font-mono text-[11px] text-muted-foreground">
                {hop.protocol.toUpperCase()} · {hop.transferredTokens} tok · {hop.latencyMs}ms · {hop.redactedKeys} redacted
              </div>
            </div>
            <span class={`shrink-0 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase ${toneBadgeClass(hop.status)}`}>
              {hop.status}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
