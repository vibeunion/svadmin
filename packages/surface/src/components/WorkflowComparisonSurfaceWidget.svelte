<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import { computeStepTrackerSummary, type StepTrackerWidgetProps } from '../workflow-comparison-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let activeActionId = $state<string | undefined>(undefined);
  let stepIndexOverride = $state<number | undefined>(undefined);

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function actionVariantClass(variant: unknown, isActive: boolean): string {
    if (variant === 'primary') {
      return 'bg-primary text-primary-foreground border-transparent hover:opacity-90';
    }
    if (variant === 'danger') {
      return 'bg-[var(--danger-light-1,var(--destructive-subtle,var(--muted)))] text-destructive border-destructive/25 hover:bg-destructive/20';
    }
    if (isActive) {
      return 'bg-card text-primary border-primary shadow-xs';
    }
    return 'bg-[var(--svadmin-fill-2,var(--muted))] text-foreground border-transparent hover:bg-[var(--svadmin-fill-3,var(--accent))]';
  }

  function deltaBadgeClass(tone: unknown): string {
    if (tone === 'success') return 'bg-success/15 text-success';
    if (tone === 'warning') return 'bg-warning/15 text-warning';
    if (tone === 'danger') return 'bg-destructive/14 text-destructive';
    if (tone === 'info') return 'bg-primary/12 text-primary';
    return 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground';
  }

  function quoteBorderClass(tone: unknown): string {
    if (tone === 'success') return 'border-s-success bg-success/8';
    if (tone === 'warning') return 'border-s-warning bg-[var(--warning-light-1,var(--warning-subtle,var(--muted)))]';
    if (tone === 'danger') return 'border-s-destructive bg-[var(--danger-light-1,var(--destructive-subtle,var(--muted)))]';
    if (tone === 'neutral') return 'border-s-muted-foreground/50 bg-[var(--svadmin-fill-2,var(--muted))]/60';
    return 'border-s-primary bg-primary/6';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'action-bar'}
  {@const rawActions = Array.isArray(props['actions']) ? props['actions'] : []}
  <section
    class="flex w-full min-w-0 flex-wrap items-center justify-between gap-2.5 rounded-[4px] border border-border bg-card px-3.5 py-2.5"
    data-surface-widget="action-bar"
    data-widget-id={widgetId}
    data-testid="surface-action-bar"
  >
    {#if title}
      <span class="text-xs font-semibold text-foreground">{title}</span>
    {/if}
    <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label={title || 'Actions'}>
      {#each rawActions as rawAct, idx (idx)}
        {#if rawAct && typeof rawAct === 'object'}
          {@const act = rawAct as Record<string, unknown>}
          {@const actId = typeof act['id'] === 'string' ? act['id'] : `act-${idx}`}
          {@const actLabel = typeof act['label'] === 'string' ? act['label'] : actId}
          {@const actBadge = typeof act['badge'] === 'string' ? act['badge'] : ''}
          {@const isSelected = activeActionId === actId}
          <button
            type="button"
            data-testid="surface-action-btn-{actId}"
            aria-pressed={isSelected}
            class="inline-flex h-7 items-center gap-1.5 rounded-[2px] border px-2.5 text-xs font-medium transition-colors cursor-pointer {actionVariantClass(act['variant'], isSelected)}"
            onclick={() => {
              activeActionId = actId;
              const rawVal = act['value'];
              const val =
                typeof rawVal === 'number' || typeof rawVal === 'boolean'
                  ? rawVal
                  : String(rawVal ?? '');
              emitParam(act['param'], val);
            }}
          >
            <span>{actLabel}</span>
            {#if actBadge}
              <span class="rounded-[2px] bg-card/80 px-1 py-0.2 text-[10px] font-semibold text-foreground">
                {actBadge}
              </span>
            {/if}
          </button>
        {/if}
      {/each}
    </div>
  </section>
{:else if widgetType === 'metric-diff'}
  {@const rawItems = Array.isArray(props['items']) ? props['items'] : []}
  <section
    class="flex w-full min-w-0 flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5"
    data-surface-widget="metric-diff"
    data-widget-id={widgetId}
    data-testid="surface-metric-diff"
  >
    {#if title}
      <header class="flex items-center justify-between gap-2">
        <h3 class="m-0 text-xs font-semibold text-foreground">{title}</h3>
      </header>
    {/if}
    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {#each rawItems as rawItem, idx (idx)}
        {#if rawItem && typeof rawItem === 'object'}
          {@const item = rawItem as Record<string, unknown>}
          {@const label = typeof item['label'] === 'string' ? item['label'] : `Metric ${idx + 1}`}
          {@const before = String(item['before'] ?? '—')}
          {@const after = String(item['after'] ?? '—')}
          {@const delta = typeof item['delta'] === 'string' ? item['delta'] : ''}
          <div
            class="flex flex-col gap-1 rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))]/65 px-3 py-2"
            data-testid="surface-metric-diff-row-{idx}"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="truncate text-[11px] font-medium text-muted-foreground">{label}</span>
              {#if delta}
                <span class="shrink-0 rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums {deltaBadgeClass(item['tone'])}">
                  {delta}
                </span>
              {/if}
            </div>
            <div class="flex items-baseline gap-2 tabular-nums">
              <span class="text-xs text-muted-foreground line-through decoration-muted-foreground/50">{before}</span>
              <span class="text-[11px] text-muted-foreground" aria-hidden="true">→</span>
              <span class="text-sm font-semibold text-foreground">{after}</span>
            </div>
          </div>
        {/if}
      {/each}
    </div>
  </section>
{:else if widgetType === 'step-tracker'}
  {@const rawSteps = (Array.isArray(props['steps']) ? props['steps'] : []) as StepTrackerWidgetProps['steps']}
  {@const configuredCurrent = typeof props['currentStep'] === 'number' ? props['currentStep'] : undefined}
  {@const effectiveCurrent = stepIndexOverride !== undefined ? stepIndexOverride : configuredCurrent}
  {@const summary = computeStepTrackerSummary(rawSteps, effectiveCurrent)}
  {@const interactive = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-[4px] border border-border bg-card p-3.5"
    data-surface-widget="step-tracker"
    data-widget-id={widgetId}
    data-testid="surface-step-tracker"
  >
    <header class="flex items-center justify-between gap-2">
      <h3 class="m-0 text-xs font-semibold text-foreground">{title}</h3>
      <span
        class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground"
        data-testid="surface-step-summary"
      >
        Step {Math.min(summary.total, summary.activeIndex + 1)} / {summary.total} ({summary.percent}%)
      </span>
    </header>
    <ol class="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-3">
      {#each rawSteps as step, idx (step.key)}
        {@const isError = step.status === 'error'}
        {@const isActive = idx === summary.activeIndex}
        {@const isCompleted = step.status === 'completed' || (step.status === undefined && idx < summary.activeIndex)}
        <li class="min-w-0">
          {#if interactive}
            <button
              type="button"
              data-testid="surface-step-item-{step.key}"
              aria-current={isActive ? 'step' : undefined}
              class="flex w-full min-w-0 items-start gap-2.5 rounded-[2px] border px-2.5 py-2 text-left transition-colors cursor-pointer {isError
                ? 'border-destructive/40 bg-[var(--danger-light-1,var(--destructive-subtle,var(--muted)))]'
                : isActive
                  ? 'border-primary bg-primary/8'
                  : 'border-border/70 bg-[var(--svadmin-fill-2,var(--muted))]/45 hover:bg-[var(--svadmin-fill-3,var(--accent))]'}"
              onclick={() => {
                stepIndexOverride = idx;
                emitParam(props['param'], step.key);
              }}
            >
              <span
                class="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums {isError
                  ? 'bg-destructive text-primary-foreground'
                  : isCompleted
                    ? 'bg-success text-primary-foreground'
                    : isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-[var(--svadmin-fill-3,var(--muted))] text-muted-foreground'}"
              >
                {isCompleted && !isError ? '✓' : idx + 1}
              </span>
              <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="truncate text-xs font-medium text-foreground">{step.label}</span>
                {#if step.description}
                  <span class="line-clamp-2 text-[11px] text-muted-foreground">{step.description}</span>
                {/if}
              </span>
            </button>
          {:else}
            <div
              data-testid="surface-step-item-{step.key}"
              class="flex w-full min-w-0 items-start gap-2.5 rounded-[2px] border px-2.5 py-2 {isError
                ? 'border-destructive/40 bg-[var(--danger-light-1,var(--destructive-subtle,var(--muted)))]'
                : isActive
                  ? 'border-primary bg-primary/8'
                  : 'border-border/70 bg-[var(--svadmin-fill-2,var(--muted))]/45'}"
            >
              <span
                class="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums {isError
                  ? 'bg-destructive text-primary-foreground'
                  : isCompleted
                    ? 'bg-success text-primary-foreground'
                    : isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-[var(--svadmin-fill-3,var(--muted))] text-muted-foreground'}"
              >
                {isCompleted && !isError ? '✓' : idx + 1}
              </span>
              <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="truncate text-xs font-medium text-foreground">{step.label}</span>
                {#if step.description}
                  <span class="line-clamp-2 text-[11px] text-muted-foreground">{step.description}</span>
                {/if}
              </div>
            </div>
          {/if}
        </li>
      {/each}
    </ol>
  </section>
{:else if widgetType === 'quote-callout'}
  {@const quoteText = typeof props['quote'] === 'string' ? props['quote'] : ''}
  {@const author = typeof props['author'] === 'string' ? props['author'] : ''}
  {@const source = typeof props['source'] === 'string' ? props['source'] : ''}
  {@const timestamp = typeof props['timestamp'] === 'string' ? props['timestamp'] : ''}
  {@const badge = typeof props['badge'] === 'string' ? props['badge'] : ''}
  <figure
    class="m-0 flex w-full min-w-0 flex-col gap-2 rounded-[2px] border border-border border-s-2 px-3.5 py-2.5 {quoteBorderClass(props['tone'])}"
    data-surface-widget="quote-callout"
    data-widget-id={widgetId}
    data-testid="surface-quote-callout"
  >
    <div class="flex items-start justify-between gap-2">
      <blockquote class="m-0 text-xs leading-relaxed text-foreground italic">
        “{quoteText}”
      </blockquote>
      {#if badge}
        <span class="shrink-0 rounded-[2px] bg-card px-1.5 py-0.5 text-[10px] font-medium text-foreground">
          {badge}
        </span>
      {/if}
    </div>
    {#if author || source || timestamp}
      <figcaption class="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
        {#if author}
          <span class="font-medium text-foreground">{author}</span>
        {/if}
        {#if source}
          <span>· {source}</span>
        {/if}
        {#if timestamp}
          <span class="tabular-nums">· {timestamp}</span>
        {/if}
      </figcaption>
    {/if}
  </figure>
{/if}
