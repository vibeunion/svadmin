/**
 * SvelteKit 3 类型安全 Remote Functions 适配器（`query` / `query.batch` / `command` / `form`）。
 *
 * - 直接从 `@svadmin/core` `ResourceDefinition` 派生 Standard Schema V1（zero extra schema deps）；
 * - 表单模式自动将布尔字段收敛为 `boolean | undefined`（默认 `false`），满足 SvelteKit 3 `HasNonOptionalBoolean` 编译期约束；
 * - 内置 `event.locals.svadmin.session` RBAC 授权守卫与 `getManyBatch` N+1 消除器；
 * - 提供 `createRemoteDataProvider`，让视图层零裸 `fetch()` 调用 SvelteKit 3 Remote Functions 与单飞刷新。
 */
import { HttpError } from '@svadmin/core/contracts';
import type {
  BaseRecord,
  DataProvider,
  Filter,
  GetListParams,
  GetListResult,
  ResourceDefinition,
  Sort,
} from '@svadmin/core/types';
import type { AdminSsrSession, SvelteKitLocalsSvadmin } from './ssr';

export interface SvadminStandardIssue {
  readonly message: string;
  readonly path?: readonly (string | number)[];
}

export interface SvadminStandardSchema<Input = unknown, Output = Input> {
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: 'svadmin';
    readonly validate: (
      value: unknown,
    ) => { readonly value: Output } | { readonly issues: readonly SvadminStandardIssue[] };
    readonly types?: {
      readonly input: Input;
      readonly output: Output;
    };
  };
}

export type RemoteResourceAction =
  | 'list'
  | 'getOne'
  | 'getMany'
  | 'create'
  | 'update'
  | 'updateMany'
  | 'deleteOne'
  | 'deleteMany';

export interface RemoteListQueryInput {
  readonly pagination?: {
    readonly current?: number;
    readonly pageSize?: number;
    readonly mode?: 'server' | 'client' | 'cursor' | 'off';
    readonly cursor?: string | null;
  };
  readonly sorters?: readonly Sort[];
  readonly filters?: readonly Filter[];
  readonly meta?: Record<string, unknown>;
}

export interface RemoteUpdateInput {
  readonly id: string | number;
  readonly variables: Record<string, unknown>;
  readonly meta?: Record<string, unknown>;
}

export interface RemoteUpdateManyInput {
  readonly ids: readonly (string | number)[];
  readonly variables: Record<string, unknown>;
  readonly meta?: Record<string, unknown>;
}

export interface RemoteDeleteManyInput {
  readonly ids: readonly (string | number)[];
  readonly meta?: Record<string, unknown>;
}

export interface RemoteAuthorizeContext {
  readonly action: RemoteResourceAction;
  readonly resource: string;
  readonly session: AdminSsrSession | undefined;
  readonly event: unknown;
}

export interface RemoteResourceEventLike {
  readonly locals?: {
    readonly svadmin?: Partial<SvelteKitLocalsSvadmin>;
  };
}

export interface RemoteResourceOptions {
  readonly resource: ResourceDefinition;
  readonly dataProvider: DataProvider | ((event: unknown) => DataProvider | Promise<DataProvider>);
  readonly getRequestEvent?: () => RemoteResourceEventLike | undefined;
  readonly authorize?: (context: RemoteAuthorizeContext) => boolean | Promise<boolean>;
  readonly defaultPageSize?: number;
  readonly maxPageSize?: number;
}

export interface RemoteResourceHandlers {
  readonly resourceName: string;
  readonly list: (input?: RemoteListQueryInput) => Promise<GetListResult>;
  readonly getOne: (id: string | number) => Promise<BaseRecord>;
  readonly getManyBatch: (ids: readonly (string | number)[]) => Promise<(id: string | number) => BaseRecord | undefined>;
  readonly create: (variables: Record<string, unknown>) => Promise<BaseRecord>;
  readonly update: (input: RemoteUpdateInput) => Promise<BaseRecord>;
  readonly updateMany: (input: RemoteUpdateManyInput) => Promise<BaseRecord[]>;
  readonly deleteOne: (id: string | number) => Promise<BaseRecord>;
  readonly deleteMany: (input: RemoteDeleteManyInput) => Promise<BaseRecord[]>;
}

/** 与 SvelteKit 3 `$app/server` 兼容的结构化接口，支持在 `.remote.ts` 与单元测试中零耦合注入。 */
export interface SvelteKitServerPrimitives {
  readonly query: {
    <Schema extends SvadminStandardSchema, Output>(
      schema: Schema,
      fn: (arg: unknown) => Output | Promise<Output>,
    ): unknown;
    readonly batch?: <Schema extends SvadminStandardSchema, Output>(
      schema: Schema,
      fn: (args: unknown[]) => Promise<(arg: unknown, idx: number) => Output>,
    ) => unknown;
  };
  readonly command: <Schema extends SvadminStandardSchema, Output>(
    schema: Schema,
    fn: (arg: unknown) => Output | Promise<Output>,
  ) => unknown;
  readonly form?: <Schema extends SvadminStandardSchema, Output>(
    schema: Schema,
    fn: (data: unknown, issue: unknown) => Output | Promise<Output>,
  ) => unknown;
  readonly getRequestEvent?: () => RemoteResourceEventLike | undefined;
}

export interface BoundRemoteResource<
  TList = (input?: RemoteListQueryInput) => Promise<GetListResult>,
  TGetOne = (id: string | number) => Promise<BaseRecord>,
  TGetMany = (id: string | number) => Promise<BaseRecord | undefined>,
  TCreate = (variables: Record<string, unknown>) => Promise<BaseRecord>,
  TUpdate = (input: RemoteUpdateInput) => Promise<BaseRecord>,
  TUpdateMany = (input: RemoteUpdateManyInput) => Promise<BaseRecord[]>,
  TDeleteOne = (id: string | number) => Promise<BaseRecord>,
  TDeleteMany = (input: RemoteDeleteManyInput) => Promise<BaseRecord[]>,
  TCreateForm = unknown,
  TUpdateForm = unknown,
> {
  readonly list: TList;
  readonly getOne: TGetOne;
  readonly getMany: TGetMany;
  readonly create: TCreate;
  readonly update: TUpdate;
  readonly updateMany: TUpdateMany;
  readonly deleteOne: TDeleteOne;
  readonly deleteMany: TDeleteMany;
  readonly createForm?: TCreateForm;
  readonly updateForm?: TUpdateForm;
  readonly schemas: {
    readonly list: SvadminStandardSchema<RemoteListQueryInput | undefined, RemoteListQueryInput>;
    readonly id: SvadminStandardSchema<string | number, string | number>;
    readonly create: SvadminStandardSchema<Record<string, unknown>, Record<string, unknown>>;
    readonly update: SvadminStandardSchema<RemoteUpdateInput, RemoteUpdateInput>;
    readonly createForm: SvadminStandardSchema<Record<string, unknown>, Record<string, unknown>>;
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRecordId(value: unknown): value is string | number {
  return (typeof value === 'string' && value.length > 0) || (typeof value === 'number' && Number.isFinite(value));
}

function coerceFieldForSchema(
  field: ResourceDefinition['fields'][number],
  raw: unknown,
  formMode: boolean,
): { readonly ok: true; readonly value: unknown } | { readonly ok: false; readonly message: string } {
  if (field.type === 'boolean') {
    if (raw === undefined || raw === null || raw === '') {
      return { ok: true, value: formMode ? false : undefined };
    }
    if (typeof raw === 'boolean') return { ok: true, value: raw };
    if (raw === 'true' || raw === '1' || raw === 'on') return { ok: true, value: true };
    if (raw === 'false' || raw === '0' || raw === 'off') return { ok: true, value: false };
    return { ok: false, message: `${field.label || field.key} must be a boolean` };
  }
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: undefined };
  }
  if (field.type === 'number' || field.type === 'currency' || field.type === 'percent' || field.type === 'money') {
    const num = typeof raw === 'number' ? raw : Number(String(raw).trim());
    if (!Number.isFinite(num)) {
      return { ok: false, message: `${field.label || field.key} must be a valid number` };
    }
    return { ok: true, value: num };
  }
  if (field.type === 'tags' || field.type === 'images') {
    if (Array.isArray(raw)) {
      return { ok: true, value: raw.map((item) => String(item).trim()).filter(Boolean) };
    }
    if (typeof raw === 'string') {
      return { ok: true, value: raw.split(',').map((item) => item.trim()).filter(Boolean) };
    }
    return { ok: false, message: `${field.label || field.key} must be a list` };
  }
  return { ok: true, value: raw };
}

/**
 * 基于 `ResourceDefinition` 生成零依赖 Standard Schema V1 校验器。
 * 在 `'form'` 模式下自动兼容 SvelteKit 3 复选框缺省 `undefined -> false` 规范。
 */
export function createResourceStandardSchema(
  resource: ResourceDefinition,
  mode: 'create' | 'update' | 'form' = 'create',
): SvadminStandardSchema<Record<string, unknown>, Record<string, unknown>> {
  const pk = resource.primaryKey ?? 'id';
  const formMode = mode === 'form';
  const requireFields = mode === 'create' || formMode;

  return {
    '~standard': {
      version: 1,
      vendor: 'svadmin',
      validate(value: unknown) {
        if (!isPlainRecord(value)) {
          return { issues: [{ message: `Expected object payload for ${resource.name}` }] };
        }
        const output: Record<string, unknown> = {};
        const issues: SvadminStandardIssue[] = [];

        for (const field of resource.fields) {
          const hasKey = Object.prototype.hasOwnProperty.call(value, field.key);
          const raw = value[field.key];
          if (field.key === pk && !hasKey) continue;

          if (!hasKey && field.type !== 'boolean') {
            if (requireFields && field.required) {
              issues.push({ message: `${field.label || field.key} is required`, path: [field.key] });
            }
            continue;
          }

          const coerced = coerceFieldForSchema(field, raw, formMode);
          if (!coerced.ok) {
            issues.push({ message: coerced.message, path: [field.key] });
            continue;
          }
          if (coerced.value === undefined) {
            if (requireFields && field.required) {
              issues.push({ message: `${field.label || field.key} is required`, path: [field.key] });
            }
            continue;
          }
          if (typeof field.validate === 'function') {
            const customError = field.validate(coerced.value, value);
            if (customError) {
              issues.push({ message: customError, path: [field.key] });
              continue;
            }
          }
          output[field.key] = coerced.value;
        }

        if (issues.length > 0) {
          return { issues };
        }
        return { value: output };
      },
    },
  };
}

export function createRecordIdStandardSchema(): SvadminStandardSchema<string | number, string | number> {
  return {
    '~standard': {
      version: 1,
      vendor: 'svadmin',
      validate(value: unknown) {
        if (!isRecordId(value)) {
          return { issues: [{ message: 'Expected non-empty string or finite number id' }] };
        }
        return { value };
      },
    },
  };
}

export function createListParamsStandardSchema(options: {
  readonly defaultPageSize?: number;
  readonly maxPageSize?: number;
} = {}): SvadminStandardSchema<RemoteListQueryInput | undefined, RemoteListQueryInput> {
  const defaultPageSize = options.defaultPageSize ?? 20;
  const maxPageSize = options.maxPageSize ?? 100;

  return {
    '~standard': {
      version: 1,
      vendor: 'svadmin',
      validate(value: unknown) {
        if (value === undefined || value === null) {
          return { value: { pagination: { current: 1, pageSize: defaultPageSize } } };
        }
        if (!isPlainRecord(value)) {
          return { issues: [{ message: 'Expected list query parameters object' }] };
        }
        const paginationRaw = value['pagination'];
        let pagination: RemoteListQueryInput['pagination'];
        if (isPlainRecord(paginationRaw)) {
          const current = typeof paginationRaw['current'] === 'number' && Number.isFinite(paginationRaw['current']) && paginationRaw['current'] >= 1
            ? Math.floor(paginationRaw['current'])
            : 1;
          const requestedSize = typeof paginationRaw['pageSize'] === 'number' && Number.isFinite(paginationRaw['pageSize']) && paginationRaw['pageSize'] >= 1
            ? Math.floor(paginationRaw['pageSize'])
            : defaultPageSize;
          const mode = paginationRaw['mode'];
          const cursor = paginationRaw['cursor'];
          pagination = {
            current,
            pageSize: Math.min(requestedSize, maxPageSize),
            ...(mode === 'server' || mode === 'client' || mode === 'cursor' || mode === 'off' ? { mode } : {}),
            ...(typeof cursor === 'string' || cursor === null ? { cursor } : {}),
          };
        }
        const sorters = Array.isArray(value['sorters']) ? (value['sorters'] as Sort[]) : undefined;
        const filters = Array.isArray(value['filters']) ? (value['filters'] as Filter[]) : undefined;
        const meta = isPlainRecord(value['meta']) ? value['meta'] : undefined;
        return {
          value: {
            ...(pagination !== undefined ? { pagination } : {}),
            ...(sorters !== undefined ? { sorters } : {}),
            ...(filters !== undefined ? { filters } : {}),
            ...(meta !== undefined ? { meta } : {}),
          },
        };
      },
    },
  };
}

/** 创建带会话 RBAC 授权守卫与 `getManyBatch` N+1 消除能力的 Remote 资源处理器。 */
export function createRemoteResourceHandlers(options: RemoteResourceOptions): RemoteResourceHandlers {
  const { resource } = options;
  const pk = resource.primaryKey ?? 'id';

  const resolveContext = async (action: RemoteResourceAction): Promise<DataProvider> => {
    const event = options.getRequestEvent?.();
    const session = event?.locals?.svadmin?.session;
    if (options.authorize) {
      const allowed = await options.authorize({
        action,
        resource: resource.name,
        session,
        event,
      });
      if (!allowed) {
        throw new HttpError(`Forbidden: ${action} on ${resource.name}`, 403, undefined, {
          code: 'REMOTE_FORBIDDEN',
        });
      }
    }
    return typeof options.dataProvider === 'function'
      ? await options.dataProvider(event)
      : options.dataProvider;
  };

  return {
    resourceName: resource.name,

    async list(input?: RemoteListQueryInput): Promise<GetListResult> {
      const dp = await resolveContext('list');
      const params: GetListParams = {
        resource: resource.name,
        ...(input?.pagination !== undefined ? { pagination: { ...input.pagination } } : {}),
        ...(input?.sorters !== undefined ? { sorters: [...input.sorters] } : {}),
        ...(input?.filters !== undefined ? { filters: [...input.filters] } : {}),
        ...(input?.meta !== undefined ? { meta: input.meta } : {}),
      };
      return await dp.getList(params);
    },

    async getOne(id: string | number): Promise<BaseRecord> {
      const dp = await resolveContext('getOne');
      const res = await dp.getOne({ resource: resource.name, id });
      return res.data;
    },

    async getManyBatch(ids: readonly (string | number)[]) {
      const dp = await resolveContext('getMany');
      const uniqueIds: (string | number)[] = [];
      const seen = new Set<string>();
      for (const id of ids) {
        const key = String(id);
        if (!seen.has(key)) {
          seen.add(key);
          uniqueIds.push(id);
        }
      }
      const byId = new Map<string, BaseRecord>();
      if (uniqueIds.length > 0) {
        if (dp.getMany) {
          const res = await dp.getMany({ resource: resource.name, ids: uniqueIds });
          for (const item of res.data) {
            const rawId = item[pk];
            if (isRecordId(rawId)) byId.set(String(rawId), item);
          }
        } else {
          const rows = await Promise.all(
            uniqueIds.map(async (id) => (await dp.getOne({ resource: resource.name, id })).data),
          );
          for (const item of rows) {
            const rawId = item[pk];
            if (isRecordId(rawId)) byId.set(String(rawId), item);
          }
        }
      }
      return (id: string | number): BaseRecord | undefined => byId.get(String(id));
    },

    async create(variables: Record<string, unknown>): Promise<BaseRecord> {
      const dp = await resolveContext('create');
      return (await dp.create({ resource: resource.name, variables })).data;
    },

    async update(input: RemoteUpdateInput): Promise<BaseRecord> {
      const dp = await resolveContext('update');
      return (await dp.update({
        resource: resource.name,
        id: input.id,
        variables: input.variables,
        ...(input.meta !== undefined ? { meta: input.meta } : {}),
      })).data;
    },

    async updateMany(input: RemoteUpdateManyInput): Promise<BaseRecord[]> {
      const dp = await resolveContext('updateMany');
      if (dp.updateMany) {
        return (await dp.updateMany({
          resource: resource.name,
          ids: [...input.ids],
          variables: input.variables,
          ...(input.meta !== undefined ? { meta: input.meta } : {}),
        })).data;
      }
      const results: BaseRecord[] = [];
      for (const id of input.ids) {
        results.push((await dp.update({ resource: resource.name, id, variables: input.variables })).data);
      }
      return results;
    },

    async deleteOne(id: string | number): Promise<BaseRecord> {
      const dp = await resolveContext('deleteOne');
      return (await dp.deleteOne({ resource: resource.name, id })).data;
    },

    async deleteMany(input: RemoteDeleteManyInput): Promise<BaseRecord[]> {
      const dp = await resolveContext('deleteMany');
      if (dp.deleteMany) {
        return (await dp.deleteMany({
          resource: resource.name,
          ids: [...input.ids],
          ...(input.meta !== undefined ? { meta: input.meta } : {}),
        })).data;
      }
      const results: BaseRecord[] = [];
      for (const id of input.ids) {
        results.push((await dp.deleteOne({ resource: resource.name, id })).data);
      }
      return results;
    },
  };
}

/** 将 `ResourceDefinition` 直接绑定为可从 `*.remote.ts` 导出的 SvelteKit 3 Remote Functions。 */
export function bindSvelteKitRemoteResource(
  kitServer: SvelteKitServerPrimitives,
  options: RemoteResourceOptions,
): BoundRemoteResource {
  const handlers = createRemoteResourceHandlers({
    ...options,
    ...(options.getRequestEvent ?? kitServer.getRequestEvent
      ? { getRequestEvent: options.getRequestEvent ?? kitServer.getRequestEvent }
      : {}),
  });
  const listSchema = createListParamsStandardSchema({
    ...(options.defaultPageSize !== undefined ? { defaultPageSize: options.defaultPageSize } : {}),
    ...(options.maxPageSize !== undefined ? { maxPageSize: options.maxPageSize } : {}),
  });
  const idSchema = createRecordIdStandardSchema();
  const createSchema = createResourceStandardSchema(options.resource, 'create');
  const updateBodySchema = createResourceStandardSchema(options.resource, 'update');
  const createFormSchema = createResourceStandardSchema(options.resource, 'form');

  const updateSchema: SvadminStandardSchema<RemoteUpdateInput, RemoteUpdateInput> = {
    '~standard': {
      version: 1,
      vendor: 'svadmin',
      validate(value: unknown) {
        if (!isPlainRecord(value) || !isRecordId(value['id'])) {
          return { issues: [{ message: 'Expected { id, variables } payload', path: ['id'] }] };
        }
        const bodyRes = updateBodySchema['~standard'].validate(value['variables']);
        if ('issues' in bodyRes) {
          return bodyRes;
        }
        return {
          value: {
            id: value['id'],
            variables: bodyRes.value,
            ...(isPlainRecord(value['meta']) ? { meta: value['meta'] } : {}),
          },
        };
      },
    },
  };

  const updateManySchema: SvadminStandardSchema<RemoteUpdateManyInput, RemoteUpdateManyInput> = {
    '~standard': {
      version: 1,
      vendor: 'svadmin',
      validate(value: unknown) {
        if (!isPlainRecord(value) || !Array.isArray(value['ids']) || !value['ids'].every(isRecordId)) {
          return { issues: [{ message: 'Expected { ids, variables } payload', path: ['ids'] }] };
        }
        const bodyRes = updateBodySchema['~standard'].validate(value['variables']);
        if ('issues' in bodyRes) return bodyRes;
        return { value: { ids: value['ids'], variables: bodyRes.value } };
      },
    },
  };

  const deleteManySchema: SvadminStandardSchema<RemoteDeleteManyInput, RemoteDeleteManyInput> = {
    '~standard': {
      version: 1,
      vendor: 'svadmin',
      validate(value: unknown) {
        if (!isPlainRecord(value) || !Array.isArray(value['ids']) || !value['ids'].every(isRecordId)) {
          return { issues: [{ message: 'Expected { ids } payload', path: ['ids'] }] };
        }
        return { value: { ids: value['ids'] } };
      },
    },
  };

  const list = kitServer.query(listSchema, (input) => handlers.list(input as RemoteListQueryInput));
  const getOne = kitServer.query(idSchema, (id) => handlers.getOne(id as string | number));
  const getMany = kitServer.query.batch
    ? kitServer.query.batch(idSchema, async (ids) => {
        const lookup = await handlers.getManyBatch(ids as (string | number)[]);
        return (id: unknown) => lookup(id as string | number);
      })
    : kitServer.query(deleteManySchema, async (input) => {
        const lookup = await handlers.getManyBatch((input as RemoteDeleteManyInput).ids);
        return (input as RemoteDeleteManyInput).ids.map(lookup).filter((item): item is BaseRecord => item !== undefined);
      });
  const create = kitServer.command(createSchema, (variables) => handlers.create(variables as Record<string, unknown>));
  const update = kitServer.command(updateSchema, (input) => handlers.update(input as RemoteUpdateInput));
  const updateMany = kitServer.command(updateManySchema, (input) => handlers.updateMany(input as RemoteUpdateManyInput));
  const deleteOne = kitServer.command(idSchema, (id) => handlers.deleteOne(id as string | number));
  const deleteMany = kitServer.command(deleteManySchema, (input) => handlers.deleteMany(input as RemoteDeleteManyInput));

  const createForm = kitServer.form
    ? kitServer.form(createFormSchema, (data) => handlers.create(data as Record<string, unknown>))
    : undefined;
  const updateForm = kitServer.form
    ? kitServer.form(updateSchema, (data) => handlers.update(data as RemoteUpdateInput))
    : undefined;

  return {
    list: list as (input?: RemoteListQueryInput) => Promise<GetListResult>,
    getOne: getOne as (id: string | number) => Promise<BaseRecord>,
    getMany: getMany as (id: string | number) => Promise<BaseRecord | undefined>,
    create: create as (variables: Record<string, unknown>) => Promise<BaseRecord>,
    update: update as (input: RemoteUpdateInput) => Promise<BaseRecord>,
    updateMany: updateMany as (input: RemoteUpdateManyInput) => Promise<BaseRecord[]>,
    deleteOne: deleteOne as (id: string | number) => Promise<BaseRecord>,
    deleteMany: deleteMany as (input: RemoteDeleteManyInput) => Promise<BaseRecord[]>,
    ...(createForm !== undefined ? { createForm } : {}),
    ...(updateForm !== undefined ? { updateForm } : {}),
    schemas: {
      list: listSchema,
      id: idSchema,
      create: createSchema,
      update: updateSchema,
      createForm: createFormSchema,
    },
  };
}

/** 支持 SvelteKit 3 单飞 `.updates(...)` 的 Remote Function 调用结果契约。 */
export type RemoteUpdatablePromise<T> = Promise<T> & {
  updates?: (...targets: unknown[]) => Promise<T>;
};

export interface RemoteResourceClientBinding {
  readonly list: (input?: RemoteListQueryInput) => Promise<GetListResult>;
  readonly getOne: (id: string | number) => Promise<BaseRecord>;
  readonly getMany?: (id: string | number) => Promise<BaseRecord | undefined>;
  readonly create: (variables: Record<string, unknown>) => RemoteUpdatablePromise<BaseRecord>;
  readonly update: (input: RemoteUpdateInput) => RemoteUpdatablePromise<BaseRecord>;
  readonly updateMany?: (input: RemoteUpdateManyInput) => RemoteUpdatablePromise<BaseRecord[]>;
  readonly deleteOne: (id: string | number) => RemoteUpdatablePromise<BaseRecord>;
  readonly deleteMany?: (input: RemoteDeleteManyInput) => RemoteUpdatablePromise<BaseRecord[]>;
  readonly singleFlightUpdates?: () => readonly unknown[];
}

async function awaitWithSingleFlight<T>(
  promise: RemoteUpdatablePromise<T>,
  binding: RemoteResourceClientBinding,
): Promise<T> {
  if (typeof promise.updates === 'function' && binding.singleFlightUpdates) {
    const targets = binding.singleFlightUpdates();
    if (targets.length > 0) {
      return await promise.updates(...targets);
    }
  }
  return await promise;
}

/**
 * 将 SvelteKit 3 Remote Functions 封装为标准 `@svadmin/core` `DataProvider`，
 * 让业务视图层继续通过 DataProvider hooks 工作而无需任何胶水 REST 接口或裸 `fetch()`。
 */
export function createRemoteDataProvider(
  bindings: Readonly<Record<string, RemoteResourceClientBinding>>,
  options: { readonly apiUrl?: string } = {},
): DataProvider {
  const getBinding = (resource: string): RemoteResourceClientBinding => {
    const binding = bindings[resource];
    if (!binding) {
      throw new HttpError(`No SvelteKit remote binding registered for resource "${resource}"`, 404);
    }
    return binding;
  };

  return {
    getApiUrl: () => options.apiUrl ?? 'sveltekit://remote',

    async getList(params) {
      const binding = getBinding(params.resource);
      return await binding.list({
        ...(params.pagination !== undefined ? { pagination: params.pagination } : {}),
        ...(params.sorters !== undefined ? { sorters: params.sorters } : {}),
        ...(params.filters !== undefined ? { filters: params.filters } : {}),
        ...(params.meta !== undefined ? { meta: params.meta } : {}),
      });
    },

    async getOne(params) {
      const binding = getBinding(params.resource);
      const data = await binding.getOne(params.id);
      return { data };
    },

    async getMany(params) {
      const binding = getBinding(params.resource);
      if (binding.getMany) {
        const rows = await Promise.all(params.ids.map((id) => binding.getMany?.(id)));
        return { data: rows.filter((item): item is BaseRecord => item !== undefined) };
      }
      const rows = await Promise.all(params.ids.map((id) => binding.getOne(id)));
      return { data: rows };
    },

    async create(params) {
      const binding = getBinding(params.resource);
      const data = await awaitWithSingleFlight(
        binding.create((params.variables ?? {}) as Record<string, unknown>),
        binding,
      );
      return { data };
    },

    async update(params) {
      const binding = getBinding(params.resource);
      const data = await awaitWithSingleFlight(
        binding.update({
          id: params.id,
          variables: (params.variables ?? {}) as Record<string, unknown>,
          ...(params.meta !== undefined ? { meta: params.meta } : {}),
        }),
        binding,
      );
      return { data };
    },

    async updateMany(params) {
      const binding = getBinding(params.resource);
      if (binding.updateMany) {
        const data = await awaitWithSingleFlight(
          binding.updateMany({
            ids: params.ids,
            variables: (params.variables ?? {}) as Record<string, unknown>,
            ...(params.meta !== undefined ? { meta: params.meta } : {}),
          }),
          binding,
        );
        return { data };
      }
      const rows = await Promise.all(
        params.ids.map((id) =>
          awaitWithSingleFlight(
            binding.update({ id, variables: (params.variables ?? {}) as Record<string, unknown> }),
            binding,
          ),
        ),
      );
      return { data: rows };
    },

    async deleteOne(params) {
      const binding = getBinding(params.resource);
      const data = await awaitWithSingleFlight(binding.deleteOne(params.id), binding);
      return { data };
    },

    async deleteMany(params) {
      const binding = getBinding(params.resource);
      if (binding.deleteMany) {
        const data = await awaitWithSingleFlight(binding.deleteMany({ ids: params.ids }), binding);
        return { data };
      }
      const rows = await Promise.all(
        params.ids.map((id) => awaitWithSingleFlight(binding.deleteOne(id), binding)),
      );
      return { data: rows };
    },
  };
}
