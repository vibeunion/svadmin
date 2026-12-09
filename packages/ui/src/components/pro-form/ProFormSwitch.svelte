<script lang="ts">
  import { untrack } from 'svelte';
  import { Switch } from '../ui/switch/index.js';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { allocateFieldSetSlotName, readProFormValue, writeProFormValue, useOptionalProFormContext, type ProFormFieldName, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    checked?: boolean | undefined;
    checkedChildren?: string | undefined;
    unCheckedChildren?: string | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    onchange?: ((checked: boolean) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    checked = $bindable(false),
    checkedChildren,
    unCheckedChildren,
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
  const currentChecked = $derived(Boolean(activeName && ctx ? readProFormValue(ctx, activeName) : checked));

  function updateValue(next: boolean): void {
    checked = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell name={activeName} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} value={currentChecked}>
  {#snippet children({ controlId, disabled: fieldDisabled })}
    <Switch
      id={controlId}
      checked={currentChecked}
      disabled={fieldDisabled}
      checkedText={checkedChildren}
      uncheckedText={unCheckedChildren}
      onCheckedChange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
