<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import CheckTagGroup, { type CheckTagOption } from '../CheckTagGroup.svelte';
  import type { CheckableTagSize } from '../CheckableTag.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell, { type FieldOption } from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
    type ProFormValueHook,
  } from './pro-form-context.svelte.js';

  export interface ProFormCheckTagGroupProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    ariaLabel?: string | undefined;
    tooltip?: string | undefined;
    options: readonly (CheckTagOption | string)[];
    multiple?: boolean | undefined;
    value?: string | string[] | undefined;
    allowClear?: boolean | undefined;
    size?: CheckableTagSize | undefined;
    bordered?: boolean | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?: ((value: string | string[]) => void) | undefined;
    onChange?: ((value: string | string[]) => void) | undefined;
  }

  let {
    name,
    label,
    ariaLabel,
    tooltip,
    options,
    multiple = true,
    value = $bindable<string | string[] | undefined>(undefined),
    allowClear = true,
    size = 'default',
    bordered = true,
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    labelCol,
    wrapperCol,
    convertValue,
    transform,
    addonBefore,
    addonAfter,
    formItemProps,
    fieldProps,
    onchange,
    onChange,
  }: ProFormCheckTagGroupProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentValue = $derived<string | string[]>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      if (multiple) {
        if (Array.isArray(raw)) return raw.map((item) => String(item));
        return typeof raw === 'string' && raw.length > 0 ? [raw] : [];
      }
      if (Array.isArray(raw)) return raw[0] !== undefined ? String(raw[0]) : '';
      return raw === undefined || raw === null ? '' : String(raw);
    })(),
  );

  const normalizedShellOptions = $derived<readonly FieldOption[]>(
    options.map((opt) =>
      typeof opt === 'string'
        ? { label: opt, value: opt }
        : {
            label: opt.label,
            value: opt.value,
            ...(opt.disabled !== undefined ? { disabled: opt.disabled } : {}),
          },
    ),
  );

  function handleUpdate(next: string | string[]): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
    onChange?.(next);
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
  {convertValue}
  {transform}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  options={normalizedShellOptions}
  value={currentValue}
>
  {#snippet children({ disabled: fieldDisabled })}
    <CheckTagGroup
      ariaLabel={ariaLabel ?? label ?? htmlName ?? 'Filter tags'}
      {options}
      {multiple}
      {allowClear}
      {size}
      {bordered}
      disabled={fieldDisabled}
      value={currentValue}
      onChange={handleUpdate}
    />
  {/snippet}
</ProFormFieldShell>
