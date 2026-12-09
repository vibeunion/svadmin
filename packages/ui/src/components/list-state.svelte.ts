import { untrack } from 'svelte';
import type { CrudOperator, FieldDefinition, Filter, Pagination, Sort, readURLState, writeURLState } from '@svadmin/core';
import { definedOptions } from '@svadmin/core/options';
import { snapshotPlainData } from '@svadmin/core/schema';
import type { AutoTableColumnField } from './auto-table-types.js';
import type { SavedListViewState } from './saved-list-views.js';

type URLState = ReturnType<typeof readURLState>;

/** AutoTable 可恢复的列表查询快照；不包含列可见性、草稿或远程视图元数据。 */
export interface ListStateSnapshot {
  search: string;
  filters: Filter[];
  sorters: Sort[];
  pagination: Pagination;
}

interface ListStateOptions {
  fields: () => FieldDefinition[];
  defaultPageSize: () => number;
  defaultSort: () => Sort | undefined;
  externalPagination: () => Pagination | undefined;
  externalSorters: () => Sort[] | undefined;
  initialURLState: URLState;
  initialListState?: ListStateSnapshot | undefined;
  initialViewState: SavedListViewState | undefined;
  syncWithLocation: () => boolean;
  writeURLState: (state: Parameters<typeof writeURLState>[0]) => void;
  onDirty: () => void;
  onStateChange?: ((state: ListStateSnapshot) => void) | undefined;
  searchDebounceMs?: () => number | undefined;
}

export function cloneListFilter(filter: Filter): Filter {
  if ('field' in filter) {
    return {
      field: filter.field,
      operator: filter.operator,
      value: filter.value === undefined ? undefined : snapshotPlainData(filter.value),
    };
  }
  return { operator: filter.operator, value: filter.value.map(cloneListFilter) };
}

export function cloneListStateSnapshot(state: ListStateSnapshot): ListStateSnapshot {
  return {
    search: state.search,
    filters: state.filters.map(cloneListFilter),
    sorters: state.sorters.map(sorter => ({ ...sorter })),
    pagination: { ...state.pagination },
  };
}

/** 将可恢复的查询快照收敛为持久化视图契约；分页可选字段在写入前补齐。 */
export function captureSavedListViewState(
  snapshot: ListStateSnapshot,
  columns: Pick<SavedListViewState, 'columnVisibility' | 'columnOrder'>,
  fallbackPageSize: number,
  density?: SavedListViewState['density'],
  columnPinning?: SavedListViewState['columnPinning'],
): SavedListViewState {
  return {
    search: snapshot.search,
    filters: snapshot.filters.map(cloneListFilter),
    sorters: snapshot.sorters.map(sorter => ({ ...sorter })),
    pagination: {
      current: snapshot.pagination.current ?? 1,
      pageSize: snapshot.pagination.pageSize ?? fallbackPageSize,
    },
    columnVisibility: { ...columns.columnVisibility },
    columnOrder: [...columns.columnOrder],
    ...(density === undefined ? {} : { density }),
    ...(columnPinning === undefined ? {} : {
      columnPinning: { left: [...columnPinning.left], right: [...columnPinning.right] },
    }),
  };
}

export function defaultFilterOperatorForField(field: FieldDefinition | undefined): CrudOperator {
  if (!field) return 'contains';
  if (
    field.type === 'select'
    || field.type === 'boolean'
    || field.type === 'radio'
    || field.type === 'radioButton'
    || field.type === 'segmented'
    || Boolean(field.valueEnum)
    || Boolean(field.dict)
  ) {
    return 'eq';
  }
  if (field.type === 'multiselect' || field.type === 'tags' || field.type === 'checkbox-group') {
    return 'in';
  }
  if (
    field.type === 'daterange'
    || field.type === 'dateTimeRange'
    || field.type === 'timeRange'
    || field.type === 'digitRange'
  ) {
    return 'between';
  }
  if (
    field.type === 'number'
    || field.type === 'currency'
    || field.type === 'money'
    || field.type === 'percent'
    || field.type === 'rate'
    || field.type === 'rating'
    || field.type === 'slider'
    || field.type === 'date'
    || field.type === 'datetime'
    || field.type === 'time'
  ) {
    return 'eq';
  }
  return 'contains';
}

function isRangeFieldType(type: FieldDefinition['type'] | undefined): boolean {
  return type === 'daterange' || type === 'dateTimeRange' || type === 'timeRange' || type === 'digitRange';
}

function isNumericFieldType(type: FieldDefinition['type'] | undefined): boolean {
  return type === 'number' || type === 'currency' || type === 'money' || type === 'percent' || type === 'rate' || type === 'rating' || type === 'slider';
}

function isEditableOperatorForField(field: FieldDefinition | undefined, operator: CrudOperator): boolean {
  if (!field) return operator === 'contains';
  const defaultOp = defaultFilterOperatorForField(field);
  if (isRangeFieldType(field.type)) {
    return operator === 'between' || operator === 'gte' || operator === 'lte';
  }
  return operator === defaultOp;
}

function serializeFilterValue(field: FieldDefinition | undefined, filter: Extract<Filter, { field: string }>): string | undefined {
  if (isRangeFieldType(field?.type)) {
    if (field?.type === 'digitRange') {
      if (filter.operator === 'between' && Array.isArray(filter.value)) {
        return JSON.stringify([filter.value[0] ?? null, filter.value[1] ?? null]);
      }
      if (filter.operator === 'gte') return JSON.stringify([filter.value ?? null, null]);
      if (filter.operator === 'lte') return JSON.stringify([null, filter.value ?? null]);
      return undefined;
    }
    if (filter.operator === 'between' && Array.isArray(filter.value)) {
      return JSON.stringify({ start: String(filter.value[0] ?? ''), end: String(filter.value[1] ?? '') });
    }
    if (filter.operator === 'gte') return JSON.stringify({ start: String(filter.value ?? ''), end: '' });
    if (filter.operator === 'lte') return JSON.stringify({ start: '', end: String(filter.value ?? '') });
    return undefined;
  }
  if (filter.operator === 'in' && Array.isArray(filter.value)) {
    return JSON.stringify(filter.value);
  }
  if (typeof filter.value === 'string' || typeof filter.value === 'number' || typeof filter.value === 'boolean') {
    return String(filter.value);
  }
  return undefined;
}

function buildFilterFromInput(
  field: FieldDefinition | undefined,
  fieldKey: string,
  rawValue: string,
  explicitOperator?: CrudOperator,
): Filter | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;
  const op = explicitOperator ?? defaultFilterOperatorForField(field);
  if (isRangeFieldType(field?.type) && !explicitOperator) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const start = parsed[0] ?? null;
        const end = parsed[1] ?? null;
        if (start !== null && start !== '' && end !== null && end !== '') {
          return { field: fieldKey, operator: 'between', value: [start, end] };
        }
        if (start !== null && start !== '') return { field: fieldKey, operator: 'gte', value: start };
        if (end !== null && end !== '') return { field: fieldKey, operator: 'lte', value: end };
        return null;
      }
      if (parsed && typeof parsed === 'object') {
        const rangeObj = parsed as { start?: string; end?: string };
        const start = rangeObj.start?.trim() ?? '';
        const end = rangeObj.end?.trim() ?? '';
        if (start && end) return { field: fieldKey, operator: 'between', value: [start, end] };
        if (start) return { field: fieldKey, operator: 'gte', value: start };
        if (end) return { field: fieldKey, operator: 'lte', value: end };
        return null;
      }
    } catch {
      // Fallback to raw scalar comparison below
    }
  }
  if (op === 'in') {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.length > 0 ? { field: fieldKey, operator: 'in', value: parsed } : null;
      }
    } catch {
      const items = trimmed.split(',').map((s) => s.trim()).filter(Boolean);
      return items.length > 0 ? { field: fieldKey, operator: 'in', value: items } : null;
    }
  }
  if (field?.type === 'boolean') {
    if (trimmed === 'true') return { field: fieldKey, operator: op, value: true };
    if (trimmed === 'false') return { field: fieldKey, operator: op, value: false };
  }
  if (isNumericFieldType(field?.type)) {
    const num = Number(trimmed);
    if (Number.isFinite(num)) return { field: fieldKey, operator: op, value: num };
  }
  return { field: fieldKey, operator: op, value: trimmed };
}

function editableValues(filters: Filter[], fields: FieldDefinition[]): Record<string, string> {
  const fieldByKey = new Map(fields.filter(field => field.filterable).map(field => [field.key, field]));
  const counts = new Map<string, number>();
  const values: Record<string, string> = {};
  for (const filter of filters) {
    if (!('field' in filter) || !fieldByKey.has(filter.field)) continue;
    const field = fieldByKey.get(filter.field);
    if (!isEditableOperatorForField(field, filter.operator)) continue;
    if (serializeFilterValue(field, filter) !== undefined) {
      counts.set(filter.field, (counts.get(filter.field) ?? 0) + 1);
    }
  }
  for (const filter of filters) {
    if (!('field' in filter) || counts.get(filter.field) !== 1) continue;
    const field = fieldByKey.get(filter.field);
    if (!isEditableOperatorForField(field, filter.operator)) continue;
    const serialized = serializeFilterValue(field, filter);
    if (serialized !== undefined) {
      values[filter.field] = serialized;
    }
  }
  return values;
}

function initialFiltersFromFields(fields: readonly FieldDefinition[]): Filter[] {
  const result: Filter[] = [];
  for (const field of fields) {
    const initial = (field as AutoTableColumnField).initialValue;
    if (field.filterable && initial !== undefined && initial !== null && initial !== '') {
      const str = typeof initial === 'string' ? initial : JSON.stringify(initial);
      const built = buildFilterFromInput(field, field.key, str);
      if (built) result.push(built);
    }
  }
  return result;
}

export function createListState(options: ListStateOptions) {
  const url: URLState = untrack(() => options.syncWithLocation()) ? options.initialURLState : {};
  const initialListState = options.initialListState
    ? cloneListStateSnapshot(options.initialListState)
    : undefined;
  const initialView = options.initialViewState;
  const initialPagination = initialListState?.pagination ?? initialView?.pagination;
  let pagination = $state<Pagination>(untrack(() => options.externalPagination() ?? definedOptions({
    ...initialPagination,
    current: url.page ?? initialPagination?.current ?? 1,
    pageSize: url.pageSize ?? initialPagination?.pageSize ?? options.defaultPageSize(),
  })));
  let sorters = $state<Sort[]>(untrack(() => {
    const defaultSort = options.defaultSort();
    return options.externalSorters() ?? (url.sortField
      ? [{ field: url.sortField, order: url.sortOrder ?? 'asc' }]
      : initialListState?.sorters ?? initialView?.sorters ?? (defaultSort ? [defaultSort] : []));
  }));
  const defaultInitialFilters = untrack(() => initialFiltersFromFields(options.fields()));
  let filters = $state<Filter[]>(url.filters ?? initialListState?.filters ?? initialView?.filters ?? defaultInitialFilters);
  let filterValues = $state(untrack(() => editableValues(filters, options.fields())));
  let searchText = $state(url.search ?? initialListState?.search ?? initialView?.search ?? '');
  let appliedSearchText = $state(untrack(() => searchText));
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  let lastNotifiedState = untrack(() => JSON.stringify(captureState()));

  const searchableFields = $derived(options.fields().filter(field => field.searchable));
  const filterableFields = $derived(options.fields().filter(field => field.filterable));
  const activeFilterItems = $derived.by(() => {
    const labels = new Map(options.fields().map(field => [field.key, field.label]));
    return filters.map((filter, index) => ({
      index,
      label: 'field' in filter
        ? `${labels.get(filter.field) ?? filter.field}: ${String(filter.value)}`
        : filter.operator,
    }));
  });
  const activeFilters = $derived.by(() => {
    const result: Filter[] = [...filters];
    if (appliedSearchText.trim() && searchableFields.length > 0) {
      const first = searchableFields[0];
      if (searchableFields.length === 1 && first) {
        result.push({ field: first.key, operator: 'contains', value: appliedSearchText });
      } else {
        result.push({
          operator: 'or',
          value: searchableFields.map(field => ({
            field: field.key, operator: 'contains', value: appliedSearchText,
          })),
        });
      }
    }
    return result;
  });
  const queryPagination = $derived<Pagination>(definedOptions({
    current: pagination.current, pageSize: pagination.pageSize, mode: pagination.mode,
  }));
  const querySorters = $derived(sorters.map(sorter => ({ field: sorter.field, order: sorter.order })));
  const queryFilters = $derived(activeFilters.map(cloneListFilter));

  $effect(() => {
    const external = options.externalPagination();
    if (external) pagination = external;
  });
  $effect(() => {
    const external = options.externalSorters();
    if (external) sorters = external;
  });
  $effect(() => {
    if (!options.syncWithLocation()) return;
    options.writeURLState({
      page: pagination.current,
      pageSize: pagination.pageSize,
      sortField: sorters[0]?.field,
      sortOrder: sorters[0]?.order,
      search: appliedSearchText || undefined,
      filters,
    });
  });
  $effect(() => {
    const snapshot = captureState();
    const serialized = JSON.stringify(snapshot);
    if (serialized === lastNotifiedState) return;
    lastNotifiedState = serialized;
    untrack(() => options.onStateChange?.(snapshot));
  });
  $effect(() => cancelSearch);

  function cancelSearch(): void {
    if (searchTimer !== undefined) clearTimeout(searchTimer);
    searchTimer = undefined;
  }

  function scheduleSearch(value: string): void {
    options.onDirty();
    searchText = value;
    cancelSearch();
    const delay = Math.max(0, options.searchDebounceMs?.() ?? 300);
    searchTimer = setTimeout(() => {
      appliedSearchText = searchText;
      options.onDirty();
      pagination = { ...pagination, current: 1 };
      searchTimer = undefined;
    }, delay);
  }

  function flushSearch(): void {
    if (searchTimer === undefined) return;
    cancelSearch();
    appliedSearchText = searchText;
  }

  function commitSearch(value?: string): void {
    cancelSearch();
    if (value !== undefined) searchText = value;
    appliedSearchText = searchText;
    options.onDirty();
    pagination = { ...pagination, current: 1 };
  }

  function clearSearch(): void {
    searchText = '';
    appliedSearchText = '';
    pagination = { ...pagination, current: 1 };
  }

  function clearFilters(): void {
    options.onDirty();
    cancelSearch();
    clearSearch();
    filters = [];
    filterValues = {};
  }

  function setFilterValue(fieldKey: string, value: string, operator?: CrudOperator): void {
    options.onDirty();
    const fieldDef = options.fields().find((candidate) => candidate.key === fieldKey);
    const nextFilter = buildFilterFromInput(fieldDef, fieldKey, value, operator);
    const matchTarget = (filter: Filter): boolean => {
      if (!('field' in filter) || filter.field !== fieldKey) return false;
      if (operator) return filter.operator === operator;
      return isEditableOperatorForField(fieldDef, filter.operator);
    };
    let replaced = false;
    filters = filters.flatMap(filter => {
      if (!matchTarget(filter)) return [filter];
      if (!nextFilter || replaced) return [];
      replaced = true;
      return [nextFilter];
    });
    if (nextFilter && !replaced) filters = [...filters, nextFilter];
    filterValues[fieldKey] = value;
    pagination = { ...pagination, current: 1 };
  }

  function removeActiveFilter(index: number): void {
    options.onDirty();
    const filter = filters[index];
    if (!filter) return;
    const nextFilters = filters.filter((_, filterIndex) => filterIndex !== index);
    filters = nextFilters;
    if ('field' in filter) {
      const fieldDef = options.fields().find((candidate) => candidate.key === filter.field);
      if (isEditableOperatorForField(fieldDef, filter.operator)) {
        const remaining = nextFilters.filter((candidate): candidate is Extract<Filter, { field: string }> => (
          'field' in candidate && candidate.field === filter.field
          && isEditableOperatorForField(fieldDef, candidate.operator)
          && serializeFilterValue(fieldDef, candidate) !== undefined
        ));
        const first = remaining[0];
        filterValues[filter.field] = remaining.length === 1 && first
          ? (serializeFilterValue(fieldDef, first) ?? '')
          : '';
      }
    }
    pagination = { ...pagination, current: 1 };
  }

  function captureState(): ListStateSnapshot {
    return {
      search: appliedSearchText,
      filters: filters.map(cloneListFilter),
      sorters: sorters.map(sorter => ({ ...sorter })),
      pagination: definedOptions({
        current: pagination.current ?? 1,
        pageSize: pagination.pageSize ?? options.defaultPageSize(),
        mode: pagination.mode,
      }),
    };
  }

  function applyState(state: ListStateSnapshot): void {
    cancelSearch();
    const snapshot = cloneListStateSnapshot(state);
    const controlledPagination = options.externalPagination();
    const controlledSorters = options.externalSorters();
    searchText = snapshot.search;
    appliedSearchText = snapshot.search;
    filters = snapshot.filters;
    filterValues = editableValues(snapshot.filters, options.fields());
    pagination = controlledPagination ?? { ...pagination, ...snapshot.pagination };
    sorters = controlledSorters ?? snapshot.sorters;
  }

  function resetToDefaults(): void {
    cancelSearch();
    searchText = '';
    appliedSearchText = '';
    filters = [];
    filterValues = {};
    if (!options.externalPagination()) pagination = { current: 1, pageSize: options.defaultPageSize() };
    if (!options.externalSorters()) {
      const defaultSort = options.defaultSort();
      sorters = defaultSort ? [{ ...defaultSort }] : [];
    }
  }

  return {
    get pagination() { return pagination; },
    set pagination(value: Pagination) { pagination = value; },
    get sorters() { return sorters; },
    set sorters(value: Sort[]) { sorters = value; },
    get searchText() { return searchText; },
    get appliedSearchText() { return appliedSearchText; },
    get filterValues() { return filterValues; },
    get searchableFields() { return searchableFields; },
    get filterableFields() { return filterableFields; },
    get activeFilterCount() { return filters.length; },
    get activeFilterItems() { return activeFilterItems; },
    get activeFilters() { return activeFilters; },
    get queryPagination() { return queryPagination; },
    get querySorters() { return querySorters; },
    get queryFilters() { return queryFilters; },
    scheduleSearch, flushSearch, commitSearch, cancelSearch, clearSearch, clearFilters, setFilterValue, removeActiveFilter,
    captureState, applyState, resetToDefaults,
  };
}
