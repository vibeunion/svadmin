<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { valueEnumToOptions, type FieldDefinition, type CrudOperator } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Popover from './ui/popover/index.js';
  import { Button } from './ui/button/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import { Filter, Check, RotateCcw, Search } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import type { ColumnHeaderFilterDropdownContext } from './auto-table-types.js';

  interface Props {
    field: FieldDefinition;
    currentValue?: unknown;
    currentOperator?: CrudOperator;
    /** 在选项超过阈值或显式开启时显示选项搜索框 */
    filterSearch?: boolean | undefined;
    /** 自定义筛选下拉弹层（透传 value/operator/apply/clear/close） */
    filterDropdown?: Snippet<[ColumnHeaderFilterDropdownContext]> | undefined;
    onapply?: (operator: CrudOperator, value: unknown) => void;
    onclear?: () => void;
    class?: string;
  }

  let {
    field,
    currentValue,
    currentOperator = 'contains',
    filterSearch,
    filterDropdown,
    onapply,
    onclear,
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
  let open = $state(false);
  let operator = $state<CrudOperator>(untrack(() => currentOperator));
  let filterVal = $state<string>(untrack(() => (Array.isArray(currentValue) ? '' : String(currentValue ?? ''))));
  let selectedValues = $state<string[]>(
    untrack(() => {
      if (Array.isArray(currentValue)) return currentValue.map((item) => String(item));
      if (currentValue !== undefined && currentValue !== null && String(currentValue).trim().length > 0) {
        return [String(currentValue)];
      }
      return [];
    }),
  );
  let optionSearchQuery = $state('');

  const hasActiveFilter = $derived(
    Array.isArray(currentValue)
      ? currentValue.length > 0
      : currentValue !== undefined && currentValue !== null && String(currentValue).trim().length > 0,
  );
  const selectOptions = $derived(
    field.options ?? (field.valueEnum ? valueEnumToOptions(field.valueEnum) : undefined),
  );
  const isMultiSelectOptions = $derived(
    Boolean((field.type === 'select' || field.valueEnum) && selectOptions && selectOptions.length > 0),
  );
  const showOptionSearch = $derived(
    Boolean(isMultiSelectOptions && (filterSearch === true || (filterSearch !== false && (selectOptions?.length ?? 0) > 5))),
  );
  const filteredSelectOptions = $derived.by(() => {
    if (!selectOptions) return [];
    const q = optionSearchQuery.trim().toLowerCase();
    if (!q) return selectOptions;
    return selectOptions.filter((opt) =>
      String(opt.label).toLowerCase().includes(q) || String(opt.value).toLowerCase().includes(q),
    );
  });

  $effect(() => {
    if (!open) return;
    operator = currentOperator;
    if (Array.isArray(currentValue)) {
      selectedValues = currentValue.map((item) => String(item));
      filterVal = '';
    } else if (currentValue !== undefined && currentValue !== null && String(currentValue).trim().length > 0) {
      selectedValues = [String(currentValue)];
      filterVal = String(currentValue);
    } else {
      selectedValues = [];
      filterVal = '';
    }
  });

  const applicableOperators = $derived.by(() => {
    switch (field.type) {
      case 'number':
      case 'currency':
        return [
          { value: 'eq' as const, label: i18n.t('headerFilter.op.eqNum') },
          { value: 'gt' as const, label: i18n.t('headerFilter.op.gt') },
          { value: 'gte' as const, label: i18n.t('headerFilter.op.gte') },
          { value: 'lt' as const, label: i18n.t('headerFilter.op.lt') },
          { value: 'lte' as const, label: i18n.t('headerFilter.op.lte') },
        ];
      case 'date':
        return [
          { value: 'eq' as const, label: i18n.t('headerFilter.op.onDate') },
          { value: 'gte' as const, label: i18n.t('headerFilter.op.afterOrOn') },
          { value: 'lte' as const, label: i18n.t('headerFilter.op.beforeOrOn') },
        ];
      case 'boolean':
        return [
          { value: 'eq' as const, label: i18n.t('headerFilter.op.is') },
        ];
      default:
        return [
          { value: 'contains' as const, label: i18n.t('headerFilter.op.contains') },
          { value: 'eq' as const, label: i18n.t('headerFilter.op.equals') },
          { value: 'ne' as const, label: i18n.t('headerFilter.op.notEquals') },
        ];
    }
  });

  function toggleOptionValue(val: string, checked: boolean) {
    if (checked) {
      if (!selectedValues.includes(val)) selectedValues = [...selectedValues, val];
    } else {
      selectedValues = selectedValues.filter((item) => item !== val);
    }
  }

  function handleApply(overrideOp?: CrudOperator, overrideVal?: unknown) {
    if (overrideVal !== undefined) {
      onapply?.(overrideOp ?? operator, overrideVal);
      open = false;
      return;
    }
    if (isMultiSelectOptions) {
      if (selectedValues.length === 0) {
        handleClear();
        return;
      }
      if (selectedValues.length === 1) {
        onapply?.(overrideOp ?? 'eq', selectedValues[0]);
      } else {
        onapply?.(overrideOp ?? 'in', [...selectedValues]);
      }
      open = false;
      return;
    }
    let finalVal: unknown = filterVal.trim();
    if (field.type === 'number' || field.type === 'currency') {
      const num = Number(finalVal);
      finalVal = isNaN(num) ? finalVal : num;
    }
    onapply?.(overrideOp ?? operator, finalVal);
    open = false;
  }

  function handleClear() {
    filterVal = '';
    selectedValues = [];
    optionSearchQuery = '';
    onclear?.();
    open = false;
  }
</script>

<Popover.Root bind:open>
  <Popover.Trigger>
    {#snippet child({ props })}
      <button
        {...props}
        type="button"
        data-column-header-filter={field.key}
        data-filter-active={hasActiveFilter ? 'true' : undefined}
        class={cn(
          'inline-flex items-center justify-center h-6 w-6 rounded-[2px] transition-colors cursor-pointer',
          hasActiveFilter
            ? 'bg-primary/15 text-primary'
            : 'text-muted-foreground/60 hover:text-foreground hover:bg-muted/50',
          className
        )}
        aria-label={i18n.t('headerFilter.filterField', { label: field.label })}
      >
        <Filter class="h-3.5 w-3.5" />
      </button>
    {/snippet}
  </Popover.Trigger>
  <Popover.Content class="w-64 rounded-[4px] p-3 text-sm" align="start" data-column-header-filter-popover={field.key}>
    {#if filterDropdown}
      {@render filterDropdown({
        field,
        value: isMultiSelectOptions ? selectedValues : filterVal,
        operator,
        setValue: (next) => {
          if (Array.isArray(next)) {
            selectedValues = next.map((item) => String(item));
          } else {
            filterVal = String(next ?? '');
          }
        },
        setOperator: (next) => { operator = next; },
        apply: (op, val) => handleApply(op, val),
        clear: handleClear,
        close: () => { open = false; },
      })}
    {:else}
      <div class="space-y-3">
        <div class="font-medium text-foreground pb-1.5 border-b border-border/60 truncate" title={i18n.t('headerFilter.filterField', { label: field.label })}>
          {i18n.t('headerFilter.filterField', { label: field.label })}
        </div>

        {#if !isMultiSelectOptions}
          <div class="space-y-1">
            <label class="block text-xs text-muted-foreground" for="header_filter_op_{field.key}">{i18n.t('headerFilter.operator')}</label>
            <select data-size="compact"
              id="header_filter_op_{field.key}"
              bind:value={operator}
              class="svadmin-select h-8 w-full"
            >
              {#each applicableOperators as op (op.value)}
                <option value={op.value}>{op.label}</option>
              {/each}
            </select>
          </div>
        {/if}

        <div class="space-y-1.5">
          {#if !isMultiSelectOptions}
            <label class="block text-xs text-muted-foreground" for="header_filter_val_{field.key}">{i18n.t('headerFilter.value')}</label>
          {/if}
          {#if isMultiSelectOptions && selectOptions}
            {#if showOptionSearch}
              <div class="relative">
                <Search class="pointer-events-none absolute start-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  type="search"
                  data-header-filter-search={field.key}
                  bind:value={optionSearchQuery}
                  placeholder={i18n.t('headerFilter.searchPlaceholder', { label: field.label })}
                  class="h-7.5 w-full rounded-[2px] border border-input bg-background ps-7 pe-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>
            {/if}
            <div class="max-h-48 space-y-1 overflow-y-auto py-0.5" role="group" aria-label={field.label} data-header-filter-options={field.key}>
              {#if filteredSelectOptions.length === 0}
                <p class="py-2 text-center text-xs text-muted-foreground">{i18n.t('common.noData', { defaultValue: 'No data' })}</p>
              {:else}
                {#each filteredSelectOptions as opt (opt.value)}
                  {@const optValue = String(opt.value)}
                  {@const checked = selectedValues.includes(optValue)}
                  <label class="flex cursor-pointer items-center gap-2 rounded-[2px] px-1.5 py-1 text-sm text-foreground hover:bg-muted/60">
                    <Checkbox
                      {checked}
                      aria-label={opt.label}
                      onCheckedChange={(next) => toggleOptionValue(optValue, Boolean(next))}
                    />
                    <span class="truncate">{opt.label}</span>
                  </label>
                {/each}
              {/if}
            </div>
          {:else if field.type === 'boolean'}
            <select data-size="compact"
              id="header_filter_val_{field.key}"
              bind:value={filterVal}
              class="svadmin-select h-8 w-full"
            >
              <option value="">{i18n.t('common.all')}</option>
              <option value="true">{i18n.t('common.yesTrue')}</option>
              <option value="false">{i18n.t('common.noFalse')}</option>
            </select>
          {:else if field.type === 'date'}
            <input
              id="header_filter_val_{field.key}"
              type="date"
              lang={i18n.locale}
              bind:value={filterVal}
              class="h-8 w-full rounded-[2px] border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          {:else}
            <input
              id="header_filter_val_{field.key}"
              type="text"
              bind:value={filterVal}
              placeholder={i18n.t('headerFilter.searchPlaceholder', { label: field.label })}
              onkeydown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApply();
                }
              }}
              class="h-8 w-full rounded-[2px] border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          {/if}
        </div>

        <div class="flex items-center justify-between pt-2 border-t border-border/60">
          <Button
            variant="ghost"
            size="sm"
            class="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
            onclick={handleClear}
          >
            <RotateCcw class="h-3 w-3" />
            {i18n.t('common.clear', { defaultValue: 'Clear' })}
          </Button>
          <Button size="sm" class="h-7 px-2.5 text-xs gap-1" onclick={() => handleApply()}>
            <Check class="h-3 w-3" />
            {i18n.t('common.apply', { defaultValue: 'Apply' })}
          </Button>
        </div>
      </div>
    {/if}
  </Popover.Content>
</Popover.Root>
