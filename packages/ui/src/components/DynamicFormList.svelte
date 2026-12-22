<script module lang="ts">
  export interface FormListActionGuard<TRow = Record<string, unknown>> {
    beforeAddRow?: ((defaultValue: TRow, insertIndex: number, count: number) => boolean | Promise<boolean>) | undefined;
    beforeRemoveRow?: ((index: number, count: number, item: TRow) => boolean | Promise<boolean>) | undefined;
  }
</script>

<script lang="ts" generics="T = Record<string, unknown>">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { Plus, Trash2, ArrowUp, ArrowDown, Copy, GripVertical } from '@lucide/svelte';
  import { Button } from './ui/button/index.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import TooltipButton from './TooltipButton.svelte';
  import {
    useOptionalDeclarativeFormContext,
    type FormRule,
  } from './form-context.svelte.js';
  import { useOptionalProFormContext } from './pro-form/pro-form-context.svelte.js';
  import ProFormListRowProvider from './pro-form/ProFormListRowProvider.svelte';

  const i18n = useTranslation();

  interface Props {
    name?: string | undefined;
    items?: T[] | undefined;
    label?: string | undefined;
    description?: string | undefined;
    rules?: FormRule[] | undefined;
    required?: boolean | undefined;
    addButtonLabel?: string | undefined;
    minItems?: number | undefined;
    maxItems?: number | undefined;
    defaultItem?: T | undefined;
    creatorRecord?: T | (() => T) | undefined;
    createItem?: (() => T) | undefined;
    disabled?: boolean | undefined;
    draggable?: boolean | undefined;
    variant?: 'card' | 'inline' | undefined;
    emptyText?: string | undefined;
    alwaysShowItemLabel?: boolean | undefined;
    onAfterAdd?: ((item: T, items: T[]) => void) | undefined;
    onBeforeRemove?: ((index: number, item: T) => boolean | Promise<boolean>) | undefined;
    guardRemove?: ((index: number, item: T) => boolean | Promise<boolean>) | undefined;
    actionGuard?: FormListActionGuard<T> | undefined;
    itemRender?: Snippet<[{ item: T; index: number; body: Snippet; action: Snippet }]> | undefined;
    itemContainerRender?: Snippet<[{ item: T; index: number; content: Snippet }]> | undefined;
    creatorButtonProps?: { creatorButtonText?: string; position?: 'top' | 'bottom'; disabled?: boolean } | false | undefined;
    copyIconProps?: { tooltipText?: string; disabled?: boolean } | false | undefined;
    deleteIconProps?: { tooltipText?: string; disabled?: boolean } | false | undefined;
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
    headerExtra?: Snippet<[{ count: number; add: (item?: T) => void }]> | undefined;
  }

  let {
    name,
    items = $bindable([]),
    label,
    description,
    rules = [],
    required = false,
    addButtonLabel,
    minItems = 0,
    maxItems = Infinity,
    defaultItem,
    creatorRecord,
    createItem,
    disabled = false,
    draggable = false,
    variant = 'card',
    emptyText,
    alwaysShowItemLabel = false,
    onAfterAdd,
    onBeforeRemove,
    guardRemove,
    actionGuard,
    itemRender,
    itemContainerRender,
    creatorButtonProps,
    copyIconProps,
    deleteIconProps,
    actionRef,
    onchange,
    children,
    headerExtra,
  }: Props = $props();

  function cloneListItem<V>(val: V): V {
    const raw = untrack(() => {
      try {
        return $state.snapshot(val);
      } catch {
        return val;
      }
    });
    if (raw === null || typeof raw !== 'object') return raw as V;
    try {
      return structuredClone(raw) as V;
    } catch {
      return JSON.parse(JSON.stringify(raw)) as V;
    }
  }

  let objectKeySeq = 0;
  const objectKeys = new WeakMap<object, number>();
  function getStableRowKey(item: T, index: number): string | number {
    if (item !== null && typeof item === 'object') {
      let existing = objectKeys.get(item as object);
      if (existing === undefined) {
        existing = ++objectKeySeq;
        objectKeys.set(item as object, existing);
      }
      return `obj-${existing}`;
    }
    return `prim-${index}-${String(item)}`;
  }

  function createNewItem(): T {
    if (createItem) {
      return cloneListItem(createItem());
    }
    if (creatorRecord !== undefined) {
      const created = typeof creatorRecord === 'function' ? (creatorRecord as () => T)() : creatorRecord;
      return cloneListItem(created);
    }
    if (defaultItem !== undefined) {
      return cloneListItem(defaultItem);
    }
    throw new Error('DynamicFormList requires defaultItem or createItem when adding without a value');
  }

  function commitInsertItem(itemToAdd: T, insertIndex: number): void {
    if (effectiveDisabled || items.length >= maxItems) return;
    const bounded = Math.max(0, Math.min(items.length, insertIndex));
    const next = [...items];
    next.splice(bounded, 0, itemToAdd);
    items = next;
    onchange?.(items);
    onAfterAdd?.(itemToAdd, next);
  }

  export function add(customItem?: T, insertIndex?: number): void | Promise<void> {
    if (effectiveDisabled || items.length >= maxItems) return;
    const itemToAdd = arguments.length > 0 ? cloneListItem(customItem as T) : createNewItem();
    const targetIdx = insertIndex !== undefined && Number.isInteger(insertIndex)
      ? Math.max(0, Math.min(items.length, insertIndex))
      : items.length;
    if (actionGuard?.beforeAddRow) {
      const verdict = actionGuard.beforeAddRow(itemToAdd, targetIdx, items.length);
      if (verdict instanceof Promise) {
        return verdict.then((allowed) => {
          if (allowed) commitInsertItem(itemToAdd, targetIdx);
        });
      }
      if (!verdict) return;
    }
    commitInsertItem(itemToAdd, targetIdx);
  }

  export async function remove(index: number): Promise<void> {
    if (effectiveDisabled || items.length <= minItems || !Number.isInteger(index) || index < 0 || index >= items.length) return;
    const target = items[index] as T;
    if (actionGuard?.beforeRemoveRow) {
      const allowed = await actionGuard.beforeRemoveRow(index, items.length, target);
      if (!allowed) return;
    }
    const guard = onBeforeRemove ?? guardRemove;
    if (guard) {
      const ok = await guard(index, target);
      if (!ok) return;
    }
    const next = [...items];
    next.splice(index, 1);
    items = next;
    onchange?.(items);
  }

  export function move(fromIndex: number, toIndex: number): void {
    if (
      effectiveDisabled ||
      !Number.isInteger(fromIndex) ||
      !Number.isInteger(toIndex) ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= items.length ||
      toIndex >= items.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    if (moved === undefined) return;
    next.splice(toIndex, 0, moved);
    items = next;
    onchange?.(items);
  }

  let draggedIndex = $state<number | null>(null);
  let dragOverIndex = $state<number | null>(null);

  export function moveUp(index: number): void {
    if (effectiveDisabled || !Number.isInteger(index) || index <= 0 || index >= items.length) return;
    const next = [...items];
    const moved = next.splice(index, 1);
    next.splice(index - 1, 0, ...moved);
    items = next;
    onchange?.(items);
  }

  export function moveDown(index: number): void {
    if (effectiveDisabled || !Number.isInteger(index) || index < 0 || index >= items.length - 1) return;
    const next = [...items];
    const moved = next.splice(index, 1);
    next.splice(index + 1, 0, ...moved);
    items = next;
    onchange?.(items);
  }

  export function duplicate(index: number): void | Promise<void> {
    if (effectiveDisabled || items.length >= maxItems || !Number.isInteger(index) || index < 0 || index >= items.length) return;
    const copy = cloneListItem(items[index] as T);
    return add(copy, index + 1);
  }

  function updateRowItem(rowIndex: number, nextRow: unknown): void {
    const next = items.map((entry, idx) => (idx === rowIndex ? (nextRow as T) : entry));
    items = next;
    onchange?.(next);
  }

  const formCtx = useOptionalDeclarativeFormContext();
  const proFormCtx = useOptionalProFormContext();
  const effectiveDisabled = $derived(disabled || Boolean(proFormCtx?.disabled || proFormCtx?.readonly));

  $effect(() => {
    if (!name || !proFormCtx || formCtx) return;
    const ctxVal = proFormCtx.getValue(name);
    if (Array.isArray(ctxVal) && items.length === 0 && ctxVal.length > 0) {
      items = [...(ctxVal as T[])];
    }
  });

  let unregisterList: (() => void) | undefined;
  $effect(() => {
    unregisterList?.();
    unregisterList = undefined;
    if (!name || (!formCtx && !proFormCtx)) return;
    const buildRules = () => {
      const listRules: FormRule[] = [...rules];
      if (required && !listRules.some((r) => r.required)) {
        listRules.unshift({ required: true, message: `${label ?? name} is required` });
      }
      if (minItems > 0) {
        listRules.push({
          validator: (val) => {
            const arr = Array.isArray(val) ? val : items;
            if (arr.length < minItems) return `At least ${minItems} item(s) required`;
            return undefined;
          },
        });
      }
      if (Number.isFinite(maxItems)) {
        listRules.push({
          validator: (val) => {
            const arr = Array.isArray(val) ? val : items;
            if (arr.length > maxItems) return `At most ${maxItems} item(s) allowed`;
            return undefined;
          },
        });
      }
      return listRules;
    };
    if (formCtx) {
      unregisterList = formCtx.registerField({
        name,
        getRules: buildRules,
        getRequired: () => required,
        setError: () => {},
        getInitialValue: () => [...items],
      });
    } else if (proFormCtx) {
      unregisterList = proFormCtx.registerField(name, buildRules);
    }
  });

  $effect(() => {
    const snapshot = items;
    if (name && formCtx) {
      untrack(() => {
        formCtx.setFieldValue(name, snapshot);
      });
    } else if (name && proFormCtx) {
      untrack(() => {
        const current = proFormCtx.getValue(name);
        if (current !== snapshot && JSON.stringify(current) !== JSON.stringify(snapshot)) {
          proFormCtx.setValue(name, snapshot);
        }
      });
    }
  });

  onDestroy(() => unregisterList?.());

  $effect(() => {
    actionRef?.({ add, remove, move, duplicate });
  });
</script>

<div class="w-full space-y-3" data-testid="dynamic-form-list" data-field={name} data-always-show-label={alwaysShowItemLabel ? 'true' : undefined}>
  {#if creatorButtonProps !== false && creatorButtonProps?.position === 'top' && items.length < maxItems}
    <Button
      type="button"
      variant="outline"
      size="sm"
      class="w-full gap-1.5 border-dashed"
      disabled={effectiveDisabled || creatorButtonProps?.disabled}
      onclick={() => add()}
    >
      <Plus class="h-4 w-4" />
      {creatorButtonProps?.creatorButtonText ?? addButtonLabel ?? (i18n.t('common.add', undefined) ?? '添加一项')}
    </Button>
  {/if}
  {#if label || description || headerExtra}
    <div class="flex items-center justify-between gap-2">
      <div>
        {#if label}
          <div class="text-sm font-medium text-foreground">{label}</div>
        {/if}
        {#if description}
          <div class="text-xs text-muted-foreground">{description}</div>
        {/if}
      </div>
      {#if headerExtra}
        {@render headerExtra({ count: items.length, add })}
      {/if}
    </div>
  {/if}

  <div role="list" class={variant === 'inline' ? 'divide-y divide-border/60 rounded-lg border border-border/70 bg-card px-3' : 'space-y-2'}>
    {#each items as item, index (getStableRowKey(item, index))}
      {@const isFirst = index === 0}
      {@const isLast = index === items.length - 1}
      <div
        role="listitem"
        data-dynamic-list-row={index}
        data-variant={variant}
        data-draggable={draggable ? 'true' : undefined}
        data-drag-over={dragOverIndex === index ? 'true' : undefined}
        draggable={draggable && !effectiveDisabled}
        ondragstart={(e) => {
          if (!draggable || effectiveDisabled) return;
          const targetEl = e.target instanceof HTMLElement ? e.target : null;
          if (targetEl?.closest('input, textarea, select, button, [contenteditable]')) {
            e.preventDefault();
            return;
          }
          e.stopPropagation();
          draggedIndex = index;
          e.dataTransfer?.setData('text/plain', String(index));
        }}
        ondragover={(e) => {
          if (!draggable || effectiveDisabled || draggedIndex === null) return;
          e.preventDefault();
          e.stopPropagation();
          dragOverIndex = index;
        }}
        ondragleave={() => {
          if (dragOverIndex === index) dragOverIndex = null;
        }}
        ondrop={(e) => {
          if (!draggable || effectiveDisabled) return;
          e.preventDefault();
          e.stopPropagation();
          const source = draggedIndex;
          draggedIndex = null;
          dragOverIndex = null;
          if (source !== null) {
            move(source, index);
          }
        }}
        ondragend={(e) => {
          e.stopPropagation();
          draggedIndex = null;
          dragOverIndex = null;
        }}
        class={variant === 'inline'
          ? 'group relative py-2 transition-colors data-[drag-over=true]:bg-primary/5'
          : 'group relative rounded-lg border border-border/70 bg-card p-3 shadow-xs transition-colors hover:border-border data-[drag-over=true]:border-primary data-[drag-over=true]:bg-primary/5'}
      >
        <div class="flex items-start gap-3">
          {#if draggable}
            <span
              class="mt-1 inline-flex shrink-0 cursor-grab items-center text-muted-foreground hover:text-foreground"
              data-drag-handle
              aria-hidden="true"
            >
              <GripVertical class="h-4 w-4" />
            </span>
          {/if}
          <div class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-medium text-muted-foreground">
            {index + 1}
          </div>

          {#snippet itemActionsBlock()}
            <div class="flex shrink-0 items-center gap-0.5 opacity-80 group-hover:opacity-100">
              <TooltipButton
                tooltip={i18n.t('common.moveUp', undefined) ?? '上移'}
                variant="ghost"
                size="icon-sm"
                disabled={effectiveDisabled || isFirst}
                onclick={(e) => { e.stopPropagation(); moveUp(index); }}
              >
                <ArrowUp class="h-3.5 w-3.5" />
              </TooltipButton>
              <TooltipButton
                tooltip={i18n.t('common.moveDown', undefined) ?? '下移'}
                variant="ghost"
                size="icon-sm"
                disabled={effectiveDisabled || isLast}
                onclick={(e) => { e.stopPropagation(); moveDown(index); }}
              >
                <ArrowDown class="h-3.5 w-3.5" />
              </TooltipButton>
              {#if copyIconProps !== false}
                <TooltipButton
                  tooltip={(typeof copyIconProps === 'object' ? copyIconProps.tooltipText : undefined) ?? i18n.t('common.clone', undefined) ?? '复制'}
                  variant="ghost"
                  size="icon-sm"
                  disabled={effectiveDisabled || (typeof copyIconProps === 'object' && copyIconProps.disabled) || items.length >= maxItems}
                  onclick={(e) => { e.stopPropagation(); duplicate(index); }}
                >
                  <Copy class="h-3.5 w-3.5" />
                </TooltipButton>
              {/if}
              {#if deleteIconProps !== false}
                <TooltipButton
                  tooltip={(typeof deleteIconProps === 'object' ? deleteIconProps.tooltipText : undefined) ?? i18n.t('common.delete', undefined) ?? '删除'}
                  variant="ghost"
                  size="icon-sm"
                  class="text-muted-foreground hover:text-destructive"
                  disabled={effectiveDisabled || (typeof deleteIconProps === 'object' && deleteIconProps.disabled) || items.length <= minItems}
                  onclick={() => void remove(index)}
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </TooltipButton>
              {/if}
            </div>
          {/snippet}

          <div class="min-w-0 flex-1">
            {#snippet itemBody()}
              {#if alwaysShowItemLabel && label}
                <div class="mb-1 text-xs font-medium text-muted-foreground" data-always-show-label-text="true">{label} #{index + 1}</div>
              {/if}
              {#if children}
                <ProFormListRowProvider
                  listName={name}
                  {index}
                  {item}
                  getItem={(idx) => items[idx]}
                  disabled={effectiveDisabled}
                  onRowChange={updateRowItem}
                >
                  {@render children({
                    item,
                    index,
                    remove: () => void remove(index),
                    moveUp: () => moveUp(index),
                    moveDown: () => moveDown(index),
                    duplicate: () => duplicate(index),
                    isFirst,
                    isLast,
                  })}
                </ProFormListRowProvider>
              {:else}
                <div class="text-sm text-foreground/80">
                  {JSON.stringify(item)}
                </div>
              {/if}
            {/snippet}
            {#if itemRender}
              {@render itemRender({ item, index, body: itemBody, action: itemActionsBlock })}
            {:else if itemContainerRender}
              {@render itemContainerRender({ item, index, content: itemBody })}
            {:else}
              {@render itemBody()}
            {/if}
          </div>

          {#if !itemRender}
            {@render itemActionsBlock()}
          {/if}
        </div>
      </div>
    {:else}
      <div class="rounded-lg border border-dashed border-border/80 p-6 text-center text-xs text-muted-foreground">
        {emptyText ?? (i18n.t('common.noData', undefined) ?? '暂无项目')}
      </div>
    {/each}
  </div>

  {#if creatorButtonProps !== false && creatorButtonProps?.position !== 'top' && items.length < maxItems}
    <Button
      type="button"
      variant="outline"
      size="sm"
      class="w-full gap-1.5 border-dashed"
      disabled={effectiveDisabled || (typeof creatorButtonProps === 'object' && creatorButtonProps.disabled)}
      onclick={() => add()}
    >
      <Plus class="h-4 w-4" />
      {(typeof creatorButtonProps === 'object' ? creatorButtonProps.creatorButtonText : undefined) ?? addButtonLabel ?? (i18n.t('common.add', undefined) ?? '添加一项')}
    </Button>
  {/if}
</div>
