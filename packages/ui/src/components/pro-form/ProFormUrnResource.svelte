<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import UrnResourceInput, {
    DEFAULT_URN_RESOURCE_PRESETS,
    type UrnResourcePresetOption,
    type UrnResourceValidationResult,
  } from '../UrnResourceInput.svelte';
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

  export interface ProFormUrnResourceProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly UrnResourcePresetOption[] | undefined;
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
      | ((urn: string, analysis: UrnResourceValidationResult) => void)
      | undefined;
  }

  const DEFAULT_URN =
    'urn:enterprise:kms:ap-east-1:tenant-prod:key/ledger-signing-v2';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_URN),
    presets = DEFAULT_URN_RESOURCE_PRESETS,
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
  }: ProFormUrnResourceProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentUrn = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_URN;
    })(),
  );

  function handleUrnChange(
    nextUrn: string,
    analysis: UrnResourceValidationResult,
  ): void {
    value = nextUrn;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextUrn);
    onchange?.(nextUrn, analysis);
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
  value={currentUrn}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <UrnResourceInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentUrn}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'Cloud-neutral IAM URN resource identifier'}
      onchange={handleUrnChange}
    />
  {/snippet}
</ProFormFieldShell>
