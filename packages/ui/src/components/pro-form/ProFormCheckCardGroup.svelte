<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import type { ValueEnumMap } from '@svadmin/core';
  import CheckCardGroup, {
    type CheckCardGroupBreakpoints,
    type CheckCardOption,
  } from '../CheckCardGroup.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell, { type FieldOption } from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  export interface ProFormCheckCardGroupProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: unknown;
    options?: readonly CheckCardOption[] | undefined;
    valueEnum?: ValueEnumMap | undefined;
    dict?: string | undefined;
    request?: (() => Promise<readonly FieldOption[]>) | undefined;
    multiple?: boolean | undefined;
    columns?: number | CheckCardGroupBreakpoints | undefined;
    gutter?: number | [number, number] | undefined;
    size?: 'default' | 'small' | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?: ((value: unknown) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable<unknown>(undefined),
    options,
    valueEnum,
    dict,
    request,
    multiple = false,
    columns = 2,
    gutter,
    size = 'default',
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    labelCol,
    wrapperCol,
    addonBefore,
    addonAfter,
    formItemProps,
    fieldProps,
    onchange,
  }: ProFormCheckCardGroupProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const currentValue = $derived<unknown>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      if (raw !== undefined) return raw;
      return multiple ? [] : null;
    })(),
  );

  function resolveCards(resolvedOptions: readonly FieldOption[]): readonly CheckCardOption[] {
    if (options && options.length > 0) return options;
    return resolvedOptions.map((opt) => ({
      value: opt.value,
      title: opt.label,
      ...(opt.disabled !== undefined ? { disabled: opt.disabled } : {}),
    }));
  }

  function updateValue(next: unknown): void {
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
  {labelCol}
  {wrapperCol}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  {valueEnum}
  {dict}
  {request}
  value={currentValue}
>
  {#snippet children({ disabled: fieldDisabled, resolvedOptions })}
    {@const resolvedCols = columns}
    {@const resolvedGutter = gutter}
    {@const resolvedSize = size}
    <CheckCardGroup
      options={resolveCards(resolvedOptions)}
      {multiple}
      disabled={fieldDisabled}
      value={currentValue}
      onchange={updateValue}
      {...(resolvedCols !== undefined ? { columns: resolvedCols } : {})}
      {...(resolvedGutter !== undefined ? { gutter: resolvedGutter } : {})}
      {...(resolvedSize !== undefined ? { size: resolvedSize } : {})}
    />
  {/snippet}
</ProFormFieldShell>
