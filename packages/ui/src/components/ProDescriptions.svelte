<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { captureAdminContext, formatAdminCurrency, formatAdminDate, formatAdminPercent, resolveValueEnumEntry, useOne, useUpdate, valueEnumToOptions, type FieldDefinition, type ValueEnumMap } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { HelpCircle } from '@lucide/svelte';
  import CopyButton from './CopyButton.svelte';
  import FieldDisplay from './FieldDisplay.svelte';
  import FieldRenderer from './FieldRenderer.svelte';
  import { normalizeValueType } from './fieldComponentMap.js';
  import ProDescriptionDictValue from './ProDescriptionDictValue.svelte';
  import ProSkeleton from './ProSkeleton.svelte';
  import { componentText } from './component-messages.js';
  import { useComponentConfig, type CustomValueTypeRenderContext } from './component-config.js';
  import { cn } from '../utils';

  export type ProDescriptionFieldType = NonNullable<FieldDefinition['type']> | 'tag' | 'badge' | 'avatar' | 'image' | 'progress' | 'fromNow' | 'password' | 'rate' | 'color' | 'daterange' | 'dateRange' | 'dateTime' | 'treeSelect' | 'digitRange' | 'jsonCode' | 'second' | 'switch' | 'checkbox';

  export interface ProDescriptionItem {
    key: string;
    label: string;
    dataIndex?: string | string[] | undefined;
    value?: unknown;
    span?: number;
    editable?: boolean;
    copyable?: boolean;
    ellipsis?: boolean;
    tooltip?: string | undefined;
    currency?: string;
    dict?: string | undefined;
    valueEnum?: ValueEnumMap;
    options?: Array<{ label: string; value: string | number; disabled?: boolean }>;
    type?: ProDescriptionFieldType;
    valueType?: ProDescriptionFieldType;
    tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
    render?: Snippet<[{ value: unknown; item: ProDescriptionItem; record: Record<string, unknown> }]> | undefined;
    renderText?: ((value: unknown, item: ProDescriptionItem, record: Record<string, unknown>) => string) | undefined;
  }

  export interface ProDescriptionsBreakpoints {
    xs?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  }

  export interface ProDescriptionsProps {
    /** Title of the descriptions card */
    title?: string | Snippet;
    /** Optional resource + id binding to auto-fetch and save edits via DataProvider */
    resource?: string;
    id?: string | number;
    /** Optional standalone request loader */
    request?: (params?: Record<string, unknown>) => Promise<{ data?: Record<string, unknown>; items?: ProDescriptionItem[] } | Record<string, unknown> | ProDescriptionItem[]>;
    /** Reactive parameters forwarded to request */
    params?: Record<string, unknown> | undefined;
    /** Imperative action handle callback */
    actionRef?: (actions: { reload: () => Promise<void> }) => void;
    /** Empty placeholder label when no items */
    emptyText?: string;
    /** Whether to display a border around the container and between cells (default: true) */
    bordered?: boolean;
    /** Number of columns in a row (1..4 / breakpoints) OR items array (ProDescriptions columns prop) */
    columns?: 1 | 2 | 3 | 4 | ProDescriptionsBreakpoints | ProDescriptionItem[];
    column?: 1 | 2 | 3 | 4 | ProDescriptionsBreakpoints;
    /** Density / size of the cells: 'mini' | 'small' | 'default' | 'large' (default: 'default') */
    size?: 'mini' | 'small' | 'default' | 'large';
    /** Layout direction of label and value: 'horizontal' | 'vertical' (default: 'horizontal') */
    layout?: 'horizontal' | 'vertical';
    /** List of description items to render */
    items?: ProDescriptionItem[];
    data?: ProDescriptionItem[];
    /** Optional record object for dataIndex lookup */
    record?: Record<string, unknown> | undefined;
    dataSource?: Record<string, unknown> | undefined;
    /** Whether to show a colon after the label in horizontal layout */
    colon?: boolean;
    /** Whether inline editing is enabled globally */
    editable?: boolean;
    /** Optional validator before saving inline edit */
    validateEdit?: ((key: string, value: unknown) => string | undefined | Promise<string | undefined>) | undefined;
    /** Callback triggered when a field value is saved */
    onedit?: (key: string, value: unknown) => void | Promise<void>;
    /** Extra actions slot on the top right */
    extra?: Snippet;
    /** Children slot */
    children?: Snippet;
    /** Additional CSS classes */
    class?: string;
  }

  let {
    title,
    resource,
    id,
    request,
    params,
    actionRef,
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
  }: ProDescriptionsProps = $props();

  const i18n = useTranslation();
  const componentConfig = useComponentConfig();
  const emptyValueText = $derived(componentText(i18n, i18n.locale, 'descriptions.empty'));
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

  async function runRequestReload(): Promise<void> {
    if (!request) {
      await oneQuery?.refetch?.();
      return;
    }
    requestLoading = true;
    requestError = null;
    try {
      const res = await request(params);
      if (Array.isArray(res)) {
        requestItems = res;
      } else if (res && typeof res === 'object') {
        const rec = res as { data?: unknown; items?: ProDescriptionItem[] };
        if (Array.isArray(rec.items)) requestItems = rec.items;
        else if (rec.data && typeof rec.data === 'object' && !Array.isArray(rec.data)) requestRecord = rec.data as Record<string, unknown>;
        else requestRecord = res as Record<string, unknown>;
      }
    } catch (err) {
      requestError = err instanceof Error ? err.message : i18n.t('common.operationFailed');
    } finally {
      requestLoading = false;
    }
  }

  $effect(() => {
    if (actionRef) actionRef({ reload: runRequestReload });
  });

  const paramsSignature = $derived(params ? JSON.stringify(params) : '');
  $effect(() => {
    void reloadTick;
    void paramsSignature;
    if (request) void runRequestReload();
  });

  const columnsAsItems = $derived(Array.isArray(columns) ? columns : undefined);
  const rawColumnSpec = $derived(column ?? (Array.isArray(columns) ? undefined : columns));
  const responsiveColumns = $derived<ProDescriptionsBreakpoints | undefined>(
    typeof rawColumnSpec === 'object' && rawColumnSpec !== null
      ? rawColumnSpec
      : undefined,
  );
  const effectiveColumns = $derived.by(() => {
    if (responsiveColumns) {
      const top =
        responsiveColumns.xl ??
        responsiveColumns.lg ??
        responsiveColumns.md ??
        responsiveColumns.sm ??
        responsiveColumns.xs ??
        3;
      return Math.max(1, Math.min(4, Math.round(top)));
    }
    if (typeof rawColumnSpec === 'number') {
      return Math.max(1, Math.min(4, Math.round(rawColumnSpec)));
    }
    return 3;
  });
  const responsiveGridStyle = $derived.by(() => {
    if (!responsiveColumns) return undefined;
    const xs = Math.max(1, Math.min(4, Math.round(responsiveColumns.xs ?? 1)));
    const sm = Math.max(1, Math.min(4, Math.round(responsiveColumns.sm ?? xs)));
    const md = Math.max(1, Math.min(4, Math.round(responsiveColumns.md ?? sm)));
    const lg = Math.max(1, Math.min(4, Math.round(responsiveColumns.lg ?? md)));
    const xl = Math.max(1, Math.min(4, Math.round(responsiveColumns.xl ?? lg)));
    return [
      `--svadmin-desc-cols-xs: ${xs}`,
      `--svadmin-desc-cols-sm: ${sm}`,
      `--svadmin-desc-cols-md: ${md}`,
      `--svadmin-desc-cols-lg: ${lg}`,
      `--svadmin-desc-cols-xl: ${xl}`,
    ].join('; ');
  });
  function resolveNestedDataIndex(source: Record<string, unknown> | undefined, key: string, dataIndex?: string | string[]): unknown {
    if (!source) return undefined;
    if (Array.isArray(dataIndex)) {
      let cur: unknown = source;
      for (const seg of dataIndex) {
        if (cur === null || typeof cur !== 'object') return undefined;
        cur = (cur as Record<string, unknown>)[seg];
      }
      return cur;
    }
    const pathKey = dataIndex ?? key;
    if (Object.prototype.hasOwnProperty.call(source, pathKey)) return source[pathKey];
    if (pathKey.includes('.')) {
      let cur: unknown = source;
      for (const seg of pathKey.split('.')) {
        if (cur === null || typeof cur !== 'object') return undefined;
        cur = (cur as Record<string, unknown>)[seg];
      }
      return cur;
    }
    return undefined;
  }

  const activeRecord = $derived.by((): Record<string, unknown> => {
    const oneResult = oneQuery?.data as { data?: Record<string, unknown> } | undefined;
    return requestRecord ?? recordProp ?? dataSource ?? oneResult?.data ?? {};
  });

  function resolveItemType(item: ProDescriptionItem): string | undefined {
    const raw = item.valueType ?? item.type;
    if (!raw) return undefined;
    if (raw === 'rating') return 'rate';
    return normalizeValueType(raw);
  }

  const RESOURCE_DIRECT_TYPES = new Set([
    'currency', 'money', 'percent', 'boolean', 'date', 'datetime', 'dateTime',
    'daterange', 'dateRange', 'dateTimeRange', 'time', 'timeRange',
    'dateWeek', 'dateMonth', 'dateQuarter', 'dateYear',
    'url', 'email', 'code', 'json', 'jsonCode', 'number', 'digit',
    'avatar', 'image', 'progress', 'rate', 'rating', 'color', 'fromNow',
    'tags', 'select', 'radio', 'radioButton', 'digitRange', 'second', 'password', 'switch', 'checkbox',
  ]);

  const effectiveItems = $derived.by((): ProDescriptionItem[] => {
    const normalizeList = (list: ProDescriptionItem[]) =>
      list.map((item) => {
        const resolvedType = resolveItemType(item) as ProDescriptionFieldType | undefined;
        return {
          ...item,
          ...(resolvedType ? { type: resolvedType } : {}),
          value: item.value !== undefined ? item.value : resolveNestedDataIndex(activeRecord, item.key, item.dataIndex),
        };
      });
    if (requestItems && requestItems.length > 0) return normalizeList(requestItems);
    const provided = data ?? items ?? columnsAsItems;
    if (provided && provided.length > 0) return normalizeList(provided);
    if (resourceDef) {
      return resourceDef.fields
        .filter((f) => f.showInShow !== false && (f as { hideInDescriptions?: boolean }).hideInDescriptions !== true)
        .map((f) => {
          const mappedType = f.type === 'rating' ? 'rate' : normalizeValueType(f.type);
          return {
            key: f.key,
            label: f.label,
            value: resolveNestedDataIndex(activeRecord, f.key),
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

  function formatItemValue(item: ProDescriptionItem): string {
    if (item.renderText) {
      return item.renderText(item.value, item, activeRecord);
    }
    const val = item.value;
    if (val === undefined || val === null || val === '') return emptyValueText;
    const enumEntry = resolveValueEnumEntry(item.valueEnum, val);
    if (enumEntry) return enumEntry.text;
    const matchedOpt = item.options?.find((o) => String(o.value) === String(val));
    if (matchedOpt) return matchedOpt.label;
    if (item.type === 'date' || item.type === 'datetime') {
      const normalized = val instanceof Date || typeof val === 'string' || typeof val === 'number' ? val : String(val);
      return formatAdminDate(normalized, {
        locale: i18n.locale,
        dateStyle: 'medium',
        ...(item.type === 'datetime' ? { timeStyle: 'short' } : {}),
      }) || String(val);
    }
    if (item.type === 'currency' || item.type === 'money') {
      const numeric = typeof val === 'number' ? val : (typeof val === 'string' && val.trim() !== '' ? Number(val) : NaN);
      if (Number.isFinite(numeric)) {
        return formatAdminCurrency(numeric, { locale: i18n.locale, currency: item.currency ?? 'USD' });
      }
    }
    if (item.type === 'percent' && typeof val === 'number') {
      return formatAdminPercent(val, { locale: i18n.locale, scale: 'ratio' });
    }
    if (item.type === 'boolean') {
      return val ? i18n.t('common.yes') : i18n.t('common.no');
    }
    if (item.type === 'json') {
      return typeof val === 'string' ? val : JSON.stringify(val);
    }
    return String(val);
  }

  let editingKey = $state<string | null>(null);
  let editValue = $state<unknown>('');
  let editError = $state<string | null>(null);
  let isSaving = $state(false);

  function startEdit(item: ProDescriptionItem) {
    editingKey = item.key;
    editValue = item.value ?? '';
    editError = null;
  }

  function cancelEdit() {
    editingKey = null;
    editValue = '';
    editError = null;
  }

  async function saveEdit(key: string) {
    isSaving = true;
    editError = null;
    try {
      if (validateEdit) {
        const msg = await validateEdit(key, editValue);
        if (msg) {
          editError = msg;
          return;
        }
      }
      if (hasResourceBinding && updateMutation) {
        await updateMutation.mutation.mutateAsync({ variables: { [key]: editValue } as never });
      }
      if (onedit) {
        await onedit(key, editValue);
      }
      if (requestRecord) {
        requestRecord = { ...requestRecord, [key]: editValue };
      }
      editingKey = null;
    } catch (err) {
      editError = err instanceof Error && err.message ? err.message : i18n.t('common.operationFailed');
    } finally {
      isSaving = false;
    }
  }

  function getPaddingClass(size: 'mini' | 'small' | 'default' | 'large'): string {
    switch (size) {
      case 'mini':
        return 'px-2.5 py-1 text-xs';
      case 'small':
        return 'px-3 py-1.5 text-xs';
      case 'large':
        return 'px-5 py-3.5 text-sm';
      case 'default':
      default:
        return 'px-4 py-2.5 text-xs';
    }
  }

  function getTagToneClasses(tone?: ProDescriptionItem['tone']): string {
    switch (tone) {
      case 'success':
        return 'bg-success/10 text-success border-success/30';
      case 'warning':
        return 'bg-warning/10 text-warning border-warning/30';
      case 'danger':
        return 'bg-destructive/10 text-destructive border-destructive/30';
      case 'primary':
        return 'bg-primary/10 text-primary border-primary/30';
      case 'neutral':
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  }

  let gridColsClass = $derived.by(() => {
    switch (effectiveColumns) {
      case 1:
        return 'grid-cols-1';
      case 2:
        return 'grid-cols-1 md:grid-cols-2';
      case 4:
        return 'grid-cols-1 sm:grid-cols-2 md:grid-cols-4';
      case 3:
      default:
        return 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3';
    }
  });
</script>

<div
  data-svadmin-component="ProDescriptions"
  class={cn(
    'svadmin-pro-descriptions rounded-[4px] bg-card text-card-foreground',
    className
  )}
>
  {#if title || extra}
    <div class="mb-3 flex items-center justify-between gap-3">
      {#if title}
        <h3 class="text-sm font-semibold tracking-tight text-foreground">
          {#if typeof title === 'string'}
            {title}
          {:else}
            {@render title()}
          {/if}
        </h3>
      {/if}
      {#if extra}
        <div class="flex items-center gap-2">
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
      data-responsive-columns={responsiveColumns ? 'true' : undefined}
      style={responsiveGridStyle}
      class={cn(
        'grid overflow-hidden rounded-[4px]',
        bordered && 'border border-border',
        responsiveColumns ? 'svadmin-descriptions-grid' : gridColsClass
      )}
    >
      {#each effectiveItems as item (item.key)}
        {@const span = Math.min(item.span || 1, effectiveColumns)}
        {@const isItemEditable = editable || item.editable}
        <div
          class={cn(
            'flex flex-col border-border',
            bordered && 'border-b border-e last:border-b-0',
            span === 2 && 'sm:col-span-2',
            span === 3 && 'sm:col-span-2 md:col-span-3',
            span === 4 && 'sm:col-span-2 md:col-span-4',
            layout === 'horizontal' ? 'sm:flex-row' : 'flex-col'
          )}
        >
          <!-- Label -->
          <div
            class={cn(
              'font-medium text-muted-foreground select-none inline-flex items-center gap-1',
              getPaddingClass(size),
              bordered
                ? 'bg-muted/40 border-border'
                : 'bg-transparent text-muted-foreground',
              layout === 'horizontal' ? 'sm:w-36 shrink-0 sm:border-e' : 'border-b'
            )}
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
            class={cn(
              'group/cell relative flex flex-1 items-center justify-between gap-2 text-foreground',
              getPaddingClass(size),
              bordered ? 'bg-card' : 'bg-transparent'
            )}
          >
            {#if editingKey === item.key}
              {@const editOptions = item.options ?? (item.valueEnum ? valueEnumToOptions(item.valueEnum) : undefined)}
              <!-- Inline edit mode -->
              <div class="flex w-full items-center gap-2">
                {#if editOptions && editOptions.length > 0}
                  <select
                    data-size="compact"
                    aria-label={item.label}
                    class="svadmin-select h-7 w-full text-xs"
                    disabled={isSaving}
                    value={String(editValue ?? '')}
                    onchange={(e) => { editValue = (e.currentTarget as HTMLSelectElement).value; }}
                  >
                    {#each editOptions as opt (opt.value)}
                      <option value={String(opt.value)} disabled={opt.disabled}>{opt.label}</option>
                    {/each}
                  </select>
                {:else if item.type === 'number' || item.type === 'date' || item.type === 'datetime' || item.type === 'boolean' || item.type === 'currency' || item.type === 'percent'}
                  <div class="min-w-0 flex-1 [&_.svadmin-field>label]:sr-only">
                    <FieldRenderer
                      field={{ key: item.key, label: item.label, type: item.type as FieldDefinition['type'] }}
                      value={editValue}
                      nativeSubmit={false}
                      disabled={isSaving}
                      onchange={(next) => { editValue = next; }}
                    />
                  </div>
                {:else}
                  <input
                    type={item.type === 'email' ? 'email' : item.type === 'url' ? 'url' : 'text'}
                    aria-label={item.label}
                    bind:value={editValue}
                    class="h-7 w-full rounded-[2px] border border-primary bg-background px-2 text-xs focus:outline-none"
                    disabled={isSaving}
                    onkeydown={(e) => {
                      if (e.key === 'Enter') saveEdit(item.key);
                      if (e.key === 'Escape') cancelEdit();
                    }}
                  />
                {/if}
                <button
                  type="button"
                  aria-label={i18n.t('common.save')}
                  class="inline-flex h-6 w-6 items-center justify-center rounded-[2px] bg-primary text-primary-foreground hover:bg-primary/90"
                  onclick={() => saveEdit(item.key)}
                >
                  <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label={i18n.t('common.cancel')}
                  class="inline-flex h-6 w-6 items-center justify-center rounded-[2px] border border-border text-muted-foreground hover:bg-muted"
                  onclick={cancelEdit}
                >
                  <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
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
                      getTagToneClasses(item.tone)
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
                  class="opacity-0 transition-opacity group-hover/cell:opacity-100 p-1 text-muted-foreground hover:text-primary"
                  onclick={() => startEdit(item)}
                >
                  <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                    <path d="m15 5 4 4" />
                  </svg>
                </button>
              {/if}
            {/if}
          </div>
        </div>
      {/each}
    </div>
  {:else if effectiveItems.length === 0 && !requestLoading}
    <div class="py-6 text-center text-xs text-muted-foreground" data-svadmin-descriptions-empty>
      {emptyText ?? i18n.t('common.noData')}
    </div>
  {/if}

  {#if children}
    {@render children()}
  {/if}
</div>
