<script lang="ts">
  import type { Snippet } from 'svelte';
  import { GripVertical } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { resolveValueEnumEntry, type ValueEnumMap } from '@svadmin/core';
  import FieldDisplay from './FieldDisplay.svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import { cn } from '../utils.js';

  export interface DraggableTableColumn {
    key: string;
    label: string;
    width?: string;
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
    selectable?: boolean;
    selectedKeys?: (string | number)[];
    disabled?: boolean;
    emptyText?: string;
    onreorder?: (reorderedItems: Record<string, unknown>[]) => void;
    onReorder?: (reorderedItems: Record<string, unknown>[]) => void;
    onSelectionChange?: (keys: (string | number)[]) => void;
    class?: string;
  }

  let {
    columns,
    items = $bindable([]),
    dataSource,
    rowKey = 'id',
    selectable = false,
    selectedKeys = $bindable<(string | number)[]>([]),
    disabled = false,
    emptyText,
    onreorder,
    onReorder,
    onSelectionChange,
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
  const rows = $derived(dataSource ?? items);

  let draggedIndex = $state<number | null>(null);
  let overIndex = $state<number | null>(null);

  function rowId(item: Record<string, unknown>, index: number): string | number {
    const raw = item[rowKey];
    return typeof raw === 'string' || typeof raw === 'number' ? raw : index;
  }

  function commitReorder(from: number, to: number): void {
    if (disabled || from === to || to < 0 || to >= rows.length) return;
    const nextItems = [...rows];
    const [moved] = nextItems.splice(from, 1);
    if (!moved) return;
    nextItems.splice(to, 0, moved);
    items = nextItems;
    onreorder?.(nextItems);
    onReorder?.(nextItems);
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
  }

  function handleDrop(index: number, e: DragEvent) {
    e.preventDefault();
    if (disabled || draggedIndex === null || draggedIndex === index) {
      draggedIndex = null;
      overIndex = null;
      return;
    }
    commitReorder(draggedIndex, index);
    draggedIndex = null;
    overIndex = null;
  }

  function handleDragEnd() {
    draggedIndex = null;
    overIndex = null;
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
</script>

<div
  data-svadmin-component="DraggableRowTable"
  class={cn('w-full rounded-md border border-border bg-card shadow-xs overflow-hidden text-xs', className)}
>
  <table class="w-full text-start border-collapse">
    <thead class="bg-muted/40 font-semibold text-muted-foreground border-b border-border/60 select-none">
      <tr>
        {#if selectable}
          <th class="w-10 px-2 py-2.5 text-center">
            <Checkbox
              aria-label={i18n.t('common.selectAll')}
              checked={allSelected}
              indeterminate={someSelected}
              {disabled}
              onCheckedChange={toggleSelectAll}
            />
          </th>
        {/if}
        <th class="w-10 px-2 py-2.5 text-center">#</th>
        {#each columns as col (col.key)}
          <th style={col.width ? `width: ${col.width};` : ''} class="px-4 py-2.5">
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
        {@const isSelected = selectedKeys.includes(id)}
        <tr
          draggable={!disabled}
          data-row-id={String(id)}
          ondragstart={(e) => handleDragStart(index, e)}
          ondragover={(e) => handleDragOver(index, e)}
          ondrop={(e) => handleDrop(index, e)}
          ondragend={handleDragEnd}
          class={cn(
            'transition-colors select-none',
            disabled ? 'cursor-not-allowed bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)]' : 'cursor-move',
            isDragging ? 'opacity-30 bg-muted/50' : !disabled && 'hover:bg-muted/20',
            isSelected && 'bg-primary/5',
            isOver ? 'border-t-2 border-primary bg-primary/5' : ''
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
          <td class="px-2 py-2.5 text-center">
            <button
              type="button"
              {disabled}
              data-drag-handle={String(id)}
              aria-label={`Reorder row ${index + 1}`}
              class="inline-flex items-center justify-center rounded p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:text-[var(--svadmin-text-4)] disabled:cursor-not-allowed"
              onkeydown={(e) => handleHandleKeydown(index, e)}
            >
              <GripVertical class="h-4 w-4" aria-hidden="true" />
            </button>
          </td>
          {#each columns as col (col.key)}
            {@const cellValue = item[col.key]}
            {@const fieldType = col.valueType ?? col.type}
            <td class="px-4 py-2.5 font-medium text-foreground">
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
            </td>
          {/each}
        </tr>
      {/each}

      {#if rows.length === 0}
        <tr>
          <td colspan={columns.length + 1 + (selectable ? 1 : 0)} class="py-8 text-center text-muted-foreground">
            {emptyText ?? i18n.t('common.noData')}
          </td>
        </tr>
      {/if}
    </tbody>
  </table>
</div>
