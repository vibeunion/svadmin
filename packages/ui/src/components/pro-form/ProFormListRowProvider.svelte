<script lang="ts">
  import type { Snippet } from 'svelte';
  import { provideFormValuesContext } from '../form-values-context.js';
  import {
    getProFormPathValue,
    normalizeProFormFieldName,
    provideProFormContext,
    setProFormPathValue,
    useOptionalProFormContext,
    type ProFormFieldName,
  } from './pro-form-context.svelte.js';

  interface Props {
    listName?: ProFormFieldName | undefined;
    index: number;
    item: unknown;
    getItem?: ((index: number) => unknown) | undefined;
    disabled?: boolean;
    onRowChange: (index: number, nextItem: unknown) => void;
    children: Snippet;
  }

  let {
    listName,
    index,
    item,
    getItem,
    disabled = false,
    onRowChange,
    children,
  }: Props = $props();

  const parentCtx = useOptionalProFormContext();
  const listKey = $derived(normalizeProFormFieldName(listName));
  const rowPrefix = $derived(listKey ? `${listKey}.${index}.` : undefined);
  const toRecord = (val: unknown): Record<string, unknown> =>
    val !== null && typeof val === 'object' && !Array.isArray(val) ? (val as Record<string, unknown>) : {};
  const rowRecord = $derived<Record<string, unknown>>(toRecord(item));

  function scopedKey(childName: ProFormFieldName): ProFormFieldName | undefined {
    const childKey = normalizeProFormFieldName(childName);
    if (!rowPrefix || !childKey) return undefined;
    return `${rowPrefix}${childKey}`;
  }

  provideFormValuesContext({
    get values() { return rowRecord; },
    setFieldValue(childName, nextVal) {
      const latestRecord = getItem ? toRecord(getItem(index)) : rowRecord;
      onRowChange(index, setProFormPathValue(latestRecord, childName, nextVal));
    },
  });

  provideProFormContext({
    get values() { return rowRecord; },
    get rootValues() { return parentCtx?.rootValues ?? parentCtx?.values ?? rowRecord; },
    get errors() {
      if (!parentCtx || !rowPrefix) return {};
      const mapped: Record<string, string | undefined> = {};
      for (const [k, msg] of Object.entries(parentCtx.errors)) {
        if (k.startsWith(rowPrefix)) mapped[k.slice(rowPrefix.length)] = msg;
      }
      return mapped;
    },
    get readonly() { return parentCtx?.readonly ?? false; },
    get disabled() { return disabled || (parentCtx?.disabled ?? false); },
    get size() { return parentCtx?.size ?? 'default'; },
    get layout() { return parentCtx?.layout ?? 'vertical'; },
    get labelWidth() { return parentCtx?.labelWidth; },
    get labelAlign() { return parentCtx?.labelAlign; },
    get labelCol() { return parentCtx?.labelCol; },
    get wrapperCol() { return parentCtx?.wrapperCol; },
    get grid() { return parentCtx?.grid ?? false; },
    get colProps() { return parentCtx?.colProps; },
    get submitting() { return parentCtx?.submitting ?? false; },
    ...(parentCtx?.validateTrigger !== undefined ? { get validateTrigger() { return parentCtx.validateTrigger; } } : {}),
    get formRef() { return parentCtx?.formRef; },
    getValue(childName) {
      return getProFormPathValue(rowRecord, childName);
    },
    setValue(childName, nextVal) {
      const latestRecord = getItem ? toRecord(getItem(index)) : rowRecord;
      onRowChange(index, setProFormPathValue(latestRecord, childName, nextVal));
    },
    getPathValue(childName) {
      return getProFormPathValue(rowRecord, childName);
    },
    setPathValue(childName, nextVal) {
      const latestRecord = getItem ? toRecord(getItem(index)) : rowRecord;
      onRowChange(index, setProFormPathValue(latestRecord, childName, nextVal));
    },
    registerField(childName, getRules) {
      const full = scopedKey(childName);
      if (!parentCtx || !full) return () => {};
      return parentCtx.registerField(full, getRules);
    },
    registerTransform(childName, fn) {
      const full = scopedKey(childName);
      if (!parentCtx?.registerTransform || !full) return () => {};
      return parentCtx.registerTransform(full, fn);
    },
    registerConvertValue(childName, fn) {
      const full = scopedKey(childName);
      if (!parentCtx?.registerConvertValue || !full) return () => {};
      return parentCtx.registerConvertValue(full, fn);
    },
    notifyFieldBlur(childName) {
      const full = scopedKey(childName);
      if (parentCtx && full) parentCtx.notifyFieldBlur?.(full);
    },
    validateField(childName) {
      const full = scopedKey(childName);
      return parentCtx && full ? parentCtx.validateField(full) : Promise.resolve(true);
    },
    validateAll() { return parentCtx ? parentCtx.validateAll() : Promise.resolve(true); },
    reset() { parentCtx?.reset(); },
    submit() { return parentCtx ? parentCtx.submit() : Promise.resolve(); },
  });
</script>

{@render children()}
