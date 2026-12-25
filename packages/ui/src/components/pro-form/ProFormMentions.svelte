<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import MentionsInput, { type MentionOption } from '../MentionsInput.svelte';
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
    type ProFormValueHook,
  } from './pro-form-context.svelte.js';

  export interface ProFormMentionsProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: string | undefined;
    value?: string | undefined;
    options?: MentionOption[] | undefined;
    users?: MentionOption[] | undefined;
    tags?: MentionOption[] | undefined;
    prefixOptions?: Record<string, MentionOption[]> | undefined;
    triggers?: string[] | undefined;
    prefix?: string | string[] | undefined;
    split?: string | undefined;
    rows?: number | undefined;
    autoSize?: boolean | { minRows?: number; maxRows?: number } | undefined;
    allowClear?: boolean | undefined;
    placement?: 'top' | 'bottom' | undefined;
    notFoundContent?: string | undefined;
    debounceMs?: number | undefined;
    onSearch?:
      | ((query: string, prefix: string) => MentionOption[] | Promise<MentionOption[]>)
      | ((query: string, prefix: string) => Promise<void>)
      | ((query: string, prefix: string) => void)
      | undefined;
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
    onchange?: ((value: string) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    placeholder,
    value = $bindable<string>(''),
    options,
    users,
    tags,
    prefixOptions,
    triggers,
    prefix,
    split,
    rows = 3,
    autoSize,
    allowClear = false,
    placement,
    notFoundContent,
    debounceMs,
    onSearch,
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
  }: ProFormMentionsProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const currentValue = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return raw === undefined || raw === null ? '' : String(raw);
    })(),
  );

  function handleChange(next: string): void {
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
  {convertValue}
  {transform}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  value={currentValue}
>
  {#snippet children({ disabled: fieldDisabled, fieldProps: fp })}
    {@const resolvedPlaceholder = typeof fp['placeholder'] === 'string' ? fp['placeholder'] : placeholder}
    <MentionsInput
      value={currentValue}
      {...(resolvedPlaceholder !== undefined ? { placeholder: resolvedPlaceholder } : {})}
      {...(options !== undefined ? { options } : {})}
      {...(users !== undefined ? { users } : {})}
      {...(tags !== undefined ? { tags } : {})}
      {...(prefixOptions !== undefined ? { prefixOptions } : {})}
      {...(triggers !== undefined ? { triggers } : {})}
      {...(prefix !== undefined ? { prefix } : {})}
      {...(split !== undefined ? { split } : {})}
      rows={typeof fp['rows'] === 'number' ? fp['rows'] : rows}
      {...(autoSize !== undefined ? { autoSize } : {})}
      allowClear={typeof fp['allowClear'] === 'boolean' ? fp['allowClear'] : allowClear}
      {...(placement !== undefined ? { placement } : {})}
      {...(notFoundContent !== undefined ? { notFoundContent } : {})}
      {...(debounceMs !== undefined ? { debounceMs } : {})}
      {...(onSearch !== undefined ? { onSearch } : {})}
      disabled={fieldDisabled}
      onchange={handleChange}
    />
  {/snippet}
</ProFormFieldShell>
