<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { FieldDefinition } from '@svadmin/core';
  import type { AutoTableColumnField } from './auto-table-types.js';
  import type { AutoTableEditableController } from './auto-table-editable.svelte.js';
  import AutoTableEditableCell from './AutoTableEditableCell.svelte';
  import AutoTableCellDisplay from './AutoTableCellDisplay.svelte';

  interface Props {
    field: FieldDefinition;
    value: unknown;
    record: Record<string, unknown>;
    primaryKey: string;
    editableCtrl: AutoTableEditableController;
    defaultCellRenderer?:
      | Snippet<[{ field: FieldDefinition; value: unknown; record: Record<string, unknown> }]>
      | undefined;
  }

  let { field, value, record, primaryKey, editableCtrl, defaultCellRenderer }: Props = $props();

  const colField = $derived(field as AutoTableColumnField);
  const rKey = $derived(resolveRowKey(record, primaryKey));
  const colCanEdit = $derived(
    colField.key !== primaryKey
    && colField.key !== 'id'
    && (typeof colField.editable === 'function'
      ? colField.editable(value, record, 0)
      : colField.editable !== false),
  );

  function resolveRowKey(record: Record<string, unknown>, key: string): string | number {
    const candidate = record[key];
    return typeof candidate === 'string' || typeof candidate === 'number' ? candidate : String(candidate ?? '');
  }
</script>

{#if editableCtrl.isCellEditing(rKey, colField.key)}
  {@const cellErr = editableCtrl.getCellError(rKey, colField.key)}
  <div
    class="space-y-0.5"
    onkeydown={(e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        void editableCtrl.saveCell(rKey, colField.key, record);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        editableCtrl.cancelCell(rKey, colField.key, record);
      }
    }}
    role="none"
  >
    <AutoTableEditableCell
      field={colField}
      {primaryKey}
      record={editableCtrl.getDraftRow(rKey, record)}
      form={editableCtrl.getRowForm(rKey, record)}
      error={cellErr}
      value={editableCtrl.getDraftValue(rKey, colField.key, value)}
      onchange={(v: unknown) => editableCtrl.updateDraft(rKey, colField.key, v)}
    />
    {#if cellErr}
      <span class="block text-[11px] text-destructive" role="alert" data-editable-cell-error={colField.key}>{cellErr}</span>
    {/if}
  </div>
{:else if colCanEdit}
  <div
    role="button"
    tabindex="0"
    data-svadmin-editable-cell-trigger={colField.key}
    class="cursor-pointer rounded px-1 py-0.5 hover:bg-muted/50"
    onclick={() => editableCtrl.startCellEdit(rKey, colField.key, record)}
    onkeydown={(e) => {
      if (e.key === 'Enter' || e.key === 'F2') {
        e.preventDefault();
        editableCtrl.startCellEdit(rKey, colField.key, record);
      }
    }}
  >
    {#if defaultCellRenderer}
      {@render defaultCellRenderer({ field, value, record })}
    {:else}
      <AutoTableCellDisplay field={colField} value={value} />
    {/if}
  </div>
{:else if defaultCellRenderer}
  {@render defaultCellRenderer({ field, value, record })}
{:else}
  <AutoTableCellDisplay field={colField} value={value} />
{/if}
