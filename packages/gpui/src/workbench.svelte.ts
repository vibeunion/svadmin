/**
 * 零 DOM 依赖的 GPUI 桌面工作台响应式状态机（Svelte 5 Runes）。
 *
 * 复用 `@svadmin/core` 的 `resolveAdminConfig` / `DataProvider` / `ResourceDefinition` 契约，
 * 提供资源分组导航、搜索排序分页、多选批删、表单校验提交、主题切换与命令面板控制，
 * 可同时驱动 `gpuix-svelte` 原生窗口、浏览器预览以及无头单测。
 */
import {
  HttpError,
  createProviderBundle,
  defineAdminConfig,
  resolveAdminConfig,
  type AdminConfig,
  type BaseRecord,
  type DataProvider,
  type DataProviderInput,
  type FieldDefinition,
  type ResolvedAdminConfig,
  type ResourceDefinition,
  type Sort,
} from '@svadmin/core/kernel';
import {
  buildSearchFilters,
  coerceGpuiFieldInput,
  resolveFormFields,
  resolveListFields,
  resolveRecordId,
  resolveShowFields,
  toGpuiDraftValue,
  validateGpuiFormDraft,
} from './field-utils.js';
import {
  deriveGpuiPalette,
  type GpuiAccentPreset,
  type GpuiPalette,
  type GpuiThemeMode,
} from './theme.js';
import type {
  DesktopWorkbench,
  GpuiCommandItem,
  GpuiCommandPaletteState,
  GpuiDataState,
  GpuiMenuGroup,
  GpuiViewMode,
  GpuiWorkbenchConfigOptions,
  GpuiWorkbenchOptions,
} from './workbench-types.js';

export type {
  DesktopWorkbench,
  GpuiCommandItem,
  GpuiCommandPaletteState,
  GpuiDataState,
  GpuiMenuGroup,
  GpuiViewMode,
  GpuiWorkbenchConfigOptions,
  GpuiWorkbenchDirectOptions,
  GpuiWorkbenchOptions,
} from './workbench-types.js';

function isConfigOptions(options: GpuiWorkbenchOptions): options is GpuiWorkbenchConfigOptions {
  return 'config' in options;
}

function isSingleDataProvider(input: DataProviderInput): input is DataProvider {
  return typeof Reflect.get(input, 'getList') === 'function';
}

function resolveDataProvider(
  resolved: ResolvedAdminConfig,
  resource: ResourceDefinition | null,
): DataProvider | null {
  const input = resolved.providers.dataProvider;
  if (isSingleDataProvider(input)) return input;
  const preferred =
    resource?.provider?.dataProviderName ??
    (typeof resource?.meta?.['dataProviderName'] === 'string'
      ? resource.meta['dataProviderName']
      : undefined) ??
    'default';
  return input[preferred] ?? input['default'] ?? Object.values(input)[0] ?? null;
}

function flattenValidationErrors(errors: Record<string, string | string[]> | undefined): Record<string, string> {
  if (!errors) return {};
  const mapped: Record<string, string> = {};
  for (const [key, value] of Object.entries(errors)) {
    mapped[key] = Array.isArray(value) ? value.join('; ') : value;
  }
  return mapped;
}

/**
 * 构建零 DOM 依赖的桌面工作台状态机。
 */
export function createDesktopWorkbench(options: GpuiWorkbenchOptions): DesktopWorkbench {
  const config: AdminConfig = isConfigOptions(options)
    ? options.config
    : defineAdminConfig({
      ...(options.title !== undefined ? { name: options.title } : {}),
      providers: createProviderBundle({ dataProvider: options.dataProvider }),
      resources: options.resources,
    });

  const resolvedConfig = resolveAdminConfig(config);
  const allResources = resolvedConfig.resources;
  const menuResources = allResources.filter((resource) => resource.showInMenu !== false);
  const title = options.title ?? resolvedConfig.name ?? 'SVAdmin Desktop';
  const defaultPageSize = options.pageSize ?? 20;

  const initialResourceName =
    options.initialResource && allResources.some((res) => res.name === options.initialResource)
      ? options.initialResource
      : (menuResources[0]?.name ?? allResources[0]?.name ?? null);

  let activeResourceName = $state<string | null>(initialResourceName);
  let viewMode = $state<GpuiViewMode>('list');
  let activeRecordId = $state<string | number | null>(null);
  let activeRecord = $state<BaseRecord | null>(null);
  let rows = $state<readonly BaseRecord[]>([]);
  let total = $state(0);
  let page = $state(1);
  let pageSize = $state(defaultPageSize);
  let searchQuery = $state('');
  let sort = $state<Sort | null>(null);
  let selectedIds = $state<readonly (string | number)[]>([]);
  let dataState = $state<GpuiDataState>('loading');
  let errorMessage = $state<string | null>(null);

  let formDraft = $state<Record<string, string | boolean>>({});
  let initialFormDraft = $state<Record<string, string | boolean>>({});
  let formErrors = $state<Record<string, string>>({});
  let formSubmitError = $state<string | null>(null);
  let isSubmitting = $state(false);

  let themeMode = $state<GpuiThemeMode>(options.defaultTheme ?? 'light');
  const accent: GpuiAccentPreset = options.accent ?? 'default';
  let statusMessage = $state<string | null>(null);

  let paletteOpen = $state(false);
  let paletteQuery = $state('');
  let paletteHighlight = $state(0);

  // 通过递增序列号丢弃过期的并发响应，避免快速切换资源时出现脏数据覆盖。
  let requestSeq = 0;

  const activeResource = $derived(
    allResources.find((resource) => resource.name === activeResourceName) ?? null,
  );

  const menuGroups = $derived.by((): readonly GpuiMenuGroup[] => {
    const groups = new Map<string, ResourceDefinition[]>();
    for (const resource of menuResources) {
      const groupName = resource.group ?? 'Resources';
      const bucket = groups.get(groupName);
      if (bucket) {
        bucket.push(resource);
      } else {
        groups.set(groupName, [resource]);
      }
    }
    return [...groups.entries()].map(([name, grouped]) => ({
      name,
      resources: grouped,
    }));
  });

  const listFields = $derived(
    activeResource ? resolveListFields(activeResource, rows) : [],
  );

  const showFields = $derived(
    activeResource ? resolveShowFields(activeResource, activeRecord) : [],
  );

  const formFields = $derived(
    activeResource && (viewMode === 'create' || viewMode === 'edit')
      ? resolveFormFields(activeResource, viewMode)
      : [],
  );

  const totalPages = $derived(Math.max(1, Math.ceil(total / Math.max(1, pageSize))));

  const isDirty = $derived.by((): boolean => {
    const keys = new Set([...Object.keys(initialFormDraft), ...Object.keys(formDraft)]);
    for (const key of keys) {
      if (initialFormDraft[key] !== formDraft[key]) return true;
    }
    return false;
  });

  const palette = $derived(deriveGpuiPalette(themeMode, accent));

  const setStatus = (message: string): void => {
    statusMessage = message;
  };

  const resetFormState = (fields: readonly FieldDefinition[], source?: BaseRecord | null): void => {
    const nextDraft: Record<string, string | boolean> = {};
    for (const field of fields) {
      nextDraft[field.key] = toGpuiDraftValue(source?.[field.key], field);
    }
    formDraft = nextDraft;
    initialFormDraft = { ...nextDraft };
    formErrors = {};
    formSubmitError = null;
  };

  const loadList = async (preserveExisting: boolean): Promise<void> => {
    const resource = activeResource;
    if (!resource) {
      rows = [];
      total = 0;
      dataState = 'empty';
      errorMessage = null;
      return;
    }
    const provider = resolveDataProvider(resolvedConfig, resource);
    if (!provider) {
      rows = [];
      total = 0;
      dataState = 'error';
      errorMessage = `No DataProvider configured for resource "${resource.name}"`;
      return;
    }

    const seq = ++requestSeq;
    const effectiveFields = resolveListFields(resource, rows);
    const filters = buildSearchFilters(effectiveFields, searchQuery);
    const sorters = sort ? [sort] : resource.defaultSort ? [resource.defaultSort] : [];
    dataState = preserveExisting && rows.length > 0 ? 'refreshing' : 'loading';
    errorMessage = null;

    try {
      const result = await provider.getList({
        resource: resource.name,
        pagination: { current: page, pageSize, mode: 'server' },
        ...(sorters.length > 0 ? { sorters } : {}),
        ...(filters.length > 0 ? { filters } : {}),
      });
      if (seq !== requestSeq) return;
      const maxPage = Math.max(1, Math.ceil(result.total / Math.max(1, pageSize)));
      if (result.data.length === 0 && result.total > 0 && page > maxPage) {
        page = maxPage;
        await loadList(false);
        return;
      }
      rows = result.data;
      total = result.total;
      dataState = result.data.length === 0 ? 'empty' : 'ready';
      const validIds = new Set(
        result.data
          .map((item) => resolveRecordId(item, resource.primaryKey ?? 'id'))
          .filter((id): id is string | number => id !== undefined),
      );
      selectedIds = selectedIds.filter((id) => validIds.has(id));
    } catch (error) {
      if (seq !== requestSeq) return;
      errorMessage = error instanceof Error ? error.message : String(error);
      dataState = 'error';
    }
  };

  let resourceEpoch = 0;

  const selectResource = async (name: string): Promise<void> => {
    const target = allResources.find((resource) => resource.name === name);
    if (!target) return;
    resourceEpoch += 1;
    activeResourceName = target.name;
    viewMode = 'list';
    activeRecordId = null;
    activeRecord = null;
    formDraft = {};
    initialFormDraft = {};
    formErrors = {};
    formSubmitError = null;
    page = 1;
    pageSize = target.pageSize ?? defaultPageSize;
    searchQuery = '';
    sort = target.defaultSort ?? null;
    selectedIds = [];
    rows = [];
    await loadList(false);
  };

  const refresh = async (): Promise<void> => {
    await loadList(true);
    setStatus(`Refreshed ${activeResource?.label ?? 'workspace'}`);
  };

  const setSearchQuery = async (nextQuery: string): Promise<void> => {
    searchQuery = nextQuery;
    page = 1;
    await loadList(true);
  };

  const toggleSort = async (fieldKey: string): Promise<void> => {
    if (!sort || sort.field !== fieldKey) {
      sort = { field: fieldKey, order: 'asc' };
    } else if (sort.order === 'asc') {
      sort = { field: fieldKey, order: 'desc' };
    } else {
      sort = null;
    }
    page = 1;
    await loadList(true);
  };

  const setPage = async (nextPage: number): Promise<void> => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === page) return;
    page = clamped;
    await loadList(true);
  };

  const toggleRowSelection = (id: string | number): void => {
    if (selectedIds.includes(id)) {
      selectedIds = selectedIds.filter((item) => item !== id);
    } else {
      selectedIds = [...selectedIds, id];
    }
  };

  const toggleSelectAll = (): void => {
    const primaryKey = activeResource?.primaryKey ?? 'id';
    const pageIds = rows
      .map((record) => resolveRecordId(record, primaryKey))
      .filter((id): id is string | number => id !== undefined);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    selectedIds = allSelected ? [] : pageIds;
  };

  const clearSelection = (): void => {
    selectedIds = [];
  };

  const openCreate = (): void => {
    const resource = activeResource;
    if (!resource || resource.canCreate === false) return;
    viewMode = 'create';
    activeRecordId = null;
    activeRecord = null;
    resetFormState(resolveFormFields(resource, 'create'), null);
  };

  const openEdit = (record: BaseRecord): void => {
    const resource = activeResource;
    if (!resource || resource.canEdit === false) return;
    const id = resolveRecordId(record, resource.primaryKey ?? 'id');
    if (id === undefined) return;
    viewMode = 'edit';
    activeRecordId = id;
    activeRecord = record;
    resetFormState(resolveFormFields(resource, 'edit'), record);
  };

  const openShow = (record: BaseRecord): void => {
    const resource = activeResource;
    if (!resource || resource.canShow === false) return;
    const id = resolveRecordId(record, resource.primaryKey ?? 'id');
    if (id === undefined) return;
    viewMode = 'show';
    activeRecordId = id;
    activeRecord = record;
  };

  const backToList = (): void => {
    viewMode = 'list';
    activeRecordId = null;
    activeRecord = null;
    formDraft = {};
    initialFormDraft = {};
    formErrors = {};
    formSubmitError = null;
  };

  const setFieldValue = (key: string, value: string | boolean): void => {
    formDraft = { ...formDraft, [key]: value };
    if (formErrors[key]) {
      const nextErrors: Record<string, string> = {};
      for (const [errorKey, errorValue] of Object.entries(formErrors)) {
        if (errorKey !== key) nextErrors[errorKey] = errorValue;
      }
      formErrors = nextErrors;
    }
  };

  const submitForm = async (): Promise<boolean> => {
    if (isSubmitting) return false;
    const resource = activeResource;
    if (!resource || (viewMode !== 'create' && viewMode !== 'edit')) return false;
    const resourceName = resource.name;
    const provider = resolveDataProvider(resolvedConfig, resource);
    if (!provider) {
      formSubmitError = `No DataProvider configured for resource "${resourceName}"`;
      return false;
    }

    const fields = resolveFormFields(resource, viewMode);
    const coercedValues: Record<string, unknown> = {};
    const nextErrors: Record<string, string> = {};

    for (const field of fields) {
      const rawValue = formDraft[field.key] ?? (field.type === 'boolean' ? false : '');
      const coerced = coerceGpuiFieldInput(rawValue, field, viewMode);
      if (!coerced.ok) {
        nextErrors[field.key] = coerced.error;
      } else if (coerced.value !== undefined) {
        coercedValues[field.key] = coerced.value;
      }
    }

    const validationErrors = validateGpuiFormDraft(fields, coercedValues);
    const mergedErrors = { ...validationErrors, ...nextErrors };
    if (Object.keys(mergedErrors).length > 0) {
      formErrors = mergedErrors;
      formSubmitError = 'Please fix the highlighted validation errors.';
      return false;
    }

    isSubmitting = true;
    formSubmitError = null;
    formErrors = {};
    const epoch = resourceEpoch;

    try {
      if (viewMode === 'create') {
        await provider.create({ resource: resourceName, variables: coercedValues });
        if (epoch !== resourceEpoch) return true;
        setStatus(`Created ${resource.label}`);
      } else {
        if (activeRecordId === null) {
          throw new Error('Missing record identifier for edit submission');
        }
        const recordId = activeRecordId;
        await provider.update({
          resource: resourceName,
          id: recordId,
          variables: coercedValues,
        });
        if (epoch !== resourceEpoch) return true;
        setStatus(`Updated ${resource.label} #${recordId}`);
      }
      backToList();
      await loadList(false);
      return true;
    } catch (error) {
      if (epoch !== resourceEpoch) return false;
      if (error instanceof HttpError && error.errors) {
        formErrors = flattenValidationErrors(error.errors);
      }
      formSubmitError = error instanceof Error ? error.message : String(error);
      return false;
    } finally {
      isSubmitting = false;
    }
  };

  const deleteRecord = async (id: string | number): Promise<boolean> => {
    const resource = activeResource;
    if (!resource || resource.canDelete === false) return false;
    const resourceName = resource.name;
    const provider = resolveDataProvider(resolvedConfig, resource);
    if (!provider) {
      errorMessage = `No DataProvider configured for resource "${resourceName}"`;
      if (rows.length === 0) dataState = 'error';
      else setStatus(errorMessage);
      return false;
    }
    const epoch = resourceEpoch;
    try {
      await provider.deleteOne({ resource: resourceName, id });
      if (epoch !== resourceEpoch) return true;
      selectedIds = selectedIds.filter((item) => item !== id);
      if (activeRecordId === id) {
        backToList();
      }
      setStatus(`Deleted ${resource.label} #${id}`);
      await loadList(true);
      return true;
    } catch (error) {
      if (epoch !== resourceEpoch) return false;
      errorMessage = error instanceof Error ? error.message : String(error);
      if (rows.length === 0) dataState = 'error';
      else setStatus(`Delete failed: ${errorMessage}`);
      return false;
    }
  };

  const deleteSelected = async (): Promise<boolean> => {
    const resource = activeResource;
    if (!resource || resource.canDelete === false || selectedIds.length === 0) return false;
    const resourceName = resource.name;
    const provider = resolveDataProvider(resolvedConfig, resource);
    if (!provider) {
      errorMessage = `No DataProvider configured for resource "${resourceName}"`;
      if (rows.length === 0) dataState = 'error';
      else setStatus(errorMessage);
      return false;
    }
    const epoch = resourceEpoch;
    const ids = [...selectedIds];
    const deletedIds = new Set<string | number>();
    try {
      if (provider.deleteMany) {
        await provider.deleteMany({ resource: resourceName, ids });
        for (const id of ids) deletedIds.add(id);
      } else {
        for (const id of ids) {
          await provider.deleteOne({ resource: resourceName, id });
          deletedIds.add(id);
        }
      }
      if (epoch !== resourceEpoch) return true;
      selectedIds = [];
      setStatus(`Deleted ${ids.length} record(s) from ${resource.label}`);
      await loadList(true);
      return true;
    } catch (error) {
      if (epoch !== resourceEpoch) return false;
      if (deletedIds.size > 0) {
        selectedIds = selectedIds.filter((item) => !deletedIds.has(item));
        await loadList(true);
      }
      errorMessage = error instanceof Error ? error.message : String(error);
      if (rows.length === 0) dataState = 'error';
      else setStatus(`Batch delete failed: ${errorMessage}`);
      return false;
    }
  };

  const setThemeMode = (mode: GpuiThemeMode): void => {
    themeMode = mode;
    setStatus(`Switched theme to ${mode}`);
  };

  const toggleTheme = (): void => {
    setThemeMode(themeMode === 'light' ? 'dark' : 'light');
  };

  const allCommands = $derived.by((): readonly GpuiCommandItem[] => {
    const items: GpuiCommandItem[] = [];
    for (const resource of allResources) {
      items.push({
        id: `nav:${resource.name}`,
        label: `Go to ${resource.label}`,
        category: 'navigation',
        description: resource.group ?? 'Resources',
        run: () => selectResource(resource.name),
      });
    }
    if (activeResource && activeResource.canCreate !== false) {
      items.push({
        id: `action:create:${activeResource.name}`,
        label: `Create ${activeResource.label}`,
        category: 'action',
        description: `Open create form for ${activeResource.name}`,
        run: () => openCreate(),
      });
    }
    items.push({
      id: 'action:refresh',
      label: 'Refresh current resource',
      category: 'action',
      shortcut: '⌘R',
      run: () => refresh(),
    });
    items.push({
      id: 'theme:toggle',
      label: themeMode === 'light' ? 'Switch to dark theme' : 'Switch to light theme',
      category: 'theme',
      shortcut: 'Theme',
      run: () => toggleTheme(),
    });
    return items;
  });

  const filteredCommands = $derived.by((): readonly GpuiCommandItem[] => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return allCommands;
    return allCommands.filter((item) =>
      `${item.label} ${item.description ?? ''} ${item.category}`.toLowerCase().includes(q),
    );
  });

  const closePalette = (): void => {
    paletteOpen = false;
    paletteQuery = '';
    paletteHighlight = 0;
  };

  const executeCommand = async (id: string): Promise<boolean> => {
    const target = allCommands.find((cmd) => cmd.id === id);
    if (!target) return false;
    closePalette();
    await target.run();
    return true;
  };

  const commandPalette: GpuiCommandPaletteState = {
    get isOpen(): boolean {
      return paletteOpen;
    },
    get query(): string {
      return paletteQuery;
    },
    get highlightedIndex(): number {
      return paletteHighlight;
    },
    get filteredCommands(): readonly GpuiCommandItem[] {
      return filteredCommands;
    },
    open(): void {
      paletteOpen = true;
      paletteQuery = '';
      paletteHighlight = 0;
    },
    close: closePalette,
    toggle(): void {
      if (paletteOpen) closePalette();
      else {
        paletteOpen = true;
        paletteQuery = '';
        paletteHighlight = 0;
      }
    },
    setQuery(nextQuery: string): void {
      paletteQuery = nextQuery;
      paletteHighlight = 0;
    },
    moveHighlight(delta: number): void {
      const len = filteredCommands.length;
      if (len === 0) {
        paletteHighlight = 0;
        return;
      }
      paletteHighlight = (((paletteHighlight + delta) % len) + len) % len;
    },
    async executeHighlighted(): Promise<boolean> {
      const target = filteredCommands[paletteHighlight];
      if (!target) return false;
      return executeCommand(target.id);
    },
    executeCommand,
  };

  // 初始化时立即拉取默认资源数据。
  void loadList(false);

  return {
    title,
    resolvedConfig,
    diagnostics: resolvedConfig.diagnostics,
    allResources,
    resources: menuResources,
    get menuGroups(): readonly GpuiMenuGroup[] {
      return menuGroups;
    },
    get activeResourceName(): string | null {
      return activeResourceName;
    },
    get activeResource(): ResourceDefinition | null {
      return activeResource;
    },
    get listFields(): readonly FieldDefinition[] {
      return listFields;
    },
    get showFields(): readonly FieldDefinition[] {
      return showFields;
    },
    get formFields(): readonly FieldDefinition[] {
      return formFields;
    },
    get viewMode(): GpuiViewMode {
      return viewMode;
    },
    get activeRecordId(): string | number | null {
      return activeRecordId;
    },
    get activeRecord(): BaseRecord | null {
      return activeRecord;
    },
    get rows(): readonly BaseRecord[] {
      return rows;
    },
    get total(): number {
      return total;
    },
    get page(): number {
      return page;
    },
    get pageSize(): number {
      return pageSize;
    },
    get totalPages(): number {
      return totalPages;
    },
    get searchQuery(): string {
      return searchQuery;
    },
    get sort(): Sort | null {
      return sort;
    },
    get selectedIds(): readonly (string | number)[] {
      return selectedIds;
    },
    get dataState(): GpuiDataState {
      return dataState;
    },
    get errorMessage(): string | null {
      return errorMessage;
    },
    get formDraft(): Readonly<Record<string, string | boolean>> {
      return formDraft;
    },
    get formErrors(): Readonly<Record<string, string>> {
      return formErrors;
    },
    get formSubmitError(): string | null {
      return formSubmitError;
    },
    get isSubmitting(): boolean {
      return isSubmitting;
    },
    get isDirty(): boolean {
      return isDirty;
    },
    get themeMode(): GpuiThemeMode {
      return themeMode;
    },
    get accent(): GpuiAccentPreset {
      return accent;
    },
    get palette(): GpuiPalette {
      return palette;
    },
    get statusMessage(): string | null {
      return statusMessage;
    },
    commandPalette,
    selectResource,
    refresh,
    setSearchQuery,
    toggleSort,
    setPage,
    toggleRowSelection,
    toggleSelectAll,
    clearSelection,
    openCreate,
    openEdit,
    openShow,
    backToList,
    setFieldValue,
    submitForm,
    deleteRecord,
    deleteSelected,
    toggleTheme,
    setThemeMode,
  };
}
