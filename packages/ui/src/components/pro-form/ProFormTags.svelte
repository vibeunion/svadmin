<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import TagsInput, { type TagsInputChangeMeta, type TagsInputValidationResult } from '../TagsInput.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    writeProFormValue,
    useOptionalProFormContext,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string[] | undefined;
    placeholder?: string | undefined;
    maxItems?: number | undefined;
    maxTagCount?: number | 'responsive' | undefined;
    dragToSort?: boolean | undefined;
    saveOnBlur?: boolean | undefined;
    allowClear?: boolean | undefined;
    validate?: ((input: string, values: string[]) => TagsInputValidationResult | Promise<TagsInputValidationResult>) | undefined;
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
    onchange?: ((value: string[], meta: TagsInputChangeMeta) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable<string[]>([]),
    placeholder,
    maxItems,
    maxTagCount,
    dragToSort = false,
    saveOnBlur = false,
    allowClear = true,
    validate,
    required,
    rules,
    readonly,
    disabled,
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
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentValue = $derived(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : [];
    })(),
  );

  function updateValue(next: string[], meta: TagsInputChangeMeta): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next, meta);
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
  value={currentValue}
>
  {#snippet children({ disabled: fieldDisabled, invalid, fieldProps: fp })}
    <TagsInput
      name={htmlName}
      ariaLabel={label ?? htmlName ?? 'Tags'}
      placeholder={typeof fp['placeholder'] === 'string' ? fp['placeholder'] : placeholder}
      maxItems={typeof fp['maxItems'] === 'number' ? fp['maxItems'] : maxItems}
      maxTagCount={maxTagCount}
      dragToSort={typeof fp['dragToSort'] === 'boolean' ? fp['dragToSort'] : dragToSort}
      saveOnBlur={typeof fp['saveOnBlur'] === 'boolean' ? fp['saveOnBlur'] : saveOnBlur}
      allowClear={typeof fp['allowClear'] === 'boolean' ? fp['allowClear'] : allowClear}
      {validate}
      disabled={fieldDisabled}
      readonly={Boolean(readonly)}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
