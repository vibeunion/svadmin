<script lang="ts">
  import { untrack } from 'svelte';
  import Slider from '../Slider.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { allocateFieldSetSlotName, normalizeProFormFieldName, readProFormValue, writeProFormValue, useOptionalProFormContext, type ProFormFieldName, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: number | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    marks?: Record<number, string> | undefined;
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
    min = 0,
    max = 100,
    step = 1,
    marks,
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
  const currentValue = $derived(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'number' && Number.isFinite(raw) ? raw : min;
    })(),
  );

  function updateValue(next: number): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell name={activeName} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} value={currentValue}>
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <Slider
      id={controlId}
      name={htmlName}
      ariaLabel={label ?? htmlName ?? 'Slider'}
      {min}
      {max}
      {step}
      {marks}
      disabled={fieldDisabled}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
