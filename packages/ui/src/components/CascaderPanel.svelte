<script module lang="ts">
  export type { CascaderOption, CascaderPath } from './cascader-utils.js';
</script>

<script lang="ts">
  import { Check, ChevronRight, Search } from '@lucide/svelte';
  import { SvelteMap, SvelteSet } from 'svelte/reactivity';
  import { onDestroy, tick, untrack } from 'svelte';
  import { cn } from '../utils.js';
  import { Button } from './ui/button/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import Tree, { type TreeNode as UiTreeNode } from './Tree.svelte';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, isRtlDirection, useComponentConfig, useRenderEmpty } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { splitHighlightSegments } from './text-highlight.js';
  import {
    expandCascaderCheckedPaths,
    filterCascaderCheckedPaths,
    filterTreeNodes,
    normalizeCascaderNodes,
    remapTreeFieldNames,
    type CheckedStrategy,
    type TreeFieldNames,
  } from './tree-utils.js';
  import {
    buildCascaderColumns,
    cascaderHasChildren as hasChildren,
    cascaderNodeValue as nodeValue,
    cascaderPathFromId as pathFromId,
    cascaderPathId as pathId,
    cascaderPathId as pathNodeId,
    collectCascaderSearchExpandedKeys,
    collectCascaderSearchLeaves,
    isCascaderNodeUnavailable,
    isSameCascaderPath as samePath,
    mergeCascaderLoadedChildren,
    resolveCascaderOptionsForPath,
    toCascaderTreeNode,
    type CascaderLoadedChildren as LoadedChildren,
    type CascaderOption as OptionItem,
    type CascaderPath as PathValue,
    type CascaderSearchLeaf as SearchLeaf,
  } from './cascader-utils.js';

  interface Props {
    id?: string | undefined;
    options?: OptionItem[] | undefined;
    data?: OptionItem[] | undefined;
    value?: PathValue | PathValue[] | undefined;
    defaultValue?: PathValue | PathValue[] | undefined;
    activePath?: (string | number)[] | undefined;
    open?: boolean | undefined;
    separator?: string | undefined;
    changeOnSelect?: boolean | undefined;
    expandTrigger?: 'click' | 'hover' | undefined;
    disabled?: boolean | undefined;
    multiple?: boolean | undefined;
    showCheckboxes?: boolean | undefined;
    checkable?: boolean | undefined;
    checkStrictly?: boolean | undefined;
    showCheckedStrategy?: CheckedStrategy | undefined;
    showSearch?: boolean | undefined;
    searchPlaceholder?: string | undefined;
    searchTerm?: string | undefined;
    fieldNames?: TreeFieldNames | undefined;
    loadChildren?: ((node: OptionItem) => Promise<OptionItem[]>) | undefined;
    loadedChildren?: SvelteMap<string, LoadedChildren> | undefined;
    panelRef?: HTMLDivElement | null | undefined;
    /** 大数据列开启虚拟滚动（默认单列达到 virtualThreshold 自动开启，传 false 可强制关闭） */
    virtual?: boolean | undefined;
    virtualThreshold?: number | undefined;
    virtualItemHeight?: number | undefined;
    class?: string | undefined;
    onchange?: ((value: PathValue | PathValue[] | undefined, selectedOptions: OptionItem[] | OptionItem[][]) => void) | undefined;
    onChange?: ((value: PathValue | PathValue[] | undefined, selectedOptions: OptionItem[] | OptionItem[][]) => void) | undefined;
    onclose?: (() => void) | undefined;
    onEscapeClose?: (() => void) | undefined;
    onResolvedOptions?: ((options: OptionItem[]) => void) | undefined;
  }

  let {
    id,
    options = [],
    data,
    value = $bindable(undefined),
    defaultValue,
    activePath = $bindable<(string | number)[]>([]),
    open = true,
    separator = ' / ',
    changeOnSelect = false,
    expandTrigger = 'click',
    disabled = false,
    multiple = false,
    showCheckboxes,
    checkable = false,
    checkStrictly = false,
    showCheckedStrategy = 'all',
    showSearch = false,
    searchPlaceholder,
    searchTerm = $bindable(''),
    fieldNames,
    loadChildren,
    loadedChildren: loadedChildrenProp,
    panelRef = $bindable<HTMLDivElement | null>(null),
    virtual,
    virtualThreshold = 80,
    virtualItemHeight = 32,
    class: className = '',
    onchange,
    onChange,
    onclose,
    onEscapeClose,
    onResolvedOptions,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const renderEmpty = useRenderEmpty();
  const activeLocale = $derived(resolveComponentLocale({ configLocale: provided ? config.locale : undefined, i18nLocale: i18n.locale }));
  const CASCADER_VIEWPORT_HEIGHT = 256;
  const CASCADER_OVERSCAN = 5;
  let colScrollTops = $state<Record<number, number>>({});
  function shouldVirtualizeColumn(length: number): boolean {
    if (virtual === false) return false;
    if (virtual === true) return length > 0;
    return length >= virtualThreshold;
  }
  function computeColumnWindow(colIndex: number, total: number): { start: number; end: number } {
    const scrollTop = colScrollTops[colIndex] ?? 0;
    const start = Math.max(0, Math.floor(scrollTop / virtualItemHeight) - CASCADER_OVERSCAN);
    const end = Math.min(total, Math.ceil((scrollTop + CASCADER_VIEWPORT_HEIGHT) / virtualItemHeight) + CASCADER_OVERSCAN);
    return { start, end };
  }
  function panelText(key: string, en: string, zh: string): string {
    const override = config.localeMessages?.[key];
    if (override !== undefined) return override;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t(key) : translateForLocale(activeLocale, key);
    if (translated && translated !== key) {
      return normalizedTarget.startsWith('zh') && translated === en ? zh : translated;
    }
    return normalizedTarget.startsWith('zh') ? zh : en;
  }

  let initialSync = false;
  $effect.pre(() => {
    if (!initialSync) {
      initialSync = true;
      if (defaultValue !== undefined && value === undefined) {
        value = defaultValue;
      }
    }
  });

  const multi = $derived(multiple || checkable || Boolean(showCheckboxes));
  const useMultiColumnCheckboxes = $derived(Boolean(showCheckboxes ?? multiple));
  const useLegacyTreeMulti = $derived(checkable && !useMultiColumnCheckboxes);

  interface ChildLoad {
    node: OptionItem;
    path: (string | number)[];
    loader: Props['loadChildren'];
    treeEpoch: number;
    promise: Promise<boolean>;
  }

  const loads = new SvelteMap<string, ChildLoad>();
  let loadingValues = new SvelteSet<string>();
  let loadErrors = new SvelteMap<string, ChildLoad>();
  let mounted = true;
  let treeEpoch = 0;
  const internalLoadedChildren = new SvelteMap<string, LoadedChildren>();
  const loadedChildren = $derived(loadedChildrenProp ?? internalLoadedChildren);

  const rawInputOptions = $derived(remapTreeFieldNames((data ?? options) as Record<string, unknown>[], fieldNames) as OptionItem[]);
  const normalizedRawOptions = $derived(normalizeCascaderNodes(rawInputOptions) as OptionItem[]);
  const effectiveOptions = $derived(mergeCascaderLoadedChildren(normalizedRawOptions, [], loadedChildren));

  let observedOptions = untrack(() => normalizedRawOptions);
  let observedLoader = untrack(() => loadChildren);
  let focusSeq = 0;
  let restoringFocus = false;
  let displacedFocusElement: HTMLElement | null = null;

  onDestroy(() => {
    mounted = false;
    loads.clear();
  });

  $effect(() => {
    onResolvedOptions?.(effectiveOptions);
  });

  function getOptionsForPath(path: (string | number)[]): OptionItem[] {
    return resolveCascaderOptionsForPath(effectiveOptions, path);
  }

  function isNodeUnavailable(node: OptionItem, path: (string | number)[]): boolean {
    return isCascaderNodeUnavailable(effectiveOptions, disabled, node, path);
  }

  $effect.pre(() => {
    if (normalizedRawOptions !== observedOptions) {
      observedOptions = normalizedRawOptions;
      loadedChildren.clear();
      treeEpoch += 1;
    }
    const loader = loadChildren;
    const unavailable = disabled;
    if (loader !== observedLoader || unavailable) {
      observedLoader = loader;
    }
    for (const [key, request] of loads) {
      const resolvedPath = getOptionsForPath(request.path);
      const current = resolvedPath.at(-1);
      if (
        unavailable
        || request.treeEpoch !== treeEpoch
        || loader !== request.loader
        || resolvedPath.length !== request.path.length
        || !current
        || current !== request.node
        || isNodeUnavailable(current, request.path)
      ) {
        loads.delete(key);
        loadingValues.delete(key);
        loadErrors.delete(key);
      }
    }
    for (const [key, request] of loadErrors) {
      const resolvedPath = getOptionsForPath(request.path);
      const current = resolvedPath.at(-1);
      if (
        unavailable
        || request.treeEpoch !== treeEpoch
        || loader !== request.loader
        || resolvedPath.length !== request.path.length
        || !current
        || current !== request.node
        || isNodeUnavailable(current, request.path)
        || !hasChildren(current)
        || current.children
      ) {
        loadErrors.delete(key);
      }
    }
  });

  async function ensureChildren(node: OptionItem, path: (string | number)[]): Promise<boolean> {
    const key = pathId(path);
    if (!mounted || isNodeUnavailable(node, path)) return false;
    if (node.children) return true;
    if (!hasChildren(node)) return true;
    const existing = loads.get(key);
    if (existing) return existing.promise;
    const loader = loadChildren;
    if (!loader) {
      loadErrors.set(key, { node, path, loader, treeEpoch, promise: Promise.resolve(false) });
      return false;
    }
    const request: ChildLoad = { node, path, loader, treeEpoch, promise: Promise.resolve(false) };
    loads.set(key, request);
    const current = () => {
      if (
        !mounted
        || disabled
        || loads.get(key) !== request
        || treeEpoch !== request.treeEpoch
        || loadChildren !== request.loader
      ) {
        return false;
      }
      const resolvedPath = getOptionsForPath(path);
      const currentNode = resolvedPath.at(-1);
      return (
        resolvedPath.length === path.length
        && !!currentNode
        && currentNode === request.node
        && currentNode.children === undefined
        && currentNode.isLeaf !== true
        && !isNodeUnavailable(currentNode, path)
      );
    };
    loadingValues.add(key);
    loadErrors.delete(key);
    request.promise = (async () => {
      try {
        const children = await loader(request.node);
        if (!current()) return false;
        loadedChildren.set(key, { node: request.node, children });
        return true;
      } catch {
        if (current()) loadErrors.set(key, request);
        return false;
      } finally {
        if (loads.get(key) === request) {
          loads.delete(key);
          loadingValues.delete(key);
        }
      }
    })();
    return request.promise;
  }

  const columns = $derived(buildCascaderColumns(effectiveOptions, activePath));

  const selectedPaths = $derived.by<PathValue[]>(() => {
    if (!multi || !Array.isArray(value) || value.length === 0) return [];
    const raw = value as unknown[];
    return Array.isArray(raw[0]) ? (raw as PathValue[]) : [raw as PathValue];
  });

  const displayedMultiPaths = $derived(
    checkStrictly ? selectedPaths : filterCascaderCheckedPaths(selectedPaths, effectiveOptions, showCheckedStrategy),
  );

  const expandedCheckedPathIds = $derived(
    new Set(
      (checkStrictly ? selectedPaths : expandCascaderCheckedPaths(selectedPaths, effectiveOptions)).map(pathId),
    ),
  );

  $effect(() => {
    if (!multi && value && Array.isArray(value)) {
      activePath = [...(value as PathValue)];
    } else if (!multi) {
      activePath = [];
    }
  });

  $effect(() => {
    void open;
    focusSeq += 1;
  });

  const treeNodes = $derived(effectiveOptions.map((option) => toCascaderTreeNode([], option)));
  const filteredTreeNodes = $derived(filterTreeNodes(treeNodes, searchTerm.trim()));
  const searchExpandedKeys = $derived(
    searchTerm.trim() ? collectCascaderSearchExpandedKeys(filteredTreeNodes) : undefined,
  );

  function treeChildren(path: PathValue): UiTreeNode[] {
    return (getOptionsForPath(path).at(-1)?.children ?? []).map((child) => toCascaderTreeNode(path, child));
  }

  async function treeLoadChildren(node: UiTreeNode): Promise<UiTreeNode[]> {
    if (node.id === undefined) return [];
    const path = pathFromId(node.id);
    const current = getOptionsForPath(path).at(-1);
    if (!current) return [];
    await ensureChildren(current, path);
    return treeChildren(path);
  }

  function emitMulti(paths: PathValue[]): void {
    value = paths;
    const opts = paths.map((path) => getOptionsForPath(path));
    onchange?.(paths, opts);
    onChange?.(paths, opts);
  }

  function emitChecked(paths: PathValue[]): void {
    emitMulti(checkStrictly ? paths : filterCascaderCheckedPaths(paths, effectiveOptions, showCheckedStrategy));
  }

  const selectedTreeIds = $derived(displayedMultiPaths.map(pathNodeId));
  const checkedTreeIds = $derived(
    (checkStrictly ? selectedPaths : expandCascaderCheckedPaths(selectedPaths, effectiveOptions)).map(pathNodeId),
  );

  function selectSinglePath(path: PathValue): void {
    activePath = path;
    value = path;
    const opts = getOptionsForPath(path);
    onchange?.(path, opts);
    onChange?.(path, opts);
    onclose?.();
  }

  const searchLeaves = $derived<SearchLeaf[]>(collectCascaderSearchLeaves(effectiveOptions, searchTerm, separator));

  function isOptionDisabled(colIndex: number, option: OptionItem): boolean {
    const ancestors = getOptionsForPath(activePath.slice(0, colIndex));
    return (
      disabled
      || option.disabled === true
      || ancestors.length !== colIndex
      || ancestors.some((ancestor) => ancestor.disabled)
    );
  }

  function columnParent(colIndex: number): OptionItem | undefined {
    if (colIndex === 0) return undefined;
    return getOptionsForPath(activePath.slice(0, colIndex)).at(-1);
  }

  function optionCheckState(option: OptionItem, path: PathValue): 'checked' | 'half' | 'none' {
    const id = pathId(path);
    if (checkStrictly || !option.children?.length) {
      return expandedCheckedPathIds.has(id) ? 'checked' : 'none';
    }
    const enabledChildren = option.children.filter((child) => !child.disabled);
    if (enabledChildren.length === 0) {
      return expandedCheckedPathIds.has(id) ? 'checked' : 'none';
    }
    const states = enabledChildren.map((child) =>
      optionCheckState(child, [...path, nodeValue(child)]),
    );
    if (states.every((s) => s === 'checked')) return 'checked';
    if (states.some((s) => s !== 'none')) return 'half';
    return expandedCheckedPathIds.has(id) ? 'checked' : 'none';
  }

  function collectSubtreePaths(option: OptionItem, basePath: PathValue): PathValue[] {
    const result: PathValue[] = [basePath];
    for (const child of option.children ?? []) {
      if (child.disabled) continue;
      result.push(...collectSubtreePaths(child, [...basePath, nodeValue(child)]));
    }
    return result;
  }

  function toggleMultiCheckbox(colIndex: number, option: OptionItem): void {
    if (isOptionDisabled(colIndex, option)) return;
    const path = [...activePath.slice(0, colIndex), nodeValue(option)];
    const targetId = pathId(path);

    if (checkStrictly) {
      const exists = selectedPaths.some((p) => samePath(p, path));
      const next = exists
        ? selectedPaths.filter((p) => !samePath(p, path))
        : [...selectedPaths, path];
      emitMulti(next);
      return;
    }

    const nextSet = new Set(expandedCheckedPathIds);
    const currentState = optionCheckState(option, path);
    const subtree = collectSubtreePaths(option, path);

    if (currentState === 'checked') {
      for (const subPath of subtree) {
        nextSet.delete(pathId(subPath));
      }
      // Uncheck ancestors up the chain
      for (let len = path.length - 1; len >= 1; len -= 1) {
        nextSet.delete(pathId(path.slice(0, len)));
      }
    } else {
      for (const subPath of subtree) {
        nextSet.add(pathId(subPath));
      }
      nextSet.add(targetId);
      // Cascade up ancestors if all enabled children are now checked
      for (let len = path.length - 1; len >= 1; len -= 1) {
        const ancestorPath = path.slice(0, len);
        const ancestorNode = getOptionsForPath(ancestorPath).at(-1);
        const enabledChildren = (ancestorNode?.children ?? []).filter((c) => !c.disabled);
        if (
          enabledChildren.length > 0
          && enabledChildren.every((c) => nextSet.has(pathId([...ancestorPath, nodeValue(c)])))
        ) {
          nextSet.add(pathId(ancestorPath));
        }
      }
    }

    const rawPaths = Array.from(nextSet).map(pathFromId);
    emitChecked(rawPaths);
  }

  async function activateOption(
    colIndex: number,
    option: OptionItem,
    commitSelection: boolean,
  ): Promise<{ loaded: boolean; path: (string | number)[] }> {
    if (isOptionDisabled(colIndex, option)) return { loaded: false, path: activePath };
    const nextPath = [...activePath.slice(0, colIndex), nodeValue(option)];
    activePath = nextPath;
    const loaded = await ensureChildren(option, nextPath);
    if (!loaded || !open || !samePath(activePath, nextPath)) return { loaded: false, path: nextPath };
    const currentOption = getOptionsForPath(nextPath).at(-1);
    if (!currentOption || isOptionDisabled(colIndex, currentOption)) return { loaded: false, path: nextPath };
    const currentHasChildren = hasChildren(currentOption);
    if (commitSelection) {
      if (useMultiColumnCheckboxes) {
        if (!currentHasChildren) {
          toggleMultiCheckbox(colIndex, currentOption);
        }
      } else if (!multi && (!currentHasChildren || changeOnSelect)) {
        if (!value || !samePath(value as PathValue, nextPath)) {
          value = nextPath;
          const opts = getOptionsForPath(nextPath);
          onchange?.(nextPath, opts);
          onChange?.(nextPath, opts);
        }
      }
    }
    if (commitSelection && !multi && !currentHasChildren) onclose?.();
    return { loaded: true, path: nextPath };
  }

  async function handleSelectOption(colIndex: number, option: OptionItem): Promise<void> {
    focusSeq += 1;
    await activateOption(colIndex, option, true);
  }

  export function focusColumnButton(columnIndex: number, optionIndex?: number): void {
    if (!open || disabled) return;
    const column = panelRef?.querySelector<HTMLElement>(`[data-cascader-column="${columnIndex}"]`);
    if (!column) return;
    const buttons = [...column.querySelectorAll<HTMLButtonElement>('button[data-cascader-option]')];
    const start = optionIndex ?? 0;
    const indexes = optionIndex === undefined
      ? buttons.map((_, index) => index)
      : [start, ...buttons.map((_, index) => index).filter((index) => index !== start)];
    const target = indexes.map((index) => buttons[index]).find((button) => button && !button.disabled);
    if (!target) return;
    restoringFocus = true;
    try {
      target.focus();
    } finally {
      restoringFocus = false;
    }
  }

  export function handlePanelFocusIn(): void {
    if (restoringFocus) return;
    if (displacedFocusElement && !displacedFocusElement.isConnected) {
      displacedFocusElement = null;
      return;
    }
    displacedFocusElement = null;
    focusSeq += 1;
  }

  async function retryColumn(colIndex: number, event: MouseEvent): Promise<void> {
    event.stopPropagation();
    const retryElement = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    focusSeq += 1;
    const intent = focusSeq;
    const parentPath = activePath.slice(0, colIndex);
    const parent = getOptionsForPath(parentPath).at(-1);
    if (!parent || disabled) return;
    displacedFocusElement = retryElement && document.activeElement === retryElement ? retryElement : null;
    const loaded = await ensureChildren(parent, parentPath);
    if (displacedFocusElement === retryElement) displacedFocusElement = null;
    if (!loaded || !open || intent !== focusSeq) return;
    await tick();
    if (intent !== focusSeq || !open || !samePath(activePath.slice(0, colIndex), parentPath)) return;
    focusColumnButton(colIndex);
  }

  async function handleOptionKeydown(event: KeyboardEvent, colIndex: number, option: OptionItem): Promise<void> {
    const column = event.currentTarget as HTMLButtonElement;
    if (
      !open
      || isOptionDisabled(colIndex, option)
      || column.disabled
      || event.altKey
      || event.ctrlKey
      || event.metaKey
      || event.shiftKey
    ) {
      return;
    }
    focusSeq += 1;
    const intent = focusSeq;
    const colContainer = column.closest('[data-cascader-column]');
    const buttons = [...(colContainer?.querySelectorAll<HTMLButtonElement>('button[data-cascader-option]') ?? [])];
    const currentIndex = buttons.indexOf(column);
    if (currentIndex < 0) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const direction = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
      const enabled = buttons.map((button, index) => ({ button, index })).filter(({ button }) => !button.disabled);
      if (enabled.length === 0) return;
      const currentEnabledIndex = enabled.findIndex(({ index }) => index === currentIndex);
      const next = event.key === 'Home'
        ? enabled[0]
        : event.key === 'End'
          ? enabled.at(-1)
          : enabled[(currentEnabledIndex + direction + enabled.length) % enabled.length];
      next?.button.focus();
      return;
    }

    const openKey = isRtlDirection(panelRef, config.direction) ? 'ArrowLeft' : 'ArrowRight';
    const closeKey = isRtlDirection(panelRef, config.direction) ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === openKey) {
      if (!hasChildren(option)) return;
      event.preventDefault();
      const result = await activateOption(colIndex, option, false);
      if (intent !== focusSeq || !open || !samePath(activePath, result.path)) return;
      await tick();
      if (intent !== focusSeq || !open || !samePath(activePath, result.path)) return;
      focusColumnButton(colIndex + 1);
      return;
    }

    if (event.key === closeKey) {
      event.preventDefault();
      if (colIndex === 0) {
        onEscapeClose?.();
        return;
      }
      const parentPath = activePath.slice(0, colIndex - 1);
      const parentOptions = getOptionsForPath(parentPath).at(-1)?.children ?? effectiveOptions;
      const parentIndex = parentOptions.findIndex((parent) => Object.is(parent.value, activePath[colIndex - 1]));
      focusColumnButton(colIndex - 1, parentIndex);
      activePath = parentPath;
    }
  }
</script>

<div
  {id}
  bind:this={panelRef}
  data-slot="cascader-panel"
  data-svadmin-component="CascaderPanel"
  class={cn('svadmin-cascader-panel-inner bg-popover text-popover-foreground rounded-md', className)}
  onfocusin={handlePanelFocusIn}
>
  {#if showSearch}
    <div class="flex items-center gap-2 border-b border-border px-2.5 py-2">
      <Search class="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <input
        type="search"
        class="h-7 w-full min-w-0 border-0 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
        placeholder={searchPlaceholder ?? panelText('common.search', 'Search…', '搜索…')}
        bind:value={searchTerm}
        aria-label={searchPlaceholder ?? panelText('common.search', 'Search…', '搜索…')}
      />
    </div>
  {/if}

  {#if useLegacyTreeMulti}
    <div class="max-h-64 overflow-y-auto p-1">
      <Tree
        nodes={filteredTreeNodes}
        {...(searchExpandedKeys === undefined ? {} : { expandedKeys: searchExpandedKeys })}
        selectedKeys={checkable ? [] : selectedTreeIds}
        checkedKeys={checkable ? checkedTreeIds : []}
        checkable={checkable}
        checkStrictly={checkStrictly}
        multiple={!checkable}
        defaultExpandAll={!searchTerm.trim()}
        {...(loadChildren ? { loadChildren: treeLoadChildren } : {})}
        onselect={(keys) => { if (!checkable) emitMulti(keys.map(pathFromId)); }}
        oncheck={(keys) => { if (checkable) emitChecked(keys.map(pathFromId)); }}
      />
    </div>
  {:else if searchTerm.trim()}
    <div class="max-h-64 w-72 overflow-y-auto p-1">
      {#each searchLeaves as leaf (pathNodeId(leaf.path))}
        {#if useMultiColumnCheckboxes}
          {@const checked = expandedCheckedPathIds.has(pathId(leaf.path))}
          <div class="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-start text-xs hover:bg-muted/60">
            <Checkbox
              {checked}
              disabled={disabled || leaf.disabled}
              aria-label={`${panelText('common.select', 'Select', '选择')} ${leaf.labels.join(separator)}`}
              onCheckedChange={() => {
                const targetOption = getOptionsForPath(leaf.path).at(-1);
                if (!targetOption) return;
                const saved = activePath;
                activePath = leaf.path.slice(0, -1);
                toggleMultiCheckbox(leaf.path.length - 1, targetOption);
                activePath = saved;
              }}
            />
            <span class="truncate">
              {#each splitHighlightSegments(leaf.labels.join(separator), searchTerm) as seg, sIdx (sIdx)}
                {#if seg.match}<mark class="svadmin-highlight-mark bg-primary/15 text-primary rounded-xs">{seg.text}</mark>{:else}{seg.text}{/if}
              {/each}
            </span>
          </div>
        {:else}
          <button
            type="button"
            class="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-start text-xs hover:bg-muted/60"
            disabled={leaf.disabled}
            onclick={() => selectSinglePath(leaf.path)}
          >
            <span class="truncate">
              {#each splitHighlightSegments(leaf.labels.join(separator), searchTerm) as seg, sIdx (sIdx)}
                {#if seg.match}<mark class="svadmin-highlight-mark bg-primary/15 text-primary rounded-xs">{seg.text}</mark>{:else}{seg.text}{/if}
              {/each}
            </span>
            {#if value && samePath(value as PathValue, leaf.path)}<Check class="h-3.5 w-3.5 text-primary" />{/if}
          </button>
        {/if}
      {:else}
        {#if renderEmpty}
          <div class="px-2 py-4 text-center text-xs text-muted-foreground">{@render renderEmpty()}</div>
        {:else}
          <p class="px-2 py-4 text-center text-xs text-muted-foreground">{componentText(i18n, activeLocale, 'common.noData', config.localeMessages)}</p>
        {/if}
      {/each}
    </div>
  {:else}
    <div class="flex divide-x divide-border max-h-64 overflow-x-auto">
      {#each columns as columnOptions, colIndex (colIndex)}
        {@const colVirtualized = shouldVirtualizeColumn(columnOptions.length)}
        {@const colWindow = colVirtualized ? computeColumnWindow(colIndex, columnOptions.length) : { start: 0, end: columnOptions.length }}
        {@const visibleColumnOptions = colVirtualized ? columnOptions.slice(colWindow.start, colWindow.end) : columnOptions}
        <div
          data-cascader-column={colIndex}
          data-cascader-virtual={colVirtualized ? 'true' : undefined}
          class="w-40 min-w-[140px] max-h-64 overflow-y-auto p-1 space-y-0.5"
          onscroll={(event) => {
            if (colVirtualized) {
              colScrollTops = { ...colScrollTops, [colIndex]: event.currentTarget.scrollTop };
            }
          }}
        >
          {#if colVirtualized}
            <div style={`height:${columnOptions.length * virtualItemHeight}px;position:relative;`} data-cascader-virtual-spacer={colIndex}>
              <div style={`position:absolute;top:${colWindow.start * virtualItemHeight}px;left:0;right:0;`}>
                {#each visibleColumnOptions as option (option.value)}
                  {@const isSelectedInPath = activePath[colIndex] === option.value}
                  {@const optionHasChildren = hasChildren(option)}
                  {@const unavailable = isOptionDisabled(colIndex, option)}
                  {@const optionPath = [...activePath.slice(0, colIndex), nodeValue(option)]}
                  {@const checkState = useMultiColumnCheckboxes ? optionCheckState(option, optionPath) : 'none'}
                  <div class="flex items-center gap-1" style={`height:${virtualItemHeight}px;`}>
                    {#if useMultiColumnCheckboxes}
                      <div class="ps-1.5 flex items-center">
                        <Checkbox
                          checked={checkState === 'checked'}
                          indeterminate={checkState === 'half'}
                          disabled={unavailable}
                          aria-label={`${panelText('common.select', 'Select', '选择')} ${option.label ?? String(nodeValue(option))}`}
                          onCheckedChange={() => toggleMultiCheckbox(colIndex, option)}
                        />
                      </div>
                    {/if}
                    <button
                      type="button"
                      data-cascader-option
                      disabled={unavailable}
                      class={cn(
                        'flex flex-1 min-w-0 items-center justify-between rounded-md px-2 py-1.5 text-xs text-start transition-colors',
                        isSelectedInPath
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'hover:bg-muted/60 text-foreground',
                        unavailable && 'cursor-not-allowed pointer-events-none text-[var(--svadmin-text-4)]',
                      )}
                      onclick={() => handleSelectOption(colIndex, option)}
                      onmouseenter={() => {
                        if (expandTrigger === 'hover' && hasChildren(option) && !unavailable) {
                          void activateOption(colIndex, option, false);
                        }
                      }}
                      onkeydown={(event) => handleOptionKeydown(event, colIndex, option)}
                    >
                      <span class="truncate flex-1">{option.label}</span>
                      {#if optionHasChildren}
                        <ChevronRight class="h-3.5 w-3.5 shrink-0 opacity-60 ms-1 rtl:rotate-180" />
                      {:else if !useMultiColumnCheckboxes && isSelectedInPath && value && value[colIndex] === option.value}
                        <Check class="h-3.5 w-3.5 shrink-0 text-primary ms-1" />
                      {/if}
                    </button>
                  </div>
                {/each}
              </div>
            </div>
          {:else}
          {#each columnOptions as option (option.value)}
            {@const isSelectedInPath = activePath[colIndex] === option.value}
            {@const optionHasChildren = hasChildren(option)}
            {@const unavailable = isOptionDisabled(colIndex, option)}
            {@const optionPath = [...activePath.slice(0, colIndex), nodeValue(option)]}
            {@const checkState = useMultiColumnCheckboxes ? optionCheckState(option, optionPath) : 'none'}
            <div class="flex items-center gap-1">
              {#if useMultiColumnCheckboxes}
                <div class="ps-1.5 flex items-center">
                  <Checkbox
                    checked={checkState === 'checked'}
                    indeterminate={checkState === 'half'}
                    disabled={unavailable}
                    aria-label={`${panelText('common.select', 'Select', '选择')} ${option.label ?? String(nodeValue(option))}`}
                    onCheckedChange={() => toggleMultiCheckbox(colIndex, option)}
                  />
                </div>
              {/if}
              <button
                type="button"
                data-cascader-option
                disabled={unavailable}
                class={cn(
                  'flex flex-1 min-w-0 items-center justify-between rounded-md px-2 py-1.5 text-xs text-start transition-colors',
                  isSelectedInPath
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'hover:bg-muted/60 text-foreground',
                  unavailable && 'cursor-not-allowed pointer-events-none text-[var(--svadmin-text-4)]',
                )}
                onclick={() => handleSelectOption(colIndex, option)}
                onmouseenter={() => {
                  if (expandTrigger === 'hover' && hasChildren(option) && !unavailable) {
                    void activateOption(colIndex, option, false);
                  }
                }}
                onkeydown={(event) => handleOptionKeydown(event, colIndex, option)}
              >
                <span class="truncate flex-1">{option.label}</span>
                {#if optionHasChildren}
                  <ChevronRight class="h-3.5 w-3.5 shrink-0 opacity-60 ms-1 rtl:rotate-180" />
                {:else if !useMultiColumnCheckboxes && isSelectedInPath && value && value[colIndex] === option.value}
                  <Check class="h-3.5 w-3.5 shrink-0 text-primary ms-1" />
                {/if}
              </button>
            </div>
          {:else}
            {@const parent = columnParent(colIndex)}
            {@const parentKey = pathId(activePath.slice(0, colIndex))}
            {#if parent && loadingValues.has(parentKey)}
              <div role="status" class="py-4 text-center text-xs text-muted-foreground">
                {componentText(i18n, activeLocale, 'common.loading', config.localeMessages)}
              </div>
            {:else if parent && loadErrors.has(parentKey)}
              <div role="alert" class="py-4 text-center text-xs text-muted-foreground">
                <span>{panelText('tree.loadFailed', 'Failed to load child nodes', '子节点加载失败')}</span>
                {#if loadChildren}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onclick={(event) => retryColumn(colIndex, event)}
                  >
                    {panelText('common.retry', 'Retry', '重试')}
                  </Button>
                {/if}
              </div>
            {:else}
              {#if renderEmpty}
                <div class="py-4 text-center text-xs text-muted-foreground">{@render renderEmpty()}</div>
              {:else}
                <div class="py-4 text-center text-xs text-muted-foreground">
                  {componentText(i18n, activeLocale, 'common.noData', config.localeMessages)}
                </div>
              {/if}
            {/if}
          {/each}
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</div>
