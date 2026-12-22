<script lang="ts">
  import { resolveValueEnumEntry } from '@svadmin/core';
  import { cn } from '../utils.js';
  import ColorPicker from './ColorPicker.svelte';
  import DatePicker from './DatePicker.svelte';
  import FieldDisplay from './FieldDisplay.svelte';
  import FieldRenderer from './FieldRenderer.svelte';
  import RichSelect from './RichSelect.svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import PopupPortal from './ui/popup-portal.svelte';
  import {
    NATIVE_EDITABLE_INLINE_TYPES,
    resolveEditableColumnOptions,
    unwrapRichSelectValue,
    type EditableTableColumn,
  } from './editable-table-helpers.js';

  interface Props {
    col: EditableTableColumn;
    row: Record<string, unknown>;
    rowIndex: number;
    rowId: string | number;
    value: unknown;
    cellEditing: boolean;
    cellEditable: boolean;
    editableMode: 'always' | 'single' | 'multiple' | 'cell';
    cellTrigger: 'click' | 'dblclick';
    cellError?: string | undefined;
    fieldProps: Record<string, unknown>;
    formItemProps: Record<string, unknown>;
    onUpdateCell: (val: unknown) => void;
    onStartCellEdit: () => void;
    onCommitCellEdit: () => void;
    onCancelCellEdit: () => void;
    onNavigateCell?: ((direction: 'next' | 'prev' | 'down' | 'up') => void) | undefined;
  }

  let {
    col,
    row,
    rowIndex,
    rowId,
    value,
    cellEditing,
    cellEditable,
    editableMode,
    cellTrigger,
    cellError,
    fieldProps,
    formItemProps,
    onUpdateCell,
    onStartCellEdit,
    onCommitCellEdit,
    onCancelCellEdit,
    onNavigateCell,
  }: Props = $props();
  let cellWrapEl = $state<HTMLElement | null>(null);

  const resolvedType = $derived(col.valueType ?? col.type);
  const resolvedOptions = $derived(resolveEditableColumnOptions(col, fieldProps));
  const placeholder = $derived(typeof fieldProps['placeholder'] === 'string' ? fieldProps['placeholder'] : undefined);
  const isDisabled = $derived(fieldProps['disabled'] === true);
  const isReadonly = $derived(col.readonly === true || fieldProps['readOnly'] === true);
  const formItemClass = $derived(typeof formItemProps['class'] === 'string' ? formItemProps['class'] : undefined);
  const formItemStyle = $derived(typeof formItemProps['style'] === 'string' ? formItemProps['style'] : undefined);
  const fieldClass = $derived(typeof fieldProps['class'] === 'string' ? fieldProps['class'] : undefined);
  const enumEntry = $derived(col.valueEnum ? resolveValueEnumEntry(col.valueEnum, value) : null);

  function handleCellKeydown(e: KeyboardEvent): void {
    if (editableMode !== 'cell' || !cellEditing) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      if (onNavigateCell) {
        onNavigateCell(e.shiftKey ? 'prev' : 'next');
      } else {
        onCommitCellEdit();
      }
    } else if (e.key === 'Enter' && !(e.target instanceof HTMLTextAreaElement)) {
      e.preventDefault();
      if (onNavigateCell) {
        onNavigateCell(e.shiftKey ? 'up' : 'down');
      } else {
        onCommitCellEdit();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onCancelCellEdit();
    }
  }

  function handleCellFocusOut(e: FocusEvent): void {
    if (editableMode !== 'cell' || !cellEditing) return;
    const host = e.currentTarget as HTMLElement | null;
    const next = e.relatedTarget as Node | null;
    if (host && next && host.contains(next)) return;
    onCommitCellEdit();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_static_element_interactions -->
<div
  bind:this={cellWrapEl}
  class={cn('svadmin-editable-cell-item', formItemClass)}
  style={formItemStyle}
  data-editable-cell={`${String(rowId)}:${col.key}`}
  data-cell-editing={cellEditing ? 'true' : undefined}
  data-editable-cell-invalid={cellError ? 'true' : undefined}
  aria-invalid={cellError ? 'true' : undefined}
  tabindex={editableMode === 'cell' && !cellEditing && cellEditable ? 0 : undefined}
  onclick={() => {
    if (editableMode === 'cell' && cellTrigger === 'click' && !cellEditing && cellEditable) {
      onStartCellEdit();
    }
  }}
  ondblclick={() => {
    if (editableMode === 'cell' && cellTrigger === 'dblclick' && !cellEditing && cellEditable) {
      onStartCellEdit();
    }
  }}
  onkeydown={(e) => {
    if (editableMode === 'cell' && !cellEditing && cellEditable && (e.key === 'Enter' || e.key === 'F2')) {
      e.preventDefault();
      onStartCellEdit();
      return;
    }
    handleCellKeydown(e);
  }}
  onfocusout={handleCellFocusOut}
>
  {#if isReadonly || !cellEditing || !cellEditable}
    {#if col.render}
      <div class="px-2 py-1">{@render col.render({ value, row, index: rowIndex })}</div>
    {:else if enumEntry}
      <div class="px-2 py-1 inline-flex items-center gap-1.5" data-svadmin-value-enum={enumEntry.status}>
        <span
          class={cn(
            'h-1.5 w-1.5 rounded-full',
            enumEntry.status === 'success' && 'bg-success',
            enumEntry.status === 'processing' && 'bg-primary animate-pulse',
            enumEntry.status === 'warning' && 'bg-warning',
            enumEntry.status === 'error' && 'bg-destructive',
            enumEntry.status === 'default' && 'bg-muted-foreground',
          )}
          style={enumEntry.color ? `background-color: ${enumEntry.color};` : undefined}
        ></span>
        <span>{enumEntry.text}</span>
      </div>
    {:else if resolvedType && resolvedType !== 'text'}
      <div class="px-2 py-1">
        <FieldDisplay type={resolvedType} {value} options={resolvedOptions} />
      </div>
    {:else}
      <div class={cn('px-2 py-1 text-foreground truncate', editableMode === 'cell' && cellEditable && 'cursor-pointer rounded hover:bg-muted/50')}>
        {value ?? '—'}
      </div>
    {/if}
  {:else if col.renderFormItem}
    {@render col.renderFormItem({ column: col, row, value, onchange: onUpdateCell })}
  {:else if !NATIVE_EDITABLE_INLINE_TYPES.has(resolvedType) && resolvedType}
    <div class="min-w-32 [&_.svadmin-field>label]:sr-only">
      <FieldRenderer
        field={{ key: col.key, label: col.label, type: resolvedType, ...(resolvedOptions ? { options: resolvedOptions } : {}) }}
        {value}
        nativeSubmit={false}
        disabled={isDisabled}
        invalid={Boolean(cellError)}
        onchange={onUpdateCell}
      />
    </div>
  {:else if (resolvedType === 'select' || (!resolvedType && col.valueEnum)) && resolvedOptions}
    <RichSelect
      ariaLabel={col.label}
      size="small"
      options={resolvedOptions}
      disabled={isDisabled}
      invalid={Boolean(cellError)}
      {...(placeholder ? { placeholder } : {})}
      value={(value as string | number | null | undefined) ?? null}
      onchange={(val) => onUpdateCell(unwrapRichSelectValue(val))}
    />
  {:else if resolvedType === 'boolean'}
    <div class="flex items-center justify-center py-1">
      <Checkbox
        aria-label={col.label}
        size="compact"
        disabled={isDisabled}
        checked={Boolean(value)}
        onCheckedChange={(checked) => onUpdateCell(Boolean(checked))}
      />
    </div>
  {:else if resolvedType === 'number' || resolvedType === 'currency' || resolvedType === 'percent'}
    <input
      type="number"
      aria-label={col.label}
      aria-invalid={cellError ? 'true' : undefined}
      disabled={isDisabled}
      placeholder={placeholder}
      min={typeof fieldProps['min'] === 'number' ? fieldProps['min'] : col.min}
      max={typeof fieldProps['max'] === 'number' ? fieldProps['max'] : col.max}
      step={typeof fieldProps['step'] === 'number' || typeof fieldProps['step'] === 'string' ? fieldProps['step'] : undefined}
      class={cn('h-7.5 w-full rounded-md border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring', fieldClass)}
      value={value === undefined || value === null ? '' : String(value)}
      oninput={(e) => {
        const raw = e.currentTarget.value;
        onUpdateCell(raw === '' ? null : Number(raw));
      }}
    />
  {:else if resolvedType === 'date' || resolvedType === 'datetime'}
    <DatePicker
      ariaLabel={col.label}
      showTime={resolvedType === 'datetime'}
      size="small"
      allowClear={true}
      disabled={isDisabled}
      value={value ? String(value) : null}
      onchange={(val) => onUpdateCell(val ?? '')}
    />
  {:else if resolvedType === 'color'}
    <ColorPicker
      ariaLabel={col.label}
      size="small"
      disabled={isDisabled}
      value={String(value ?? '')}
      onchange={onUpdateCell}
    />
  {:else}
    <input
      type={resolvedType === 'email' ? 'email' : resolvedType === 'url' ? 'url' : 'text'}
      aria-label={col.label}
      aria-invalid={cellError ? 'true' : undefined}
      disabled={isDisabled}
      placeholder={placeholder}
      maxlength={typeof fieldProps['maxLength'] === 'number' ? fieldProps['maxLength'] : undefined}
      class={cn('h-7.5 w-full rounded-md border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring', fieldClass)}
      value={String(value ?? '')}
      oninput={(e) => onUpdateCell(e.currentTarget.value)}
    />
  {/if}
</div>
{#if cellError}
  {#if col.errorType === 'popover'}
    <PopupPortal anchor={cellWrapEl}>
      <div
        role="alert"
        class="rounded border border-destructive bg-card px-2 py-1 text-[11px] text-destructive shadow-sm"
        data-editable-cell-error={`${String(rowId)}:${col.key}`}
        data-error-type="popover"
      >{cellError}</div>
    </PopupPortal>
  {:else}
    <p class="mt-0.5 text-[11px] text-destructive" data-editable-cell-error={`${String(rowId)}:${col.key}`} data-error-type="inline">{cellError}</p>
  {/if}
{/if}
