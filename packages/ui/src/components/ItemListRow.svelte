<script lang="ts">
  import type { Snippet } from 'svelte';
  import { resolveValueEnumEntry, type ValueEnumMap } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { ChevronRight } from '@lucide/svelte';
  import { Avatar } from './ui/avatar/index.js';
  import { Button } from './ui/button/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import FieldDisplay from './FieldDisplay.svelte';
  import { cn } from '../utils.js';

  export interface ItemListRowAction {
    key?: string | undefined;
    label: string;
    disabled?: boolean | undefined;
    onClick?: ((item: ItemListRowData) => void) | undefined;
  }

  export interface ItemListRowMetaConfig {
    dataIndex?: string | undefined;
    valueType?: string | undefined;
    valueEnum?: ValueEnumMap | undefined;
    search?: boolean | undefined;
    onAction?: ((action: { key: string; label: string }, item: ItemListRowData) => void) | undefined;
    render?: Snippet<[{ item: ItemListRowData; record: Record<string, unknown> }]> | undefined;
  }

  export type ItemListRowMetaSpec = string | ItemListRowMetaConfig;

  export interface ItemListRowMetas {
    avatar?: ItemListRowMetaSpec;
    title?: ItemListRowMetaSpec;
    subTitle?: ItemListRowMetaSpec;
    description?: ItemListRowMetaSpec;
    content?: ItemListRowMetaSpec;
    extra?: ItemListRowMetaSpec;
    actions?: ItemListRowMetaSpec;
    search?: ItemListRowMetaSpec;
  }

  export interface ItemListRowCardProps {
    bordered?: boolean | undefined;
    hoverable?: boolean | undefined;
    shadow?: boolean | undefined;
    class?: string | undefined;
  }

  export interface ItemListRowData {
    id: string;
    title: string;
    subTitle?: string;
    description?: string;
    content?: string;
    avatar?: string;
    tags?: string[];
    extra?: string;
    disabled?: boolean;
    meta?: Record<string, unknown>;
  }

  export interface ItemListRowSelectionConfig {
    selectedRowKeys?: string[] | undefined;
    defaultSelectedRowKeys?: string[] | undefined;
    type?: 'checkbox' | 'radio' | undefined;
    onChange?: ((selectedRowKeys: string[], selectedRows: ItemListRowData[]) => void) | undefined;
    getCheckboxProps?: ((item: ItemListRowData) => { disabled?: boolean | undefined }) | undefined;
  }

  interface Props {
    item: ItemListRowData;
    itemIndex: number;
    asLi?: boolean;
    metas?: ItemListRowMetas | undefined;
    itemLayout?: 'horizontal' | 'vertical';
    size?: 'small' | 'default' | 'large';
    hoverable?: boolean;
    grid?: boolean;
    split?: boolean;
    selectable?: boolean;
    rowSelection?: ItemListRowSelectionConfig | undefined;
    expandable?: boolean;
    isExpanded?: boolean;
    isSelected?: boolean;
    cardProps?: ItemListRowCardProps | undefined;
    showActions?: 'hover' | 'always';
    showExtra?: 'hover' | 'always';
    editable?: {
      onSave?: (key: string, row: Record<string, unknown>, origin: Record<string, unknown>) => Promise<void> | void;
      onDelete?: (key: string, row: Record<string, unknown>) => Promise<void> | void;
    } | undefined;
    renderItem?: Snippet<[ItemListRowData]> | undefined;
    children?: Snippet<[ItemListRowData]> | undefined;
    actions?: Snippet<[ItemListRowData]> | undefined;
    extraSlot?: Snippet<[ItemListRowData]> | undefined;
    expandedRowRender?: Snippet<[ItemListRowData]> | undefined;
    onToggleSelect: (item: ItemListRowData) => void;
    onToggleExpand: (id: string) => void;
    onMetaAction?: ((action: { key: string; label: string }, item: ItemListRowData) => void) | undefined;
  }

  let {
    item,
    asLi = true,
    metas,
    itemLayout = 'horizontal',
    size = 'default',
    hoverable = false,
    grid = false,
    split = true,
    selectable = false,
    rowSelection,
    expandable = false,
    isExpanded = false,
    isSelected = false,
    cardProps,
    showActions = 'always',
    showExtra = 'always',
    editable,
    renderItem,
    children,
    actions,
    extraSlot,
    expandedRowRender,
    onToggleSelect,
    onToggleExpand,
    onMetaAction,
  }: Props = $props();

  const i18n = useTranslation();
  let editing = $state(false);
  let editTitleDraft = $state('');
  let editDescDraft = $state('');

  function metaConfig(spec: ItemListRowMetaSpec | undefined): ItemListRowMetaConfig | undefined {
    return spec && typeof spec === 'object' ? spec : undefined;
  }

  function resolveItemActionList(entryItem: ItemListRowData): Array<{ key: string; label: string; disabled?: boolean; onClick?: (item: ItemListRowData) => void }> {
    const actionsKey = typeof metas?.actions === 'string' ? metas.actions : metas?.actions?.dataIndex;
    if (!actionsKey || !entryItem.meta) return [];
    const raw = entryItem.meta[actionsKey];
    if (Array.isArray(raw)) {
      return raw.flatMap((entry, idx) => {
        if (typeof entry === 'string' && entry.trim()) {
          return [{ key: `${entry}-${idx}`, label: entry.trim() }];
        }
        if (entry && typeof entry === 'object' && 'label' in entry) {
          const obj = entry as ItemListRowAction;
          return [{ key: obj.key ?? obj.label, label: obj.label, ...(obj.disabled !== undefined ? { disabled: obj.disabled } : {}), ...(obj.onClick ? { onClick: obj.onClick } : {}) }];
        }
        return [];
      });
    }
    if (typeof raw === 'string' && raw.trim()) return [{ key: raw.trim(), label: raw.trim() }];
    return [];
  }

  const checkboxProps = $derived(rowSelection?.getCheckboxProps?.(item));
  const effectiveHoverable = $derived(hoverable || Boolean(cardProps?.hoverable));
  const sizeClasses = $derived(
    size === 'small' ? 'px-3 py-2 text-xs' : size === 'large' ? 'px-5 py-4 text-base' : 'px-4 py-3 text-sm',
  );
  const avatarSize = $derived(size === 'large' ? 'default' : 'sm');
</script>

<svelte:element
  this={asLi ? 'li' : 'div'}
  data-list-item-id={item.id}
  data-item-layout={itemLayout}
  data-size={size}
  data-list-card-hoverable={effectiveHoverable ? 'true' : undefined}
  class={cn(
    'group/prolist svadmin-item-list__item',
    sizeClasses,
    (grid || cardProps?.bordered) ? 'rounded-md border border-border bg-card' : split && 'border-b border-border last:border-b-0',
    effectiveHoverable && 'transition-shadow hover:shadow-md hover:border-primary/40 hover:bg-muted/30',
    cardProps?.shadow && 'shadow-xs',
    isSelected && 'bg-accent/50',
    cardProps?.class,
  )}
>
  {#if renderItem}
    {@render renderItem(item)}
  {:else if children}
    {@render children(item)}
  {:else}
    {@const titleMeta = metaConfig(metas?.title)}
    {@const subMeta = metaConfig(metas?.subTitle)}
    {@const contentMeta = metaConfig(metas?.content)}
    {@const actionsMeta = metaConfig(metas?.actions)}
    {@const avatarMeta = metaConfig(metas?.avatar)}
    {@const extraMeta = metaConfig(metas?.extra)}
    <div class={cn('flex justify-between gap-3', itemLayout === 'vertical' ? 'flex-col' : 'items-start')}>
      <div class="flex min-w-0 flex-1 items-start gap-3">
        {#if selectable}
          {#if rowSelection?.type === 'radio'}
            <input
              type="radio"
              name="svadmin-prolist-radio"
              checked={isSelected}
              disabled={item.disabled || checkboxProps?.disabled}
              aria-label={item.title}
              onchange={() => onToggleSelect(item)}
            />
          {:else}
            <Checkbox
              checked={isSelected}
              disabled={item.disabled || checkboxProps?.disabled}
              aria-label={item.title}
              onCheckedChange={() => onToggleSelect(item)}
            />
          {/if}
        {/if}
        {#if expandable}
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={item.title}
            class="mt-0.5 rounded p-0.5 text-muted-foreground hover:bg-muted"
            onclick={() => onToggleExpand(item.id)}
          >
            <ChevronRight class={cn('h-4 w-4 transition-transform', isExpanded && 'rotate-90')} />
          </button>
        {/if}
        {#if avatarMeta?.render}
          {@render avatarMeta.render({ item, record: item.meta ?? {} })}
        {:else if item.avatar}
          <Avatar src={item.avatar} alt={item.title} fallback={item.title.charAt(0).toUpperCase()} size={avatarSize} />
        {/if}
        <div class="min-w-0 flex-1">
          {#if editing}
            <div class="space-y-1.5" data-prolist-edit-row={item.id}>
              <input type="text" class="svadmin-input h-7 w-full px-2 text-xs" bind:value={editTitleDraft} />
              <input type="text" class="svadmin-input h-7 w-full px-2 text-xs" bind:value={editDescDraft} />
              <div class="flex gap-1">
                <Button size="xs" onclick={async () => {
                  await editable?.onSave?.(item.id, { ...(item.meta ?? {}), title: editTitleDraft, description: editDescDraft }, item.meta ?? {});
                  editing = false;
                }}>{i18n.t('common.save')}</Button>
                <Button size="xs" variant="outline" onclick={() => { editing = false; }}>{i18n.t('common.cancel')}</Button>
              </div>
            </div>
          {:else}
            <div class="flex flex-wrap items-center gap-2">
              {#if titleMeta?.render}
                {@render titleMeta.render({ item, record: item.meta ?? {} })}
              {:else}
                <p class="svadmin-item-list__title m-0 font-medium text-foreground">{item.title}</p>
              {/if}
              {#if subMeta?.render}
                {@render subMeta.render({ item, record: item.meta ?? {} })}
              {:else if subMeta?.valueEnum && item.subTitle !== undefined}
                {@const enumEntry = resolveValueEnumEntry(subMeta.valueEnum, item.subTitle)}
                <span class="text-xs text-muted-foreground">{enumEntry?.text ?? item.subTitle}</span>
              {:else if item.subTitle}
                <span class="text-xs text-muted-foreground">{item.subTitle}</span>
              {/if}
              {#if item.tags?.length}
                {#each item.tags as tag (tag)}
                  <span class="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">{tag}</span>
                {/each}
              {/if}
            </div>
            {#if item.description}
              <p class="svadmin-item-list__description m-0 mt-1 text-xs text-muted-foreground">{item.description}</p>
            {/if}
            {#if contentMeta?.render}
              <div class="mt-1.5 text-xs text-foreground/90">{@render contentMeta.render({ item, record: item.meta ?? {} })}</div>
            {:else if contentMeta?.valueType && item.content !== undefined}
              <div class="mt-1.5 text-xs"><FieldDisplay type={contentMeta.valueType} value={item.content} /></div>
            {:else if item.content}
              <div class="mt-1.5 text-xs text-foreground/90">{item.content}</div>
            {/if}
          {/if}
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <div class={cn('flex items-center gap-2', showExtra === 'hover' && 'opacity-0 transition-opacity group-hover/prolist:opacity-100')}>
          {#if extraSlot}
            {@render extraSlot(item)}
          {:else if extraMeta?.render}
            {@render extraMeta.render({ item, record: item.meta ?? {} })}
          {:else if item.extra}
            <span class="text-xs text-muted-foreground">{item.extra}</span>
          {/if}
        </div>
        <div class={cn('flex items-center gap-1', showActions === 'hover' && 'opacity-0 transition-opacity group-hover/prolist:opacity-100')}>
          {#if editable && !editing}
            <Button size="xs" variant="ghost" data-prolist-edit={item.id} onclick={() => {
              editing = true;
              editTitleDraft = item.title;
              editDescDraft = item.description ?? '';
            }}>{i18n.t('common.edit')}</Button>
            {#if editable.onDelete}
              <Button size="xs" variant="ghost" class="text-destructive" onclick={() => void editable.onDelete?.(item.id, item.meta ?? {})}>{i18n.t('common.delete')}</Button>
            {/if}
          {/if}
          {#if actions}
            <div class="flex items-center gap-1">
              {@render actions(item)}
            </div>
          {:else if actionsMeta?.render}
            <div class="flex items-center gap-1" data-list-meta-actions={item.id}>
              {@render actionsMeta.render({ item, record: item.meta ?? {} })}
            </div>
          {:else}
            {@const metaActions = resolveItemActionList(item)}
            {#if metaActions.length > 0}
              <div class="flex items-center gap-1" data-list-meta-actions={item.id}>
                {#each metaActions as act (act.key)}
                  <button
                    type="button"
                    disabled={act.disabled}
                    data-list-meta-action={act.key}
                    class="inline-flex items-center rounded border border-border bg-muted/40 px-2 py-0.5 text-xs text-foreground transition-colors hover:bg-muted disabled:bg-[var(--svadmin-fill-2)] disabled:text-[var(--svadmin-text-4)] disabled:cursor-not-allowed"
                    onclick={(e) => {
                      e.stopPropagation();
                      act.onClick?.(item);
                      actionsMeta?.onAction?.({ key: act.key, label: act.label }, item);
                      onMetaAction?.({ key: act.key, label: act.label }, item);
                    }}
                  >
                    {act.label}
                  </button>
                {/each}
              </div>
            {/if}
          {/if}
        </div>
      </div>
    </div>
    {#if expandable && isExpanded}
      <div class="mt-2 border-t border-border/60 pt-2 ps-7 text-xs text-muted-foreground" data-list-expanded={item.id}>
        {#if expandedRowRender}
          {@render expandedRowRender(item)}
        {:else if item.description}
          {item.description}
        {/if}
      </div>
    {/if}
  {/if}
</svelte:element>
