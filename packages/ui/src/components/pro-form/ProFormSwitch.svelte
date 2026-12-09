<script lang="ts">
  import { Switch } from '../ui/switch/index.js';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { useOptionalProFormContext, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  interface Props {
    name?: string | undefined;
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
  const currentChecked = $derived(Boolean(name && ctx ? ctx.getValue(name) : checked));

  function updateValue(next: boolean): void {
    checked = next;
    if (name && ctx) ctx.setValue(name, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell {name} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} value={currentChecked}>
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
