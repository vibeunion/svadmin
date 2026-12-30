<script module lang="ts">
  /* eslint-disable no-import-assign */
  export type { RichSelectProps, RichSelectValue, SelectLabeledValue } from './rich-select-helpers.js';
</script>

<script lang="ts">
  import { svadminComponentTokenClasses } from '../recipes.js';
  import { onDestroy, untrack } from 'svelte';
  import { Check, ChevronDown, Loader2, Plus, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Popover from './ui/popover/index.js';
  import { useComponentConfig, useRenderEmpty, type ControlVariant } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { joinInlineStyles, resolveSemanticAnatomy } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';
  import SearchHighlightLabel from './SearchHighlightLabel.svelte';
  import {
    buildComboboxVirtualRows,
    groupSelectOptions,
    measureSelectResponsiveTagFit,
    normalizeSelectOptions,
    parseBatchPastedSelectTokens,
    shouldTriggerPickerLoadMore,
    splitSelectTokenInput,
    type SelectOptionItem,
  } from './select-utils.js';
  import {
    buildRichSelectOptionLabelMap,
    canCreateRichSelectQuery,
    computeRichSelectActiveScrollTop,
    computeRichSelectVirtualWindow,
    evaluateRichSelectTriggerKeydown,
    filterRichSelectOptions,
    formatRichSelectEmitValue,
    resolveRichSelectSize,
    reorderSelectedTagValues,
    toRichSelectScalarArray,
    type RichSelectProps,
    type RichSelectValue,
  } from './rich-select-helpers.js';

  let {
    value = $bindable(),
    open: openProp = $bindable<boolean | undefined>(undefined),
    class: className = '',
    ...p
  }: RichSelectProps = $props();

  const id = $derived(p.id);
  const rawOptions = $derived(p.options ?? []);
  const fieldNames = $derived(p.fieldNames);
  const mode = $derived(p.mode);
  const multiple = $derived(p.multiple ?? false);
  const maxCount = $derived(p.maxCount);
  const maxTagCount = $derived(p.maxTagCount);
  const maxTagPlaceholder = $derived(p.maxTagPlaceholder);
  const tokenSeparators = $derived(p.tokenSeparators);
  const labelInValue = $derived(p.labelInValue ?? false);
  const optionLabelProp = $derived(p.optionLabelProp);
  const fallbackLabels = $derived(p.fallbackLabels);
  const resolveMissingLabels = $derived(p.resolveMissingLabels);
  const popupMatchSelectWidth = $derived(p.popupMatchSelectWidth ?? true);
  const dragToSort = $derived(p.dragToSort ?? false);
  const saveOnBlur = $derived(p.saveOnBlur ?? false);
  const showArrow = $derived(p.showArrow ?? true);
  const prefix = $derived(p.prefix);
  const suffixIcon = $derived(p.suffixIcon);
  const allowClear = $derived(p.allowClear ?? false);
  const loading = $derived(p.loading ?? false);
  const hasMore = $derived(p.hasMore ?? false);
  const loadingMore = $derived(p.loadingMore ?? false);
  const loadMoreThreshold = $derived(p.loadMoreThreshold ?? 32);
  const onLoadMore = $derived(p.onLoadMore);
  const status = $derived(p.status ?? (p.invalid ? 'error' : 'normal'));
  const placeholder = $derived(p.placeholder);
  const emptyText = $derived(p.emptyText);
  const notFoundContent = $derived(p.notFoundContent);
  const ariaLabel = $derived(p.ariaLabel);
  const header = $derived(p.header);
  const footer = $derived(p.footer);
  const dropdownRender = $derived(p.dropdownRender);
  const renderOption = $derived(p.renderOption);
  const renderTag = $derived(p.renderTag);

  const i18n = useTranslation();
  const config = useComponentConfig();
  const renderEmpty = useRenderEmpty();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(p.disabled ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const selectDefaults = $derived(config.componentDefaults['Select'] ?? {});
  const resolvedSize = $derived(
    resolveRichSelectSize(p.size ?? formCtx?.size() ?? selectDefaults.size, config.componentSize, config.density),
  );
  const resolvedVariant = $derived<ControlVariant | undefined>(
    p.variant ?? (selectDefaults.variant as ControlVariant | undefined) ?? config.variant,
  );
  const isMultiple = $derived(multiple || mode === 'multiple' || mode === 'tags');
  const resolvedEmptyText = $derived(notFoundContent ?? emptyText);
  const effectiveAllowCreate = $derived((p.allowCreate ?? false) || mode === 'tags');
  const effectiveShowSearch = $derived((p.showSearch ?? false) || mode === 'tags' || effectiveAllowCreate);

  let internalValue = $state<RichSelectValue>(
    untrack(() => p.defaultValue ?? ((p.multiple ?? false) || p.mode === 'multiple' || p.mode === 'tags' ? [] : null)),
  );
  let internalOpen = $state(untrack(() => p.defaultOpen ?? false));
  const isControlledOpen = $derived(openProp !== undefined);
  const open = $derived(openProp !== undefined ? openProp : internalOpen);
  let query = $state('');
  let activeIndex = $state(0);
  let createdItems = $state<SelectOptionItem[]>([]);
  let listScrollTop = $state(0);
  let listboxEl = $state<HTMLDivElement | null>(null);
  let tagContainerEl = $state<HTMLDivElement | null>(null);
  let inlineSearchEl = $state<HTMLInputElement | null>(null);
  let responsiveTagCount = $state<number | undefined>(undefined);
  let draggedTagIndex = $state<number | null>(null);
  const tagWidthCache = new Map<string | number, number>();
  const uid = $props.id();
  const listboxId = `svadmin-rich-select-list-${uid}`;
  const createOptionId = `${uid}-create-option`;
  const optionId = (index: number) => `${uid}-option-${index}`;

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Select',
      props: {
        mode,
        multiple: isMultiple,
        size: resolvedSize,
        variant: resolvedVariant,
        status,
        open,
        disabled,
        loading,
        hasMore,
        loadingMore,
      },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames: p.classNames,
      styles: p.styles,
    }),
  );

  function setOpen(next: boolean): void {
    if (!isControlledOpen) internalOpen = next;
    if (!next) query = '';
    p.onOpenChange?.(next);
    p.onDropdownVisibleChange?.(next);
  }

  const currentValue = $derived(value !== undefined ? value : internalValue);
  const selectedArray = $derived(toRichSelectScalarArray(currentValue));
  const normalizedOptions = $derived([...normalizeSelectOptions(rawOptions, fieldNames), ...createdItems]);
  const filteredOptions = $derived(
    filterRichSelectOptions({
      normalizedOptions,
      effectiveShowSearch,
      filterOption: p.filterOption ?? true,
      query,
      optionFilterProp: p.optionFilterProp,
    }),
  );

  const useVirtual = $derived(
    p.virtual !== false && (Boolean(p.virtual || (p.virtualList ?? false)) || normalizedOptions.length > 200),
  );
  const VIRTUAL_ITEM_H = $derived(Math.max(20, p.virtualItemHeight ?? p.itemHeight ?? 36));
  const VIRTUAL_VISIBLE = 12;
  const virtualRows = $derived(buildComboboxVirtualRows(filteredOptions));
  const virtualWindow = $derived(
    computeRichSelectVirtualWindow(virtualRows, listScrollTop, VIRTUAL_ITEM_H, VIRTUAL_VISIBLE),
  );
  const effectiveMaxTagCount = $derived<number | undefined>(
    maxTagCount === 'responsive' ? responsiveTagCount : maxTagCount,
  );

  function measureResponsiveTags(): void {
    responsiveTagCount =
      maxTagCount === 'responsive' && isMultiple
        ? measureSelectResponsiveTagFit(tagContainerEl, selectedArray, tagWidthCache, effectiveShowSearch ? 72 : 44)
        : undefined;
  }

  $effect(() => {
    void [maxTagCount, isMultiple, selectedArray.length, tagContainerEl];
    if (maxTagCount !== 'responsive') {
      responsiveTagCount = undefined;
      return;
    }
    measureResponsiveTags();
    if (!tagContainerEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measureResponsiveTags());
    ro.observe(tagContainerEl);
    return () => ro.disconnect();
  });

  const grouped = $derived(groupSelectOptions(filteredOptions));
  let labelCache = new Map<string | number, string>();
  let labelCacheVersion = $state(0);
  let resolvedLabels = $state<Record<string, string>>({});
  let labelResolverMounted = true;
  const requestedMissingLabels = new Set<string>();
  let observedLabelResolver = untrack(() => resolveMissingLabels);
  onDestroy(() => { labelResolverMounted = false; });
  $effect(() => {
    const next = buildRichSelectOptionLabelMap(normalizedOptions, optionLabelProp);
    let changed = false;
    for (const [key, label] of next) {
      if (labelCache.get(key) !== label) {
        labelCache.set(key, label);
        changed = true;
      }
    }
    if (changed) labelCacheVersion += 1;
  });
  const optionLabelMap = $derived.by(() => {
    void labelCacheVersion;
    const map = new Map<string | number, string>();
    for (const [key, label] of Object.entries(fallbackLabels ?? {})) {
      map.set(key, label);
      if (/^-?\d+$/u.test(key)) map.set(Number(key), label);
    }
    for (const [key, label] of labelCache) map.set(key, label);
    for (const [key, label] of buildRichSelectOptionLabelMap(normalizedOptions, optionLabelProp)) map.set(key, label);
    for (const [key, label] of Object.entries(resolvedLabels)) {
      map.set(key, label);
      if (/^-?\d+$/u.test(key)) map.set(Number(key), label);
    }
    return map;
  });
  $effect(() => {
    const resolver = resolveMissingLabels;
    if (resolver !== observedLabelResolver) {
      observedLabelResolver = resolver;
      requestedMissingLabels.clear();
      resolvedLabels = {};
    }
    if (!resolver) return;
    const map = optionLabelMap;
    const missing = selectedArray
      .map((value) => String(value))
      .filter((value) => !map.has(value) && !map.has(Number(value)) && !requestedMissingLabels.has(value));
    if (missing.length === 0) return;
    for (const value of missing) requestedMissingLabels.add(value);
    void Promise.resolve(resolver(missing)).then((resolved) => {
      if (!labelResolverMounted || !resolved || typeof resolved !== 'object') return;
      resolvedLabels = { ...resolvedLabels, ...resolved };
    }).catch(() => {
      // 标签补全失败时保留原始值回退，不阻断后续选项分页加载。
    });
  });
  const canCreateQuery = $derived(canCreateRichSelectQuery(effectiveAllowCreate, query, normalizedOptions));
  const activeDescendantId = $derived.by(() => {
    if (!open) return undefined;
    if (canCreateQuery && (activeIndex === -1 || filteredOptions.length === 0)) return createOptionId;
    return activeIndex >= 0 && activeIndex < filteredOptions.length ? optionId(activeIndex) : undefined;
  });

  function scrollActiveIntoView(): void {
    if (!useVirtual || activeIndex < 0) return;
    const next = computeRichSelectActiveScrollTop(virtualRows, activeIndex, VIRTUAL_ITEM_H, VIRTUAL_VISIBLE, listScrollTop);
    if (next === null) return;
    listScrollTop = next;
    if (listboxEl) listboxEl.scrollTop = listScrollTop;
  }

  function commitValue(next: string | number | null | (string | number)[]): void {
    const formatted = formatRichSelectEmitValue(next, labelInValue, optionLabelMap);
    if (value !== undefined) value = formatted;
    else internalValue = formatted;
    p.onchange?.(formatted);
    p.onChange?.(formatted);
  }

  function handleTokenQueryInput(rawVal: string): void {
    query = rawVal;
    if ((effectiveAllowCreate || isMultiple) && tokenSeparators && tokenSeparators.length > 0 && rawVal) {
      const pasteRes = parseBatchPastedSelectTokens({
        rawText: rawVal,
        separators: tokenSeparators,
        existingOptions: normalizedOptions,
        selectedValues: selectedArray,
        isMultiple,
        allowCreate: effectiveAllowCreate,
        maxCount,
      });
      if (pasteRes && (pasteRes.matchedValues.length > 0 || pasteRes.added.length > 0)) {
        for (const item of pasteRes.added) p.onCreate?.(String(item.value));
        if (pasteRes.added.length > 0) createdItems = [...createdItems, ...pasteRes.added];
        if (isMultiple) commitValue(pasteRes.nextSelected);
        else if (pasteRes.singleValue !== undefined) commitValue(pasteRes.singleValue);
        query = '';
        return;
      }
    }
    if (effectiveAllowCreate && tokenSeparators && tokenSeparators.length > 0 && rawVal) {
      const splitRes = splitSelectTokenInput(rawVal, tokenSeparators, normalizedOptions, selectedArray, isMultiple, maxCount);
      if (splitRes) {
        for (const item of splitRes.added) p.onCreate?.(String(item.value));
        if (splitRes.added.length > 0) createdItems = [...createdItems, ...splitRes.added];
        if (isMultiple) commitValue(splitRes.nextSelected);
        else if (splitRes.singleValue) commitValue(splitRes.singleValue);
        query = '';
        return;
      }
    }
    p.onsearch?.(rawVal);
    p.onSearch?.(rawVal);
    activeIndex = canCreateRichSelectQuery(effectiveAllowCreate, rawVal, normalizedOptions) ? -1 : 0;
    listScrollTop = 0;
  }

  function handleBatchPaste(event: ClipboardEvent): void {
    if (disabled || p.splitOnPaste === false) return;
    if (!isMultiple && (!tokenSeparators || tokenSeparators.length === 0)) return;
    const text = event.clipboardData?.getData('text/plain') ?? '';
    if (!text) return;
    const res = parseBatchPastedSelectTokens({
      rawText: text,
      separators: tokenSeparators,
      existingOptions: normalizedOptions,
      selectedValues: selectedArray,
      isMultiple,
      allowCreate: effectiveAllowCreate,
      maxCount,
    });
    if (!res || (res.matchedValues.length === 0 && res.added.length === 0)) return;
    event.preventDefault();
    event.stopPropagation();
    for (const item of res.added) p.onCreate?.(String(item.value));
    if (res.added.length > 0) createdItems = [...createdItems, ...res.added];
    if (isMultiple) commitValue(res.nextSelected);
    else if (res.singleValue !== undefined) commitValue(res.singleValue);
    query = '';
    p.onBatchPaste?.({
      matchedValues: res.matchedValues,
      addedValues: res.added.map((a) => String(a.value)),
      unmatchedTokens: res.unmatched,
    });
  }

  function selectOption(opt: SelectOptionItem): void {
    if (disabled || opt.disabled) return;
    if (isMultiple) {
      const exists = selectedArray.includes(opt.value);
      if (!exists && maxCount !== undefined && selectedArray.length >= maxCount) return;
      commitValue(exists ? selectedArray.filter((v) => v !== opt.value) : [...selectedArray, opt.value]);
      return;
    }
    commitValue(opt.value);
    setOpen(false);
  }

  function removeTag(target: string | number): void {
    if (!disabled) commitValue(isMultiple ? selectedArray.filter((v) => v !== target) : null);
  }

  function handleClear(event: MouseEvent): void {
    event.stopPropagation();
    if (disabled) return;
    commitValue(isMultiple ? [] : null);
    p.onclear?.();
    query = '';
  }

  function createCurrent(): void {
    const trimmed = query.trim();
    if (!trimmed || !canCreateQuery) return;
    createdItems = [...createdItems, { value: trimmed, label: trimmed }];
    p.onCreate?.(trimmed);
    if (isMultiple) {
      commitValue([...selectedArray, trimmed]);
      query = '';
      activeIndex = 0;
    } else {
      commitValue(trimmed);
      setOpen(false);
    }
  }

  function handleInlineSearchBlur(): void {
    if (!saveOnBlur || disabled) return;
    const trimmed = query.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    const matched = normalizedOptions.find(
      (opt) => !opt.disabled && (opt.label.toLowerCase() === lower || String(opt.value).toLowerCase() === lower),
    );
    if (matched) {
      if (isMultiple) {
        if (!selectedArray.includes(matched.value) && (maxCount === undefined || selectedArray.length < maxCount)) {
          commitValue([...selectedArray, matched.value]);
        }
      } else {
        commitValue(matched.value);
      }
      query = '';
      return;
    }
    if (canCreateQuery) {
      if (isMultiple && maxCount !== undefined && selectedArray.length >= maxCount) return;
      createCurrent();
    }
  }

  function handleListboxScroll(e: Event): void {
    const el = e.currentTarget as HTMLElement;
    if (useVirtual) listScrollTop = el.scrollTop;
    p.onPopupScroll?.(e);
    if (hasMore && !loadingMore && !loading && onLoadMore && shouldTriggerPickerLoadMore(el, loadMoreThreshold)) {
      onLoadMore();
    }
  }

  function handleTriggerKeydown(event: KeyboardEvent): void {
    const action = evaluateRichSelectTriggerKeydown({
      event,
      disabled,
      open,
      canCreateQuery,
      filteredLength: filteredOptions.length,
      activeIndex,
      isMultiple,
      query,
      selectedArray,
    });
    if (!action) return;
    if (action.type === 'open') {
      setOpen(true);
      activeIndex = action.nextIndex;
    } else if (action.type === 'move') {
      activeIndex = action.nextIndex;
      scrollActiveIntoView();
    } else if (action.type === 'create') createCurrent();
    else if (action.type === 'select') {
      const activeOption = filteredOptions[action.index];
      if (activeOption) selectOption(activeOption);
    } else if (action.type === 'close') setOpen(false);
    else if (action.type === 'remove-last') removeTag(action.value);
  }

  const canClearSelect = $derived(Boolean(allowClear && selectedArray.length > 0 && !disabled && !loading));
</script>

{#snippet listboxContent()}
  {#if header}
    <div class={cn('border-b border-border px-3 py-1.5 mb-1', anatomy.classes.header)} style={anatomy.styles.header} data-select-header>{@render header()}</div>
  {/if}
  <div
    bind:this={listboxEl}
    id={listboxId}
    role="listbox"
    aria-multiselectable={isMultiple || undefined}
    data-virtual={useVirtual ? 'true' : undefined}
    data-has-more={hasMore ? 'true' : undefined}
    class={cn('max-h-64 overflow-y-auto', anatomy.classes.listbox)}
    style={anatomy.styles.listbox}
    onscroll={handleListboxScroll}
  >
    {#if canCreateQuery}
      {@const isCreateActive = activeIndex === -1 || filteredOptions.length === 0}
      <button
        id={createOptionId}
        type="button"
        role="option"
        aria-selected={false}
        data-active={isCreateActive ? 'true' : undefined}
        class={cn(
          'flex h-9 w-full items-center gap-1.5 rounded-none px-3 text-start text-sm text-primary hover:bg-[var(--svadmin-fill-2)] cursor-pointer',
          isCreateActive && 'bg-[var(--svadmin-fill-2)]',
        )}
        onclick={createCurrent}
      >
        <Plus class="size-3.5" />
        <span>{i18n.t('common.create')} "{query.trim()}"</span>
      </button>
    {/if}
    {#if loading && filteredOptions.length === 0}
      <div class="py-4 text-center text-xs text-muted-foreground">{i18n.t('common.loading')}</div>
    {:else if filteredOptions.length === 0 && !canCreateQuery}
      {#if renderEmpty && emptyText === undefined && notFoundContent === undefined}
        <div class="py-4 text-center text-xs text-muted-foreground">{@render renderEmpty()}</div>
      {:else}
        <div class="py-4 text-center text-xs text-muted-foreground">{resolvedEmptyText ?? i18n.t('common.noData')}</div>
      {/if}
    {:else if useVirtual}
      <div style={`padding-top:${virtualWindow.topPad}px;padding-bottom:${virtualWindow.bottomPad}px;`}>
        {#each virtualWindow.rows as row, rIdx (row.kind === 'group' ? `grp:${row.label}:${virtualWindow.start + rIdx}` : `${typeof row.opt.value}:${row.opt.value}`)}
          {#if row.kind === 'group'}
            <div class="px-3 py-1 text-xs font-medium text-muted-foreground" role="presentation">{row.label}</div>
          {:else}
            {@const opt = row.opt}
            {@const isSelected = selectedArray.includes(opt.value)}
            {@const isActive = activeIndex === row.optionIndex}
            <button
              id={optionId(row.optionIndex)}
              type="button"
              role="option"
              aria-selected={isSelected}
              data-active={isActive ? 'true' : undefined}
              disabled={opt.disabled}
              class={cn(
                svadminComponentTokenClasses.richSelectOption, 'svadmin-rich-select__option flex h-9 w-full items-center justify-between gap-2 rounded-none px-3 text-start text-sm transition-colors cursor-pointer',
                isSelected
                  ? 'bg-[var(--svadmin-fill-2)] text-foreground font-medium'
                  : isActive
                    ? 'bg-[var(--svadmin-fill-2)] text-foreground'
                    : 'text-foreground hover:bg-[var(--svadmin-fill-2)]',
                opt.disabled && 'cursor-not-allowed text-[var(--svadmin-text-4)] hover:bg-transparent',
                anatomy.classes.option,
              )}
              style={anatomy.styles.option}
              onmouseenter={() => { activeIndex = row.optionIndex; }}
              onclick={() => selectOption(opt)}
            >
              <span class="min-w-0 flex-1 truncate">
                {#if renderOption}{@render renderOption(opt, isSelected)}{:else}<SearchHighlightLabel text={opt.label} query={query} />{/if}
              </span>
              {#if isSelected}<Check class="size-3.5 shrink-0 text-primary" />{/if}
            </button>
          {/if}
        {/each}
      </div>
    {:else}
      {#each grouped as grp, gIdx (grp.group ?? gIdx)}
        {#if grp.group}
          <div class="px-3 py-1 text-xs font-medium text-muted-foreground" role="presentation">{grp.group}</div>
        {/if}
        {#each grp.items as entry (`${typeof entry.opt.value}:${entry.opt.value}`)}
          {@const isSelected = selectedArray.includes(entry.opt.value)}
          {@const isActive = activeIndex === entry.index}
          <button
            id={optionId(entry.index)}
            type="button"
            role="option"
            aria-selected={isSelected}
            data-active={isActive ? 'true' : undefined}
            disabled={entry.opt.disabled}
            class={cn(
              svadminComponentTokenClasses.richSelectOption, 'svadmin-rich-select__option flex h-9 w-full items-center justify-between gap-2 rounded-none px-3 text-start text-sm transition-colors cursor-pointer',
              isSelected
                ? 'bg-[var(--svadmin-fill-2)] text-foreground font-medium'
                : isActive
                  ? 'bg-[var(--svadmin-fill-2)] text-foreground'
                  : 'text-foreground hover:bg-[var(--svadmin-fill-2)]',
              entry.opt.disabled && 'cursor-not-allowed text-[var(--svadmin-text-4)] hover:bg-transparent',
              anatomy.classes.option,
            )}
            style={anatomy.styles.option}
            onmouseenter={() => { activeIndex = entry.index; }}
            onclick={() => selectOption(entry.opt)}
          >
            <span class="min-w-0 flex-1 truncate">
              {#if renderOption}{@render renderOption(entry.opt, isSelected)}{:else}<SearchHighlightLabel text={entry.opt.label} query={query} />{/if}
            </span>
            {#if isSelected}<Check class="size-3.5 shrink-0 text-primary" />{/if}
          </button>
        {/each}
      {/each}
    {/if}
    {#if loadingMore}
      <div data-select-loading-more role="status" class="flex items-center justify-center gap-1.5 py-2 text-xs text-muted-foreground">
        <Loader2 class="size-3 animate-spin" />
        <span>{i18n.t('common.loading')}</span>
      </div>
    {/if}
  </div>
  {#if footer}
    <div class={cn('border-t border-border px-3 py-1.5 mt-1', anatomy.classes.footer)} style={anatomy.styles.footer} data-select-footer>{@render footer()}</div>
  {/if}
{/snippet}

<div
  class={cn('svadmin-rich-select relative inline-flex w-full', anatomy.classes.root, className)}
  style={anatomy.styles.root}
  data-svadmin-component="RichSelect"
  data-size={resolvedSize}
  data-variant={resolvedVariant}
  data-status={status}
>
  <Popover.Root bind:open={() => open, (next) => { if (next !== open) setOpen(next); }}>
    <Popover.Trigger {disabled}>
      {#snippet child({ props })}
        <div
          {...props}
          {id}
          role="combobox"
          tabindex={disabled ? -1 : 0}
          aria-expanded={open}
          data-state={open ? 'open' : 'closed'}
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={activeDescendantId}
          aria-haspopup="listbox"
          aria-label={ariaLabel ?? placeholder ?? i18n.t('field.selectPlaceholder')}
          aria-disabled={disabled || undefined}
          aria-invalid={status === 'error' || undefined}
          data-size={resolvedSize}
          data-variant={resolvedVariant}
          data-status={status}
          class={cn(
            svadminComponentTokenClasses.richSelectTrigger, 'svadmin-rich-select__trigger group/trigger [&_svg.lucide]:stroke-[length:var(--svadmin-icon-stroke-width,1.6)] [:is(.svadmin-compact-density,[data-svadmin-density=compact])_&]:min-h-[var(--svadmin-control-h-sm)] [:is(.svadmin-comfortable-density,[data-svadmin-density=comfortable])_&]:min-h-[calc(var(--svadmin-control-h)+0.25rem)] flex min-h-8 w-full items-center justify-between gap-1.5 rounded-[2px] border px-2.5 py-1 text-sm text-foreground transition-colors cursor-pointer focus-within:border-[var(--ring)] focus-within:bg-card focus-visible:border-[var(--ring)] focus-visible:bg-card focus-visible:outline-none',
            resolvedVariant === 'outlined'
              ? 'border-input bg-card'
              : resolvedVariant === 'borderless'
                ? 'border-transparent bg-transparent'
                : resolvedVariant === 'underlined'
                  ? 'rounded-none border-0 border-b border-input bg-transparent px-0'
                  : 'border-transparent bg-[var(--svadmin-fill-2)] hover:bg-[var(--svadmin-fill-3)]',
            open && resolvedVariant !== 'borderless' && resolvedVariant !== 'underlined' && 'border-[var(--ring)] bg-card',
            resolvedSize === 'mini' && 'min-h-6 px-2 py-0.5 text-xs',
            (resolvedSize === 'small' || resolvedSize === 'compact') && 'min-h-7 px-2.5 py-0.5 text-xs',
            resolvedSize === 'large' && 'min-h-9 px-3 py-1.5 text-sm',
            status === 'error' && (resolvedVariant === 'outlined'
              ? 'border-destructive focus-within:border-destructive'
              : open
                ? 'border-destructive bg-card'
                : 'border-transparent bg-[var(--danger-light-1)] hover:bg-[var(--danger-light-2)] focus-within:border-destructive focus-within:bg-card'),
            status === 'warning' && (resolvedVariant === 'outlined'
              ? 'border-warning focus-within:border-warning'
              : open
                ? 'border-warning bg-card'
                : 'border-transparent bg-[var(--warning-light-1)] hover:bg-[var(--warning-light-2)] focus-within:border-warning focus-within:bg-card'),
            disabled && 'cursor-not-allowed opacity-100 bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] border-transparent',
            anatomy.classes.trigger,
          )}
          style={anatomy.styles.trigger}
          onkeydown={handleTriggerKeydown}
          onpaste={handleBatchPaste}
        >
          {#if prefix}
            <span class="inline-flex shrink-0 items-center text-muted-foreground">{@render prefix()}</span>
          {/if}
          <div bind:this={tagContainerEl} class="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            {#if isMultiple && selectedArray.length > 0}
              {@const visible = effectiveMaxTagCount !== undefined ? selectedArray.slice(0, effectiveMaxTagCount) : selectedArray}
              {#each visible as val, tagIdx (val)}
                {@const lbl = optionLabelMap.get(val) ?? String(val)}
                <span
                  role={dragToSort && !disabled ? 'listitem' : undefined}
                  data-select-tag-value={String(val)}
                  data-draggable-tag={dragToSort && !disabled ? 'true' : undefined}
                  draggable={dragToSort && !disabled ? 'true' : undefined}
                  class={cn('inline-flex', dragToSort && !disabled && 'cursor-grab active:cursor-grabbing')}
                  ondragstart={() => { if (dragToSort && !disabled) draggedTagIndex = tagIdx; }}
                  ondragover={(e) => { if (dragToSort && !disabled && draggedTagIndex !== null) e.preventDefault(); }}
                  ondrop={(e) => {
                    if (dragToSort && !disabled && draggedTagIndex !== null && draggedTagIndex !== tagIdx) {
                      e.preventDefault();
                      commitValue(reorderSelectedTagValues(selectedArray, draggedTagIndex, tagIdx));
                    }
                    draggedTagIndex = null;
                  }}
                  ondragend={() => { draggedTagIndex = null; }}
                >
                {#if renderTag}
                  {@render renderTag({ value: val, label: lbl, closable: !disabled, onClose: () => removeTag(val) })}
                {:else}
                  <span
                    class={cn(
                      'svadmin-rich-select__tag inline-flex max-h-[22px] items-center gap-1 rounded-[2px] border border-border bg-card px-1.5 py-0.5 text-xs leading-[18px] font-normal text-foreground transition-colors group-focus-within/trigger:bg-[var(--svadmin-fill-2)] group-data-[state=open]/trigger:bg-[var(--svadmin-fill-2)]',
                      resolvedSize === 'mini' ? 'h-[18px]' : (resolvedSize === 'small' || resolvedSize === 'compact') ? 'h-5' : resolvedSize === 'large' ? 'h-[26px]' : 'h-6',
                      anatomy.classes.tag,
                    )}
                    style={anatomy.styles.tag}
                  >
                    <span class="truncate max-w-36">{lbl}</span>
                    {#if !disabled}
                      <button
                        type="button"
                        class="inline-flex items-center text-muted-foreground hover:text-foreground cursor-pointer"
                        aria-label={`${i18n.t('common.delete')} ${lbl}`}
                        onclick={(e) => { e.stopPropagation(); removeTag(val); }}
                      >
                        <X class="size-3" />
                      </button>
                    {/if}
                  </span>
                {/if}
                </span>
              {/each}
              {#if effectiveMaxTagCount !== undefined && selectedArray.length > effectiveMaxTagCount}
                {@const omitted = selectedArray.slice(effectiveMaxTagCount).map((v) => ({ value: v, label: optionLabelMap.get(v) ?? String(v) }))}
                <span class="inline-flex h-6 items-center rounded-[2px] border border-border bg-card px-1.5 text-xs text-muted-foreground group-focus-within/trigger:bg-[var(--svadmin-fill-2)] group-data-[state=open]/trigger:bg-[var(--svadmin-fill-2)]" data-select-omitted-tag>
                  {maxTagPlaceholder ? maxTagPlaceholder(omitted) : `+${omitted.length}`}
                </span>
              {/if}
              {#if effectiveShowSearch}
                <input
                  bind:this={inlineSearchEl}
                  type="search"
                  data-select-inline-search
                  class="min-w-12 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
                  aria-label={i18n.t('common.search')}
                  value={query}
                  {disabled}
                  onclick={(e) => { if (open) e.stopPropagation(); }}
                  oninput={(e) => {
                    if (!open) setOpen(true);
                    handleTokenQueryInput((e.currentTarget as HTMLInputElement).value);
                  }}
                  onblur={handleInlineSearchBlur}
                  onkeydown={handleTriggerKeydown}
                />
              {/if}
            {:else if effectiveShowSearch}
              {@const singleSelectedLabel = !isMultiple && selectedArray[0] !== undefined ? (optionLabelMap.get(selectedArray[0]) ?? String(selectedArray[0])) : ''}
              {#if singleSelectedLabel && !open && !query}
                <span class="truncate text-foreground">{singleSelectedLabel}</span>
              {/if}
              <input
                bind:this={inlineSearchEl}
                type="search"
                data-select-inline-search
                class={cn(
                  'bg-transparent text-sm outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden',
                  singleSelectedLabel && !open && !query ? 'w-1 min-w-1 shrink' : 'w-full min-w-0 flex-1',
                )}
                aria-label={i18n.t('common.search')}
                placeholder={singleSelectedLabel && !open && !query ? '' : (singleSelectedLabel || placeholder || i18n.t('field.selectPlaceholder'))}
                value={query}
                {disabled}
                onclick={(e) => { if (open) e.stopPropagation(); }}
                oninput={(e) => {
                  if (!open) setOpen(true);
                  handleTokenQueryInput((e.currentTarget as HTMLInputElement).value);
                }}
                onblur={handleInlineSearchBlur}
                onkeydown={handleTriggerKeydown}
              />
            {:else if !isMultiple && selectedArray[0] !== undefined}
              {@const firstVal = selectedArray[0]}
              <span class={cn('truncate', disabled ? 'text-[var(--svadmin-text-4)]' : 'text-foreground')}>{optionLabelMap.get(firstVal) ?? String(firstVal)}</span>
            {:else}
              <span class="truncate text-muted-foreground">{placeholder ?? i18n.t('field.selectPlaceholder')}</span>
            {/if}
          </div>
          <div class="relative flex size-4 shrink-0 items-center justify-center">
            {#if loading}
              <Loader2 class="size-3.5 animate-spin text-muted-foreground" />
            {:else}
              {#if canClearSelect}
                <button
                  type="button"
                  data-select-clear
                  aria-label={i18n.t('common.clear')}
                  class={cn(
                    'inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:text-foreground cursor-pointer',
                    (suffixIcon || showArrow) && 'absolute inset-0 z-10 opacity-0 transition-opacity group-hover/trigger:opacity-100 group-focus-within/trigger:opacity-100 focus-visible:opacity-100',
                  )}
                  onclick={handleClear}
                >
                  <X class="size-3" />
                </button>
              {/if}
              {#if suffixIcon}
                <span class={cn('inline-flex shrink-0 items-center text-muted-foreground', canClearSelect && 'transition-opacity group-hover/trigger:opacity-0 group-focus-within/trigger:opacity-0')}>{@render suffixIcon()}</span>
              {:else if showArrow}
                <ChevronDown class={cn('size-3.5 text-muted-foreground transition-all', open && 'rotate-180', canClearSelect && 'group-hover/trigger:opacity-0 group-focus-within/trigger:opacity-0')} />
              {/if}
            {/if}
          </div>
        </div>
      {/snippet}
    </Popover.Trigger>

    <Popover.Content
      align="start"
      class={cn(
        'svadmin-rich-select__dropdown rounded-[4px] py-1 px-0',
        popupMatchSelectWidth === false ? 'w-auto min-w-44' : popupMatchSelectWidth === true ? 'w-(--bits-popover-anchor-width,16rem)' : '',
        anatomy.classes.dropdown,
      )}
      style={joinInlineStyles(typeof popupMatchSelectWidth === 'number' ? `width: ${popupMatchSelectWidth}px` : undefined, anatomy.styles.dropdown)}
    >
      {#if dropdownRender}
        {@render dropdownRender(listboxContent)}
      {:else}
        {@render listboxContent()}
      {/if}
    </Popover.Content>
  </Popover.Root>
</div>
