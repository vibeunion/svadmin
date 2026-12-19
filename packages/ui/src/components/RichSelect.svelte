<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { Check, ChevronDown, Loader2, Plus, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Popover from './ui/popover/index.js';
  import { useComponentConfig, useRenderEmpty, type ControlVariant } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';
  import {
    buildComboboxVirtualRows,
    defaultFilterSelectOption,
    groupSelectOptions,
    measureSelectResponsiveTagFit,
    normalizeSelectOptions,
    shouldTriggerPickerLoadMore,
    splitSelectTokenInput,
    type RichSelectMode,
    type RichSelectSize,
    type RichSelectStatus,
    type SelectFieldNames,
    type SelectOptionInput,
    type SelectOptionItem,
  } from './select-utils.js';

  export interface SelectLabeledValue {
    value: string | number;
    label: string;
  }

  export type RichSelectValue =
    | string
    | number
    | SelectLabeledValue
    | null
    | (string | number | SelectLabeledValue)[];

  interface Props {
    id?: string | undefined;
    value?: string | number | SelectLabeledValue | null | (string | number | SelectLabeledValue)[] | undefined;
    defaultValue?: string | number | SelectLabeledValue | null | (string | number | SelectLabeledValue)[] | undefined;
    options?: readonly SelectOptionInput[] | undefined;
    fieldNames?: SelectFieldNames | undefined;
    mode?: RichSelectMode | undefined;
    multiple?: boolean | undefined;
    maxCount?: number | undefined;
    maxTagCount?: number | 'responsive' | undefined;
    maxTagPlaceholder?: ((omittedValues: SelectOptionItem[]) => string) | undefined;
    tokenSeparators?: string[] | undefined;
    labelInValue?: boolean | undefined;
    optionLabelProp?: string | undefined;
    popupMatchSelectWidth?: boolean | number | undefined;
    showArrow?: boolean | undefined;
    prefix?: Snippet | undefined;
    suffixIcon?: Snippet | undefined;
    virtual?: boolean | undefined;
    virtualList?: boolean | undefined;
    virtualItemHeight?: number | undefined;
    itemHeight?: number | undefined;
    allowCreate?: boolean | undefined;
    showSearch?: boolean | undefined;
    optionFilterProp?: string | undefined;
    filterOption?: boolean | ((query: string, option: SelectOptionItem) => boolean) | undefined;
    allowClear?: boolean | undefined;
    loading?: boolean | undefined;
    hasMore?: boolean | undefined;
    loadingMore?: boolean | undefined;
    loadMoreThreshold?: number | undefined;
    onLoadMore?: (() => void) | undefined;
    disabled?: boolean | undefined;
    size?: RichSelectSize | undefined;
    variant?: ControlVariant | undefined;
    status?: RichSelectStatus | undefined;
    placeholder?: string | undefined;
    emptyText?: string | undefined;
    notFoundContent?: string | undefined;
    ariaLabel?: string | undefined;
    open?: boolean | undefined;
    defaultOpen?: boolean | undefined;
    class?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Select'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Select'>> | undefined;
    header?: Snippet | undefined;
    footer?: Snippet | undefined;
    dropdownRender?: Snippet<[Snippet]> | undefined;
    renderOption?: Snippet<[SelectOptionItem, boolean]> | undefined;
    renderTag?: Snippet<[{ value: string | number; label: string; closable: boolean; onClose: () => void }]> | undefined;
    onchange?: ((value: RichSelectValue) => void) | undefined;
    onChange?: ((value: RichSelectValue) => void) | undefined;
    onsearch?: ((query: string) => void) | undefined;
    onSearch?: ((query: string) => void) | undefined;
    onclear?: (() => void) | undefined;
    onCreate?: ((value: string) => void) | undefined;
    onDropdownVisibleChange?: ((open: boolean) => void) | undefined;
    onOpenChange?: ((open: boolean) => void) | undefined;
    onPopupScroll?: ((event: Event) => void) | undefined;
  }

  let {
    id,
    value = $bindable(),
    defaultValue,
    options: rawOptions = [],
    fieldNames,
    mode,
    multiple = false,
    maxCount,
    maxTagCount,
    maxTagPlaceholder,
    tokenSeparators,
    labelInValue = false,
    optionLabelProp,
    popupMatchSelectWidth = true,
    showArrow = true,
    prefix,
    suffixIcon,
    virtual,
    virtualList = false,
    virtualItemHeight,
    itemHeight,
    allowCreate = false,
    showSearch = false,
    optionFilterProp,
    filterOption = true,
    allowClear = false,
    loading = false,
    hasMore = false,
    loadingMore = false,
    loadMoreThreshold = 32,
    onLoadMore,
    disabled: disabledProp,
    size: sizeProp,
    variant: variantProp,
    status = 'normal',
    placeholder,
    emptyText,
    notFoundContent,
    ariaLabel,
    open: openProp = $bindable<boolean | undefined>(undefined),
    defaultOpen = false,
    class: className = '',
    classNames,
    styles,
    header,
    footer,
    dropdownRender,
    renderOption,
    renderTag,
    onchange,
    onChange,
    onsearch,
    onSearch,
    onclear,
    onCreate,
    onDropdownVisibleChange,
    onOpenChange,
    onPopupScroll,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const renderEmpty = useRenderEmpty();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const selectDefaults = $derived(config.componentDefaults['Select'] ?? {});
  const resolvedSize = $derived.by((): RichSelectSize => {
    const raw = sizeProp ?? formCtx?.size() ?? selectDefaults.size;
    if (raw) return raw as RichSelectSize;
    if (config.componentSize === 'mini') return 'mini';
    if (config.density === 'compact' || config.componentSize === 'sm') return 'compact';
    if (config.componentSize === 'lg') return 'large';
    return 'default';
  });
  const resolvedVariant = $derived<ControlVariant | undefined>(
    variantProp ?? (selectDefaults.variant as ControlVariant | undefined) ?? config.variant,
  );
  const isMultiple = $derived(multiple || mode === 'multiple' || mode === 'tags');
  const resolvedEmptyText = $derived(notFoundContent ?? emptyText);
  const effectiveAllowCreate = $derived(allowCreate || mode === 'tags');
  const effectiveShowSearch = $derived(showSearch || mode === 'tags' || effectiveAllowCreate);

  let internalValue = $state<string | number | SelectLabeledValue | null | (string | number | SelectLabeledValue)[]>(
    untrack(() => defaultValue ?? (multiple || mode === 'multiple' || mode === 'tags' ? [] : null)),
  );
  let internalOpen = $state(untrack(() => defaultOpen));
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
      classNames,
      styles,
    }),
  );

  function setOpen(next: boolean): void {
    if (!isControlledOpen) {
      internalOpen = next;
    }
    if (!next) query = '';
    onOpenChange?.(next);
    onDropdownVisibleChange?.(next);
  }

  const unwrapScalar = (item: string | number | SelectLabeledValue): string | number =>
    typeof item === 'object' && item !== null ? item.value : item;

  const currentValue = $derived(value !== undefined ? value : internalValue);
  const selectedArray = $derived.by((): (string | number)[] => {
    if (Array.isArray(currentValue)) return currentValue.map(unwrapScalar);
    if (currentValue === null || currentValue === undefined || currentValue === '') return [];
    return [unwrapScalar(currentValue)];
  });

  const normalizedOptions = $derived([
    ...normalizeSelectOptions(rawOptions, fieldNames),
    ...createdItems,
  ]);

  const filteredOptions = $derived.by(() => {
    if (!effectiveShowSearch || filterOption === false || !query.trim()) return normalizedOptions;
    if (typeof filterOption === 'function') {
      return normalizedOptions.filter((opt) => filterOption(query, opt));
    }
    if (optionFilterProp) {
      const q = query.trim().toLowerCase();
      return normalizedOptions.filter((opt) => {
        const raw = optionFilterProp === 'label'
          ? opt.label
          : optionFilterProp === 'value'
            ? opt.value
            : (opt.extra?.[optionFilterProp] ?? opt.label);
        return String(raw ?? '').toLowerCase().includes(q);
      });
    }
    return normalizedOptions.filter((opt) => defaultFilterSelectOption(query, opt));
  });

  const useVirtual = $derived(
    virtual !== false && (Boolean(virtual || virtualList) || normalizedOptions.length > 200),
  );
  const VIRTUAL_ITEM_H = $derived(Math.max(20, virtualItemHeight ?? itemHeight ?? 30));
  const VIRTUAL_VISIBLE = 12;
  const virtualRows = $derived(buildComboboxVirtualRows(filteredOptions));
  const virtualWindow = $derived.by(() => {
    const start = Math.max(0, Math.floor(listScrollTop / VIRTUAL_ITEM_H) - 2);
    const end = Math.min(virtualRows.length, start + VIRTUAL_VISIBLE + 4);
    return {
      start,
      end,
      topPad: start * VIRTUAL_ITEM_H,
      bottomPad: Math.max(0, (virtualRows.length - end) * VIRTUAL_ITEM_H),
      rows: virtualRows.slice(start, end),
    };
  });

  const effectiveMaxTagCount = $derived<number | undefined>(
    maxTagCount === 'responsive' ? responsiveTagCount : maxTagCount,
  );

  function measureResponsiveTags(): void {
    if (maxTagCount !== 'responsive' || !isMultiple) {
      responsiveTagCount = undefined;
      return;
    }
    responsiveTagCount = measureSelectResponsiveTagFit(
      tagContainerEl,
      selectedArray,
      tagWidthCache,
      effectiveShowSearch ? 72 : 44,
    );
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

  const optionLabelMap = $derived.by(() => {
    const map = new Map<string | number, string>();
    for (const opt of normalizedOptions) {
      const display = optionLabelProp
        ? String(opt.extra?.[optionLabelProp] ?? (optionLabelProp === 'value' ? opt.value : opt.label))
        : opt.label;
      map.set(opt.value, display);
    }
    return map;
  });

  const canCreateQuery = $derived.by(() => {
    if (!effectiveAllowCreate) return false;
    const trimmed = query.trim();
    if (!trimmed) return false;
    const lower = trimmed.toLowerCase();
    return !normalizedOptions.some(
      (opt) => opt.label.toLowerCase() === lower || String(opt.value).toLowerCase() === lower,
    );
  });

  const activeDescendantId = $derived.by(() => {
    if (!open) return undefined;
    if (canCreateQuery && (activeIndex === -1 || filteredOptions.length === 0)) {
      return createOptionId;
    }
    if (activeIndex >= 0 && activeIndex < filteredOptions.length) {
      return optionId(activeIndex);
    }
    return undefined;
  });

  function scrollActiveIntoView(): void {
    if (!useVirtual || activeIndex < 0) return;
    const rowIdx = virtualRows.findIndex((row) => row.kind === 'option' && row.optionIndex === activeIndex);
    if (rowIdx < 0) return;
    const top = rowIdx * VIRTUAL_ITEM_H;
    const bottom = top + VIRTUAL_ITEM_H;
    const viewport = VIRTUAL_VISIBLE * VIRTUAL_ITEM_H;
    if (top < listScrollTop) listScrollTop = top;
    else if (bottom > listScrollTop + viewport) listScrollTop = bottom - viewport;
    if (listboxEl) listboxEl.scrollTop = listScrollTop;
  }

  function formatEmitValue(next: string | number | null | (string | number)[]): unknown {
    if (!labelInValue) return next;
    if (next === null) return null;
    if (Array.isArray(next)) {
      return next.map((v) => ({ value: v, label: optionLabelMap.get(v) ?? String(v) }));
    }
    return { value: next, label: optionLabelMap.get(next) ?? String(next) };
  }

  function commitValue(next: string | number | null | (string | number)[]): void {
    const formatted = formatEmitValue(next) as typeof internalValue;
    if (value !== undefined) value = formatted;
    else internalValue = formatted;
    onchange?.(formatted);
    onChange?.(formatted);
  }

  function handleTokenQueryInput(rawVal: string): void {
    query = rawVal;
    if (effectiveAllowCreate && tokenSeparators && tokenSeparators.length > 0 && rawVal) {
      const splitRes = splitSelectTokenInput(
        rawVal,
        tokenSeparators,
        normalizedOptions,
        selectedArray,
        isMultiple,
        maxCount,
      );
      if (splitRes) {
        for (const item of splitRes.added) onCreate?.(String(item.value));
        if (splitRes.added.length > 0) createdItems = [...createdItems, ...splitRes.added];
        if (isMultiple) commitValue(splitRes.nextSelected);
        else if (splitRes.singleValue) commitValue(splitRes.singleValue);
        query = '';
        return;
      }
    }
    onsearch?.(rawVal);
    onSearch?.(rawVal);
    const trimmed = rawVal.trim().toLowerCase();
    const willCreate = effectiveAllowCreate && Boolean(trimmed) && !normalizedOptions.some(
      (opt) => opt.label.toLowerCase() === trimmed || String(opt.value).toLowerCase() === trimmed,
    );
    activeIndex = willCreate ? -1 : 0;
    listScrollTop = 0;
  }

  function selectOption(opt: SelectOptionItem): void {
    if (disabled || opt.disabled) return;
    if (isMultiple) {
      const exists = selectedArray.includes(opt.value);
      if (!exists && maxCount !== undefined && selectedArray.length >= maxCount) return;
      const next = exists ? selectedArray.filter((v) => v !== opt.value) : [...selectedArray, opt.value];
      commitValue(next);
      return;
    }
    commitValue(opt.value);
    setOpen(false);
  }

  function removeTag(target: string | number): void {
    if (disabled) return;
    if (isMultiple) {
      commitValue(selectedArray.filter((v) => v !== target));
    } else {
      commitValue(null);
    }
  }

  function handleClear(event: MouseEvent): void {
    event.stopPropagation();
    if (disabled) return;
    commitValue(isMultiple ? [] : null);
    onclear?.();
    query = '';
  }

  function createCurrent(): void {
    const trimmed = query.trim();
    if (!trimmed || !canCreateQuery) return;
    const item: SelectOptionItem = { value: trimmed, label: trimmed };
    createdItems = [...createdItems, item];
    onCreate?.(trimmed);
    if (isMultiple) {
      commitValue([...selectedArray, trimmed]);
      query = '';
      activeIndex = 0;
    } else {
      commitValue(trimmed);
      setOpen(false);
    }
  }

  function handleListboxScroll(e: Event): void {
    const el = e.currentTarget as HTMLElement;
    if (useVirtual) listScrollTop = el.scrollTop;
    onPopupScroll?.(e);
    if (hasMore && !loadingMore && !loading && onLoadMore && shouldTriggerPickerLoadMore(el, loadMoreThreshold)) {
      onLoadMore();
    }
  }

  function handleTriggerKeydown(event: KeyboardEvent): void {
    if (disabled) return;
    const minIndex = canCreateQuery ? -1 : 0;
    const maxIndex = filteredOptions.length - 1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        activeIndex = minIndex;
        return;
      }
      if (maxIndex >= minIndex) {
        activeIndex = event.key === 'ArrowDown'
          ? (activeIndex >= maxIndex ? minIndex : activeIndex + 1)
          : (activeIndex <= minIndex ? maxIndex : activeIndex - 1);
        scrollActiveIntoView();
      }
    } else if (event.key === 'Home' && open && maxIndex >= minIndex) {
      event.preventDefault();
      activeIndex = minIndex;
      scrollActiveIntoView();
    } else if (event.key === 'End' && open && maxIndex >= minIndex) {
      event.preventDefault();
      activeIndex = maxIndex;
      scrollActiveIntoView();
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (canCreateQuery && (activeIndex === -1 || filteredOptions.length === 0)) {
        createCurrent();
      } else {
        const activeOption = filteredOptions[activeIndex];
        if (activeOption) selectOption(activeOption);
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'Backspace' && isMultiple && !query && selectedArray.length > 0) {
      const last = selectedArray.at(-1);
      if (last !== undefined) removeTag(last);
    }
  }
</script>

{#snippet listboxContent()}
  {#if header}
    <div class={cn('border-b border-border px-2 py-1.5 mb-1', anatomy.classes.header)} style={anatomy.styles.header} data-select-header>{@render header()}</div>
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
          'flex w-full items-center gap-1.5 rounded-sm px-2 py-1.5 text-start text-xs text-primary hover:bg-accent cursor-pointer',
          isCreateActive && 'bg-accent text-accent-foreground',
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
            <div class="px-2 py-1 text-xs font-medium text-muted-foreground" role="presentation">{row.label}</div>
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
                'svadmin-rich-select__option flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-start text-xs transition-colors cursor-pointer',
                isSelected ? 'bg-accent text-accent-foreground font-medium' : isActive ? 'bg-muted text-foreground' : 'text-foreground hover:bg-muted/60',
                isActive && 'ring-1 ring-ring/40',
                opt.disabled && 'cursor-not-allowed text-[var(--svadmin-text-4)]',
                anatomy.classes.option,
              )}
              style={anatomy.styles.option}
              onmouseenter={() => { activeIndex = row.optionIndex; }}
              onclick={() => selectOption(opt)}
            >
              <span class="min-w-0 flex-1 truncate">
                {#if renderOption}{@render renderOption(opt, isSelected)}{:else}{opt.label}{/if}
              </span>
              {#if isSelected}<Check class="size-3.5 shrink-0 text-primary" />{/if}
            </button>
          {/if}
        {/each}
      </div>
    {:else}
      {#each grouped as grp, gIdx (grp.group ?? gIdx)}
        {#if grp.group}
          <div class="px-2 py-1 text-xs font-medium text-muted-foreground" role="presentation">{grp.group}</div>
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
              'svadmin-rich-select__option flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-start text-xs transition-colors cursor-pointer',
              isSelected ? 'bg-accent text-accent-foreground font-medium' : isActive ? 'bg-muted text-foreground' : 'text-foreground hover:bg-muted/60',
              isActive && 'ring-1 ring-ring/40',
              entry.opt.disabled && 'cursor-not-allowed text-[var(--svadmin-text-4)]',
              anatomy.classes.option,
            )}
            style={anatomy.styles.option}
            onmouseenter={() => { activeIndex = entry.index; }}
            onclick={() => selectOption(entry.opt)}
          >
            <span class="min-w-0 flex-1 truncate">
              {#if renderOption}{@render renderOption(entry.opt, isSelected)}{:else}{entry.opt.label}{/if}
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
    <div class={cn('border-t border-border px-2 py-1.5 mt-1', anatomy.classes.footer)} style={anatomy.styles.footer} data-select-footer>{@render footer()}</div>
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
            'svadmin-rich-select__trigger flex min-h-8 w-full items-center justify-between gap-1.5 rounded-[2px] border border-input bg-card px-2.5 py-1 text-sm text-foreground transition-colors cursor-pointer',
            resolvedSize === 'mini' && 'min-h-6 px-2 py-0.5 text-xs',
            (resolvedSize === 'small' || resolvedSize === 'compact') && 'min-h-7 px-2.5 py-0.5 text-xs',
            resolvedSize === 'large' && 'min-h-9 px-3 py-1.5 text-sm',
            resolvedVariant === 'filled' && 'border-transparent bg-[var(--svadmin-fill-2)]',
            resolvedVariant === 'borderless' && 'border-transparent bg-transparent',
            resolvedVariant === 'underlined' && 'rounded-none border-0 border-b border-input bg-transparent px-0',
            disabled && 'cursor-not-allowed opacity-100 bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] border-border',
            status === 'error' && 'border-destructive',
            status === 'warning' && 'border-warning',
            anatomy.classes.trigger,
          )}
          style={anatomy.styles.trigger}
          onkeydown={handleTriggerKeydown}
        >
          {#if prefix}
            <span class="inline-flex shrink-0 items-center text-muted-foreground">{@render prefix()}</span>
          {/if}
          <div bind:this={tagContainerEl} class="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            {#if isMultiple && selectedArray.length > 0}
              {@const visible = effectiveMaxTagCount !== undefined ? selectedArray.slice(0, effectiveMaxTagCount) : selectedArray}
              {#each visible as val (val)}
                {@const lbl = optionLabelMap.get(val) ?? String(val)}
                <span data-select-tag-value={String(val)} class="inline-flex">
                {#if renderTag}
                  {@render renderTag({ value: val, label: lbl, closable: !disabled, onClose: () => removeTag(val) })}
                {:else}
                  <span class={cn('svadmin-rich-select__tag inline-flex items-center gap-1 rounded-xs border border-border bg-muted px-1.5 py-0.5 text-xs text-foreground', anatomy.classes.tag)} style={anatomy.styles.tag}>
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
                <span class="inline-flex items-center rounded-xs border border-border bg-card px-1.5 py-0.5 text-xs text-muted-foreground" data-select-omitted-tag>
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
                onkeydown={handleTriggerKeydown}
              />
            {:else if !isMultiple && selectedArray[0] !== undefined}
              {@const firstVal = selectedArray[0]}
              <span class={cn('truncate', disabled ? 'text-[var(--svadmin-text-4)]' : 'text-foreground')}>{optionLabelMap.get(firstVal) ?? String(firstVal)}</span>
            {:else}
              <span class="truncate text-muted-foreground">{placeholder ?? i18n.t('field.selectPlaceholder')}</span>
            {/if}
          </div>
          <div class="flex shrink-0 items-center gap-1">
            {#if loading}
              <Loader2 class="size-3.5 animate-spin text-muted-foreground" />
            {:else if allowClear && selectedArray.length > 0 && !disabled}
              <button
                type="button"
                data-select-clear
                aria-label={i18n.t('common.clear')}
                class="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
                onclick={handleClear}
              >
                <X class="size-3" />
              </button>
            {/if}
            {#if suffixIcon}
              <span class="inline-flex shrink-0 items-center text-muted-foreground">{@render suffixIcon()}</span>
            {:else if showArrow}
              <ChevronDown class={cn('size-3.5 text-muted-foreground transition-transform', open && 'rotate-180')} />
            {/if}
          </div>
        </div>
      {/snippet}
    </Popover.Trigger>

    <Popover.Content
      align="start"
      class={cn(
        'svadmin-rich-select__dropdown p-1',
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
