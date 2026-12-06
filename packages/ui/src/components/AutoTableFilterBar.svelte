<script lang="ts">
  import { valueEnumToOptions, type FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import QueryFilter from './QueryFilter.svelte';
  import { Input } from './ui/input/index.js';
  import { Select } from './ui/select/index.js';

  interface Props {
    fields: FieldDefinition[];
    values: Record<string, string>;
    loading?: boolean;
    onValueChange: (fieldKey: string, value: string) => void;
    onSearch: () => void;
    onReset: () => void;
  }

  let {
    fields,
    values,
    loading = false,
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
</script>

<div class="svadmin-auto-table__filter-bar" data-svadmin-component="AutoTableFilterBar">
  <QueryFilter
    cols={3}
    defaultCollapsed={false}
    locale={i18n.locale}
    searchBtnText={i18n.t('common.filter')}
    resetBtnText={i18n.t('common.reset')}
    expandText={i18n.t('common.expand')}
    collapseText={i18n.t('common.collapse')}
    {loading}
    onsubmit={() => onSearch()}
    onreset={() => onReset()}
  >
    {#each fields as field (field.key)}
      {@const selectOptions = field.options ?? (field.valueEnum ? valueEnumToOptions(field.valueEnum) : undefined)}
      <div class="svadmin-auto-table__filter-item flex flex-col gap-1">
        <label class="text-xs font-medium text-muted-foreground" for={`autotable-bar-${field.key}`}>
          {field.label}
        </label>
        {#if (field.type === 'select' || field.valueEnum) && selectOptions}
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
        {:else if field.type === 'date'}
          <Input
            id={`autotable-bar-${field.key}`}
            type="date"
            value={values[field.key] ?? ''}
            oninput={(e: Event) => handleInput(field.key, e)}
          />
        {:else if field.type === 'number' || field.type === 'currency' || field.type === 'percent'}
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
