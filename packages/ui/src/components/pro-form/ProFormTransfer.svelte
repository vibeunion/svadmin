<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import Transfer, { type TransferItem } from '../Transfer.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    writeProFormValue,
    useOptionalProFormContext,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    dataSource?: TransferItem[] | undefined;
    options?: TransferItem[] | undefined;
    value?: (string | number)[] | undefined;
    titles?: [string, string] | undefined;
    showSearch?: boolean | undefined;
    oneWay?: boolean | undefined;
    pagination?: boolean | { pageSize?: number } | undefined;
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
    onchange?: ((targetKeys: (string | number)[]) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    dataSource,
    options,
    value = $bindable<(string | number)[]>([]),
    titles,
    showSearch = false,
    oneWay = false,
    pagination,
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
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const resolvedItems = $derived(dataSource ?? options ?? []);
  const currentKeys = $derived(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return Array.isArray(raw) ? raw.filter((item): item is string | number => typeof item === 'string' || typeof item === 'number') : [];
    })(),
  );

  function updateKeys(nextKeys: (string | number)[]): void {
    value = nextKeys;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextKeys);
    onchange?.(nextKeys);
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
  value={currentKeys}
>
  {#snippet children({ disabled: fieldDisabled, invalid })}
    <Transfer
      id={htmlName}
      dataSource={resolvedItems}
      targetKeys={currentKeys}
      {titles}
      {showSearch}
      {oneWay}
      {pagination}
      disabled={fieldDisabled || Boolean(readonly)}
      {invalid}
      onchange={(nextKeys) => updateKeys(nextKeys)}
    />
  {/snippet}
</ProFormFieldShell>
