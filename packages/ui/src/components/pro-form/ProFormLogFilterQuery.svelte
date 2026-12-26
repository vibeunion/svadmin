<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import LogFilterQueryInput, {
    DEFAULT_LOG_FILTER_PRESETS,
    type LogFilterPresetOption,
    type LogFilterValidationResult,
  } from '../LogFilterQueryInput.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  export interface ProFormLogFilterQueryProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly LogFilterPresetOption[] | undefined;
    placeholder?: string | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?:
      | ((query: string, analysis: LogFilterValidationResult) => void)
      | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable('service="api-gateway" status>=500 duration_ms>250'),
    presets = DEFAULT_LOG_FILTER_PRESETS,
    placeholder,
    required,
    rules,
    readonly = false,
    disabled = false,
    hidden,
    width,
    colProps,
    labelCol,
    wrapperCol,
    addonBefore,
    addonAfter,
    formItemProps,
    fieldProps,
    onchange,
  }: ProFormLogFilterQueryProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentQuery = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string'
        ? raw
        : 'service="api-gateway" status>=500 duration_ms>250';
    })(),
  );

  function handleQueryChange(
    nextQuery: string,
    analysis: LogFilterValidationResult,
  ): void {
    value = nextQuery;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextQuery);
    onchange?.(nextQuery, analysis);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  {rules}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  {labelCol}
  {wrapperCol}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  value={currentQuery}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <LogFilterQueryInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentQuery}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'Structured observability log filter query'}
      onchange={handleQueryChange}
    />
  {/snippet}
</ProFormFieldShell>
