<script module lang="ts">
  export type { TreeSelectLabeledValue, TreeSelectOption } from './tree-select-utils.js';
</script>

<script lang="ts">
  import { SvelteMap, SvelteSet } from 'svelte/reactivity';
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { X, ChevronsUpDown, Loader2 } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import * as Popover from './ui/popover/index.js';
  import { Badge } from './ui/badge/index.js';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { hasComponentConfig, useComponentConfig, useRenderEmpty } from './component-config.js';
  import { resolveComponentLocale } from './component-messages.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import {
    buildTreeFromSimpleMode,
    collectMatchedTreeAncestorKeys,
    expandSelectedTreeLeaves,
    filterTreeNodes,
    remapTreeFieldNames,
  } from './tree-utils.js';
  import { computeResponsiveVisibleTagCount, observeContainerInlineWidth } from '../responsive-tag-collapse.js';
  import ResponsiveOverflowTagsPopover from './ResponsiveOverflowTagsPopover.svelte';
  import TreeSelectDropdown from './TreeSelectDropdown.svelte';
  import {
    applyLoadedTreeOverrides,
    buildTreeLabeledCache,
    buildTreeOptionMap,
    collectDisabledTreeValues,
    computeTreeMultipleSelectionNext,
    formatTreeSelectEmitItem,
    hasTreeChildren as hasChildren,
    hasUnloadedTreeDescendants as hasUnloadedDescendants,
    isTreeNodePartiallySelectedHelper,
    isTreeNodeSelectedHelper,
    normalizeTreeNodes,
    optionKey,
    ownerTreeItemElement as ownerTreeItem,
    pruneStaleTreeLoads,
    resolveTreeSelectedValues,
    runEnsureTreeChildren,
    runTreeSubtreeSelectionLoad,
    selectableTreeLeaves as selectableLeaves,
    subtreeLacksTreeLoadCapability,
    treeSelectKey as treeKey,
    updateTreeOptionsChildren as updateOptionsChildren,
    type TreeChildLoad as ChildLoad,
    type TreeSelectEmitValue,
    type TreeSelectOption as SelectOption,
    type TreeSelectProps as Props,
    type TreeSelectionAttempt as SelectionAttempt,
  } from './tree-select-utils.js';

  const i18n = useTranslation();

  type LocalProps = Omit<Props, 'value' | 'defaultValue' | 'maxTagCount' | 'onchange' | 'onChange'> & {
    value?: TreeSelectEmitValue;
    defaultValue?: TreeSelectEmitValue;
    maxTagCount?: number | 'responsive' | undefined;
    status?: 'error' | 'warning' | 'normal' | undefined;
    labelInValue?: boolean | undefined;
    tagRender?: Snippet<[{ value: string | number; label: string; closable: boolean; onClose: () => void }]> | undefined;
    maxTagPlaceholder?: ((omittedValues: { value: string | number; label: string }[]) => string) | Snippet<[{ value: string | number; label: string }[]]> | undefined;
    treeLine?: boolean | undefined;
    defaultExpandAll?: boolean | undefined;
    expandedKeys?: (string | number)[] | undefined;
    defaultExpandedKeys?: (string | number)[] | undefined;
    onTreeExpand?: ((keys: (string | number)[]) => void) | undefined;
    filterTreeNode?: boolean | ((inputValue: string, treeNode: SelectOption) => boolean) | undefined;
    loading?: boolean | undefined;
    checkedStrategy?: 'all' | 'parent' | 'child' | undefined;
    fallbackLabels?: Readonly<Record<string, string>> | undefined;
    resolveMissingLabels?: ((missingValues: readonly string[]) => Promise<Readonly<Record<string, string>>> | Readonly<Record<string, string>>) | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'TreeSelect'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'TreeSelect'>> | undefined;
    style?: string | undefined;
    onchange?(value: TreeSelectEmitValue): void;
    onChange?(value: TreeSelectEmitValue): void;
  };

  let {
    id, ariaLabel, describedby, invalid = false, options = $bindable([]), treeData, data,
    treeDataSimpleMode,
    value = $bindable(undefined), defaultValue, multiple = false, treeCheckable = false,
    maxTagCount, maxTagPlaceholder, maxCount, onMaxCountExceed,
    checkStrictly = false, treeCheckStrictly, onSearch, searchDebounceMs = 0, placeholder,
    showCheckedStrategy = 'child', checkedStrategy, searchable = true, showSearch, onlyLeafSelectable = false,
    disabled: disabledProp, size: sizeProp, variant: variantProp, status = 'normal',
    fieldNames, allowClear = true, labelInValue = false, tagRender, treeLine = false,
    defaultExpandAll = false, expandedKeys = $bindable(undefined), defaultExpandedKeys, onTreeExpand,
    filterTreeNode, loading = false,
    loadChildren, loadMore, virtualized = true, itemHeight = 36, viewportHeight = 280,
    fallbackLabels, resolveMissingLabels,
    classNames, styles, style,
    class: className, onchange, onChange,
  }: LocalProps = $props();

  const effectiveMultiple = $derived(multiple || treeCheckable);
  const effectiveCheckedStrategy = $derived(checkedStrategy ?? showCheckedStrategy);
  const effectiveCheckStrictly = $derived(treeCheckStrictly ?? checkStrictly);
  const effectiveLoadChildren = $derived(loadMore ?? loadChildren);
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const renderEmpty = useRenderEmpty();
  const activeLocale = $derived(resolveComponentLocale({ configLocale: provided ? config.locale : undefined, i18nLocale: i18n.locale }));
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const slotMap = $derived(resolveSemanticAnatomy({ component: 'TreeSelect', props: { disabled, multiple: effectiveMultiple, status, checkedStrategy: effectiveCheckedStrategy }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));

  let initialTreeSelectSync = false;
  $effect.pre(() => {
    if (!initialTreeSelectSync) {
      initialTreeSelectSync = true;
      if (defaultValue !== undefined && value === undefined) {
        value = defaultValue;
      }
    }
  });

  const selectPlaceholderText = $derived.by(() => {
    if (placeholder !== undefined) return placeholder;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t('field.selectPlaceholder') : translateForLocale(activeLocale, 'field.selectPlaceholder');
    if (translated && translated !== 'field.selectPlaceholder') return translated;
    return normalizedTarget.startsWith('zh') ? '请选择…' : 'Select…';
  });
  const variant = $derived(variantProp ?? config.variant);
  const effectiveSearchable = $derived(showSearch ?? searchable);
  const resolvedControlSize = $derived.by(() => {
    const explicit = sizeProp ?? formCtx?.size();
    if (explicit) return explicit;
    if (config.componentSize === 'mini') return 'mini';
    if (config.density === 'compact' || config.componentSize === 'sm') return 'small';
    if (config.componentSize === 'lg') return 'large';
    return 'default';
  });

  const rawSourceOptions = $derived(treeData ?? data ?? options);
  const structuredSourceOptions = $derived(
    treeDataSimpleMode
      ? buildTreeFromSimpleMode(rawSourceOptions as Record<string, unknown>[], treeDataSimpleMode)
      : (rawSourceOptions as Record<string, unknown>[]),
  );
  let loadedChildrenOverrides = $state<Record<string, SelectOption[]>>({});
  const rawInputOptions = $derived(remapTreeFieldNames(structuredSourceOptions, fieldNames) as SelectOption[]);
  const effectiveOptions = $derived(
    applyLoadedTreeOverrides(normalizeTreeNodes(rawInputOptions), loadedChildrenOverrides, fieldNames),
  );

  const instanceId = $props.id();
  const triggerId = $derived(id ?? `${instanceId}-trigger`);
  const panelId = $derived(`${triggerId}-panel`);
  const treeId = `${instanceId}-tree`;
  let open = $state(false);
  let searchQuery = $state('');
  let searchLoading = $state(false);
  let searchDebounceTimer: ReturnType<typeof setTimeout> | undefined;
  let searchReqToken = 0;
  let loadingValues = new SvelteSet<string | number>();
  let loadErrors = new SvelteMap<string | number, ChildLoad>();
  let expandedOverrides = new SvelteMap<string | number, boolean>();
  let mounted = true;
  let triggerElement: HTMLButtonElement | undefined = $state();
  let controlElement: HTMLDivElement | undefined = $state();
  let treeRevision = $state(0);
  const loads = new Map<string | number, ChildLoad>();
  let observedSource = untrack(() => rawSourceOptions);
  let observedLoader = untrack(() => effectiveLoadChildren);
  let selectionAttempt = $state.raw<SelectionAttempt>();
  const selectionErrors = new SvelteSet<string | number>();
  const capabilityErrors = new SvelteSet<string | number>();
  let treeEpoch = 0;
  let treeLabelMounted = true;
  onDestroy(() => {
    mounted = false;
    treeLabelMounted = false;
    loads.clear();
    if (searchDebounceTimer !== undefined) {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = undefined;
    }
  });

  const optionMap = $derived(buildTreeOptionMap(effectiveOptions));
  let treeLabelCache = new Map<string | number, string>();
  let treeLabelCacheVersion = $state(0);
  let resolvedTreeLabelOverrides = $state<Record<string, string>>({});
  const requestedTreeLabels = new Set<string>();
  let observedTreeResolver = untrack(() => resolveMissingLabels);
  $effect(() => {
    const map = optionMap;
    let changed = false;
    for (const [key, option] of map) {
      const label = option.label ?? option.title;
      if (typeof label === 'string' && treeLabelCache.get(key) !== label) {
        treeLabelCache.set(key, label);
        changed = true;
      }
    }
    if (changed) treeLabelCacheVersion += 1;
  });
  const resolvedTreeLabelMap = $derived.by(() => {
    void treeLabelCacheVersion;
    const map = new Map<string | number, string>();
    for (const [key, label] of Object.entries(fallbackLabels ?? {})) {
      map.set(key, label);
      if (/^-?\d+$/u.test(key)) map.set(Number(key), label);
    }
    for (const [key, label] of treeLabelCache) map.set(key, label);
    for (const [key, option] of optionMap) {
      if (typeof (option.label ?? option.title) === 'string') map.set(key, (option.label ?? option.title) as string);
    }
    for (const [key, label] of Object.entries(resolvedTreeLabelOverrides)) {
      map.set(key, label);
      if (/^-?\d+$/u.test(key)) map.set(Number(key), label);
    }
    return map;
  });
  // 禁用状态沿完整数据树传播，搜索裁剪不能重新启用后代。
  const disabledValues = $derived(collectDisabledTreeValues(effectiveOptions));
  const labeledCache = $derived(buildTreeLabeledCache(value));
  const selectedValues = $derived(resolveTreeSelectedValues(value));
  const selectedLabels = $derived(selectedValues.map((v) => optionMap.get(v)?.label ?? resolvedTreeLabelMap.get(v) ?? labeledCache.get(v) ?? String(v)));
  $effect(() => {
    const resolver = resolveMissingLabels;
    if (resolver !== observedTreeResolver) {
      observedTreeResolver = resolver;
      requestedTreeLabels.clear();
      resolvedTreeLabelOverrides = {};
    }
    if (!resolver) return;
    const map = resolvedTreeLabelMap;
    const missing = selectedValues
      .map((value) => String(value))
      .filter((value) => !map.has(value) && !map.has(Number(value)) && !requestedTreeLabels.has(value));
    if (missing.length === 0) return;
    for (const value of missing) requestedTreeLabels.add(value);
    void Promise.resolve(resolver(missing)).then((resolved) => {
      if (!treeLabelMounted || !resolved || typeof resolved !== 'object') return;
      resolvedTreeLabelOverrides = { ...resolvedTreeLabelOverrides, ...resolved };
    }).catch(() => {
      // 标签补全失败时保留原始值回退，不阻断树节点展开。
    });
  });
  let treeDisplayWidthPx = $state(0);
  const effectiveMaxTagCount = $derived(
    maxTagCount === 'responsive'
      ? computeResponsiveVisibleTagCount(treeDisplayWidthPx, selectedLabels, { reservedTrailingPx: 52 }).visibleCount
      : maxTagCount,
  );
  const maxCountReached = $derived(
    effectiveMultiple && maxCount !== undefined && maxCount >= 0 && selectedValues.length >= maxCount,
  );

  const matchedSearchAncestorSet = $derived.by(() => {
    const q = searchQuery.trim();
    if (!q) return new Set<string | number>();
    const matcher =
      typeof filterTreeNode === 'function'
        ? (node: SelectOption, query: string) => filterTreeNode(query, node)
        : undefined;
    return new Set(collectMatchedTreeAncestorKeys(effectiveOptions, q, matcher));
  });

  function dispatchSearchCallback(query: string): void {
    if (!onSearch) return;
    if (searchDebounceTimer !== undefined) {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = undefined;
    }
    const invoke = () => {
      if (!mounted || !onSearch) return;
      const token = ++searchReqToken;
      try {
        const maybePromise = onSearch(query);
        if (maybePromise && typeof (maybePromise as Promise<void>).then === 'function') {
          searchLoading = true;
          void (maybePromise as Promise<void>).finally(() => {
            if (mounted && token === searchReqToken) {
              searchLoading = false;
            }
          });
        }
      } catch {
        if (token === searchReqToken) searchLoading = false;
      }
    };
    const delay = Number.isFinite(searchDebounceMs) && searchDebounceMs > 0 ? searchDebounceMs : 0;
    if (delay > 0) {
      searchDebounceTimer = setTimeout(invoke, delay);
    } else {
      invoke();
    }
  }

  $effect.pre(() => {
    // 外部替换根数组开启新数据版本；内部补充子节点保留当前版本。
    void disabledValues;
    if (rawSourceOptions !== observedSource) {
      observedSource = rawSourceOptions;
      loadedChildrenOverrides = {};
      treeEpoch += 1;
      treeRevision += 1;
      if (!searchQuery.trim()) {
        expandedOverrides.clear();
        if (defaultExpandedKeys) {
          for (const k of defaultExpandedKeys) expandedOverrides.set(k, true);
        }
      }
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

  function currentExpandedKeyList(): (string | number)[] {
    if (expandedKeys !== undefined) return expandedKeys;
    const keys: (string | number)[] = [];
    for (const [k, node] of optionMap.entries()) {
      if (hasChildren(node) && isNodeExpanded(node)) keys.push(k);
    }
    return keys;
  }

  function toggleExpand(nodeValue: string | number, event?: MouseEvent) {
    event?.stopPropagation();
    const node = optionMap.get(nodeValue);
    if (!mounted || !node || disabled || disabledValues.has(nodeValue) || (searchQuery.trim() && !onSearch)) return;
    const nextExpanded = !isNodeExpanded(node);
    if (expandedKeys !== undefined) {
      const nextList = nextExpanded
        ? Array.from(new Set([...expandedKeys, nodeValue]))
        : expandedKeys.filter((k) => k !== nodeValue);
      expandedKeys = nextList;
      onTreeExpand?.(nextList);
      return;
    }
    expandedOverrides.set(nodeValue, nextExpanded);
    onTreeExpand?.(currentExpandedKeyList());
  }

  function isNodeExpanded(node: SelectOption): boolean {
    const key = optionKey(node);
    if (searchQuery.trim()) {
      if (!onSearch) return true;
      if (matchedSearchAncestorSet.size > 0) {
        if (matchedSearchAncestorSet.has(key)) return true;
        if (expandedKeys !== undefined) return expandedKeys.includes(key);
        if (expandedOverrides.has(key)) return expandedOverrides.get(key) === true;
        return false;
      }
      return true;
    }
    if (expandedKeys !== undefined) return expandedKeys.includes(key);
    if (expandedOverrides.has(key)) return expandedOverrides.get(key) === true;
    if (defaultExpandedKeys?.includes(key)) return true;
    if (defaultExpandAll) return true;
    return !!node.expanded;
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
      isSameOptionsReference: () => rawSourceOptions === observedSource,
      loads, loadingValues, loadErrors,
      onApplyChildren: (key, children) => {
        loadedChildrenOverrides = { ...loadedChildrenOverrides, [treeKey(key)]: children };
        if (treeData === undefined && data === undefined && !treeDataSimpleMode) {
          options = updateOptionsChildren(options, key, children);
          observedSource = options;
        }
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

  function emitNextValue(next: TreeSelectEmitValue): void {
    value = next;
    (onchange as ((v: TreeSelectEmitValue) => void) | undefined)?.(next);
    (onChange as ((v: TreeSelectEmitValue) => void) | undefined)?.(next);
  }

  function toggleMultipleKeys(keys: (string | number)[], forceRemove?: boolean): void {
    const next = computeTreeMultipleSelectionNext({
      keys, forceRemove, checkStrictly: effectiveCheckStrictly, selectedValues, selectedLeafSet,
      isSelected, effectiveOptions, optionMap, disabledValues, showCheckedStrategy: effectiveCheckedStrategy,
    });
    if (
      !forceRemove &&
      maxCount !== undefined &&
      maxCount >= 0 &&
      next.length > maxCount &&
      next.length > selectedValues.length
    ) {
      onMaxCountExceed?.(keys, maxCount);
      return;
    }
    const out = (labelInValue
      ? next.map((v) => formatTreeSelectEmitItem(v, true, optionMap, labeledCache))
      : next) as TreeSelectEmitValue;
    emitNextValue(out);
  }

  function setMultipleSelection(node: SelectOption): void {
    const leaves = selectableLeaves(node).map(optionKey);
    if (leaves.length > 0) toggleMultipleKeys(leaves);
  }

  function isCurrentSelection(attempt: SelectionAttempt): boolean {
    return mounted && !disabled && effectiveMultiple && !onlyLeafSelectable
      && selectionAttempt === attempt && attempt.epoch === treeEpoch
      && !disabledValues.has(attempt.key)
      && rawSourceOptions === observedSource && attempt.loader === effectiveLoadChildren && attempt.value === value;
  }

  async function selectSubtree(node: SelectOption): Promise<void> {
    const rootKey = optionKey(node);
    if (selectionAttempt?.key === rootKey && isCurrentSelection(selectionAttempt)) return;
    const attempt: SelectionAttempt = {
      key: rootKey,
      epoch: treeEpoch,
      loader: effectiveLoadChildren,
      value: value as SelectionAttempt['value'],
    };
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
      } else {
        selectionAttempt = undefined;
        toggleMultipleKeys([optionKey(node)]);
      }
    } else {
      const key = optionKey(node);
      emitNextValue(formatTreeSelectEmitItem(key, labelInValue, optionMap, labeledCache) as TreeSelectEmitValue);
      open = false;
    }
  }

  function clearAll(event?: MouseEvent | KeyboardEvent) {
    event?.stopPropagation();
    if (disabled) return;
    selectionAttempt = undefined;
    open = false;
    emitNextValue((effectiveMultiple ? [] : undefined) as TreeSelectEmitValue);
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

  const visibleOptions = $derived.by(() => {
    if (onSearch || filterTreeNode === false) return effectiveOptions;
    if (typeof filterTreeNode === 'function') {
      const q = searchQuery.trim();
      if (!q) return effectiveOptions;
      return filterTreeNodes(effectiveOptions, q, (node, query) => filterTreeNode(query, node));
    }
    return filterTreeNodes(effectiveOptions, searchQuery);
  });

  const canClearTree = $derived(Boolean(!loading && !searchLoading && allowClear && selectedValues.length > 0 && !disabled));
</script>

<div class={cn('relative w-full', slotMap.classes.root, className)} style={slotMap.styles.root} data-checked-strategy={effectiveCheckedStrategy} data-size={resolvedControlSize} data-status={status !== 'normal' ? status : undefined} data-tree-line={treeLine ? 'true' : undefined} data-max-count-reached={maxCountReached ? 'true' : undefined} data-testid="tree-select">
  <Popover.Root bind:open>
    <Popover.Trigger id={triggerId} {disabled} class="w-full">
      {#snippet child({ props })}
        <div bind:this={controlElement}
          aria-expanded={open}
          data-state={open ? 'open' : 'closed'}
          data-disabled={disabled || undefined}
          data-invalid={invalid || status === 'error' || undefined}
          data-status={status !== 'normal' ? status : undefined}
          data-variant={variant}
          class={cn(
            'tree-select-control',
            'svadmin-tree-select-trigger',
            'group/trigger flex min-h-8 w-full items-center justify-between rounded-[2px] border px-2.5 py-1 text-sm placeholder:text-muted-foreground focus-within:border-[var(--ring)] focus-within:bg-card disabled:cursor-not-allowed text-start transition-colors',
            variant === 'outlined'
              ? 'border-input bg-card'
              : variant === 'borderless'
                ? 'border-transparent bg-transparent'
                : variant === 'underlined'
                  ? 'rounded-none border-0 border-b border-input bg-transparent px-0'
                  : 'border-transparent bg-[var(--svadmin-fill-2)] hover:bg-[var(--svadmin-fill-3)]',
            resolvedControlSize === 'mini' && 'min-h-6 h-6 px-2 text-xs',
            resolvedControlSize === 'small' && 'min-h-7 h-7 px-2.5 text-xs',
            resolvedControlSize === 'large' && 'min-h-9 h-9 px-3.5 text-sm',
            open && variant !== 'borderless' && variant !== 'underlined' && 'border-[var(--ring)] bg-card',
            (invalid || status === 'error') && (variant === 'outlined'
              ? 'border-destructive focus-within:border-destructive'
              : open
                ? 'border-destructive bg-card'
                : 'border-transparent bg-[var(--danger-light-1)] hover:bg-[var(--danger-light-2)] focus-within:border-destructive focus-within:bg-card'),
            !(invalid || status === 'error') && status === 'warning' && (variant === 'outlined'
              ? 'border-warning focus-within:border-warning'
              : open
                ? 'border-warning bg-card'
                : 'border-transparent bg-[var(--warning-light-1)] hover:bg-[var(--warning-light-2)] focus-within:border-warning focus-within:bg-card'),
            slotMap.classes.trigger,
          )}
          style={slotMap.styles.trigger}
        >
          <button
            {...props}
            type="button"
            bind:this={triggerElement}
            aria-label={ariaLabel?.trim() ? ariaLabel : undefined}
            aria-expanded={open}
            aria-controls={open ? panelId : undefined}
            aria-describedby={describedby}
            data-state={open ? 'open' : 'closed'}
            data-invalid={invalid || status === 'error' || undefined}
            {disabled}
            class="tree-select-trigger"
          >
            <span class="sr-only">
              {selectedLabels.length ? selectedLabels.join(', ') : selectPlaceholderText}
            </span>
          </button>
          <div
            use:observeContainerInlineWidth={(w) => { treeDisplayWidthPx = w; }}
            data-responsive-tags={maxTagCount === 'responsive' ? 'true' : undefined}
            class="tree-select-display flex flex-wrap items-center gap-1 min-w-0 flex-1"
          >
            {#if selectedValues.length === 0}
              <span class="text-muted-foreground">
                {selectPlaceholderText}
              </span>
            {:else if effectiveMultiple}
              {#each (effectiveMaxTagCount !== undefined ? selectedValues.slice(0, effectiveMaxTagCount) : selectedValues) as val (val)}
                {@const opt = optionMap.get(val)}
                {@const lbl = opt?.label ?? resolvedTreeLabelMap.get(val) ?? labeledCache.get(val) ?? String(val)}
                {#if tagRender}
                  {@render tagRender({ value: val, label: lbl, closable: !disabled, onClose: () => removeSingle(val) })}
                {:else}
                <Badge
                  variant="secondary"
                  class={cn(
                    'rounded-[2px] border border-border bg-card px-1.5 text-xs font-normal text-foreground gap-1 shrink-0 transition-colors group-focus-within/trigger:bg-[var(--svadmin-fill-2)] group-data-[state=open]/trigger:bg-[var(--svadmin-fill-2)]',
                    resolvedControlSize === 'mini' ? 'h-[18px] max-h-[18px]' : resolvedControlSize === 'small' ? 'h-5 max-h-5' : resolvedControlSize === 'large' ? 'h-[26px] max-h-[26px]' : 'h-6 max-h-6',
                    slotMap.classes.tag,
                  )}
                  style={slotMap.styles.tag}
                >
                  <span class="truncate max-w-36">{lbl}</span>
                  {#if !disabled}
                    <button type="button" tabindex="0"
                      aria-label={i18n.t('tree.removeSelection', { label: lbl })}
                      title={i18n.t('tree.removeSelection', { label: lbl })}
                      class="tree-select-action text-muted-foreground hover:text-foreground cursor-pointer"
                      onclick={(e) => removeSingle(val, e)}
                    >
                      <X class="h-3 w-3" />
                    </button>
                  {/if}
                </Badge>
                {/if}
              {/each}
              {#if effectiveMaxTagCount !== undefined && selectedValues.length > effectiveMaxTagCount}
                {@const omitted = selectedValues.slice(effectiveMaxTagCount).map((v) => ({ value: v, label: optionMap.get(v)?.label ?? labeledCache.get(v) ?? String(v) }))}
                {#if maxTagPlaceholder}
                  <Badge variant="outline" class="h-6 rounded-[2px] border-border bg-card px-1.5 py-0 text-xs font-normal shrink-0 group-focus-within/trigger:bg-[var(--svadmin-fill-2)] group-data-[state=open]/trigger:bg-[var(--svadmin-fill-2)]" data-tree-select-omitted-tag>
                    {#if typeof maxTagPlaceholder === 'function' && maxTagPlaceholder.length <= 1}
                      {@render (maxTagPlaceholder as Snippet<[{ value: string | number; label: string }[]]>) (omitted)}
                    {:else if typeof maxTagPlaceholder === 'function'}
                      {(maxTagPlaceholder as (items: { value: string | number; label: string }[]) => string)(omitted)}
                    {/if}
                  </Badge>
                {:else}
                  <ResponsiveOverflowTagsPopover
                    items={omitted.map((item) => ({ key: String(item.value), label: item.label, rawValue: item.value }))}
                    {disabled}
                    removeAriaLabel={(lbl) => i18n.t('tree.removeSelection', { label: lbl })}
                    onRemove={(val, e) => removeSingle(val, e)}
                  />
                {/if}
              {/if}
            {:else}
              <span class="truncate text-foreground font-normal">
                {selectedLabels[0] ?? ''}
              </span>
            {/if}
          </div>

          <div class="tree-select-display relative flex size-4 items-center justify-center shrink-0 ms-1 text-muted-foreground">
            {#if loading || searchLoading}
              <Loader2 class="h-3.5 w-3.5 animate-spin opacity-60" aria-hidden="true" />
            {:else}
              {#if canClearTree}
                <button type="button" tabindex="0"
                  aria-label={i18n.t('common.clearSelection')}
                  title={i18n.t('common.clearSelection')}
                  class="tree-select-action absolute inset-0 z-10 inline-flex size-4 items-center justify-center rounded-full opacity-0 transition-opacity hover:text-foreground group-hover/trigger:opacity-100 group-focus-within/trigger:opacity-100 focus-visible:opacity-100 cursor-pointer"
                  onclick={clearAll}
                >
                  <X class="h-3.5 w-3.5" />
                </button>
              {/if}
              <ChevronsUpDown class={cn('h-3.5 w-3.5 opacity-50 transition-opacity', canClearTree && 'group-hover/trigger:opacity-0 group-focus-within/trigger:opacity-0')} />
            {/if}
          </div>
        </div>
      {/snippet}
    </Popover.Trigger>

    <TreeSelectDropdown
      {open}
      bind:searchQuery
      {instanceId}
      {panelId}
      {treeId}
      {triggerId}
      {ariaLabel}
      {placeholder}
      {effectiveSearchable}
      {effectiveMultiple}
      {treeCheckable}
      {disabled}
      {virtualized}
      {itemHeight}
      {viewportHeight}
      {treeRevision}
      {visibleOptions}
      optionsRoot={effectiveOptions}
      {optionMap}
      {disabledValues}
      {loadingValues}
      {loadErrors}
      {selectionErrors}
      {capabilityErrors}
      {selectionAttempt}
      {loads}
      {controlElement}
      {triggerElement}
      {renderEmpty}
      {isNodeExpanded}
      {isNodeSelected}
      {isPartiallySelected}
      {lacksLoadCapability}
      onSearch={onSearch ? dispatchSearchCallback : undefined}
      onSelect={handleSelect}
      onToggleExpand={toggleExpand}
      onToggleExpandAsync={toggleExpandAsync}
      onEnsureChildren={ensureChildren}
      onRetry={retryChildren}
      onAddCapabilityError={(key) => capabilityErrors.add(key)}
      onRequestClose={() => { open = false; }}
    />
  </Popover.Root>
</div>

<style>
  .tree-select-control { position: relative; isolation: isolate; min-inline-size: 0; }
  .tree-select-trigger {
    position: absolute; inset: 0; z-index: 0; width: 100%; height: 100%;
    border: 0; border-radius: inherit; background: transparent; cursor: pointer;
  }
  .tree-select-trigger:focus-visible { outline: var(--svadmin-input-focus-ring-width, 0px) solid var(--ring); }
  .tree-select-action:focus-visible { outline: var(--svadmin-focus-width) solid var(--ring); outline-offset: var(--svadmin-focus-offset); }
  .tree-select-control[data-variant='filled'] { background: var(--svadmin-fill-2, var(--muted)); border-color: transparent; }
  .tree-select-control[data-variant='borderless'] { background: transparent; border-color: transparent; }
  .tree-select-control[data-variant='underlined'] { background: transparent; border-width: 0 0 1px 0; border-radius: 0; padding-inline: 0; }
  .tree-select-control[data-disabled] { opacity: 1; cursor: not-allowed; background: var(--svadmin-fill-2, var(--muted)); color: var(--svadmin-text-4); border-color: var(--border); }
  .tree-select-trigger:disabled { cursor: not-allowed; }
  .tree-select-display { position: relative; z-index: 1; pointer-events: none; min-inline-size: 0; }
  .tree-select-display :global([data-slot="badge"]) { height: 22px; max-height: 22px; padding-block: 2px; line-height: 18px; }
  .tree-select-action {
    pointer-events: auto; display: inline-flex; align-items: center; justify-content: center;
    padding: 0; border: 0; background: transparent; color: inherit; cursor: pointer;
  }
</style>
