<script lang="ts" generics="T = Record<string, unknown>">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import DynamicFormList, { type FormListActionGuard } from '../DynamicFormList.svelte';
  import { useOptionalDeclarativeFormContext, type FormRule } from '../form-context.svelte.js';
  import {
    normalizeProFormFieldName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
  } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    items?: T[] | undefined;
    value?: T[] | undefined;
    initialValue?: T[] | undefined;
    label?: string | undefined;
    description?: string | undefined;
    rules?: FormRule[] | undefined;
    required?: boolean | undefined;
    min?: number | undefined;
    max?: number | undefined;
    minItems?: number | undefined;
    maxItems?: number | undefined;
    defaultItem?: T | undefined;
    creatorRecord?: T | (() => T) | undefined;
    createItem?: (() => T) | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    draggable?: boolean | undefined;
    variant?: 'card' | 'inline' | undefined;
    emptyText?: string | undefined;
    alwaysShowItemLabel?: boolean | undefined;
    creatorButtonProps?: { creatorButtonText?: string; position?: 'top' | 'bottom'; disabled?: boolean } | false | undefined;
    copyIconProps?: { tooltipText?: string; disabled?: boolean } | false | undefined;
    deleteIconProps?: { tooltipText?: string; disabled?: boolean } | false | undefined;
    onAfterAdd?: ((item: T, items: T[]) => void) | undefined;
    onBeforeRemove?: ((index: number, item: T) => boolean | Promise<boolean>) | undefined;
    actionGuard?: FormListActionGuard<T> | undefined;
    itemRender?: Snippet<[{ item: T; index: number; body: Snippet; action: Snippet }]> | undefined;
    itemContainerRender?: Snippet<[{ item: T; index: number; content: Snippet }]> | undefined;
    actionRef?: ((actions: { add: (item?: T, insertIndex?: number) => void | Promise<void>; remove: (index: number) => void | Promise<void>; move: (from: number, to: number) => void; duplicate: (index: number) => void | Promise<void> }) => void) | undefined;
    onchange?: ((items: T[]) => void) | undefined;
    children?: Snippet<[{
      item: T;
      index: number;
      remove: () => void;
      moveUp: () => void;
      moveDown: () => void;
      duplicate: () => void;
      isFirst: boolean;
      isLast: boolean;
    }]> | undefined;
  }

  let {
    name,
    items = $bindable<T[] | undefined>(undefined),
    value = $bindable<T[] | undefined>(undefined),
    initialValue,
    label,
    description,
    rules = [],
    required = false,
    min,
    max,
    minItems,
    maxItems,
    defaultItem,
    creatorRecord,
    createItem,
    disabled = false,
    readonly = false,
    draggable = false,
    variant = 'card',
    emptyText,
    alwaysShowItemLabel = false,
    creatorButtonProps,
    copyIconProps,
    deleteIconProps,
    onAfterAdd,
    onBeforeRemove,
    actionGuard,
    itemRender,
    itemContainerRender,
    actionRef,
    onchange,
    children,
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const declarativeCtx = useOptionalDeclarativeFormContext();
  const resolvedName = $derived(normalizeProFormFieldName(name));
  const effectiveMin = $derived(min ?? minItems ?? 0);
  const effectiveMax = $derived(max ?? maxItems ?? Infinity);
  const effectiveDisabled = $derived(disabled || readonly || (ctx?.disabled ?? false) || (ctx?.readonly ?? false) || (declarativeCtx?.disabled() ?? false));
  let declarativeError = $state<string | undefined>(undefined);
  const proError = $derived(resolvedName && ctx ? ctx.errors[resolvedName] : undefined);
  const effectiveError = $derived(proError ?? (resolvedName && declarativeCtx ? (declarativeCtx.getError(resolvedName) ?? declarativeError) : declarativeError));

  let internalItems = $state<T[]>(
    untrack(() => {
      const fromCtx = name && ctx ? readProFormValue(ctx, name) : (resolvedName && declarativeCtx ? declarativeCtx.getFieldValue(resolvedName) : undefined);
      if (Array.isArray(fromCtx)) return [...(fromCtx as T[])];
      if (Array.isArray(items)) return [...items];
      if (Array.isArray(value)) return [...value];
      if (Array.isArray(initialValue)) return [...initialValue];
      return [];
    }),
  );

  let lastDeclarativeCtxVal: unknown = untrack(() => (resolvedName && declarativeCtx ? declarativeCtx.getFieldValue(resolvedName) : undefined));

  $effect(() => {
    if (name && ctx) {
      const ctxVal = readProFormValue(ctx, name);
      untrack(() => {
        if (Array.isArray(ctxVal) && ctxVal !== internalItems && JSON.stringify(ctxVal) !== JSON.stringify(internalItems)) {
          internalItems = [...(ctxVal as T[])];
        } else if (ctxVal === undefined && internalItems.length > 0) {
          writeProFormValue(ctx, name, internalItems);
        }
      });
    } else if (resolvedName && declarativeCtx) {
      const ctxVal = declarativeCtx.getFieldValue(resolvedName);
      untrack(() => {
        if (Array.isArray(ctxVal)) {
          if (ctxVal !== internalItems && JSON.stringify(ctxVal) !== JSON.stringify(internalItems)) {
            internalItems = [...(ctxVal as T[])];
            if (items !== undefined) items = [...(ctxVal as T[])];
            if (value !== undefined) value = [...(ctxVal as T[])];
          }
        } else if (ctxVal === undefined && lastDeclarativeCtxVal !== undefined) {
          internalItems = [];
          if (items !== undefined) items = [];
          if (value !== undefined) value = [];
        } else if (ctxVal === undefined && internalItems.length > 0) {
          declarativeCtx.setFieldValue(resolvedName, internalItems);
        }
        lastDeclarativeCtxVal = ctxVal;
      });
    }
  });

  $effect(() => {
    if (Array.isArray(items)) {
      const nextItems = items;
      untrack(() => {
        if (nextItems !== internalItems && JSON.stringify(nextItems) !== JSON.stringify(internalItems)) {
          internalItems = [...nextItems];
        }
      });
    } else if (Array.isArray(value)) {
      const nextValue = value;
      untrack(() => {
        if (nextValue !== internalItems && JSON.stringify(nextValue) !== JSON.stringify(internalItems)) {
          internalItems = [...nextValue];
        }
      });
    }
  });

  const combinedRules = (): readonly FormRule[] => {
    const out: FormRule[] = [...rules];
    if (required && !out.some((r) => r.required)) {
      out.unshift({ required: true, message: `${label ?? resolvedName ?? 'List'} is required` });
    }
    if (effectiveMin > 0) {
      out.push({
        validator: (val) => {
          const arr = Array.isArray(val) ? val : internalItems;
          if (arr.length < effectiveMin) return `At least ${effectiveMin} item(s) required`;
          return undefined;
        },
      });
    }
    if (Number.isFinite(effectiveMax)) {
      out.push({
        validator: (val) => {
          const arr = Array.isArray(val) ? val : internalItems;
          if (arr.length > effectiveMax) return `At most ${effectiveMax} item(s) allowed`;
          return undefined;
        },
      });
    }
    return out;
  };

  let unregister: (() => void) | undefined;
  let unregisterDeclarative: (() => void) | undefined;
  $effect(() => {
    unregister?.();
    unregister = undefined;
    unregisterDeclarative?.();
    unregisterDeclarative = undefined;
    if (!name) return;
    if (ctx) {
      unregister = ctx.registerField(name, combinedRules);
    } else if (resolvedName && declarativeCtx) {
      unregisterDeclarative = declarativeCtx.registerField({
        name: resolvedName,
        getRules: () => [...combinedRules()],
        getRequired: () => required,
        setError: (err) => { declarativeError = err; },
        getInitialValue: () => initialValue ?? (Array.isArray(items) ? items : Array.isArray(value) ? value : undefined),
        getLabel: () => label ?? resolvedName,
      });
    }
  });
  onDestroy(() => {
    unregister?.();
    unregisterDeclarative?.();
  });

  function handleListChange(next: T[]): void {
    internalItems = next;
    if (items !== undefined) items = next;
    if (value !== undefined) value = next;
    if (name && ctx) writeProFormValue(ctx, name, next);
    if (resolvedName && declarativeCtx) declarativeCtx.setFieldValue(resolvedName, next);
    onchange?.(next);
  }
</script>

<div data-svadmin-component="ProFormList" data-pro-form-list={resolvedName} data-invalid={effectiveError ? 'true' : undefined}>
  <DynamicFormList
    name={resolvedName}
    items={internalItems}
    {label}
    {description}
    {rules}
    {required}
    minItems={effectiveMin}
    maxItems={effectiveMax}
    {defaultItem}
    {creatorRecord}
    createItem={createItem ?? (creatorRecord === undefined && defaultItem === undefined ? (() => ({} as T)) : undefined)}
    disabled={effectiveDisabled}
    {draggable}
    {variant}
    {emptyText}
    {alwaysShowItemLabel}
    {creatorButtonProps}
    {copyIconProps}
    {deleteIconProps}
    {onAfterAdd}
    {onBeforeRemove}
    {actionGuard}
    {itemRender}
    {itemContainerRender}
    {actionRef}
    onchange={handleListChange}
    {children}
  />
  {#if effectiveError}
    <p class="mt-1 text-xs text-destructive" role="alert">{effectiveError}</p>
  {/if}
</div>
