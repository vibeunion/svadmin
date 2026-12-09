<script lang="ts">
  import Rate from '../Rate.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { useOptionalProFormContext, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  interface Props {
    name?: string | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: number | undefined;
    count?: number | undefined;
    allowHalf?: boolean | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    onchange?: ((value: number) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable(0),
    count = 5,
    allowHalf = false,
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
  const currentValue = $derived(
    (() => {
      const raw = name && ctx ? ctx.getValue(name) : value;
      return typeof raw === 'number' && Number.isFinite(raw) ? raw : 0;
    })(),
  );

  function updateValue(next: number): void {
    value = next;
    if (name && ctx) ctx.setValue(name, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell {name} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} value={currentValue}>
  {#snippet children({ disabled: fieldDisabled, invalid })}
    <Rate
      {name}
      ariaLabel={label ?? name ?? 'Rate'}
      {count}
      {allowHalf}
      disabled={fieldDisabled}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
