<script lang="ts" module>
/* eslint-disable no-import-assign */
  export type { FieldDefinition } from '@svadmin/core';
</script>

<script lang="ts">
  import { svadminComponentTokenClasses } from '../recipes.js';
  import { definedOptions } from '@svadmin/core/options';

  import { useDict, valueEnumToOptions, type FieldDefinition } from '@svadmin/core';
  import { untrack, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Input } from './ui/input/index.js';
  import { Textarea } from './ui/textarea/index.js';
  import { Switch } from './ui/switch/index.js';
  import { Badge } from './ui/badge/index.js';
  import { Label } from './ui/label/index.js';
  import { Select } from './ui/select/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import CheckboxGroup, { type CheckboxGroupOption } from './CheckboxGroup.svelte';
  import RadioGroup from './RadioGroup.svelte';
  import ComboboxField from './ComboboxField.svelte';
  import NumberInput from './NumberInput.svelte';
  import MoneyInput from './MoneyInput.svelte';
  import PercentInput from './PercentInput.svelte';
  import DateTimeInput from './DateTimeInput.svelte';
  import DatePicker from './DatePicker.svelte';
  import DateRangeInput, { type DateRangeInputValue } from './DateRangeInput.svelte';
  import DateTimeRangePicker from './DateTimeRangePicker.svelte';
  import TimeRangePicker, { type TimeRangeValue } from './TimeRangePicker.svelte';
  import FileUpload from './FileUpload.svelte';
  import type { UploadCancelHandler, UploadHandler } from './file-upload-types.js';
  import FileUploadField from './FileUploadField.svelte';
  import ColorPicker from './ColorPicker.svelte';
  import Rate from './Rate.svelte';
  import TagsInput from './TagsInput.svelte';
  import TreeSelect, { type TreeSelectOption } from './TreeSelect.svelte';
  import Cascader, { type CascaderOption } from './Cascader.svelte';
  import Transfer, { type TransferItem } from './Transfer.svelte';
  import ArrayField from './fields/ArrayField.svelte';
  import FieldRendererExtraEditors from './FieldRendererExtraEditors.svelte';
  import FieldDisplay from './FieldDisplay.svelte';
  import { normalizeValueType, scheduleRemoteOptionsLoad, type RemoteOptionsRequest } from './fieldComponentMap.js';
  import { useOptionalProFormContext } from './pro-form/pro-form-context.svelte.js';
  import { useComponentConfig, type CustomValueTypeRenderContext } from './component-config.js';
  import { getRichTextEditor } from '../editor-config.svelte.js';
  import { numericInputValue } from '../numeric-input.js';
  import type { NumericInputLocale } from './numeric-format.js';

  type FieldOption = NonNullable<FieldDefinition['options']>[number];
  const i18n = useTranslation();
  const componentConfig = useComponentConfig();

  let {
    field, value, onchange, disabled = false, readonly = false, invalid = false, errorId, id, children, nativeSubmit = true,
    upload, cancelUpload, onUploadStateChange, fileReferenceMode = false, fileScopeKey,
    fieldProps, request, params, dependencies, debounceTime = 0,
  }: {
    field: FieldDefinition;
    value: unknown;
    onchange: (val: unknown) => void;
    disabled?: boolean; readonly?: boolean; invalid?: boolean; errorId?: string | undefined; id?: string;
    children?: Snippet; nativeSubmit?: boolean;
    upload?: UploadHandler; cancelUpload?: UploadCancelHandler;
    onUploadStateChange?: (state: { busy: boolean; unresolved: boolean }) => void;
    fileReferenceMode?: boolean; fileScopeKey?: string | number | object;
    fieldProps?: Record<string, unknown> | undefined;
    request?: RemoteOptionsRequest | undefined;
    params?: Record<string, unknown> | undefined;
    dependencies?: readonly string[] | undefined;
    debounceTime?: number | undefined;
  } = $props();

  const proFormCtx = useOptionalProFormContext();
  const normalizedType = $derived(normalizeValueType(field.type));
  const effectiveDisabled = $derived(disabled || Boolean(fieldProps?.['disabled']));
  const customPlaceholder = $derived(typeof fieldProps?.['placeholder'] === 'string' ? fieldProps['placeholder'] : (field as { placeholder?: string }).placeholder);

  let requestOptions = $state<FieldOption[]>([]);
  const depValuesSig = $derived(JSON.stringify({
    params: params ?? null,
    deps: dependencies?.map((d) => [d, proFormCtx?.getValue(d)]) ?? [],
  }));
  $effect(() => {
    void depValuesSig;
    return scheduleRemoteOptionsLoad(
      request, params, dependencies, (d) => proFormCtx?.getValue(d), debounceTime,
      (res) => { requestOptions = [...res] as FieldOption[]; },
      () => { requestOptions = []; },
    );
  });

  const instanceId = $props.id();
  const controlId = $derived(id ?? (children ? field.key : `${instanceId}-control`));
  const labelId = $derived(children ? `label-${controlId}` : `${instanceId}-label`);
  const labelTarget = $derived(!children && field.type === 'daterange' ? `${controlId}-start` : controlId);
  const descriptionId = $derived(`${instanceId}-description`);
  const describedBy = $derived([field.description ? descriptionId : undefined, errorId].filter(Boolean).join(' ') || undefined);
  const nativeFieldName = $derived(nativeSubmit ? field.key : undefined);
  const nativeArrayName = $derived(nativeSubmit ? `${field.key}[]` : undefined);

  // Typed accessors
  const strVal = $derived((value as string) ?? '');
  const numVal = $derived(numericInputValue(value));
  // FieldDefinition.locale is intentionally a runtime string. Pass it through so
  // NumericInput can render an explicit unsupported-locale state instead of
  // silently switching the field back to the default number path.
  const numericLocale = $derived(field.locale as NumericInputLocale | undefined);
  const boolVal = $derived((value as boolean) ?? false);
  const tagsVal = $derived((value as string[]) ?? []);
  const multiVal = $derived((value as (string | number)[]) ?? []);
  const dictHandle = untrack(() => field.dict) ? useDict(untrack(() => field.dict as string)) : undefined;
  const effectiveValueEnum = $derived(field.valueEnum ?? dictHandle?.valueEnum);
  const selectOptions = $derived(
    (Array.isArray(fieldProps?.['options']) ? (fieldProps['options'] as FieldOption[]) : undefined)
    ?? field.options
    ?? (effectiveValueEnum ? valueEnumToOptions(effectiveValueEnum) : requestOptions.length > 0 ? requestOptions : undefined),
  );
  const selectToken = $derived.by(() => {
    const index = selectOptions?.findIndex((option: FieldOption) => option.value === value) ?? -1;
    return index < 0 ? '' : `option:${index}`;
  });
  const customValueType = $derived(componentConfig.valueTypeMap?.[field.type]);
  const customValueContext = $derived<CustomValueTypeRenderContext>({
    value,
    mode: readonly ? 'read' : 'edit',
    field,
    onchange,
    disabled: effectiveDisabled,
    invalid,
    id: controlId,
  });
  const EXTRA_EDITOR_TYPES = new Set([
    'password', 'image', 'images', 'code', 'jsonCode', 'markdown', 'avatar', 'copy',
    'digitRange', 'segmented', 'slider', 'otp', 'progress', 'second', 'index', 'indexBorder', 'fromNow',
  ]);
  let jsonEditText = $state('');
  let jsonEditing = false;

  $effect(() => {
    if (jsonEditing) return;
    jsonEditText = typeof value === 'string' ? String(value) : JSON.stringify(value, null, 2);
  });

  function changeSelect(event: Event) {
    if (effectiveDisabled || !(event.currentTarget instanceof HTMLSelectElement)) return;
    const token = event.currentTarget.value;
    if (token === '') {
      onchange(null);
      return;
    }
    const option = selectOptions?.find((_option: FieldOption, index: number) => token === `option:${index}`);
    if (option && !option.disabled) onchange(option.value);
  }

  // 禁用值保留回显，但不能从复选框或标签删除入口修改。
  function toggleMulti(optValue: string | number) {
    if (effectiveDisabled || selectOptions?.find((option: FieldOption) => option.value === optValue)?.disabled) return;
    if (multiVal.includes(optValue)) {
      onchange(multiVal.filter((v: string | number) => v !== optValue));
    } else {
      onchange([...multiVal, optValue]);
    }
  }
</script>

<div
  class="svadmin-field flex flex-col"
  data-svadmin-field
  data-svadmin-field-key={field.key}
>
  <Label {...definedOptions({ for: !children && (['array', 'transfer'].includes(field.type) || field.type === 'richtext' && getRichTextEditor()) ? undefined : labelTarget })} id={labelId} data-svadmin-field-label class={`${svadminComponentTokenClasses.fieldLabel} [.layout-clean-flat_&]:text-[length:var(--svadmin-text-body)] [.layout-clean-flat_&]:font-normal [.layout-clean-flat_&]:text-[var(--svadmin-text,var(--foreground))]`}>
    {#if field.required}
      <span class="me-0.5 text-destructive" data-svadmin-required aria-hidden="true">*</span>
    {/if}
    {field.label}
  </Label>

  {#if children}
    {@render children()}

  {:else if customValueType}
    {#if typeof customValueType === 'function'}
      {@render customValueType(customValueContext)}
    {:else if readonly}
      {#if customValueType.format}
        <div data-svadmin-field-readonly class="min-h-8 flex items-center text-sm text-foreground">
          {customValueType.format(value, customValueContext)}
        </div>
      {:else if typeof customValueType.render === 'function'}
        {@const renderFn = customValueType.render}
        <div data-svadmin-field-readonly class="min-h-8 flex items-center text-sm text-foreground">
          {@render (renderFn as Snippet<[CustomValueTypeRenderContext]>)(customValueContext)}
        </div>
      {:else}
        <div data-svadmin-field-readonly class="min-h-8 flex items-center text-sm text-foreground">
          <FieldDisplay type={field.type} {value} options={selectOptions} valueEnum={effectiveValueEnum} {fieldProps} resourceName={field.resource} />
        </div>
      {/if}
    {:else if typeof customValueType.renderFormItem === 'function'}
      {@const editorFn = customValueType.renderFormItem}
      {@render (editorFn as Snippet<[CustomValueTypeRenderContext]>)(customValueContext)}
    {:else if typeof customValueType.render === 'function'}
      {@const renderFn = customValueType.render}
      {@render (renderFn as Snippet<[CustomValueTypeRenderContext]>)(customValueContext)}
    {/if}

  {:else if readonly}
    <div data-svadmin-field-readonly class="min-h-8 flex items-center text-sm text-foreground">
      <FieldDisplay type={field.type} {value} options={selectOptions} valueEnum={effectiveValueEnum} {fieldProps} resourceName={field.resource} />
    </div>

  {:else if normalizedType === 'array'}
    {#if nativeSubmit}
      <input type="hidden" name={field.key} value={JSON.stringify(Array.isArray(value) ? value : [])} disabled={effectiveDisabled} />
    {/if}
    <ArrayField
      {field}
      {value}
      {onchange}
      {...definedOptions({ disabled: effectiveDisabled })}
      labelledby={labelId}
      {...definedOptions({ describedby: describedBy })}
      invalid={invalid}
      nativeSubmit={false}
      {fileReferenceMode}
      {...definedOptions({ upload, cancelUpload, onUploadStateChange, fileScopeKey })}
    />

  {:else if normalizedType === 'text' || String(normalizedType) === 'string'}
    <Input id={controlId} name={nativeFieldName} type="text" value={strVal} oninput={(e) => onchange((e.target as HTMLInputElement).value)} required={field.required} aria-invalid={invalid || undefined} aria-describedby={describedBy} disabled={effectiveDisabled} placeholder={customPlaceholder ?? i18n.t('field.enterValue', { label: field.label })} />
  {:else if field.type === 'email'}
    <Input id={controlId} name={nativeFieldName} type="email" value={strVal} oninput={(e) => onchange((e.target as HTMLInputElement).value)} required={field.required} aria-invalid={invalid || undefined} aria-describedby={describedBy} disabled={effectiveDisabled} placeholder={customPlaceholder ?? 'name@example.com'} />
  {:else if field.type === 'url'}
    <Input id={controlId} name={nativeFieldName} type="url" value={strVal} oninput={(e) => onchange((e.target as HTMLInputElement).value)} required={field.required} aria-invalid={invalid || undefined} aria-describedby={describedBy} disabled={effectiveDisabled} placeholder={customPlaceholder ?? 'https://'} />
  {:else if field.type === 'phone'}
    <Input id={controlId} name={nativeFieldName} type="tel" value={strVal} oninput={(e) => onchange((e.target as HTMLInputElement).value)} required={field.required} aria-invalid={invalid || undefined} aria-describedby={describedBy} disabled={effectiveDisabled} placeholder={customPlaceholder ?? '+1 (555) 000-0000'} />

  {:else if field.type === 'color'}
    <ColorPicker
      id={controlId}
      value={strVal}
      onchange={onchange}
      required={field.required}
      invalid={invalid}
      ariaLabel={field.label}
      disabled={effectiveDisabled}
      {...definedOptions({ name: nativeFieldName, describedby: describedBy })}
    />

  {:else if normalizedType === 'number'}
    <NumberInput
      id={controlId}
      name={nativeFieldName}
      value={numVal}
      min={field.min}
      max={field.max}
      step={field.step}
      precision={field.precision}
      locale={numericLocale}
      onchange={onchange}
      required={field.required}
      invalid={invalid}
      describedby={describedBy}
      disabled={effectiveDisabled}
    />

  {:else if field.type === 'currency' || field.type === 'money'}
    <MoneyInput
      id={controlId}
      name={nativeFieldName}
      value={numVal}
      currency={field.currency ?? 'USD'}
      min={field.min}
      max={field.max}
      step={field.step}
      precision={field.precision ?? 2}
      locale={numericLocale}
      onchange={onchange}
      required={field.required}
      invalid={invalid}
      describedby={describedBy}
      disabled={effectiveDisabled}
    />

  {:else if field.type === 'percent'}
    <PercentInput
      id={controlId}
      name={nativeFieldName}
      value={numVal}
      scale={field.scale ?? '100'}
      min={field.min}
      max={field.max}
      step={field.step}
      precision={field.precision ?? 1}
      locale={numericLocale}
      onchange={onchange}
      required={field.required}
      invalid={invalid}
      describedby={describedBy}
      disabled={effectiveDisabled}
    />

  {:else if field.type === 'richtext'}
    {@const EditorComp = getRichTextEditor()}
    {#if EditorComp}
      <input type="hidden" name={nativeFieldName} value={strVal} disabled={effectiveDisabled} />
      <EditorComp
        id={controlId}
        value={strVal}
        placeholder={customPlaceholder ?? i18n.t('field.enterValue', { label: field.label })}
        preset="full"
        onchange={(html: string) => { if (!effectiveDisabled) onchange(html); }}
        aria-labelledby={labelId}
        aria-required={field.required || undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={effectiveDisabled}
      />
    {:else}
      <Textarea
        id={controlId}
        name={nativeFieldName}
        value={strVal}
        oninput={(e) => onchange((e.target as HTMLTextAreaElement).value)}
        required={field.required}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={effectiveDisabled}
        rows={10}
        placeholder={customPlaceholder ?? i18n.t('field.enterValue', { label: field.label })}
        class="resize-y"
      />
    {/if}

  {:else if field.type === 'textarea'}
    <Textarea
      id={controlId}
      name={nativeFieldName}
      value={strVal}
      oninput={(e) => onchange((e.target as HTMLTextAreaElement).value)}
      required={field.required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      disabled={effectiveDisabled}
      rows={4}
      placeholder={customPlaceholder ?? i18n.t('field.enterValue', { label: field.label })}
      class="resize-y"
    />

  {:else if normalizedType === 'tree-select' || normalizedType === 'treeselect'}
    {#if field.multiple}
      {#each multiVal as selectedValue, _i (selectedValue)}
        <input type="hidden" name={nativeArrayName} value={String(selectedValue)} disabled={effectiveDisabled} />
      {/each}
    {:else}
      <input type="hidden" name={nativeFieldName} value={value == null ? '' : String(value)} disabled={effectiveDisabled} />
    {/if}
    <TreeSelect
      id={controlId}
      ariaLabel={field.label}
      {...definedOptions({ describedby: describedBy })}
      invalid={invalid}
      options={(field.treeOptions ?? field.options ?? []) as TreeSelectOption[]}
      {...definedOptions({ "value": value as string | number | (string | number)[] | undefined })}
      multiple={field.multiple}
      disabled={effectiveDisabled}
      placeholder={customPlaceholder ?? i18n.t('field.selectPlaceholder')}
      onchange={(v) => onchange(v)}
    />

  {:else if field.type === 'cascader'}
    <input type="hidden" name={nativeFieldName} value={JSON.stringify(Array.isArray(value) ? value : [])} disabled={effectiveDisabled} />
    <Cascader
      id={controlId}
      ariaLabel={field.label}
      {...definedOptions({ describedby: describedBy })}
      invalid={invalid}
      options={(field.cascaderOptions ?? field.options ?? []) as CascaderOption[]}
      value={value as (string | number)[]}
      separator={field.separator}
      changeOnSelect={field.changeOnSelect}
      disabled={effectiveDisabled}
      placeholder={customPlaceholder ?? i18n.t('field.selectPlaceholder')}
      onchange={(v) => onchange(v)}
    />

  {:else if field.type === 'transfer'}
    {#each multiVal as selectedValue, _i (selectedValue)}
      <input type="hidden" name={nativeArrayName} value={String(selectedValue)} disabled={effectiveDisabled} />
    {/each}
    <Transfer
      id={controlId}
      labelledby={labelId}
      {...definedOptions({ describedby: describedBy })}
      invalid={invalid}
      dataSource={(field.transferData ?? field.options?.map((o: { label: string; value: string | number }) => ({ key: o.value, title: o.label })) ?? []) as TransferItem[]}
      targetKeys={(value as (string | number)[]) ?? []}
      disabled={effectiveDisabled}
      onchange={(next) => onchange(next)}
    />

  {:else if field.type === 'relation' && field.resource}
    {#if field.multiple}
      {#each multiVal as selectedValue, _i (selectedValue)}
        <input type="hidden" name={nativeFieldName} value={String(selectedValue)} disabled={effectiveDisabled} />
      {/each}
    {:else}
      <input type="hidden" name={nativeFieldName} value={value == null ? '' : String(value)} disabled={effectiveDisabled} />
    {/if}
    <ComboboxField
      id={controlId}
      resource={field.resource}
      value={field.multiple ? multiVal : value as string | number | null}
      onchange={(v) => onchange(v)}
      optionLabel={field.optionLabel ?? 'title'}
      optionValue={field.optionValue ?? 'id'}
      multiple={field.multiple}
      placeholder={customPlaceholder ?? i18n.t('field.selectPlaceholder')}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      disabled={effectiveDisabled}
    />

  {:else if field.type === 'radio' || field.type === 'radioButton'}
    <input type="hidden" name={nativeFieldName} value={value == null ? '' : String(value)} disabled={effectiveDisabled} />
    <RadioGroup
      ariaLabel={field.label}
      options={(selectOptions ?? []).map((opt) => ({
        label: opt.label,
        value: String(opt.value),
        ...(opt.disabled !== undefined ? { disabled: opt.disabled } : {}),
      }))}
      optionType={field.type === 'radioButton' ? 'button' : 'default'}
      value={value == null ? null : String(value)}
      disabled={effectiveDisabled}
      invalid={invalid}
      {...definedOptions({ describedby: describedBy })}
      onchange={(v) => onchange(v)}
    />

  {:else if field.type === 'select'}
    <input type="hidden" name={nativeFieldName} value={value == null ? '' : String(value)} disabled={effectiveDisabled} />
    {#if (selectOptions?.length ?? 0) > 8}
      <select
        id={controlId}
        data-slot="select"
        class="svadmin-select flex h-10 w-full items-center justify-between disabled:cursor-not-allowed disabled:opacity-50"
        value={selectToken}
        onchange={changeSelect}
        required={field.required}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={effectiveDisabled}
      >
        <option value="">{customPlaceholder ?? i18n.t('field.selectPlaceholder')}</option>
        {#each selectOptions ?? [] as opt, _i (_i)}
          <option value={`option:${_i}`} disabled={opt.disabled}>{opt.label}</option>
        {/each}
      </select>
    {:else}
      <Select
        id={controlId}
        value={selectToken}
        onchange={changeSelect}
        required={field.required}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={effectiveDisabled}
      >
        <option value="">{customPlaceholder ?? i18n.t('field.selectPlaceholder')}</option>
        {#each selectOptions ?? [] as opt, _i (_i)}
          <option value={`option:${_i}`} disabled={opt.disabled}>{opt.label}</option>
        {/each}
      </Select>
    {/if}

  {:else if field.type === 'multiselect'}
    {#each multiVal as selectedValue, selectedIndex (`${selectedValue}-${selectedIndex}`)}
      <input type="hidden" name={nativeArrayName} value={String(selectedValue)} disabled={effectiveDisabled} />
    {/each}
    <div 
      class="space-y-2 rounded-lg border border-input p-3 max-h-48 overflow-y-auto"
      role="group" 
      aria-labelledby={labelId}
      aria-describedby={describedBy}
      data-invalid={invalid || undefined}
    >
      {#each selectOptions ?? [] as opt, _i (_i)}
        <label class="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/50 rounded px-1 py-0.5 transition-colors">
          <Checkbox
            id={`${controlId}-option-${_i}`}
            checked={multiVal.includes(opt.value)}
            onCheckedChange={() => toggleMulti(opt.value)}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            disabled={effectiveDisabled || opt.disabled}
          />
          {opt.label}
        </label>
      {/each}
      {#if !(selectOptions?.length)}
        <p class="text-xs text-muted-foreground">{i18n.t('field.noOptions')}</p>
      {/if}
    </div>
    {#if multiVal.length > 0}
      <div class="flex flex-wrap gap-1 mt-1">
        {#each multiVal as v, _i (_i)}
          {@const label = selectOptions?.find((o: { label: string; value: string | number }) => o.value === v)?.label ?? String(v)}
          <Badge variant="secondary" class="gap-1">
            {label}
            <button type="button" disabled={effectiveDisabled || selectOptions?.find((option: FieldOption) => option.value === v)?.disabled} onclick={() => toggleMulti(v)} class="ms-0.5 rounded-sm hover:text-destructive hover:bg-destructive/10 transition-colors" aria-label={i18n.t('common.clear')}>×</button>
          </Badge>
        {/each}
      </div>
    {/if}

  {:else if normalizedType === 'boolean'}
    <input type="hidden" name={nativeFieldName} value={String(boolVal)} disabled={effectiveDisabled} />
    <div class="flex items-center gap-2 pt-1">
      <Switch
        id={controlId}
        checked={boolVal}
        onCheckedChange={(v) => onchange(v)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={effectiveDisabled}
      />
      <span class="text-sm text-muted-foreground">{boolVal ? i18n.t('common.yes') : i18n.t('common.no')}</span>
    </div>

  {:else if field.type === 'tags'}
    <TagsInput
      value={tagsVal}
      onchange={onchange}
      placeholder={customPlaceholder ?? i18n.t('field.tagsPlaceholder')}
      required={field.required}
      invalid={invalid}
      ariaLabel={field.label}
      disabled={effectiveDisabled}
      {...definedOptions({ name: nativeArrayName, describedby: describedBy })}
    />

  {:else if normalizedType === 'date' || normalizedType === 'time' || normalizedType === 'datetime'}
    <DateTimeInput
      id={controlId}
      name={nativeFieldName}
      mode={normalizedType}
      min={field.dateInput?.min}
      max={field.dateInput?.max}
      step={field.dateInput?.step}
      disabledDate={field.dateInput?.disabledDate}
      valueMode={field.dateInput?.valueMode}
      timeZone={field.dateInput?.timeZone}
      disambiguation={field.dateInput?.disambiguation}
      value={strVal || null}
      onchange={(next) => onchange(next)}
      required={field.required}
      invalid={invalid}
      describedby={describedBy}
      disabled={effectiveDisabled}
    />

  {:else if field.type === 'dateWeek' || field.type === 'dateMonth' || field.type === 'dateQuarter' || field.type === 'dateYear'}
    <DatePicker
      id={controlId}
      name={nativeFieldName}
      picker={field.type === 'dateWeek' ? 'week' : field.type === 'dateMonth' ? 'month' : field.type === 'dateQuarter' ? 'quarter' : 'year'}
      value={strVal || null}
      onchange={(next) => onchange(next)}
      required={field.required}
      invalid={invalid}
      describedby={describedBy}
      disabled={effectiveDisabled}
    />

  {:else if ['dateWeekRange', 'dateMonthRange', 'dateQuarterRange', 'dateYearRange'].includes(String(field.type))}
    {@const rangeType = String(field.type)}
    <DateRangeInput
      panel={false}
      picker={rangeType === 'dateWeekRange' ? 'week' : rangeType === 'dateMonthRange' ? 'month' : rangeType === 'dateQuarterRange' ? 'quarter' : 'year'}
      startId={`${controlId}-start`}
      endId={`${controlId}-end`}
      value={value as DateRangeInputValue | null}
      onchange={(next) => onchange(next)}
      required={field.required}
      invalid={invalid}
      disabled={effectiveDisabled}
      {...definedOptions({ startName: nativeSubmit ? `${field.key}.start` : undefined, endName: nativeSubmit ? `${field.key}.end` : undefined, describedby: describedBy })}
    />

  {:else if field.type === 'dateTimeRange'}
    <DateTimeRangePicker
      startId={`${controlId}-start`}
      endId={`${controlId}-end`}
      value={(value as DateRangeInputValue | null) ?? { start: null, end: null }}
      onchange={(next) => onchange(next)}
      required={field.required}
      invalid={invalid}
      disabled={effectiveDisabled}
    />

  {:else if field.type === 'timeRange'}
    <TimeRangePicker
      value={(value as TimeRangeValue | null) ?? { start: null, end: null }}
      onchange={(next) => onchange(next)}
      disabled={effectiveDisabled}
    />

  {:else if normalizedType === 'daterange'}
    <DateRangeInput
      panel={false}
      startId={`${controlId}-start`}
      mode={field.dateInput?.rangeMode ?? 'date'}
      valueMode={field.dateInput?.valueMode}
      timeZone={field.dateInput?.timeZone}
      disambiguation={field.dateInput?.disambiguation}
      min={field.dateInput?.min}
      max={field.dateInput?.max}
      step={field.dateInput?.step}
      disabledDate={field.dateInput?.disabledDate}
      presets={field.dateInput?.presets}
      endId={`${controlId}-end`}
      startAriaLabel={`${field.label} ${i18n.t('common.startDate')}`}
      endAriaLabel={`${field.label} ${i18n.t('common.endDate')}`}
      value={value as DateRangeInputValue | null}
      onchange={(next) => onchange(next)}
      required={field.required}
      invalid={invalid}
      disabled={effectiveDisabled}
      {...definedOptions({
        startName: nativeSubmit ? `${field.key}.start` : undefined,
        endName: nativeSubmit ? `${field.key}.end` : undefined,
        describedby: describedBy,
      })}
    />

  {:else if field.type === 'rate' || field.type === 'rating'}
    <Rate
      name={nativeFieldName}
      value={numVal ?? 0}
      onchange={onchange}
      required={field.required}
      invalid={invalid}
      ariaLabel={field.label}
      disabled={effectiveDisabled}
      {...definedOptions({ describedby: describedBy })}
    />

  {:else if field.type === 'file'}
    {#if fileReferenceMode || upload}
      <!-- AutoForm 显式 JSON 文件模式：只写入可序列化引用。 -->
      {#key fileScopeKey}
        <FileUploadField
          id={controlId}
          {field}
          {value}
          {onchange}
          {invalid}
          {...definedOptions({ describedby: describedBy })}
          {...definedOptions({ disabled: effectiveDisabled, upload, cancelUpload, onUploadStateChange })}
        />
      {/key}
    {:else}
      <!-- 独立 FieldRenderer 保留原生 multipart 字段名与 File 值。 -->
      <FileUpload
        id={controlId}
        name={field.key}
        multiple={field.multiple}
        required={field.required && !value}
        disabled={effectiveDisabled}
        ariaLabel={field.label}
        invalid={invalid}
        {...definedOptions({ describedby: describedBy })}
        accept={field.accept}
        maxSize={field.maxSize}
        onChange={(items) => onchange(field.multiple ? items.map(item => item.file) : items[0]?.file ?? null)}
      />
    {/if}

  {:else if EXTRA_EDITOR_TYPES.has(field.type)}
    <FieldRendererExtraEditors
      {field}
      {value}
      {onchange}
      disabled={effectiveDisabled}
      placeholder={customPlaceholder}
      {invalid}
      {controlId}
      {describedBy}
      {nativeFieldName}
      {nativeArrayName}
      {fileReferenceMode}
      {...definedOptions({ upload, cancelUpload, onUploadStateChange, fileScopeKey })}
    />

  {:else if field.type === 'json'}
    <Textarea
      id={controlId}
      name={nativeFieldName}
      value={jsonEditText}
      onfocus={() => { jsonEditing = true; }}
      onblur={() => {
        jsonEditing = false;
        jsonEditText = typeof value === 'string' ? String(value) : JSON.stringify(value, null, 2);
      }}
      oninput={(e) => {
        const raw = (e.target as HTMLTextAreaElement).value;
        jsonEditText = raw;
        try {
          onchange(JSON.parse(raw));
        } catch {
          // keep raw text until valid JSON
        }
      }}
      disabled={effectiveDisabled}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      rows={6}
      placeholder={customPlaceholder}
      class="resize-y font-mono text-xs"
    />

  {:else if normalizedType === 'checkbox-group' || (normalizedType === 'checkbox' && (selectOptions?.length ?? 0) > 0)}
    <CheckboxGroup
      options={(selectOptions ?? []).map((opt): CheckboxGroupOption<string | number> => ({
        value: opt.value, label: opt.label, ...(opt.disabled === undefined ? {} : { disabled: opt.disabled }),
      }))}
      value={multiVal} ariaLabel={field.label} {...definedOptions({ name: nativeArrayName, describedby: describedBy })}
      disabled={effectiveDisabled} required={Boolean(field.required)} {invalid} onchange={(next: Array<string | number>) => onchange(next)}
    />
  {:else if normalizedType === 'checkbox'}
    <div class="flex items-center gap-2 pt-1">
      <Checkbox id={controlId} checked={boolVal} onCheckedChange={(v) => onchange(Boolean(v))}
        aria-invalid={invalid || undefined} aria-describedby={describedBy} disabled={effectiveDisabled} />
      <span class="text-sm text-muted-foreground">{boolVal ? i18n.t('common.yes') : i18n.t('common.no')}</span>
    </div>
  {:else if normalizedType === 'option'}
    {@const optionActions = Array.isArray(fieldProps?.['actions']) ? fieldProps['actions'] as Array<{ label?: string; href?: string; onClick?: () => void; onclick?: () => void }> : undefined}
    <div data-svadmin-field-option={field.key} class="flex items-center gap-2">
      {#if optionActions && optionActions.length > 0}
        {#each optionActions as act, idx (idx)}
          {#if act?.href}<a href={act.href} class="text-sm text-primary hover:underline">{act.label ?? act.href}</a>{:else if act}<button type="button" disabled={effectiveDisabled} class="text-sm text-primary hover:underline" onclick={() => { act.onClick?.(); act.onclick?.(); }}>{act.label ?? ''}</button>{/if}
        {/each}
      {:else if selectOptions && selectOptions.length > 0}
        {#each selectOptions as opt (opt.value)}<span class="text-sm text-primary">{opt.label}</span>{/each}
      {/if}
    </div>
  {:else}
    <Input id={controlId} name={nativeFieldName} type="text" value={strVal}
      oninput={(e) => onchange((e.target as HTMLInputElement).value)}
      aria-invalid={invalid || undefined} aria-describedby={describedBy} disabled={effectiveDisabled} placeholder={customPlaceholder} />
  {/if}
  {#if field.description}
    <p id={descriptionId} data-svadmin-field-description class="mt-1 text-xs leading-[1.667] text-muted-foreground">{field.description}</p>
  {/if}
</div>
