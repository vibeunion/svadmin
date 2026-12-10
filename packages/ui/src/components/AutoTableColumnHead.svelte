<script lang="ts">
  import { Info } from '@lucide/svelte';
  import type { CrudOperator, FieldDefinition } from '@svadmin/core';
  import { Button } from './ui/button/index.js';
  import * as Tooltip from './ui/tooltip/index.js';
  import ColumnHeaderFilter from './ColumnHeaderFilter.svelte';
  import type { ColumnHeaderFilterDropdownContext } from './auto-table-types.js';
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  interface Props {
    field?: FieldDefinition | undefined;
    columnId: string;
    canSort: boolean;
    sortDirection: 'asc' | 'desc' | false;
    sortIndex?: number;
    multiSort?: boolean;
    headerFilter?: boolean;
    currentFilterValue?: unknown;
    currentFilterOperator?: CrudOperator | undefined;
    filterSearch?: boolean | undefined;
    filterDropdown?: Snippet<[ColumnHeaderFilterDropdownContext]> | undefined;
    onToggleSort: (event: MouseEvent) => void;
    onApplyFilter?: (operator: CrudOperator, value: unknown) => void;
    onClearFilter?: () => void;
  }

  let {
    field,
    columnId,
    canSort,
    sortDirection,
    sortIndex = -1,
    multiSort = false,
    headerFilter = false,
    currentFilterValue,
    currentFilterOperator,
    filterSearch,
    filterDropdown,
    onToggleSort,
    onApplyFilter,
    onClearFilter,
  }: Props = $props();

  const label = $derived(field?.label ?? columnId);
  const alignClass = $derived(
    field?.align === 'right'
      ? 'justify-end w-full'
      : field?.align === 'center'
        ? 'justify-center w-full'
        : '',
  );
</script>

<span class={cn('inline-flex items-center gap-1', alignClass)}>
  {#if canSort}
    <Button
      variant="ghost"
      size="sm"
      class="flex items-center gap-1 hover:text-foreground -ms-2 h-auto py-1 px-2 uppercase tracking-wide text-[0.7rem] font-semibold"
      data-column-sort={columnId}
      onclick={(event: MouseEvent) => onToggleSort(event)}
    >
      {label}
      <span class="inline-flex items-center gap-0.5 text-xs opacity-60">
        {#if sortDirection === 'asc'}↑
        {:else if sortDirection === 'desc'}↓
        {:else}⇅
        {/if}
        {#if multiSort && sortIndex >= 0}
          <span
            class="inline-flex size-3.5 items-center justify-center rounded-full bg-muted text-[9px] font-bold text-foreground"
            data-sort-priority={columnId}
          >{sortIndex + 1}</span>
        {/if}
      </span>
    </Button>
  {:else}
    <span>{label}</span>
  {/if}

  {#if field?.tooltip}
    <Tooltip.Root>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          <button
            {...props}
            type="button"
            class="inline-flex size-4 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            aria-label={field.tooltip}
            data-column-tooltip={field.key}
          >
            <Info class="size-3.5" aria-hidden="true" />
          </button>
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Content>{field.tooltip}</Tooltip.Content>
    </Tooltip.Root>
  {/if}

  {#if headerFilter && field && field.filterable !== false}
    <ColumnHeaderFilter
      {field}
      currentValue={currentFilterValue}
      {...(currentFilterOperator === undefined ? {} : { currentOperator: currentFilterOperator })}
      {...(filterSearch === undefined ? {} : { filterSearch })}
      {...(filterDropdown ? { filterDropdown } : {})}
      {...(onApplyFilter ? { onapply: onApplyFilter } : {})}
      {...(onClearFilter ? { onclear: onClearFilter } : {})}
    />
  {/if}
</span>
