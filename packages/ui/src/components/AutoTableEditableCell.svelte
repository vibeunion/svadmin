<script lang="ts">
  import { valueEnumToOptions, type FieldDefinition } from '@svadmin/core';
  import DateRangePicker from './DateRangePicker.svelte';
  import type { DateRangeInputValue } from './DateRangeInput.svelte';
  import RichSelect from './RichSelect.svelte';
  import Rate from './Rate.svelte';
  import Slider from './Slider.svelte';
  import FieldRenderer from './FieldRenderer.svelte';
  import { DEFAULT_CUSTOM_BRAND_COLOR } from '../ui-preferences.svelte.js';
  import ColorPicker from './ColorPicker.svelte';
  import type { AutoTableColumnField, AutoTableEditableRowForm } from './auto-table-types.js';
  import { resolveRowId } from './auto-table-helpers.js';

  interface Props {
    field: AutoTableColumnField;
    value: unknown;
    record?: Record<string, unknown> | undefined;
    primaryKey?: string | undefined;
    form?: AutoTableEditableRowForm | undefined;
    rowIndex?: number | undefined;
    error?: string | undefined;
    onchange: (next: unknown) => void;
  }

  let { field, value, record, primaryKey = 'id', form, rowIndex, error, onchange }: Props = $props();

  const resolvedFieldProps = $derived.by(() => {
    const raw = field.fieldProps;
    if (!raw) return {} as Record<string, unknown>;
    return typeof raw === 'function'
      ? raw(form, {
          rowKey: resolveRowId(record, primaryKey),
          rowIndex,
          entity: record,
        })
      : raw;
  });

  const resolvedFormItemProps = $derived.by(() => {
    const raw = field.formItemProps;
    if (!raw) return {} as Record<string, unknown>;
    return typeof raw === 'function'
      ? raw(form, {
          rowKey: resolveRowId(record, primaryKey),
          rowIndex,
          entity: record,
        })
      : raw;
  });

  const resolvedType = $derived(field.valueType ?? field.type);
  const placeholderText = $derived(typeof resolvedFieldProps['placeholder'] === 'string' ? resolvedFieldProps['placeholder'] : undefined);
  const schemaField = $derived.by<FieldDefinition>(() => {
    const next: FieldDefinition & { placeholder?: string } = {
      ...field,
      type: resolvedType,
    };
    if (placeholderText !== undefined) next.placeholder = placeholderText;
    if (typeof resolvedFieldProps['min'] === 'number') next.min = resolvedFieldProps['min'];
    if (typeof resolvedFieldProps['max'] === 'number') next.max = resolvedFieldProps['max'];
    if (typeof resolvedFieldProps['step'] === 'number') next.step = resolvedFieldProps['step'];
    if (Array.isArray(resolvedFieldProps['options'])) {
      next.options = resolvedFieldProps['options'] as NonNullable<FieldDefinition['options']>;
    }
    return next;
  });

  const selectOptions = $derived(
    schemaField.options ?? (field.valueEnum ? valueEnumToOptions(field.valueEnum) : undefined),
  );
  const invalidClass = $derived(error ? 'border-destructive focus-visible:ring-destructive' : '');
  const cellDisabled = $derived(Boolean(resolvedFieldProps['disabled']));
  const formItemClass = $derived(typeof resolvedFormItemProps['class'] === 'string' ? resolvedFormItemProps['class'] : '');
</script>

<div
  class={formItemClass}
  data-svadmin-editable-cell={field.key}
  data-form-item-required={resolvedFormItemProps['required'] || field.required ? 'true' : undefined}
>
  {#if field.renderFormItem}
    {@render field.renderFormItem({ field, record: record ?? {}, value, onchange })}
  {:else if field.valueType !== undefined}
    <div class="min-w-28 [&_.svadmin-field>label]:sr-only [&_.svadmin-field]:space-y-0">
      <FieldRenderer
        field={schemaField}
        {value}
        nativeSubmit={false}
        disabled={cellDisabled}
        invalid={Boolean(error)}
        {onchange}
      />
    </div>
  {:else if resolvedType === 'multiselect' && selectOptions}
    <RichSelect
      options={selectOptions}
      multiple={true}
      value={Array.isArray(value) ? (value as Array<string | number>) : []}
      size="small"
      disabled={cellDisabled}
      {...(error ? { status: 'error' as const } : {})}
      onchange={(next) => onchange(next)}
    />
  {:else if (resolvedType === 'select' || resolvedType === 'radio' || resolvedType === 'radioButton' || field.valueEnum) && selectOptions && selectOptions.length > 0}
    <select
      data-size="compact"
      aria-label={field.label}
      disabled={cellDisabled}
      class="svadmin-select h-7 w-full text-xs {invalidClass}"
      value={value === undefined || value === null ? '' : String(value)}
      onchange={(e) => onchange((e.currentTarget as HTMLSelectElement).value)}
    >
      {#each selectOptions as opt (opt.value)}
        <option value={String(opt.value)} disabled={opt.disabled}>{opt.label}</option>
      {/each}
    </select>
  {:else if resolvedType === 'boolean'}
    <input
      type="checkbox"
      aria-label={field.label}
      disabled={cellDisabled}
      checked={Boolean(value)}
      onchange={(e) => onchange((e.currentTarget as HTMLInputElement).checked)}
    />
  {:else if resolvedType === 'date'}
    <input
      type="date"
      aria-label={field.label}
      disabled={cellDisabled}
      class="svadmin-input h-7 w-full px-2 text-xs {invalidClass}"
      value={typeof value === 'string' ? value : ''}
      oninput={(e) => onchange((e.currentTarget as HTMLInputElement).value)}
    />
  {:else if resolvedType === 'datetime'}
    <input
      type="datetime-local"
      aria-label={field.label}
      disabled={cellDisabled}
      class="svadmin-input h-7 w-full px-2 text-xs {invalidClass}"
      value={typeof value === 'string' ? value : ''}
      oninput={(e) => onchange((e.currentTarget as HTMLInputElement).value)}
    />
  {:else if resolvedType === 'daterange'}
    <DateRangePicker
      value={(value && typeof value === 'object' ? value : { start: null, end: null }) as DateRangeInputValue}
      onchange={(next) => onchange(next)}
    />
  {:else if resolvedType === 'textarea'}
    <textarea
      rows={2}
      aria-label={field.label}
      disabled={cellDisabled}
      placeholder={placeholderText}
      class="svadmin-textarea w-full px-2 py-1 text-xs {invalidClass}"
      value={value === undefined || value === null ? '' : String(value)}
      oninput={(e) => onchange((e.currentTarget as HTMLTextAreaElement).value)}
    ></textarea>
  {:else if resolvedType === 'color'}
    <ColorPicker
      value={typeof value === 'string' && value ? value : DEFAULT_CUSTOM_BRAND_COLOR}
      size="small"
      disabled={cellDisabled}
      onchange={(next) => onchange(next)}
    />
  {:else if resolvedType === 'rate' || resolvedType === 'rating'}
    <Rate
      ariaLabel={field.label}
      size="small"
      disabled={cellDisabled}
      value={typeof value === 'number' ? value : 0}
      onchange={(next) => onchange(next)}
    />
  {:else if resolvedType === 'slider'}
    <Slider
      ariaLabel={field.label}
      disabled={cellDisabled}
      value={typeof value === 'number' ? value : 0}
      min={schemaField.min ?? 0}
      max={schemaField.max ?? 100}
      onchange={(next) => onchange(next)}
    />
  {:else if resolvedType === 'number' || resolvedType === 'currency' || resolvedType === 'money' || resolvedType === 'percent'}
    <input
      type="number"
      aria-label={field.label}
      disabled={cellDisabled}
      placeholder={placeholderText}
      min={schemaField.min}
      max={schemaField.max}
      step={schemaField.step}
      class="svadmin-input h-7 w-full px-2 text-xs {invalidClass}"
      value={typeof value === 'number' || typeof value === 'string' ? value : ''}
      oninput={(e) => {
        const raw = (e.currentTarget as HTMLInputElement).value;
        onchange(raw === '' ? '' : Number(raw));
      }}
    />
  {:else}
    <input
      type="text"
      aria-label={field.label}
      disabled={cellDisabled}
      placeholder={placeholderText}
      class="svadmin-input h-7 w-full px-2 text-xs {invalidClass}"
      value={value === undefined || value === null ? '' : String(value)}
      oninput={(e) => onchange((e.currentTarget as HTMLInputElement).value)}
    />
  {/if}
</div>
