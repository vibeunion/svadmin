<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Cell, Row, TableFeatures } from '@tanstack/table-core';
  import { cell_getValue } from '@tanstack/table-core/static-functions';
  import { ChevronDown, ChevronUp } from '@lucide/svelte';
  import type { FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { definedOptions } from '@svadmin/core/options';
  import { Button } from './ui/button/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import CanAccess from './CanAccess.svelte';
  import TooltipButton from './TooltipButton.svelte';
  import InlineEdit from './InlineEdit.svelte';
  import FieldDisplay from './FieldDisplay.svelte';
  import AutoTableCellDisplay from './AutoTableCellDisplay.svelte';
  import AutoTableEditableCell from './AutoTableEditableCell.svelte';
  import type { AutoTableEditableController } from './auto-table-editable.svelte.js';
  import type { AutoTableEditableConfig } from './auto-table-enhancements.js';
  import { clonePlainValue } from './auto-table-helpers.js';
  import { copyTableRecord, type TableRecord } from './table-contract.js';

  interface Props {
    cell: Cell<TableFeatures, TableRecord, unknown>;
    row: Row<TableFeatures, TableRecord>;
    id: string | number;
    record: TableRecord;
    resourceName: string;
    primaryKey: string;
    visibleFields: readonly FieldDefinition[];
    writableFields: ReadonlySet<string>;
    canEdit: boolean;
    selectionMode: 'checkbox' | 'radio';
    hasBatchSelectionHandler: boolean;
    rowSelected: boolean;
    rowCanSelect: boolean;
    disabledTip: string | undefined;
    wrapSelectionWithSpan?: boolean;
    rowExpanded: boolean;
    editableConfig: AutoTableEditableConfig | undefined;
    editableCtrl: AutoTableEditableController;
    customColumns?: Record<string, Snippet<[{ value: unknown; record: Record<string, unknown> }]>> | undefined;
    defaultCellRenderer?: Snippet<[{ field: FieldDefinition; value: unknown; record: Record<string, unknown> }]> | undefined;
    rowActions?: Snippet<[{ record: Record<string, unknown>; id: string | number }]> | undefined;
    defaultRowActions: Snippet<[string | number]>;
    onToggleSelect: (row: Row<TableFeatures, TableRecord>) => void;
    onToggleExpand: (rowId: string) => void;
  }

  let {
    cell,
    row,
    id,
    record,
    resourceName,
    primaryKey,
    visibleFields,
    writableFields,
    canEdit,
    selectionMode,
    hasBatchSelectionHandler,
    rowSelected,
    rowCanSelect,
    disabledTip,
    wrapSelectionWithSpan = true,
    rowExpanded,
    editableConfig,
    editableCtrl,
    customColumns,
    defaultCellRenderer,
    rowActions,
    defaultRowActions,
    onToggleSelect,
    onToggleExpand,
  }: Props = $props();

  const i18n = useTranslation();
</script>

{#if cell.column.id === '_select'}
  {#if selectionMode === 'radio'}
    <input
      type="radio"
      class="svadmin-table-radio h-4 w-4 cursor-pointer accent-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
      name={`svadmin-table-radio-${resourceName}`}
      aria-label={i18n.t('common.selectRow', { id })}
      checked={rowSelected}
      disabled={!rowCanSelect}
      title={disabledTip}
      data-disabled-reason={disabledTip}
      onchange={() => onToggleSelect(row)}
    />
  {:else if hasBatchSelectionHandler}
    {#if wrapSelectionWithSpan}
      <span title={disabledTip} data-disabled-reason={disabledTip}>
        <Checkbox
          aria-label={i18n.t('common.selectRow', { id })}
          checked={rowSelected}
          disabled={!rowCanSelect}
          onCheckedChange={() => onToggleSelect(row)}
        />
      </span>
    {:else}
      <Checkbox
        aria-label={i18n.t('common.selectRow', { id })}
        checked={rowSelected}
        onCheckedChange={() => onToggleSelect(row)}
      />
    {/if}
  {:else}
    <CanAccess resource={resourceName} action="delete" params={{ id }}>
      {#if wrapSelectionWithSpan}
        <span title={disabledTip} data-disabled-reason={disabledTip}>
          <Checkbox
            aria-label={i18n.t('common.selectRow', { id })}
            checked={rowSelected}
            disabled={!rowCanSelect}
            onCheckedChange={() => onToggleSelect(row)}
          />
        </span>
      {:else}
        <Checkbox
          aria-label={i18n.t('common.selectRow', { id })}
          checked={rowSelected}
          onCheckedChange={() => onToggleSelect(row)}
        />
      {/if}
    </CanAccess>
  {/if}
{:else if cell.column.id === '_expand'}
  <TooltipButton tooltip={rowExpanded ? i18n.t('common.collapse') : i18n.t('common.expand')} variant="ghost" size="icon" class="h-7 w-7" onclick={() => onToggleExpand(row.id)}>
    {#if rowExpanded}
      <ChevronUp class="h-4 w-4" />
    {:else}
      <ChevronDown class="h-4 w-4" />
    {/if}
  </TooltipButton>
{:else if cell.column.id === '_actions'}
  <div class="flex items-center justify-end gap-1">
    {#if editableConfig && editableCtrl.isEditing(id)}
      <Button size="xs" variant="default" data-editable-save={String(id)} onclick={() => void editableCtrl.saveRow(id, record)}>{i18n.t('common.save')}</Button>
      <Button size="xs" variant="outline" data-editable-cancel={String(id)} onclick={() => editableCtrl.cancelRow(id, record)}>{i18n.t('common.cancel')}</Button>
    {:else}
      {#if editableConfig}<Button size="xs" variant="ghost" data-editable-start={String(id)} onclick={() => editableCtrl.startEdit(id, record)}>{i18n.t('common.edit')}</Button>{/if}
      {#if rowActions}{@render rowActions({ record, id })}{:else}{@render defaultRowActions(id)}{/if}
    {/if}
  </div>
{:else}
  {@const field = visibleFields.find((f) => f.key === cell.column.id)}
  {@const customColumn = field ? customColumns?.[field.key] : undefined}
  {#if editableConfig && editableCtrl.isEditing(id) && field && field.key !== primaryKey && field.key !== 'id'}
    <AutoTableEditableCell {field} value={editableCtrl.getDraftValue(id, field.key, cell_getValue(cell))} onchange={(v: unknown) => editableCtrl.updateDraft(id, field.key, v)} />
  {:else if customColumn}
    {@render customColumn({ value: clonePlainValue(cell_getValue(cell)), record: copyTableRecord(record) })}
  {:else if defaultCellRenderer && field}
    {@render defaultCellRenderer({ field, value: clonePlainValue(cell_getValue(cell)), record: copyTableRecord(record) })}
  {:else if canEdit && field && field.showInEdit !== false && writableFields.has(field.key) && field.key !== primaryKey && field.key !== 'id' && ['text', 'number', 'email', 'url'].includes(field.type)}
    <CanAccess resource={resourceName} action="edit" params={{ id }}>
      <InlineEdit
        {resourceName}
        recordId={id}
        {field}
        value={cell_getValue(cell)}
        {...definedOptions({})}
      />
      {#snippet fallback()}
        <FieldDisplay type={field.type} value={cell_getValue(cell)} options={field.options} />
      {/snippet}
    </CanAccess>
  {:else if field?.key === 'id'}
    <span class="block truncate font-mono text-xs" title={String(cell_getValue(cell) ?? '—')}>{cell_getValue(cell) ?? '—'}</span>
  {:else if field}
    <AutoTableCellDisplay {field} value={cell_getValue(cell)} />
  {/if}
{/if}
