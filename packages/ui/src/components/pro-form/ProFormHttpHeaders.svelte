<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import HttpHeaderInput, {
    DEFAULT_HTTP_HEADER_PRESETS,
    type HttpHeaderEntry,
    type HttpHeaderPresetOption,
    type HttpHeaderValidationResult,
  } from '../HttpHeaderInput.svelte';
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

  export interface ProFormHttpHeadersProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: readonly HttpHeaderEntry[] | undefined;
    presets?: readonly HttpHeaderPresetOption[] | undefined;
    maskSensitiveValues?: boolean | undefined;
    maxHeaders?: number | undefined;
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
      | ((
          entries: readonly HttpHeaderEntry[],
          validation: HttpHeaderValidationResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_ENTRIES: readonly HttpHeaderEntry[] = [
    { name: 'Content-Type', value: 'application/json' },
  ];

  let {
    name,
    label,
    tooltip,
    value = $bindable<readonly HttpHeaderEntry[]>(DEFAULT_ENTRIES),
    presets = DEFAULT_HTTP_HEADER_PRESETS,
    maskSensitiveValues = true,
    maxHeaders = 24,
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
  }: ProFormHttpHeadersProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentEntries = $derived<readonly HttpHeaderEntry[]>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return Array.isArray(raw)
        ? (raw as readonly HttpHeaderEntry[])
        : DEFAULT_ENTRIES;
    })(),
  );

  function handleHeadersChange(
    nextEntries: readonly HttpHeaderEntry[],
    validation: HttpHeaderValidationResult,
  ): void {
    value = nextEntries;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextEntries);
    onchange?.(nextEntries, validation);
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
  value={currentEntries}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <HttpHeaderInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentEntries}
      {presets}
      {maskSensitiveValues}
      {maxHeaders}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'HTTP request and webhook headers'}
      onchange={handleHeadersChange}
    />
  {/snippet}
</ProFormFieldShell>
