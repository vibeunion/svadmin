<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { FieldDefinition } from '@svadmin/core';
  import type { Row, TableFeatures } from '@tanstack/table-core';
  import { Checkbox } from './ui/checkbox/index.js';
  import CanAccess from './CanAccess.svelte';
  import FieldDisplay from './FieldDisplay.svelte';
  import type { TableRecord } from './table-contract';

  interface CardRowEntry {
    row: Row<TableFeatures, TableRecord>;
    id: string | number;
    record: Record<string, unknown>;
  }

  interface Props {
    entries: CardRowEntry[];
    visibleFields: FieldDefinition[];
    isColumnVisible: (key: string) => boolean;
    customColumns?: Record<string, Snippet<[{ value: unknown; record: Record<string, unknown> }]>> | undefined;
    defaultCellRenderer?: Snippet<[{ field: FieldDefinition; value: unknown; record: Record<string, unknown> }]> | undefined;
    cardRender?: Snippet<[{ record: Record<string, unknown>; id: string | number; selected: boolean; toggleSelect: () => void }]> | undefined;
    rowActions?: Snippet<[{ record: Record<string, unknown>; id: string | number }]> | undefined;
    defaultRowActions: Snippet<[string | number]>;
    emptyState?: Snippet | undefined;
    defaultEmptyState: Snippet;
    selectionColumnVisible: boolean;
    selectionMode: 'checkbox' | 'radio';
    showBatchCheckbox: boolean;
    resourceName: string;
    primaryKey?: string | undefined;
    selectRowLabel: (id: string | number) => string;
    rowIsSelected: (rowId: string) => boolean;
    isRowSelectableRecord: (record: TableRecord) => boolean;
    rowDisabledTooltip: (record: TableRecord) => string | undefined;
    toggleRowSelection: (row: Row<TableFeatures, TableRecord>) => void;
    clonePlainValue: (value: unknown) => unknown;
  }

  let {
    entries,
    visibleFields,
    isColumnVisible,
    customColumns,
    defaultCellRenderer,
    cardRender,
    rowActions,
    defaultRowActions,
    emptyState,
    defaultEmptyState,
    selectionColumnVisible,
    selectionMode,
    showBatchCheckbox,
    resourceName,
    primaryKey = 'id',
    selectRowLabel,
    rowIsSelected,
    isRowSelectableRecord,
    rowDisabledTooltip,
    toggleRowSelection,
    clonePlainValue,
  }: Props = $props();
</script>

<div class="p-4" data-svadmin-table-card-grid>
  {#if entries.length > 0}
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {#each entries as entry (entry.row.id)}
        {@const selected = rowIsSelected(entry.row.id)}
        {#if cardRender}
          {@render cardRender({
            record: entry.record,
            id: entry.id,
            selected,
            toggleSelect: () => toggleRowSelection(entry.row),
          })}
        {:else}
          {@const rowCanSelect = isRowSelectableRecord(entry.row.original)}
          {@const disabledTip = rowDisabledTooltip(entry.row.original)}
          <div
            data-svadmin-table-card={String(entry.id)}
            class="rounded-md border border-border bg-card p-4 shadow-xs transition-colors in-data-[svadmin-surface-style=carded]:rounded-[var(--svadmin-card-radius,var(--radius))] in-data-[svadmin-surface-style=carded]:bg-[var(--svadmin-card-bg,var(--card))] in-data-[svadmin-surface-style=carded]:p-[var(--svadmin-card-padding,var(--svadmin-space-4))] [.layout-clean-flat_&]:w-full [.layout-clean-flat_&]:max-w-full [.layout-clean-flat_&]:min-w-0 {selected ? 'ring-2 ring-primary bg-primary/5' : ''}"
          >
            <div class="mb-3 flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                {#if selectionColumnVisible}
                  {#if selectionMode === 'radio'}
                    <input
                      type="radio"
                      class="h-4 w-4 cursor-pointer accent-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
                      name={`svadmin-table-card-radio-${resourceName}`}
                      aria-label={selectRowLabel(entry.id)}
                      checked={selected}
                      disabled={!rowCanSelect}
                      title={disabledTip}
                      onchange={() => toggleRowSelection(entry.row)}
                    />
                  {:else if showBatchCheckbox}
                    <span title={disabledTip}>
                      <Checkbox
                        aria-label={selectRowLabel(entry.id)}
                        checked={selected}
                        disabled={!rowCanSelect}
                        onCheckedChange={() => toggleRowSelection(entry.row)}
                      />
                    </span>
                  {:else}
                    <CanAccess resource={resourceName} action="delete" params={{ id: entry.id }}>
                      <span title={disabledTip}>
                        <Checkbox
                          aria-label={selectRowLabel(entry.id)}
                          checked={selected}
                          disabled={!rowCanSelect}
                          onCheckedChange={() => toggleRowSelection(entry.row)}
                        />
                      </span>
                    </CanAccess>
                  {/if}
                {/if}
                <span class="font-mono text-xs text-muted-foreground">#{entry.id}</span>
              </div>
              <div class="flex items-center gap-1">
                {#if rowActions}
                  {@render rowActions({ record: entry.record, id: entry.id })}
                {:else}
                  {@render defaultRowActions(entry.id)}
                {/if}
              </div>
            </div>
            <div class="space-y-1.5">
              {#each visibleFields.filter((field) => isColumnVisible(field.key)).slice(0, 6) as field (field.key)}
                {@const value = entry.record[field.key]}
                {@const customColumn = customColumns?.[field.key]}
                <div class="flex items-start justify-between gap-3">
                  <span class="shrink-0 text-xs font-medium text-muted-foreground">{field.label}</span>
                  <span class="max-w-[65%] truncate text-end text-sm">
                    {#if customColumn}
                      {@render customColumn({ value: clonePlainValue(value), record: entry.record })}
                    {:else if defaultCellRenderer}
                      {@render defaultCellRenderer({ field, value: clonePlainValue(value), record: entry.record })}
                    {:else if field.key === primaryKey || field.key === 'id'}
                      {entry.id}
                    {:else}
                      <FieldDisplay type={field.type} {value} options={field.options} resourceName={field.resource} />
                    {/if}
                  </span>
                </div>
              {/each}
            </div>
          </div>
        {/if}
      {/each}
    </div>
  {:else}
    <div class="py-10 text-center text-muted-foreground">
      {#if emptyState}
        {@render emptyState()}
      {:else}
        {@render defaultEmptyState()}
      {/if}
    </div>
  {/if}
</div>
