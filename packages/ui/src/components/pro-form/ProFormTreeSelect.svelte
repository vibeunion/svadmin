<script lang="ts">
  import { untrack } from 'svelte';
  import TreeSelect, { type TreeSelectOption } from '../TreeSelect.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { allocateFieldSetSlotName, readProFormValue, writeProFormValue, useOptionalProFormContext, type ProFormFieldName, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  type TreeValue = string | number | (string | number)[] | undefined;

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: string | undefined;
    value?: TreeValue;
    treeData?: TreeSelectOption[] | undefined;
    options?: TreeSelectOption[] | undefined;
    multiple?: boolean | undefined;
    treeCheckable?: boolean | undefined;
    showSearch?: boolean | undefined;
    allowClear?: boolean | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    onchange?: ((value: TreeValue) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    placeholder,
    value = $bindable<TreeValue>(undefined),
    treeData,
    options,
    multiple = false,
    treeCheckable = false,
    showSearch = true,
    allowClear = true,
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
  const currentValue = $derived<TreeValue>((activeName && ctx ? readProFormValue(ctx, activeName) : value) as TreeValue);

  function updateValue(next: TreeValue): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell name={activeName} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} value={currentValue}>
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <TreeSelect
      id={controlId}
      options={treeData ?? options ?? []}
      {multiple}
      {treeCheckable}
      {showSearch}
      {allowClear}
      {placeholder}
      disabled={fieldDisabled}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
