<script lang="ts">
  import {
    filterCatalogOptions,
    formatCatalogOptionEcho,
    resolveCatalogEchoLabel,
    resolveCatalogEnterCommitCode,
    type CatalogComboboxOption,
    type CatalogRetainedOption,
  } from './catalog-combobox-helpers.js';

  export interface CatalogComboboxProps {
    value?: string;
    options: readonly CatalogComboboxOption[];
    retainedOption?: CatalogRetainedOption | null | undefined;
    placeholder?: string | undefined;
    emptyText?: string | undefined;
    ariaLabel?: string | undefined;
    density?: 'comfortable' | 'default' | 'compact' | undefined;
    showCodePrefix?: boolean | undefined;
    disabled?: boolean | undefined;
    allowClear?: boolean | undefined;
    clearCode?: string | undefined;
    maxResults?: number | undefined;
    class?: string | undefined;
    onchange?: ((code: string) => void) | undefined;
    oncommit?: ((code: string) => void) | undefined;
  }

  let {
    value = $bindable(''),
    options,
    retainedOption = null,
    placeholder = '输入编码或名称检索…',
    emptyText = '无匹配目录项',
    ariaLabel,
    density = 'comfortable',
    showCodePrefix = true,
    disabled = false,
    allowClear = true,
    clearCode = '',
    maxResults = 120,
    class: className = '',
    onchange,
    oncommit,
  }: CatalogComboboxProps = $props();

  const listboxId = $props.id();
  let open = $state(false);
  let searchDraft = $state('');
  let isFiltering = $state(false);
  let highlightedIndex = $state(0);

  const echoLabel = $derived(resolveCatalogEchoLabel(value, options, retainedOption, showCodePrefix));
  const isRetainedArchived = $derived(
    Boolean(value && value !== clearCode && !options.some((item) => item.code === value) && retainedOption?.code === value),
  );
  const filteredOptions = $derived(
    filterCatalogOptions(options, isFiltering ? searchDraft : '', maxResults),
  );
  const densityHeightClass = $derived(
    density === 'compact' ? 'h-8 text-xs' : density === 'default' ? 'h-9 text-sm' : 'h-11 text-sm',
  );

  function openDropdown(): void {
    if (disabled) return;
    open = true;
    isFiltering = false;
    searchDraft = echoLabel;
    const currentIdx = filteredOptions.findIndex((item) => item.code === value);
    highlightedIndex = currentIdx >= 0 ? currentIdx : 0;
  }

  function closeDropdown(): void {
    open = false;
    isFiltering = false;
    searchDraft = echoLabel;
  }

  function selectCode(nextCode: string, viaKeyboardCommit = false): void {
    if (disabled) return;
    const changed = value !== nextCode;
    value = nextCode;
    open = false;
    isFiltering = false;
    if (changed) onchange?.(nextCode);
    if (viaKeyboardCommit) oncommit?.(nextCode);
  }

  function handleInput(event: Event): void {
    const target = event.currentTarget as HTMLInputElement;
    searchDraft = target.value;
    isFiltering = true;
    open = true;
    highlightedIndex = 0;
    if (allowClear && target.value.trim() === '' && value !== clearCode) {
      value = clearCode;
      onchange?.(clearCode);
    }
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (disabled || event.isComposing) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        openDropdown();
        return;
      }
      if (filteredOptions.length > 0) {
        highlightedIndex = (highlightedIndex + 1) % filteredOptions.length;
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openDropdown();
        return;
      }
      if (filteredOptions.length > 0) {
        highlightedIndex = (highlightedIndex - 1 + filteredOptions.length) % filteredOptions.length;
      }
    } else if (event.key === 'Enter') {
      if (!open) return;
      const committed = resolveCatalogEnterCommitCode(filteredOptions, highlightedIndex);
      if (committed !== null) {
        event.preventDefault();
        selectCode(committed, true);
      }
    } else if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        closeDropdown();
      }
    }
  }
</script>

<div
  class={`relative w-full min-w-0 ${className}`.trim()}
  data-slot="catalog-combobox"
  data-svadmin-component="CatalogCombobox"
  data-density={density}
>
  <div class="relative flex items-center">
    <input
      type="text"
      role="combobox"
      aria-label={ariaLabel || placeholder}
      aria-expanded={open}
      aria-controls={listboxId}
      aria-autocomplete="list"
      {disabled}
      title={disabled ? '当前不可修改。' : undefined}
      {placeholder}
      value={open && isFiltering ? searchDraft : echoLabel}
      class={`w-full rounded-md border border-input bg-background px-3 pr-16 text-foreground transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${densityHeightClass}`}
      onfocus={openDropdown}
      onblur={() => closeDropdown()}
      oninput={handleInput}
      onkeydown={handleKeydown}
    />
    {#if isRetainedArchived}
      <span
        class="pointer-events-none absolute right-8 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
        data-slot="catalog-combobox-retained-badge"
      >
        历史项
      </span>
    {/if}
    {#if allowClear && value && value !== clearCode && !disabled}
      <button
        type="button"
        aria-label="清除所选目录项"
        class="absolute right-2 inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
        onmousedown={(event) => {
          event.preventDefault();
          selectCode(clearCode);
        }}
      >
        ×
      </button>
    {/if}
  </div>

  {#if open}
    <ul
      id={listboxId}
      role="listbox"
      class="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md"
      data-slot="catalog-combobox-list"
    >
      {#if filteredOptions.length === 0}
        <li class="px-3 py-2 text-sm text-muted-foreground" role="presentation">{emptyText}</li>
      {:else}
        {#each filteredOptions as item, index (item.code)}
          <li
            role="option"
            aria-selected={item.code === value}
            aria-disabled={item.disabled ? 'true' : undefined}
            class={`flex cursor-pointer items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-sm select-none ${
              item.disabled
                ? 'cursor-not-allowed opacity-50'
                : index === highlightedIndex
                  ? 'bg-accent text-accent-foreground'
                  : 'hover:bg-accent/60'
            }`}
            onmouseenter={() => {
              highlightedIndex = index;
            }}
            onmousedown={(event) => {
              event.preventDefault();
              if (!item.disabled) selectCode(item.code);
            }}
          >
            <span class="truncate">{formatCatalogOptionEcho(item, showCodePrefix)}</span>
            {#if item.badge}
              <span class="shrink-0 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{item.badge}</span>
            {/if}
          </li>
        {/each}
      {/if}
    </ul>
  {/if}
</div>
