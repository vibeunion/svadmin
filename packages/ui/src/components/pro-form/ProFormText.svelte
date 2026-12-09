<script lang="ts">
  import { Input } from '../ui/input/index.js';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { useOptionalProFormContext, type ProFormFieldWidth, type ProFormValueHook } from './pro-form-context.svelte.js';

  interface Props {
    name?: string | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: string | undefined;
    value?: string | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    allowClear?: boolean | undefined;
    maxLength?: number | undefined;
    showWordLimit?: boolean | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    onchange?: ((value: string) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    placeholder = '',
    value = $bindable(''),
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    allowClear = false,
    maxLength,
    showWordLimit = false,
    convertValue,
    transform,
    onchange,
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const currentValue = $derived(String((name && ctx ? ctx.getValue(name) : value) ?? ''));

  function updateValue(next: string): void {
    value = next;
    if (name && ctx) ctx.setValue(name, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell {name} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} {convertValue} {transform} value={currentValue}>
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <Input
      id={controlId}
      {name}
      value={currentValue}
      {placeholder}
      disabled={fieldDisabled}
      {allowClear}
      {maxLength}
      {showWordLimit}
      aria-invalid={invalid ? 'true' : undefined}
      oninput={(e) => updateValue((e.currentTarget as HTMLInputElement).value)}
      onclear={() => updateValue('')}
    />
  {/snippet}
</ProFormFieldShell>
