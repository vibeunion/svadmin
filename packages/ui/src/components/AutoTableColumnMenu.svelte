<script lang="ts">
  import type { Column, TableFeatures } from '@tanstack/table-core';
  import { column_getCanPin, column_getIsPinned, column_pin } from '@tanstack/table-core/static-functions';
  import type { FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { SlidersHorizontal, ArrowUp, ArrowDown, ArrowLeftToLine, ArrowRightToLine, PinOff, GripVertical } from '@lucide/svelte';
  import * as DropdownMenu from './ui/dropdown-menu/index.js';
  import TooltipButton from './TooltipButton.svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import { Input } from './ui/input/index.js';
  import { componentText } from './component-messages.js';
  import { isColumnCheckboxDisabled, isColumnPinDisabled } from './auto-table-helpers.js';
  import type { AutoTableColumnsStateConfig } from './auto-table-types.js';
  import type { TableRecord } from './table-contract';

  let {
    dataLeafColumns,
    visibleFields,
    columnVisibility,
    columnsState,
    onSetVisibility,
    onSetVisibilityBatch,
    onMoveOrder,
    onReorderColumns,
    onResetColumns,
    onTogglePin,
    onUnpin,
    resizableColumns,
    hasColumnSizing,
    onResetSizing,
  }: {
    dataLeafColumns: Column<TableFeatures, TableRecord, unknown>[];
    visibleFields: FieldDefinition[];
    columnVisibility: Record<string, boolean>;
    columnsState?: AutoTableColumnsStateConfig | undefined;
    onSetVisibility: (columnId: string, visible: boolean) => void;
    onSetVisibilityBatch?: ((updates: Record<string, boolean>) => void) | undefined;
    onMoveOrder: (columnId: string, delta: -1 | 1) => void;
    onReorderColumns?: ((fromId: string, toId: string) => void) | undefined;
    onResetColumns?: (() => void) | undefined;
    onTogglePin: (column: Column<TableFeatures, TableRecord, unknown>, targetSide: 'start' | 'end') => void;
    onUnpin?: ((column: Column<TableFeatures, TableRecord, unknown>) => void) | undefined;
    resizableColumns: boolean;
    hasColumnSizing: boolean;
    onResetSizing: () => void;
  } = $props();

  const i18n = useTranslation();
  let filterText = $state('');
  let draggedId = $state<string | null>(null);

  const filteredColumns = $derived(
    filterText.trim()
      ? dataLeafColumns.filter((col) => {
          const q = filterText.trim().toLowerCase();
          const label = visibleFields.find((f) => f.key === col.id)?.label ?? col.id;
          return label.toLowerCase().includes(q) || col.id.toLowerCase().includes(q);
        })
      : dataLeafColumns,
  );
  const allVisible = $derived(dataLeafColumns.every((col) => columnVisibility[col.id] ?? true));

  function toggleAllVisibility(next: boolean): void {
    const updates: Record<string, boolean> = {};
    dataLeafColumns.forEach((col, idx) => {
      if (isColumnCheckboxDisabled(columnsState, visibleFields, col.id)) {
        updates[col.id] = columnVisibility[col.id] ?? true;
      } else {
        updates[col.id] = next ? true : idx === 0;
      }
    });
    if (onSetVisibilityBatch) {
      onSetVisibilityBatch(updates);
    } else {
      for (const [colId, visible] of Object.entries(updates)) {
        onSetVisibility(colId, visible);
      }
    }
  }
</script>

<DropdownMenu.Root>
  <DropdownMenu.Trigger>
    {#snippet child({ props }: { props: Record<string, unknown> })}
      <TooltipButton tooltip={i18n.t("common.columns")} variant="outline" size="sm" class="h-9 px-2.5" {...props}>
        <SlidersHorizontal class="h-4 w-4" />
      </TooltipButton>
    {/snippet}
  </DropdownMenu.Trigger>
  <DropdownMenu.Content align="end" class="w-76 p-2">
    <div class="flex items-center justify-between gap-2 pb-1.5 border-b border-border/60">
      <label class="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
        <Checkbox checked={allVisible} onCheckedChange={(v) => toggleAllVisibility(Boolean(v))} />
        <span>{i18n.t('common.columns')}</span>
      </label>
      <button
        type="button"
        class="text-xs text-primary hover:underline"
        data-column-menu-reset
        onclick={() => {
          if (onResetColumns) onResetColumns();
          else toggleAllVisibility(true);
        }}
      >
        {i18n.t('common.reset')}
      </button>
    </div>
    <div class="py-1.5">
      <Input
        type="search"
        value={filterText}
        placeholder={i18n.t('common.search')}
        class="h-7 text-xs"
        data-column-menu-search
        oninput={(e) => { filterText = (e.currentTarget as HTMLInputElement).value; }}
      />
    </div>
    {#each filteredColumns as column, colIdx (column.id)}
      {@const pinnedSide = column_getIsPinned(column)}
      {@const checkboxLocked = isColumnCheckboxDisabled(columnsState, visibleFields, column.id)}
      {@const pinLocked = isColumnPinDisabled(columnsState, visibleFields, column.id)}
      <div
        role="listitem"
        class="flex items-center gap-0.5 pe-1 rounded hover:bg-muted/40"
        draggable={!pinLocked}
        ondragstart={(e) => {
          if (pinLocked) return;
          draggedId = column.id;
          e.dataTransfer?.setData('text/plain', column.id);
        }}
        ondragover={(e) => {
          if (draggedId && draggedId !== column.id && !pinLocked) e.preventDefault();
        }}
        ondrop={(e) => {
          e.preventDefault();
          if (draggedId && draggedId !== column.id && !pinLocked) {
            onReorderColumns?.(draggedId, column.id);
          }
          draggedId = null;
        }}
        ondragend={() => { draggedId = null; }}
      >
        <GripVertical class="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 cursor-grab ms-1" aria-hidden="true" />
        <DropdownMenu.CheckboxItem
          class="flex-1"
          disabled={checkboxLocked}
          aria-disabled={checkboxLocked ? 'true' : undefined}
          checked={columnVisibility[column.id] ?? true}
          onCheckedChange={(v: boolean) => { if (!checkboxLocked) onSetVisibility(column.id, v); }}
        >
          {visibleFields.find((f) => f.key === column.id)?.label ?? column.id}
        </DropdownMenu.CheckboxItem>
        <button
          type="button"
          class="inline-flex h-6 w-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
          disabled={colIdx === 0 || pinLocked}
          data-column-move="up"
          data-column-id={column.id}
          title={componentText(i18n, i18n.locale, 'table.moveColumnUp')}
          aria-label={componentText(i18n, i18n.locale, 'table.moveColumnUp')}
          onclick={() => onMoveOrder(column.id, -1)}
        >
          <ArrowUp class="h-3 w-3" />
        </button>
        <button
          type="button"
          class="inline-flex h-6 w-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
          disabled={colIdx >= filteredColumns.length - 1 || pinLocked}
          data-column-move="down"
          data-column-id={column.id}
          title={componentText(i18n, i18n.locale, 'table.moveColumnDown')}
          aria-label={componentText(i18n, i18n.locale, 'table.moveColumnDown')}
          onclick={() => onMoveOrder(column.id, 1)}
        >
          <ArrowDown class="h-3 w-3" />
        </button>
        {#if column_getCanPin(column)}
          <div class="inline-flex items-center rounded border border-border/50 p-0.5" data-pin-group={column.id}>
            <button
              type="button"
              disabled={pinLocked}
              data-pin-action="left"
              data-column-id={column.id}
              aria-pressed={pinnedSide === 'start'}
              class="inline-flex h-5 w-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30 {pinnedSide === 'start' ? 'bg-primary/10 text-primary' : ''}"
              title={componentText(i18n, i18n.locale, 'table.pinLeft')}
              aria-label={pinnedSide === 'start' ? componentText(i18n, i18n.locale, 'table.unpin') : componentText(i18n, i18n.locale, 'table.pinLeft')}
              onclick={() => { if (!pinLocked) onTogglePin(column, 'start'); }}
            >
              <ArrowLeftToLine class="h-3 w-3" />
            </button>
            <button
              type="button"
              disabled={pinLocked || !pinnedSide}
              data-pin-action="unpin"
              data-column-id={column.id}
              aria-pressed={!pinnedSide}
              class="inline-flex h-5 w-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
              title={componentText(i18n, i18n.locale, 'table.unpin')}
              aria-label={componentText(i18n, i18n.locale, 'table.unpin')}
              onclick={() => {
                if (pinLocked) return;
                if (onUnpin) onUnpin(column);
                else column_pin(column, false);
              }}
            >
              <PinOff class="h-3 w-3" />
            </button>
            <button
              type="button"
              disabled={pinLocked}
              data-pin-action="right"
              data-column-id={column.id}
              aria-pressed={pinnedSide === 'end'}
              class="inline-flex h-5 w-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30 {pinnedSide === 'end' ? 'bg-primary/10 text-primary' : ''}"
              title={componentText(i18n, i18n.locale, 'table.pinRight')}
              aria-label={pinnedSide === 'end' ? componentText(i18n, i18n.locale, 'table.unpin') : componentText(i18n, i18n.locale, 'table.pinRight')}
              onclick={() => { if (!pinLocked) onTogglePin(column, 'end'); }}
            >
              <ArrowRightToLine class="h-3 w-3" />
            </button>
          </div>
        {/if}
      </div>
    {/each}
    {#if resizableColumns && hasColumnSizing}
      <DropdownMenu.Separator />
      <DropdownMenu.Item onclick={onResetSizing}>
        {componentText(i18n, i18n.locale, 'table.resetWidths')}
      </DropdownMenu.Item>
    {/if}
  </DropdownMenu.Content>
</DropdownMenu.Root>
