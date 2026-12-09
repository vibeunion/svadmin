<script lang="ts">
  import { untrack } from 'svelte';
  import { ChevronRight, ChevronDown, Check, Minus, Search, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Popover from './ui/popover/index.js';
  import { hasComponentConfig, resolveSizeToken, useComponentConfig, type ControlVariant } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { cn } from '../utils.js';

  export interface VirtualTreeNode {
    value: string | number;
    label: string;
    children?: VirtualTreeNode[] | undefined;
    disabled?: boolean | undefined;
    [key: string]: unknown;
  }

  export interface VirtualTreeSelectProps {
    options?: VirtualTreeNode[] | undefined;
    value?: string | number | (string | number)[] | undefined;
    multiple?: boolean | undefined;
    placeholder?: string | undefined;
    ariaLabel?: string | undefined;
    disabled?: boolean | undefined;
    invalid?: boolean | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    variant?: ControlVariant | undefined;
    height?: number | undefined;
    itemHeight?: number | undefined;
    searchable?: boolean | undefined;
    cascade?: boolean | undefined;
    class?: string | undefined;
    onchange?: ((val: string | number | (string | number)[]) => void) | undefined;
  }

  let {
    options = [],
    value = $bindable(undefined),
    multiple = false,
    placeholder,
    ariaLabel,
    disabled: disabledProp,
    invalid = false,
    size: sizeProp,
    variant: variantProp,
    height = 260,
    itemHeight = 32,
    searchable = true,
    cascade = true,
    class: className = '',
    onchange,
  }: VirtualTreeSelectProps = $props();

  const uid = $props.id();
  const treeId = `svadmin-vtree-${uid}`;
  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();

  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const resolvedSize = $derived(resolveSizeToken(sizeProp, config, formCtx?.size()));
  const resolvedVariant = $derived<ControlVariant>(variantProp ?? config.variant ?? 'outlined');
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));

  const resolvedPlaceholder = $derived(
    placeholder ?? componentText(i18n, activeLocale, 'virtualTreeSelect.placeholder', config.localeMessages),
  );
  const clearSelectionText = $derived(
    componentText(i18n, activeLocale, 'virtualTreeSelect.clearSelection', config.localeMessages),
  );
  const searchPlaceholderText = $derived(
    componentText(i18n, activeLocale, 'virtualTreeSelect.searchPlaceholder', config.localeMessages),
  );
  const emptyNodesText = $derived(
    componentText(i18n, activeLocale, 'virtualTreeSelect.noMatchingNodes', config.localeMessages),
  );
  const expandText = $derived(componentText(i18n, activeLocale, 'tree.expand', config.localeMessages));
  const collapseText = $derived(componentText(i18n, activeLocale, 'tree.collapse', config.localeMessages));

  let isOpen = $state(false);
  let searchQuery = $state('');
  let expandedKeys = $state<Set<string | number>>(new Set());
  let scrollTop = $state(0);
  let activeRowIndex = $state(0);
  let viewportEl = $state<HTMLDivElement | null>(null);
  let triggerBtnEl = $state<HTMLButtonElement | null>(null);

  const selectedSet = $derived.by<Set<string | number>>(() => {
    if (value === undefined || value === null) return new Set();
    if (Array.isArray(value)) return new Set(value);
    return new Set([value]);
  });

  function isLeaf(node: VirtualTreeNode): boolean {
    return !node.children || node.children.length === 0;
  }

  function setNodeExpanded(key: string | number, expand: boolean) {
    const next = new Set(expandedKeys);
    if (expand) next.add(key);
    else next.delete(key);
    expandedKeys = next;
  }

  function toggleExpand(key: string | number, e?: MouseEvent) {
    e?.stopPropagation();
    setNodeExpanded(key, !expandedKeys.has(key));
  }

  const nodeMap = $derived.by<Map<string | number, VirtualTreeNode>>(() => {
    const map = new Map<string | number, VirtualTreeNode>();
    function traverse(list: VirtualTreeNode[]) {
      for (const n of list) {
        map.set(n.value, n);
        if (n.children) traverse(n.children);
      }
    }
    traverse(options);
    return map;
  });

  function getAllDescendantValues(node: VirtualTreeNode): (string | number)[] {
    const res: (string | number)[] = [];
    function walk(curr: VirtualTreeNode) {
      if (isLeaf(curr)) res.push(curr.value);
      else if (curr.children) for (const c of curr.children) walk(c);
    }
    walk(node);
    return res;
  }

  function getNodeCheckState(node: VirtualTreeNode): 'checked' | 'indeterminate' | 'unchecked' {
    if (isLeaf(node)) return selectedSet.has(node.value) ? 'checked' : 'unchecked';
    const descendants = getAllDescendantValues(node);
    if (descendants.length === 0) return selectedSet.has(node.value) ? 'checked' : 'unchecked';
    let checkedCount = 0;
    for (const d of descendants) if (selectedSet.has(d)) checkedCount++;
    if (checkedCount === descendants.length) return 'checked';
    if (checkedCount > 0) return 'indeterminate';
    return 'unchecked';
  }

  function handleSelectNode(node: VirtualTreeNode) {
    if (node.disabled) return;
    if (!multiple) {
      value = node.value;
      onchange?.(node.value);
      isOpen = false;
      return;
    }
    const next = new Set(selectedSet);
    if (cascade && !isLeaf(node)) {
      const descendants = getAllDescendantValues(node);
      const isCurrentlyAll = descendants.every((val) => next.has(val));
      if (isCurrentlyAll) {
        for (const v of descendants) next.delete(v);
        next.delete(node.value);
      } else {
        for (const v of descendants) next.add(v);
        next.add(node.value);
      }
    } else if (next.has(node.value)) {
      next.delete(node.value);
    } else {
      next.add(node.value);
    }
    const arr = Array.from(next);
    value = arr;
    onchange?.(arr);
  }

  interface FlatRow {
    node: VirtualTreeNode;
    depth: number;
    hasChildren: boolean;
    expanded: boolean;
  }

  const flattenedRows = $derived.by<FlatRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const rows: FlatRow[] = [];
    const matchExpanded = new Set<string | number>();
    const matchedKeys = new Set<string | number>();
    if (q) {
      function findMatches(list: VirtualTreeNode[], ancestors: (string | number)[]) {
        for (const n of list) {
          if (n.label.toLowerCase().includes(q)) {
            matchedKeys.add(n.value);
            for (const a of ancestors) matchExpanded.add(a);
          }
          if (n.children) findMatches(n.children, [...ancestors, n.value]);
        }
      }
      findMatches(options, []);
    }
    function walk(list: VirtualTreeNode[], depth: number) {
      for (const n of list) {
        const hasChildren = Boolean(n.children && n.children.length > 0);
        const isExp = q ? matchExpanded.has(n.value) || expandedKeys.has(n.value) : expandedKeys.has(n.value);
        if (!q || matchedKeys.has(n.value) || matchExpanded.has(n.value)) {
          rows.push({ node: n, depth, hasChildren, expanded: isExp });
        }
        if (hasChildren && n.children && (isExp || (q && matchExpanded.has(n.value)))) {
          walk(n.children, depth + 1);
        }
      }
    }
    walk(options, 0);
    return rows;
  });

  const totalCount = $derived(flattenedRows.length);
  const totalHeight = $derived(totalCount * itemHeight);
  const buffer = 4;
  const visibleCount = $derived(Math.ceil(height / itemHeight));
  const startIndex = $derived(Math.max(0, Math.floor(scrollTop / itemHeight) - buffer));
  const endIndex = $derived(Math.min(totalCount, startIndex + visibleCount + buffer * 2));
  const visibleRows = $derived(flattenedRows.slice(startIndex, endIndex));
  const offsetY = $derived(startIndex * itemHeight);

  $effect(() => {
    const len = flattenedRows.length;
    untrack(() => {
      if (len === 0) activeRowIndex = 0;
      else if (activeRowIndex >= len) activeRowIndex = len - 1;
    });
  });

  function ensureRowVisible(idx: number) {
    if (!viewportEl) return;
    const top = idx * itemHeight;
    const bottom = top + itemHeight;
    if (top < viewportEl.scrollTop) {
      viewportEl.scrollTop = top;
      scrollTop = top;
    } else if (bottom > viewportEl.scrollTop + height) {
      const nextScroll = bottom - height;
      viewportEl.scrollTop = nextScroll;
      scrollTop = nextScroll;
    }
  }

  function handleTreeKeydown(e: KeyboardEvent) {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      isOpen = false;
      triggerBtnEl?.focus();
      return;
    }
    if (totalCount === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeRowIndex = Math.min(totalCount - 1, activeRowIndex + 1);
      ensureRowVisible(activeRowIndex);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeRowIndex = Math.max(0, activeRowIndex - 1);
      ensureRowVisible(activeRowIndex);
    } else if (e.key === 'Home') {
      e.preventDefault();
      activeRowIndex = 0;
      ensureRowVisible(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      activeRowIndex = totalCount - 1;
      ensureRowVisible(activeRowIndex);
    } else {
      const row = flattenedRows[activeRowIndex];
      if (!row) return;
      if (e.key === 'ArrowRight' && row.hasChildren) {
        e.preventDefault();
        setNodeExpanded(row.node.value, true);
      } else if (e.key === 'ArrowLeft' && row.hasChildren && row.expanded) {
        e.preventDefault();
        setNodeExpanded(row.node.value, false);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if ((e.target as HTMLElement)?.tagName !== 'INPUT') {
          e.preventDefault();
          handleSelectNode(row.node);
        }
      }
    }
  }

  const displayLabels = $derived.by<string[]>(() => {
    if (value === undefined || value === null || value === '') return [];
    if (Array.isArray(value)) return value.map((v) => nodeMap.get(v)?.label ?? String(v));
    const single = nodeMap.get(value);
    return single ? [single.label] : [String(value)];
  });

  function removeSingleTag(val: string | number, e: MouseEvent) {
    e.stopPropagation();
    if (!multiple) {
      value = undefined;
      onchange?.(undefined as unknown as string);
      return;
    }
    const next = Array.from(selectedSet);
    const filtered = next.filter((item) => item !== val);
    value = filtered;
    onchange?.(filtered);
  }

  function handleClear(e: MouseEvent) {
    e.stopPropagation();
    value = multiple ? [] : undefined;
    onchange?.(multiple ? [] : (undefined as unknown as string));
  }
</script>

<div
  data-svadmin-component="VirtualTreeSelect"
  data-size={resolvedSize}
  data-variant={resolvedVariant}
  data-invalid={invalid || undefined}
  class={cn('relative w-full text-sm font-sans', className)}
>
  <Popover.Root bind:open={isOpen}>
    <div
      class={cn(
        'relative flex min-h-8 w-full items-center justify-between gap-1 rounded-[2px] border border-input bg-card px-2.5 py-1 text-sm shadow-xs transition-colors text-start',
        resolvedVariant === 'filled' && 'border-transparent bg-[var(--svadmin-fill-2)]',
        resolvedVariant === 'borderless' && 'border-transparent bg-transparent shadow-none',
        resolvedVariant === 'underlined' && 'rounded-none border-0 border-b border-input bg-transparent px-0 shadow-none',
        resolvedSize === 'mini' && 'min-h-6 px-2 py-0.5 text-xs',
        resolvedSize === 'small' && 'min-h-7 px-2.5 py-0.5 text-xs',
        resolvedSize === 'large' && 'min-h-9 px-3 py-1.5 text-sm',
        invalid && 'border-destructive',
        disabled && 'cursor-not-allowed bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] border-border',
      )}
    >
      <Popover.Trigger {disabled} class="flex min-w-0 flex-1 items-center">
        {#snippet child({ props })}
          <button
            {...props}
            bind:this={triggerBtnEl}
            type="button"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? treeId : undefined}
            aria-label={ariaLabel ?? resolvedPlaceholder}
            aria-invalid={invalid || undefined}
            {disabled}
            onclick={() => { if (!disabled) isOpen = !isOpen; }}
            onkeydown={(e) => {
              if (disabled) return;
              if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                isOpen = true;
              }
            }}
            class="flex min-w-0 flex-1 items-center bg-transparent text-start outline-none cursor-pointer disabled:cursor-not-allowed"
          >
            {#if displayLabels.length === 0}
              <span class="truncate text-muted-foreground select-none">{resolvedPlaceholder}</span>
            {:else if !multiple}
              <span class="truncate font-medium text-foreground">{displayLabels[0]}</span>
            {:else}
              <span class="sr-only">{displayLabels.join(', ')}</span>
            {/if}
          </button>
        {/snippet}
      </Popover.Trigger>

      {#if multiple && displayLabels.length > 0}
        <div class="flex flex-wrap items-center gap-1 overflow-hidden pe-1">
          {#each displayLabels as tag, idx (idx)}
            {@const tagVal = Array.isArray(value) ? value[idx] : undefined}
            <span class="inline-flex items-center gap-1 rounded-[2px] border border-border/50 bg-secondary/80 px-1.5 py-0.5 text-xs font-medium text-secondary-foreground">
              <span class="max-w-[120px] truncate">{tag}</span>
              {#if !disabled && tagVal !== undefined}
                <button
                  type="button"
                  aria-label={`${clearSelectionText}: ${tag}`}
                  class="inline-flex items-center text-muted-foreground hover:text-foreground cursor-pointer"
                  onclick={(e) => removeSingleTag(tagVal, e)}
                >
                  <X class="h-3 w-3" />
                </button>
              {/if}
            </span>
          {/each}
        </div>
      {/if}

      <div class="flex shrink-0 items-center gap-1 text-muted-foreground">
        {#if displayLabels.length > 0 && !disabled}
          <button
            type="button"
            aria-label={clearSelectionText}
            class="inline-flex items-center justify-center rounded-full p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
            onclick={handleClear}
          >
            <X class="h-3.5 w-3.5" />
          </button>
        {/if}
        <ChevronDown class={cn('h-3.5 w-3.5 transition-transform duration-200 pointer-events-none', isOpen && 'rotate-180')} />
      </div>
    </div>

    <Popover.Content
      align="start"
      class="w-(--bits-popover-anchor-width,18rem) overflow-hidden p-0"
      onkeydown={handleTreeKeydown}
    >
      {#if searchable}
        <div class="border-b border-border/60 bg-muted/20 p-2">
          <div class="relative flex items-center">
            <Search class="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              bind:value={searchQuery}
              aria-label={searchPlaceholderText}
              placeholder={searchPlaceholderText}
              class="w-full rounded-[2px] border border-input bg-background ps-8 pe-2.5 py-1 text-xs focus:outline-hidden focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>
      {/if}

      <div
        id={treeId}
        bind:this={viewportEl}
        role="tree"
        aria-label={ariaLabel ?? resolvedPlaceholder}
        aria-multiselectable={multiple ? 'true' : undefined}
        class="overflow-y-auto overscroll-contain"
        style="height: {height}px;"
        onscroll={(e) => { scrollTop = (e.currentTarget as HTMLElement).scrollTop; }}
      >
        {#if flattenedRows.length === 0}
          <div class="py-8 text-center text-xs text-muted-foreground select-none">
            {emptyNodesText}
          </div>
        {:else}
          <div class="relative w-full" style="height: {totalHeight}px;">
            <div class="absolute start-0 top-0 w-full" style="transform: translateY({offsetY}px);">
              {#each visibleRows as row, rowOffset (row.node.value)}
                {@const rowIndex = startIndex + rowOffset}
                {@const checkState = getNodeCheckState(row.node)}
                {@const isSelected = selectedSet.has(row.node.value)}
                <div
                  class={cn(
                    'flex items-center gap-1.5 pe-2 text-xs transition-colors',
                    rowIndex === activeRowIndex && 'bg-accent/50',
                    isSelected && !multiple && 'bg-primary/10 font-medium text-primary',
                    row.node.disabled && 'opacity-50',
                  )}
                  style="height: {itemHeight}px; padding-inline-start: {row.depth * 18 + 8}px;"
                >
                  {#if row.hasChildren}
                    <button
                      type="button"
                      tabindex="-1"
                      aria-label={row.expanded ? collapseText : expandText}
                      aria-expanded={row.expanded}
                      class="flex h-4 w-4 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
                      onclick={(e) => toggleExpand(row.node.value, e)}
                    >
                      <ChevronRight class={cn('h-3.5 w-3.5 transition-transform rtl:rotate-180', row.expanded && 'rotate-90 rtl:rotate-90')} />
                    </button>
                  {:else}
                    <span class="w-4 shrink-0" aria-hidden="true"></span>
                  {/if}

                  <button
                    type="button"
                    role="treeitem"
                    aria-selected={isSelected}
                    aria-expanded={row.hasChildren ? row.expanded : undefined}
                    aria-disabled={row.node.disabled ? 'true' : undefined}
                    disabled={row.node.disabled}
                    tabindex={rowIndex === activeRowIndex ? 0 : -1}
                    class="flex min-w-0 flex-1 items-center gap-1.5 py-1 text-start cursor-pointer disabled:cursor-not-allowed"
                    onclick={() => { activeRowIndex = rowIndex; handleSelectNode(row.node); }}
                  >
                    {#if multiple}
                      <span
                        class={cn(
                          'flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] border transition-colors',
                          checkState !== 'unchecked' ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/50 bg-background',
                        )}
                      >
                        {#if checkState === 'checked'}
                          <Check class="h-2.5 w-2.5 stroke-[3]" />
                        {:else if checkState === 'indeterminate'}
                          <Minus class="h-2.5 w-2.5 stroke-[3]" />
                        {/if}
                      </span>
                    {/if}
                    <span class="flex-1 truncate">{row.node.label}</span>
                    {#if !multiple && isSelected}
                      <Check class="h-3.5 w-3.5 shrink-0 text-primary" />
                    {/if}
                  </button>
                </div>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    </Popover.Content>
  </Popover.Root>
</div>
