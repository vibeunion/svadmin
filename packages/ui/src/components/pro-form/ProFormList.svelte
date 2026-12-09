<script lang="ts" generics="T = Record<string, unknown>">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import DynamicFormList from '../DynamicFormList.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import { useOptionalProFormContext } from './pro-form-context.svelte.js';

  interface Props {
    name?: string | undefined;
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
    itemRender?: Snippet<[{ item: T; index: number; body: Snippet; action: Snippet }]> | undefined;
    itemContainerRender?: Snippet<[{ item: T; index: number; content: Snippet }]> | undefined;
    actionRef?: ((actions: { add: (item?: T) => void; remove: (index: number) => void; move: (from: number, to: number) => void; duplicate: (index: number) => void }) => void) | undefined;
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
    itemRender,
    itemContainerRender,
    actionRef,
    onchange,
    children,
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const effectiveMin = $derived(min ?? minItems ?? 0);
  const effectiveMax = $derived(max ?? maxItems ?? Infinity);
  const effectiveDisabled = $derived(disabled || readonly || (ctx?.disabled ?? false) || (ctx?.readonly ?? false));

  let internalItems = $state<T[]>(
    untrack(() => {
      const fromCtx = name && ctx ? ctx.getValue(name) : undefined;
      if (Array.isArray(fromCtx)) return [...(fromCtx as T[])];
      if (Array.isArray(items)) return [...items];
      if (Array.isArray(value)) return [...value];
      if (Array.isArray(initialValue)) return [...initialValue];
      return [];
    }),
  );

  $effect(() => {
    if (name && ctx) {
      const ctxVal = ctx.getValue(name);
      untrack(() => {
        if (Array.isArray(ctxVal) && ctxVal !== internalItems && JSON.stringify(ctxVal) !== JSON.stringify(internalItems)) {
          internalItems = [...(ctxVal as T[])];
        } else if (ctxVal === undefined && internalItems.length > 0) {
          ctx.setValue(name, internalItems);
        }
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
      out.unshift({ required: true, message: `${label ?? name ?? 'List'} is required` });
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
    return out;
  };

  let unregister: (() => void) | undefined;
  $effect(() => {
    unregister?.();
    unregister = undefined;
    if (!name || !ctx) return;
    unregister = ctx.registerField(name, combinedRules);
  });
  onDestroy(() => unregister?.());

  function handleListChange(next: T[]): void {
    internalItems = next;
    if (items !== undefined) items = next;
    if (value !== undefined) value = next;
    if (name && ctx) ctx.setValue(name, next);
    onchange?.(next);
  }
</script>

<div data-svadmin-component="ProFormList" data-pro-form-list={name}>
  <DynamicFormList
    {name}
    items={internalItems}
    {label}
    {description}
    {rules}
    {required}
    minItems={effectiveMin}
    maxItems={effectiveMax}
    {defaultItem}
    {createItem}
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
    {itemRender}
    {itemContainerRender}
    {actionRef}
    onchange={handleListChange}
    {children}
  />
</div>
