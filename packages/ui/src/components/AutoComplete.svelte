<script lang="ts" module>
  export interface AutoCompleteOption {
    value: string | number;
    label?: string;
    group?: string;
    disabled?: boolean;
    description?: string;
  }
</script>

<script lang="ts">
  import { definedReactiveOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    captureAdminContext, captureAuthSession, useResourceContract, useSelect,
  } from '@svadmin/core';
  import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import type { BaseRecord, Filter } from '@svadmin/core';
  import { RotateCw, X } from '@lucide/svelte';
  import PopupPortal from './ui/popup-portal.svelte';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';
  import { useComponentConfig, useRenderEmpty, type ControlVariant } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import {
    resolveAutoCompleteInputClass,
    resolveAutoCompleteOptionClass,
    type AutoCompleteSize,
    type AutoCompleteStatus,
  } from './autocomplete-styles.js';

  interface Props {
    resource?: string | undefined;
    options?: readonly (string | AutoCompleteOption)[] | undefined;
    allowClear?: boolean | undefined;
    freeSolo?: boolean | undefined;
    strict?: boolean | undefined;
    filterOption?: ((query: string, option: AutoCompleteOption) => boolean) | undefined;
    value?: string | number | null;
    defaultValue?: string | number | null;
    onChange?: (value: string | number | null) => void;
    onSelect?: (value: string | number | null) => void;
    onchange?: (value: string | number | null) => void;
    optionLabel?: string;
    optionValue?: string;
    placeholder?: string;
    loading?: boolean | undefined;
    size?: AutoCompleteSize | undefined;
    variant?: ControlVariant | undefined;
    status?: AutoCompleteStatus | undefined;
    renderOption?: Snippet<[AutoCompleteOption, boolean]> | undefined;
    onSearch?:
      | ((value: string) => Filter[])
      | ((value: string) => readonly (string | AutoCompleteOption)[])
      | ((value: string) => Promise<readonly (string | AutoCompleteOption)[]>)
      | ((value: string) => Promise<void>)
      | ((value: string) => void)
      | undefined;
    fetchSize?: number;
    requestTimeout?: number;
    debounce?: number;
    virtualized?: boolean;
    itemHeight?: number;
    viewportHeight?: number;
    disabled?: boolean;
    id?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'AutoComplete'>> | undefined; styles?: SemanticSlotResolver<SemanticSlotsFor<'AutoComplete'>> | undefined; style?: string;
    class?: string;
    'aria-label'?: string;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean | 'true' | 'false';
  }

  let {
    resource,
    options: localOptionsProp,
    allowClear = true,
    freeSolo,
    strict = false,
    filterOption,
    value = $bindable(null),
    defaultValue,
    onChange,
    onSelect,
    onchange,
    optionLabel = 'title',
    optionValue = 'id',
    placeholder,
    loading: loadingProp = false,
    size: sizeProp,
    variant: variantProp,
    status = 'normal',
    renderOption,
    onSearch,
    fetchSize = 50,
    requestTimeout,
    debounce = 300,
    virtualized = true,
    itemHeight = 36,
    viewportHeight = 280,
    disabled: disabledProp,
    id, classNames, styles, style,
    class: className,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedby,
    'aria-invalid': ariaInvalid,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const renderEmpty = useRenderEmpty();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const resolvedSize = $derived.by((): AutoCompleteSize => {
    const raw = sizeProp ?? formCtx?.size();
    if (raw) return raw as AutoCompleteSize;
    if (config.componentSize === 'mini') return 'mini';
    if (config.density === 'compact' || config.componentSize === 'sm') return 'compact';
    if (config.componentSize === 'lg') return 'large';
    return 'default';
  });
  const resolvedVariant = $derived<ControlVariant | undefined>(variantProp ?? config.variant);
  const effectiveZIndex = $derived(config.zIndex ?? 1050);
  const slotMap = $derived(resolveSemanticAnatomy({ component: 'AutoComplete', props: { disabled, size: resolvedSize, variant: resolvedVariant, status }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));
  const instanceId = $props.id();
  const inputId = $derived(id ?? `${instanceId}-input`);
  const listboxId = $derived(`${instanceId}-listbox`);
  const optionId = (index: number) => `${instanceId}-option-${index}`;

  const emitChange = (val: string | number | null): void => {
    onchange?.(val);
    onChange?.(val);
  };

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (value === null && defaultValue !== undefined) {
        value = defaultValue;
      }
    }
  });

  let open = $state(false);
  let inputValue = $state('');
  let appliedSearch = $state('');
  // null means the input mirrors the selected label; a string means the user is drafting a search.
  let searchDraft = $state<string | null>(null);
  const searchPending = $derived(searchDraft !== null && searchDraft !== appliedSearch);
  let page = $state(1);
  let activeIndex = $state(-1);
  let listScrollTop = $state(0);
  let inputElement = $state<HTMLInputElement | null>(null);
  let listElement = $state<HTMLElement | null>(null);
  let rootElement = $state<HTMLElement | null>(null);
  let popupElement = $state<HTMLElement | null>(null);
  let popupCoords = $state<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 0 });
  let localAsyncLoading = $state(false);
  let localAsyncOptions = $state<Option[] | null>(null);
  let localSearchSeq = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => clearTimeout(timer));

  const normalizedFetchSize = $derived(
    Number.isSafeInteger(fetchSize) && fetchSize >= 10 && fetchSize <= 200 ? fetchSize : 50,
  );
  const normalizedDebounce = $derived(
    typeof debounce === 'number' && Number.isSafeInteger(debounce)
      && debounce >= 0 && debounce <= 2_147_483_647 ? debounce : 300,
  );
  const normalizedItemHeight = $derived(
    Number.isSafeInteger(itemHeight) && itemHeight >= 32 && itemHeight <= 100 ? itemHeight : 36,
  );
  const normalizedViewportHeight = $derived(
    Number.isSafeInteger(viewportHeight) && viewportHeight >= 120 && viewportHeight <= 800 ? viewportHeight : 280,
  );

  const hasResource = untrack(() => resource !== undefined);
  const initialResource = untrack(() => resource ?? '');
  const isRemoteMode = $derived(hasResource && resource !== undefined);
  const allowFreeSolo = $derived(strict ? false : (freeSolo ?? !isRemoteMode));
  const binding = hasResource ? useResourceContract(() => resource ?? initialResource) : undefined;
  const context = binding ? captureAdminContext() : undefined;
  const sourceScope = $derived({
    contract: binding?.resource, provider: binding ? context?.providers?.[binding.dataProviderName] : undefined,
    meta: binding ? JSON.stringify(binding.meta) : '', tenant: context?.tenantCacheKey?.__svadminTenant,
    auth: context?.authProvider, session: context?.authProvider ? captureAuthSession(context.authProvider).cacheKey : undefined,
    access: context?.accessControlProvider, router: context?.routerProvider,
    optionLabel, optionValue, onSearch, normalizedFetchSize, requestTimeout: String(requestTimeout),
  });
  function sameSourceScope(left: typeof sourceScope, right: typeof sourceScope): boolean {
    return (Object.keys(left) as (keyof typeof sourceScope)[]).every(key => left[key] === right[key]);
  }
  type Option = { value: string | number; label: string; group?: string; disabled?: boolean; description?: string };
  let loaded = $state.raw<{ scope: typeof sourceScope; search: string; options: Option[] }>();
  let observedSourceScope = untrack(() => sourceScope);

  const defaultSearch = $derived.by(() => {
    const field = optionLabel;
    return (v: string): Filter[] => v ? [{ field, operator: 'contains', value: v }] : [];
  });
  const searchFilters = $derived.by(() => {
    try {
      const result = appliedSearch && isRemoteMode && onSearch ? onSearch(appliedSearch) : undefined;
      const filters = Array.isArray(result) && result.every((item) => item && typeof item === 'object' && 'operator' in item)
        ? (result as Filter[])
        : (appliedSearch ? defaultSearch(appliedSearch) : []);
      return { filters, invalid: false };
    } catch {
      return { filters: [], invalid: true };
    }
  });
  const select = binding
    ? useSelect(definedReactiveOptions({
        get resource() { return binding.resource; },
        get dataProviderName() { return binding.dataProviderName; },
        get optionLabel() { return optionLabel; },
        get optionValue() {
          const field = optionValue;
          return (row: BaseRecord) => {
            const candidate = row[field];
            if (typeof candidate === 'string' || (typeof candidate === 'number' && Number.isFinite(candidate))) return candidate;
            throw new TypeError('Invalid autocomplete value field');
          };
        },
        get projectionKey() { return `autocomplete:${optionLabel}:${optionValue}`; },
        get fetchSize() { return normalizedFetchSize; },
        get requestTimeout() { return requestTimeout; },
        get pagination() { return { current: page, pageSize: normalizedFetchSize }; },
        get defaultValue() {
          return value === null || value === undefined || value === '' ? [] : [value];
        },
        get filters() { return searchFilters.filters; },
        get queryOptions() { return { enabled: !searchFilters.invalid && isRemoteMode }; },
      }))
    : undefined;
  onDestroy(() => select?.cancel());

  $effect.pre(() => {
    const nextScope = sourceScope;
    const previousScope = untrack(() => observedSourceScope);
    if (sameSourceScope(previousScope, nextScope)) return;
    observedSourceScope = nextScope;
    clearTimeout(timer);
    open = false;
    inputValue = appliedSearch = '';
    searchDraft = null;
    page = 1;
    activeIndex = -1;
    loaded = undefined;
    listScrollTop = 0;
    select?.cancel();
  });

  $effect(() => {
    const data = select?.query.data;
    if (!isRemoteMode || !data || select?.query.isFetching || select?.isError || searchFilters.invalid) return;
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

  function normalizeLocalList(items: readonly (string | AutoCompleteOption)[]): Option[] {
    return items.map((item) =>
      typeof item === 'string'
        ? { value: item, label: item }
        : {
            value: item.value,
            label: item.label ?? String(item.value),
            ...(item.group === undefined ? {} : { group: item.group }),
            ...(item.disabled === undefined ? {} : { disabled: item.disabled }),
            ...(item.description === undefined ? {} : { description: item.description }),
          },
    );
  }

  $effect.pre(() => {
    void localOptionsProp;
    localAsyncOptions = null;
  });

  const normalizedLocalOptions = $derived<Option[]>(
    localAsyncOptions ?? normalizeLocalList(localOptionsProp ?? []),
  );

  const availableOptions = $derived.by(() => {
    if (!isRemoteMode) {
      const q = (searchDraft ?? '').trim();
      if (!q || (onSearch && localAsyncOptions !== null)) return normalizedLocalOptions;
      const qLower = q.toLowerCase();
      return normalizedLocalOptions.filter((option) =>
        filterOption
          ? filterOption(q, option)
          : option.label.toLowerCase().includes(qLower) || String(option.value).toLowerCase().includes(qLower),
      );
    }
    if (select?.isError || searchFilters.invalid) return [];
    const options = new Map<string | number, Option>(
      loaded && sameSourceScope(loaded.scope, sourceScope) && loaded.search === appliedSearch
        ? loaded.options.map(option => [option.value, option]) : [],
    );
    for (const option of select?.options ?? []) options.set(option.value, option);
    return [...options.values()];
  });
  const isLoadingState = $derived(Boolean(loadingProp || localAsyncLoading || select?.isLoading));
  const isFetchingState = $derived(Boolean(loadingProp || localAsyncLoading || select?.isFetching));
  const selectionOptions = $derived.by(() => {
    if (!isRemoteMode) {
      return new Map<string | number, Option>(normalizedLocalOptions.map(option => [option.value, option]));
    }
    const options = new Map<string | number, Option>();
    if (select?.defaultValueQuery.isError) return options;
    if (loaded && sameSourceScope(loaded.scope, sourceScope)) {
      for (const option of loaded.options) options.set(option.value, option);
    }
    for (const option of select?.options ?? []) options.set(option.value, option);
    return options;
  });
  const selectedLabel = $derived(value === null || value === undefined
    ? '' : selectionOptions.get(value)?.label ?? (allowFreeSolo ? String(value) : ''));
  const totalOptions = $derived((isRemoteMode ? select?.query.data?.total : undefined) ?? availableOptions.length);
  const hasMore = $derived(isRemoteMode && open && (totalOptions > page * normalizedFetchSize
    || ((select?.query.isFetching ?? false) && page > 1)) && !(select?.isError ?? false) && !searchFilters.invalid
    && !searchPending);
  const invalidOptions = $derived(isRemoteMode && ((select?.isError ?? false) || searchFilters.invalid));

  const shouldVirtualize = $derived(virtualized && availableOptions.length >= 200);
  const virtualRows = $derived.by(() => {
    const rows: Array<{ kind: 'group'; label: string } | { kind: 'option'; opt: Option; optionIndex: number }> = [];
    let lastGroup: string | undefined;
    for (let i = 0; i < availableOptions.length; i++) {
      const opt = availableOptions[i];
      if (!opt) continue;
      if (opt.group && opt.group !== lastGroup) {
        lastGroup = opt.group;
        rows.push({ kind: 'group', label: opt.group });
      }
      rows.push({ kind: 'option', opt, optionIndex: i });
    }
    return rows;
  });
  const virtualTotalHeight = $derived(virtualRows.length * normalizedItemHeight);
  const virtualMaxScroll = $derived(Math.max(0, virtualTotalHeight - normalizedViewportHeight));
  const clampedListScrollTop = $derived(Math.max(0, Math.min(listScrollTop, virtualMaxScroll)));
  const virtualStart = $derived(Math.max(0, Math.floor(clampedListScrollTop / normalizedItemHeight) - 5));
  const virtualEnd = $derived(Math.min(virtualRows.length,
    Math.ceil((clampedListScrollTop + normalizedViewportHeight) / normalizedItemHeight) + 5));
  const renderedVirtualRows = $derived(shouldVirtualize
    ? virtualRows.slice(virtualStart, virtualEnd)
    : []);
  const activeVirtualRowIndex = $derived(
    activeIndex >= 0 ? virtualRows.findIndex((row) => row.kind === 'option' && row.optionIndex === activeIndex) : -1,
  );
  const activeOptionId = $derived(open && activeIndex >= 0 && availableOptions[activeIndex]
    && (!shouldVirtualize || (activeVirtualRowIndex >= virtualStart && activeVirtualRowIndex < virtualEnd))
    ? optionId(activeIndex) : undefined);

  let observedValue = untrack(() => value);
  $effect(() => {
    const currentValue = value;
    if (currentValue !== observedValue) {
      observedValue = currentValue;
      if (open) {
        inputValue = selectedLabel;
        appliedSearch = '';
        searchDraft = null;
        page = 1;
        loaded = undefined;
        activeIndex = -1;
        listScrollTop = 0;
      }
    }
    if (!open && inputValue !== selectedLabel) inputValue = selectedLabel;
  });
  $effect(() => {
    const count = availableOptions.length;
    if (activeIndex >= count) activeIndex = count > 0 ? count - 1 : -1;
  });
  $effect(() => {
    if (!shouldVirtualize || activeIndex < 0) return;
    if (activeVirtualRowIndex < virtualStart || activeVirtualRowIndex >= virtualEnd) activeIndex = -1;
  });
  $effect.pre(() => {
    if (disabled) closeMenu(false);
  });
  $effect(() => {
    if (listScrollTop !== clampedListScrollTop) {
      listScrollTop = clampedListScrollTop;
      if (listElement) listElement.scrollTop = clampedListScrollTop;
    }
  });

  function closeMenu(restore: boolean): void {
    open = false;
    activeIndex = -1;
    searchDraft = null;
    clearTimeout(timer);
    timer = undefined;
    select?.cancel();
    if (restore) inputValue = selectedLabel;
  }

  function outsideInteractions(node: HTMLElement) {
    const handler = (event: MouseEvent) => {
      if (!(event.target instanceof Node) || !open) return;
      if (node.contains(event.target) || popupElement?.contains(event.target)) return;
      closeMenu(true);
    };
    document.addEventListener('click', handler, true);
    return { destroy() { document.removeEventListener('click', handler, true); } };
  }

  function handleFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget instanceof HTMLElement
      && !event.currentTarget.contains(next) && !popupElement?.contains(next)) closeMenu(true);
  }

  $effect(() => {
    const anchor = rootElement;
    const floating = popupElement;
    if (!open || disabled || !anchor || !floating) return;
    let active = true;
    const update = async () => {
      const res = await computePosition(anchor, floating, {
        placement: 'bottom-start',
        strategy: 'fixed',
        middleware: [offset(4), flip({ padding: 8 }), shift({ padding: 8 })],
      });
      if (!active || !open) return;
      popupCoords = {
        top: res.y,
        left: res.x,
        width: anchor.getBoundingClientRect().width,
      };
    };
    const stop = autoUpdate(anchor, floating, () => { void update(); });
    return () => { active = false; stop(); };
  });

  function resetSearch(): void {
    appliedSearch = '';
    searchDraft = null;
    page = 1;
    loaded = undefined;
    activeIndex = -1;
    listScrollTop = 0;
    if (listElement) listElement.scrollTop = 0;
  }

  function openMenu(): void {
    if (disabled) return;
    if (!open) {
      resetSearch();
      inputValue = selectedLabel;
      open = true;
    }
    activeIndex = -1;
  }

  function applySearch(value: string): void {
    appliedSearch = value;
    page = 1;
    loaded = undefined;
    activeIndex = -1;
    listScrollTop = 0;
    if (listElement) listElement.scrollTop = 0;
  }

  function handleInput(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) return;
    const next = event.currentTarget.value;
    openMenu();
    inputValue = next;
    searchDraft = next;
    if (!isRemoteMode) {
      appliedSearch = next;
      if (allowFreeSolo) {
        const nextVal = next === '' ? null : next;
        observedValue = nextVal;
        value = nextVal;
        emitChange(nextVal);
      }
      if (onSearch) {
        clearTimeout(timer);
        const runLocalSearch = async () => {
          const seq = ++localSearchSeq;
          try {
            const res = onSearch(next);
            if (res && typeof (res as PromiseLike<unknown>).then === 'function') {
              localAsyncLoading = true;
              const awaited = await res;
              if (
                seq === localSearchSeq &&
                Array.isArray(awaited) &&
                awaited.every((it) => typeof it === 'string' || (it && typeof it === 'object' && 'value' in it))
              ) {
                localAsyncOptions = normalizeLocalList(awaited as readonly (string | AutoCompleteOption)[]);
              }
            } else if (Array.isArray(res) && res.every((it) => typeof it === 'string' || (it && typeof it === 'object' && 'value' in it))) {
              localAsyncOptions = normalizeLocalList(res as readonly (string | AutoCompleteOption)[]);
            }
          } finally {
            if (seq === localSearchSeq) localAsyncLoading = false;
          }
        };
        if (!next || normalizedDebounce === 0) void runLocalSearch();
        else timer = setTimeout(() => { void runLocalSearch(); }, normalizedDebounce);
      }
      return;
    }
    clearTimeout(timer);
    const scope = sourceScope;
    const apply = () => {
      if (!open || inputValue !== next || !sameSourceScope(scope, sourceScope) || disabled) return;
      applySearch(next);
    };
    if (!next || normalizedDebounce === 0) apply();
    else timer = setTimeout(apply, normalizedDebounce);
  }

  function pick(option: Option): void {
    if (disabled || option.disabled || invalidOptions || (isRemoteMode && ((select?.isFetching ?? false) || searchPending))) return;
    if (!availableOptions.some(candidate => candidate.value === option.value)) return;
    inputValue = option.label;
    closeMenu(false);
    observedValue = option.value;
    value = option.value;
    emitChange(option.value);
    onSelect?.(option.value);
  }

  function revealActive(): void {
    if (!shouldVirtualize || activeIndex < 0) return;
    const rowIdx = activeVirtualRowIndex >= 0 ? activeVirtualRowIndex : activeIndex;
    const top = rowIdx * normalizedItemHeight;
    const bottom = top + normalizedItemHeight;
    if (top < clampedListScrollTop) listScrollTop = top;
    else if (bottom > clampedListScrollTop + normalizedViewportHeight) {
      listScrollTop = bottom - normalizedViewportHeight;
    }
    if (listElement) listElement.scrollTop = listScrollTop;
  }

  function moveActive(delta: number): void {
    if (!open) openMenu();
    const count = availableOptions.length;
    if (!count) return;
    const start = activeIndex < 0 ? (delta > 0 ? -1 : count) : activeIndex;
    activeIndex = (start + delta + count) % count;
    revealActive();
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || disabled || event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(event.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if ((event.key === 'Home' || event.key === 'End') && open && activeIndex >= 0
      && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const count = availableOptions.length;
      if (!count) return;
      event.preventDefault();
      activeIndex = event.key === 'Home' ? 0 : count - 1;
      revealActive();
      return;
    }
    if (event.key === 'Enter') {
      if (open && activeIndex >= 0) {
        const option = availableOptions[activeIndex];
        if (option) {
          event.preventDefault();
          pick(option);
        }
      }
      return;
    }
    if (event.key === 'Escape') {
      if (!open) return;
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
      return;
    }
    if (event.key === 'Tab') closeMenu(true);
  }

  function loadMore(): void {
    if (disabled || (select?.isFetching ?? false) || !hasMore) return;
    page += 1;
  }
</script>

{#snippet optionBtn(option: Option, index: number, rowStyle?: string)}
  {@const isSelected = option.value === value}
  {@const isActive = index === activeIndex}
  <button
    type="button"
    tabindex={-1}
    id={optionId(index)}
    role="option"
    disabled={option.disabled}
    aria-selected={isSelected}
    aria-posinset={index + 1}
    aria-setsize={availableOptions.length}
    class={resolveAutoCompleteOptionClass({
      disabled: option.disabled,
      isSelected,
      isActive,
      slotClass: slotMap.classes.option,
    })}
    style={[rowStyle, slotMap.styles.option].filter(Boolean).join(';') || undefined}
    onmousedown={(event: MouseEvent) => event.preventDefault()}
    onclick={() => pick(option)}
  >
    {#if renderOption}
      {@render renderOption(option, isSelected)}
    {:else}
      <span class="truncate">{option.label}</span>
      {#if option.description}<span class="autocomplete-desc ms-auto ps-2 text-xs text-muted-foreground">{option.description}</span>{/if}
    {/if}
  </button>
{/snippet}

<div
  class={cn('autocomplete group/autocomplete relative flex min-w-0 flex-col', slotMap.classes.root, className)}
  style={slotMap.styles.root}
  data-svadmin-component="AutoComplete"
  data-state={open ? 'open' : 'closed'}
  data-size={resolvedSize}
  data-variant={resolvedVariant}
  data-status={status}
  data-disabled={disabled ? 'true' : undefined}
  bind:this={rootElement}
  use:outsideInteractions
  onfocusout={handleFocusOut}
>
  <input
    bind:this={inputElement}
    class={resolveAutoCompleteInputClass({
      size: resolvedSize,
      variant: resolvedVariant,
      status,
      open,
      disabled,
      slotClass: slotMap.classes.input,
    })}
    style={slotMap.styles.input}
    id={inputId}
    type="text"
    role="combobox"
    autocomplete="off"
    spellcheck="false"
    aria-autocomplete="list"
    aria-expanded={open}
    aria-controls={open ? listboxId : undefined}
    aria-activedescendant={activeOptionId}
    aria-label={ariaLabel}
    aria-describedby={ariaDescribedby}
    aria-invalid={invalidOptions || status === 'error' || ariaInvalid || undefined}
    aria-busy={isFetchingState}
    placeholder={placeholder ?? i18n.t('field.selectPlaceholder')}
    value={inputValue}
    {disabled}
    oninput={handleInput}
    onfocus={() => openMenu()}
    onclick={() => openMenu()}
    onkeydown={handleKeydown}
  />
  {#if allowClear && value !== null && value !== undefined && !disabled}
    <button
      type="button"
      class="autocomplete-clear absolute end-2 top-1/2 inline-flex size-4 -translate-y-1/2 items-center justify-center rounded-full border-0 bg-transparent p-0 text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
      title={i18n.t('common.clear')}
      aria-label={i18n.t('common.clear')}
      onclick={(event: MouseEvent) => {
        event.stopPropagation();
        inputValue = '';
        closeMenu(false);
        value = null;
        emitChange(null);
      }}
    >
      <X class="size-3.5" aria-hidden="true" />
    </button>
  {/if}
  {#if open && !disabled}
    <PopupPortal kind="popover" anchor={rootElement}>
      <div
        bind:this={popupElement}
        class={cn(
          'autocomplete-popup overflow-hidden rounded-[4px] border border-border bg-popover text-popover-foreground shadow-md',
          slotMap.classes.dropdown,
        )}
        style={slotMap.styles.dropdown}
        style:position="fixed"
        style:top={`${popupCoords.top}px`}
        style:left={`${popupCoords.left}px`}
        style:width={popupCoords.width > 0 ? `${popupCoords.width}px` : undefined}
        style:z-index={effectiveZIndex}
      >
        <div
          bind:this={listElement}
          id={listboxId}
          role="listbox"
          tabindex={-1}
          class="max-h-72 overflow-y-auto py-1 px-0 outline-none"
          style={shouldVirtualize
            ? `height:${normalizedViewportHeight}px;max-height:${normalizedViewportHeight}px;overflow-y:auto;` : undefined}
          onscroll={(event: Event) => {
            if (event.currentTarget instanceof HTMLElement) listScrollTop = event.currentTarget.scrollTop;
          }}
        >
          {#if isLoadingState}
            <div role="status" class="autocomplete-state px-3 py-2.5 text-sm text-muted-foreground">{i18n.t('common.loading')}</div>
          {:else if invalidOptions}
            <div role="alert" class="autocomplete-error flex items-center gap-2 px-3 py-2 text-sm text-destructive">
              <span>{i18n.t('select.loadFailed')}</span>
              <button
                type="button"
                class="inline-flex size-5 items-center justify-center border-0 bg-transparent p-0 text-inherit cursor-pointer"
                disabled={select?.isFetching ?? false}
                title={i18n.t('common.retry')}
                aria-label={i18n.t('common.retry')}
                onclick={() => void select?.refetch()}
              >
                <RotateCw class="size-3.5" aria-hidden="true" />
              </button>
            </div>
          {:else if !availableOptions.length}
            {#if renderEmpty}
              <div class="autocomplete-state px-3 py-2.5 text-sm text-muted-foreground">{@render renderEmpty()}</div>
            {:else}
              <div class={cn('autocomplete-state px-3 py-2.5 text-sm text-muted-foreground', slotMap.classes.empty)} style={slotMap.styles.empty}>{i18n.t('select.noResults')}</div>
            {/if}
          {:else if shouldVirtualize}
            <div style={`height:${virtualTotalHeight}px;position:relative;`}>
              <div style={`position:absolute;top:${virtualStart * normalizedItemHeight}px;left:0;right:0;`}>
                {#each renderedVirtualRows as row, offset (row.kind === 'group' ? `grp:${virtualStart + offset}:${row.label}` : `${typeof row.opt.value}:${row.opt.value}`)}
                  {#if row.kind === 'group'}
                    <div class="autocomplete-group flex items-center px-3 pt-1.5 pb-1 text-[11px] font-semibold text-muted-foreground" role="presentation" style={`height:${normalizedItemHeight}px;`}>{row.label}</div>
                  {:else}
                    {@render optionBtn(row.opt, row.optionIndex, `height:${normalizedItemHeight}px;`)}
                  {/if}
                {/each}
              </div>
            </div>
          {:else}
            {#each availableOptions as option, index (`${typeof option.value}:${option.value}`)}
              {#if option.group && (index === 0 || availableOptions[index - 1]?.group !== option.group)}
                <div class="autocomplete-group px-3 pt-1.5 pb-1 text-[11px] font-semibold text-muted-foreground" role="presentation">{option.group}</div>
              {/if}
              {@render optionBtn(option, index)}
            {/each}
          {/if}
        </div>
        {#if hasMore}
          <button
            type="button"
            class="autocomplete-more block w-full border-0 border-t border-border bg-transparent px-3 py-2 text-center text-sm text-primary hover:bg-[var(--svadmin-fill-2)] cursor-pointer"
            aria-disabled={select?.isFetching ?? false}
            aria-busy={select?.isFetching ?? false}
            onclick={loadMore}
          >
            {i18n.t('select.loadMore')}
          </button>
        {/if}
      </div>
    </PopupPortal>
  {/if}
</div>
