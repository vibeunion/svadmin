<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import JsonEditor from '../JsonEditor.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  export interface ProFormJsonProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: unknown;
    mode?: 'tree' | 'text' | 'table' | undefined;
    height?: string | undefined;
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
    onchange?: ((value: unknown) => void) | undefined;
    onerror?: ((message: string) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable<unknown>(undefined),
    mode = 'text',
    height = '14rem',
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
    onerror,
  }: ProFormJsonProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const currentValue = $derived(activeName && ctx ? readProFormValue(ctx, activeName) : value);

  function handleJsonChange(next: unknown): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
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
  {#snippet children({ disabled: fieldDisabled, readonly: fieldReadonly })}
    <JsonEditor
      value={currentValue}
      {mode}
      {height}
      readonly={fieldReadonly || fieldDisabled}
      ariaLabel={label ?? 'JSON editor'}
      onchange={handleJsonChange}
      {...(onerror !== undefined ? { onerror } : {})}
    />
  {/snippet}
</ProFormFieldShell>
