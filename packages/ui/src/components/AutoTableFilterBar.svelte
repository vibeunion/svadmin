<script lang="ts">
  import { valueEnumToOptions } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import QueryFilter from './QueryFilter.svelte';
  import { Input } from './ui/input/index.js';
  import { Select } from './ui/select/index.js';
  import DigitRangeInput, { type DigitRangeValue } from './DigitRangeInput.svelte';
  import RichSelect from './RichSelect.svelte';
  import type { AutoTableColumnField, AutoTableSearchConfig } from './auto-table-types.js';

  interface Props {
    fields: AutoTableColumnField[];
    values: Record<string, string>;
    loading?: boolean;
    searchConfig?: AutoTableSearchConfig | undefined;
    onValueChange: (fieldKey: string, value: string) => void;
    onSearch: () => void;
    onReset: () => void;
  }

  let {
    fields,
    values,
    loading = false,
    searchConfig,
    onValueChange,
    onSearch,
    onReset,
  }: Props = $props();

  const i18n = useTranslation();

  function handleInput(key: string, event: Event): void {
    const target = event.currentTarget;
    if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) {
      onValueChange(key, target.value);
    }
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

  const colsCount = $derived<1 | 2 | 3 | 4>(
    searchConfig?.span ? (Math.max(1, Math.min(4, Math.floor(24 / searchConfig.span))) as 1 | 2 | 3 | 4) : 3,
  );
  const orderedFields = $derived.by(() => {
    const hasOrder = fields.some((f) => typeof f.order === 'number');
    if (!hasOrder) return fields;
    return [...fields].sort((a, b) => (b.order ?? 0) - (a.order ?? 0));
  });
</script>

<div
  class="svadmin-auto-table__filter-bar"
  data-svadmin-component="AutoTableFilterBar"
  data-layout={searchConfig?.layout}
>
  <QueryFilter
    cols={colsCount}
    layout={searchConfig?.layout ?? 'horizontal'}
    defaultCollapsed={searchConfig?.defaultCollapsed ?? false}
    locale={i18n.locale}
    searchBtnText={i18n.t('common.filter')}
    resetBtnText={i18n.t('common.reset')}
    expandText={i18n.t('common.expand')}
    collapseText={i18n.t('common.collapse')}
    {...(searchConfig?.defaultColsNumber !== undefined ? { defaultColsNumber: searchConfig.defaultColsNumber } : {})}
    {...(searchConfig?.labelWidth !== undefined ? { labelWidth: searchConfig.labelWidth } : {})}
    {...(searchConfig?.collapseRender ? { collapseRender: searchConfig.collapseRender } : {})}
    {...(searchConfig?.optionRender !== undefined ? { optionRender: searchConfig.optionRender } : {})}
    {loading}
    onsubmit={() => onSearch()}
    onreset={() => onReset()}
  >
    {#each orderedFields as field (field.key)}
      {@const selectOptions = field.options ?? (field.valueEnum ? valueEnumToOptions(field.valueEnum) : undefined)}
      <div class="svadmin-auto-table__filter-item flex flex-col gap-1">
        <label class="text-xs font-medium text-muted-foreground" for={`autotable-bar-${field.key}`}>
          {field.label}
        </label>
        {#if field.type === 'multiselect' && selectOptions}
          <RichSelect
            id={`autotable-bar-${field.key}`}
            options={selectOptions}
            multiple={true}
            size="small"
            value={(() => {
              const raw = values[field.key];
              if (!raw) return [];
              try {
                const parsed = JSON.parse(raw);
                return Array.isArray(parsed) ? parsed : raw.split(',').filter(Boolean);
              } catch {
                return raw.split(',').filter(Boolean);
              }
            })()}
            onchange={(next) => onValueChange(field.key, Array.isArray(next) ? JSON.stringify(next) : '')}
          />
        {:else if (field.type === 'select' || field.type === 'radio' || field.type === 'radioButton' || field.valueEnum) && selectOptions}
          <Select
            id={`autotable-bar-${field.key}`}
            value={values[field.key] ?? ''}
            onchange={(e: Event) => handleInput(field.key, e)}
          >
            <option value="">{i18n.t('common.all')}</option>
            {#each selectOptions as opt (opt.value)}
              <option value={String(opt.value)}>{opt.label}</option>
            {/each}
          </Select>
        {:else if field.type === 'boolean'}
          <Select
            id={`autotable-bar-${field.key}`}
            value={values[field.key] ?? ''}
            onchange={(e: Event) => handleInput(field.key, e)}
          >
            <option value="">{i18n.t('common.all')}</option>
            <option value="true">{i18n.t('common.yes')}</option>
            <option value="false">{i18n.t('common.no')}</option>
          </Select>
        {:else if field.type === 'daterange' || field.type === 'dateTimeRange'}
          {@const dr = parseJsonRange(values[field.key])}
          <div class="grid grid-cols-2 gap-1">
            <Input
              id={`autotable-bar-${field.key}`}
              type={field.type === 'dateTimeRange' ? 'datetime-local' : 'date'}
              value={dr.start}
              oninput={(e: Event) => {
                const val = (e.currentTarget as HTMLInputElement).value;
                onValueChange(field.key, val || dr.end ? JSON.stringify({ start: val, end: dr.end }) : '');
              }}
            />
            <Input
              type={field.type === 'dateTimeRange' ? 'datetime-local' : 'date'}
              value={dr.end}
              oninput={(e: Event) => {
                const val = (e.currentTarget as HTMLInputElement).value;
                onValueChange(field.key, dr.start || val ? JSON.stringify({ start: dr.start, end: val }) : '');
              }}
            />
          </div>
        {:else if field.type === 'digitRange'}
          <DigitRangeInput
            id={`autotable-bar-${field.key}`}
            value={parseDigitPair(values[field.key])}
            onchange={(pair) => onValueChange(field.key, pair[0] === null && pair[1] === null ? '' : JSON.stringify(pair))}
          />
        {:else if field.type === 'datetime'}
          <Input
            id={`autotable-bar-${field.key}`}
            type="datetime-local"
            value={values[field.key] ?? ''}
            oninput={(e: Event) => handleInput(field.key, e)}
          />
        {:else if field.type === 'date'}
          <Input
            id={`autotable-bar-${field.key}`}
            type="date"
            value={values[field.key] ?? ''}
            oninput={(e: Event) => handleInput(field.key, e)}
          />
        {:else if field.type === 'number' || field.type === 'currency' || field.type === 'money' || field.type === 'percent'}
          <Input
            id={`autotable-bar-${field.key}`}
            type="number"
            value={numericValue(values[field.key])}
            placeholder={field.label}
            oninput={(e: Event) => handleInput(field.key, e)}
          />
        {:else}
          <Input
            id={`autotable-bar-${field.key}`}
            type="text"
            value={values[field.key] ?? ''}
            placeholder={field.label}
            oninput={(e: Event) => handleInput(field.key, e)}
          />
        {/if}
      </div>
    {/each}
  </QueryFilter>
</div>
