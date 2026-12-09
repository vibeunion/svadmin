<script lang="ts">
  import { Textarea } from '../ui/textarea/index.js';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { useOptionalProFormContext, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  interface Props {
    name?: string | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: string | undefined;
    value?: string | undefined;
    rows?: number | undefined;
    maxLength?: number | undefined;
    showWordLimit?: boolean | undefined;
    autoSize?: boolean | { minRows?: number; maxRows?: number } | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    onchange?: ((value: string) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    placeholder = '',
    value = $bindable(''),
    rows = 3,
    maxLength,
    showWordLimit = false,
    autoSize = false,
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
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

<ProFormFieldShell {name} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} value={currentValue}>
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <Textarea
      id={controlId}
      {name}
      {rows}
      {placeholder}
      {maxLength}
      {showWordLimit}
      {autoSize}
      disabled={fieldDisabled}
      aria-invalid={invalid ? 'true' : undefined}
      value={currentValue}
      oninput={(e) => updateValue((e.currentTarget as HTMLTextAreaElement).value)}
    />
  {/snippet}
</ProFormFieldShell>
