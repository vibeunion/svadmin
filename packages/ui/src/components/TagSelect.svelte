<script module lang="ts">
  export interface TagSelectOption {
    value: string;
    label: string;
    count?: number;
    disabled?: boolean;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { ChevronDown, ChevronUp } from '@lucide/svelte';
  import { cn } from '../utils.js';

  interface Props {
    options: readonly TagSelectOption[];
    value?: string[];
    label?: string;
    expandable?: boolean;
    defaultExpanded?: boolean;
    hideCheckAll?: boolean;
    allLabel?: string;
    expandText?: string;
    collapseText?: string;
    onchange?: (nextValue: string[]) => void;
    class?: string;
  }

  let {
    options,
    value = $bindable<string[]>([]),
    label,
    expandable = true,
    defaultExpanded = false,
    hideCheckAll = false,
    allLabel,
    expandText,
    collapseText,
    onchange,
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const resolvedAllLabel = $derived(allLabel ?? (isZh ? '全部' : 'All'));
  const resolvedExpandText = $derived(expandText ?? (isZh ? '展开' : 'Expand'));
  const resolvedCollapseText = $derived(collapseText ?? (isZh ? '收起' : 'Collapse'));

  let expanded = $state(untrack(() => defaultExpanded));
  let listEl = $state<HTMLDivElement | null>(null);
  let hasOverflow = $state(false);

  function measureOverflow(): void {
    if (!listEl || expanded) return;
    hasOverflow = listEl.scrollHeight > listEl.clientHeight + 2;
  }

  $effect(() => {
    void options.length;
    void expandable;
    const el = listEl;
    if (!el || !expandable) {
      hasOverflow = false;
      return;
    }
    measureOverflow();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measureOverflow());
    ro.observe(el);
    return () => ro.disconnect();
  });

  const enabledValues = $derived(options.filter((opt) => !opt.disabled).map((opt) => opt.value));
  const allSelected = $derived(
    enabledValues.length > 0 && enabledValues.every((val) => value.includes(val)),
  );

  function updateSelection(next: string[]): void {
    value = next;
    onchange?.(next);
  }

  function toggleAll(): void {
    if (allSelected) {
      updateSelection([]);
    } else {
      updateSelection([...enabledValues]);
    }
  }

  function toggleTag(opt: TagSelectOption): void {
    if (opt.disabled) return;
    if (value.includes(opt.value)) {
      updateSelection(value.filter((v) => v !== opt.value));
    } else {
      updateSelection([...value, opt.value]);
    }
  }
</script>

<div
  class={cn('flex items-start gap-3 text-sm', className)}
  data-svadmin-component="TagSelect"
  data-expanded={expanded ? 'true' : 'false'}
>
  {#if label}
    <span class="shrink-0 py-1 text-xs font-medium text-muted-foreground">{label}:</span>
  {/if}
  <div
    bind:this={listEl}
    class={cn(
      'flex flex-1 flex-wrap items-center gap-1.5 min-w-0 leading-[1.75rem]',
      expandable && !expanded && 'max-h-[2rem] overflow-hidden',
    )}
    data-svadmin-tag-select-list
  >
    {#if !hideCheckAll}
      <button
        type="button"
        aria-pressed={allSelected}
        data-svadmin-tag-select-all
        onclick={toggleAll}
        class={cn(
          'inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
          allSelected
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted/60 text-muted-foreground hover:bg-accent hover:text-foreground',
        )}
      >
        {resolvedAllLabel}
      </button>
    {/if}
    {#each options as opt (opt.value)}
      {@const selected = value.includes(opt.value)}
      <button
        type="button"
        aria-pressed={selected}
        disabled={opt.disabled}
        data-svadmin-tag-select-item={opt.value}
        onclick={() => toggleTag(opt)}
        class={cn(
          'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50',
          selected
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted/60 text-muted-foreground hover:bg-accent hover:text-foreground',
        )}
      >
        <span>{opt.label}</span>
        {#if opt.count !== undefined}
          <span class={cn('text-xs', selected ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
            ({opt.count})
          </span>
        {/if}
      </button>
    {/each}
  </div>
  {#if expandable && (hasOverflow || expanded)}
    <button
      type="button"
      data-svadmin-tag-select-toggle
      aria-expanded={expanded}
      onclick={() => { expanded = !expanded; }}
      class="inline-flex shrink-0 items-center gap-1 py-1 text-xs font-medium text-primary hover:underline cursor-pointer"
    >
      <span>{expanded ? resolvedCollapseText : resolvedExpandText}</span>
      {#if expanded}
        <ChevronUp class="h-3.5 w-3.5" aria-hidden="true" />
      {:else}
        <ChevronDown class="h-3.5 w-3.5" aria-hidden="true" />
      {/if}
    </button>
  {/if}
</div>
