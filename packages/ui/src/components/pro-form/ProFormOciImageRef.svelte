<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import OciImageRefInput, {
    DEFAULT_OCI_IMAGE_PRESETS,
    type OciImagePresetOption,
    type OciImageRefValidationResult,
  } from '../OciImageRefInput.svelte';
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

  export interface ProFormOciImageRefProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly OciImagePresetOption[] | undefined;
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
      | ((imageRef: string, analysis: OciImageRefValidationResult) => void)
      | undefined;
  }

  const DEFAULT_REF =
    'ghcr.io/org/ledger-api:1.24.2@sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_REF),
    presets = DEFAULT_OCI_IMAGE_PRESETS,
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
  }: ProFormOciImageRefProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentRef = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_REF;
    })(),
  );

  function handleRefChange(
    nextRef: string,
    analysis: OciImageRefValidationResult,
  ): void {
    value = nextRef;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextRef);
    onchange?.(nextRef, analysis);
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
  value={currentRef}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <OciImageRefInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentRef}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'OCI container image reference'}
      onchange={handleRefChange}
    />
  {/snippet}
</ProFormFieldShell>
