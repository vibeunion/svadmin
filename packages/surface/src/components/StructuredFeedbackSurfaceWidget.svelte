<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import { computeChecklistProgress } from '../structured-feedback-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let dismissed = $state(false);
  let activeTagVal = $state<string | number | undefined>(undefined);
  let checkedMap = $state<Record<string, boolean>>({});

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function bannerSurfaceClass(tone: unknown): string {
    if (tone === 'success') return 'bg-emerald-500/12 text-foreground border-emerald-500/25';
    if (tone === 'warning') return 'bg-[var(--warning-light-1,rgba(245,158,11,0.12))] text-foreground border-amber-500/25';
    if (tone === 'danger') return 'bg-[var(--danger-light-1,rgba(239,68,68,0.12))] text-foreground border-destructive/25';
    if (tone === 'neutral') return 'bg-[var(--svadmin-fill-2,var(--muted))] text-foreground border-transparent';
    return 'bg-primary/10 text-foreground border-primary/20';
  }

  function tagChipClass(tone: unknown, selected: boolean): string {
    if (selected) return 'bg-primary text-primary-foreground font-medium';
    if (tone === 'success') return 'bg-emerald-500/14 text-emerald-700 dark:text-emerald-300';
    if (tone === 'warning') return 'bg-amber-500/15 text-amber-700 dark:text-amber-300';
    if (tone === 'danger') return 'bg-destructive/14 text-destructive';
    if (tone === 'info') return 'bg-primary/12 text-primary';
    return 'bg-[var(--svadmin-fill-2,var(--muted))] text-foreground';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'alert-banner'}
  {#if !dismissed}
    {@const tone = props['tone'] ?? 'info'}
    {@const desc = typeof props['description'] === 'string' ? props['description'] : ''}
    {@const badge = typeof props['badge'] === 'string' ? props['badge'] : ''}
    {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
    {@const hasAction = Boolean(actionLabel && typeof props['actionParam'] === 'string')}
    <section
      role="status"
      class="flex w-full min-w-0 flex-wrap items-start justify-between gap-3 rounded-[4px] border px-3.5 py-2.5 {bannerSurfaceClass(tone)}"
      data-surface-widget="alert-banner"
      data-widget-id={widgetId}
      data-tone={String(tone)}
      data-testid="surface-alert-banner"
    >
      <div class="flex min-w-0 flex-1 flex-col gap-0.5">
        <div class="flex flex-wrap items-center gap-2">
          <strong class="text-xs font-semibold text-foreground">{title}</strong>
          {#if badge}
            <span class="rounded-[2px] bg-card/80 px-1.5 py-0.5 text-[10px] font-medium text-foreground">
              {badge}
            </span>
          {/if}
        </div>
        {#if desc}
          <p class="m-0 text-xs leading-relaxed text-muted-foreground">{desc}</p>
        {/if}
      </div>
      <div class="flex shrink-0 items-center gap-1.5">
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-alert-action"
            class="inline-flex h-6 items-center rounded-[2px] border border-border bg-card px-2 text-xs font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] cursor-pointer"
            onclick={() => {
              const rawVal = props['actionValue'];
              const val =
                typeof rawVal === 'number' || typeof rawVal === 'boolean'
                  ? rawVal
                  : String(rawVal ?? '');
              emitParam(props['actionParam'], val);
            }}
          >
            {actionLabel}
          </button>
        {/if}
        {#if props['dismissible'] === true}
          <button
            type="button"
            aria-label="Dismiss alert"
            data-testid="surface-alert-dismiss"
            class="inline-flex size-6 items-center justify-center rounded-[2px] border-0 bg-transparent text-xs text-muted-foreground transition-colors hover:bg-card/60 hover:text-foreground cursor-pointer"
            onclick={() => {
              dismissed = true;
            }}
          >
            ×
          </button>
        {/if}
      </div>
    </section>
  {/if}
{:else if widgetType === 'tag-group'}
  {@const rawItems = Array.isArray(props['items']) ? props['items'] : []}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-2 rounded-lg border border-border bg-card px-3.5 py-3 text-foreground"
    data-surface-widget="tag-group"
    data-widget-id={widgetId}
    data-testid="surface-tag-group"
  >
    {#if title}
      <span class="text-xs font-medium text-muted-foreground">{title}</span>
    {/if}
    <div class="flex flex-wrap items-center gap-1.5" role="list">
      {#each rawItems as rawItem, idx (idx)}
        {#if rawItem && typeof rawItem === 'object'}
          {@const item = rawItem as Record<string, unknown>}
          {@const label = String(item['label'] ?? '')}
          {@const val =
            typeof item['value'] === 'number'
              ? item['value']
              : typeof item['value'] === 'string'
                ? item['value']
                : label}
          {@const meta = typeof item['meta'] === 'string' ? item['meta'] : ''}
          {@const isSelected = activeTagVal !== undefined && activeTagVal === val}
          <span role="listitem">
            {#if hasParam}
              <button
                type="button"
                aria-pressed={isSelected}
                data-testid="surface-tag-chip-{String(val)}"
                class="inline-flex h-6 items-center gap-1 rounded-[2px] border-0 px-2 text-xs transition-colors cursor-pointer {tagChipClass(item['tone'], isSelected)}"
                onclick={() => {
                  activeTagVal = val;
                  emitParam(props['param'], val);
                }}
              >
                <span>{label}</span>
                {#if meta}
                  <span class="opacity-75">· {meta}</span>
                {/if}
              </button>
            {:else}
              <span
                data-testid="surface-tag-chip-{String(val)}"
                class="inline-flex h-6 items-center gap-1 rounded-[2px] px-2 text-xs {tagChipClass(item['tone'], false)}"
              >
                <span>{label}</span>
                {#if meta}
                  <span class="opacity-75">· {meta}</span>
                {/if}
              </span>
            {/if}
          </span>
        {/if}
      {/each}
    </div>
  </section>
{:else if widgetType === 'checklist-card'}
  {@const rawItems = Array.isArray(props['items'])
    ? props['items'].filter(
        (it): it is {
          key: string;
          label: string;
          description?: string;
          checked?: boolean;
          required?: boolean;
          badge?: string;
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['key'] === 'string'),
      )
    : []}
  {@const summary = computeChecklistProgress(rawItems, checkedMap)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="checklist-card"
    data-widget-id={widgetId}
    data-testid="surface-checklist-card"
  >
    <div class="flex items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="text-xs font-medium tabular-nums text-muted-foreground" data-testid="surface-checklist-summary">
        {summary.completed} / {summary.total} ({summary.percent}%)
      </span>
    </div>
    <div
      class="h-1.5 w-full overflow-hidden rounded-full bg-muted"
      role="progressbar"
      aria-valuenow={summary.percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        class="h-full rounded-full bg-primary transition-all duration-150"
        style="width: {summary.percent}%"
      ></div>
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each rawItems as item (item.key)}
        {@const isChecked = Object.hasOwn(checkedMap, item.key) ? Boolean(checkedMap[item.key]) : Boolean(item.checked)}
        <li>
          <button
            type="button"
            role="checkbox"
            aria-checked={isChecked}
            data-testid="surface-checklist-item-{item.key}"
            class="flex w-full items-start justify-between gap-2.5 rounded-[2px] border-0 bg-transparent px-2 py-1.5 text-start transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] cursor-pointer"
            onclick={() => {
              const nextMap = { ...checkedMap, [item.key]: !isChecked };
              checkedMap = nextMap;
              if (typeof props['param'] === 'string' && props['param'].length > 0) {
                const completedKeys = rawItems
                  .filter((it) => (Object.hasOwn(nextMap, it.key) ? Boolean(nextMap[it.key]) : Boolean(it.checked)))
                  .map((it) => it.key)
                  .join(',');
                emitParam(props['param'], completedKeys);
              }
            }}
          >
            <span class="flex min-w-0 items-start gap-2">
              <span
                class="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-[2px] border text-[10px] font-bold transition-colors {isChecked
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-transparent'}"
                aria-hidden="true"
              >
                ✓
              </span>
              <span class="flex min-w-0 flex-col gap-0.5">
                <span class="text-xs font-medium {isChecked ? 'text-muted-foreground line-through' : 'text-foreground'}">
                  {item.label}
                  {#if item.required}
                    <span class="ms-0.5 text-destructive">*</span>
                  {/if}
                </span>
                {#if item.description}
                  <span class="text-[11px] text-muted-foreground">{item.description}</span>
                {/if}
              </span>
            </span>
            {#if item.badge}
              <span class="shrink-0 rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                {item.badge}
              </span>
            {/if}
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'empty-placeholder'}
  {@const isSimple = props['variant'] === 'simple'}
  {@const desc = typeof props['description'] === 'string' ? props['description'] : ''}
  {@const resetLabel = typeof props['resetLabel'] === 'string' ? props['resetLabel'] : ''}
  {@const hasReset = Boolean(resetLabel && typeof props['resetParam'] === 'string')}
  <section
    class="flex w-full min-w-0 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card text-center text-foreground {isSimple ? 'gap-1.5 px-4 py-4' : 'gap-2 px-6 py-7'}"
    data-surface-widget="empty-placeholder"
    data-widget-id={widgetId}
    data-variant={isSimple ? 'simple' : 'default'}
    data-testid="surface-empty-placeholder"
  >
    <span
      class="inline-flex items-center justify-center rounded-full bg-[var(--svadmin-fill-2,var(--muted))] font-mono text-xs text-muted-foreground {isSimple ? 'size-8' : 'size-11'}"
      aria-hidden="true"
    >
      ∅
    </span>
    <h4 class="m-0 text-sm font-medium text-foreground">{title}</h4>
    {#if desc}
      <p class="m-0 max-w-md text-xs leading-relaxed text-muted-foreground">{desc}</p>
    {/if}
    {#if hasReset}
      <button
        type="button"
        data-testid="surface-empty-reset"
        class="mt-1 inline-flex h-7 items-center rounded-[2px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-3,var(--accent))] cursor-pointer"
        onclick={() => {
          const rawVal = props['resetValue'];
          const val =
            typeof rawVal === 'number' || typeof rawVal === 'boolean'
              ? rawVal
              : String(rawVal ?? '');
          emitParam(props['resetParam'], val);
        }}
      >
        {resetLabel}
      </button>
    {/if}
  </section>
{/if}
