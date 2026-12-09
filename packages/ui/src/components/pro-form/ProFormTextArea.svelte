<script lang="ts">
  import { untrack } from 'svelte';
  import { Textarea } from '../ui/textarea/index.js';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { allocateFieldSetSlotName, normalizeProFormFieldName, readProFormValue, writeProFormValue, useOptionalProFormContext, type ProFormFieldName, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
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
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentValue = $derived(String((activeName && ctx ? readProFormValue(ctx, activeName) : value) ?? ''));

  function updateValue(next: string): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell name={activeName} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} value={currentValue}>
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <Textarea
      id={controlId}
      name={htmlName}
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
