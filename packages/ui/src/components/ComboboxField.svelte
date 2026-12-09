<script lang="ts">
/* eslint-disable svelte/no-unused-svelte-ignore */
  import { definedReactiveOptions } from '@svadmin/core/options';

  import { useTranslation } from '@svadmin/core/i18n';
  import { captureAdminContext, captureAuthSession, useResourceContract, useSelect } from '@svadmin/core';
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { on } from 'svelte/events';
  import type { BaseRecord, Filter } from '@svadmin/core';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import type { ButtonProps } from './ui/button/index.js';
  import { Button } from './ui/button/index.js';
  import { Command } from './ui/command/index.js';
  import { Badge } from './ui/badge/index.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import PopupPortal from './ui/popup-portal.svelte';
  import { useComponentConfig, type ControlVariant } from './component-config.js';
  import { buildComboboxVirtualRows, groupComboboxOptions } from './select-utils.js';
  import { ChevronsUpDown, Check, X, Search, RotateCw, Plus } from '@lucide/svelte';
  import { splitHighlightSegments } from './text-highlight.js';

  const i18n = useTranslation();

  export interface ComboboxOption {
    value: string | number;
    label: string;
    group?: string | undefined;
    disabled?: boolean | undefined;
  }

  function menuInteractions(node: HTMLElement) {
    const handler = (e: MouseEvent) => {
      if (e.target instanceof Node && !node.contains(e.target) && !popupEl?.contains(e.target) && open) closeMenu();
    };
    document.addEventListener('click', handler, true);
    const removeKeydown = on(node, 'keydown', handleMenuKeydown);
    return { destroy() {
      document.removeEventListener('click', handler, true);
      removeKeydown();
    } };
  }

  interface Props extends Omit<HTMLButtonAttributes, 'value' | 'onchange' | 'children' | 'onclick' | 'type'> {
    resource?: string | undefined;
    options?: ComboboxOption[] | undefined;
    value?: string | number | null | (string | number)[] | undefined;
    onchange?: ((value: string | number | null | (string | number)[]) => void) | undefined;
    optionLabel?: string | undefined;
    optionValue?: string | undefined;
    placeholder?: string | undefined;
    searchable?: boolean | undefined;
    multiple?: boolean | undefined;
    maxTagCount?: number | undefined;
    allowCreate?: boolean | undefined;
    allowClear?: boolean | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | 'compact' | undefined;
    variant?: ControlVariant | undefined;
    status?: 'normal' | 'error' | 'warning' | 'success' | undefined;
    portal?: boolean | undefined;
    renderOption?: Snippet<[ComboboxOption, boolean]>;
    renderTag?: Snippet<[{ value: string | number; label: string; onClose: () => void }]>;
    onCreate?: ((input: string) => void | Promise<void>) | undefined;
    onSearch?: ((value: string) => Filter[]) | undefined;
    fetchSize?: number | undefined;
    requestTimeout?: number | undefined;
    virtualized?: boolean | undefined;
    itemHeight?: number | undefined;
    viewportHeight?: number | undefined;
    id?: string | undefined;
    class?: string | undefined;
  }

  let {
    resource = '',
    options: staticOptionsProp,
    value = null,
    onchange,
    optionLabel = 'title',
    optionValue = 'id',
    placeholder,
    searchable = true,
    multiple = false,
    maxTagCount,
    allowCreate = false,
    allowClear = true,
    size: sizeProp,
    variant: variantProp,
    status = 'normal',
    portal = true,
    renderOption,
    renderTag,
    onCreate,
    onSearch,
    fetchSize = 50,
    requestTimeout,
    virtualized = true,
    itemHeight = 36,
    viewportHeight = 280,
    disabled = false,
    ...restProps
  }: Props = $props();

  const config = useComponentConfig();
  const selectDefaults = $derived(config.componentDefaults['Select'] ?? {});
  const resolvedSize = $derived.by((): NonNullable<Props['size']> => {
    const raw = sizeProp ?? selectDefaults.size;
    if (raw) return raw as NonNullable<Props['size']>;
    if (config.componentSize === 'mini') return 'mini';
    if (config.density === 'compact' || config.componentSize === 'sm') return 'compact';
    if (config.componentSize === 'lg') return 'large';
    return 'default';
  });
  const resolvedVariant = $derived<ControlVariant>(
    variantProp ?? (selectDefaults.variant as ControlVariant | undefined) ?? config.variant ?? 'outlined',
  );
  const buttonRestProps = $derived(restProps as Omit<ButtonProps, 'children' | 'variant' | 'size'>);
  let open = $state(false);
  let searchInputValue = $state('');
  let page = $state(1);
  let appliedSearch = $state('');
  let triggerButton = $state<HTMLButtonElement | HTMLAnchorElement | null>(null);
  let searchInput = $state<HTMLInputElement | null>(null);
  let commandRoot = $state<HTMLElement | null>(null);
  let listElement = $state<HTMLElement | null>(null);
  let popupEl = $state<HTMLElement | null>(null);
  let popupRect = $state<{ top: number; left: number; width: number } | null>(null);
  let listScrollTop = $state(0);
  let activeIndex = $state(-1);
  let loadMoreButton = $state<HTMLButtonElement | HTMLAnchorElement | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => clearTimeout(timer));
  const normalizedFetchSize = $derived(
    Number.isSafeInteger(fetchSize) && fetchSize >= 10 && fetchSize <= 200 ? fetchSize : 50,
  );
  const normalizedItemHeight = $derived(
    Number.isSafeInteger(itemHeight) && itemHeight >= 32 && itemHeight <= 100 ? itemHeight : 36,
  );
  const normalizedViewportHeight = $derived(
    Number.isSafeInteger(viewportHeight) && viewportHeight >= 120 && viewportHeight <= 800 ? viewportHeight : 280,
  );
  // 选项溢出时，滚动面板露出最后一项大约一半，提示下面还有内容。
  const menuViewportHeight = $derived.by(() => {
    const item = normalizedItemHeight;
    const full = Math.max(1, Math.floor(normalizedViewportHeight / item));
    return full * item + Math.round(item / 2);
  });

  const staticMode = untrack(() => !resource && staticOptionsProp !== undefined);
  const binding = staticMode ? undefined : useResourceContract(() => resource);
  const context = staticMode ? undefined : captureAdminContext();
  const instanceId = $props.id();
  const listboxId = $derived(`${instanceId}-listbox`);
  const optionId = (index: number) => `${instanceId}-option-${index}`;
  const sourceScope = $derived({
    contract: binding?.resource,
    provider: binding && context?.providers ? context.providers[binding.dataProviderName] : undefined,
    meta: JSON.stringify(binding?.meta ?? null),
    tenant: context?.tenantCacheKey?.__svadminTenant,
    auth: context?.authProvider,
    session: context ? captureAuthSession(context.authProvider).cacheKey : undefined,
    access: context?.accessControlProvider,
    router: context?.routerProvider,
    optionLabel, optionValue, onSearch, searchable, normalizedFetchSize, requestTimeout: String(requestTimeout),
  });
  function sameSourceScope(left: typeof sourceScope, right: typeof sourceScope): boolean {
    return (Object.keys(left) as (keyof typeof sourceScope)[]).every(key => left[key] === right[key]);
  }
  type Option = ComboboxOption;
  let loaded = $state.raw<{ scope: typeof sourceScope; search: string; options: Option[] }>();
  let observedSourceScope = untrack(() => sourceScope);
  const defaultSearch = $derived.by(() => {
    const field = optionLabel;
    return (v: string): Filter[] => v ? [{ field, operator: 'contains', value: v }] : [];
  });
  const searchFilters = $derived.by(() => {
    try {
      return {
        filters: appliedSearch && (onSearch || searchable)
          ? (onSearch ?? defaultSearch)(appliedSearch)
          : [],
        invalid: false,
      };
    } catch { return { filters: [], invalid: true }; }
  });
  const select = staticMode
    ? {
        options: [] as Option[],
        isLoading: false,
        isFetching: false,
        isError: false,
        query: { data: undefined as { options: Option[]; total: number } | undefined, isFetching: false },
        defaultValueQuery: { isError: false },
        cancel: () => {},
        refetch: () => {},
      }
    : useSelect(definedReactiveOptions({
        get resource() {
          if (!binding) throw new TypeError('ComboboxField requires a resource contract');
          return binding.resource;
        },
        get dataProviderName() { return binding?.dataProviderName; },
        get optionLabel() { return optionLabel; },
        get optionValue() {
          const field = optionValue;
          return (row: BaseRecord) => {
            const candidate = row[field];
            if (typeof candidate === 'string' || (typeof candidate === 'number' && Number.isFinite(candidate))) return candidate;
            throw new TypeError('Invalid select value field');
          };
        },
        get projectionKey() { return `combobox:${optionLabel}:${optionValue}`; },
        get fetchSize() { return normalizedFetchSize; },
        get requestTimeout() { return requestTimeout; },
        get pagination() { return { current: page, pageSize: normalizedFetchSize }; },
        get defaultValue() {
          if (Array.isArray(value)) return value;
          return value === null || value === undefined || value === '' ? [] : [value];
        },
        get filters() { return searchFilters.filters; },
        get queryOptions() { return { enabled: !searchFilters.invalid }; },
      }));
  onDestroy(() => select.cancel());

  $effect.pre(() => {
    if (staticMode) return;
    const nextScope = sourceScope;
    const previousScope = untrack(() => observedSourceScope);
    // 字段说明和错误更新不改变查询作用域，也不应打断当前操作。
    if (sameSourceScope(previousScope, nextScope)) return;
    observedSourceScope = nextScope;
    clearTimeout(timer);
    searchInputValue = appliedSearch = '';
    open = false;
    page = 1;
    loaded = undefined;
    listScrollTop = 0;
    select.cancel();
  });
  $effect(() => {
    if (staticMode) return;
    const data = select.query.data;
    if (!data || select.query.isFetching || select.isError || searchFilters.invalid) return;
    const scope = sourceScope;
    const search = appliedSearch;
    const previous = untrack(() => loaded);
    const options = new Map<string | number, Option>(
      page > 1 && previous && sameSourceScope(previous.scope, scope) && previous.search === search
        ? previous.options.map(option => [option.value, option]) : [],
    );
    for (const option of data.options) options.set(option.value, option);
    loaded = { scope, search, options: [...options.values()] };
  });

  const selectedValues = $derived(
    Array.isArray(value) ? value : value === null || value === undefined ? [] : [value],
  );
  let createdStaticOptions = $state<Option[]>([]);
  const availableOptions = $derived.by(() => {
    if (staticMode) {
      const q = searchInputValue.trim().toLowerCase();
      const base = [...(staticOptionsProp ?? []), ...createdStaticOptions];
      if (!q) return base;
      return base.filter((opt) => opt.label.toLowerCase().includes(q) || String(opt.value).toLowerCase().includes(q));
    }
    if (select.isError || searchFilters.invalid) return [];
    const options = new Map<string | number, Option>(
      loaded && sameSourceScope(loaded.scope, sourceScope) && loaded.search === appliedSearch
        ? loaded.options.map(option => [option.value, option]) : [],
    );
    for (const option of select.options) options.set(option.value, option);
    return [...options.values()];
  });
  const totalOptions = $derived(staticMode ? availableOptions.length : (select.query.data?.total ?? availableOptions.length));
  const shouldVirtualize = $derived(virtualized && availableOptions.length >= 200);
  const virtualRows = $derived(buildComboboxVirtualRows(availableOptions));
  const virtualTotalHeight = $derived(virtualRows.length * normalizedItemHeight);
  const virtualMaxScroll = $derived(Math.max(0, virtualTotalHeight - menuViewportHeight));
  const clampedListScrollTop = $derived(Math.max(0, Math.min(listScrollTop, virtualMaxScroll)));
  const virtualStart = $derived(Math.max(0, Math.floor(clampedListScrollTop / normalizedItemHeight) - 5));
  const virtualEnd = $derived(Math.min(virtualRows.length,
    Math.ceil((clampedListScrollTop + menuViewportHeight) / normalizedItemHeight) + 5));
  const renderedVirtualRows = $derived(shouldVirtualize
    ? virtualRows.slice(virtualStart, virtualEnd)
    : []);
  const renderedOptions = $derived(shouldVirtualize
    ? renderedVirtualRows.filter((row): row is { kind: 'option'; opt: Option; optionIndex: number } => row.kind === 'option').map((row) => row.opt)
    : availableOptions);
  const groupedRendered = $derived(groupComboboxOptions(renderedOptions));
  const canCreateCurrent = $derived.by(() => {
    if (!allowCreate) return false;
    const candidate = searchInputValue.trim();
    if (!candidate) return false;
    const lower = candidate.toLowerCase();
    return !availableOptions.some(
      (opt) => opt.label.toLowerCase() === lower || String(opt.value).toLowerCase() === lower,
    );
  });
  const activeVirtualRowIndex = $derived(
    activeIndex >= 0 ? virtualRows.findIndex((row) => row.kind === 'option' && row.optionIndex === activeIndex) : -1,
  );
  const activeOptionId = $derived(shouldVirtualize && activeVirtualRowIndex >= 0 && availableOptions[activeIndex]
    && activeVirtualRowIndex >= virtualStart && activeVirtualRowIndex < virtualEnd ? optionId(activeIndex) : undefined);
  const hasMore = $derived(!staticMode && (totalOptions > page * normalizedFetchSize || (select.query.isFetching && page > 1)) && !select.isError
    && !searchFilters.invalid && searchInputValue === appliedSearch);
  const invalidOptions = $derived(!staticMode && (select.isError || searchFilters.invalid));
  // 已确认值的回显独立于候选列表的错误/搜索过滤，避免后续分页失败或搜索期间清空选中摘要。
  const selectionOptions = $derived.by(() => {
    const options = new Map<string | number, Option>();
    if (staticMode) {
      for (const option of [...(staticOptionsProp ?? []), ...createdStaticOptions]) options.set(option.value, option);
      return options;
    }
    // 已选记录查询失败时沿用旧实现的隐藏标签边界，不能用旧页缓存回显。
    if (select.defaultValueQuery.isError) return options;
    if (loaded && sameSourceScope(loaded.scope, sourceScope)) {
      for (const option of loaded.options) options.set(option.value, option);
    }
    for (const option of select.options) options.set(option.value, option);
    return options;
  });
  const selectedLabels = $derived(selectedValues.flatMap(selectedValue => {
    const option = selectionOptions.get(selectedValue);
    return option ? [option.label] : [];
  }));
  const selectedLabel = $derived(selectedLabels.join(', '));

  $effect.pre(() => {
    if (disabled) closeMenu();
  });
  $effect(() => {
    if (open && !disabled) (searchable ? searchInput : commandRoot)?.focus();
  });
  $effect.pre(() => {
    if (!hasMore && open && loadMoreButton && document.activeElement === loadMoreButton) {
      (searchable ? searchInput : commandRoot)?.focus();
    }
  });
  $effect(() => {
    const count = availableOptions.length;
    if (activeIndex >= count) activeIndex = count > 0 ? count - 1 : -1;
  });
  $effect(() => {
    if (!shouldVirtualize || activeIndex < 0) return;
    if (activeVirtualRowIndex < virtualStart || activeVirtualRowIndex >= virtualEnd) activeIndex = -1;
  });
  $effect(() => {
    if (listScrollTop !== clampedListScrollTop) {
      listScrollTop = clampedListScrollTop;
      if (listElement) listElement.scrollTop = clampedListScrollTop;
    }
  });

  function closeMenu(restoreFocus = false): void {
    open = false;
    activeIndex = -1;
    resetSearch();
    if (restoreFocus && !disabled) triggerButton?.focus();
  }

  function retainMultiSelectFocus(): void {
    if (!open || disabled) return;
    const target = searchable ? searchInput : commandRoot;
    const active = document.activeElement;
    if (!target || (active !== document.body && active !== document.documentElement
      && !commandRoot?.contains(active))) return;
    target.focus();
  }

  function handleSelect(optValue: string | number) {
    if (disabled || invalidOptions || (!staticMode && (select.isFetching || searchInputValue !== appliedSearch))) return;
    if (multiple) {
      const next = selectedValues.includes(optValue)
        ? selectedValues.filter(selectedValue => selectedValue !== optValue)
        : [...selectedValues, optValue];
      onchange?.(next);
      retainMultiSelectFocus();
      return;
    }
    const next = optValue === value ? null : optValue;
    closeMenu(true);
    onchange?.(next);
  }

  async function handleCreateCurrent() {
    const candidate = searchInputValue.trim();
    if (!candidate || disabled || !allowCreate) return;
    if (staticMode) {
      createdStaticOptions = [...createdStaticOptions, { value: candidate, label: candidate }];
    }
    await onCreate?.(candidate);
    if (multiple) {
      if (!selectedValues.includes(candidate)) onchange?.([...selectedValues, candidate]);
      searchInputValue = '';
      if (!staticMode) appliedSearch = '';
      retainMultiSelectFocus();
      return;
    }
    closeMenu(true);
    onchange?.(candidate);
  }

  function handleClear(e: Event) {
    e.stopPropagation();
    if (disabled) return;
    closeMenu(true);
    onchange?.(multiple ? [] : null);
  }

  function resetSearch(): void {
    clearTimeout(timer);
    timer = undefined;
    searchInputValue = appliedSearch = '';
    page = 1;
    loaded = undefined;
    listScrollTop = 0;
    activeIndex = -1;
    if (listElement) listElement.scrollTop = 0;
    select.cancel();
  }

  function handleSearchInput(e: Event) {
    if (!(e.currentTarget instanceof HTMLInputElement)) return;
    const v = e.currentTarget.value;
    searchInputValue = v;
    if (staticMode) {
      appliedSearch = v;
      activeIndex = -1;
      return;
    }
    clearTimeout(timer);
    const scope = sourceScope;
    const apply = () => {
      if (!open || searchInputValue !== v || !sameSourceScope(scope, sourceScope) || disabled) return;
      appliedSearch = v;
      page = 1;
      loaded = undefined;
      listScrollTop = 0;
      activeIndex = -1;
      if (listElement) listElement.scrollTop = 0;
    };
    if (!v) apply();
    else timer = setTimeout(apply, 300);
  }

  function loadMore(): void {
    if (disabled || select.isFetching || !hasMore) return;
    page += 1;
  }

  function handleTriggerKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || disabled || event.isComposing
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (open) (searchable ? searchInput : commandRoot)?.focus();
      else open = true;
    }
  }

  function isButtonKeydown(
    event: KeyboardEvent,
  ): event is KeyboardEvent & { currentTarget: HTMLButtonElement } {
    return event.currentTarget instanceof HTMLButtonElement;
  }

  function handleTriggerKeydownWithHost(event: KeyboardEvent): void {
    if (isButtonKeydown(event)) restProps.onkeydown?.(event);
    handleTriggerKeydown(event);
  }

  function handleMenuKeydown(event: KeyboardEvent): void {
    if (!open || event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    closeMenu(true);
  }

  function revealActive(): void {
    if (!shouldVirtualize || activeIndex < 0) return;
    const rowIdx = activeVirtualRowIndex >= 0 ? activeVirtualRowIndex : activeIndex;
    const top = rowIdx * normalizedItemHeight;
    const bottom = top + normalizedItemHeight;
    if (top < clampedListScrollTop) listScrollTop = top;
    else if (bottom > clampedListScrollTop + menuViewportHeight) {
      listScrollTop = bottom - menuViewportHeight;
    }
    if (listElement) listElement.scrollTop = listScrollTop;
  }

  function moveActive(delta: number): void {
    const count = availableOptions.length;
    if (!count) {
      activeIndex = -1;
      return;
    }
    const start = activeIndex < 0 ? (delta > 0 ? -1 : count) : activeIndex;
    activeIndex = (start + delta + count) % count;
    revealActive();
  }

  // 窗口化只挂载少量 Command.Item，键盘导航必须基于完整候选而不是已挂载节点。
  function handleVirtualNavigation(event: KeyboardEvent): void {
    if (!open || disabled || event.defaultPrevented || event.isComposing
      || event.altKey || event.ctrlKey || event.metaKey || !shouldVirtualize) return;
    const target = event.target;
    if (!(target instanceof Node) || (target !== searchInput
      && !(commandRoot && commandRoot.contains(target)))) return;
    if (!availableOptions.length) return;
    const key = event.key;
    if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
      event.preventDefault();
      event.stopPropagation();
      if (key === 'ArrowDown' || key === 'ArrowUp') moveActive(key === 'ArrowDown' ? 1 : -1);
      else {
        activeIndex = key === 'Home' ? 0 : availableOptions.length - 1;
        revealActive();
      }
      return;
    }
    if (key === 'Enter' && activeIndex >= 0) {
      const option = availableOptions[activeIndex];
      if (!option) return;
      event.preventDefault();
      event.stopPropagation();
      handleSelect(option.value);
    }
  }

  function handleFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    // 点击不可聚焦的选项时 relatedTarget 为空，保留弹层以完成随后的 click。
    if (next instanceof Node && event.currentTarget instanceof HTMLElement
      && !event.currentTarget.contains(next) && !popupEl?.contains(next)) closeMenu();
  }

  function removeTagValue(targetValue: string | number): void {
    if (disabled || !multiple) return;
    onchange?.(selectedValues.filter((entry) => entry !== targetValue));
  }

  $effect(() => {
    if (!open || !portal || !triggerButton || typeof window === 'undefined') {
      popupRect = null;
      return;
    }
    const updateRect = () => {
      if (!triggerButton) return;
      const box = triggerButton.getBoundingClientRect();
      popupRect = box.width > 0 ? { top: box.bottom + 4, left: box.left, width: box.width } : null;
    };
    updateRect();
    window.addEventListener('scroll', updateRect, true);
    window.addEventListener('resize', updateRect);
    return () => {
      window.removeEventListener('scroll', updateRect, true);
      window.removeEventListener('resize', updateRect);
    };
  });

</script>

{#snippet optionRow(opt: Option, index: number)}
  <Command.Item
    id={optionId(index)}
    disabled={Boolean(opt.disabled) || (!staticMode && (select.isFetching || searchInputValue !== appliedSearch))}
    value={`${typeof opt.value}:${opt.value}`}
    onSelect={() => { if (!opt.disabled) handleSelect(opt.value); }}
    style={`height:${normalizedItemHeight}px;`}
    class="relative box-border flex cursor-default select-none items-center overflow-hidden rounded-sm px-2 text-sm outline-none data-[selected]:bg-accent data-[selected]:text-accent-foreground"
  >
    <Check class="me-2 h-3.5 w-3.5 {selectedValues.includes(opt.value) ? 'opacity-100' : 'opacity-0'}" />
    {#if renderOption}
      {@render renderOption(opt, selectedValues.includes(opt.value))}
    {:else}
      <span class="truncate">
        {#each splitHighlightSegments(opt.label, searchInputValue) as seg, sIdx (sIdx)}
          {#if seg.match}<mark class="svadmin-highlight-mark bg-primary/15 text-primary rounded-xs">{seg.text}</mark>{:else}{seg.text}{/if}
        {/each}
      </span>
    {/if}
  </Command.Item>
{/snippet}

{#snippet dropdownPanel()}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    bind:this={popupEl}
    role="presentation"
    data-size={resolvedSize}
    class={popupRect
      ? 'fixed z-[80] rounded-md border bg-popover shadow-lg'
      : 'absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-lg'}
    style={popupRect ? `top:${popupRect.top}px;left:${popupRect.left}px;width:${popupRect.width}px;` : undefined}
    onkeydown={handleMenuKeydown}
  >
    <Command.Root bind:ref={commandRoot} shouldFilter={false} class="flex flex-col overflow-hidden rounded-md bg-popover text-popover-foreground">
      {#if searchable}
        <div class="flex items-center border-b px-2">
          <Search class="me-1.5 h-3.5 w-3.5 shrink-0 opacity-50" />
          <Command.Input
            bind:ref={searchInput}
            bind:value={searchInputValue}
            oninput={handleSearchInput}
            aria-activedescendant={activeOptionId}
            placeholder={i18n.t('common.search')}
            class="flex h-9 w-full bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      {/if}
      <Command.List
        bind:ref={listElement}
        id={listboxId}
        role="listbox"
        tabindex={-1}
        aria-activedescendant={activeOptionId}
        aria-multiselectable={multiple || undefined}
        style={shouldVirtualize
          ? `height:${menuViewportHeight}px;max-height:${menuViewportHeight}px;overflow-y:auto;`
          : `max-height:${menuViewportHeight}px;`}
        onscroll={(event: Event) => {
          if (event.currentTarget instanceof HTMLElement) listScrollTop = event.currentTarget.scrollTop;
        }}
        class="overflow-y-auto px-1"
      >
        {#if select.isLoading}
          {#each Array(3) as _, _i (_i)}
            <div class="px-2 py-1.5"><Skeleton class="h-5 w-full" /></div>
          {/each}
        {:else if !invalidOptions}
          {#if !availableOptions.length && !canCreateCurrent}
            <Command.Empty class="py-4 text-center text-xs text-muted-foreground">
              {i18n.t('select.noResults')}
            </Command.Empty>
          {/if}
          {#if canCreateCurrent}
            <Command.Item
              value={`create:${searchInputValue.trim()}`}
              onSelect={() => void handleCreateCurrent()}
              class="relative box-border flex cursor-pointer select-none items-center gap-1.5 rounded-sm px-2 py-1.5 text-sm text-primary outline-none data-[selected]:bg-accent"
            >
              <Plus class="h-3.5 w-3.5 shrink-0" />
              <span>{i18n.t('common.create')} "{searchInputValue.trim()}"</span>
            </Command.Item>
          {/if}
          {#if shouldVirtualize}
            <div style={`height:${virtualTotalHeight}px;position:relative;`}>
              <div style={`position:absolute;top:${virtualStart * normalizedItemHeight}px;left:0;right:0;`}>
                {#each renderedVirtualRows as row, offset (row.kind === 'group' ? `grp:${virtualStart + offset}:${row.label}` : `${typeof row.opt.value}:${row.opt.value}`)}
                  {#if row.kind === 'group'}
                    <div role="presentation" style={`height:${normalizedItemHeight}px;`} class="flex items-center px-2 text-xs font-semibold text-muted-foreground">
                      {row.label}
                    </div>
                  {:else}
                    {@render optionRow(row.opt, row.optionIndex)}
                  {/if}
                {/each}
              </div>
            </div>
          {:else}
            {#each groupedRendered as grp, gIdx (grp.group ?? gIdx)}
              {#if grp.group}
                <Command.Group heading={grp.group}>
                  {#each grp.items as entry (`${typeof entry.opt.value}:${entry.opt.value}`)}
                    {@render optionRow(entry.opt, entry.index)}
                  {/each}
                </Command.Group>
              {:else}
                {#each grp.items as entry (`${typeof entry.opt.value}:${entry.opt.value}`)}
                  {@render optionRow(entry.opt, entry.index)}
                {/each}
              {/if}
            {/each}
          {/if}
        {/if}
      </Command.List>
    </Command.Root>
    {#if hasMore}
      <Button bind:ref={loadMoreButton} type="button" variant="ghost" size="sm"
        aria-disabled={select.isFetching} aria-busy={select.isFetching} onclick={loadMore}>
        {i18n.t('select.loadMore')}
      </Button>
    {/if}
  </div>
{/snippet}

<div
  class="relative"
  data-size={resolvedSize}
  data-variant={resolvedVariant}
  data-status={status}
  use:menuInteractions
  onfocusout={handleFocusOut}
  onkeydowncapture={handleVirtualNavigation}
>
  <div class="select-control">
  <Button
    bind:ref={triggerButton}
    variant="outline"
    type="button"
    data-size={resolvedSize}
    data-variant={resolvedVariant}
    data-status={status}
    class={status === 'error' ? 'w-full justify-between font-normal border-destructive' : status === 'warning' ? 'w-full justify-between font-normal border-warning' : 'w-full justify-between font-normal'}
    onclick={() => { if (open) closeMenu(); else open = true; }}
    {...buttonRestProps}
    onkeydown={handleTriggerKeydownWithHost}
    {disabled}
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-controls={open ? listboxId : undefined}
    aria-multiselectable={multiple || undefined}
    aria-busy={select.isFetching}
    aria-invalid={invalidOptions || status === 'error' || restProps['aria-invalid']}
  >
    {#if multiple && selectedValues.length > 0 && (maxTagCount !== undefined || renderTag !== undefined)}
      {@const visibleValues = maxTagCount !== undefined ? selectedValues.slice(0, maxTagCount) : selectedValues}
      <span class="flex flex-wrap items-center gap-1 min-w-0">
        {#each visibleValues as tagVal (tagVal)}
          {@const tagLabel = selectionOptions.get(tagVal)?.label ?? String(tagVal)}
          {#if renderTag}
            {@render renderTag({ value: tagVal, label: tagLabel, onClose: () => removeTagValue(tagVal) })}
          {:else}
            <Badge variant="secondary" class="h-5 gap-1 px-1.5 py-0 text-[11px] font-normal shrink-0">
              <span>{tagLabel}</span>
              {#if !disabled}
                <span
                  role="button"
                  tabindex="-1"
                  aria-label={`${i18n.t('common.delete')} ${tagLabel}`}
                  class="inline-flex items-center hover:text-destructive cursor-pointer"
                  onclick={(e) => { e.stopPropagation(); removeTagValue(tagVal); }}
                  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); removeTagValue(tagVal); } }}
                >
                  <X class="h-2.5 w-2.5" />
                </span>
              {/if}
            </Badge>
          {/if}
        {/each}
        {#if maxTagCount !== undefined && selectedValues.length > maxTagCount}
          <Badge variant="outline" class="h-5 px-1.5 py-0 text-[11px] font-normal shrink-0" title={selectedLabels.slice(maxTagCount).join(', ')}>
            +{selectedValues.length - maxTagCount}
          </Badge>
        {/if}
      </span>
    {:else if selectedLabel}
      <span class="truncate">{selectedLabel}</span>
    {:else}
      <span class="text-muted-foreground">{placeholder ?? i18n.t('field.selectPlaceholder')}</span>
    {/if}
    <ChevronsUpDown class="ms-auto h-4 w-4 shrink-0 opacity-50" />
  </Button>
  {#if allowClear && selectedValues.length}
    <Button type="button" variant="ghost" size="icon-sm" {disabled}
      title={i18n.t('common.clear')} aria-label={i18n.t('common.clear')} onclick={handleClear}>
      <X class="h-3 w-3" />
    </Button>
  {/if}
  </div>
  {#if invalidOptions}
    <div role="alert" class="select-error">
      <span>{i18n.t('select.loadFailed')}</span>
      <Button type="button" variant="ghost" size="icon-sm" disabled={disabled || select.isFetching}
        title={i18n.t('common.retry')} aria-label={i18n.t('common.retry')} onclick={() => select.refetch()}>
        <RotateCw class="h-3 w-3" />
      </Button>
    </div>
  {/if}

  {#if open && !disabled}
    {#if portal && popupRect}
      <PopupPortal kind="popover">
        {@render dropdownPanel()}
      </PopupPortal>
    {:else}
      {@render dropdownPanel()}
    {/if}
  {/if}
</div>

<style>
  .select-control, .select-error {
    display: flex;
    align-items: center;
    gap: 4px;
    min-inline-size: 0;
  }
  .select-control > :global(button[data-slot='button']:first-child) {
    flex: 1 1 auto;
    min-inline-size: 0;
  }
  .select-error {
    color: var(--destructive);
    font-size: 0.875rem;
  }
</style>
