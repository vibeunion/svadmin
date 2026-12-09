<script lang="ts">
  import { untrack } from 'svelte';
  import { valueEnumToOptions, type FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import QueryFilter from './QueryFilter.svelte';
  import { Input } from './ui/input/index.js';
  import DigitRangeInput, { type DigitRangeValue } from './DigitRangeInput.svelte';
  import DatePicker from './DatePicker.svelte';
  import DateRangePicker from './DateRangePicker.svelte';
  import DateTimeRangePicker from './DateTimeRangePicker.svelte';
  import RichSelect from './RichSelect.svelte';
  import FieldRenderer from './FieldRenderer.svelte';
  import type { AutoTableColumnField, AutoTableSearchConfig } from './auto-table-types.js';

  interface Props {
    fields: AutoTableColumnField[];
    values: Record<string, string>;
    loading?: boolean;
    bordered?: boolean;
    searchConfig?: AutoTableSearchConfig | undefined;
    onValueChange: (fieldKey: string, value: string) => void;
    onSubmitValues?: ((values: Record<string, string>) => void) | undefined;
    onSearch: () => void;
    onReset: () => void;
  }

  let {
    fields,
    values,
    loading = false,
    bordered = true,
    searchConfig,
    onValueChange,
    onSubmitValues,
    onSearch,
    onReset,
  }: Props = $props();

  const i18n = useTranslation();
  let draftValues = $state<Record<string, string>>(untrack(() => ({ ...values })));
  let lastExternalValuesSig = untrack(() => JSON.stringify(values));

  $effect(() => {
    const nextSig = JSON.stringify(values);
    if (nextSig !== lastExternalValuesSig) {
      lastExternalValuesSig = nextSig;
      draftValues = { ...values };
    }
  });

  const liveMode = $derived(Boolean(searchConfig?.live));

  function updateDraft(key: string, nextVal: string): void {
    draftValues = { ...draftValues, [key]: nextVal };
    if (liveMode) {
      onValueChange(key, nextVal);
    }
  }

  function handleInput(key: string, event: Event): void {
    const target = event.currentTarget;
    if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) {
      updateDraft(key, target.value);
    }
  }

  function handleSubmit(): void {
    if (!liveMode) {
      if (onSubmitValues) {
        onSubmitValues({ ...draftValues });
      } else {
        for (const field of fields) {
          onValueChange(field.key, draftValues[field.key] ?? '');
        }
        onSearch();
      }
    } else {
      onSearch();
    }
  }

  function handleReset(): void {
    draftValues = {};
    onReset();
  }

  function resolveFieldProps(field: AutoTableColumnField): Record<string, unknown> {
    if (!field.fieldProps) return {};
    return typeof field.fieldProps === 'function'
      ? field.fieldProps(undefined, { entity: draftValues })
      : field.fieldProps;
  }

  function serializeAny(val: unknown): string {
    if (val === undefined || val === null || val === '') return '';
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
  }

  function numericValue(raw: string | undefined): number | undefined {
    if (!raw) return undefined;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  function parseJsonRange(raw: string | undefined): { start: string; end: string } {
    if (!raw) return { start: '', end: '' };
    try {
      const parsed = JSON.parse(raw) as { start?: string; end?: string };
      return { start: parsed.start ?? '', end: parsed.end ?? '' };
    } catch {
      const [start = '', end = ''] = raw.split(',');
      return { start, end };
    }
  }

  function parseDigitPair(raw: string | undefined): DigitRangeValue {
    if (!raw) return [null, null];
    try {
      const arr = JSON.parse(raw) as [number | null, number | null];
      return Array.isArray(arr) ? [arr[0] ?? null, arr[1] ?? null] : [null, null];
    } catch {
      return [null, null];
    }
  }

  function parseMultiselectValue(raw: string): string[] {
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : raw.split(',').filter(Boolean);
    } catch {
      return raw.split(',').filter(Boolean);
    }
  }

  function unwrapRichSelectScalar(val: unknown): string {
    if (val === undefined || val === null) return '';
    if (typeof val === 'object' && !Array.isArray(val) && 'value' in val) {
      return String((val as { value: unknown }).value ?? '');
    }
    return String(val);
  }

  const filterLayout = $derived(searchConfig?.layout ?? 'horizontal');
  let viewportWidth = $state(typeof window !== 'undefined' ? window.innerWidth : 1280);
  const colsCount = $derived<1 | 2 | 3 | 4>(
    searchConfig?.span
      ? (Math.max(1, Math.min(4, Math.floor(24 / searchConfig.span))) as 1 | 2 | 3 | 4)
      : (viewportWidth >= 1920 ? 4 : 3),
  );
  const orderedFields = $derived.by(() => {
    const hasOrder = fields.some((f) => typeof f.order === 'number');
    if (!hasOrder) return fields;
    return [...fields].sort((a, b) => (b.order ?? 0) - (a.order ?? 0));
  });
  const STANDARD_BAR_TYPES = new Set([
    'text', 'string', 'select', 'radio', 'radioButton', 'multiselect', 'boolean',
    'daterange', 'dateTimeRange', 'digitRange', 'datetime', 'date',
    'number', 'currency', 'money', 'percent',
  ]);
</script>

<svelte:window onresize={() => { if (typeof window !== 'undefined') viewportWidth = window.innerWidth; }} />

<div
  class="svadmin-auto-table__filter-bar"
  data-svadmin-component="AutoTableFilterBar"
  data-layout={searchConfig?.layout}
  data-cols={colsCount}
>
  <QueryFilter
    cols={colsCount}
    layout={filterLayout}
    defaultCollapsed={searchConfig?.defaultCollapsed ?? false}
    locale={i18n.locale}
    class={bordered ? undefined : 'border-0 shadow-none bg-transparent px-0'}
    searchBtnText={i18n.t('common.filter')}
    resetBtnText={i18n.t('common.reset')}
    expandText={i18n.t('common.expand')}
    collapseText={i18n.t('common.collapse')}
    {...(searchConfig?.defaultColsNumber !== undefined ? { defaultColsNumber: searchConfig.defaultColsNumber } : {})}
    {...(searchConfig?.labelWidth !== undefined ? { labelWidth: searchConfig.labelWidth } : {})}
    {...(searchConfig?.collapseRender ? { collapseRender: searchConfig.collapseRender } : {})}
    {...(searchConfig?.optionRender !== undefined ? { optionRender: searchConfig.optionRender } : {})}
    {loading}
    onsubmit={handleSubmit}
    onreset={handleReset}
  >
    {#each orderedFields as field (field.key)}
      {@const fp = resolveFieldProps(field)}
      {@const resolvedType = field.valueType ?? field.type}
      {@const selectOptions = (Array.isArray(fp['options']) ? fp['options'] as FieldDefinition['options'] : undefined) ?? field.options ?? (field.valueEnum ? valueEnumToOptions(field.valueEnum) : undefined)}
      {@const placeholderText = typeof fp['placeholder'] === 'string' ? fp['placeholder'] : field.label}
      {@const fieldDisabled = Boolean(fp['disabled'])}
      {@const currentVal = draftValues[field.key] ?? ''}
      <div class="svadmin-auto-table__filter-item {filterLayout === 'horizontal' ? 'flex flex-row items-center gap-2' : 'flex flex-col gap-1'}">
        <label class="text-xs font-medium text-muted-foreground {filterLayout === 'horizontal' ? 'shrink-0' : ''}" for={`autotable-bar-${field.key}`}>
          {field.label}
        </label>
        <div class="min-w-0 {filterLayout === 'horizontal' ? 'flex-1' : 'w-full'}">
        {#if field.renderFormItem}
          {@render field.renderFormItem({
            field,
            record: draftValues,
            value: currentVal,
            onchange: (next) => updateDraft(field.key, serializeAny(next)),
          })}
        {:else if field.valueType !== undefined && !STANDARD_BAR_TYPES.has(resolvedType)}
          <div class="[&_.svadmin-field>label]:sr-only [&_.svadmin-field]:space-y-0">
            <FieldRenderer
              field={{ ...field, type: resolvedType, ...(selectOptions ? { options: selectOptions } : {}) }}
              value={currentVal}
              nativeSubmit={false}
              disabled={fieldDisabled}
              onchange={(next) => updateDraft(field.key, serializeAny(next))}
            />
          </div>
        {:else if resolvedType === 'multiselect' && selectOptions}
          <RichSelect
            id={`autotable-bar-${field.key}`}
            ariaLabel={field.label}
            options={selectOptions}
            multiple={true}
            allowClear={true}
            size="small"
            disabled={fieldDisabled}
            value={parseMultiselectValue(currentVal)}
            onchange={(next) => updateDraft(field.key, Array.isArray(next) && next.length > 0 ? JSON.stringify(next) : '')}
          />
        {:else if (resolvedType === 'select' || resolvedType === 'radio' || resolvedType === 'radioButton' || field.valueEnum) && selectOptions}
          <RichSelect
            id={`autotable-bar-${field.key}`}
            ariaLabel={field.label}
            options={selectOptions}
            allowClear={true}
            placeholder={i18n.t('common.all')}
            size="small"
            disabled={fieldDisabled}
            value={currentVal || null}
            onchange={(next) => updateDraft(field.key, unwrapRichSelectScalar(next))}
          />
        {:else if resolvedType === 'boolean'}
          <RichSelect
            id={`autotable-bar-${field.key}`}
            ariaLabel={field.label}
            options={[
              { label: i18n.t('common.yes'), value: 'true' },
              { label: i18n.t('common.no'), value: 'false' },
            ]}
            allowClear={true}
            placeholder={i18n.t('common.all')}
            size="small"
            disabled={fieldDisabled}
            value={currentVal || null}
            onchange={(next) => updateDraft(field.key, unwrapRichSelectScalar(next))}
          />
        {:else if resolvedType === 'dateTimeRange'}
          {@const dr = parseJsonRange(currentVal)}
          <DateTimeRangePicker
            startId={`autotable-bar-${field.key}`}
            startAriaLabel={`${field.label} ${i18n.t('common.from') || 'start'}`}
            endAriaLabel={`${field.label} ${i18n.t('common.to') || 'end'}`}
            size="small"
            allowClear={true}
            disabled={fieldDisabled}
            value={{ start: dr.start || null, end: dr.end || null }}
            onchange={(next) => updateDraft(field.key, next.start || next.end ? JSON.stringify({ start: next.start ?? '', end: next.end ?? '' }) : '')}
          />
        {:else if resolvedType === 'daterange'}
          {@const dr = parseJsonRange(currentVal)}
          <DateRangePicker
            startId={`autotable-bar-${field.key}`}
            startAriaLabel={`${field.label} ${i18n.t('common.from') || 'start'}`}
            endAriaLabel={`${field.label} ${i18n.t('common.to') || 'end'}`}
            size="small"
            allowClear={true}
            disabled={fieldDisabled}
            value={{ start: dr.start || null, end: dr.end || null }}
            onchange={(next) => updateDraft(field.key, next.start || next.end ? JSON.stringify({ start: next.start ?? '', end: next.end ?? '' }) : '')}
          />
        {:else if resolvedType === 'digitRange'}
          <DigitRangeInput
            id={`autotable-bar-${field.key}`}
            value={parseDigitPair(currentVal)}
            onchange={(pair) => updateDraft(field.key, pair[0] === null && pair[1] === null ? '' : JSON.stringify(pair))}
          />
        {:else if resolvedType === 'datetime'}
          <DatePicker
            id={`autotable-bar-${field.key}`}
            ariaLabel={field.label}
            showTime={true}
            size="small"
            allowClear={true}
            disabled={fieldDisabled}
            value={currentVal || null}
            onchange={(val) => updateDraft(field.key, val ?? '')}
          />
        {:else if resolvedType === 'date'}
          <DatePicker
            id={`autotable-bar-${field.key}`}
            ariaLabel={field.label}
            size="small"
            allowClear={true}
            disabled={fieldDisabled}
            value={currentVal || null}
            onchange={(val) => updateDraft(field.key, val ?? '')}
          />
        {:else if resolvedType === 'number' || resolvedType === 'currency' || resolvedType === 'money' || resolvedType === 'percent'}
          <Input
            id={`autotable-bar-${field.key}`}
            type="number"
            disabled={fieldDisabled}
            value={numericValue(currentVal)}
            placeholder={placeholderText}
            oninput={(e: Event) => handleInput(field.key, e)}
          />
        {:else}
          <Input
            id={`autotable-bar-${field.key}`}
            type="text"
            disabled={fieldDisabled}
            value={currentVal}
            placeholder={placeholderText}
            oninput={(e: Event) => handleInput(field.key, e)}
          />
        {/if}
        </div>
      </div>
    {/each}
  </QueryFilter>
</div>
