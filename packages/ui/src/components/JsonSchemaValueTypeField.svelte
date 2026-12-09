<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { valueEnumToOptions, type ValueEnumMap } from '@svadmin/core';
  import DatePicker from './DatePicker.svelte';
  import DateTimePicker from './DateTimePicker.svelte';
  import DateRangePicker from './DateRangePicker.svelte';
  import type { DateRangeInputValue } from './DateRangeInput.svelte';
  import MoneyInput from './MoneyInput.svelte';
  import DigitRangeInput from './DigitRangeInput.svelte';
  import RichSelect from './RichSelect.svelte';
  import Cascader, { type CascaderOption, type CascaderPath } from './Cascader.svelte';
  import TreeSelect, { type TreeSelectOption } from './TreeSelect.svelte';
  import Rate from './Rate.svelte';
  import Slider from './Slider.svelte';
  import { DEFAULT_CUSTOM_BRAND_COLOR } from '../ui-preferences.svelte.js';
  import ColorPicker from './ColorPicker.svelte';
  import { Switch } from './ui/switch/index.js';
  import SegmentedControl from './SegmentedControl.svelte';
  import FileUpload from './FileUpload.svelte';
  import type { UploadItem } from './file-upload-types.js';

  interface Props {
    id: string;
    name: string;
    valueType: string;
    title: string;
    value: unknown;
    disabled?: boolean;
    invalid?: boolean;
    describedBy?: string | undefined;
    options?: readonly unknown[] | undefined;
    valueEnum?: ValueEnumMap | undefined;
    treeOptions?: TreeSelectOption[] | undefined;
    cascaderOptions?: CascaderOption[] | undefined;
    placeholder?: string | undefined;
    onValueChange: (next: unknown) => void;
  }

  let {
    id,
    name,
    valueType,
    title,
    value,
    disabled = false,
    invalid = false,
    describedBy,
    options,
    valueEnum,
    treeOptions,
    cascaderOptions,
    placeholder,
    onValueChange,
  }: Props = $props();

  const resolvedOptions = $derived.by(() => {
    if (valueEnum) return valueEnumToOptions(valueEnum);
    if (!Array.isArray(options)) return [];
    return options.map((opt) =>
      opt && typeof opt === 'object' && 'value' in opt && 'label' in opt
        ? { label: String((opt as { label: unknown }).label), value: (opt as { value: string | number }).value }
        : { label: String(opt), value: String(opt) },
    );
  });
</script>

{#if valueType === 'date'}
  <DatePicker
    {id}
    {name}
    value={typeof value === 'string' && value ? value : null}
    {placeholder}
    {disabled}
    {invalid}
    {...definedOptions({ describedby: describedBy })}
    onchange={(next) => onValueChange(next)}
  />
{:else if valueType === 'datetime' || valueType === 'dateTime'}
  <DateTimePicker
    {id}
    {name}
    value={typeof value === 'string' && value ? value : null}
    {disabled}
    {invalid}
    {...definedOptions({ describedby: describedBy })}
    onchange={(next) => onValueChange(next)}
  />
{:else if valueType === 'daterange' || valueType === 'dateRange'}
  <DateRangePicker
    startId={id}
    startName={name}
    value={(value && typeof value === 'object' ? value : { start: null, end: null }) as DateRangeInputValue}
    {disabled}
    {invalid}
    onchange={(next) => onValueChange(next)}
  />
{:else if valueType === 'money' || valueType === 'currency'}
  <MoneyInput
    {id}
    {name}
    value={typeof value === 'number' && Number.isFinite(value) ? value : null}
    {placeholder}
    {disabled}
    {invalid}
    {...definedOptions({ describedby: describedBy })}
    onchange={(next) => onValueChange(next)}
  />
{:else if valueType === 'digitRange'}
  <DigitRangeInput
    {id}
    {name}
    value={Array.isArray(value) ? [value[0] ?? null, value[1] ?? null] : null}
    {disabled}
    {invalid}
    onchange={(next) => onValueChange(next)}
  />
{:else if valueType === 'select'}
  <RichSelect
    {id}
    options={resolvedOptions}
    value={(value as string | number | null | undefined) ?? null}
    {placeholder}
    showSearch={true}
    allowClear={true}
    {disabled}
    {...(invalid ? { status: 'error' as const } : {})}
    onchange={(next) => onValueChange(next)}
  />
{:else if valueType === 'cascader'}
  <Cascader
    {id}
    options={cascaderOptions ?? []}
    value={value as CascaderPath | undefined}
    {placeholder}
    {disabled}
    {invalid}
    onchange={(next) => onValueChange(next)}
  />
{:else if valueType === 'treeSelect' || valueType === 'tree-select'}
  <TreeSelect
    {id}
    options={treeOptions ?? []}
    value={value as string | number | undefined}
    {placeholder}
    {disabled}
    {invalid}
    onchange={(next) => onValueChange(next)}
  />
{:else if valueType === 'upload'}
  <FileUpload
    {id}
    {name}
    fileList={Array.isArray(value) ? (value as UploadItem[]) : []}
    {disabled}
    {invalid}
    onchange={(next) => onValueChange(next)}
  />
{:else if valueType === 'rate' || valueType === 'rating'}
  <Rate
    {name}
    ariaLabel={title}
    value={typeof value === 'number' ? value : 0}
    {disabled}
    {invalid}
    onchange={(next) => onValueChange(next)}
  />
{:else if valueType === 'slider'}
  <Slider
    {id}
    {name}
    ariaLabel={title}
    value={typeof value === 'number' ? value : 0}
    {disabled}
    {invalid}
    onchange={(next) => onValueChange(next)}
  />
{:else if valueType === 'color'}
  <ColorPicker
    {id}
    {name}
    value={typeof value === 'string' && value ? value : DEFAULT_CUSTOM_BRAND_COLOR}
    {disabled}
    onchange={(next) => onValueChange(next)}
  />
{:else if valueType === 'switch'}
  <Switch
    {id}
    checked={Boolean(value)}
    {disabled}
    onCheckedChange={(checked) => onValueChange(checked)}
  />
{:else if valueType === 'segmented'}
  <SegmentedControl
    ariaLabel={title}
    options={resolvedOptions.map((o) => ({ label: o.label, value: String(o.value) }))}
    value={value === undefined || value === null ? undefined : String(value)}
    {disabled}
    onchange={(next) => onValueChange(next)}
  />
{/if}
