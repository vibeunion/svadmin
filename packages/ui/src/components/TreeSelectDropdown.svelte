<script lang="ts">
  import type { SvelteMap, SvelteSet } from 'svelte/reactivity';
  import { onDestroy, tick, type Snippet } from 'svelte';
  import { ChevronRight, ChevronDown, Check, Search, Loader2, Minus, RotateCw } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import * as Popover from './ui/popover/index.js';
  import { Input } from './ui/input/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { splitHighlightSegments } from './text-highlight.js';
  import {
    computeTreeVirtualWindow,
    flattenVisibleTreeNodes,
    focusTreeSelectElement,
    hasTreeChildren as hasChildren,
    optionKey,
    ownerTreeItemElement as ownerTreeItem,
    routeTreeSelectKeydown,
    treeSelectKey as treeKey,
    treeSelectNodeId,
    type NormalizedTreeSelectOption,
    type TreeChildLoad as ChildLoad,
    type TreeSelectOption as SelectOption,
    type TreeSelectionAttempt as SelectionAttempt,
  } from './tree-select-utils.js';

  interface Props {
    open: boolean;
    searchQuery: string;
    instanceId: string;
    panelId: string;
    treeId: string;
    triggerId: string;
    ariaLabel?: string | undefined;
    placeholder?: string | undefined;
    effectiveSearchable: boolean;
    effectiveMultiple: boolean;
    treeCheckable: boolean;
    disabled: boolean;
    virtualized: boolean;
    itemHeight: number;
    viewportHeight: number;
    treeRevision: number;
    visibleOptions: NormalizedTreeSelectOption[];
    optionsRoot: SelectOption[];
    optionMap: Map<string | number, SelectOption>;
    disabledValues: Set<string | number>;
    loadingValues: SvelteSet<string | number>;
    loadErrors: SvelteMap<string | number, ChildLoad>;
    selectionErrors: SvelteSet<string | number>;
    capabilityErrors: SvelteSet<string | number>;
    selectionAttempt: SelectionAttempt | undefined;
    loads: Map<string | number, ChildLoad>;
    controlElement: HTMLDivElement | undefined;
    triggerElement: HTMLButtonElement | undefined;
    renderEmpty: Snippet | undefined;
    isNodeExpanded: (node: SelectOption) => boolean;
    isNodeSelected: (node: SelectOption) => boolean;
    isPartiallySelected: (node: SelectOption) => boolean;
    lacksLoadCapability: (node: SelectOption) => boolean;
    onSearch?: ((query: string) => void) | undefined;
    onSelect: (node: SelectOption) => Promise<void>;
    onToggleExpand: (key: string | number) => void;
    onToggleExpandAsync: (node: SelectOption, event?: MouseEvent) => Promise<void>;
    onEnsureChildren: (node: SelectOption) => Promise<boolean>;
    onRetry: (node: SelectOption, event: Event) => void;
    onAddCapabilityError: (key: string | number) => void;
    onRequestClose: () => void;
  }

  let {
    open,
    searchQuery = $bindable(''),
    instanceId,
    panelId,
    treeId,
    triggerId,
    ariaLabel,
    placeholder,
    effectiveSearchable,
    effectiveMultiple,
    treeCheckable,
    disabled,
    virtualized,
    itemHeight,
    viewportHeight,
    treeRevision,
    visibleOptions,
    optionsRoot,
    optionMap,
    disabledValues,
    loadingValues,
    loadErrors,
    selectionErrors,
    capabilityErrors,
    selectionAttempt,
    loads,
    controlElement,
    triggerElement,
    renderEmpty,
    isNodeExpanded,
    isNodeSelected,
    isPartiallySelected,
    lacksLoadCapability,
    onSearch,
    onSelect,
    onToggleExpand,
    onToggleExpandAsync,
    onEnsureChildren,
    onRetry,
    onAddCapabilityError,
    onRequestClose,
  }: Props = $props();

  const i18n = useTranslation();
  let mounted = true;
  let treeRoot: HTMLElement | undefined = $state();
  let panelElement: HTMLDivElement | undefined = $state();
  let searchElement: HTMLInputElement | null = $state(null);
  let closedByOutsideInteraction = false;
  let outsideFocusTarget: HTMLElement | undefined;
  let activeTreeValue = $state<string | number>();
  let treeScrollTop = $state(0);

  onDestroy(() => {
    mounted = false;
  });

  function nodeId(val: string | number): string {
    return treeSelectNodeId(instanceId, val);
  }

  const flatVisibleNodes = $derived(flattenVisibleTreeNodes(visibleOptions, isNodeExpanded));
  const virtualWindow = $derived(computeTreeVirtualWindow({
    flatVisibleNodes,
    itemHeight,
    viewportHeight,
    virtualized,
    treeScrollTop,
  }));
  const rowHeight = $derived(virtualWindow.rowHeight);
  const windowHeight = $derived(virtualWindow.windowHeight);
  const shouldVirtualize = $derived(virtualWindow.shouldVirtualize);
  const totalHeight = $derived(virtualWindow.totalHeight);
  const clampedScrollTop = $derived(virtualWindow.clampedScrollTop);
  const virtualStart = $derived(virtualWindow.virtualStart);
  const renderedNodes = $derived(virtualWindow.renderedNodes);

  // 当前节点被过滤、折叠或滚出渲染窗口时，仍保留一个有效的 Tab 入口。
  const tabStopValue = $derived(renderedNodes.some((entry) => optionKey(entry.node) === activeTreeValue)
    ? activeTreeValue
    : renderedNodes[0]?.node === undefined ? undefined : optionKey(renderedNodes[0].node));

  $effect(() => {
    // 搜索和外部数据替换从顶部开始；折叠或数据缩短只钳制窗口。
    void searchQuery;
    void treeRevision;
    treeScrollTop = 0;
    if (treeRoot) treeRoot.scrollTop = 0;
  });

  $effect(() => {
    if (treeScrollTop !== clampedScrollTop) {
      treeScrollTop = clampedScrollTop;
      if (treeRoot) treeRoot.scrollTop = clampedScrollTop;
    }
  });

  async function focusTreeNode(valueToFocus: string | number): Promise<void> {
    await focusTreeSelectElement({
      valueToFocus,
      flatVisibleNodes,
      shouldVirtualize,
      treeRoot,
      rowHeight,
      windowHeight,
      totalHeight,
      getScrollTop: () => treeScrollTop,
      setScrollTop: (next) => { treeScrollTop = next; },
      tickFn: tick,
      isStillOpen: () => mounted && open,
    });
  }

  async function handleOpenAutoFocus(event: Event): Promise<void> {
    event.preventDefault();
    closedByOutsideInteraction = false;
    outsideFocusTarget = undefined;
    await tick();
    const panel = panelElement;
    if (!mounted || !open || !panel || !panel.isConnected || panel.contains(document.activeElement)) return;
    if (effectiveSearchable && searchElement) {
      searchElement.focus();
      return;
    }
    const first = flatVisibleNodes[0];
    if (first) await focusTreeNode(optionKey(first.node));
    if (!mounted || !open || panelElement !== panel || !panel.isConnected) return;
    if (!panel.contains(document.activeElement)) panel.focus();
  }

  async function handleCloseAutoFocus(event: Event): Promise<void> {
    event.preventDefault();
    const preserveOutsideFocus = closedByOutsideInteraction;
    const focusTarget = outsideFocusTarget;
    await tick();
    if (!mounted || open) return;
    if (preserveOutsideFocus) {
      const active = document.activeElement;
      if (focusTarget?.isConnected
        && (active === document.body || controlElement?.contains(active) || panelElement?.contains(active))) {
        focusTarget.focus();
      }
      return;
    }
    triggerElement?.focus();
  }

  function handleInteractOutside(event: Event): void {
    // 控制区内的触发/清空仍回焦本实例，真正的外部操作保留新焦点。
    if (event.target instanceof Node && !controlElement?.contains(event.target)) {
      closedByOutsideInteraction = true;
      outsideFocusTarget = event.target instanceof HTMLElement ? event.target : undefined;
    }
  }

  function handleWindowFocusIn(event: FocusEvent): void {
    if (!open || !(event.target instanceof HTMLElement)) return;
    if (panelElement?.contains(event.target) || controlElement?.contains(event.target)) return;
    closedByOutsideInteraction = true;
    outsideFocusTarget = event.target;
    onRequestClose();
  }

  function handleSearchKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const first = flatVisibleNodes[0];
    if (!first) return;
    event.preventDefault();
    void focusTreeNode(optionKey(first.node));
  }

  function handleTreeKeydown(event: KeyboardEvent, node: SelectOption, expanded: boolean): void {
    routeTreeSelectKeydown({
      event,
      node,
      expanded,
      optionMap,
      flatVisibleNodes,
      disabled,
      disabledValues,
      searchQuery,
      optionsRoot,
      isRetrying: (key) => Boolean(loads.get(key)?.retrying),
      hasError: (key) => loadErrors.has(key) || selectionErrors.has(key),
      lacksCapability: lacksLoadCapability,
      onAddCapabilityError,
      onRetry,
      onSelect: (targetNode) => { void onSelect(targetNode); },
      onFocusNode: (key) => { void focusTreeNode(key); },
      onEnsureChildren: (sourceNode) => { void onEnsureChildren(sourceNode); },
      onToggleExpandAsync: (sourceNode) => { void onToggleExpandAsync(sourceNode); },
      onToggleExpand,
    });
  }
</script>

<svelte:window onfocusin={handleWindowFocusIn} />

{#snippet treeNode(node: NormalizedTreeSelectOption, level: number, position: number, size: number, recursive = true)}
  {@const nodeHasChildren = hasChildren(optionMap.get(node.value) ?? node)}
  {@const expanded = isNodeExpanded(node)}
  {@const selected = isNodeSelected(node)}
  {@const partial = isPartiallySelected(node)}
  {@const busy = selectionAttempt?.key === node.value || loadingValues.has(node.value)}
  {@const unavailable = disabled || disabledValues.has(node.value)}
  {@const currentNodeId = nodeId(node.value)}
  {@const hasRenderedGroup = recursive && nodeHasChildren && expanded && !!node.children?.length}

  <div class="flex flex-col">
    <div
      data-tree-row
      data-tree-row-value={String(node.value)}
      class={cn(
        'group flex items-center justify-between gap-1.5 rounded-md px-2 py-1.5 text-xs transition-colors select-none',
        selected ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted/60 text-foreground',
        unavailable && 'cursor-not-allowed pointer-events-none text-[var(--svadmin-text-4)]'
      )}
      style={`padding-inline-start:${level * 16 + 8}px;${recursive ? '' : `height:${rowHeight}px;min-height:${rowHeight}px;box-sizing:border-box;overflow:hidden;`}`}
    >
      {#if nodeHasChildren}
        <button
          type="button"
          tabindex="-1"
          disabled={unavailable}
          aria-label={`${node.label}: ${i18n.t('tree.toggleChildren')}`}
          aria-busy={busy}
          class="flex h-4 w-4 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted"
          onclick={(e) => {
            ownerTreeItem(e)?.focus();
            void onToggleExpandAsync(node, e);
          }}
        >
          {#if busy}
            <Loader2 class="h-3.5 w-3.5 animate-spin" />
          {:else if expanded}
            <ChevronDown class="h-3.5 w-3.5" />
          {:else}
            <ChevronRight class="h-3.5 w-3.5 rtl:rotate-180" />
          {/if}
        </button>
      {:else}
        <span class="inline-block h-4 w-4 shrink-0"></span>
      {/if}
      {#if treeCheckable}
        <Checkbox tabindex={-1} checked={selected} indeterminate={partial} disabled={unavailable} onclick={(e: MouseEvent) => e.stopPropagation()} onCheckedChange={() => void onSelect(node)} aria-label={node.label} />
      {/if}
      <div
        role="treeitem"
        id={currentNodeId}
        tabindex={tabStopValue === node.value ? 0 : -1}
        aria-label={node.label}
        aria-owns={hasRenderedGroup ? `${currentNodeId}-group` : undefined}
        aria-describedby={loadErrors.has(node.value) || selectionErrors.has(node.value) || capabilityErrors.has(node.value) ? `${currentNodeId}-error` : undefined}
        aria-selected={selected}
        aria-checked={effectiveMultiple ? (partial ? 'mixed' : selected) : undefined}
        aria-disabled={unavailable ? 'true' : undefined}
        aria-busy={busy}
        aria-level={level + 1}
        aria-posinset={position}
        aria-setsize={size}
        aria-expanded={nodeHasChildren ? expanded : undefined}
        data-tree-value={String(node.value)}
        data-tree-key={treeKey(node.value)}
        class="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-1.5 rounded-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={recursive ? undefined : `height:${rowHeight}px;min-height:${rowHeight}px;box-sizing:border-box;overflow:hidden;`}
        onclick={() => void onSelect(node)}
        onfocus={() => { activeTreeValue = node.value; }}
        onkeydown={(e) => handleTreeKeydown(e, node, expanded)}
      >
        <span class="truncate">
          {#if searchQuery.trim()}
            {#each splitHighlightSegments(node.label, searchQuery) as seg, sIdx (sIdx)}
              {#if seg.match}<mark class="svadmin-highlight-mark bg-primary/15 text-primary rounded-xs">{seg.text}</mark>{:else}{seg.text}{/if}
            {/each}
          {:else}
            {node.label}
          {/if}
        </span>

        {#if partial}
          <Minus class="h-3.5 w-3.5 shrink-0 text-primary" />
        {:else if selected}
          <Check class="h-3.5 w-3.5 shrink-0 text-primary" />
        {/if}
      </div>

      {#if loadErrors.has(node.value) || selectionErrors.has(node.value) || capabilityErrors.has(node.value)}
        <span id={`${currentNodeId}-error`} role="alert" class="text-muted-foreground">{i18n.t(capabilityErrors.has(node.value) ? 'tree.childrenUnavailable' : selectionErrors.has(node.value) ? 'tree.selectionFailed' : 'tree.loadFailed')}</span>
        {#if !capabilityErrors.has(node.value)}
          <button type="button" aria-label={`${node.label}: ${i18n.t('common.retry')}`}
            tabindex="-1"
            disabled={unavailable}
            title={i18n.t('common.retry')} onclick={(e) => onRetry(node, e)}>
            <RotateCw class="h-3.5 w-3.5" />
          </button>
        {/if}
      {/if}
    </div>

    {#if recursive && nodeHasChildren && expanded && node.children}
      <div id={`${currentNodeId}-group`} role="group" class="flex flex-col">
        {#each node.children as child, index (treeKey(child.value ?? child.key ?? ''))}
          {@render treeNode(child, level + 1, index + 1, node.children.length)}
        {/each}
      </div>
    {/if}
  </div>
{/snippet}

<Popover.Content id={panelId} role="dialog" aria-labelledby={triggerId}
  onOpenAutoFocus={handleOpenAutoFocus} onCloseAutoFocus={handleCloseAutoFocus}
  onInteractOutside={handleInteractOutside}
  class="w-(--bits-popover-anchor-width) min-w-[220px] max-w-[400px] p-2" align="start">
  {#snippet child({ props, wrapperProps })}
  <div {...wrapperProps}>
  <div {...props} id={panelId} bind:this={panelElement}>
  {#if effectiveSearchable}
    <div class="relative mb-2">
      <Search class="absolute start-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
      <Input
        type="text"
        bind:ref={searchElement}
        bind:value={searchQuery}
        aria-label={i18n.t('common.search')}
        aria-controls={treeId}
        oninput={(e) => onSearch?.((e.currentTarget as HTMLInputElement).value)}
        onkeydown={handleSearchKeydown}
        placeholder={i18n.t('common.search', undefined) ?? '搜索…'}
        class="h-8 ps-8 pe-2 text-xs"
      />
    </div>
  {/if}

  <div
    bind:this={treeRoot}
    id={treeId}
    role="tree"
    tabindex="-1"
    aria-label={ariaLabel ?? placeholder ?? i18n.t('field.selectPlaceholder')}
    aria-multiselectable={effectiveMultiple ? 'true' : undefined}
    class="max-h-60 overflow-y-auto space-y-0.5 pe-1"
    style={shouldVirtualize ? `height:${windowHeight}px;max-height:${windowHeight}px;overflow-y:auto;padding:0;` : undefined}
    onscroll={(event) => { treeScrollTop = event.currentTarget.scrollTop; }}
  >
    {#if shouldVirtualize}
      <div style={`height:${totalHeight}px;position:relative;`}>
        <div style={`position:absolute;top:${virtualStart * rowHeight}px;inset-inline:0;`}>
          {#each renderedNodes as entry (treeKey(optionKey(entry.node)))}
            {@render treeNode(entry.node, entry.level, entry.position, entry.size, false)}
          {/each}
        </div>
      </div>
    {:else if visibleOptions.length > 0}
      {#each visibleOptions as rootNode, index (treeKey(optionKey(rootNode)))}
        {@render treeNode(rootNode, 0, index + 1, visibleOptions.length)}
      {/each}
    {:else}
      {#if renderEmpty}
        <div class="py-6 text-center text-xs text-muted-foreground">{@render renderEmpty()}</div>
      {:else}
        <div class="py-6 text-center text-xs text-muted-foreground">
          {i18n.t('common.noData', undefined) ?? '无匹配选项'}
        </div>
      {/if}
    {/if}
  </div>
  </div>
  </div>
  {/snippet}
</Popover.Content>
