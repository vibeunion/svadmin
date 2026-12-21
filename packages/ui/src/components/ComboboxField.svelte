<script module lang="ts">
  /* eslint-disable no-import-assign */
  export type { ComboboxFieldProps, ComboboxOption } from './combobox-field-helpers.js';
</script>

<script lang="ts">
  /* eslint-disable svelte/no-unused-svelte-ignore */
  import { useTranslation } from '@svadmin/core/i18n';
  import { captureAdminContext, captureAuthSession, useResourceContract, useSelect } from '@svadmin/core';
  import { onDestroy, untrack } from 'svelte';
  import { Button } from './ui/button/index.js';
  import { Command } from './ui/command/index.js';
  import { Badge } from './ui/badge/index.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import PopupPortal from './ui/popup-portal.svelte';
  import { useComponentConfig, type ControlVariant } from './component-config.js';
  import {
    buildComboboxUseSelectOptions,
    canCreateComboboxCurrent,
    computeComboboxRevealScrollTop,
    computeComboboxVirtualWindow,
    createComboboxMenuInteractions,
    createStaticComboboxSelectStub,
    evaluateComboboxSearchFilters,
    evaluateComboboxVirtualKeydown,
    isComboboxButtonKeydown,
    normalizeComboboxMetrics,
    observeComboboxPopupRect,
    pickComboboxButtonRestProps,
    resolveComboboxAvailableOptions,
    resolveComboboxSelectionOptions,
    resolveComboboxSize,
    sameComboboxSourceScope,
    type ComboboxFieldProps,
    type ComboboxOption,
  } from './combobox-field-helpers.js';
  import { ChevronsUpDown, Check, X, Search, RotateCw, Plus } from '@lucide/svelte';
  import {
    computeResponsiveVisibleTagCount,
    observeContainerInlineWidth,
  } from '../responsive-tag-collapse.js';
  import { parseBatchPastedSelectTokens } from './select-utils.js';
  import { splitHighlightSegments } from './text-highlight.js';

  const i18n = useTranslation();
  let rawProps: ComboboxFieldProps & { class?: string | undefined } = $props();

  const resource = $derived(rawProps.resource ?? '');
  const staticOptionsProp = $derived(rawProps.options);
  const value = $derived(rawProps.value ?? null);
  const onchange = $derived(rawProps.onchange);
  const optionLabel = $derived(rawProps.optionLabel ?? 'title');
  const optionValue = $derived(rawProps.optionValue ?? 'id');
  const placeholder = $derived(rawProps.placeholder);
  const searchable = $derived(rawProps.searchable ?? true);
  const multiple = $derived(rawProps.multiple ?? false);
  const maxTagCount = $derived(rawProps.maxTagCount);
  const allowCreate = $derived(rawProps.allowCreate ?? false);
  const allowClear = $derived(rawProps.allowClear ?? true);
  const status = $derived(rawProps.status ?? 'normal');
  const portal = $derived(rawProps.portal ?? true);
  const renderOption = $derived(rawProps.renderOption);
  const renderTag = $derived(rawProps.renderTag);
  const disabled = $derived(Boolean(rawProps.disabled));
  const buttonRestProps = $derived(pickComboboxButtonRestProps(rawProps));

  const config = useComponentConfig();
  const selectDefaults = $derived(config.componentDefaults['Select'] ?? {});
  const resolvedSize = $derived(
    resolveComboboxSize(rawProps.size ?? selectDefaults.size, config.componentSize, config.density),
  );
  const resolvedVariant = $derived<ControlVariant | undefined>(
    rawProps.variant ?? (selectDefaults.variant as ControlVariant | undefined) ?? config.variant,
  );
  let open = $state(false);
  let searchInputValue = $state('');
  let page = $state(1);
  let appliedSearch = $state('');
  let triggerButton = $state<HTMLButtonElement | HTMLAnchorElement | null>(null);
  let searchInput = $state<HTMLInputElement | null>(null);
  let commandRoot = $state<HTMLElement | null>(null);
  let listElement = $state<HTMLElement | null>(null);
  let popupEl = $state<HTMLElement | null>(null);
  let popupRect = $state<{ top: number; left: number; width?: number | undefined; minWidth?: number | undefined } | null>(null);
  let listScrollTop = $state(0);
  let activeIndex = $state(-1);
  let triggerInlineWidthPx = $state(0);
  let loadMoreButton = $state<HTMLButtonElement | HTMLAnchorElement | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => clearTimeout(timer));

  const metrics = $derived(
    normalizeComboboxMetrics(rawProps.fetchSize ?? 50, rawProps.itemHeight ?? 36, rawProps.viewportHeight ?? 280),
  );
  const normalizedFetchSize = $derived(metrics.normalizedFetchSize);
  const normalizedItemHeight = $derived(metrics.normalizedItemHeight);
  const menuViewportHeight = $derived(metrics.menuViewportHeight);

  const staticMode = untrack(() => !(rawProps.resource ?? '') && rawProps.options !== undefined);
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
    optionLabel,
    optionValue,
    onSearch: rawProps.onSearch,
    searchable,
    normalizedFetchSize,
    requestTimeout: String(rawProps.requestTimeout),
  });
  type Option = ComboboxOption;
  let loaded = $state.raw<{ scope: typeof sourceScope; search: string; options: Option[] }>();
  let observedSourceScope = untrack(() => sourceScope);
  const searchFilters = $derived(
    evaluateComboboxSearchFilters({ appliedSearch, optionLabel, searchable, onSearch: rawProps.onSearch }),
  );
  const select = staticMode
    ? createStaticComboboxSelectStub()
    : useSelect(
        buildComboboxUseSelectOptions({
          getBinding: () => binding,
          getOptionLabel: () => optionLabel,
          getOptionValue: () => optionValue,
          getFetchSize: () => normalizedFetchSize,
          getRequestTimeout: () => rawProps.requestTimeout,
          getPage: () => page,
          getValue: () => value,
          getSearchFilters: () => searchFilters,
        }),
      );
  onDestroy(() => select.cancel());

  $effect.pre(() => {
    if (staticMode) return;
    const nextScope = sourceScope;
    const previousScope = untrack(() => observedSourceScope);
    if (sameComboboxSourceScope(previousScope, nextScope)) return;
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
      page > 1 && previous && sameComboboxSourceScope(previous.scope, scope) && previous.search === search
        ? previous.options.map((option) => [option.value, option])
        : [],
    );
    for (const option of data.options) options.set(option.value, option);
    loaded = { scope, search, options: [...options.values()] };
  });

  const selectedValues = $derived(Array.isArray(value) ? value : value === null || value === undefined ? [] : [value]);
  let createdStaticOptions = $state<Option[]>([]);
  const availableOptions = $derived(
    resolveComboboxAvailableOptions({
      staticMode,
      searchInputValue,
      staticOptionsProp,
      createdStaticOptions,
      isError: select.isError,
      invalidFilters: searchFilters.invalid,
      loaded,
      sourceScope,
      appliedSearch,
      selectOptions: select.options,
    }),
  );
  const totalOptions = $derived(
    staticMode ? availableOptions.length : (select.query.data?.total ?? availableOptions.length),
  );
  const vw = $derived(
    computeComboboxVirtualWindow({
      virtualized: rawProps.virtualized ?? true,
      availableOptions,
      normalizedItemHeight,
      menuViewportHeight,
      listScrollTop,
      activeIndex,
      optionId,
    }),
  );
  const shouldVirtualize = $derived(vw.shouldVirtualize);
  const virtualTotalHeight = $derived(vw.virtualTotalHeight);
  const clampedListScrollTop = $derived(vw.clampedListScrollTop);
  const virtualStart = $derived(vw.virtualStart);
  const virtualEnd = $derived(vw.virtualEnd);
  const renderedVirtualRows = $derived(vw.renderedVirtualRows);
  const groupedRendered = $derived(vw.groupedRendered);
  const activeVirtualRowIndex = $derived(vw.activeVirtualRowIndex);
  const activeOptionId = $derived(vw.activeOptionId);
  const canCreateCurrent = $derived(canCreateComboboxCurrent(allowCreate, searchInputValue, availableOptions));
  const hasMore = $derived(
    !staticMode &&
      (totalOptions > page * normalizedFetchSize || (select.query.isFetching && page > 1)) &&
      !select.isError &&
      !searchFilters.invalid &&
      searchInputValue === appliedSearch,
  );
  const invalidOptions = $derived(!staticMode && (select.isError || searchFilters.invalid));
  const selectionOptions = $derived(
    resolveComboboxSelectionOptions({
      staticMode,
      staticOptionsProp,
      createdStaticOptions,
      defaultValueIsError: select.defaultValueQuery.isError,
      loaded,
      sourceScope,
      selectOptions: select.options,
    }),
  );
  const selectedLabels = $derived(selectedValues.flatMap((sv) => { const o = selectionOptions.get(sv); return o ? [o.label] : []; }));
  const selectedLabel = $derived(selectedLabels.join(', '));

  $effect.pre(() => { if (disabled) closeMenu(); });
  $effect(() => { if (open && !disabled) (searchable ? searchInput : commandRoot)?.focus(); });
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
    if (shouldVirtualize && activeIndex >= 0 && (activeVirtualRowIndex < virtualStart || activeVirtualRowIndex >= virtualEnd)) {
      activeIndex = -1;
    }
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
    if (!target || (active !== document.body && active !== document.documentElement && !commandRoot?.contains(active))) return;
    target.focus();
  }

  function handleSelect(optValue: string | number) {
    if (disabled || invalidOptions || (!staticMode && (select.isFetching || searchInputValue !== appliedSearch))) return;
    if (multiple) {
      onchange?.(
        selectedValues.includes(optValue)
          ? selectedValues.filter((selectedValue) => selectedValue !== optValue)
          : [...selectedValues, optValue],
      );
      retainMultiSelectFocus();
      return;
    }
    closeMenu(true);
    onchange?.(optValue === value ? null : optValue);
  }

  async function handleCreateCurrent() {
    const candidate = searchInputValue.trim();
    if (!candidate || disabled || !allowCreate) return;
    if (staticMode) createdStaticOptions = [...createdStaticOptions, { value: candidate, label: candidate }];
    await rawProps.onCreate?.(candidate);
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
      if (!open || searchInputValue !== v || !sameComboboxSourceScope(scope, sourceScope) || disabled) return;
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
    if (!disabled && !select.isFetching && hasMore) page += 1;
  }

  function handleTriggerKeydownWithHost(event: KeyboardEvent): void {
    if (isComboboxButtonKeydown(event)) rawProps.onkeydown?.(event);
    if (event.defaultPrevented || disabled || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (open) (searchable ? searchInput : commandRoot)?.focus();
      else open = true;
    }
  }

  function handleMenuKeydown(event: KeyboardEvent): void {
    if (!open || event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    closeMenu(true);
  }

  const menuInteractions = createComboboxMenuInteractions({
    isOpen: () => open,
    getPopupEl: () => popupEl,
    onClose: () => closeMenu(),
    onKeydown: handleMenuKeydown,
  });

  function revealActive(): void {
    if (!shouldVirtualize || activeIndex < 0) return;
    const rowIdx = activeVirtualRowIndex >= 0 ? activeVirtualRowIndex : activeIndex;
    listScrollTop = computeComboboxRevealScrollTop(rowIdx, normalizedItemHeight, clampedListScrollTop, menuViewportHeight);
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

  function handleVirtualNavigation(event: KeyboardEvent): void {
    const action = evaluateComboboxVirtualKeydown({
      event, open, disabled, shouldVirtualize, searchInput, commandRoot, availableOptions, activeIndex,
    });
    if (!action) return;
    if (action.type === 'delta') moveActive(action.delta);
    else if (action.type === 'index') {
      activeIndex = action.index;
      revealActive();
    } else handleSelect(action.value);
  }

  function handleFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget instanceof HTMLElement && !event.currentTarget.contains(next) && !popupEl?.contains(next)) {
      closeMenu();
    }
  }

  function removeTagValue(targetValue: string | number): void {
    if (!disabled && multiple) onchange?.(selectedValues.filter((entry) => entry !== targetValue));
  }

  async function handleBatchPaste(event: ClipboardEvent): Promise<void> {
    if (disabled || rawProps.splitOnPaste === false) return;
    if (!multiple && (!rawProps.tokenSeparators || rawProps.tokenSeparators.length === 0)) return;
    const text = event.clipboardData?.getData('text/plain') ?? '';
    if (!text) return;
    const res = parseBatchPastedSelectTokens({
      rawText: text,
      separators: rawProps.tokenSeparators,
      existingOptions: [...selectionOptions.values(), ...availableOptions],
      selectedValues,
      isMultiple: multiple,
      allowCreate,
    });
    if (!res || (res.matchedValues.length === 0 && res.added.length === 0)) return;
    event.preventDefault();
    event.stopPropagation();
    if (res.added.length > 0) {
      if (staticMode) createdStaticOptions = [...createdStaticOptions, ...res.added.map((a) => ({ value: a.value, label: a.label }))];
      for (const added of res.added) await rawProps.onCreate?.(String(added.value));
    }
    if (multiple) onchange?.(res.nextSelected);
    else if (res.singleValue !== undefined) onchange?.(res.singleValue);
    rawProps.onBatchPaste?.({
      matchedValues: res.matchedValues,
      addedValues: res.added.map((a) => String(a.value)),
      unmatchedTokens: res.unmatched,
    });
  }

  $effect(() => {
    void popupEl;
    if (!open || !portal || !triggerButton || typeof window === 'undefined') {
      popupRect = null;
      return;
    }
    return observeComboboxPopupRect(
      triggerButton,
      (nextRect) => {
        popupRect = nextRect;
      },
      { getPopup: () => popupEl, autoAlignPopupWidth: rawProps.autoAlignPopupWidth },
    );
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
    style={popupRect ? `top:${popupRect.top}px;left:${popupRect.left}px;${popupRect.width !== undefined ? `width:${popupRect.width}px;` : ''}${popupRect.minWidth !== undefined ? `min-width:${popupRect.minWidth}px;` : ''}` : undefined}
    onkeydown={handleMenuKeydown}
    onpaste={(e) => void handleBatchPaste(e)}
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
    {#if rawProps.footer}
      <div data-combobox-footer class="border-t border-border px-2 py-1.5">{@render rawProps.footer()}</div>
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
  onpaste={(e) => void handleBatchPaste(e)}
>
  <div class="select-control" use:observeContainerInlineWidth={(w) => { triggerInlineWidthPx = w; }}>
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
    aria-invalid={invalidOptions || status === 'error' || buttonRestProps['aria-invalid']}
  >
    {#if multiple && selectedValues.length > 0 && (maxTagCount !== undefined || renderTag !== undefined)}
      {@const resolvedLimit = maxTagCount === 'responsive' ? computeResponsiveVisibleTagCount(triggerInlineWidthPx, selectedLabels, { reservedTrailingPx: 56 }).visibleCount : maxTagCount}
      {@const visibleValues = resolvedLimit !== undefined ? selectedValues.slice(0, resolvedLimit) : selectedValues}
      <span class="flex flex-wrap items-center gap-1 min-w-0" data-responsive-tags={maxTagCount === 'responsive' ? 'true' : undefined}>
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
        {#if resolvedLimit !== undefined && selectedValues.length > resolvedLimit}
          <Badge variant="outline" class="h-5 px-1.5 py-0 text-[11px] font-normal shrink-0" title={selectedLabels.slice(resolvedLimit).join(', ')}>
            +{selectedValues.length - resolvedLimit}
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
