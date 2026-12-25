<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import ByteSizeInput, {
    DEFAULT_BYTE_SIZE_PRESETS,
    type ByteSizeBaseMode,
    type ByteSizePresetOption,
    type ByteSizeUnit,
  } from '../ByteSizeInput.svelte';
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

  export interface ProFormByteSizeProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: number | undefined;
    defaultUnit?: ByteSizeUnit | undefined;
    baseMode?: ByteSizeBaseMode | undefined;
    minBytes?: number | undefined;
    maxBytes?: number | undefined;
    presets?: readonly ByteSizePresetOption[] | undefined;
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
    onchange?: ((bytes: number, canonical: string) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable(256 * 1024 ** 2),
    defaultUnit = 'MB',
    baseMode = 'iec-1024',
    minBytes,
    maxBytes,
    presets = DEFAULT_BYTE_SIZE_PRESETS,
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
  }: ProFormByteSizeProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentBytes = $derived<number>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'number' && Number.isFinite(raw) ? raw : 256 * 1024 ** 2;
    })(),
  );

  function handleBytesChange(nextBytes: number, canonical: string): void {
    value = nextBytes;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextBytes);
    onchange?.(nextBytes, canonical);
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
  value={currentBytes}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <ByteSizeInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentBytes}
      {defaultUnit}
      {baseMode}
      {...(minBytes !== undefined ? { minBytes } : {})}
      {...(maxBytes !== undefined ? { maxBytes } : {})}
      {presets}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'Byte capacity quota'}
      onchange={handleBytesChange}
    />
  {/snippet}
</ProFormFieldShell>
