<script lang="ts" generics="T extends Record<string, unknown> = Record<string, unknown>">
  import { ArrowDown, ArrowUp, ArrowUpDown, ChevronsDownUp, ChevronsUpDown, Filter } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import * as TableUI from './ui/table/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import {
    computeGroupStickyMeta,
    type DataTableColumn,
    type DataTableRowSelection,
    type DataTableSorterState,
    type HeaderCellMeta,
    type StickyColMeta,
  } from './data-table-helpers.js';

  interface Props {
    headerRows: HeaderCellMeta<DataTableColumn<T>>[][];
    leafColumns: DataTableColumn<T>[];
    stickyMeta: {
      expandStyle?: string | undefined;
      selectionStyle?: string | undefined;
      selectionEdge?: 'left' | undefined;
      columnMeta: StickyColMeta[];
    };
    hasDetailExpandCol: boolean;
    showExpandAll?: boolean | undefined;
    allRowsExpanded?: boolean | undefined;
    expandableRowCount?: number | undefined;
    onToggleExpandAll?: (() => void) | undefined;
    hasCellBorder: boolean;
    stickyHeader: boolean;
    rowSelection?: DataTableRowSelection<T> | undefined;
    allPageChecked: boolean;
    somePageChecked: boolean;
    selectableCount: number;
    sortState: DataTableSorterState;
    effectiveFilters: Readonly<Record<string, (string | number | boolean)[]>>;
    openFilterKey: string | null;
    resizable: boolean;
    resizedWidths: Readonly<Record<string, number>>;
    onSelectAll: (checked: boolean) => void;
    onToggleSort: (col: DataTableColumn<T>, leafIndex: number) => void;
    onToggleFilterPopup: (colKey: string, triggerEl: HTMLElement) => void;
    onStartResize: (event: PointerEvent, col: DataTableColumn<T>, colKey: string) => void;
    onResizeKeydown: (event: KeyboardEvent, col: DataTableColumn<T>, colKey: string) => void;
  }

  let {
    headerRows,
    leafColumns,
    stickyMeta,
    hasDetailExpandCol,
    showExpandAll = false,
    allRowsExpanded = false,
    expandableRowCount = 0,
    onToggleExpandAll,
    hasCellBorder,
    stickyHeader,
    rowSelection,
    allPageChecked,
    somePageChecked,
    selectableCount,
    sortState,
    effectiveFilters,
    openFilterKey,
    resizable,
    resizedWidths,
    onSelectAll,
    onToggleSort,
    onToggleFilterPopup,
    onStartResize,
    onResizeKeydown,
  }: Props = $props();
</script>

<TableUI.Header class={cn(stickyHeader && 'sticky top-0 z-10 bg-card')}>
  {#each headerRows as headerRow, headerRowIdx (headerRowIdx)}
    <TableUI.Row>
      {#if headerRowIdx === 0 && hasDetailExpandCol}
        <TableUI.Head
          rowspan={headerRows.length}
          class={cn('w-10 text-center', hasCellBorder && 'border-e border-border')}
          style={stickyMeta.expandStyle}
          aria-label="Expand"
        >
          {#if showExpandAll && onToggleExpandAll}
            <button
              type="button"
              data-testid="data-table-expand-all-btn"
              disabled={expandableRowCount === 0}
              aria-expanded={allRowsExpanded}
              aria-label={allRowsExpanded ? 'Collapse all rows' : 'Expand all rows'}
              class="inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 cursor-pointer"
              onclick={(e) => { e.stopPropagation(); onToggleExpandAll(); }}
            >
              {#if allRowsExpanded}<ChevronsDownUp class="size-3.5" aria-hidden="true" />{:else}<ChevronsUpDown class="size-3.5" aria-hidden="true" />{/if}
            </button>
          {/if}
        </TableUI.Head>
      {/if}
      {#if headerRowIdx === 0 && rowSelection}
        <TableUI.Head
          rowspan={headerRows.length}
          class={cn('w-10 text-center', hasCellBorder && 'border-e border-border')}
          style={stickyMeta.selectionStyle}
          sticky={rowSelection.fixed ? 'left' : false}
          data-sticky-edge={stickyMeta.selectionEdge}
        >
          {#if rowSelection.type !== 'radio'}
            <Checkbox
              aria-label="Select all rows"
              checked={allPageChecked}
              indeterminate={somePageChecked}
              disabled={selectableCount === 0}
              onCheckedChange={onSelectAll}
            />
          {/if}
        </TableUI.Head>
      {/if}
      {#each headerRow as cell (cell.key)}
        {@const col = cell.column}
        {@const colKey = cell.key}
        {@const headSticky = computeGroupStickyMeta(cell, leafColumns, stickyMeta)}
        {@const sortField = col.dataIndex ?? colKey}
        {@const activeOrder = sortState.field === sortField ? sortState.order : undefined}
        {@const activeFilterVals = effectiveFilters[colKey] ?? []}
        {@const canFilter = Boolean((col.filters && col.filters.length > 0) || col.filterDropdown)}
        {@const canResize = cell.isLeaf && (col.resizable ?? resizable)}
        <TableUI.Head
          colspan={cell.colSpan > 1 ? cell.colSpan : undefined}
          rowspan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
          sticky={headSticky.sticky}
          data-sticky-edge={headSticky.edge}
          aria-sort={activeOrder === 'ascend' ? 'ascending' : activeOrder === 'descend' ? 'descending' : undefined}
          class={cn(
            'relative',
            col.align === 'center' && 'text-center',
            col.align === 'right' && 'text-end',
            !cell.isLeaf && 'text-center',
            hasCellBorder && 'border-e border-border last:border-e-0',
          )}
          style={headSticky.style}
        >
          <div class={cn('inline-flex items-center gap-1.5', col.align === 'center' && 'justify-center', col.align === 'right' && 'justify-end')}>
            {#if cell.isLeaf && col.sorter}
              <button
                type="button"
                class="inline-flex items-center gap-1 font-medium text-inherit hover:text-primary cursor-pointer"
                onclick={() => onToggleSort(col, cell.leafIndex ?? 0)}
              >
                <span>{#if col.headerRender}{@render col.headerRender({ column: col })}{:else}{col.title ?? ''}{/if}</span>
                {#if activeOrder === 'ascend'}
                  <ArrowUp class="size-3.5 text-primary" aria-hidden="true" />
                {:else if activeOrder === 'descend'}
                  <ArrowDown class="size-3.5 text-primary" aria-hidden="true" />
                {:else}
                  <ArrowUpDown class="size-3.5 text-muted-foreground/60" aria-hidden="true" />
                {/if}
              </button>
            {:else}
              <span>{#if col.headerRender}{@render col.headerRender({ column: col })}{:else}{col.title ?? ''}{/if}</span>
            {/if}
            {#if cell.isLeaf && canFilter}
              <button
                type="button"
                class={cn(
                  'inline-flex items-center justify-center rounded-sm p-0.5 hover:bg-muted cursor-pointer',
                  activeFilterVals.length > 0 ? 'text-primary' : 'text-muted-foreground',
                )}
                aria-label={`Filter ${col.title ?? colKey}`}
                aria-expanded={openFilterKey === colKey}
                onclick={(e) => onToggleFilterPopup(colKey, e.currentTarget)}
              >
                <Filter class="size-3" aria-hidden="true" />
              </button>
            {/if}
          </div>
          {#if canResize}
            <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
            <span
              role="separator"
              tabindex="0"
              aria-orientation="vertical"
              aria-label={`Resize ${col.title ?? colKey}`}
              aria-valuemin={col.minWidth ?? 60}
              aria-valuemax={col.maxWidth ?? 1200}
              aria-valuenow={resizedWidths[colKey] ?? (typeof col.width === 'number' ? col.width : 120)}
              data-column-resize-handle={colKey}
              class="svadmin-data-table__resize-handle"
              onpointerdown={(e) => onStartResize(e, col, colKey)}
              onkeydown={(e) => onResizeKeydown(e, col, colKey)}
            ></span>
          {/if}
        </TableUI.Head>
      {/each}
    </TableUI.Row>
  {/each}
</TableUI.Header>
