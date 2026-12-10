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
  import type { AutoTableColumnField } from './auto-table-types.js';
  import { clonePlainValue, copyTableRecordForKey } from './auto-table-helpers.js';
  import type { TableRecord } from './table-contract.js';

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
    rowNumber?: number | undefined;
    columnEmptyText?: string | false | undefined;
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
    rowNumber,
    columnEmptyText,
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
  {@const rowSaving = editableConfig ? editableCtrl.isSaving(id) : false}
  {@const rowError = editableConfig ? editableCtrl.getRowError(id) : undefined}
  {#snippet editableSaveDom()}
    <Button size="xs" variant="default" disabled={rowSaving} data-editable-save={String(id)} onclick={() => void editableCtrl.saveRow(id, record)}>
      {rowSaving ? '...' : i18n.t('common.save')}
    </Button>
  {/snippet}
  {#snippet editableCancelDom()}
    <Button size="xs" variant="outline" disabled={rowSaving} data-editable-cancel={String(id)} onclick={() => editableCtrl.cancelRow(id, record)}>
      {i18n.t('common.cancel')}
    </Button>
  {/snippet}
  {#snippet editableDeleteDom()}
    {#if editableConfig?.onDelete}
      <Button size="xs" variant="ghost" class="text-destructive" disabled={rowSaving} data-editable-delete={String(id)} onclick={() => void editableCtrl.deleteRow(id, record)}>
        {i18n.t('common.delete')}
      </Button>
    {/if}
  {/snippet}
  <div class="flex flex-col items-end gap-0.5">
    <div class="flex items-center justify-end gap-1">
      {#if editableConfig && editableCtrl.isEditing(id)}
        {#if editableConfig.actionRender}
          {@render editableConfig.actionRender({
            row: editableCtrl.getDraftRow(id, record),
            record,
            key: id,
            isNew: editableCtrl.isNew(id),
            saving: rowSaving,
            dom: {
              save: editableSaveDom,
              cancel: editableCancelDom,
              ...(editableConfig.onDelete ? { delete: editableDeleteDom } : {}),
            },
            save: () => editableCtrl.saveRow(id, record),
            cancel: () => editableCtrl.cancelRow(id, record),
            remove: () => editableCtrl.deleteRow(id, record),
          })}
        {:else}
          {@render editableSaveDom()}
          {@render editableCancelDom()}
          {#if editableConfig.onDelete}
            {@render editableDeleteDom()}
          {/if}
        {/if}
      {:else}
        {#if editableConfig}<Button size="xs" variant="ghost" data-editable-start={String(id)} onclick={() => editableCtrl.startEdit(id, record)}>{i18n.t('common.edit')}</Button>{/if}
        {#if rowActions}{@render rowActions({ record, id })}{:else}{@render defaultRowActions(id)}{/if}
      {/if}
    </div>
    {#if rowError}
      <span class="text-[11px] text-destructive" role="alert" data-editable-error={String(id)}>{rowError}</span>
    {/if}
  </div>
{:else}
  {@const field = visibleFields.find((f) => f.key === cell.column.id) as AutoTableColumnField | undefined}
  {@const customColumn = field ? customColumns?.[field.key] : undefined}
  {@const colEditable = field?.editable === undefined
    ? true
    : typeof field.editable === 'function'
      ? field.editable(cell_getValue(cell), record, rowNumber ? rowNumber - 1 : 0)
      : field.editable !== false}
  {#if editableConfig && editableCtrl.isEditing(id) && field && field.key !== primaryKey && field.key !== 'id' && colEditable}
    {@const cellError = editableCtrl.getCellError(id, field.key)}
    {@const effectiveCellError = cellError ?? editableCtrl.getRowError(id)}
    <AutoTableEditableCell
      {field}
      {primaryKey}
      record={editableCtrl.getDraftRow(id, record)}
      form={editableCtrl.getRowForm(id, record)}
      rowIndex={rowNumber ? rowNumber - 1 : 0}
      error={effectiveCellError}
      value={editableCtrl.getDraftValue(id, field.key, cell_getValue(cell) ?? field.initialValue)}
      onchange={(v: unknown) => editableCtrl.updateDraft(id, field.key, v)}
    />
    {#if cellError}
      <span class="block text-[11px] text-destructive mt-0.5" role="alert" data-editable-cell-error={field.key}>{cellError}</span>
    {/if}
  {:else if customColumn}
    {@render customColumn({ value: clonePlainValue(cell_getValue(cell)), record: copyTableRecordForKey(record, primaryKey) })}
  {:else if defaultCellRenderer && field}
    {@render defaultCellRenderer({ field, value: clonePlainValue(cell_getValue(cell)), record: copyTableRecordForKey(record, primaryKey) })}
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
  {:else if field?.key === primaryKey || field?.key === 'id'}
    <span class="block truncate font-mono text-xs" title={String(cell_getValue(cell) ?? '—')}>{cell_getValue(cell) ?? '—'}</span>
  {:else if field}
    {@const cellVal = (field.type === 'index' || field.type === 'indexBorder') && (cell_getValue(cell) === undefined || cell_getValue(cell) === null) && rowNumber !== undefined ? rowNumber : cell_getValue(cell)}
    <AutoTableCellDisplay {field} value={cellVal} {columnEmptyText} />
  {/if}
{/if}
