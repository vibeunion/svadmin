<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import CodeEditor from '../CodeEditor.svelte';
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

  export interface ProFormCodeProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: string | undefined;
    value?: string | undefined;
    lineNumbers?: boolean | undefined;
    lineWrapping?: boolean | undefined;
    tabSize?: number | undefined;
    extensions?: readonly unknown[] | undefined;
    lang?: unknown;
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
    onchange?: ((value: string) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    placeholder,
    value = $bindable<string | undefined>(''),
    lineNumbers = true,
    lineWrapping = true,
    tabSize = 2,
    extensions,
    lang,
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
  }: ProFormCodeProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const currentCode = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : '';
    })(),
  );

  function handleCodeChange(next: string): void {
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
  value={currentCode}
>
  {#snippet children({ disabled: fieldDisabled, readonly: fieldReadonly })}
    <CodeEditor
      value={currentCode}
      {...(placeholder !== undefined ? { placeholder } : {})}
      {lineNumbers}
      {lineWrapping}
      {tabSize}
      {...(extensions !== undefined ? { extensions } : {})}
      {...(lang !== undefined ? { lang } : {})}
      readonly={fieldReadonly}
      editable={!fieldDisabled && !fieldReadonly}
      ariaLabel={label ?? placeholder ?? 'Code editor'}
      onchange={handleCodeChange}
    />
  {/snippet}
</ProFormFieldShell>
