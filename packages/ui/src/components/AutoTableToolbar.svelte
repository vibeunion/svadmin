<script lang="ts">
  import type { Column, TableFeatures } from '@tanstack/table-core';
  import {
    ChevronDown,
    Download,
    Filter as FilterIcon,
    HelpCircle,
    LayoutGrid,
    Plus,
    RefreshCw,
    Rows,
    Search,
    Table2,
    X,
  } from '@lucide/svelte';
  import { valueEnumToOptions, type Filter, type ExportFormat, type FieldDefinition, type Sort, type TaskProvider } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { definedOptions } from '@svadmin/core/options';
  import { Badge } from './ui/badge/index.js';
  import { Button } from './ui/button/index.js';
  import * as DropdownMenu from './ui/dropdown-menu/index.js';
  import { Input } from './ui/input/index.js';
  import * as Popover from './ui/popover/index.js';
  import TooltipButton from './TooltipButton.svelte';
  import ExportButton from './buttons/ExportButton.svelte';
  import FullscreenButton from './FullscreenButton.svelte';
  import AutoTableColumnMenu from './AutoTableColumnMenu.svelte';
  import AutoTableFilterBar from './AutoTableFilterBar.svelte';
  import AutoTableToolbarTabs from './AutoTableToolbarTabs.svelte';
  import DatePicker from './DatePicker.svelte';
  import DateRangePicker from './DateRangePicker.svelte';
  import DateTimeRangePicker from './DateTimeRangePicker.svelte';
  import DigitRangeInput, { type DigitRangeValue } from './DigitRangeInput.svelte';
  import LightFilter from './LightFilter.svelte';
  import RichSelect from './RichSelect.svelte';
  import SavedViewsMenu from './SavedViewsMenu.svelte';
  import { componentText } from './component-messages.js';
  import { listText } from './list-i18n.js';
  import type { LightFilterItem } from './light-filter-types.js';
  import type { createSavedListViews } from './saved-list-views.svelte.js';
  import type { AutoTableToolbarTab } from './auto-table-enhancements.js';
  import type { AutoTableColumnField, AutoTableColumnsStateConfig, AutoTableSearchConfig, AutoTableToolbarConfig } from './auto-table-types.js';
  import type { TableRecord } from './table-contract.js';

  interface ActiveFilterItem {
    readonly index: number;
    readonly label: string;
  }

  interface Props {
    showHeader: boolean;
    showFilterTags: boolean;
    showDensitySwitcher: boolean;
    showRefresh: boolean;
    showFullscreen: boolean;
    allowViewSwitch: boolean;
    viewMode: 'table' | 'card';
    currentDensity: 'compact' | 'default' | 'comfortable';
    filterMode: 'popover' | 'bar' | 'light';
    searchConfig?: AutoTableSearchConfig | false | undefined;
    toolbarConfig?: AutoTableToolbarConfig | undefined;
    columnsState?: AutoTableColumnsStateConfig | undefined;
    searchCardBordered?: boolean | undefined;
    activeToolbarConfigTab?: string | undefined;
    resourceName: string;
    canExport: boolean;
    canCreate: boolean;
    acEnabled: boolean;
    exportTaskName?: string;
    exportTaskProvider?: TaskProvider;
    exportTaskIdempotencyKey?: string;
    exportFormat: ExportFormat;
    exportMaxItemCount?: number;
    activeFilters: Filter[];
    sorters: Sort[];
    searchableFields: readonly FieldDefinition[];
    filterableFields: readonly AutoTableColumnField[];
    searchText: string;
    appliedSearchText: string;
    filterValues: Record<string, string>;
    activeFilterCount: number;
    activeFilterItems: readonly ActiveFilterItem[];
    lightFilterItems: LightFilterItem[];
    pollingIntervalMs?: number | undefined;
    isFetching: boolean;
    dataLeafColumns: Column<TableFeatures, TableRecord, unknown>[];
    visibleFields: readonly FieldDefinition[];
    columnVisibility: Record<string, boolean>;
    resizableColumns: boolean;
    hasColumnSizing: boolean;
    savedViews: ReturnType<typeof createSavedListViews>;
    preferenceIdentityReady: boolean;
    fullscreenTarget: HTMLElement | undefined;
    onScheduleSearch: (event: Event) => void;
    onCommitSearch?: (value?: string) => void;
    onSetFilterFromEvent: (field: string, event: Event) => void;
    onSetFilterValue: (field: string, value: string) => void;
    onSubmitFilterValues?: ((values: Record<string, string>) => void) | undefined;
    onApplyToolbarConfigTab?: ((tab: AutoTableToolbarTab) => void) | undefined;
    onApplyFirstPage: () => void;
    onClearFilters: () => void;
    onClearSearch: () => void;
    onRemoveActiveFilter: (index: number) => void;
    onExportCSV: (format?: ExportFormat) => void;
    onToggleViewMode: () => void;
    onSelectDensity: (density: 'compact' | 'default' | 'comfortable') => void;
    onSetVisibility: (id: string, visible: boolean) => void;
    onSetVisibilityBatch?: ((updates: Record<string, boolean>) => void) | undefined;
    onMoveOrder: (columnId: string, delta: -1 | 1) => void;
    onReorderColumns?: ((fromId: string, toId: string) => void) | undefined;
    onResetColumns?: (() => void) | undefined;
    onTogglePin: (column: Column<TableFeatures, TableRecord, unknown>, side: 'start' | 'end') => void;
    onUnpin?: ((column: Column<TableFeatures, TableRecord, unknown>) => void) | undefined;
    onResetSizing: () => void;
    onRefresh: () => void;
    onCreate: () => void;
  }

  let {
    showHeader,
    showFilterTags,
    showDensitySwitcher,
    showRefresh,
    showFullscreen,
    allowViewSwitch,
    viewMode,
    currentDensity,
    filterMode,
    searchConfig,
    toolbarConfig,
    columnsState,
    searchCardBordered = true,
    activeToolbarConfigTab,
    resourceName,
    canExport,
    canCreate,
    acEnabled,
    exportTaskName,
    exportTaskProvider,
    exportTaskIdempotencyKey,
    exportFormat,
    exportMaxItemCount,
    activeFilters,
    sorters,
    searchableFields,
    filterableFields,
    searchText,
    appliedSearchText,
    filterValues,
    activeFilterCount,
    activeFilterItems,
    lightFilterItems,
    pollingIntervalMs,
    isFetching,
    dataLeafColumns,
    visibleFields,
    columnVisibility,
    resizableColumns,
    hasColumnSizing,
    savedViews,
    preferenceIdentityReady,
    fullscreenTarget,
    onScheduleSearch,
    onCommitSearch,
    onSetFilterFromEvent,
    onSetFilterValue,
    onSubmitFilterValues,
    onApplyToolbarConfigTab,
    onApplyFirstPage,
    onClearFilters,
    onClearSearch,
    onRemoveActiveFilter,
    onExportCSV,
    onToggleViewMode,
    onSelectDensity,
    onSetVisibility,
    onSetVisibilityBatch,
    onMoveOrder,
    onReorderColumns,
    onResetColumns,
    onTogglePin,
    onUnpin,
    onResetSizing,
    onRefresh,
    onCreate,
  }: Props = $props();

  const i18n = useTranslation();
  const visibleSettings = $derived(new Set(toolbarConfig?.settings ?? ['refresh', 'density', 'columnSetting', 'fullscreen']));
  const showToolbarSearch = $derived(
    toolbarConfig?.search !== false && (searchableFields.length > 0 || Boolean(toolbarConfig?.search)),
  );
  const toolbarSearchPlaceholder = $derived(
    (typeof toolbarConfig?.search === 'object' ? toolbarConfig.search.placeholder : undefined) ?? i18n.t('common.search'),
  );
  const parsedLightFilterValues = $derived.by(() => {
    const out: Record<string, unknown> = {};
    for (const [k, raw] of Object.entries(filterValues)) {
      if (raw === '' || raw === undefined) continue;
      if (raw === 'true') { out[k] = true; continue; }
      if (raw === 'false') { out[k] = false; continue; }
      if ((raw.startsWith('{') && raw.endsWith('}')) || (raw.startsWith('[') && raw.endsWith(']'))) {
        try { out[k] = JSON.parse(raw); continue; } catch { /* keep string */ }
      }
      out[k] = raw;
    }
    return out;
  });

  function resolvePopoverFieldProps(field: AutoTableColumnField): Record<string, unknown> {
    if (!field.fieldProps) return {};
    return typeof field.fieldProps === 'function'
      ? field.fieldProps(undefined, { entity: filterValues })
      : field.fieldProps;
  }

  function serializePopoverAny(val: unknown): string {
    if (val === undefined || val === null || val === '') return '';
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
  }

  function unwrapPopoverSelectValue(val: unknown): string {
    if (val === undefined || val === null) return '';
    if (typeof val === 'object' && !Array.isArray(val) && 'value' in val) {
      return String((val as { value: unknown }).value ?? '');
    }
    return String(val);
  }

  function parsePopoverMultiselect(raw: string | undefined): string[] {
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : raw.split(',').filter(Boolean);
    } catch {
      return raw.split(',').filter(Boolean);
    }
  }

  function parsePopoverDateRange(raw: string | undefined): { start: string | null; end: string | null } {
    if (!raw) return { start: null, end: null };
    try {
      const parsed = JSON.parse(raw) as { start?: string; end?: string };
      return { start: parsed.start || null, end: parsed.end || null };
    } catch {
      const [start = '', end = ''] = raw.split(',');
      return { start: start || null, end: end || null };
    }
  }

  function parsePopoverDigitRange(raw: string | undefined): DigitRangeValue {
    if (!raw) return [null, null];
    try {
      const parsed = JSON.parse(raw) as [number | null, number | null];
      return Array.isArray(parsed) ? [parsed[0] ?? null, parsed[1] ?? null] : [null, null];
    } catch {
      return [null, null];
    }
  }
</script>

<!-- Search, Filter & Table Utility Toolbar -->
{#if toolbarConfig?.title || toolbarConfig?.subTitle}
  <div class="flex flex-wrap items-center gap-2 pb-1" data-svadmin-toolbar-title>
    {#if toolbarConfig.title}
      <span class="text-sm font-semibold text-foreground">
        {#if typeof toolbarConfig.title === 'string'}{toolbarConfig.title}{:else}{@render toolbarConfig.title()}{/if}
      </span>
    {/if}
    {#if toolbarConfig.tooltip}
      <span title={toolbarConfig.tooltip} aria-label={toolbarConfig.tooltip} class="inline-flex text-muted-foreground">
        <HelpCircle class="size-3.5" aria-hidden="true" />
      </span>
    {/if}
    {#if toolbarConfig.subTitle}
      <span class="text-xs text-muted-foreground">
        {#if typeof toolbarConfig.subTitle === 'string'}{toolbarConfig.subTitle}{:else}{@render toolbarConfig.subTitle()}{/if}
      </span>
    {/if}
  </div>
{/if}

{#if toolbarConfig?.tabs?.items?.length}
  <AutoTableToolbarTabs
    tabs={toolbarConfig.tabs.items}
    activeKey={toolbarConfig.tabs.activeKey ?? activeToolbarConfigTab ?? toolbarConfig.tabs.items[0]?.key}
    onchange={(tab) => {
      if (onApplyToolbarConfigTab) onApplyToolbarConfigTab(tab);
      else toolbarConfig.tabs?.onChange?.(tab.key);
    }}
  />
{/if}

<div class="flex flex-wrap items-center justify-between gap-2" data-multiple-line={toolbarConfig?.multipleLine ? 'true' : undefined}>
  <!-- Left: Toolbar Menu + Search and Advanced Filters -->
  <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[200px] {toolbarConfig?.multipleLine ? 'w-full' : ''}">
    {#if toolbarConfig?.menu?.items?.length}
      {@const menuCfg = toolbarConfig.menu}
      {@const menuItems = menuCfg.items ?? []}
      {#if menuCfg.type === 'dropdown'}
        <select
          class="svadmin-select h-9 text-sm"
          data-toolbar-menu="dropdown"
          value={menuCfg.activeKey ?? menuItems[0]?.key ?? ''}
          onchange={(e) => menuCfg.onChange?.((e.currentTarget as HTMLSelectElement).value)}
        >
          {#each menuItems as opt (opt.key)}
            <option value={opt.key}>{opt.label}</option>
          {/each}
        </select>
      {:else}
        <div class="flex items-center gap-1 rounded-md border border-border/60 bg-muted/40 p-0.5" data-toolbar-menu={menuCfg.type ?? 'tab'}>
          {#each menuItems as opt (opt.key)}
            {@const active = (menuCfg.activeKey ?? menuItems[0]?.key) === opt.key}
            <button
              type="button"
              class="rounded px-2.5 py-1 text-xs font-medium {active ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}"
              onclick={() => menuCfg.onChange?.(opt.key)}
            >
              {opt.label}
            </button>
          {/each}
        </div>
      {/if}
    {/if}
    {#if showToolbarSearch}
      <div class="relative max-w-sm flex-1 sm:min-w-[220px]">
        <Search class="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="text"
          value={searchText}
          oninput={onScheduleSearch}
          onkeydown={(e: KeyboardEvent) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const val = (e.currentTarget as HTMLInputElement).value;
              if (typeof toolbarConfig?.search === 'object') toolbarConfig.search.onSearch?.(val);
              onCommitSearch?.(val);
            }
          }}
          placeholder={toolbarSearchPlaceholder}
          class="ps-9 h-9 text-sm"
        />
      </div>
    {/if}
    {#if toolbarConfig?.filter}
      <div class="flex items-center gap-1.5" data-svadmin-toolbar-filter>
        {@render toolbarConfig.filter()}
      </div>
    {/if}

    {#if searchConfig !== false && filterableFields.length > 0 && filterMode !== 'bar' && filterMode !== 'light'}
      <Popover.Root>
        <Popover.Trigger>
          {#snippet child({ props })}
            <Button variant="outline" size="sm" class="h-9 px-3" {...props}>
              <FilterIcon class="h-4 w-4" data-icon="inline-start" aria-hidden="true" />
              {i18n.t("common.filter")}
              {#if activeFilterCount > 0}
                <Badge variant="secondary" class="ms-1 h-5 min-w-5 px-1 tabular-nums">{activeFilterCount}</Badge>
              {/if}
            </Button>
          {/snippet}
        </Popover.Trigger>
        <Popover.Content class="w-80">
          <div class="space-y-3">
            <h4 class="font-medium text-sm">{i18n.t("common.filter")}</h4>
            {#each filterableFields as field, _i (_i)}
              {@const fp = resolvePopoverFieldProps(field)}
              {@const resolvedType = field.valueType ?? field.type}
              {@const popoverSelectOptions = (Array.isArray(fp['options']) ? fp['options'] as FieldDefinition['options'] : undefined) ?? field.options ?? (field.valueEnum ? valueEnumToOptions(field.valueEnum) : undefined)}
              {@const fieldDisabled = Boolean(fp['disabled'])}
              {@const placeholderText = typeof fp['placeholder'] === 'string' ? fp['placeholder'] : field.label}
              {@const currentVal = filterValues[field.key] ?? ""}
              <div class="space-y-1">
                <label class="text-xs text-muted-foreground" for="filter-{field.key}">{field.label}</label>
                {#if field.renderFormItem}
                  {@render field.renderFormItem({
                    field,
                    record: filterValues,
                    value: currentVal,
                    onchange: (next) => onSetFilterValue(field.key, serializePopoverAny(next)),
                  })}
                {:else if resolvedType === "multiselect" && popoverSelectOptions}
                  <RichSelect
                    id="filter-{field.key}"
                    ariaLabel={field.label}
                    options={popoverSelectOptions}
                    multiple={true}
                    allowClear={true}
                    size="small"
                    disabled={fieldDisabled}
                    value={parsePopoverMultiselect(currentVal)}
                    onchange={(next) => onSetFilterValue(field.key, Array.isArray(next) && next.length > 0 ? JSON.stringify(next) : "")}
                  />
                {:else if (resolvedType === "select" || resolvedType === "radio" || resolvedType === "radioButton" || field.valueEnum) && popoverSelectOptions}
                  <RichSelect
                    id="filter-{field.key}"
                    ariaLabel={field.label}
                    options={popoverSelectOptions}
                    allowClear={true}
                    placeholder={i18n.t("common.all")}
                    size="small"
                    disabled={fieldDisabled}
                    value={currentVal || null}
                    onchange={(next) => onSetFilterValue(field.key, unwrapPopoverSelectValue(next))}
                  />
                {:else if resolvedType === "boolean"}
                  <RichSelect
                    id="filter-{field.key}"
                    ariaLabel={field.label}
                    options={[
                      { label: i18n.t("common.yes"), value: "true" },
                      { label: i18n.t("common.no"), value: "false" },
                    ]}
                    allowClear={true}
                    placeholder={i18n.t("common.all")}
                    size="small"
                    disabled={fieldDisabled}
                    value={currentVal || null}
                    onchange={(next) => onSetFilterValue(field.key, unwrapPopoverSelectValue(next))}
                  />
                {:else if resolvedType === "dateTimeRange"}
                  <DateTimeRangePicker
                    startId="filter-{field.key}"
                    startAriaLabel={field.label}
                    endAriaLabel={field.label}
                    size="small"
                    allowClear={true}
                    disabled={fieldDisabled}
                    value={parsePopoverDateRange(currentVal)}
                    onchange={(next) => onSetFilterValue(field.key, next.start || next.end ? JSON.stringify({ start: next.start ?? "", end: next.end ?? "" }) : "")}
                  />
                {:else if resolvedType === "daterange"}
                  <DateRangePicker
                    startId="filter-{field.key}"
                    startAriaLabel={field.label}
                    endAriaLabel={field.label}
                    size="small"
                    allowClear={true}
                    disabled={fieldDisabled}
                    value={parsePopoverDateRange(currentVal)}
                    onchange={(next) => onSetFilterValue(field.key, next.start || next.end ? JSON.stringify({ start: next.start ?? "", end: next.end ?? "" }) : "")}
                  />
                {:else if resolvedType === "digitRange"}
                  <DigitRangeInput
                    id="filter-{field.key}"
                    value={parsePopoverDigitRange(currentVal)}
                    onchange={(pair) => onSetFilterValue(field.key, pair[0] === null && pair[1] === null ? "" : JSON.stringify(pair))}
                  />
                {:else if resolvedType === "date" || resolvedType === "datetime"}
                  <DatePicker
                    id="filter-{field.key}"
                    ariaLabel={field.label}
                    showTime={resolvedType === "datetime"}
                    size="small"
                    allowClear={true}
                    disabled={fieldDisabled}
                    value={currentVal || null}
                    onchange={(val) => onSetFilterValue(field.key, val ?? "")}
                  />
                {:else if resolvedType === "number" || resolvedType === "currency" || resolvedType === "money" || resolvedType === "percent"}
                  <Input
                    id="filter-{field.key}"
                    type="number"
                    disabled={fieldDisabled}
                    value={currentVal === "" ? undefined : Number(currentVal)}
                    oninput={(e: Event) => onSetFilterFromEvent(field.key, e)}
                    placeholder={placeholderText}
                    class="h-9 text-sm"
                  />
                {:else}
                  <Input
                    id="filter-{field.key}"
                    type="text"
                    disabled={fieldDisabled}
                    value={currentVal}
                    oninput={(e: Event) => onSetFilterFromEvent(field.key, e)}
                    placeholder={placeholderText}
                    class="h-9 text-sm"
                  />
                {/if}
              </div>
            {/each}
            <div class="flex gap-2 pt-2">
              <Button size="sm" class="flex-1" onclick={onApplyFirstPage}>
                {i18n.t("common.confirm")}
              </Button>
              <Button variant="outline" size="sm" onclick={onClearFilters}>
                {i18n.t("common.reset")}
              </Button>
            </div>
          </div>
        </Popover.Content>
      </Popover.Root>
    {/if}
  </div>

  <!-- Right: Table Controls (Density, Columns, Saved Views, Refresh, Export if !showHeader) -->
  <div class="flex items-center gap-1.5 shrink-0">
    {#if !showHeader && canExport}
      {#if exportTaskName}
        <ExportButton
          resource={resourceName}
          taskName={exportTaskName}
          {...definedOptions({ taskProvider: exportTaskProvider, taskIdempotencyKey: exportTaskIdempotencyKey, maxItemCount: exportMaxItemCount })}
          format={exportFormat}
          filters={activeFilters}
          sorters={sorters}
          hideText
          accessControl={{ enabled: acEnabled, hideIfUnauthorized: true }}
        />
      {:else}
        <div class="inline-flex items-center" data-svadmin-export-group>
          <TooltipButton tooltip={i18n.t("common.export")} variant="outline" size="sm" class="h-9 rounded-e-none border-e-0 px-2.5" onclick={() => onExportCSV(exportFormat)}>
            <Download class="h-4 w-4" aria-hidden="true" />
          </TooltipButton>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              {#snippet child({ props })}
                <Button variant="outline" size="sm" class="h-9 rounded-s-none px-1.5" data-export-format-menu aria-label={`${i18n.t("common.export")} (${exportFormat.toUpperCase()})`} {...props}>
                  <ChevronDown class="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              {/snippet}
            </DropdownMenu.Trigger>
            <DropdownMenu.Content align="end" class="w-28">
              {#each (['csv', 'json', 'xlsx', 'pdf'] as const) as fmt (fmt)}
                <DropdownMenu.Item data-export-format={fmt} class={exportFormat === fmt ? 'font-semibold text-primary' : ''} onclick={() => onExportCSV(fmt)}>
                  {fmt.toUpperCase()}
                </DropdownMenu.Item>
              {/each}
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </div>
      {/if}
    {/if}

    {#if allowViewSwitch}
      <TooltipButton
        tooltip={viewMode === 'card' ? componentText(i18n, i18n.locale, 'table.viewTable') : componentText(i18n, i18n.locale, 'table.viewCard')}
        variant="outline"
        size="sm"
        class="h-9 px-2.5"
        data-svadmin-view-mode-toggle
        onclick={onToggleViewMode}
      >
        {#if viewMode === 'card'}
          <Table2 class="h-4 w-4" aria-hidden="true" />
        {:else}
          <LayoutGrid class="h-4 w-4" aria-hidden="true" />
        {/if}
      </TooltipButton>
    {/if}

    {#if showDensitySwitcher && visibleSettings.has('density')}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          {#snippet child({ props }: { props: Record<string, unknown> })}
            <TooltipButton tooltip={listText(i18n, "common.density")} variant="outline" size="sm" class="h-9 px-2.5" {...props}>
              <Rows class="h-4 w-4" aria-hidden="true" />
            </TooltipButton>
          {/snippet}
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="end" class="w-36">
          <DropdownMenu.Item onclick={() => onSelectDensity("comfortable")} class={currentDensity === "comfortable" ? "font-semibold text-primary" : ""}>
            {listText(i18n, "common.densityComfortable")}
          </DropdownMenu.Item>
          <DropdownMenu.Item onclick={() => onSelectDensity("default")} class={currentDensity === "default" ? "font-semibold text-primary" : ""}>
            {i18n.t("common.default")}
          </DropdownMenu.Item>
          <DropdownMenu.Item onclick={() => onSelectDensity("compact")} class={currentDensity === "compact" ? "font-semibold text-primary" : ""}>
            {listText(i18n, "common.densityCompact")}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    {/if}

    {#if toolbarConfig?.actions}
      <div class="flex items-center gap-1.5" data-svadmin-toolbar-actions>
        {#if Array.isArray(toolbarConfig.actions)}
          {#each toolbarConfig.actions as actionSnippet, idx (idx)}
            {@render actionSnippet()}
          {/each}
        {:else if typeof toolbarConfig.actions === 'function'}
          {@render toolbarConfig.actions()}
        {/if}
      </div>
    {/if}

    {#if visibleSettings.has('columnSetting')}
      <AutoTableColumnMenu
        {dataLeafColumns}
        visibleFields={[...visibleFields]}
        {columnVisibility}
        {columnsState}
        {onSetVisibility}
        {onSetVisibilityBatch}
        {onMoveOrder}
        {onReorderColumns}
        {onResetColumns}
        {onTogglePin}
        {onUnpin}
        {resizableColumns}
        {hasColumnSizing}
        {onResetSizing}
      />
    {/if}

    <SavedViewsMenu {savedViews} disabled={!preferenceIdentityReady} />

    {#if pollingIntervalMs && pollingIntervalMs > 0}
      <span
        data-svadmin-polling-indicator
        aria-live="polite"
        class="inline-flex h-8 items-center gap-1.5 rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 text-xs text-muted-foreground tabular-nums"
      >
        <span class="size-1.5 rounded-full bg-primary {isFetching ? 'animate-pulse' : ''}" aria-hidden="true"></span>
        <span>{pollingIntervalMs >= 1000 ? `${Math.round((pollingIntervalMs / 1000) * 10) / 10}s` : `${pollingIntervalMs}ms`}</span>
      </span>
    {/if}

    {#if showRefresh && visibleSettings.has('refresh')}
      <TooltipButton
        tooltip={i18n.t("common.refresh")}
        variant="outline"
        size="sm"
        class="h-9 px-2.5"
        onclick={onRefresh}
      >
        <RefreshCw class="h-4 w-4 {isFetching ? "animate-spin" : ""}" />
      </TooltipButton>
    {/if}

    {#if showFullscreen && visibleSettings.has('fullscreen')}
      <FullscreenButton
        target={fullscreenTarget}
        class="h-9 w-9 rounded-md border border-input bg-background"
      />
    {/if}

    {#if !showHeader && canCreate}
      <Button onclick={onCreate}>
        <Plus class="h-4 w-4" data-icon="inline-start" /> {i18n.t("common.create")}
      </Button>
    {/if}
  </div>
</div>

{#if searchConfig !== false && filterableFields.length > 0 && filterMode === 'bar'}
  <AutoTableFilterBar
    fields={[...filterableFields]}
    values={filterValues}
    loading={isFetching}
    bordered={searchCardBordered}
    {searchConfig}
    onValueChange={onSetFilterValue}
    onSubmitValues={onSubmitFilterValues}
    onSearch={onApplyFirstPage}
    onReset={onClearFilters}
  />
{:else if searchConfig !== false && filterableFields.length > 0 && filterMode === 'light'}
  <LightFilter
    data-svadmin-toolbar-light-filter
    size={currentDensity === 'compact' ? 'small' : 'default'}
    items={lightFilterItems}
    values={parsedLightFilterValues}
    onchange={(nextVals: Record<string, unknown>) => {
      for (const field of filterableFields) {
        const val = nextVals[field.key];
        const serialized =
          val === undefined || val === null || val === ''
            ? ''
            : typeof val === 'object'
              ? JSON.stringify(val)
              : String(val);
        onSetFilterValue(field.key, serialized);
      }
      onApplyFirstPage();
    }}
    onreset={onClearFilters}
  />
{/if}

<!-- Active Filter Tags -->
{#if showFilterTags && ((appliedSearchText || searchText).trim() || activeFilterItems.length > 0)}
  <div
    class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground pt-0.5 border-y border-border py-2"
    aria-label={i18n.t('common.filterTags')}
    data-svadmin-active-filters
  >
    <span class="font-medium text-foreground">{i18n.t('common.filterTags')}:</span>
    {#if (appliedSearchText || searchText).trim()}
      <Badge variant="secondary" class="gap-1 pe-1 font-normal text-xs">
        <span>{i18n.t('common.search')}: "{(appliedSearchText || searchText).trim()}"</span>
        <button
          type="button"
          class="hover:text-foreground cursor-pointer inline-flex size-4 items-center justify-center rounded-sm"
          aria-label="{i18n.t('common.clear')}: {i18n.t('common.search')}"
          title="{i18n.t('common.clear')}: {i18n.t('common.search')}"
          onclick={onClearSearch}
        >
          <X class="size-3" />
        </button>
      </Badge>
    {/if}
    {#each activeFilterItems as item (`${item.label}-${item.index}`)}
      <Badge variant="outline" class="max-w-full gap-1 pe-1 font-normal">
        <span class="truncate">{item.label}</span>
        <button
          type="button"
          class="inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          aria-label="{i18n.t('common.clear')}: {item.label}"
          title="{i18n.t('common.clear')}: {item.label}"
          onclick={() => onRemoveActiveFilter(item.index)}
        >
          <X class="size-3" />
        </button>
      </Badge>
    {/each}
    <Button variant="ghost" size="sm" class="h-6 px-2 text-xs text-muted-foreground hover:text-foreground" onclick={onClearFilters}>
      {i18n.t('common.clearAllFilters')}
    </Button>
  </div>
{/if}
