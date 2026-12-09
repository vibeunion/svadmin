<script lang="ts">
  import type { Snippet } from 'svelte';
  import { GripVertical } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { resolveValueEnumEntry, type ValueEnumMap } from '@svadmin/core';
  import FieldDisplay from './FieldDisplay.svelte';
  import Spin from './Spin.svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import { resolveRowId } from './auto-table-helpers.js';
  import { computeLeafStickyMeta } from './data-table-helpers.js';
  import { cn } from '../utils.js';

  export interface DraggableTableColumn {
    key: string;
    label: string;
    width?: string;
    align?: 'left' | 'center' | 'right';
    fixed?: 'left' | 'right' | undefined;
    ellipsis?: boolean;
    tooltip?: string;
    valueType?: string;
    type?: string;
    valueEnum?: ValueEnumMap;
    options?: Array<{ label: string; value: string | number }>;
    render?: Snippet<[{ item: Record<string, unknown>; index: number; value: unknown }]>;
  }

  interface Props {
    columns: DraggableTableColumn[];
    items?: Record<string, unknown>[];
    dataSource?: Record<string, unknown>[];
    rowKey?: string;
    dragSortKey?: string | undefined;
    dragSortHandlerRender?: Snippet<[{ rowData: Record<string, unknown>; index: number; id: string | number }]> | undefined;
    selectable?: boolean;
    selectedKeys?: (string | number)[];
    disabled?: boolean;
    loading?: boolean;
    size?: 'mini' | 'small' | 'default' | 'large';
    bordered?: boolean;
    emptyText?: string;
    treeGuard?: boolean | undefined;
    parentKeyField?: string | undefined;
    childrenColumnName?: string | undefined;
    allowCrossParentDrag?: boolean | undefined;
    onreorder?: (reorderedItems: Record<string, unknown>[]) => void;
    onReorder?: (reorderedItems: Record<string, unknown>[]) => void;
    onRowReorder?: (fromIndex: number, toIndex: number, reorderedItems: Record<string, unknown>[]) => void | Promise<void>;
    onBlockedReorder?: (fromIndex: number, toIndex: number, reason: 'cross-parent' | 'tree-parent') => void;
    onSelectionChange?: (keys: (string | number)[]) => void;
    class?: string;
  }

  let {
    columns,
    items = $bindable([]),
    dataSource,
    rowKey = 'id',
    dragSortKey,
    dragSortHandlerRender,
    selectable = false,
    selectedKeys = $bindable<(string | number)[]>([]),
    disabled = false,
    loading = false,
    size = 'default',
    bordered = false,
    emptyText,
    treeGuard,
    parentKeyField = 'parentId',
    childrenColumnName = 'children',
    allowCrossParentDrag = false,
    onreorder,
    onReorder,
    onRowReorder,
    onBlockedReorder,
    onSelectionChange,
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
  const rows = $derived(dataSource ?? items);

  let draggedIndex = $state<number | null>(null);
  let overIndex = $state<number | null>(null);
  let dropPosition = $state<'before' | 'after' | null>(null);

  function rowId(item: Record<string, unknown>, index: number): string | number {
    const resolved = resolveRowId(item, rowKey);
    return resolved !== '' ? resolved : index;
  }

  function hasTreeShape(item: Record<string, unknown>): boolean {
    const children = item[childrenColumnName];
    return (Array.isArray(children) && children.length > 0)
      || item[parentKeyField] !== undefined
      || item['parentKey'] !== undefined
      || typeof item['depth'] === 'number';
  }

  const effectiveTreeGuard = $derived(treeGuard ?? rows.some(hasTreeShape));

  function getRowParentKey(item: Record<string, unknown>): string {
    const raw = item[parentKeyField] ?? item['parentKey'];
    return raw === undefined || raw === null ? '__root__' : String(raw);
  }

  function isDropBlocked(fromIndex: number | null, toIndex: number): boolean {
    if (!effectiveTreeGuard || allowCrossParentDrag || fromIndex === null) return false;
    const fromItem = rows[fromIndex];
    const toItem = rows[toIndex];
    if (!fromItem || !toItem) return false;
    return getRowParentKey(fromItem) !== getRowParentKey(toItem)
      || (typeof fromItem['depth'] === 'number' && typeof toItem['depth'] === 'number' && fromItem['depth'] !== toItem['depth']);
  }

  function commitReorder(from: number, to: number): void {
    if (disabled || from === to || to < 0 || to >= rows.length) return;
    if (isDropBlocked(from, to)) {
      onBlockedReorder?.(from, to, 'cross-parent');
      return;
    }
    const nextItems = [...rows];
    const [moved] = nextItems.splice(from, 1);
    if (!moved) return;
    nextItems.splice(to, 0, moved);
    if (dataSource === undefined) {
      items = nextItems;
    }
    onreorder?.(nextItems);
    onReorder?.(nextItems);
    void onRowReorder?.(from, to, nextItems);
  }

  function handleDragStart(index: number, e: DragEvent) {
    if (disabled) return;
    draggedIndex = index;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(index));
    }
  }

  function handleDragOver(index: number, e: DragEvent) {
    if (disabled) return;
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    overIndex = index;
    if (e.currentTarget instanceof HTMLElement && e.clientY > 0) {
      const rect = e.currentTarget.getBoundingClientRect();
      dropPosition = rect.height > 0 && e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    } else {
      dropPosition = index < draggedIndex ? 'before' : 'after';
    }
  }

  function handleDrop(index: number, e: DragEvent) {
    e.preventDefault();
    if (disabled || draggedIndex === null || draggedIndex === index) {
      draggedIndex = null;
      overIndex = null;
      dropPosition = null;
      return;
    }
    commitReorder(draggedIndex, index);
    draggedIndex = null;
    overIndex = null;
    dropPosition = null;
  }

  function handleDragEnd() {
    draggedIndex = null;
    overIndex = null;
    dropPosition = null;
  }

  function handleHandleKeydown(index: number, event: KeyboardEvent): void {
    if (disabled) return;
    if (event.key === 'ArrowUp' && index > 0) {
      event.preventDefault();
      commitReorder(index, index - 1);
    } else if (event.key === 'ArrowDown' && index < rows.length - 1) {
      event.preventDefault();
      commitReorder(index, index + 1);
    }
  }

  function toggleRowSelection(id: string | number): void {
    if (disabled) return;
    const next = selectedKeys.includes(id)
      ? selectedKeys.filter((k) => k !== id)
      : [...selectedKeys, id];
    selectedKeys = next;
    onSelectionChange?.(next);
  }

  const allRowIds = $derived(rows.map((item, idx) => rowId(item, idx)));
  const allSelected = $derived(allRowIds.length > 0 && allRowIds.every((id) => selectedKeys.includes(id)));
  const someSelected = $derived(allRowIds.some((id) => selectedKeys.includes(id)) && !allSelected);

  function toggleSelectAll(): void {
    if (disabled) return;
    const next = allSelected ? [] : [...allRowIds];
    selectedKeys = next;
    onSelectionChange?.(next);
  }

  const stickyMeta = $derived(
    computeLeafStickyMeta(
      columns.map((c) => ({ key: c.key, width: c.width, fixed: c.fixed })),
      {
        hasExpandCol: !dragSortKey,
        expandWidth: 40,
        hasSelectionCol: selectable,
        selectionFixed: false,
        selectionWidth: 40,
        resizedWidths: {},
      },
    ),
  );
  const cellPadClass = $derived(
    size === 'mini'
      ? 'px-2 py-1 text-xs'
      : size === 'small'
        ? 'px-3 py-1.5 text-xs'
        : size === 'large'
          ? 'px-5 py-3 text-sm'
          : 'px-4 py-2.5',
  );
</script>

<div
  data-svadmin-component="DraggableRowTable"
  data-size={size}
  data-bordered={bordered ? 'true' : undefined}
  class={cn('w-full rounded-md border border-border bg-card shadow-xs overflow-hidden text-xs', className)}
>
  <Spin {loading}>
  <div class="overflow-x-auto">
  <table class="w-full text-start border-collapse">
    <thead class="bg-muted/40 font-semibold text-muted-foreground border-b border-border/60 select-none">
      <tr>
        {#if selectable}
          <th class={cn('w-10 text-center', cellPadClass, bordered && 'border-e border-border')}>
            <Checkbox
              aria-label={i18n.t('common.selectAll')}
              checked={allSelected}
              indeterminate={someSelected}
              {disabled}
              onCheckedChange={toggleSelectAll}
            />
          </th>
        {/if}
        {#if !dragSortKey}
          <th class={cn('w-10 text-center', cellPadClass, bordered && 'border-e border-border')}>#</th>
        {/if}
        {#each columns as col, colIdx (col.key)}
          {@const colSticky = stickyMeta.columnMeta[colIdx]}
          <th
            data-sticky={col.fixed}
            data-sticky-edge={colSticky?.edge}
            style={colSticky?.style ?? (col.width ? `width: ${col.width};` : undefined)}
            title={col.tooltip}
            class={cn(
              cellPadClass,
              col.align === 'center' && 'text-center',
              col.align === 'right' && 'text-end',
              col.fixed && 'sticky z-20 bg-muted/40',
              bordered && 'border-e border-border last:border-e-0',
            )}
          >
            {col.label}
          </th>
        {/each}
      </tr>
    </thead>
    <tbody class="divide-y divide-border/40">
      {#each rows as item, index (rowId(item, index))}
        {@const id = rowId(item, index)}
        {@const isDragging = draggedIndex === index}
        {@const isOver = overIndex === index}
        {@const dropBlocked = isOver && isDropBlocked(draggedIndex, index)}
        {@const isTreeRow = effectiveTreeGuard && hasTreeShape(item)}
        {@const isSelected = selectedKeys.includes(id)}
        <tr
          data-row-id={String(id)}
          data-dragging={isDragging ? 'true' : undefined}
          data-drag-ghost={isDragging ? 'true' : undefined}
          data-tree-row={isTreeRow ? 'true' : undefined}
          data-drop-blocked={dropBlocked ? 'true' : undefined}
          data-drop-position={isOver && !dropBlocked && dropPosition ? dropPosition : undefined}
          ondragstart={(e) => {
            if (disabled) return;
            const fromHandle = e.target instanceof Element && Boolean(e.target.closest('[data-drag-handle]'));
            if (fromHandle || e.target === e.currentTarget) handleDragStart(index, e);
            else e.preventDefault();
          }}
          ondragover={(e) => handleDragOver(index, e)}
          ondrop={(e) => handleDrop(index, e)}
          ondragend={handleDragEnd}
          class={cn(
            'transition-colors',
            disabled ? 'bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)]' : '',
            isDragging ? 'opacity-45 bg-primary/5 ring-1 ring-primary/40 shadow-sm' : !disabled && 'hover:bg-muted/20',
            isSelected && 'bg-primary/5',
            dropBlocked ? 'bg-destructive/5 border-y border-destructive/40 cursor-not-allowed' : '',
            !dropBlocked && isOver && dropPosition === 'before' ? 'border-t-2 border-t-primary bg-primary/5' : '',
            !dropBlocked && isOver && dropPosition === 'after' ? 'border-b-2 border-b-primary bg-primary/5' : '',
          )}
        >
          {#if selectable}
            <td class="px-2 py-2.5 text-center">
              <Checkbox
                aria-label={String(id)}
                checked={isSelected}
                {disabled}
                onCheckedChange={() => toggleRowSelection(id)}
              />
            </td>
          {/if}
          {#if !dragSortKey}
            <td class="px-2 py-2.5 text-center">
              <button
                type="button"
                draggable={!disabled}
                {disabled}
                data-drag-handle={String(id)}
                data-svadmin-row-drag-handle={String(id)}
                aria-label={`Reorder row ${index + 1}`}
                class="inline-flex items-center justify-center rounded p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:text-[var(--svadmin-text-4)] disabled:cursor-not-allowed cursor-grab"
                ondragstart={(e) => handleDragStart(index, e)}
                ondragend={handleDragEnd}
                onkeydown={(e) => handleHandleKeydown(index, e)}
              >
                {#if dragSortHandlerRender}
                  {@render dragSortHandlerRender({ rowData: item, index, id })}
                {:else}
                  <GripVertical class="h-4 w-4" aria-hidden="true" />
                {/if}
              </button>
            </td>
          {/if}
          {#each columns as col, colIdx (col.key)}
            {@const cellValue = item[col.key]}
            {@const fieldType = col.valueType ?? col.type}
            {@const isHandleCol = dragSortKey === col.key}
            {@const colSticky = stickyMeta.columnMeta[colIdx]}
            <td
              data-sticky={col.fixed}
              data-sticky-edge={colSticky?.edge}
              style={colSticky?.style}
              class={cn(
                cellPadClass,
                'font-medium text-foreground',
                col.align === 'center' && 'text-center',
                col.align === 'right' && 'text-end',
                col.ellipsis && 'max-w-[200px] truncate',
                col.fixed && 'sticky z-10 bg-card',
                bordered && 'border-e border-border last:border-e-0',
              )}
            >
              <div class={isHandleCol ? 'flex items-center gap-1.5' : undefined}>
                {#if isHandleCol}
                  <button
                    type="button"
                    draggable={!disabled}
                    {disabled}
                    data-drag-handle={String(id)}
                    data-svadmin-row-drag-handle={String(id)}
                    data-drag-sort-key={dragSortKey}
                    aria-label={`Reorder row ${index + 1}`}
                    class="inline-flex shrink-0 items-center justify-center rounded p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:text-[var(--svadmin-text-4)] disabled:cursor-not-allowed cursor-grab"
                    ondragstart={(e) => handleDragStart(index, e)}
                    ondragend={handleDragEnd}
                    onkeydown={(e) => handleHandleKeydown(index, e)}
                  >
                    {#if dragSortHandlerRender}
                      {@render dragSortHandlerRender({ rowData: item, index, id })}
                    {:else}
                      <GripVertical class="h-4 w-4" aria-hidden="true" />
                    {/if}
                  </button>
                {/if}
                {#if col.render}
                  {@render col.render({ item, index, value: cellValue })}
                {:else if fieldType}
                  <FieldDisplay type={fieldType} value={cellValue} {...(col.options ? { options: col.options } : {})} />
                {:else if col.valueEnum && cellValue !== undefined && cellValue !== null}
                  {@const enumEntry = resolveValueEnumEntry(col.valueEnum, String(cellValue))}
                  <span>{enumEntry?.text ?? String(cellValue)}</span>
                {:else}
                  {cellValue ?? '—'}
                {/if}
              </div>
            </td>
          {/each}
        </tr>
      {/each}

      {#if rows.length === 0}
        <tr>
          <td colspan={columns.length + (dragSortKey ? 0 : 1) + (selectable ? 1 : 0)} class="py-8 text-center text-muted-foreground">
            {emptyText ?? i18n.t('common.noData')}
          </td>
        </tr>
      {/if}
    </tbody>
  </table>
  </div>
  </Spin>
</div>
