<script module lang="ts">
  /* eslint-disable no-import-assign */
  export type {
    ProDescriptionFieldType,
    ProDescriptionsEditableConfig,
    ProDescriptionItem,
    ProDescriptionsBreakpoints,
    ProDescriptionsProps,
  } from './pro-descriptions-helpers.js';
</script>

<script lang="ts">
  import { setContext, untrack, type Snippet } from 'svelte';
  import { captureAdminContext, resolveValueEnumEntry, useOne, useUpdate, valueEnumToOptions, type FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { HelpCircle, Check, X, Pencil } from '@lucide/svelte';
  import CopyButton from './CopyButton.svelte';
  import FieldDisplay from './FieldDisplay.svelte';
  import FieldRenderer from './FieldRenderer.svelte';
  import { normalizeValueType } from './fieldComponentMap.js';
  import ProDescriptionDictValue from './ProDescriptionDictValue.svelte';
  import {
    PRO_DESCRIPTIONS_CTX,
    type ProDescriptionItemWithRules,
    type ProDescriptionsContextValue,
  } from './ProDescriptionsItem.svelte';
  import { runFieldValidationRules } from './pro-form/pro-form-context.svelte.js';
  import ProSkeleton from './ProSkeleton.svelte';
  import RichSelect from './RichSelect.svelte';
  import { Input } from './ui/input/index.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { hasComponentConfig, useComponentConfig, type CustomValueTypeRenderContext } from './component-config.js';
  import {
    RESOURCE_DIRECT_TYPES,
    buildResponsiveGridVarsStyle,
    computeDescriptionItemSpans,
    formatProDescriptionItemValue,
    getDescriptionPaddingClass,
    getDescriptionTagToneClasses,
    resolveNestedDataIndex,
    resolveProDescriptionEffectiveColumns,
    resolveProDescriptionItemType,
    type ProDescriptionFieldType,
    type ProDescriptionItem,
    type ProDescriptionsBreakpoints,
    type ProDescriptionsProps,
  } from './pro-descriptions-helpers.js';
  import { cn } from '../utils';
  import { joinInlineStyles, resolveSemanticAnatomy } from '../semantic-anatomy.js';
  let {
    title,
    resource,
    id,
    request,
    params,
    debounceTime,
    actionRef,
    locale: localeProp,
    emptyText,
    bordered = true,
    columns,
    column,
    size = 'default',
    layout = 'horizontal',
    items = $bindable(),
    data,
    record: recordProp,
    dataSource,
    colon = false,
    editable = false,
    validateEdit,
    onedit,
    extra,
    children,
    class: className = '',
    style: styleProp,
    classNames,
    styles: slotStyles,
  }: ProDescriptionsProps & { debounceTime?: number | undefined } = $props();
  const i18n = useTranslation();
  const componentConfig = useComponentConfig();
  const configActive = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: configActive ? componentConfig.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const emptyValueText = $derived(componentText(i18n, activeLocale, 'descriptions.empty', componentConfig.localeMessages));
  const emptyListText = $derived(emptyText ?? componentText(i18n, activeLocale, 'common.noData', componentConfig.localeMessages));
  const hasResourceBinding = untrack(() => Boolean(resource && id !== undefined));
  const adminContext = hasResourceBinding ? captureAdminContext() : undefined;
  const resourceDef = $derived(
    hasResourceBinding && resource && adminContext
      ? adminContext.resources.find((r) => r.name === resource)
      : undefined,
  );
  const hasBoundResourceDef = untrack(() => Boolean(hasResourceBinding && resourceDef));
  const oneQuery = hasBoundResourceDef
    ? useOne(() => {
        const contract = resourceDef?.contract;
        if (!contract) throw new TypeError('Missing resource contract');
        if (id === undefined) throw new TypeError('Missing record id');
        return { resource: contract, id };
      })
    : undefined;
  const updateMutation = hasBoundResourceDef
    ? useUpdate({
        get resource() {
          const contract = resourceDef?.contract;
          if (!contract) throw new TypeError('Missing resource contract');
          return contract;
        },
        get id() {
          if (id === undefined) throw new TypeError('Missing record id');
          return id;
        },
      })
    : undefined;
  let requestItems = $state<ProDescriptionItem[] | undefined>(undefined);
  let requestRecord = $state<Record<string, unknown> | undefined>(undefined);
  let requestLoading = $state(false);
  let requestError = $state<string | null>(null);
  let reloadTick = $state(0);
  let requestEpoch = 0;
  let hasInitialRequestRun = false;
  let declarativeEntries = $state<Array<{ token: symbol; order: number; item: ProDescriptionItemWithRules }>>([]);
  setContext<ProDescriptionsContextValue>(PRO_DESCRIPTIONS_CTX, {
    registerItem(token, order, item) {
      untrack(() => {
        const idx = declarativeEntries.findIndex((e) => e.token === token);
        if (idx >= 0) {
          const next = [...declarativeEntries];
          next[idx] = { token, order, item };
          declarativeEntries = next;
        } else {
          declarativeEntries = [...declarativeEntries, { token, order, item }].sort((a, b) => a.order - b.order);
        }
      });
    },
    unregisterItem(token) {
      untrack(() => {
        declarativeEntries = declarativeEntries.filter((e) => e.token !== token);
      });
    },
  });
  async function runRequestReload(): Promise<void> {
    if (!request) {
      await oneQuery?.refetch?.();
      return;
    }
    const epoch = ++requestEpoch;
    requestLoading = true;
    requestError = null;
    try {
      const res = await request(params);
      if (epoch !== requestEpoch) return;
      if (Array.isArray(res)) {
        requestItems = res;
      } else if (res && typeof res === 'object') {
        const rec = res as { data?: unknown; items?: ProDescriptionItem[] };
        if (Array.isArray(rec.items)) requestItems = rec.items;
        else if (rec.data && typeof rec.data === 'object' && !Array.isArray(rec.data)) requestRecord = rec.data as Record<string, unknown>;
        else requestRecord = res as Record<string, unknown>;
      }
    } catch (err) {
      if (epoch === requestEpoch) {
        requestError = err instanceof Error ? err.message : i18n.t('common.operationFailed');
      }
    } finally {
      if (epoch === requestEpoch) requestLoading = false;
    }
  }
  $effect(() => {
    if (actionRef) actionRef({ reload: runRequestReload });
  });
  const paramsSignature = $derived(params ? JSON.stringify(params) : '');
  let lastReloadTick = untrack(() => reloadTick);
  $effect(() => {
    const tickNow = reloadTick;
    void paramsSignature;
    if (!request) return;
    const isManualReload = tickNow !== lastReloadTick;
    lastReloadTick = tickNow;
    const delay = debounceTime && debounceTime > 0 && hasInitialRequestRun && !isManualReload ? debounceTime : 0;
    hasInitialRequestRun = true;
    if (delay > 0) {
      const timer = setTimeout(() => { void runRequestReload(); }, delay);
      return () => clearTimeout(timer);
    }
    void runRequestReload();
  });
  const columnsAsItems = $derived(Array.isArray(columns) ? columns : undefined);
  const rawColumnSpec = $derived(column ?? (Array.isArray(columns) ? undefined : columns));
  const responsiveColumns = $derived<ProDescriptionsBreakpoints | undefined>(
    typeof rawColumnSpec === 'object' && rawColumnSpec !== null
      ? rawColumnSpec
      : undefined,
  );
  const effectiveColumns = $derived(resolveProDescriptionEffectiveColumns(rawColumnSpec));
  const responsiveGridStyle = $derived(
    responsiveColumns ? buildResponsiveGridVarsStyle(responsiveColumns) : `--svadmin-desc-cols: ${effectiveColumns}`,
  );
  const activeRecord = $derived.by((): Record<string, unknown> => {
    const oneResult = oneQuery?.data as { data?: Record<string, unknown> } | undefined;
    return requestRecord ?? recordProp ?? dataSource ?? oneResult?.data ?? {};
  });
  const editableCfg = $derived(editable && typeof editable === 'object' ? editable : undefined);
  const globalEditable = $derived(editable === true || Boolean(editableCfg));
  let localSavedOverrides = $state<Record<string, unknown>>({});
  $effect(() => {
    void resource;
    void id;
    localSavedOverrides = {};
  });
  const declarativeItems = $derived(declarativeEntries.map((entry) => entry.item));
  const effectiveItems = $derived.by((): ProDescriptionItemWithRules[] => {
    const normalizeList = (list: ProDescriptionItemWithRules[]) =>
      list.map((item) => {
        const resolvedType = resolveProDescriptionItemType(item) as ProDescriptionFieldType | undefined;
        const hasOverride = Object.prototype.hasOwnProperty.call(localSavedOverrides, item.key);
        return {
          ...item,
          ...(resolvedType ? { type: resolvedType } : {}),
          value: hasOverride
            ? localSavedOverrides[item.key]
            : item.value !== undefined
              ? item.value
              : resolveNestedDataIndex(activeRecord, item.key, item.dataIndex),
        };
      });
    if (requestItems && requestItems.length > 0) return normalizeList(requestItems);
    const provided = data ?? items ?? columnsAsItems;
    if (provided && provided.length > 0) return normalizeList(provided);
    if (declarativeItems.length > 0) return normalizeList(declarativeItems);
    if (resourceDef) {
      return resourceDef.fields
        .filter((f) => f.showInShow !== false && (f as { hideInDescriptions?: boolean }).hideInDescriptions !== true)
        .map((f) => {
          const mappedType = f.type === 'rating' ? 'rate' : normalizeValueType(f.type);
          const hasOverride = Object.prototype.hasOwnProperty.call(localSavedOverrides, f.key);
          return {
            key: f.key,
            label: f.label,
            value: hasOverride ? localSavedOverrides[f.key] : resolveNestedDataIndex(activeRecord, f.key),
            ...(f.tooltip ? { tooltip: f.tooltip } : {}),
            ...(f.dict ? { dict: f.dict } : {}),
            ...(f.valueEnum ? { valueEnum: f.valueEnum } : {}),
            ...(f.options ? { options: f.options } : {}),
            ...(f.currency ? { currency: f.currency } : {}),
            type: (RESOURCE_DIRECT_TYPES.has(f.type) || RESOURCE_DIRECT_TYPES.has(mappedType) ? mappedType : 'text') as ProDescriptionFieldType,
          };
        });
    }
    return [];
  });
  const itemSpans = $derived(computeDescriptionItemSpans(effectiveItems, effectiveColumns));
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Descriptions',
      props: { bordered, size, layout, columns: effectiveColumns, editable: globalEditable, colon },
      configClassNames: componentConfig.semanticClassNames,
      configStyles: componentConfig.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );
  function formatItemValue(item: ProDescriptionItem): string {
    return formatProDescriptionItemValue(
      item,
      activeRecord,
      activeLocale,
      emptyValueText,
      i18n.t('common.yes'),
      i18n.t('common.no'),
    );
  }
  function unwrapRichSelectScalar(val: unknown): string | number {
    if (val === undefined || val === null) return '';
    if (typeof val === 'object' && !Array.isArray(val) && 'value' in val) {
      return (val as { value: string | number }).value;
    }
    return typeof val === 'string' || typeof val === 'number' ? val : String(val);
  }
  let editingKey = $state<string | null>(null);
  let editDrafts = $state<Record<string, unknown>>({});
  let editValue = $state<unknown>('');
  let editError = $state<string | null>(null);
  let isSaving = $state(false);
  let editComposing = $state(false);
  const controlledEditableKeys = $derived(editableCfg?.editableKeys);
  const activeEditingKeys = $derived<readonly string[]>(
    controlledEditableKeys !== undefined ? controlledEditableKeys : editingKey ? [editingKey] : [],
  );
  $effect.pre(() => {
    const keys = controlledEditableKeys;
    const itemsList = effectiveItems;
    if (!keys || keys.length === 0) return;
    untrack(() => {
      let changed = false;
      const nextDrafts = { ...editDrafts };
      for (const k of keys) {
        if (!Object.prototype.hasOwnProperty.call(nextDrafts, k)) {
          const match = itemsList.find((it) => it.key === k);
          if (match) {
            nextDrafts[k] = match.value ?? '';
            changed = true;
          }
        }
      }
      if (changed) {
        editDrafts = nextDrafts;
      }
    });
  });
  function getDraftValue(item: ProDescriptionItem): unknown {
    if (Object.prototype.hasOwnProperty.call(editDrafts, item.key)) return editDrafts[item.key];
    return editingKey === item.key ? editValue : (item.value ?? '');
  }
  function setDraftValue(key: string, next: unknown): void {
    editDrafts = { ...editDrafts, [key]: next };
    if (editingKey === key) editValue = next;
  }
  function startEdit(item: ProDescriptionItem) {
    if (
      editableCfg?.onlyOneLineEditor &&
      activeEditingKeys.length > 0 &&
      !activeEditingKeys.includes(item.key)
    ) {
      if (activeEditingKeys[0] !== undefined) editableCfg.onMutexBlocked?.(item.key, activeEditingKeys[0]);
      return;
    }
    editingKey = item.key;
    editValue = item.value ?? '';
    editDrafts = { ...editDrafts, [item.key]: item.value ?? '' };
    editError = null;
    if (editableCfg?.onChange) {
      const nextKeys = activeEditingKeys.includes(item.key) ? [...activeEditingKeys] : [...activeEditingKeys, item.key];
      editableCfg.onChange(nextKeys, { ...activeRecord, ...editDrafts });
    }
  }
  function cancelEdit(item?: ProDescriptionItem) {
    const targetKey = item?.key ?? editingKey;
    if (targetKey) {
      const { [targetKey]: _drop, ...rest } = editDrafts;
      editDrafts = rest;
      void editableCfg?.onCancel?.(targetKey, activeRecord, activeRecord);
      editableCfg?.onChange?.(activeEditingKeys.filter((k) => k !== targetKey), activeRecord);
    }
    if (!item || editingKey === item.key) {
      editingKey = null;
      editValue = '';
    }
    editError = null;
  }
  async function saveEdit(key: string, item?: ProDescriptionItemWithRules) {
    const fallbackValue = item ? (item.value ?? '') : editValue;
    const nextVal = Object.prototype.hasOwnProperty.call(editDrafts, key)
      ? editDrafts[key]
      : (editingKey === key ? editValue : fallbackValue);
    isSaving = true;
    editError = null;
    try {
      const itemRules = item?.rules;
      if (Array.isArray(itemRules) && itemRules.length > 0) {
        const ruleMsg = await runFieldValidationRules(
          key,
          nextVal,
          itemRules,
          { ...activeRecord, [key]: nextVal },
          `${item?.label ?? key} is required`,
        );
        if (ruleMsg) {
          editError = ruleMsg;
          return;
        }
      }
      if (validateEdit) {
        const msg = await validateEdit(key, nextVal);
        if (msg) {
          editError = msg;
          return;
        }
      }
      if (hasResourceBinding && updateMutation) {
        await updateMutation.mutation.mutateAsync({ variables: { [key]: nextVal } as never });
      }
      const nextRow = { ...activeRecord, [key]: nextVal };
      if (editableCfg?.onSave) {
        await editableCfg.onSave(key, nextRow, activeRecord, nextVal);
      }
      if (onedit) {
        await onedit(key, nextVal);
      }
      localSavedOverrides = { ...localSavedOverrides, [key]: nextVal };
      if (requestRecord) {
        requestRecord = nextRow;
      }
      const { [key]: _drop, ...rest } = editDrafts;
      editDrafts = rest;
      if (editingKey === key) editingKey = null;
      editableCfg?.onChange?.(activeEditingKeys.filter((k) => k !== key), nextRow);
      if (item && editableCfg?.editableKeys === undefined && editingKey === item.key) editingKey = null;
    } catch (err) {
      editError = err instanceof Error && err.message ? err.message : i18n.t('common.operationFailed');
    } finally {
      isSaving = false;
    }
  }
  let gridColsClass = $derived(
    effectiveColumns === 1 ? 'grid-cols-1' : 'svadmin-descriptions-grid-custom',
  );
</script>

<div
  data-svadmin-component="ProDescriptions"
  data-cq-container="svadmin-descriptions"
  class={cn(
    'svadmin-pro-descriptions rounded-[4px] bg-card text-card-foreground',
    anatomy.classes.root,
    className
  )}
  style={joinInlineStyles(styleProp, anatomy.styles.root)}
>
  {#if title || extra}
    <div class={cn("mb-3 flex items-center justify-between gap-3", anatomy.classes.header)} style={anatomy.styles.header}>
      {#if title}
        <h3 class={cn("text-sm font-semibold tracking-tight text-foreground", anatomy.classes.title)} style={anatomy.styles.title}>
          {#if typeof title === 'string'}
            {title}
          {:else}
            {@render title()}
          {/if}
        </h3>
      {/if}
      {#if extra}
        <div class={cn("flex items-center gap-2", anatomy.classes.extra)} style={anatomy.styles.extra}>
          {@render extra()}
        </div>
      {/if}
    </div>
  {/if}

  {#if requestError}
    <p role="alert" class="mb-2 text-xs text-destructive">{requestError}</p>
  {/if}
  {#if requestLoading || oneQuery?.isLoading}
    <ProSkeleton type="descriptions" />
  {:else if effectiveItems && effectiveItems.length > 0}
    <div
      class={cn('overflow-hidden rounded-[4px]', bordered && 'border border-border bg-card')}
      data-slot={bordered ? 'descriptions-bordered' : undefined}
    >
    <div
      data-responsive-columns={responsiveColumns ? 'true' : undefined}
      data-columns={effectiveColumns}
      style={joinInlineStyles(responsiveGridStyle, anatomy.styles.table)}
      class={cn(
        'grid',
        bordered && '-me-px -mb-px',
        responsiveColumns ? 'svadmin-descriptions-grid' : gridColsClass,
        anatomy.classes.table
      )}
    >
      {#each effectiveItems as item, itemIdx (item.key)}
        {@const span = itemSpans[itemIdx] ?? 1}
        {@const isItemEditable = globalEditable || item.editable}
        {@const isEditing = activeEditingKeys.includes(item.key)}
        {@const mutexLocked = Boolean(editableCfg?.onlyOneLineEditor && activeEditingKeys.length > 0 && !isEditing)}
        <div
          data-span={span}
          style={joinInlineStyles(`--svadmin-item-span: ${span}`, anatomy.styles.row)}
          class={cn(
            'svadmin-descriptions-item flex flex-col border-border',
            bordered && 'border-b border-e',
            layout === 'horizontal' && 'svadmin-descriptions-item--horizontal',
            anatomy.classes.row
          )}
        >
          <!-- Label -->
          <div
            data-slot="descriptions-label"
            class={cn(
              'svadmin-descriptions-label font-medium text-muted-foreground select-none inline-flex items-center gap-1',
              getDescriptionPaddingClass(size),
              bordered
                ? 'bg-muted/40 border-border'
                : 'bg-transparent text-muted-foreground',
              layout === 'horizontal' ? 'svadmin-descriptions-label--horizontal' : 'border-b',
              anatomy.classes.label
            )}
            style={anatomy.styles.label}
          >
            <span>{item.label}{colon && layout === 'horizontal' ? ' :' : ''}</span>
            {#if item.tooltip}
              <span
                title={item.tooltip}
                aria-label={item.tooltip}
                data-descriptions-tooltip={item.key}
                class="inline-flex text-muted-foreground cursor-help"
              >
                <HelpCircle class="size-3.5" aria-hidden="true" />
              </span>
            {/if}
          </div>

          <!-- Value -->
          <div
            data-slot="descriptions-value"
            class={cn(
              'group/cell relative flex flex-1 items-center justify-between gap-2 text-foreground',
              getDescriptionPaddingClass(size),
              bordered ? 'bg-card' : 'bg-transparent',
              anatomy.classes.content
            )}
            style={anatomy.styles.content}
          >
            {#if isEditing}
              {@const editOptions = item.options ?? (item.valueEnum ? valueEnumToOptions(item.valueEnum) : undefined)}
              {@const currentDraft = getDraftValue(item)}
              <!-- Inline edit mode -->
              <div class="flex w-full items-center gap-2">
                {#if editOptions && editOptions.length > 0 && (!item.type || item.type === 'select')}
                  <div class="min-w-0 flex-1">
                    <RichSelect
                      ariaLabel={item.label}
                      size="small"
                      options={editOptions}
                      disabled={isSaving}
                      value={(currentDraft as string | number | null | undefined) ?? null}
                      onchange={(next) => { setDraftValue(item.key, unwrapRichSelectScalar(next)); }}
                    />
                  </div>
                {:else if item.type && !['text', 'string', 'tag', 'badge'].includes(item.type)}
                  {@const editorField: FieldDefinition = {
                    key: item.key,
                    label: item.label,
                    type: item.type as FieldDefinition['type'],
                    ...(editOptions ? { options: editOptions } : {}),
                    ...(item.valueEnum ? { valueEnum: item.valueEnum } : {}),
                    ...(item.currency ? { currency: item.currency } : {}),
                    ...(item.dict ? { dict: item.dict } : {}),
                    ...(item.scale ? { scale: item.scale === '1' || item.scale === 'ratio' ? '1' : '100' } : {}),
                  }}
                  <div class="min-w-0 flex-1 [&_.svadmin-field>label]:sr-only">
                    <FieldRenderer
                      field={editorField}
                      value={currentDraft}
                      nativeSubmit={false}
                      disabled={isSaving}
                      onchange={(next) => { setDraftValue(item.key, next); }}
                    />
                  </div>
                {:else}
                  <Input
                    type={item.type === 'email' ? 'email' : item.type === 'url' ? 'url' : 'text'}
                    aria-label={item.label}
                    size="sm"
                    value={String(currentDraft ?? '')}
                    oninput={(e) => { setDraftValue(item.key, (e.currentTarget as HTMLInputElement).value); }}
                    oncompositionstart={() => { editComposing = true; }}
                    oncompositionend={() => { editComposing = false; }}
                    class="h-7 flex-1 text-xs"
                    disabled={isSaving}
                    onkeydown={(e) => {
                      if (e.key === 'Enter' && !editComposing && !e.isComposing && e.keyCode !== 229) void saveEdit(item.key, item);
                      if (e.key === 'Escape') cancelEdit(item);
                    }}
                  />
                {/if}
                {#if editableCfg?.actionRender}
                  {@render editableCfg.actionRender({
                    key: item.key,
                    item,
                    save: () => saveEdit(item.key, item),
                    cancel: () => cancelEdit(item),
                    isSaving,
                    value: currentDraft,
                  })}
                {:else}
                  <button type="button" aria-label={i18n.t('common.save')} class="inline-flex h-6 w-6 items-center justify-center rounded-[2px] bg-primary text-primary-foreground hover:bg-primary/90" onclick={() => void saveEdit(item.key, item)}>
                    <Check class="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button type="button" aria-label={i18n.t('common.cancel')} class="inline-flex h-6 w-6 items-center justify-center rounded-[2px] border border-border text-muted-foreground hover:bg-muted" onclick={() => cancelEdit(item)}>
                    <X class="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                {/if}
              </div>
              {#if editError}
                <p class="mt-1 text-[11px] text-destructive" role="alert">{editError}</p>
              {/if}
            {:else}
              {@const customValueType = item.type ? componentConfig.valueTypeMap?.[item.type] : undefined}
              {@const customCtx: CustomValueTypeRenderContext = { value: item.value, mode: 'read' }}
              <!-- Display mode -->
              <div class="flex min-w-0 items-center gap-2">
                {#if item.render}
                  {@render item.render({ value: item.value, item, record: activeRecord })}
                {:else if customValueType}
                  {#if typeof customValueType === 'function'}
                    {@render customValueType(customCtx)}
                  {:else if customValueType.format}
                    <span>{customValueType.format(item.value, customCtx)}</span>
                  {:else if typeof customValueType.render === 'function'}
                    {@const renderFn = customValueType.render}
                    {@render (renderFn as Snippet<[CustomValueTypeRenderContext]>)(customCtx)}
                  {/if}
                {:else if item.dict}
                  <ProDescriptionDictValue
                    dict={item.dict}
                    value={item.value}
                    displayMode={item.type === 'badge' ? 'badge' : 'tag'}
                    fallback={emptyValueText}
                    ellipsis={item.ellipsis}
                  />
                {:else if item.type === 'tag'}
                  <span
                    class={cn(
                      'inline-flex items-center rounded-[2px] border px-2 py-0.5 text-[11px] font-medium leading-none',
                      getDescriptionTagToneClasses(item.tone)
                    )}
                  >
                    {formatItemValue(item)}
                  </span>
                {:else if item.type === 'badge'}
                  <span class="inline-flex items-center gap-1.5">
                    <span
                      class={cn(
                        'h-1.5 w-1.5 rounded-full',
                        item.tone === 'success' && 'bg-success',
                        item.tone === 'warning' && 'bg-warning',
                        item.tone === 'danger' && 'bg-destructive',
                        (!item.tone || item.tone === 'primary') && 'bg-primary'
                      )}
                    ></span>
                    <span>{formatItemValue(item)}</span>
                  </span>
                {:else if item.type === 'url' && item.value}
                  <a href={String(item.value)} target="_blank" rel="noopener noreferrer" class="text-primary underline underline-offset-2 truncate">
                    {formatItemValue(item)}
                  </a>
                {:else if item.type === 'email' && item.value}
                  <a href={`mailto:${String(item.value)}`} class="text-primary underline underline-offset-2 truncate">
                    {formatItemValue(item)}
                  </a>
                {:else if item.type === 'code' || item.type === 'json'}
                  <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">{formatItemValue(item)}</code>
                {:else if item.type && ['boolean', 'switch', 'avatar', 'image', 'progress', 'fromNow', 'password', 'rate', 'color', 'daterange', 'dateTimeRange', 'time', 'timeRange', 'dateWeek', 'dateMonth', 'dateQuarter', 'dateYear', 'digitRange', 'jsonCode', 'second', 'tags', 'select', 'radio', 'radioButton'].includes(item.type)}
                  <FieldDisplay type={item.type} value={item.value} options={item.options ?? (item.valueEnum ? valueEnumToOptions(item.valueEnum) : undefined)} />
                {:else if item.valueEnum}
                  {@const entry = resolveValueEnumEntry(item.valueEnum, item.value)}
                  {#if entry}
                    <span class="inline-flex items-center gap-1.5" data-svadmin-value-enum={entry.status}>
                      <span
                        class={cn(
                          'h-1.5 w-1.5 rounded-full',
                          entry.status === 'success' && 'bg-success',
                          entry.status === 'processing' && 'bg-primary animate-pulse',
                          entry.status === 'warning' && 'bg-warning',
                          entry.status === 'error' && 'bg-destructive',
                          entry.status === 'default' && 'bg-muted-foreground',
                        )}
                        style={entry.color ? `background-color: ${entry.color};` : undefined}
                      ></span>
                      <span class={cn(item.ellipsis && 'truncate max-w-full')}>{entry.text}</span>
                    </span>
                  {:else}
                    <span class={cn(item.ellipsis && 'truncate max-w-full')}>{formatItemValue(item)}</span>
                  {/if}
                {:else}
                  <span class={cn(item.ellipsis && 'truncate max-w-full')}>{formatItemValue(item)}</span>
                {/if}
                {#if item.copyable && item.value !== undefined && item.value !== null && item.value !== ''}
                  <CopyButton value={String(item.value)} description={item.label} />
                {/if}
              </div>

              {#if isItemEditable}
                <button
                  type="button"
                  aria-label={`${i18n.t('common.edit')} ${item.label}`}
                  aria-disabled={mutexLocked ? 'true' : undefined}
                  data-edit-mutex-locked={mutexLocked ? 'true' : undefined}
                  class={cn(
                    'opacity-0 transition-opacity group-hover/cell:opacity-100 p-1 text-muted-foreground hover:text-primary',
                    mutexLocked && 'cursor-not-allowed opacity-30 hover:text-muted-foreground',
                  )}
                  onclick={() => startEdit(item)}
                >
                  <Pencil class="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              {/if}
            {/if}
          </div>
        </div>
      {/each}
    </div>
    </div>
  {:else if effectiveItems.length === 0 && !requestLoading}
    <div class="py-6 text-center text-xs text-muted-foreground" data-svadmin-descriptions-empty>
      {emptyListText}
    </div>
  {/if}

  {#if children}
    {@render children()}
  {/if}
</div>

<style>
  .svadmin-pro-descriptions {
    container-type: inline-size;
    container-name: svadmin-descriptions;
  }
  .svadmin-descriptions-grid {
    grid-template-columns: repeat(var(--responsive-columns, var(--svadmin-desc-cols-xs, 1)), minmax(0, 1fr));
  }
  .svadmin-descriptions-grid-custom {
    grid-template-columns: minmax(0, 1fr);
  }
  .svadmin-descriptions-label--horizontal {
    border-bottom: 1px solid var(--border);
  }
  @container svadmin-descriptions (min-width: 420px) {
    .svadmin-descriptions-item--horizontal {
      flex-direction: row;
    }
    .svadmin-descriptions-label--horizontal {
      width: 9rem;
      flex-shrink: 0;
      border-bottom: 0;
      border-inline-end: 1px solid var(--border);
    }
  }
  @container svadmin-descriptions (min-width: 520px) {
    .svadmin-descriptions-grid {
      grid-template-columns: repeat(var(--responsive-columns, var(--svadmin-desc-cols-sm, var(--svadmin-desc-cols-xs, 1))), minmax(0, 1fr));
    }
    .svadmin-descriptions-grid-custom {
      grid-template-columns: repeat(min(2, var(--svadmin-desc-cols, 3)), minmax(0, 1fr));
    }
  }
  @container svadmin-descriptions (min-width: 720px) {
    .svadmin-descriptions-grid {
      grid-template-columns: repeat(var(--responsive-columns, var(--svadmin-desc-cols-md, var(--svadmin-desc-cols-sm, 2))), minmax(0, 1fr));
    }
    .svadmin-descriptions-grid-custom {
      grid-template-columns: repeat(var(--svadmin-desc-cols, 3), minmax(0, 1fr));
    }
    .svadmin-descriptions-item[data-span]:not([data-span='1']) {
      grid-column: span var(--svadmin-item-span, 1) / span var(--svadmin-item-span, 1);
    }
  }
  @container svadmin-descriptions (min-width: 960px) {
    .svadmin-descriptions-grid {
      grid-template-columns: repeat(var(--responsive-columns, var(--svadmin-desc-cols-lg, var(--svadmin-desc-cols-md, 3))), minmax(0, 1fr));
    }
  }
  @container svadmin-descriptions (min-width: 1200px) {
    .svadmin-descriptions-grid {
      grid-template-columns: repeat(var(--responsive-columns, var(--svadmin-desc-cols-xl, var(--svadmin-desc-cols-lg, 3))), minmax(0, 1fr));
    }
  }
  @supports not (container-type: inline-size) {
    @media (min-width: 640px) {
      .svadmin-descriptions-item--horizontal { flex-direction: row; }
      .svadmin-descriptions-label--horizontal { width: 9rem; flex-shrink: 0; border-bottom: 0; border-inline-end: 1px solid var(--border); }
      .svadmin-descriptions-grid { grid-template-columns: repeat(var(--responsive-columns, var(--svadmin-desc-cols-sm, var(--svadmin-desc-cols-xs, 1))), minmax(0, 1fr)); }
      .svadmin-descriptions-grid-custom { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (min-width: 768px) {
      .svadmin-descriptions-grid { grid-template-columns: repeat(var(--responsive-columns, var(--svadmin-desc-cols-md, var(--svadmin-desc-cols-sm, 2))), minmax(0, 1fr)); }
      .svadmin-descriptions-grid-custom { grid-template-columns: repeat(var(--svadmin-desc-cols, 3), minmax(0, 1fr)); }
      .svadmin-descriptions-item[data-span]:not([data-span='1']) {
        grid-column: span var(--svadmin-item-span, 1) / span var(--svadmin-item-span, 1);
      }
    }
    @media (min-width: 1024px) { .svadmin-descriptions-grid { grid-template-columns: repeat(var(--responsive-columns, var(--svadmin-desc-cols-lg, var(--svadmin-desc-cols-md, 3))), minmax(0, 1fr)); } }
    @media (min-width: 1280px) { .svadmin-descriptions-grid { grid-template-columns: repeat(var(--responsive-columns, var(--svadmin-desc-cols-xl, var(--svadmin-desc-cols-lg, 3))), minmax(0, 1fr)); } }
  }
</style>
