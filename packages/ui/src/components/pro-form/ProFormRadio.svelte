<script lang="ts">
  import { untrack } from 'svelte';
  import type { ValueEnumMap } from '@svadmin/core';
  import RadioGroup, { type RadioGroupOption } from '../RadioGroup.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell, { type FieldOption } from './ProFormFieldShell.svelte';
  import { allocateFieldSetSlotName, normalizeProFormFieldName, readProFormValue, writeProFormValue, useOptionalProFormContext, type ProFormFieldName, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | null | undefined;
    options?: readonly RadioGroupOption<string>[] | undefined;
    valueEnum?: ValueEnumMap | undefined;
    dict?: string | undefined;
    request?: (() => Promise<readonly FieldOption[]>) | undefined;
    radioType?: 'default' | 'button' | 'card' | undefined;
    direction?: 'horizontal' | 'vertical' | undefined;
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
    value = $bindable<string | null | undefined>(null),
    options,
    valueEnum,
    dict,
    request,
    radioType = 'default',
    direction = 'horizontal',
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
  const shellOptions = $derived(options as readonly FieldOption[] | undefined);
  const currentValue = $derived<string | null>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return raw === undefined || raw === null ? null : String(raw);
    })(),
  );

  function resolveRadioOptions(resolvedOptions: readonly FieldOption[]): readonly RadioGroupOption<string>[] {
    if (options && options.length > 0) return options;
    return resolvedOptions.map((o) => ({
      value: String(o.value),
      label: o.label,
      ...(o.disabled !== undefined ? { disabled: o.disabled } : {}),
    }));
  }

  function updateValue(next: string): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  {rules}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  options={shellOptions}
  {valueEnum}
  {dict}
  {request}
  value={currentValue}
>
  {#snippet children({ disabled: fieldDisabled, invalid, resolvedOptions })}
    <RadioGroup
      name={htmlName}
      ariaLabel={label ?? htmlName ?? 'Radio'}
      options={resolveRadioOptions(resolvedOptions)}
      optionType={radioType}
      {direction}
      disabled={fieldDisabled}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
