<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';
  import { Plus, Trash2, Save, Loader2, Pencil, Check, X, GripVertical } from '@lucide/svelte';
  import type { FieldDefinition } from '@svadmin/core';
  import { componentText } from './component-messages.js';
  import FieldDisplay from './FieldDisplay.svelte';
  import FieldRenderer from './FieldRenderer.svelte';
  import { cn } from '../utils.js';

  export interface EditableTableColumn {
    key: string;
    label: string;
    type?: FieldDefinition['type'];
    options?: Array<{ label: string; value: string | number }>;
    required?: boolean;
    width?: string;
    readonly?: boolean;
    validate?: (value: unknown, row: Record<string, unknown>) => string | null;
  }

  export interface EditableTableEditor {
    rows: Record<string, unknown>[];
    errors?: Readonly<Record<string, string>>;
    saving?: boolean;
    failure?: string | null;
    onCell?: (rowIndex: number, key: string, value: unknown) => void;
    onSubmit?: () => void | Promise<void>;
    onRetry?: () => void | Promise<void>;
    onAdd?: () => void;
    onDelete?: (rowIndex: number) => void;
  }

  export interface EditableRecordCreatorProps {
    position?: 'top' | 'bottom';
    record?: () => Record<string, unknown>;
    text?: string;
  }

  interface Props {
    columns: EditableTableColumn[];
    data?: Record<string, unknown>[];
    rowKey?: string;
    allowAdd?: boolean;
    allowDelete?: boolean;
    editableMode?: 'always' | 'single' | 'multiple';
    editableKeys?: Array<string | number>;
    recordCreatorProps?: EditableRecordCreatorProps | false;
    draggableRows?: boolean;
    onchange?: (data: Record<string, unknown>[]) => void;
    onsave?: (data: Record<string, unknown>[]) => void | Promise<void>;
    onRowSave?: (rowKey: string | number, row: Record<string, unknown>, index: number) => void | Promise<void>;
    onRowCancel?: (rowKey: string | number, row: Record<string, unknown>, index: number) => void;
    /** Headless contract from useEditableTable().editor. */
    editor?: EditableTableEditor;
    class?: string;
  }

  let {
    columns,
    data = $bindable([]),
    rowKey = 'id',
    allowAdd = true,
    allowDelete = true,
    editableMode = 'always',
    editableKeys = $bindable<Array<string | number>>([]),
    recordCreatorProps,
    draggableRows = false,
    onchange,
    onsave,
    onRowSave,
    onRowCancel,
    editor,
    class: className = '',
  }: Props = $props();

  const rows = $derived(editor ? editor.rows : data);
  const i18n = useTranslation();

  let isSaving = $state(false);
  let rowSnapshots = $state<Record<string, Record<string, unknown>>>({});
  let unsavedNewRowKeys = $state<Record<string, boolean>>({});
  let dragSourceIndex = $state<number | null>(null);
  let validationErrors = $state<Record<string, string>>({});

  function validateRow(row: Record<string, unknown>, rowIndex: number): boolean {
    const idKey = String(getRowId(row, rowIndex));
    const nextErrors = { ...validationErrors };
    let valid = true;
    for (const col of columns) {
      const cellKey = `${idKey}:${col.key}`;
      const val = row[col.key];
      let msg: string | null = null;
      if (col.required && (val === undefined || val === null || val === '')) {
        msg = componentText(i18n, i18n.locale, 'editableTable.required', { label: col.label });
      } else if (col.validate) {
        msg = col.validate(val, row);
      }
      if (msg) {
        nextErrors[cellKey] = msg;
        valid = false;
      } else {
        Reflect.deleteProperty(nextErrors, cellKey);
      }
    }
    validationErrors = nextErrors;
    return valid;
  }

  function validateAllRows(): boolean {
    let allValid = true;
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      if (r && !validateRow(r, i)) allValid = false;
    }
    return allValid;
  }

  const NATIVE_INLINE_TYPES = new Set([
    undefined, 'text', 'string', 'select', 'boolean', 'number', 'currency', 'percent',
    'date', 'datetime', 'color', 'email', 'url',
  ]);

  const creatorEnabled = $derived(recordCreatorProps === false ? false : allowAdd);
  const creatorPosition = $derived(typeof recordCreatorProps === 'object' ? (recordCreatorProps.position ?? 'bottom') : 'bottom');
  const creatorText = $derived(
    typeof recordCreatorProps === 'object' && recordCreatorProps.text
      ? recordCreatorProps.text
      : componentText(i18n, i18n.locale, 'editableTable.addRow'),
  );

  function getRowId(row: Record<string, unknown>, rowIndex: number): string | number {
    const candidate = row[rowKey];
    return typeof candidate === 'string' || typeof candidate === 'number' ? candidate : rowIndex;
  }

  function isRowEditing(row: Record<string, unknown>, rowIndex: number): boolean {
    if (editableMode === 'always') return true;
    const key = getRowId(row, rowIndex);
    return editableKeys.includes(key);
  }

  function startEditRow(row: Record<string, unknown>, rowIndex: number) {
    const key = getRowId(row, rowIndex);
    rowSnapshots = { ...rowSnapshots, [String(key)]: { ...row } };
    if (editableMode === 'single') {
      editableKeys = [key];
    } else if (!editableKeys.includes(key)) {
      editableKeys = [...editableKeys, key];
    }
  }

  async function saveSingleRow(row: Record<string, unknown>, rowIndex: number) {
    if (!validateRow(row, rowIndex)) return;
    const key = getRowId(row, rowIndex);
    await onRowSave?.(key, row, rowIndex);
    if (unsavedNewRowKeys[String(key)]) {
      const { [String(key)]: _drop, ...rest } = unsavedNewRowKeys;
      unsavedNewRowKeys = rest;
    }
    editableKeys = editableKeys.filter((k) => k !== key);
  }

  function cancelEditRow(row: Record<string, unknown>, rowIndex: number) {
    const key = getRowId(row, rowIndex);
    const sKey = String(key);
    if (unsavedNewRowKeys[sKey]) {
      const { [sKey]: _drop, ...rest } = unsavedNewRowKeys;
      unsavedNewRowKeys = rest;
      data = data.filter((_, idx) => idx !== rowIndex);
      onchange?.(data);
    } else {
      const snapshot = rowSnapshots[sKey];
      if (snapshot) {
        const next = [...data];
        next[rowIndex] = snapshot;
        data = next;
        onchange?.(data);
      }
    }
    editableKeys = editableKeys.filter((k) => k !== key);
    onRowCancel?.(key, row, rowIndex);
  }

  function updateCell(rowIndex: number, columnKey: string, value: unknown) {
    if (editor?.onCell) {
      editor.onCell(rowIndex, columnKey, value);
      return;
    }
    const nextData = [...data];
    const updatedRow = {
      ...nextData[rowIndex],
      [columnKey]: value,
    };
    nextData[rowIndex] = updatedRow;
    data = nextData;
    validateRow(updatedRow, rowIndex);
    onchange?.(data);
  }

  function handleAddRow() {
    if (editor?.onAdd) {
      editor.onAdd();
      return;
    }
    const newRow: Record<string, unknown> = typeof recordCreatorProps === 'object' && recordCreatorProps.record
      ? recordCreatorProps.record()
      : { [rowKey]: `row_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
    if (!(rowKey in newRow)) {
      newRow[rowKey] = `row_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    }
    for (const col of columns) {
      if (col.key in newRow) continue;
      if (col.type === 'number' || col.type === 'currency' || col.type === 'percent') newRow[col.key] = 0;
      else if (col.type === 'boolean') newRow[col.key] = false;
      else newRow[col.key] = '';
    }
    data = creatorPosition === 'top' ? [newRow, ...data] : [...data, newRow];
    onchange?.(data);
    if (editableMode !== 'always') {
      const key = getRowId(newRow, creatorPosition === 'top' ? 0 : data.length - 1);
      unsavedNewRowKeys = { ...unsavedNewRowKeys, [String(key)]: true };
      editableKeys = editableMode === 'single' ? [key] : [...editableKeys, key];
    }
  }

  function handleDeleteRow(index: number) {
    if (editor?.onDelete) {
      editor.onDelete(index);
      return;
    }
    data = data.filter((_, idx) => idx !== index);
    onchange?.(data);
  }

  function handleDropRow(targetIndex: number) {
    if (!draggableRows || dragSourceIndex === null || dragSourceIndex === targetIndex) {
      dragSourceIndex = null;
      return;
    }
    const next = [...data];
    const [moved] = next.splice(dragSourceIndex, 1);
    if (moved) {
      next.splice(targetIndex, 0, moved);
      data = next;
      onchange?.(data);
    }
    dragSourceIndex = null;
  }

  async function handleSave() {
    if (editor?.onSubmit) {
      await editor.onSubmit();
      return;
    }
    if (!validateAllRows()) return;
    isSaving = true;
    try {
      await onsave?.(data);
    } finally {
      isSaving = false;
    }
  }

  async function handleRetry() {
    await editor?.onRetry?.();
  }
</script>

<div class={cn('space-y-3 rounded-md border border-border bg-card p-4 shadow-xs text-xs', className)} data-svadmin-component="EditableTable">
  <div class="flex items-center justify-between gap-2 pb-2 border-b border-border/60">
    <div class="font-semibold text-foreground">
      {componentText(i18n, i18n.locale, 'editableTable.title')}
      <span class="text-muted-foreground font-normal">({componentText(i18n, i18n.locale, 'editableTable.records').replace('{count}', String(rows.length))})</span>
    </div>

    <div class="flex items-center gap-2">
      {#if creatorEnabled && creatorPosition === 'top'}
        <Button variant="outline" size="sm" class="h-8 text-xs gap-1" onclick={handleAddRow}>
          <Plus class="h-3.5 w-3.5" />
          {creatorText}
        </Button>
      {/if}
      {#if onsave || editor?.onSubmit}
        <Button size="sm" class="h-8 text-xs gap-1 min-w-20" disabled={isSaving || editor?.saving} onclick={handleSave}>
          {#if isSaving || editor?.saving}
            <Loader2 class="h-3.5 w-3.5 animate-spin" />
          {:else}
            <Save class="h-3.5 w-3.5" />
          {/if}
          {componentText(i18n, i18n.locale, 'editableTable.saveAll')}
        </Button>
      {/if}
      {#if editor?.failure && editor.onRetry}
        <Button variant="outline" size="sm" class="h-8 text-xs" onclick={handleRetry}>
          {componentText(i18n, i18n.locale, 'editableTable.retry')}
        </Button>
      {/if}
    </div>
  </div>

  {#if editor?.failure}
    <p class="text-destructive" data-testid="editable-table-failure">{editor.failure}</p>
  {/if}

  <div class="overflow-x-auto rounded-lg border border-border/60">
    <table class="w-full text-start border-collapse">
      <thead class="bg-muted/40 font-semibold text-muted-foreground border-b border-border/60">
        <tr>
          {#if draggableRows}
            <th class="w-8 px-2 py-2.5"></th>
          {/if}
          {#each columns as col (col.key)}
            <th style={col.width ? `width: ${col.width};` : ''} class="px-3 py-2.5">
              {col.label}
              {#if col.required}<span class="text-destructive">*</span>{/if}
            </th>
          {/each}
          {#if allowDelete || editableMode !== 'always'}
            <th class="w-24 px-3 py-2.5 text-center">{componentText(i18n, i18n.locale, 'editableTable.action')}</th>
          {/if}
        </tr>
      </thead>
      <tbody class="divide-y divide-border/40">
        {#each rows as row, rowIndex (row[rowKey] ?? rowIndex)}
          {@const rowEditing = isRowEditing(row, rowIndex)}
          {@const id = getRowId(row, rowIndex)}
          <tr
            class="hover:bg-muted/20 transition-colors"
            data-editable-row-id={String(id)}
            draggable={draggableRows ? true : undefined}
            ondragstart={() => { if (draggableRows) dragSourceIndex = rowIndex; }}
            ondragover={(e) => { if (draggableRows) e.preventDefault(); }}
            ondrop={(e) => { if (draggableRows) { e.preventDefault(); handleDropRow(rowIndex); } }}
          >
            {#if draggableRows}
              <td class="px-2 py-1.5 text-muted-foreground cursor-grab">
                <GripVertical class="h-3.5 w-3.5" />
              </td>
            {/if}
            {#each columns as col (col.key)}
              {@const cellError = validationErrors[`${String(id)}:${col.key}`] ?? editor?.errors?.[`${rowIndex}.${col.key}`]}
              <td class="p-1.5 align-top">
                {#if col.readonly || !rowEditing}
                  {#if col.type && col.type !== 'text'}
                    <div class="px-2 py-1">
                      <FieldDisplay type={col.type} value={row[col.key]} options={col.options} />
                    </div>
                  {:else}
                    <div class="px-2 py-1 text-foreground truncate">{row[col.key] ?? '—'}</div>
                  {/if}
                {:else if !NATIVE_INLINE_TYPES.has(col.type) && col.type}
                  <div class="min-w-32 [&_.svadmin-field>label]:sr-only">
                    <FieldRenderer
                      field={{ key: col.key, label: col.label, type: col.type, ...(col.options ? { options: col.options } : {}) }}
                      value={row[col.key]}
                      nativeSubmit={false}
                      invalid={Boolean(cellError)}
                      onchange={(val) => updateCell(rowIndex, col.key, val)}
                    />
                  </div>
                {:else if col.type === 'select' && col.options}
                  <select data-size="compact"
                    class="svadmin-select h-7.5 w-full"
                    value={String(row[col.key] ?? '')}
                    onchange={(e) => updateCell(rowIndex, col.key, e.currentTarget.value)}
                  >
                    {#each col.options as opt (opt.value)}
                      <option value={String(opt.value)}>{opt.label}</option>
                    {/each}
                  </select>
                {:else if col.type === 'boolean'}
                  <div class="flex items-center justify-center py-1">
                    <input
                      type="checkbox"
                      class="h-4 w-4 rounded border-border text-primary focus:ring-primary/20 cursor-pointer"
                      checked={Boolean(row[col.key])}
                      onchange={(e) => updateCell(rowIndex, col.key, e.currentTarget.checked)}
                    />
                  </div>
                {:else if col.type === 'number' || col.type === 'currency' || col.type === 'percent'}
                  <input
                    type="number"
                    class="h-7.5 w-full rounded-md border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={Number(row[col.key] ?? 0)}
                    oninput={(e) => updateCell(rowIndex, col.key, Number(e.currentTarget.value))}
                  />
                {:else if col.type === 'date'}
                  <input
                    type="date"
                    lang={i18n.locale}
                    class="h-7.5 w-full rounded-md border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={String(row[col.key] ?? '')}
                    oninput={(e) => updateCell(rowIndex, col.key, e.currentTarget.value)}
                  />
                {:else if col.type === 'datetime'}
                  <input
                    type="datetime-local"
                    lang={i18n.locale}
                    class="h-7.5 w-full rounded-md border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={String(row[col.key] ?? '')}
                    oninput={(e) => updateCell(rowIndex, col.key, e.currentTarget.value)}
                  />
                {:else if col.type === 'color'}
                  <input
                    type="color"
                    class="h-7.5 w-12 rounded-md border border-input bg-background p-0.5 cursor-pointer"
                    value={String(row[col.key] ?? '')}
                    oninput={(e) => updateCell(rowIndex, col.key, e.currentTarget.value)}
                  />
                {:else}
                  <input
                    type={col.type === 'email' ? 'email' : col.type === 'url' ? 'url' : 'text'}
                    class="h-7.5 w-full rounded-md border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={String(row[col.key] ?? '')}
                    oninput={(e) => updateCell(rowIndex, col.key, e.currentTarget.value)}
                  />
                {/if}
                {#if cellError}
                  <p class="mt-0.5 text-[11px] text-destructive" data-editable-cell-error={`${String(id)}:${col.key}`}>{cellError}</p>
                {/if}
              </td>
            {/each}

            {#if allowDelete || editableMode !== 'always'}
              <td class="p-1.5 text-center whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  {#if editableMode !== 'always'}
                    {#if rowEditing}
                      <Button variant="ghost" size="sm" class="h-7 w-7 p-0 text-primary" aria-label={i18n.t('common.save')} onclick={() => saveSingleRow(row, rowIndex)}>
                        <Check class="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" class="h-7 w-7 p-0 text-muted-foreground" aria-label={i18n.t('common.cancel')} onclick={() => cancelEditRow(row, rowIndex)}>
                        <X class="h-3.5 w-3.5" />
                      </Button>
                    {:else}
                      <Button variant="ghost" size="sm" class="h-7 w-7 p-0 text-muted-foreground" aria-label={i18n.t('common.edit')} onclick={() => startEditRow(row, rowIndex)}>
                        <Pencil class="h-3.5 w-3.5" />
                      </Button>
                    {/if}
                  {/if}
                  {#if allowDelete}
                    <Button
                      variant="ghost"
                      size="sm"
                      class="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      aria-label={i18n.t('common.delete')}
                      onclick={() => handleDeleteRow(rowIndex)}
                    >
                      <Trash2 class="h-3.5 w-3.5" />
                    </Button>
                  {/if}
                </div>
              </td>
            {/if}
          </tr>
          {#if editor?.errors?.[String(row[rowKey] ?? '')]}
            <tr>
              <td colspan={columns.length + (allowDelete || editableMode !== 'always' ? 1 : 0) + (draggableRows ? 1 : 0)} class="px-3 py-1 text-destructive">
                {editor.errors[String(row[rowKey] ?? '')]}
              </td>
            </tr>
          {/if}
        {/each}

        {#if rows.length === 0}
          <tr>
            <td colspan={columns.length + (allowDelete || editableMode !== 'always' ? 1 : 0) + (draggableRows ? 1 : 0)} class="py-8 text-center text-muted-foreground">
              {componentText(i18n, i18n.locale, 'editableTable.emptyHint', { text: creatorText })}
            </td>
          </tr>
        {/if}
      </tbody>
    </table>
  </div>

  {#if creatorEnabled && creatorPosition === 'bottom'}
    <div class="pt-1">
      <Button variant="outline" size="sm" class="h-8 w-full border-dashed text-xs gap-1" onclick={handleAddRow}>
        <Plus class="h-3.5 w-3.5" />
        {creatorText}
      </Button>
    </div>
  {/if}
</div>
