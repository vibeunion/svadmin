<script module lang="ts">
  export type { TreeSelectOption } from './tree-select-utils.js';
</script>

<script lang="ts">
  import { SvelteMap, SvelteSet } from 'svelte/reactivity';
  import { onDestroy, tick, untrack } from 'svelte';
  import { ChevronRight, ChevronDown, Check, X, Search, ChevronsUpDown, Loader2, Minus, RotateCw } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import * as Popover from './ui/popover/index.js';
  import { Input } from './ui/input/index.js';
  import { Badge } from './ui/badge/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { useComponentConfig } from './ConfigProvider.svelte';
  import { splitHighlightSegments } from './text-highlight.js';
  import { filterTreeNodes, expandSelectedTreeLeaves, remapTreeFieldNames } from './tree-utils.js';
  import {
    buildTreeOptionMap,
    collectDisabledTreeValues,
    computeTreeMultipleSelectionNext,
    computeTreeVirtualWindow,
    flattenVisibleTreeNodes,
    focusTreeSelectElement,
    hasTreeChildren as hasChildren,
    hasUnloadedTreeDescendants as hasUnloadedDescendants,
    isTreeNodePartiallySelectedHelper,
    isTreeNodeSelectedHelper,
    normalizeTreeNodes,
    optionKey,
    ownerTreeItemElement as ownerTreeItem,
    pruneStaleTreeLoads,
    routeTreeSelectKeydown,
    runEnsureTreeChildren,
    runTreeSubtreeSelectionLoad,
    selectableTreeLeaves as selectableLeaves,
    subtreeLacksTreeLoadCapability,
    treeSelectKey as treeKey,
    treeSelectNodeId,
    updateTreeOptionsChildren as updateOptionsChildren,
    type NormalizedTreeSelectOption,
    type TreeSelectOption as SelectOption,
    type TreeChildLoad as ChildLoad,
    type TreeSelectProps as Props,
    type TreeSelectionAttempt as SelectionAttempt,
  } from './tree-select-utils.js';

  const i18n = useTranslation();

  let {
    id, ariaLabel, describedby, invalid = false, options = $bindable([]), treeData, data,
    value = $bindable(undefined), defaultValue, multiple = false, treeCheckable = false,
    maxTagCount, checkStrictly = false, treeCheckStrictly, onSearch, placeholder,
    showCheckedStrategy = 'child', searchable = true, showSearch, onlyLeafSelectable = false,
    disabled = false, size: sizeProp, variant: variantProp, fieldNames, allowClear = true,
    loadChildren, loadMore, virtualized = true, itemHeight = 36, viewportHeight = 280,
    class: className, onchange, onChange,
  }: Props = $props();

  const effectiveMultiple = $derived(multiple || treeCheckable);
  const effectiveCheckStrictly = $derived(treeCheckStrictly ?? checkStrictly);
  const effectiveLoadChildren = $derived(loadMore ?? loadChildren);

  let initialTreeSelectSync = false;
  $effect.pre(() => {
    if (!initialTreeSelectSync) {
      initialTreeSelectSync = true;
      if (defaultValue !== undefined && value === undefined) {
        value = defaultValue;
      }
    }
  });

  const config = useComponentConfig();
  const variant = $derived(variantProp ?? config.variant ?? 'outlined');
  const effectiveSearchable = $derived(showSearch ?? searchable);
  const resolvedControlSize = $derived.by(() => {
    if (sizeProp) return sizeProp;
    if (config.componentSize === 'mini') return 'mini';
    if (config.density === 'compact' || config.componentSize === 'sm') return 'small';
    if (config.componentSize === 'lg') return 'large';
    return 'default';
  });

  const rawInputOptions = $derived(remapTreeFieldNames((treeData ?? data ?? options) as Record<string, unknown>[], fieldNames) as SelectOption[]);
  const effectiveOptions = $derived(normalizeTreeNodes(rawInputOptions));

  const instanceId = $props.id();
  const triggerId = $derived(id ?? `${instanceId}-trigger`);
  const panelId = $derived(`${triggerId}-panel`);
  const treeId = `${instanceId}-tree`;
  let open = $state(false);
  let searchQuery = $state('');
  let loadingValues = new SvelteSet<string | number>();
  let loadErrors = new SvelteMap<string | number, ChildLoad>();
  let expandedOverrides = new SvelteMap<string | number, boolean>();
  let mounted = true;
  let treeRoot: HTMLElement | undefined = $state();
  let panelElement: HTMLDivElement | undefined = $state();
  let triggerElement: HTMLButtonElement | undefined = $state();
  let controlElement: HTMLDivElement | undefined = $state();
  let searchElement: HTMLInputElement | null = $state(null);
  let closedByOutsideInteraction = false;
  let outsideFocusTarget: HTMLElement | undefined;
  let activeTreeValue = $state<string | number>();
  let treeScrollTop = $state(0);
  let treeRevision = $state(0);
  const loads = new Map<string | number, ChildLoad>();
  let observedOptions = untrack(() => effectiveOptions);
  let observedLoader = untrack(() => effectiveLoadChildren);
  let selectionAttempt = $state.raw<SelectionAttempt>();
  const selectionErrors = new SvelteSet<string | number>();
  const capabilityErrors = new SvelteSet<string | number>();
  let treeEpoch = 0;
  onDestroy(() => { mounted = false; loads.clear(); });

  // Map to quickly look up option info by value
  const optionMap = $derived(buildTreeOptionMap(effectiveOptions));

  // 禁用状态沿完整数据树传播，搜索裁剪不能重新启用后代。
  const disabledValues = $derived(collectDisabledTreeValues(effectiveOptions));

  // Selected values array normalized
  const selectedValues = $derived.by< (string | number)[]>(() => {
    if (value === undefined || value === null || value === '') return [];
    return Array.isArray(value) ? value : [value];
  });

  const selectedLabels = $derived.by(() => {
    return selectedValues.map((v) => optionMap.get(v)?.label ?? String(v));
  });

  $effect.pre(() => {
    // 外部替换根数组开启新数据版本；内部补充子节点保留当前版本。
    void disabledValues;
    if (effectiveOptions !== observedOptions) {
      observedOptions = effectiveOptions;
      treeEpoch += 1;
      treeRevision += 1;
      expandedOverrides.clear();
      selectionAttempt = undefined;
      selectionErrors.clear();
      capabilityErrors.clear();
    }
    const loader = effectiveLoadChildren;
    const unavailable = disabled;
    if (loader !== observedLoader || unavailable) {
      observedLoader = loader;
      selectionAttempt = undefined;
      selectionErrors.clear();
      capabilityErrors.clear();
    }
    if (!effectiveMultiple || onlyLeafSelectable || selectionAttempt?.value !== value
      || selectionAttempt && disabledValues.has(selectionAttempt.key)) selectionAttempt = undefined;
    pruneStaleTreeLoads({
      unavailable,
      treeEpoch,
      loader,
      disabledValues,
      optionMap,
      loads,
      loadingValues,
      loadErrors,
      capabilityErrors,
      selectionAttempt,
      clearSelectionAttempt: () => { selectionAttempt = undefined; },
      subtreeLacksCapability: subtreeLacksLoadCapability,
    });
  });

  function lacksLoadCapability(node: SelectOption): boolean {
    const current = optionMap.get(optionKey(node)) ?? node;
    return hasChildren(current) && !current.children && !effectiveLoadChildren;
  }

  // 祖先反馈只有在整个可交互子树仍存在缺失加载能力的分支时保留。
  function subtreeLacksLoadCapability(node: SelectOption, depth = 0): boolean {
    return subtreeLacksTreeLoadCapability(node, optionMap, Boolean(effectiveLoadChildren), depth);
  }

  function toggleExpand(nodeValue: string | number, event?: MouseEvent) {
    event?.stopPropagation();
    const node = optionMap.get(nodeValue);
    if (!mounted || !node || disabled || disabledValues.has(nodeValue) || searchQuery.trim()) return;
    expandedOverrides.set(nodeValue, !isNodeExpanded(node));
  }

  function isNodeExpanded(node: SelectOption): boolean {
    if (searchQuery.trim()) return true; // Auto expand all on search
    return expandedOverrides.has(optionKey(node))
      ? expandedOverrides.get(optionKey(node)) === true
      : !!node.expanded;
  }

  const selectedLeafSet = $derived(
    !effectiveMultiple || effectiveCheckStrictly
      ? new Set<string | number>(selectedValues)
      : expandSelectedTreeLeaves(selectedValues, optionMap, hasChildren, selectableLeaves, optionKey),
  );

  function isSelected(val: string | number): boolean {
    return effectiveMultiple && !effectiveCheckStrictly ? selectedLeafSet.has(val) : selectedValues.includes(val);
  }

  function isNodeSelected(node: SelectOption): boolean {
    return isTreeNodeSelectedHelper({ node, optionMap, checkStrictly: effectiveCheckStrictly, multiple: effectiveMultiple, isSelected });
  }

  function isPartiallySelected(node: SelectOption): boolean {
    return isTreeNodePartiallySelectedHelper({ node, optionMap, checkStrictly: effectiveCheckStrictly, multiple: effectiveMultiple, isSelected });
  }

  async function ensureChildren(node: SelectOption, selection?: SelectionAttempt): Promise<boolean> {
    return runEnsureTreeChildren({
      node, selection,
      isMounted: () => mounted, isDisabled: () => disabled, getDisabledValues: () => disabledValues,
      getOptionMap: () => optionMap, getTreeEpoch: () => treeEpoch, getLoader: () => effectiveLoadChildren,
      isSameOptionsReference: () => options === observedOptions,
      loads, loadingValues, loadErrors,
      onApplyChildren: (key, children) => {
        options = updateOptionsChildren(options, key, children);
        observedOptions = options as NormalizedTreeSelectOption[];
      },
    });
  }

  async function toggleExpandAsync(node: SelectOption, event?: MouseEvent): Promise<void> {
    event?.stopPropagation();
    if (!mounted || disabled || disabledValues.has(optionKey(node))) return;
    if (loadingValues.has(optionKey(node))) return;
    if (lacksLoadCapability(node)) {
      capabilityErrors.add(optionKey(node));
      return;
    }
    capabilityErrors.delete(optionKey(node));
    if (!await ensureChildren(node)) return;
    if (!mounted || disabled) return;
    toggleExpand(optionKey(node));
  }

  function retryChildren(node: SelectOption, event: Event): void {
    event.stopPropagation();
    const owner = ownerTreeItem(event);
    owner?.focus();
    if (selectionErrors.has(optionKey(node))) void handleSelect(node);
    else void toggleExpandAsync(node);
    const request = loads.get(optionKey(node));
    if (request) request.retrying = true;
  }

  function emitMultipleNext(next: (string | number)[]): void {
    value = next;
    onchange?.(next);
    onChange?.(next);
  }

  function toggleMultipleKeys(keys: (string | number)[], forceRemove?: boolean): void {
    emitMultipleNext(computeTreeMultipleSelectionNext({
      keys, forceRemove, checkStrictly: effectiveCheckStrictly, selectedValues, selectedLeafSet,
      isSelected, effectiveOptions, optionMap, disabledValues, showCheckedStrategy,
    }));
  }

  function setMultipleSelection(node: SelectOption): void {
    const leaves = selectableLeaves(node).map(optionKey);
    if (leaves.length > 0) toggleMultipleKeys(leaves);
  }

  function isCurrentSelection(attempt: SelectionAttempt): boolean {
    return mounted && !disabled && effectiveMultiple && !onlyLeafSelectable
      && selectionAttempt === attempt && attempt.epoch === treeEpoch
      && !disabledValues.has(attempt.key)
      && options === observedOptions && attempt.loader === effectiveLoadChildren && attempt.value === value;
  }

  async function selectSubtree(node: SelectOption): Promise<void> {
    const rootKey = optionKey(node);
    if (selectionAttempt?.key === rootKey && isCurrentSelection(selectionAttempt)) return;
    const attempt: SelectionAttempt = { key: rootKey, epoch: treeEpoch, loader: effectiveLoadChildren, value };
    selectionAttempt = attempt;
    selectionErrors.delete(rootKey);
    capabilityErrors.delete(rootKey);
    await runTreeSubtreeSelectionLoad({
      rootKey, attempt,
      getOptionMap: () => optionMap, isCurrent: isCurrentSelection, lacksCapability: lacksLoadCapability, ensureChildren,
      onMissingCapability: (key) => capabilityErrors.add(key), onSelectionError: (key) => selectionErrors.add(key),
      onCommitLoaded: setMultipleSelection,
      onFinally: () => { if (selectionAttempt === attempt) selectionAttempt = undefined; },
    });
  }

  async function handleSelect(node: SelectOption): Promise<void> {
    node = optionMap.get(optionKey(node)) ?? node;
    if (disabled || disabledValues.has(optionKey(node))) return;
    if (selectionAttempt?.key === optionKey(node) && isCurrentSelection(selectionAttempt)) return;
    const nodeHasChildren = hasChildren(node);
    if (onlyLeafSelectable && nodeHasChildren) {
      await toggleExpandAsync(node);
      return;
    }

    if (effectiveMultiple) {
      if (nodeHasChildren && !effectiveCheckStrictly) {
        if (hasUnloadedDescendants(node)) await selectSubtree(node);
        else {
          selectionAttempt = undefined;
          selectionErrors.delete(optionKey(node));
          setMultipleSelection(node);
        }
      }
      else {
        selectionAttempt = undefined;
        toggleMultipleKeys([optionKey(node)]);
      }
    } else {
      const next = optionKey(node);
      value = next;
      onchange?.(next);
      onChange?.(next);
      open = false;
    }
  }

  function nodeId(value: string | number): string {
    return treeSelectNodeId(instanceId, value);
  }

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
    open = false;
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
      optionsRoot: options,
      isRetrying: (key) => Boolean(loads.get(key)?.retrying),
      hasError: (key) => loadErrors.has(key) || selectionErrors.has(key),
      lacksCapability: lacksLoadCapability,
      onAddCapabilityError: (key) => capabilityErrors.add(key),
      onRetry: (sourceNode, ev) => retryChildren(sourceNode, ev),
      onSelect: (targetNode) => { void handleSelect(targetNode); },
      onFocusNode: (key) => { void focusTreeNode(key); },
      onEnsureChildren: (sourceNode) => { void ensureChildren(sourceNode); },
      onToggleExpandAsync: (sourceNode) => { void toggleExpandAsync(sourceNode); },
      onToggleExpand: (key) => toggleExpand(key),
    });
  }

  function clearAll(event?: MouseEvent | KeyboardEvent) {
    event?.stopPropagation();
    if (disabled) return;
    selectionAttempt = undefined;
    open = false;
    const next = effectiveMultiple ? [] : undefined;
    value = next;
    onchange?.(next);
    onChange?.(next);
    triggerElement?.focus();
  }

  function removeSingle(val: string | number, event?: MouseEvent | KeyboardEvent) {
    event?.stopPropagation();
    if (disabled) return;
    selectionAttempt = undefined;
    open = false;
    if (effectiveMultiple) {
      const target = optionMap.get(val);
      const keys = !effectiveCheckStrictly && target && hasChildren(target) ? selectableLeaves(target).map(optionKey) : [val];
      toggleMultipleKeys(keys, true);
    }
    triggerElement?.focus();
  }

  const visibleOptions = $derived(
    onSearch ? effectiveOptions : filterTreeNodes(effectiveOptions, searchQuery),
  );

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
  const tabStopValue = $derived(renderedNodes.some(entry => optionKey(entry.node) === activeTreeValue)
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
</script>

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
      class={cn(
        'group flex items-center justify-between gap-1.5 rounded-md px-2 py-1.5 text-xs transition-colors cursor-pointer select-none',
        selected ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted/60 text-foreground',
        unavailable && 'opacity-50 cursor-not-allowed pointer-events-none'
      )}
      style={`padding-left:${level * 16 + 8}px;${recursive ? '' : `height:${rowHeight}px;min-height:${rowHeight}px;box-sizing:border-box;overflow:hidden;`}`}
      onclick={() => void handleSelect(node)}
      onfocus={() => { activeTreeValue = node.value; }}
      onkeydown={(e) => handleTreeKeydown(e, node, expanded)}
    >
      <div class="flex min-w-0 items-center gap-1.5">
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
              void toggleExpandAsync(node, e);
            }}
          >
            {#if busy}
              <Loader2 class="h-3.5 w-3.5 animate-spin" />
            {:else if expanded}
              <ChevronDown class="h-3.5 w-3.5" />
            {:else}
              <ChevronRight class="h-3.5 w-3.5" />
            {/if}
          </button>
        {:else}
          <span class="inline-block h-4 w-4 shrink-0"></span>
        {/if}
        {#if treeCheckable}
          <Checkbox checked={selected} indeterminate={partial} disabled={unavailable} onclick={(e: MouseEvent) => e.stopPropagation()} onCheckedChange={() => void handleSelect(node)} aria-label={node.label} />
        {/if}

        <span class="truncate">
          {#if searchQuery.trim()}
            {#each splitHighlightSegments(node.label, searchQuery) as seg, sIdx (sIdx)}
              {#if seg.match}<mark class="svadmin-highlight-mark bg-primary/15 text-primary rounded-xs">{seg.text}</mark>{:else}{seg.text}{/if}
            {/each}
          {:else}
            {node.label}
          {/if}
        </span>
      </div>

      {#if loadErrors.has(node.value) || selectionErrors.has(node.value) || capabilityErrors.has(node.value)}
        <span id={`${currentNodeId}-error`} role="alert" class="text-muted-foreground">{i18n.t(capabilityErrors.has(node.value) ? 'tree.childrenUnavailable' : selectionErrors.has(node.value) ? 'tree.selectionFailed' : 'tree.loadFailed')}</span>
        {#if !capabilityErrors.has(node.value)}
          <button type="button" aria-label={`${node.label}: ${i18n.t('common.retry')}`}
            tabindex="-1"
            disabled={unavailable}
            title={i18n.t('common.retry')} onclick={(e) => retryChildren(node, e)}>
            <RotateCw class="h-3.5 w-3.5" />
          </button>
        {/if}
      {/if}

      {#if partial}
        <Minus class="h-3.5 w-3.5 shrink-0 text-primary" />
      {:else if selected}
        <Check class="h-3.5 w-3.5 shrink-0 text-primary" />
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

<svelte:window onfocusin={handleWindowFocusIn} />

<div class={cn('relative w-full', className)} data-size={resolvedControlSize} data-testid="tree-select">
  <Popover.Root bind:open>
    <Popover.Trigger id={triggerId} {disabled} class="w-full">
      {#snippet child({ props })}
        <div bind:this={controlElement}
          data-disabled={disabled || undefined}
          data-invalid={invalid || undefined}
          data-variant={variant}
          class={cn(
            'tree-select-control',
            'svadmin-tree-select-trigger',
            'flex min-h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-1.5 text-xs ring-offset-background placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-start',
            resolvedControlSize === 'mini' && 'min-h-6 h-6 px-2 text-[11px]',
            resolvedControlSize === 'small' && 'min-h-7 h-7 px-2.5 text-xs',
            resolvedControlSize === 'large' && 'min-h-10 h-10 px-3.5 text-sm',
            open && 'ring-2 ring-ring ring-offset-2'
          )}
        >
          <button
            {...props}
            type="button"
            bind:this={triggerElement}
            aria-label={ariaLabel?.trim() ? ariaLabel : undefined}
            aria-controls={open ? panelId : undefined}
            aria-describedby={describedby}
            data-invalid={invalid || undefined}
            {disabled}
            class="tree-select-trigger"
          >
            <span class="sr-only">
              {selectedLabels.length ? selectedLabels.join(', ') : placeholder ?? i18n.t('field.selectPlaceholder')}
            </span>
          </button>
          <div
            class="tree-select-display flex flex-wrap items-center gap-1 min-w-0 flex-1"
          >
            {#if selectedValues.length === 0}
              <span class="text-muted-foreground">
                {placeholder ?? (i18n.t('field.selectPlaceholder', undefined) ?? '请选择…')}
              </span>
            {:else if multiple}
              {#each (maxTagCount !== undefined ? selectedValues.slice(0, maxTagCount) : selectedValues) as val (val)}
                {@const opt = optionMap.get(val)}
                <Badge variant="secondary" class="h-5 px-1.5 py-0 text-[11px] gap-1 shrink-0">
                  <span>{opt?.label ?? val}</span>
                  {#if !disabled}
                    <button type="button" tabindex="0"
                      aria-label={i18n.t('tree.removeSelection', { label: opt?.label ?? String(val) })}
                      title={i18n.t('tree.removeSelection', { label: opt?.label ?? String(val) })}
                      class="tree-select-action hover:text-destructive cursor-pointer"
                      onclick={(e) => removeSingle(val, e)}
                    >
                      <X class="h-3 w-3" />
                    </button>
                  {/if}
                </Badge>
              {/each}
              {#if maxTagCount !== undefined && selectedValues.length > maxTagCount}
                <Badge variant="outline" class="h-5 px-1.5 py-0 text-[11px] shrink-0">
                  +{selectedValues.length - maxTagCount}
                </Badge>
              {/if}
            {:else}
              <span class="truncate text-foreground font-normal">
                {selectedLabels[0] ?? ''}
              </span>
            {/if}
          </div>

          <div
            class="tree-select-display flex items-center gap-1 shrink-0 ms-1 text-muted-foreground"
          >
            {#if allowClear && selectedValues.length > 0 && !disabled}
              <button type="button" tabindex="0"
                aria-label={i18n.t('common.clearSelection')}
                title={i18n.t('common.clearSelection')}
                class="tree-select-action hover:text-foreground cursor-pointer p-0.5"
                onclick={clearAll}
              >
                <X class="h-3.5 w-3.5" />
              </button>
            {/if}
            <ChevronsUpDown class="h-3.5 w-3.5 opacity-50" />
          </div>
        </div>
      {/snippet}
    </Popover.Trigger>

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
            <div style={`position:absolute;top:${virtualStart * rowHeight}px;left:0;right:0;`}>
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
          <div class="py-6 text-center text-xs text-muted-foreground">
            {i18n.t('common.noData', undefined) ?? '无匹配选项'}
          </div>
        {/if}
      </div>
      </div>
      </div>
      {/snippet}
    </Popover.Content>
  </Popover.Root>
</div>

<style>
  .tree-select-control { position: relative; isolation: isolate; min-inline-size: 0; }
  .tree-select-trigger {
    position: absolute; inset: 0; z-index: 0; width: 100%; height: 100%;
    border: 0; border-radius: inherit; background: transparent; cursor: pointer;
  }
  .tree-select-trigger:focus-visible,
  .tree-select-action:focus-visible { outline: var(--svadmin-focus-width) solid var(--ring); outline-offset: var(--svadmin-focus-offset); }
  .tree-select-control[data-disabled] { opacity: 0.5; }
  .tree-select-trigger:disabled { cursor: not-allowed; }
  .tree-select-display { position: relative; z-index: 1; pointer-events: none; min-inline-size: 0; }
  .tree-select-action {
    pointer-events: auto; display: inline-flex; align-items: center; justify-content: center;
    padding: 0; border: 0; background: transparent; color: inherit; cursor: pointer;
  }
</style>
