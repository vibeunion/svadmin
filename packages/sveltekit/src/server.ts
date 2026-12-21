import { definedOptions } from '@svadmin/core/options';
import type { DataProvider, Filter, ResourceDefinition, Sort } from '@svadmin/core';
import { fail, type ActionFailure } from '@sveltejs/kit';

export interface ResourceListLoaderOptions {
  defaultPageSize?: number;
  maxPageSize?: number;
}

export interface ResourceListPageData {
  resourceName: string;
  resource: ResourceDefinition;
  records: Record<string, unknown>[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sort?: string;
  order?: 'asc' | 'desc';
  search?: string;
}

export interface ResourceDetailPageData {
  resourceName: string;
  resource: ResourceDefinition;
  id: string;
  record: Record<string, unknown>;
}

export interface ResourceActionSuccess {
  success: true;
  action: 'create' | 'update' | 'delete';
  data: Record<string, unknown>;
}

export interface ResourceActionErrorPayload {
  success: false;
  action: 'create' | 'update' | 'delete';
  error: string;
  code?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, unknown>;
}

export interface ResourceFormActionsOptions {
  /** Validate only fields present in `FormData` on `update` (default `true`); set `false` for full validation. */
  partialUpdate?: boolean;
}

export type ResourceActionResult =
  | ResourceActionSuccess
  | ActionFailure<ResourceActionErrorPayload>;

const RESERVED_LIST_PARAMS = new Set(['page', 'pageSize', 'perPage', 'sort', 'order', 'q', 'search']);

function parsePositiveInt(raw: string | null, fallback: number, max?: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return max !== undefined ? Math.min(parsed, max) : parsed;
}

/**
 * 创建面向 SvelteKit `+page.server.ts` / `+page.ts` 的通用列表 `load` 辅助函数，
 * 将 URL 查询参数映射为 `@svadmin/core` `DataProvider.getList` 调用。
 */
export function createResourceListLoader(
  dataProvider: DataProvider,
  resource: ResourceDefinition,
  options: ResourceListLoaderOptions = {},
) {
  const defaultPageSize = options.defaultPageSize ?? 20;
  const maxPageSize = options.maxPageSize ?? 100;

  return async ({ url }: { url: URL }): Promise<ResourceListPageData> => {
    const page = parsePositiveInt(url.searchParams.get('page'), 1);
    const pageSize = parsePositiveInt(
      url.searchParams.get('pageSize') ?? url.searchParams.get('perPage'),
      defaultPageSize,
      maxPageSize,
    );
    const sort = url.searchParams.get('sort')?.trim() || undefined;
    const rawOrder = url.searchParams.get('order')?.trim().toLowerCase();
    const order: 'asc' | 'desc' | undefined = rawOrder === 'desc' ? 'desc' : sort ? 'asc' : undefined;
    const search = (url.searchParams.get('q') ?? url.searchParams.get('search') ?? '').trim() || undefined;

    const sorters: Sort[] = sort && order ? [{ field: sort, order }] : [];
    const filters: Filter[] = [];
    if (search) {
      filters.push({ field: 'q', operator: 'contains', value: search });
    }
    const allowedFieldKeys = new Set(resource.fields.map((f) => f.key));
    for (const [key, value] of url.searchParams.entries()) {
      if (RESERVED_LIST_PARAMS.has(key) || !value || !allowedFieldKeys.has(key)) continue;
      filters.push({ field: key, operator: 'eq', value });
    }

    const result = await dataProvider.getList({
      resource: resource.name,
      pagination: { current: page, pageSize },
      ...(sorters.length > 0 ? { sorters } : {}),
      ...(filters.length > 0 ? { filters } : {}),
    });

    const records = Array.isArray(result.data)
      ? (result.data as Record<string, unknown>[])
      : [];
    const total = typeof result.total === 'number' ? result.total : records.length;

    return definedOptions({
      resourceName: resource.name,
      resource,
      records,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      sort,
      order,
      search,
    });
  };
}

/**
 * 创建面向 SvelteKit `[id]/+page.server.ts` 的详情 `load` 辅助函数。
 */
export function createResourceDetailLoader(
  dataProvider: DataProvider,
  resource: ResourceDefinition,
) {
  return async ({ params }: { params: { id: string } }): Promise<ResourceDetailPageData> => {
    const res = await dataProvider.getOne({
      resource: resource.name,
      id: params.id,
    });
    return {
      resourceName: resource.name,
      resource,
      id: params.id,
      record: (res.data ?? {}) as Record<string, unknown>,
    };
  };
}

function coerceFieldValue(
  field: ResourceDefinition['fields'][number],
  entries: FormDataEntryValue[],
): unknown {
  const first = entries[0];
  if (field.type === 'boolean') {
    if (entries.length === 0) return false;
    const raw = String(first).toLowerCase();
    return raw === 'true' || raw === '1' || raw === 'on' || raw === 'yes';
  }
  if (field.type === 'tags' || field.type === 'images') {
    const values = entries
      .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
      .filter(Boolean);
    if (values.length === 1 && values[0]?.includes(',')) {
      return values[0].split(',').map((item) => item.trim()).filter(Boolean);
    }
    return values;
  }
  if (typeof first !== 'string') return first;
  const trimmed = first.trim();
  if (field.type === 'number' || field.type === 'currency' || field.type === 'percent') {
    if (trimmed === '') return undefined;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : NaN;
  }
  if (field.type === 'json') {
    if (trimmed === '') return undefined;
    try {
      return JSON.parse(trimmed) as unknown;
    } catch {
      return trimmed;
    }
  }
  return first;
}

function parseFormDataValues(
  formData: FormData,
  resource: ResourceDefinition,
): { values: Record<string, unknown>; fieldErrors: Record<string, string> } {
  const values: Record<string, unknown> = {};
  const fieldErrors: Record<string, string> = {};
  const pk = resource.primaryKey ?? 'id';

  for (const field of resource.fields) {
    if (field.key === pk && !formData.has(field.key)) continue;
    const rawEntries = formData.getAll(field.key);
    if (rawEntries.length === 0 && field.type !== 'boolean') continue;
    const coerced = coerceFieldValue(field, rawEntries);
    if (typeof coerced === 'number' && Number.isNaN(coerced)) {
      fieldErrors[field.key] = `${field.label || field.key} must be a valid number`;
      continue;
    }
    if (coerced !== undefined) {
      values[field.key] = coerced;
    }
  }

  return { values, fieldErrors };
}

function validateRequiredFields(
  values: Record<string, unknown>,
  resource: ResourceDefinition,
  fieldErrors: Record<string, string>,
  options: { partial?: boolean; formData?: FormData } = {},
): void {
  const pk = resource.primaryKey ?? 'id';
  for (const field of resource.fields) {
    if (!field.required || field.key === pk || field.showInForm === false) continue;
    if (options.partial && options.formData && !options.formData.has(field.key)) continue;
    const val = values[field.key];
    const missing = val === undefined
      || val === null
      || (typeof val === 'string' && val.trim() === '')
      || (Array.isArray(val) && val.length === 0);
    if (missing && !fieldErrors[field.key]) {
      fieldErrors[field.key] = `${field.label || field.key} is required`;
    }
  }
}

function normalizeProviderFieldErrors(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const normalized: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof val === 'string' && val.trim()) {
      normalized[key] = val;
    } else if (Array.isArray(val)) {
      const first = val.find((item): item is string => typeof item === 'string' && item.trim().length > 0);
      if (first) normalized[key] = first;
    }
  }
  return Object.keys(normalized).length > 0 ? normalized : undefined;
}

function toActionFailure(
  action: 'create' | 'update' | 'delete',
  error: unknown,
  values?: Record<string, unknown>,
): ActionFailure<ResourceActionErrorPayload> {
  const errObj = typeof error === 'object' && error !== null ? (error as Record<string, unknown>) : undefined;
  const fieldErrors = normalizeProviderFieldErrors(errObj?.['errors'] ?? errObj?.['fieldErrors']);
  const rawStatus = typeof errObj?.['statusCode'] === 'number'
    ? errObj['statusCode']
    : (typeof errObj?.['status'] === 'number' ? errObj['status'] : undefined);
  const status = typeof rawStatus === 'number' && rawStatus >= 400 && rawStatus <= 599
    ? rawStatus
    : (fieldErrors ? 422 : 500);
  const rawCode = typeof errObj?.['code'] === 'string'
    ? errObj['code']
    : (typeof errObj?.['tag'] === 'string' ? errObj['tag'] : undefined);
  const message = error instanceof Error
    ? error.message
    : (typeof error === 'string' && error.trim() ? error : 'Request failed');

  return fail(
    status,
    definedOptions({
      success: false as const,
      action,
      error: message,
      code: rawCode,
      fieldErrors,
      values,
    }),
  );
}

/**
 * 创建面向 SvelteKit `+page.server.ts` 的 Form Actions（`create` / `update` / `delete`），
 * 自动解析 `FormData`、校验必填字段与数值类型，并通过 `DataProvider` 执行变更。
 */
export function createResourceFormActions(
  dataProvider: DataProvider,
  resource: ResourceDefinition,
  options: ResourceFormActionsOptions = {},
) {
  const pk = resource.primaryKey ?? 'id';
  const partialUpdate = options.partialUpdate !== false;

  return {
    create: async ({ request }: { request: Request }): Promise<ResourceActionResult> => {
      if (resource.canCreate === false) {
        return fail(403, {
          success: false,
          action: 'create',
          error: `Create is disabled for resource "${resource.name}"`,
        });
      }
      const formData = await request.formData();
      const { values, fieldErrors } = parseFormDataValues(formData, resource);
      validateRequiredFields(values, resource, fieldErrors);
      if (Object.keys(fieldErrors).length > 0) {
        return fail(422, {
          success: false,
          action: 'create',
          error: 'Validation failed',
          fieldErrors,
          values,
        });
      }
      try {
        const res = await dataProvider.create({
          resource: resource.name,
          variables: values,
        });
        return {
          success: true,
          action: 'create',
          data: (res.data ?? {}) as Record<string, unknown>,
        };
      } catch (error) {
        return toActionFailure('create', error, values);
      }
    },
    update: async ({
      request,
      params,
    }: {
      request: Request;
      params?: { id?: string };
    }): Promise<ResourceActionResult> => {
      if (resource.canEdit === false) {
        return fail(403, {
          success: false,
          action: 'update',
          error: `Update is disabled for resource "${resource.name}"`,
        });
      }
      const formData = await request.formData();
      const rawId = params?.id ?? formData.get(pk);
      const id = typeof rawId === 'string' ? rawId.trim() : '';
      if (!id) {
        return fail(400, {
          success: false,
          action: 'update',
          error: `Missing record "${pk}" for update`,
        });
      }
      const { values, fieldErrors } = parseFormDataValues(formData, resource);
      Reflect.deleteProperty(values, pk);
      validateRequiredFields(values, resource, fieldErrors, {
        partial: partialUpdate,
        formData,
      });
      if (Object.keys(fieldErrors).length > 0) {
        return fail(422, {
          success: false,
          action: 'update',
          error: 'Validation failed',
          fieldErrors,
          values,
        });
      }
      try {
        const res = await dataProvider.update({
          resource: resource.name,
          id,
          variables: values,
        });
        return {
          success: true,
          action: 'update',
          data: (res.data ?? {}) as Record<string, unknown>,
        };
      } catch (error) {
        return toActionFailure('update', error, values);
      }
    },
    delete: async ({
      request,
      params,
    }: {
      request: Request;
      params?: { id?: string };
    }): Promise<ResourceActionResult> => {
      if (resource.canDelete === false) {
        return fail(403, {
          success: false,
          action: 'delete',
          error: `Delete is disabled for resource "${resource.name}"`,
        });
      }
      const formData = await request.formData();
      const rawId = params?.id ?? formData.get(pk);
      const id = typeof rawId === 'string' ? rawId.trim() : '';
      if (!id) {
        return fail(400, {
          success: false,
          action: 'delete',
          error: `Missing record "${pk}" for delete`,
        });
      }
      try {
        const res = await dataProvider.deleteOne({
          resource: resource.name,
          id,
        });
        return {
          success: true,
          action: 'delete',
          data: (res.data ?? { [pk]: id }) as Record<string, unknown>,
        };
      } catch (error) {
        return toActionFailure('delete', error);
      }
    },
  };
}

export {
  createLlmsTxtHandler,
  createModelContextManifestHandler,
  svadminAgentDiscoveryVitePlugin,
  type AgentDiscoveryRequestContext,
  type SvadminDynamicDiscoveryResolver,
  type SvadminViteDiscoveryPlugin,
} from './agent-discovery';
export {
  buildSvelteKitZeroFoucScript,
  buildSvelteKitZeroFoucScript as buildZeroFoucThemeScript,
  createZeroFoucThemeHandle,
  injectSvelteKitZeroFoucHtml,
  type SvelteKitZeroFoucOptions,
} from './zero-fouc-handle';
