<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import KeyValueInput, { type KeyValueEntry } from '../KeyValueInput.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  export interface ProFormKeyValueProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: readonly KeyValueEntry[] | Record<string, string> | undefined;
    valueFormat?: 'entries' | 'record' | undefined;
    keyPlaceholder?: string | undefined;
    valuePlaceholder?: string | undefined;
    addLabel?: string | undefined;
    maxItems?: number | undefined;
    allowDuplicateKeys?: boolean | undefined;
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
    onchange?: ((entries: KeyValueEntry[], record: Record<string, string>) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable<readonly KeyValueEntry[] | Record<string, string>>([]),
    valueFormat = 'record',
    keyPlaceholder,
    valuePlaceholder,
    addLabel,
    maxItems = 50,
    allowDuplicateKeys = false,
    required,
    rules,
    readonly = false,
    disabled = false,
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
  }: ProFormKeyValueProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);

  function toEntryList(raw: unknown): KeyValueEntry[] {
    if (Array.isArray(raw)) {
      return raw
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => ({ key: String(it['key'] ?? ''), value: String(it['value'] ?? '') }));
    }
    if (raw && typeof raw === 'object') {
      return Object.entries(raw as Record<string, unknown>).map(([k, v]) => ({
        key: k,
        value: String(v ?? ''),
      }));
    }
    return [];
  }

  const rawStored = $derived(activeName && ctx ? readProFormValue(ctx, activeName) : value);
  const currentEntries = $derived(toEntryList(rawStored));

  function handleEntriesChange(nextEntries: KeyValueEntry[], nextRecord: Record<string, string>): void {
    const stored = valueFormat === 'entries' ? nextEntries : nextRecord;
    value = stored;
    if (activeName && ctx) writeProFormValue(ctx, activeName, stored);
    onchange?.(nextEntries, nextRecord);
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
  value={rawStored}
>
  {#snippet children({ disabled: fieldDisabled, readonly: fieldReadonly })}
    <KeyValueInput
      entries={currentEntries}
      {...(keyPlaceholder !== undefined ? { keyPlaceholder } : {})}
      {...(valuePlaceholder !== undefined ? { valuePlaceholder } : {})}
      {...(addLabel !== undefined ? { addLabel } : {})}
      {maxItems}
      {allowDuplicateKeys}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      ariaLabel={label ?? 'Key-value pairs'}
      onchange={handleEntriesChange}
    />
  {/snippet}
</ProFormFieldShell>
