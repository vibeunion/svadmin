<script lang="ts">
  import { untrack } from 'svelte';
  import SegmentedControl, { type SegmentedControlItem } from '../SegmentedControl.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell, { type FieldOption } from './ProFormFieldShell.svelte';
  import { allocateFieldSetSlotName, normalizeProFormFieldName, readProFormValue, writeProFormValue, useOptionalProFormContext, type ProFormFieldName, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    ariaLabel?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    options: readonly SegmentedControlItem<string>[];
    block?: boolean | undefined;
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
    ariaLabel,
    tooltip,
    value = $bindable<string | undefined>(undefined),
    options,
    block = false,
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
  const currentValue = $derived<string | undefined>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return raw === undefined || raw === null ? undefined : String(raw);
    })(),
  );

  function updateValue(next: string): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
  }

  const normalizedOptions = $derived<readonly FieldOption[]>(
    options.map((opt) =>
      typeof opt === 'string'
        ? { label: opt, value: opt }
        : { label: opt.label, value: opt.value, ...(opt.disabled !== undefined ? { disabled: opt.disabled } : {}) },
    ),
  );
</script>

<ProFormFieldShell name={activeName} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} options={normalizedOptions} value={currentValue}>
  {#snippet children({ disabled: fieldDisabled })}
    <SegmentedControl
      ariaLabel={ariaLabel ?? label ?? htmlName ?? 'Segmented'}
      {options}
      {block}
      disabled={fieldDisabled}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
