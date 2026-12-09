<script lang="ts">
  import type { Snippet } from 'svelte';
  import { resolveValueEnumEntry, valueEnumToOptions, type FieldDefinition, type ValueEnumMap } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { ChevronRight } from '@lucide/svelte';
  import { Avatar } from './ui/avatar/index.js';
  import { Button } from './ui/button/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import FieldDisplay from './FieldDisplay.svelte';
  import FieldRenderer from './FieldRenderer.svelte';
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
    type?: ItemListRowMetaSpec;
    status?: ItemListRowMetaSpec;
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
    type?: string;
    status?: string;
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

  export interface ItemListEditableActionContext {
    item: ItemListRowData;
    key: string;
    isEditing: boolean;
    save: () => Promise<void>;
    cancel: () => void;
    edit: () => void;
    remove: () => Promise<void>;
  }

  export interface ItemListEditableConfig {
    type?: 'single' | 'multiple' | undefined;
    editableKeys?: string[] | undefined;
    onChange?: ((editableKeys: string[], editableRows: ItemListRowData[]) => void) | undefined;
    onSave?: ((key: string, row: Record<string, unknown>, origin: Record<string, unknown>) => Promise<void> | void) | undefined;
    onCancel?: ((key: string, row: Record<string, unknown>, origin: Record<string, unknown>) => Promise<void> | void) | undefined;
    onDelete?: ((key: string, row: Record<string, unknown>) => Promise<void> | void) | undefined;
    actionRender?: Snippet<[ItemListEditableActionContext]> | undefined;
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
    editable?: ItemListEditableConfig | undefined;
    isEditing?: boolean | undefined;
    onStartEdit?: ((item: ItemListRowData) => void) | undefined;
    onStopEdit?: ((item: ItemListRowData, cancelled: boolean, snapshot: Record<string, unknown>) => void) | undefined;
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
    isEditing: isEditingProp,
    onStartEdit,
    onStopEdit,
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
  let localEditing = $state(false);
  const editing = $derived(isEditingProp !== undefined ? isEditingProp : localEditing);
  let editTitleDraft = $state<unknown>('');
  let editDescDraft = $state<unknown>('');
  let editSubTitleDraft = $state<unknown>('');
  let editContentDraft = $state<unknown>('');
  let editExtraDraft = $state<unknown>('');
  let editStatusDraft = $state<unknown>('');
  let editTypeDraft = $state<unknown>('');
  let localSavedPatch = $state<{
    title?: string;
    description?: string;
    subTitle?: string;
    content?: string;
    extra?: string;
    status?: string;
    type?: string;
    metaPatch?: Record<string, unknown>;
  } | null>(null);

  const effectiveItem = $derived<ItemListRowData>(
    localSavedPatch
      ? {
          ...item,
          ...(localSavedPatch.title !== undefined ? { title: localSavedPatch.title } : {}),
          ...(localSavedPatch.description !== undefined ? { description: localSavedPatch.description } : {}),
          ...(localSavedPatch.subTitle !== undefined ? { subTitle: localSavedPatch.subTitle } : {}),
          ...(localSavedPatch.content !== undefined ? { content: localSavedPatch.content } : {}),
          ...(localSavedPatch.extra !== undefined ? { extra: localSavedPatch.extra } : {}),
          ...(localSavedPatch.status !== undefined ? { status: localSavedPatch.status } : {}),
          ...(localSavedPatch.type !== undefined ? { type: localSavedPatch.type } : {}),
          ...(localSavedPatch.metaPatch ? { meta: { ...(item.meta ?? {}), ...localSavedPatch.metaPatch } } : {}),
        }
      : item,
  );

  function seedEditDrafts(current: ItemListRowData): void {
    editTitleDraft = current.title;
    editDescDraft = current.description ?? '';
    editSubTitleDraft = current.subTitle ?? '';
    editContentDraft = current.content ?? '';
    editExtraDraft = current.extra ?? '';
    editStatusDraft = current.status ?? '';
    editTypeDraft = current.type ?? '';
  }

  $effect(() => {
    if (isEditingProp) {
      seedEditDrafts(effectiveItem);
    }
  });

  function beginItemEdit(): void {
    seedEditDrafts(effectiveItem);
    if (onStartEdit) onStartEdit(effectiveItem);
    else localEditing = true;
  }

  function cancelItemEdit(): void {
    if (onStopEdit) {
      onStopEdit(effectiveItem, true, effectiveItem.meta ?? {});
    } else {
      localEditing = false;
      void editable?.onCancel?.(effectiveItem.id, effectiveItem.meta ?? {}, effectiveItem.meta ?? {});
    }
  }

  async function saveItemEdit(): Promise<void> {
    const titleMeta = metaConfig(metas?.title);
    const subMeta = metaConfig(metas?.subTitle);
    const descMeta = metaConfig(metas?.description);
    const contentMeta = metaConfig(metas?.content);
    const extraMeta = metaConfig(metas?.extra);
    const statusMeta = metaConfig(metas?.status);
    const typeMeta = metaConfig(metas?.type);
    const titleKey = typeof metas?.title === 'string' ? metas.title : (titleMeta?.dataIndex ?? 'title');
    const descKey = typeof metas?.description === 'string' ? metas.description : (descMeta?.dataIndex ?? 'description');
    const subKey = typeof metas?.subTitle === 'string' ? metas.subTitle : (subMeta?.dataIndex ?? 'subTitle');
    const contentKey = typeof metas?.content === 'string' ? metas.content : (contentMeta?.dataIndex ?? 'content');
    const extraKey = typeof metas?.extra === 'string' ? metas.extra : (extraMeta?.dataIndex ?? 'extra');
    const statusKey = typeof metas?.status === 'string' ? metas.status : (statusMeta?.dataIndex ?? 'status');
    const typeKey = typeof metas?.type === 'string' ? metas.type : (typeMeta?.dataIndex ?? 'type');

    const metaPatch: Record<string, unknown> = {
      [titleKey]: editTitleDraft,
      ...(descMeta || effectiveItem.description !== undefined ? { [descKey]: editDescDraft } : {}),
      ...(subMeta || effectiveItem.subTitle !== undefined ? { [subKey]: editSubTitleDraft } : {}),
      ...(contentMeta || effectiveItem.content !== undefined ? { [contentKey]: editContentDraft } : {}),
      ...(extraMeta || effectiveItem.extra !== undefined ? { [extraKey]: editExtraDraft } : {}),
      ...(statusMeta || effectiveItem.status !== undefined ? { [statusKey]: editStatusDraft } : {}),
      ...(typeMeta || effectiveItem.type !== undefined ? { [typeKey]: editTypeDraft } : {}),
    };
    const nextRow: Record<string, unknown> = {
      ...(effectiveItem.meta ?? {}),
      ...metaPatch,
      title: editTitleDraft,
      ...(descMeta || effectiveItem.description !== undefined ? { description: editDescDraft } : {}),
    };
    await editable?.onSave?.(effectiveItem.id, nextRow, effectiveItem.meta ?? {});
    localSavedPatch = {
      title: String(editTitleDraft ?? ''),
      ...(descMeta || effectiveItem.description !== undefined ? { description: String(editDescDraft ?? '') } : {}),
      ...(subMeta || effectiveItem.subTitle !== undefined ? { subTitle: String(editSubTitleDraft ?? '') } : {}),
      ...(contentMeta || effectiveItem.content !== undefined ? { content: String(editContentDraft ?? '') } : {}),
      ...(extraMeta || effectiveItem.extra !== undefined ? { extra: String(editExtraDraft ?? '') } : {}),
      ...(statusMeta || effectiveItem.status !== undefined ? { status: String(editStatusDraft ?? '') } : {}),
      ...(typeMeta || effectiveItem.type !== undefined ? { type: String(editTypeDraft ?? '') } : {}),
      metaPatch,
    };
    if (onStopEdit) onStopEdit(effectiveItem, false, nextRow);
    else localEditing = false;
  }

  async function deleteItemEdit(): Promise<void> {
    await editable?.onDelete?.(effectiveItem.id, effectiveItem.meta ?? {});
  }

  function metaFieldDef(
    key: string,
    label: string,
    spec: ItemListRowMetaConfig | undefined,
  ): FieldDefinition {
    const type = (spec?.valueType ?? 'text') as FieldDefinition['type'];
    return {
      key,
      label,
      type,
      ...(spec?.valueEnum ? { valueEnum: spec.valueEnum, options: valueEnumToOptions(spec.valueEnum) } : {}),
    };
  }

  function metaOptions(spec: ItemListRowMetaConfig | undefined): { label: string; value: string | number }[] | undefined {
    return spec?.valueEnum ? valueEnumToOptions(spec.valueEnum) : undefined;
  }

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
    {@const descMeta = metaConfig(metas?.description)}
    {@const contentMeta = metaConfig(metas?.content)}
    {@const actionsMeta = metaConfig(metas?.actions)}
    {@const avatarMeta = metaConfig(metas?.avatar)}
    {@const extraMeta = metaConfig(metas?.extra)}
    {@const typeMeta = metaConfig(metas?.type)}
    {@const statusMeta = metaConfig(metas?.status)}
    {@const displayItem = effectiveItem}
    <div class={cn('flex justify-between gap-3', itemLayout === 'vertical' ? 'flex-col' : 'items-start')}>
      <div class="flex min-w-0 flex-1 items-start gap-3">
        {#if selectable}
          {#if rowSelection?.type === 'radio'}
            <input
              type="radio"
              name="svadmin-prolist-radio"
              checked={isSelected}
              disabled={displayItem.disabled || checkboxProps?.disabled}
              aria-label={displayItem.title}
              onchange={() => onToggleSelect(displayItem)}
            />
          {:else}
            <Checkbox
              checked={isSelected}
              disabled={displayItem.disabled || checkboxProps?.disabled}
              aria-label={displayItem.title}
              onCheckedChange={() => onToggleSelect(displayItem)}
            />
          {/if}
        {/if}
        {#if expandable}
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={displayItem.title}
            class="mt-0.5 rounded p-0.5 text-muted-foreground hover:bg-muted"
            onclick={() => onToggleExpand(displayItem.id)}
          >
            <ChevronRight class={cn('h-4 w-4 transition-transform', isExpanded && 'rotate-90')} />
          </button>
        {/if}
        {#if avatarMeta?.render}
          {@render avatarMeta.render({ item: displayItem, record: displayItem.meta ?? {} })}
        {:else if avatarMeta?.valueType && displayItem.avatar !== undefined}
          <FieldDisplay type={avatarMeta.valueType} value={displayItem.avatar} options={metaOptions(avatarMeta)} valueEnum={avatarMeta.valueEnum} />
        {:else if displayItem.avatar}
          <Avatar src={displayItem.avatar} alt={displayItem.title} fallback={displayItem.title.charAt(0).toUpperCase()} size={avatarSize} />
        {/if}
        <div class="min-w-0 flex-1">
          {#if editing}
            <div class="space-y-1.5" data-prolist-edit-row={displayItem.id}>
              <div class="[&_.svadmin-field>label]:sr-only">
                <FieldRenderer
                  field={metaFieldDef('title', i18n.t('common.edit'), titleMeta)}
                  value={editTitleDraft}
                  nativeSubmit={false}
                  onchange={(next) => { editTitleDraft = next; }}
                />
              </div>
              {#if descMeta || displayItem.description !== undefined}
                <div class="[&_.svadmin-field>label]:sr-only">
                  <FieldRenderer
                    field={metaFieldDef('description', i18n.t('common.edit'), descMeta)}
                    value={editDescDraft}
                    nativeSubmit={false}
                    onchange={(next) => { editDescDraft = next; }}
                  />
                </div>
              {/if}
              {#if subMeta || displayItem.subTitle !== undefined}
                <div class="[&_.svadmin-field>label]:sr-only">
                  <FieldRenderer
                    field={metaFieldDef('subTitle', i18n.t('common.edit'), subMeta)}
                    value={editSubTitleDraft}
                    nativeSubmit={false}
                    onchange={(next) => { editSubTitleDraft = next; }}
                  />
                </div>
              {/if}
              {#if contentMeta || displayItem.content !== undefined}
                <div class="[&_.svadmin-field>label]:sr-only">
                  <FieldRenderer
                    field={metaFieldDef(typeof metas?.content === 'string' ? metas.content : (contentMeta?.dataIndex ?? 'content'), i18n.t('common.edit'), contentMeta)}
                    value={editContentDraft}
                    nativeSubmit={false}
                    onchange={(next) => { editContentDraft = next; }}
                  />
                </div>
              {/if}
              {#if extraMeta || displayItem.extra !== undefined}
                <div class="[&_.svadmin-field>label]:sr-only">
                  <FieldRenderer
                    field={metaFieldDef(typeof metas?.extra === 'string' ? metas.extra : (extraMeta?.dataIndex ?? 'extra'), i18n.t('common.edit'), extraMeta)}
                    value={editExtraDraft}
                    nativeSubmit={false}
                    onchange={(next) => { editExtraDraft = next; }}
                  />
                </div>
              {/if}
              {#if statusMeta || displayItem.status !== undefined}
                <div class="[&_.svadmin-field>label]:sr-only">
                  <FieldRenderer
                    field={metaFieldDef(typeof metas?.status === 'string' ? metas.status : (statusMeta?.dataIndex ?? 'status'), i18n.t('common.edit'), statusMeta)}
                    value={editStatusDraft}
                    nativeSubmit={false}
                    onchange={(next) => { editStatusDraft = next; }}
                  />
                </div>
              {/if}
              {#if typeMeta || displayItem.type !== undefined}
                <div class="[&_.svadmin-field>label]:sr-only">
                  <FieldRenderer
                    field={metaFieldDef(typeof metas?.type === 'string' ? metas.type : (typeMeta?.dataIndex ?? 'type'), i18n.t('common.edit'), typeMeta)}
                    value={editTypeDraft}
                    nativeSubmit={false}
                    onchange={(next) => { editTypeDraft = next; }}
                  />
                </div>
              {/if}
              {#if !editable?.actionRender}
                <div class="flex gap-1">
                  <Button size="xs" onclick={() => void saveItemEdit()}>{i18n.t('common.save')}</Button>
                  <Button size="xs" variant="outline" onclick={cancelItemEdit}>{i18n.t('common.cancel')}</Button>
                </div>
              {/if}
            </div>
          {:else}
            <div class="flex flex-wrap items-center gap-2">
              {#if titleMeta?.render}
                {@render titleMeta.render({ item: displayItem, record: displayItem.meta ?? {} })}
              {:else if titleMeta?.valueType || titleMeta?.valueEnum}
                <FieldDisplay type={titleMeta.valueType ?? 'select'} value={displayItem.title} options={metaOptions(titleMeta)} valueEnum={titleMeta.valueEnum} />
              {:else}
                <p class="svadmin-item-list__title m-0 font-medium text-foreground">{displayItem.title}</p>
              {/if}
              {#if subMeta?.render}
                {@render subMeta.render({ item: displayItem, record: displayItem.meta ?? {} })}
              {:else if subMeta?.valueType && displayItem.subTitle !== undefined}
                <FieldDisplay type={subMeta.valueType} value={displayItem.subTitle} options={metaOptions(subMeta)} valueEnum={subMeta.valueEnum} />
              {:else if subMeta?.valueEnum && displayItem.subTitle !== undefined}
                {@const enumEntry = resolveValueEnumEntry(subMeta.valueEnum, displayItem.subTitle)}
                <span class="text-xs text-muted-foreground">{enumEntry?.text ?? displayItem.subTitle}</span>
              {:else if displayItem.subTitle}
                <span class="text-xs text-muted-foreground">{displayItem.subTitle}</span>
              {/if}
              {#if typeMeta?.render}
                {@render typeMeta.render({ item: displayItem, record: displayItem.meta ?? {} })}
              {:else if displayItem.type !== undefined}
                {@const typeEntry = typeMeta?.valueEnum ? resolveValueEnumEntry(typeMeta.valueEnum, displayItem.type) : undefined}
                <span class="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground" data-list-item-type={displayItem.type}>
                  {typeEntry?.text ?? displayItem.type}
                </span>
              {/if}
              {#if statusMeta?.render}
                {@render statusMeta.render({ item: displayItem, record: displayItem.meta ?? {} })}
              {:else if displayItem.status !== undefined}
                {@const statusEntry = statusMeta?.valueEnum ? resolveValueEnumEntry(statusMeta.valueEnum, displayItem.status) : undefined}
                <span class="inline-flex items-center gap-1 text-xs text-muted-foreground" data-list-item-status={statusEntry?.status ?? displayItem.status}>
                  {#if statusMeta?.valueType}
                    <FieldDisplay type={statusMeta.valueType} value={displayItem.status} options={metaOptions(statusMeta)} valueEnum={statusMeta.valueEnum} />
                  {:else}
                    <span class={cn('h-1.5 w-1.5 rounded-full', statusEntry?.status === 'success' ? 'bg-success' : statusEntry?.status === 'warning' ? 'bg-warning' : statusEntry?.status === 'error' ? 'bg-destructive' : 'bg-primary')}></span>
                    <span>{statusEntry?.text ?? displayItem.status}</span>
                  {/if}
                </span>
              {/if}
              {#if displayItem.tags?.length}
                {#each displayItem.tags as tag (tag)}
                  <span class="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">{tag}</span>
                {/each}
              {/if}
            </div>
            {#if descMeta?.render}
              <div class="svadmin-item-list__description m-0 mt-1 text-xs text-muted-foreground">
                {@render descMeta.render({ item: displayItem, record: displayItem.meta ?? {} })}
              </div>
            {:else if (descMeta?.valueType || descMeta?.valueEnum) && displayItem.description !== undefined}
              <div class="svadmin-item-list__description m-0 mt-1 text-xs text-muted-foreground">
                <FieldDisplay type={descMeta.valueType ?? 'select'} value={displayItem.description} options={metaOptions(descMeta)} valueEnum={descMeta.valueEnum} />
              </div>
            {:else if displayItem.description}
              <p class="svadmin-item-list__description m-0 mt-1 text-xs text-muted-foreground">{displayItem.description}</p>
            {/if}
            {#if contentMeta?.render}
              <div class="mt-1.5 text-xs text-foreground/90">{@render contentMeta.render({ item: displayItem, record: displayItem.meta ?? {} })}</div>
            {:else if (contentMeta?.valueType || contentMeta?.valueEnum) && displayItem.content !== undefined}
              <div class="mt-1.5 text-xs"><FieldDisplay type={contentMeta.valueType ?? 'select'} value={displayItem.content} options={metaOptions(contentMeta)} valueEnum={contentMeta.valueEnum} /></div>
            {:else if displayItem.content}
              <div class="mt-1.5 text-xs text-foreground/90">{displayItem.content}</div>
            {/if}
          {/if}
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <div class={cn('flex items-center gap-2', showExtra === 'hover' && 'opacity-0 transition-opacity group-hover/prolist:opacity-100')}>
          {#if extraSlot}
            {@render extraSlot(displayItem)}
          {:else if extraMeta?.render}
            {@render extraMeta.render({ item: displayItem, record: displayItem.meta ?? {} })}
          {:else if (extraMeta?.valueType || extraMeta?.valueEnum) && displayItem.extra !== undefined}
            <FieldDisplay type={extraMeta.valueType ?? 'select'} value={displayItem.extra} options={metaOptions(extraMeta)} valueEnum={extraMeta.valueEnum} />
          {:else if displayItem.extra}
            <span class="text-xs text-muted-foreground">{displayItem.extra}</span>
          {/if}
        </div>
        <div class={cn('flex items-center gap-1', showActions === 'hover' && 'opacity-0 transition-opacity group-hover/prolist:opacity-100')}>
          {#if editable?.actionRender}
            {@render editable.actionRender({
              item: displayItem,
              key: displayItem.id,
              isEditing: editing,
              save: saveItemEdit,
              cancel: cancelItemEdit,
              edit: beginItemEdit,
              remove: deleteItemEdit,
            })}
          {:else if editable && !editing}
            <Button size="xs" variant="ghost" data-prolist-edit={displayItem.id} onclick={beginItemEdit}>{i18n.t('common.edit')}</Button>
            {#if editable.onDelete}
              <Button size="xs" variant="ghost" class="text-destructive" onclick={() => void deleteItemEdit()}>{i18n.t('common.delete')}</Button>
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
