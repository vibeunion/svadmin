import { definedOptions } from '@svadmin/core/options';
import {
  FILTER_COLLECTION_LIMIT,
  isFilterCollectionValue,
  isCollectionFilterOperator,
  filterOperatorsForField,
} from '@svadmin/core/filter-values';
import type { ResourceDefinition, Filter, CrudOperator } from '@svadmin/core';
import { error } from '@sveltejs/kit';

export interface ListRequestState {
  page: number;
  pageSize: number;
  sort?: string;
  order: 'asc' | 'desc';
  search?: string;
}

export function listRequestState(url: URL, resource: ResourceDefinition): ListRequestState {
  const requestedPage = Number(url.searchParams.get('page'));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const configuredPageSize = resource.pageSize ?? 10;
  const pageSize = Number.isSafeInteger(configuredPageSize) && configuredPageSize > 0
    ? configuredPageSize
    : 10;
  const requestedSort = url.searchParams.get('sort') ?? undefined;
  const sortableField = requestedSort
    ? resource.fields.find((field) => field.key === requestedSort && field.sortable !== false)
    : undefined;
  const sort = sortableField?.key ?? resource.defaultSort?.field;
  const requestedOrder = url.searchParams.get('order');
  const order: 'asc' | 'desc' = sortableField
    ? requestedOrder === 'asc' || requestedOrder === 'desc' ? requestedOrder : 'asc'
    : resource.defaultSort?.order ?? 'asc';
  return definedOptions({ page, pageSize, sort, order, search: url.searchParams.get('q') ?? undefined });
}

export function listRequestFilterValues(resource: ResourceDefinition, url: URL): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of resource.fields) {
    const raw =
      url.searchParams.get(`filter_${field.key}`) ??
      (field.key !== 'q' && field.key !== 'sort' && field.key !== 'order' && field.key !== 'page'
        ? url.searchParams.get(field.key)
        : null);
    if (raw != null && raw.trim() !== '') {
      values[field.key] = raw.trim();
    }
  }
  return values;
}

function invalidStructuredFilters(): never {
  throw error(400, 'Invalid structured filter query.');
}

function parseStructuredFilters(resource: ResourceDefinition, url: URL): Filter[] {
  const structuredKeys = [...url.searchParams.keys()].filter((key) => key.startsWith('filters['));
  const entryPattern = /^filters\[([0-9]+(?:\.value\.[0-9]+)*)\]\[(field|operator|value|values\.(?:0|[1-9]\d*))\]$/;
  if (structuredKeys.some((key) => !entryPattern.test(key))) invalidStructuredFilters();
  const entries = [...url.searchParams.entries()]
    .map(([key, value]) => {
      const match = entryPattern.exec(key);
      return match ? { path: match[1], property: match[2], value } : undefined;
    })
    .filter((entry): entry is { path: string; property: string; value: string } => entry !== undefined);
  if (entries.length === 0) return [];
  if (entries.length > 300) invalidStructuredFilters();

  type Node = { field?: string; operator?: string; value?: string; values?: string[]; children?: Node[] };
  const roots: Node[] = [];
  const seen = new Set<string>();
  let textLength = 0;
  for (const entry of entries) {
    textLength += entry.path.length + entry.property.length + entry.value.length;
    if (textLength > 64_000 || entry.path.length > 400) invalidStructuredFilters();
    const entryKey = `${entry.path}:${entry.property}`;
    if (seen.has(entryKey)) invalidStructuredFilters();
    seen.add(entryKey);
    const parts = entry.path.split('.value.');
    if (parts.length > 33 || parts.some((part) => !/^(0|[1-9]\d*)$/.test(part))) invalidStructuredFilters();
    const segments = parts.map(Number);
    const rootIndex = segments.shift();
    if (rootIndex === undefined || !Number.isSafeInteger(rootIndex) || rootIndex < 0 || rootIndex > 1000) invalidStructuredFilters();
    let node = roots[rootIndex];
    if (!node) {
      node = {};
      roots[rootIndex] = node;
    }
    for (const childIndex of segments) {
      if (!Number.isSafeInteger(childIndex) || childIndex < 0 || childIndex > 1000) invalidStructuredFilters();
      node.children ??= [];
      node = node.children[childIndex] ??= {};
    }
    if (entry.property.startsWith('values.')) {
      const index = Number(entry.property.slice('values.'.length));
      if (!Number.isSafeInteger(index) || index >= FILTER_COLLECTION_LIMIT) invalidStructuredFilters();
      (node.values ??= [])[index] = entry.value;
    } else if (entry.property === 'field' || entry.property === 'operator' || entry.property === 'value') {
      node[entry.property] = entry.value;
    } else invalidStructuredFilters();
  }

  const validOperators = new Set<CrudOperator>([
    'eq', 'ne', 'lt', 'gt', 'lte', 'gte', 'contains', 'ncontains',
    'startswith', 'endswith', 'in', 'nin', 'null', 'nnull', 'between', 'nbetween',
  ]);
  let visited = 0;
  function compileList(nodes: Node[], depth: number): Filter[] {
    // 数组迭代方法会跳过空洞，显式逐索引拒绝稀疏路径。
    const filters: Filter[] = [];
    for (let index = 0; index < nodes.length; index++) {
      const node = nodes[index];
      if (!node) invalidStructuredFilters();
      filters.push(compile(node, depth));
    }
    return filters;
  }
  function compile(node: Node, depth: number): Filter {
    if (++visited > 1000 || depth > 32) invalidStructuredFilters();
    const operator = node.operator;
    if (operator === 'and' || operator === 'or') {
      if (node.field !== undefined || node.value !== undefined || node.values !== undefined) invalidStructuredFilters();
      const children = node.children ?? [];
      return { operator, value: compileList(children, depth + 1) };
    }
    if (node.children !== undefined || !node.field || !operator || !validOperators.has(operator as CrudOperator)) {
      invalidStructuredFilters();
    }
    const field = resource.fields.find((candidate) => candidate.key === node.field);
    if (!field || field.filterable === false) invalidStructuredFilters();
    if (isCollectionFilterOperator(operator)) {
      if (node.value !== undefined || !node.values) invalidStructuredFilters();
      const values: unknown[] = [];
      for (let index = 0; index < node.values.length; index++) {
        const raw = node.values[index];
        if (raw === undefined) invalidStructuredFilters();
        if (['number', 'currency', 'percent', 'rating', 'rate'].includes(field.type)) {
          if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)) invalidStructuredFilters();
          values.push(Number(raw));
        } else if (field.type === 'boolean') {
          if (raw !== 'true' && raw !== 'false') invalidStructuredFilters();
          values.push(raw === 'true');
        } else if (field.type === 'select') {
          // 集合枚举使用 JSON 标量令牌，数值 2 与字符串 "2" 不再碰撞。
          try { values.push(JSON.parse(raw)); } catch { invalidStructuredFilters(); }
        } else values.push(raw);
      }
      if (!isFilterCollectionValue(field, operator, values)) invalidStructuredFilters();
      return { field: node.field, operator: operator as CrudOperator, value: values };
    }
    if (node.values !== undefined || !filterOperatorsForField(field).includes(operator as CrudOperator)) invalidStructuredFilters();
    if (operator === 'null' || operator === 'nnull') {
      if (node.value !== undefined) invalidStructuredFilters();
      return { field: node.field, operator, value: null };
    }
    if (node.value === undefined) invalidStructuredFilters();
    {
      if ((field.type === 'boolean' && !['eq', 'ne'].includes(operator))
        || (['in', 'nin', 'between', 'nbetween'].includes(operator))) invalidStructuredFilters();
      const raw = node.value;
      if (['number', 'currency', 'percent', 'rating', 'rate'].includes(field.type)) {
        if (!['eq', 'ne', 'lt', 'gt', 'lte', 'gte'].includes(operator)) invalidStructuredFilters();
        if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)) invalidStructuredFilters();
        const value = Number(raw);
        if (!Number.isFinite(value)) invalidStructuredFilters();
        return { field: node.field, operator: operator as CrudOperator, value };
      }
      if (field.type === 'boolean') {
        if (raw !== 'true' && raw !== 'false') invalidStructuredFilters();
        return { field: node.field, operator: operator as CrudOperator, value: raw === 'true' };
      }
      if (field.type === 'select') {
        const matches = field.options?.filter((option) => String(option.value) === raw && !option.disabled) ?? [];
        const match = matches[0];
        if (!['eq', 'ne'].includes(operator) || matches.length !== 1 || !match) return invalidStructuredFilters();
        return { field: node.field, operator: operator as CrudOperator, value: match.value };
      }
      return { field: node.field, operator: operator as CrudOperator, value: raw };
    }
  }

  return compileList(roots, 0);
}

export function listRequestFilters(resource: ResourceDefinition, url: URL): Filter[] {
  const filters: Filter[] = [];
  const search = url.searchParams.get('q') ?? undefined;
  if (search) {
    const searchFilters: Filter[] = resource.fields
      .filter((field) => field.searchable)
      .map((field) => ({
        field: field.key,
        operator: 'contains',
        value: search,
      }));
    if (searchFilters.length === 1) {
      filters.push(...searchFilters);
    } else if (searchFilters.length > 1) {
      filters.push({ operator: 'or', value: searchFilters });
    }
  }

  for (const field of resource.fields) {
    const rawVal =
      url.searchParams.get(`filter_${field.key}`) ??
      (field.key !== 'q' && field.key !== 'sort' && field.key !== 'order' && field.key !== 'page'
        ? url.searchParams.get(field.key)
        : null);
    if (rawVal != null && rawVal.trim() !== '') {
      filters.push({
        field: field.key,
        operator: 'eq',
        value: field.type === 'number' && !Number.isNaN(Number(rawVal)) ? Number(rawVal) : rawVal,
      });
    }
  }

  const structured = parseStructuredFilters(resource, url);
  return structured.length > 0 ? structured : filters;
}
