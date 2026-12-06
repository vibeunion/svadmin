<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { Check, ChevronDown, Loader2, Plus, Search, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Popover from './ui/popover/index.js';
  import { useComponentConfig, type ControlVariant } from './component-config.js';
  import { cn } from '../utils.js';
  import {
    defaultFilterSelectOption,
    groupSelectOptions,
    normalizeSelectOptions,
    type RichSelectMode,
    type RichSelectSize,
    type RichSelectStatus,
    type SelectFieldNames,
    type SelectOptionInput,
    type SelectOptionItem,
  } from './select-utils.js';

  interface Props {
    id?: string | undefined;
    value?: string | number | null | (string | number)[] | undefined;
    defaultValue?: string | number | null | (string | number)[] | undefined;
    options?: readonly SelectOptionInput[] | undefined;
    fieldNames?: SelectFieldNames | undefined;
    mode?: RichSelectMode | undefined;
    multiple?: boolean | undefined;
    maxTagCount?: number | undefined;
    allowCreate?: boolean | undefined;
    showSearch?: boolean | undefined;
    filterOption?: boolean | ((query: string, option: SelectOptionItem) => boolean) | undefined;
    allowClear?: boolean | undefined;
    loading?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: RichSelectSize | undefined;
    variant?: ControlVariant | undefined;
    status?: RichSelectStatus | undefined;
    placeholder?: string | undefined;
    emptyText?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    renderOption?: Snippet<[SelectOptionItem, boolean]> | undefined;
    renderTag?: Snippet<[{ value: string | number; label: string; closable: boolean; onClose: () => void }]> | undefined;
    onchange?: ((value: string | number | null | (string | number)[]) => void) | undefined;
    onChange?: ((value: string | number | null | (string | number)[]) => void) | undefined;
    onsearch?: ((query: string) => void) | undefined;
    onSearch?: ((query: string) => void) | undefined;
    onclear?: (() => void) | undefined;
    onCreate?: ((value: string) => void) | undefined;
  }

  let {
    id,
    value = $bindable(),
    defaultValue,
    options: rawOptions = [],
    fieldNames,
    mode,
    multiple = false,
    maxTagCount,
    allowCreate = false,
    showSearch = false,
    filterOption = true,
    allowClear = false,
    loading = false,
    disabled = false,
    size: sizeProp,
    variant: variantProp,
    status = 'normal',
    placeholder,
    emptyText,
    ariaLabel,
    class: className = '',
    renderOption,
    renderTag,
    onchange,
    onChange,
    onsearch,
    onSearch,
    onclear,
    onCreate,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const selectDefaults = $derived(config.componentDefaults['Select'] ?? {});
  const resolvedSize = $derived(
    sizeProp ?? (selectDefaults.size as RichSelectSize | undefined) ?? (config.density === 'compact' || config.componentSize === 'sm' ? 'compact' : 'default'),
  );
  const resolvedVariant = $derived<ControlVariant>(
    variantProp ?? (selectDefaults.variant as ControlVariant | undefined) ?? config.variant ?? 'outlined',
  );
  const isMultiple = $derived(multiple || mode === 'multiple' || mode === 'tags');
  const effectiveAllowCreate = $derived(allowCreate || mode === 'tags');
  const effectiveShowSearch = $derived(showSearch || mode === 'tags' || effectiveAllowCreate);

  let internalValue = $state<string | number | null | (string | number)[]>(
    untrack(() => defaultValue ?? (multiple || mode === 'multiple' || mode === 'tags' ? [] : null)),
  );
  let open = $state(false);
  let query = $state('');
  let activeIndex = $state(0);
  let createdItems = $state<SelectOptionItem[]>([]);
  const uid = $props.id();
  const listboxId = `svadmin-rich-select-list-${uid}`;

  const currentValue = $derived(value !== undefined ? value : internalValue);
  const selectedArray = $derived.by((): (string | number)[] => {
    if (Array.isArray(currentValue)) return currentValue;
    if (currentValue === null || currentValue === undefined || currentValue === '') return [];
    return [currentValue];
  });

  const normalizedOptions = $derived([
    ...normalizeSelectOptions(rawOptions, fieldNames),
    ...createdItems,
  ]);

  const filteredOptions = $derived.by(() => {
    if (!effectiveShowSearch || filterOption === false || !query.trim()) return normalizedOptions;
    const matcher = typeof filterOption === 'function' ? filterOption : defaultFilterSelectOption;
    return normalizedOptions.filter((opt) => matcher(query, opt));
  });

  const grouped = $derived(groupSelectOptions(filteredOptions));

  const optionLabelMap = $derived.by(() => {
    const map = new Map<string | number, string>();
    for (const opt of normalizedOptions) map.set(opt.value, opt.label);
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

  function commitValue(next: string | number | null | (string | number)[]): void {
    if (value !== undefined) value = next;
    else internalValue = next;
    onchange?.(next);
    onChange?.(next);
  }

  function selectOption(opt: SelectOptionItem): void {
    if (disabled || opt.disabled) return;
    if (isMultiple) {
      const exists = selectedArray.includes(opt.value);
      const next = exists ? selectedArray.filter((v) => v !== opt.value) : [...selectedArray, opt.value];
      commitValue(next);
      return;
    }
    commitValue(opt.value);
    open = false;
    query = '';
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
    const next = isMultiple ? [] : null;
    commitValue(next);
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
    } else {
      commitValue(trimmed);
      open = false;
      query = '';
    }
  }

  function handleTriggerKeydown(event: KeyboardEvent): void {
    if (disabled) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        open = true;
        activeIndex = 0;
        return;
      }
      if (filteredOptions.length > 0) {
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        activeIndex = (activeIndex + delta + filteredOptions.length) % filteredOptions.length;
      }
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (canCreateQuery && activeIndex === -1) {
        createCurrent();
      } else {
        const activeOption = filteredOptions[activeIndex];
        if (activeOption) selectOption(activeOption);
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      open = false;
    } else if (event.key === 'Backspace' && isMultiple && !query && selectedArray.length > 0) {
      const last = selectedArray.at(-1);
      if (last !== undefined) removeTag(last);
    }
  }
</script>

<div
  class={cn('svadmin-rich-select relative inline-flex w-full', className)}
  data-svadmin-component="RichSelect"
  data-size={resolvedSize}
  data-variant={resolvedVariant}
  data-status={status}
>
  <Popover.Root bind:open onOpenChange={(nextOpen) => { if (!nextOpen) query = ''; }}>
    <Popover.Trigger {disabled}>
      {#snippet child({ props })}
        <div
          {...props}
          {id}
          role="combobox"
          tabindex={disabled ? -1 : 0}
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-haspopup="listbox"
          aria-label={ariaLabel ?? placeholder ?? i18n.t('field.selectPlaceholder')}
          aria-disabled={disabled || undefined}
          aria-invalid={status === 'error' || undefined}
          data-size={resolvedSize}
          data-variant={resolvedVariant}
          data-status={status}
          class={cn(
            'svadmin-select svadmin-rich-select__trigger flex min-h-8 w-full items-center justify-between gap-1.5 rounded-sm border border-input bg-background px-2.5 py-1 text-sm text-foreground transition-colors cursor-pointer',
            disabled && 'cursor-not-allowed opacity-60',
            status === 'error' && 'border-destructive',
            status === 'warning' && 'border-warning',
          )}
          onkeydown={handleTriggerKeydown}
        >
          <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            {#if isMultiple && selectedArray.length > 0}
              {@const visible = maxTagCount !== undefined ? selectedArray.slice(0, maxTagCount) : selectedArray}
              {#each visible as val (val)}
                {@const lbl = optionLabelMap.get(val) ?? String(val)}
                {#if renderTag}
                  {@render renderTag({ value: val, label: lbl, closable: !disabled, onClose: () => removeTag(val) })}
                {:else}
                  <span class="svadmin-rich-select__tag inline-flex items-center gap-1 rounded-xs border border-border bg-muted px-1.5 py-0.5 text-xs text-foreground">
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
              {/each}
              {#if maxTagCount !== undefined && selectedArray.length > maxTagCount}
                <span class="inline-flex items-center rounded-xs border border-border bg-background px-1.5 py-0.5 text-xs text-muted-foreground">
                  +{selectedArray.length - maxTagCount}
                </span>
              {/if}
            {:else if !isMultiple && selectedArray[0] !== undefined}
              {@const firstVal = selectedArray[0]}
              <span class="truncate text-foreground">{optionLabelMap.get(firstVal) ?? String(firstVal)}</span>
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
            <ChevronDown class={cn('size-3.5 text-muted-foreground transition-transform', open && 'rotate-180')} />
          </div>
        </div>
      {/snippet}
    </Popover.Trigger>

    <Popover.Content align="start" class="svadmin-rich-select__dropdown w-(--bits-popover-anchor-width,16rem) p-1">
      {#if effectiveShowSearch}
        <div class="flex items-center gap-1.5 border-b border-border px-2 pb-1.5 pt-1 mb-1">
          <Search class="size-3.5 shrink-0 text-muted-foreground" />
          <input
            type="search"
            class="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
            placeholder={i18n.t('common.search')}
            bind:value={query}
            oninput={(e) => {
              const v = (e.currentTarget as HTMLInputElement).value;
              onsearch?.(v);
              onSearch?.(v);
              activeIndex = 0;
            }}
            onkeydown={handleTriggerKeydown}
          />
        </div>
      {/if}
      <div id={listboxId} role="listbox" aria-multiselectable={isMultiple || undefined} class="max-h-64 overflow-y-auto">
        {#if canCreateQuery}
          <button
            type="button"
            class="flex w-full items-center gap-1.5 rounded-sm px-2 py-1.5 text-left text-xs text-primary hover:bg-accent cursor-pointer"
            onclick={createCurrent}
          >
            <Plus class="size-3.5" />
            <span>{i18n.t('common.create')} "{query.trim()}"</span>
          </button>
        {/if}
        {#if loading && filteredOptions.length === 0}
          <div class="py-4 text-center text-xs text-muted-foreground">{i18n.t('common.loading')}</div>
        {:else if filteredOptions.length === 0 && !canCreateQuery}
          <div class="py-4 text-center text-xs text-muted-foreground">{emptyText ?? i18n.t('common.noData')}</div>
        {:else}
          {#each grouped as grp, gIdx (grp.group ?? gIdx)}
            {#if grp.group}
              <div class="px-2 py-1 text-[11px] font-medium text-muted-foreground">{grp.group}</div>
            {/if}
            {#each grp.items as entry (`${typeof entry.opt.value}:${entry.opt.value}`)}
              {@const isSelected = selectedArray.includes(entry.opt.value)}
              <button
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={entry.opt.disabled}
                class={cn(
                  'flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-xs transition-colors cursor-pointer',
                  isSelected ? 'bg-accent text-accent-foreground font-medium' : 'text-foreground hover:bg-muted/60',
                  entry.opt.disabled && 'cursor-not-allowed opacity-50',
                )}
                onclick={() => selectOption(entry.opt)}
              >
                <span class="min-w-0 flex-1 truncate">
                  {#if renderOption}
                    {@render renderOption(entry.opt, isSelected)}
                  {:else}
                    {entry.opt.label}
                  {/if}
                </span>
                {#if isSelected}
                  <Check class="size-3.5 shrink-0 text-primary" />
                {/if}
              </button>
            {/each}
          {/each}
        {/if}
      </div>
    </Popover.Content>
  </Popover.Root>
</div>
