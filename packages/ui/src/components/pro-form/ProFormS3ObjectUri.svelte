<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import S3ObjectUriInput, {
    DEFAULT_S3_OBJECT_URI_PRESETS,
    type S3ObjectUriParseResult,
    type S3ObjectUriPresetOption,
  } from '../S3ObjectUriInput.svelte';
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

  export interface ProFormS3ObjectUriProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly S3ObjectUriPresetOption[] | undefined;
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
      | ((uri: string, analysis: S3ObjectUriParseResult) => void)
      | undefined;
  }

  const DEFAULT_URI =
    's3://corp-lakehouse-prod/warehouse/orders/dt=2026-12-26/';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_URI),
    presets = DEFAULT_S3_OBJECT_URI_PRESETS,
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
  }: ProFormS3ObjectUriProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentUri = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_URI;
    })(),
  );

  function handleUriChange(
    nextUri: string,
    analysis: S3ObjectUriParseResult,
  ): void {
    value = nextUri;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextUri);
    onchange?.(nextUri, analysis);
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
  value={currentUri}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <S3ObjectUriInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentUri}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'Cloud object storage URI'}
      onchange={handleUriChange}
    />
  {/snippet}
</ProFormFieldShell>
