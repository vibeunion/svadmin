<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Info } from '@lucide/svelte';
  import type { CrudOperator } from '@svadmin/core';
  import { Button } from './ui/button/index.js';
  import * as Tooltip from './ui/tooltip/index.js';
  import ColumnHeaderFilter from './ColumnHeaderFilter.svelte';
  import type { AutoTableColumnField, ColumnHeaderFilterDropdownContext } from './auto-table-types.js';
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import {
    beginColumnDrag,
    clampColumnWidth,
    clearColumnDrag,
    estimateAutoFitColumnWidth,
    readDraggedColumnId,
  } from '../auto-table-column-layout.js';

  interface Props {
    field?: AutoTableColumnField | undefined;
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
    resizable?: boolean | undefined;
    columnWidth?: number | undefined;
    minWidth?: number | undefined;
    maxWidth?: number | undefined;
    reorderable?: boolean | undefined;
    onColumnResize?: ((columnId: string, width: number) => void) | undefined;
    onColumnReorder?: ((fromColumnId: string, toColumnId: string) => void) | undefined;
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
    resizable = false,
    columnWidth,
    minWidth,
    maxWidth,
    reorderable = false,
    onColumnResize,
    onColumnReorder,
  }: Props = $props();

  let resizing = $state(false);
  let stopActiveResize: (() => void) | undefined;

  function startPointerResize(event: PointerEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startWidth = clampColumnWidth(columnWidth ?? 150, minWidth, maxWidth);
    resizing = true;
    const handleMove = (moveEvent: PointerEvent) => {
      const nextWidth = clampColumnWidth(startWidth + (moveEvent.clientX - startX), minWidth, maxWidth);
      onColumnResize?.(columnId, nextWidth);
    };
    const cleanup = () => {
      resizing = false;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      if (stopActiveResize === cleanup) stopActiveResize = undefined;
    };
    const handleUp = (upEvent: PointerEvent) => {
      if (upEvent.clientX !== startX) {
        const nextWidth = clampColumnWidth(startWidth + (upEvent.clientX - startX), minWidth, maxWidth);
        onColumnResize?.(columnId, nextWidth);
      }
      cleanup();
    };
    stopActiveResize?.();
    stopActiveResize = cleanup;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  }

  function handleAutoFit(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const target = event.currentTarget;
    const tableEl = target instanceof HTMLElement ? target.closest('table') : null;
    onColumnResize?.(columnId, estimateAutoFitColumnWidth(tableEl, columnId, minWidth, maxWidth));
  }

  function handleDragStart(event: DragEvent): void {
    if (!reorderable) return;
    event.stopPropagation();
    beginColumnDrag(columnId);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', columnId);
      event.dataTransfer.setData('application/x-svadmin-column', columnId);
    }
  }

  function handleDragOver(event: DragEvent): void {
    if (!reorderable) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  }

  function handleDrop(event: DragEvent): void {
    if (!reorderable) return;
    event.preventDefault();
    event.stopPropagation();
    const fallback = event.dataTransfer?.getData('application/x-svadmin-column')
      || event.dataTransfer?.getData('text/plain');
    const fromColumnId = readDraggedColumnId(fallback);
    clearColumnDrag();
    if (fromColumnId && fromColumnId !== columnId) {
      onColumnReorder?.(fromColumnId, columnId);
    }
  }

  onDestroy(() => {
    stopActiveResize?.();
    clearColumnDrag();
  });

  const label = $derived(field?.label ?? columnId);
  const alignClass = $derived(
    field?.align === 'right'
      ? 'justify-end w-full'
      : field?.align === 'center'
        ? 'justify-center w-full'
        : '',
  );
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<span
  class={cn('inline-flex items-center gap-1', alignClass, reorderable && 'cursor-grab active:cursor-grabbing')}
  draggable={reorderable ? 'true' : undefined}
  data-column-draggable={reorderable ? columnId : undefined}
  ondragstart={handleDragStart}
  ondragover={handleDragOver}
  ondrop={handleDrop}
  ondragend={clearColumnDrag}
>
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
        <span
          class="svadmin-table-sort-carets inline-flex flex-col items-center justify-center"
          data-slot="table-sort-carets"
          data-sort-direction={sortDirection || 'none'}
          aria-hidden="true"
        >
          <span
            class="svadmin-table-sort-caret svadmin-table-sort-caret--up"
            data-sort-caret="up"
            data-active={sortDirection === 'asc' ? 'true' : undefined}
            style={sortDirection === 'asc' ? 'border-bottom-color: var(--primary);' : undefined}
          ></span>
          <span
            class="svadmin-table-sort-caret svadmin-table-sort-caret--down"
            data-sort-caret="down"
            data-active={sortDirection === 'desc' ? 'true' : undefined}
            style={sortDirection === 'desc' ? 'border-top-color: var(--primary);' : undefined}
          ></span>
        </span>
        <span class="svadmin-sr-only">
          {#if sortDirection === 'asc'}↑
          {:else if sortDirection === 'desc'}↓
          {:else}⇅
          {/if}
        </span>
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

  {#if resizable && field?.resizable !== false}
    <span
      role="separator"
      aria-orientation="vertical"
      aria-label={`Resize ${label}`}
      data-slot="table-column-resizer"
      data-column-resizer={columnId}
      data-resizing={resizing ? 'true' : undefined}
      class="svadmin-table-resizer"
      style="cursor: col-resize;"
      onpointerdown={startPointerResize}
      ondblclick={handleAutoFit}
    ></span>
  {/if}
</span>

<style>
  .svadmin-table-sort-caret {
    display: block;
    width: 0;
    height: 0;
    border-left: 3.5px solid transparent;
    border-right: 3.5px solid transparent;
  }
  .svadmin-table-sort-caret--up {
    border-bottom: 4.5px solid var(--muted-foreground);
    margin-bottom: 2px;
  }
  .svadmin-table-sort-caret--down {
    border-top: 4.5px solid var(--muted-foreground);
  }
</style>
