<script lang="ts">
  import { untrack } from 'svelte';
  import OtelTraceparentInput, {
    DEFAULT_OTEL_TRACEPARENT_PRESETS,
    type OtelTraceparentParseResult,
    type OtelTraceparentPresetOption,
  } from '../OtelTraceparentInput.svelte';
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

  export interface ProFormOtelTraceparentProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly OtelTraceparentPresetOption[] | undefined;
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
    fieldProps?: Record<string, unknown> | undefined;
    onchange?:
      | ((header: string, analysis: OtelTraceparentParseResult) => void)
      | undefined;
  }

  const DEFAULT_HEADER =
    '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_HEADER),
    presets = DEFAULT_OTEL_TRACEPARENT_PRESETS,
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
    fieldProps,
    onchange,
  }: ProFormOtelTraceparentProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentHeader = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_HEADER;
    })(),
  );

  function handleHeaderChange(
    nextHeader: string,
    analysis: OtelTraceparentParseResult,
  ): void {
    value = nextHeader;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextHeader);
    onchange?.(nextHeader, analysis);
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
  {fieldProps}
  value={currentHeader}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <OtelTraceparentInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentHeader}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handleHeaderChange}
    />
  {/snippet}
</ProFormFieldShell>
