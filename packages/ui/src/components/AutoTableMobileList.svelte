<script lang="ts">
  import type { FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import type { Snippet } from 'svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import CanAccess from './CanAccess.svelte';
  import FieldDisplay from './FieldDisplay.svelte';
  import type { TableRecord } from './table-contract';

  interface MobileRowEntry {
    id: string | number;
    rowKeyId: string;
    record: TableRecord;
    selected: boolean;
    canSelect: boolean;
    disabledTip: string | undefined;
  }

  let {
    entries,
    visibleFields,
    isColumnVisible,
    customColumns,
    defaultCellRenderer,
    rowActions,
    defaultRowActions,
    emptyState,
    defaultEmptyState,
    selectionColumnVisible,
    selectionMode,
    hasBatchSelectionHandler,
    resourceName,
    primaryKey = 'id',
    onToggleSelect,
    clonePlainValue,
  }: {
    entries: MobileRowEntry[];
    visibleFields: FieldDefinition[];
    isColumnVisible: (key: string) => boolean;
    customColumns?: Record<string, Snippet<[{ value: unknown; record: Record<string, unknown> }]>> | undefined;
    defaultCellRenderer?: Snippet<[{ field: FieldDefinition; value: unknown; record: Record<string, unknown> }]> | undefined;
    rowActions?: Snippet<[{ record: Record<string, unknown>; id: string | number }]> | undefined;
    defaultRowActions: Snippet<[string | number]>;
    emptyState?: Snippet | undefined;
    defaultEmptyState: Snippet;
    selectionColumnVisible: boolean;
    selectionMode: 'checkbox' | 'radio';
    hasBatchSelectionHandler: boolean;
    resourceName: string;
    primaryKey?: string | undefined;
    onToggleSelect: (rowKeyId: string) => void;
    clonePlainValue: (value: unknown) => unknown;
  } = $props();

  const i18n = useTranslation();
</script>

<div class="svadmin-auto-table__mobile space-y-3 p-2">
  {#each entries as entry (entry.rowKeyId)}
    <div
      class="rounded-[20px] shadow-[0_4px_20px_rgb(0,0,0,0.03)] ring-1 ring-border/20 bg-card p-5 transition-all {entry.selected ? 'ring-2 ring-primary/50 bg-primary/5' : ''}"
    >
      <div class="flex items-center justify-between mb-3">
        <div class="flex items-center gap-2">
          {#if selectionColumnVisible}
            {#if selectionMode === 'radio'}
              <input
                type="radio"
                class="svadmin-table-radio h-4 w-4 cursor-pointer accent-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
                name={`svadmin-table-mobile-radio-${resourceName}`}
                aria-label={i18n.t('common.selectRow', { id: entry.id })}
                checked={entry.selected}
                disabled={!entry.canSelect}
                title={entry.disabledTip}
                onchange={() => onToggleSelect(entry.rowKeyId)}
              />
            {:else if hasBatchSelectionHandler}
              <span title={entry.disabledTip}>
                <Checkbox
                  aria-label={i18n.t('common.selectRow', { id: entry.id })}
                  checked={entry.selected}
                  disabled={!entry.canSelect}
                  onCheckedChange={() => onToggleSelect(entry.rowKeyId)}
                />
              </span>
            {:else}
              <CanAccess resource={resourceName} action="delete" params={{ id: entry.id }}>
                <span title={entry.disabledTip}>
                  <Checkbox
                    aria-label={i18n.t('common.selectRow', { id: entry.id })}
                    checked={entry.selected}
                    disabled={!entry.canSelect}
                    onCheckedChange={() => onToggleSelect(entry.rowKeyId)}
                  />
                </span>
              </CanAccess>
            {/if}
          {/if}
          <span class="text-xs font-mono text-muted-foreground">#{entry.id}</span>
        </div>
        <div class="flex items-center gap-1">
          {#if rowActions}
            {@render rowActions({ record: entry.record, id: entry.id })}
          {:else}
            {@render defaultRowActions(entry.id)}
          {/if}
        </div>
      </div>
      <div class="space-y-2">
        {#each visibleFields.filter((field) => isColumnVisible(field.key)).slice(0, 6) as field (field.key)}
          {@const value = entry.record[field.key]}
          {@const customColumn = customColumns?.[field.key]}
          <div class="flex items-start justify-between gap-4">
            <span class="text-xs font-medium text-muted-foreground shrink-0">{field.label}</span>
            <span class="text-sm text-end truncate max-w-[60%]">
              {#if customColumn}
                {@render customColumn({ value: clonePlainValue(value), record: entry.record })}
              {:else if defaultCellRenderer && field}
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
  {:else}
    <div class="text-center py-10 text-muted-foreground">
      {#if emptyState}
        {@render emptyState()}
      {:else}
        {@render defaultEmptyState()}
      {/if}
    </div>
  {/each}
</div>
