<script lang="ts">
  import { untrack } from 'svelte';
  import { DEFAULT_CUSTOM_BRAND_COLOR } from '../../ui-preferences.svelte.js';
  import ColorPicker from '../ColorPicker.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { allocateFieldSetSlotName, normalizeProFormFieldName, readProFormValue, writeProFormValue, useOptionalProFormContext, type ProFormFieldName, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    showText?: boolean | undefined;
    showAlpha?: boolean | undefined;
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
    value = $bindable(DEFAULT_CUSTOM_BRAND_COLOR),
    showText = true,
    showAlpha = false,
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
  const currentValue = $derived(String((activeName && ctx ? readProFormValue(ctx, activeName) : value) ?? DEFAULT_CUSTOM_BRAND_COLOR));

  function updateValue(next: string): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell name={activeName} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} value={currentValue}>
  {#snippet children({ controlId, disabled: fieldDisabled })}
    <ColorPicker
      id={controlId}
      name={htmlName}
      {showText}
      {showAlpha}
      disabled={fieldDisabled}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
