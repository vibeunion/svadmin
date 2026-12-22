<script lang="ts">
  import { untrack } from 'svelte';
  import type { FieldDefinition } from '@svadmin/core';
  import { cn } from '../utils.js';
  import EditableTable from './EditableTable.svelte';
  import type { EditableTableColumn } from './editable-table-helpers.js';
  import { buildNewEditableTableRow } from './editable-table-runtime.js';
  import {
    resolveEditableTableFieldColumns,
    resolveEditableTableFieldRowKey,
    resolveEditableTableRowsValidator,
    validateEditableTableRows,
    type EditableTableRowsValidator,
  } from './form-editable-table-field.js';

  interface Props {
    field: FieldDefinition;
    value: unknown;
    onchange: (next: Record<string, unknown>[]) => void;
    disabled?: boolean | undefined;
    invalid?: boolean | undefined;
    errorId?: string | undefined;
    validateRows?: EditableTableRowsValidator | undefined;
    rowKey?: string | undefined;
    allowAdd?: boolean | undefined;
    allowDelete?: boolean | undefined;
    enableMatrixPaste?: boolean | undefined;
    editableMode?: 'always' | 'single' | 'multiple' | 'cell' | undefined;
    title?: string | undefined;
    class?: string | undefined;
  }

  let {
    field,
    value,
    onchange,
    disabled = false,
    invalid = false,
    errorId,
    validateRows: validateRowsProp,
    rowKey: rowKeyProp,
    allowAdd: allowAddProp,
    allowDelete: allowDeleteProp,
    enableMatrixPaste,
    editableMode = 'always',
    title,
    class: className = '',
  }: Props = $props();

  function normalizeRows(input: unknown): Record<string, unknown>[] {
    if (!Array.isArray(input)) return [];
    return input.filter(
      (entry): entry is Record<string, unknown> =>
        typeof entry === 'object' && entry !== null && !Array.isArray(entry),
    ).map((entry) => ({ ...entry }));
  }

  let rows = $state<Record<string, unknown>[]>(untrack(() => normalizeRows(value)));
  let lastEmitted: unknown = untrack(() => value);

  $effect(() => {
    if (value === lastEmitted) return;
    lastEmitted = value;
    rows = normalizeRows(value);
  });

  const rawColumns = $derived<EditableTableColumn[]>(resolveEditableTableFieldColumns(field));
  const columns = $derived(
    disabled
      ? rawColumns.map((column) => ({ ...column, readonly: true }))
      : rawColumns,
  );
  const rowKey = $derived(rowKeyProp ?? resolveEditableTableFieldRowKey(field));
  const rowsValidator = $derived(resolveEditableTableRowsValidator(field, validateRowsProp));
  const validation = $derived(validateEditableTableRows(rawColumns, rows, {
    rowKey,
    required: field.required,
    fieldLabel: field.label || field.key,
    validateRows: rowsValidator,
  }));
  const hasErrors = $derived(validation.errors.length > 0);
  const showError = $derived(hasErrors || invalid);

  function emitRows(next: Record<string, unknown>[]): void {
    rows = next;
    lastEmitted = next;
    onchange(next);
  }

  function updateCell(rowIndex: number, columnKey: string, nextValue: unknown): void {
    if (disabled) return;
    const current = rows[rowIndex];
    if (!current) return;
    const next = [...rows];
    next[rowIndex] = { ...current, [columnKey]: nextValue };
    emitRows(next);
  }

  const editor = $derived({
    rows,
    errors: validation.cellErrors,
    onCell: (rowIndex: number, columnKey: string, nextValue: unknown) => {
      updateCell(rowIndex, columnKey, nextValue);
    },
    onAdd: () => {
      if (disabled || !(allowAddProp ?? true)) return;
      const newRow = buildNewEditableTableRow({
        columns: rawColumns,
        rowKey,
        recordCreatorProps: false,
      });
      emitRows([...rows, newRow]);
    },
    onDelete: (rowIndex: number) => {
      if (disabled || !(allowDeleteProp ?? true)) return;
      emitRows(rows.filter((_, index) => index !== rowIndex));
    },
    onReorder: (_fromIndex: number, _toIndex: number, next: Record<string, unknown>[]) => {
      if (disabled) return;
      emitRows(next);
    },
  });
</script>

<div
  class={cn('space-y-2', className)}
  data-svadmin-component="FormEditableTableField"
  data-svadmin-editable-table-field={field.key}
  data-invalid={showError ? 'true' : undefined}
>
  <EditableTable
    title={title ?? field.label ?? field.key}
    {columns}
    {editor}
    {rowKey}
    {editableMode}
    allowAdd={!disabled && (allowAddProp ?? true)}
    allowDelete={!disabled && (allowDeleteProp ?? true)}
    enableMatrixPaste={enableMatrixPaste ?? true}
    onchange={(next) => emitRows(next)}
  />

  {#if hasErrors && validation.message}
    <p
      id={errorId}
      role="alert"
      data-form-editable-table-error
      data-error-descriptor={validation.message}
      class="text-destructive text-[0.8125rem]"
    >
      {validation.message}
    </p>
  {/if}
  {#if hasErrors && validation.errors.length > 1}
    <ul class="space-y-0.5 text-xs text-destructive" data-form-editable-table-error-list>
      {#each validation.errors as error (`${error.rowIndex}:${error.columnKey}:${error.message}`)}
        <li>{error.descriptor}</li>
      {/each}
    </ul>
  {/if}
</div>
