<script lang="ts">
  import { untrack } from 'svelte';
  import JsonPatchOperationInput, {
    DEFAULT_JSON_PATCH_OPERATION_PRESETS,
    type JsonPatchOperationInspectResult,
    type JsonPatchOperationPresetOption,
  } from '../JsonPatchOperationInput.svelte';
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

  export interface ProFormJsonPatchOperationProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly JsonPatchOperationPresetOption[] | undefined;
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
      | ((patch: string, analysis: JsonPatchOperationInspectResult) => void)
      | undefined;
  }

  const DEFAULT_PATCH =
    '[{"op":"test","path":"/metadata/resourceVersion","value":"42"},{"op":"replace","path":"/spec/replicas","value":4}]';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_PATCH),
    presets = DEFAULT_JSON_PATCH_OPERATION_PRESETS,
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
  }: ProFormJsonPatchOperationProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentPatch = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_PATCH;
    })(),
  );

  function handlePatchChange(
    nextPatch: string,
    analysis: JsonPatchOperationInspectResult,
  ): void {
    value = nextPatch;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextPatch);
    onchange?.(nextPatch, analysis);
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
  value={currentPatch}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <JsonPatchOperationInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentPatch}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handlePatchChange}
    />
  {/snippet}
</ProFormFieldShell>
