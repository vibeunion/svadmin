<script lang="ts">
  import type { Column, TableFeatures } from '@tanstack/table-core';
  import { column_getCanPin, column_getIsPinned, column_pin } from '@tanstack/table-core/static-functions';
  import type { FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { SlidersHorizontal, ArrowUp, ArrowDown, ArrowLeftToLine, ArrowRightToLine, PinOff } from '@lucide/svelte';
  import * as DropdownMenu from './ui/dropdown-menu/index.js';
  import TooltipButton from './TooltipButton.svelte';
  import { componentText } from './component-messages.js';
  import type { TableRecord } from './table-contract';

  let {
    dataLeafColumns,
    visibleFields,
    columnVisibility,
    onSetVisibility,
    onMoveOrder,
    onTogglePin,
    resizableColumns,
    hasColumnSizing,
    onResetSizing,
  }: {
    dataLeafColumns: Column<TableFeatures, TableRecord, unknown>[];
    visibleFields: FieldDefinition[];
    columnVisibility: Record<string, boolean>;
    onSetVisibility: (columnId: string, visible: boolean) => void;
    onMoveOrder: (columnId: string, delta: -1 | 1) => void;
    onTogglePin: (column: Column<TableFeatures, TableRecord, unknown>, targetSide: 'start' | 'end') => void;
    resizableColumns: boolean;
    hasColumnSizing: boolean;
    onResetSizing: () => void;
  } = $props();

  const i18n = useTranslation();
</script>

<DropdownMenu.Root>
  <DropdownMenu.Trigger>
    {#snippet child({ props }: { props: Record<string, unknown> })}
      <TooltipButton tooltip={i18n.t("common.columns")} variant="outline" size="sm" class="h-9 px-2.5" {...props}>
        <SlidersHorizontal class="h-4 w-4" />
      </TooltipButton>
    {/snippet}
  </DropdownMenu.Trigger>
  <DropdownMenu.Content align="end" class="w-72">
    {#each dataLeafColumns as column, colIdx (column.id)}
      {@const pinnedSide = column_getIsPinned(column)}
      <div class="flex items-center gap-0.5 pr-1">
        <DropdownMenu.CheckboxItem
          class="flex-1"
          checked={columnVisibility[column.id] ?? true}
          onCheckedChange={(v: boolean) => onSetVisibility(column.id, v)}
        >
          {visibleFields.find((f) => f.key === column.id)?.label ?? column.id}
        </DropdownMenu.CheckboxItem>
        <button
          type="button"
          class="inline-flex h-6 w-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
          disabled={colIdx === 0}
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
          disabled={colIdx >= dataLeafColumns.length - 1}
          data-column-move="down"
          data-column-id={column.id}
          title={componentText(i18n, i18n.locale, 'table.moveColumnDown')}
          aria-label={componentText(i18n, i18n.locale, 'table.moveColumnDown')}
          onclick={() => onMoveOrder(column.id, 1)}
        >
          <ArrowDown class="h-3 w-3" />
        </button>
        {#if column_getCanPin(column)}
          <button
            type="button"
            class="inline-flex h-6 w-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground {pinnedSide === 'start' ? 'text-primary' : ''}"
            title={pinnedSide === 'start' ? componentText(i18n, i18n.locale, 'table.unpin') : componentText(i18n, i18n.locale, 'table.pinLeft')}
            aria-label={pinnedSide === 'start' ? componentText(i18n, i18n.locale, 'table.unpin') : componentText(i18n, i18n.locale, 'table.pinLeft')}
            onclick={() => onTogglePin(column, 'start')}
          >
            <ArrowLeftToLine class="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            class="inline-flex h-6 w-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground {pinnedSide === 'end' ? 'text-primary' : ''}"
            title={pinnedSide === 'end' ? componentText(i18n, i18n.locale, 'table.unpin') : componentText(i18n, i18n.locale, 'table.pinRight')}
            aria-label={pinnedSide === 'end' ? componentText(i18n, i18n.locale, 'table.unpin') : componentText(i18n, i18n.locale, 'table.pinRight')}
            onclick={() => onTogglePin(column, 'end')}
          >
            <ArrowRightToLine class="h-3.5 w-3.5" />
          </button>
          {#if pinnedSide}
            <button
              type="button"
              class="inline-flex h-6 w-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              title={componentText(i18n, i18n.locale, 'table.unpin')}
              aria-label={componentText(i18n, i18n.locale, 'table.unpin')}
              onclick={() => column_pin(column, false)}
            >
              <PinOff class="h-3.5 w-3.5" />
            </button>
          {/if}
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
