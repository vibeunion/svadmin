<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeUnifiedDiffLines,
    type TreeOutlineWidgetProps,
  } from '../control-inspection-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let queryDraft = $state(
    untrack(() => (typeof props['defaultValue'] === 'string' ? props['defaultValue'] : '')),
  );
  let switchChecked = $state(
    untrack(() => Boolean(props['defaultChecked'])),
  );
  let selectedTreeKey = $state<string | undefined>(undefined);
  let expandedTreeMap = $state<Record<string, boolean>>({});

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function isNodeExpanded(key: string, defaultExp?: boolean): boolean {
    if (Object.hasOwn(expandedTreeMap, key)) return Boolean(expandedTreeMap[key]);
    return defaultExp !== false;
  }

  function toggleNodeExpanded(key: string, defaultExp?: boolean): void {
    const cur = isNodeExpanded(key, defaultExp);
    expandedTreeMap = { ...expandedTreeMap, [key]: !cur };
  }

  function toneBadgeClass(tone: unknown): string {
    if (tone === 'success') return 'bg-success/15 text-success';
    if (tone === 'warning') return 'bg-warning/15 text-warning';
    if (tone === 'danger') return 'bg-destructive/15 text-destructive';
    if (tone === 'info') return 'bg-primary/12 text-primary';
    return 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'search-box'}
  {@const label = typeof props['label'] === 'string' ? props['label'] : ''}
  {@const placeholder = typeof props['placeholder'] === 'string' ? props['placeholder'] : 'Search…'}
  {@const badge = typeof props['badge'] === 'string' ? props['badge'] : ''}
  <section
    class="flex w-full min-w-0 flex-col gap-1.5 rounded-[4px] border border-border bg-card px-3.5 py-2.5"
    data-surface-widget="search-box"
    data-widget-id={widgetId}
    data-testid="surface-search-box"
  >
    {#if label || badge}
      <div class="flex items-center justify-between gap-2">
        {#if label}
          <span class="text-xs font-medium text-foreground">{label}</span>
        {/if}
        {#if badge}
          <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            {badge}
          </span>
        {/if}
      </div>
    {/if}
    <div class="flex h-8 w-full items-center gap-1.5 rounded-[2px] border border-transparent bg-[var(--svadmin-fill-2,var(--muted))] px-2.5 transition-colors hover:bg-[var(--svadmin-fill-3,var(--accent))] focus-within:border-[var(--ring)] focus-within:bg-card">
      <input
        type="search"
        data-testid="surface-search-input"
        aria-label={label || placeholder}
        class="h-full min-w-0 flex-1 border-0 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
        {placeholder}
        value={queryDraft}
        oninput={(event) => {
          const next = (event.currentTarget as HTMLInputElement).value;
          queryDraft = next;
          emitParam(props['param'], next);
        }}
      />
      {#if queryDraft.length > 0}
        <button
          type="button"
          data-testid="surface-search-clear"
          aria-label="Clear search"
          class="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-xs text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={() => {
            queryDraft = '';
            emitParam(props['param'], '');
          }}
        >
          ×
        </button>
      {/if}
    </div>
  </section>
{:else if widgetType === 'toggle-card'}
  {@const label = typeof props['label'] === 'string' ? props['label'] : ''}
  {@const description = typeof props['description'] === 'string' ? props['description'] : ''}
  {@const badge = typeof props['badge'] === 'string' ? props['badge'] : ''}
  <section
    class="flex w-full min-w-0 items-center justify-between gap-3 rounded-[4px] border border-border bg-card px-3.5 py-2.5"
    data-surface-widget="toggle-card"
    data-widget-id={widgetId}
    data-testid="surface-toggle-card"
  >
    <div class="flex min-w-0 flex-1 flex-col gap-0.5">
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="text-xs font-semibold text-foreground">{label}</span>
        {#if badge}
          <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            {badge}
          </span>
        {/if}
      </div>
      {#if description}
        <span class="text-[11px] text-muted-foreground">{description}</span>
      {/if}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={switchChecked}
      aria-label={label}
      data-testid="surface-switch-toggle"
      class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-0 p-0.5 transition-colors {switchChecked
        ? 'bg-primary'
        : 'bg-[var(--svadmin-fill-3,var(--muted))]'}"
      onclick={() => {
        const next = !switchChecked;
        switchChecked = next;
        emitParam(props['param'], next);
      }}
    >
      <span
        class="inline-block size-4 rounded-full bg-card shadow-xs transition-transform duration-150 {switchChecked
          ? 'translate-x-4 rtl:-translate-x-4'
          : 'translate-x-0'}"
      ></span>
    </button>
  </section>
{:else if widgetType === 'code-diff'}
  {@const beforeText = typeof props['before'] === 'string' ? props['before'] : ''}
  {@const afterText = typeof props['after'] === 'string' ? props['after'] : ''}
  {@const language = typeof props['language'] === 'string' ? props['language'] : ''}
  {@const diff = computeUnifiedDiffLines(beforeText, afterText)}
  <section
    class="flex w-full min-w-0 flex-col overflow-hidden rounded-[4px] border border-border bg-card"
    data-surface-widget="code-diff"
    data-widget-id={widgetId}
    data-testid="surface-code-diff"
  >
    <header class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-[var(--svadmin-fill-1,var(--muted))] px-3.5 py-2">
      <div class="flex items-center gap-2">
        <h3 class="m-0 text-xs font-semibold text-foreground">{title}</h3>
        {#if language}
          <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {language}
          </span>
        {/if}
      </div>
      <div class="flex items-center gap-1.5 font-mono text-[11px] tabular-nums" data-testid="surface-code-diff-stats">
        <span class="text-success">+{diff.additions}</span>
        <span class="text-destructive">-{diff.deletions}</span>
      </div>
    </header>
    <div class="max-h-60 overflow-auto py-1 font-mono text-[11px] leading-relaxed">
      {#each diff.lines as line, idx (`${line.kind}:${idx}`)}
        <div
          class="flex items-baseline gap-2 px-3 py-0.5 whitespace-pre-wrap break-all {line.kind === 'add'
            ? 'bg-success/12 text-success'
            : line.kind === 'remove'
              ? 'bg-destructive/12 text-destructive'
              : 'text-foreground'}"
          data-diff-kind={line.kind}
        >
          <span class="w-6 shrink-0 select-none text-end text-[10px] tabular-nums text-muted-foreground">
            {line.lineNo}
          </span>
          <span class="w-3 shrink-0 select-none font-semibold">
            {line.kind === 'add' ? '+' : line.kind === 'remove' ? '-' : ' '}
          </span>
          <span class="min-w-0 flex-1">{line.text}</span>
        </div>
      {/each}
    </div>
  </section>
{:else if widgetType === 'tree-outline'}
  {@const rawNodes = (Array.isArray(props['nodes']) ? props['nodes'] : []) as TreeOutlineWidgetProps['nodes']}
  {@const interactive = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-2 rounded-[4px] border border-border bg-card p-3.5"
    data-surface-widget="tree-outline"
    data-widget-id={widgetId}
    data-testid="surface-tree-outline"
  >
    <header class="flex items-center justify-between gap-2">
      <h3 class="m-0 text-xs font-semibold text-foreground">{title}</h3>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1 p-0" role="tree" aria-label={title}>
      {#each rawNodes as node (node.key)}
        {@const hasChildren = Boolean(node.children && node.children.length > 0)}
        {@const expanded = isNodeExpanded(node.key, node.defaultExpanded)}
        {@const isSelected = selectedTreeKey === node.key}
        <li role="treeitem" aria-expanded={hasChildren ? expanded : undefined} aria-selected={isSelected}>
          <div class="flex items-center gap-1">
            {#if hasChildren}
              <button
                type="button"
                data-testid="surface-tree-toggle-{node.key}"
                aria-label="Toggle {node.label}"
                class="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-[11px] text-muted-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
                onclick={() => toggleNodeExpanded(node.key, node.defaultExpanded)}
              >
                {expanded ? '▾' : '▸'}
              </button>
            {:else}
              <span class="inline-block size-5 shrink-0"></span>
            {/if}
            <button
              type="button"
              data-testid="surface-tree-node-{node.key}"
              class="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-[2px] border-0 px-2 py-1 text-start text-xs transition-colors {interactive ? 'cursor-pointer' : 'cursor-default'} {isSelected
                ? 'bg-primary/10 font-semibold text-primary'
                : 'bg-transparent text-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))]'}"
              onclick={() => {
                if (!interactive) return;
                selectedTreeKey = node.key;
                emitParam(props['param'], node.key);
              }}
            >
              <span class="truncate">{node.label}</span>
              <span class="flex shrink-0 items-center gap-1.5">
                {#if node.meta}
                  <span class="font-mono text-[10px] tabular-nums text-muted-foreground">{node.meta}</span>
                {/if}
                {#if node.badge}
                  <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium {toneBadgeClass(node.tone)}">
                    {node.badge}
                  </span>
                {/if}
              </span>
            </button>
          </div>
          {#if hasChildren && expanded && node.children}
            <ul class="m-0 ms-5 mt-0.5 flex list-none flex-col gap-0.5 border-s border-border ps-2" role="group">
              {#each node.children as child (child.key)}
                {@const childSelected = selectedTreeKey === child.key}
                <li role="treeitem" aria-selected={childSelected}>
                  <button
                    type="button"
                    data-testid="surface-tree-node-{child.key}"
                    class="flex w-full min-w-0 items-center justify-between gap-2 rounded-[2px] border-0 px-2 py-1 text-start text-xs transition-colors {interactive ? 'cursor-pointer' : 'cursor-default'} {childSelected
                      ? 'bg-primary/10 font-semibold text-primary'
                      : 'bg-transparent text-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))]'}"
                    onclick={() => {
                      if (!interactive) return;
                      selectedTreeKey = child.key;
                      emitParam(props['param'], child.key);
                    }}
                  >
                    <span class="truncate">{child.label}</span>
                    <span class="flex shrink-0 items-center gap-1.5">
                      {#if child.meta}
                        <span class="font-mono text-[10px] tabular-nums text-muted-foreground">{child.meta}</span>
                      {/if}
                      {#if child.badge}
                        <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium {toneBadgeClass(child.tone)}">
                          {child.badge}
                        </span>
                      {/if}
                    </span>
                  </button>
                </li>
              {/each}
            </ul>
          {/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}
