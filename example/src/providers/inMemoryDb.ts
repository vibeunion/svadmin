import type {
  BaseRecord,
  CreateManyParams,
  CreateManyResult,
  CreateParams,
  CreateResult,
  DataProvider,
  DeleteManyParams,
  DeleteManyResult,
  DeleteParams,
  DeleteResult,
  FieldFilter,
  Filter,
  GetListParams,
  GetListResult,
  GetManyParams,
  GetManyResult,
  GetOneParams,
  GetOneResult,
  LogicalFilter,
  Pagination,
  Sort,
  UpdateManyParams,
  UpdateManyResult,
  UpdateParams,
  UpdateResult,
} from '@svadmin/core';
import { isDemoResource, type DemoResource, type DemoDatabase } from '../resource-schemas';
import { parseDemoDatabase } from '../demo-database';
import { Type } from 'typebox';
import { Value } from 'typebox/value';
import { mailSourceFingerprint } from './mail-source';
import { initialCoreDbState } from './inMemoryDb.seed-core';
import { initialEnterpriseDbState } from './inMemoryDb.seed-enterprise';

const STORAGE_KEY = 'svadmin_inventory_demo_db_v5';

type ResourceName = DemoResource;
type DbState = Record<ResourceName, BaseRecord[]>;

const initialDbState: DbState = {
  ...initialCoreDbState,
  ...initialEnterpriseDbState,
} satisfies DemoDatabase;

let memoryDb = cloneDb(initialDbState);

function cloneDb(db: DbState): DbState {
  return structuredClone(db);
}

function getStorage(): Storage | null {
  if (typeof globalThis.localStorage === 'undefined') return null;
  return globalThis.localStorage;
}

function getDb(requireStorageRead = false): DbState {
  const storage = getStorage();
  if (!storage) return cloneDb(memoryDb);

  let raw: string | null;
  try { raw = storage.getItem(STORAGE_KEY); }
  catch (error) {
    if (requireStorageRead) throw error;
    return cloneDb(memoryDb);
  }
  if (raw === null) return cloneDb(initialDbState);
  const stored: unknown = JSON.parse(raw);
  return parseDemoDatabase(stored);
}

function saveDb(db: DbState): void {
  const validated = parseDemoDatabase(db);
  const storage = getStorage();
  // 浏览器持久化失败必须由调用方反馈；失败时不提前提交内存快照。
  if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(validated));
  memoryDb = cloneDb(validated);
}

function getResource(db: DbState, resource: string): BaseRecord[] {
  if (!isDemoResource(resource)) {
    throw new Error(`Resource ${resource} not found`);
  }
  return db[resource];
}

function isLogicalFilter(filter: Filter): filter is LogicalFilter {
  return (filter.operator === 'or' || filter.operator === 'and') && Array.isArray(filter.value);
}

function compareNullable(value: unknown, target: unknown, compare: (left: number, right: number) => boolean): boolean {
  if (value === null || value === undefined || target === null || target === undefined) return false;
  return compare(Number(value), Number(target));
}

function matchesBetween(value: unknown, target: unknown, negate: boolean): boolean {
  if (!Array.isArray(target) || target.length < 2) return negate;
  const numberValue = Number(value);
  const lower = Number(target[0]);
  const upper = Number(target[1]);
  const inRange = numberValue >= lower && numberValue <= upper;
  return negate ? !inRange : inRange;
}

function matchesFieldFilter(item: BaseRecord, filter: FieldFilter): boolean {
  const value = item[filter.field];
  const target = filter.value;
  switch (filter.operator) {
    case 'eq':
      return String(value) === String(target);
    case 'ne':
      return String(value) !== String(target);
    case 'lt':
      return compareNullable(value, target, (left, right) => left < right);
    case 'gt':
      return compareNullable(value, target, (left, right) => left > right);
    case 'lte':
      return compareNullable(value, target, (left, right) => left <= right);
    case 'gte':
      return compareNullable(value, target, (left, right) => left >= right);
    case 'contains':
      return String(value ?? '').toLowerCase().includes(String(target ?? '').toLowerCase());
    case 'ncontains':
      return !String(value ?? '').toLowerCase().includes(String(target ?? '').toLowerCase());
    case 'startswith':
      return String(value ?? '').toLowerCase().startsWith(String(target ?? '').toLowerCase());
    case 'endswith':
      return String(value ?? '').toLowerCase().endsWith(String(target ?? '').toLowerCase());
    case 'in':
      return Array.isArray(target) && target.map(String).includes(String(value));
    case 'nin':
      return Array.isArray(target) && !target.map(String).includes(String(value));
    case 'null':
      return value === null || value === undefined;
    case 'nnull':
      return value !== null && value !== undefined;
    case 'between':
      return matchesBetween(value, target, false);
    case 'nbetween':
      return matchesBetween(value, target, true);
  }
  throw new Error(`Unsupported demo filter operator: ${filter.operator}`);
}

function matchesFilter(item: BaseRecord, filter: Filter): boolean {
  if (isLogicalFilter(filter)) {
    return filter.operator === 'and'
      ? filter.value.every((child) => matchesFilter(item, child))
      : filter.value.some((child) => matchesFilter(item, child));
  }

  return matchesFieldFilter(item, filter);
}

function applyFilters(items: BaseRecord[], filters?: Filter[]): BaseRecord[] {
  if (!filters?.length) return items;
  return items.filter((item) => filters.every((filter) => matchesFilter(item, filter)));
}

function compareValues(left: unknown, right: unknown): number {
  if (left === right) return 0;
  if (left === undefined || left === null) return 1;
  if (right === undefined || right === null) return -1;
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return String(left).localeCompare(String(right));
}

function applySorters(items: BaseRecord[], sorters?: Sort[]): BaseRecord[] {
  if (!sorters?.length) return items;

  return [...items].sort((a, b) => {
    for (const sorter of sorters) {
      const comparison = compareValues(a[sorter.field], b[sorter.field]);
      if (comparison !== 0) return sorter.order === 'desc' ? -comparison : comparison;
    }
    return 0;
  });
}

function applyPagination(items: BaseRecord[], pagination?: Pagination): { data: BaseRecord[]; total: number } {
  if (!pagination || pagination.mode === 'off') {
    return { data: items, total: items.length };
  }

  const current = pagination.current ?? 1;
  const pageSize = pagination.pageSize ?? 10;
  const start = (current - 1) * pageSize;
  return {
    data: items.slice(start, start + pageSize),
    total: items.length,
  };
}

function toVariablesRecord(variables: unknown): Record<string, unknown> {
  if (!Value.Check(Type.Record(Type.String(), Type.Unknown()), variables)) {
    throw new Error('Demo writes require an object');
  }
  return variables;
}

function getNextId(records: BaseRecord[]): number {
  return records.reduce((max, record) => {
    const id = record['id'];
    if (typeof id !== 'number' || !Number.isFinite(id)) throw new Error('Invalid demo record ID');
    return Math.max(max, id);
  }, 0) + 1;
}

function updateOneRecord<TVariables>(db: DbState, resourceName: string, id: string | number, variables: TVariables): BaseRecord {
  const resource = getResource(db, resourceName);
  const index = resource.findIndex((record) => String(record['id']) === String(id));
  const previous = resource[index];
  if (!previous) {
    throw new Error(`Item ${id} not found in ${resourceName}`);
  }

  const updated: BaseRecord = {
    ...previous,
    ...toVariablesRecord(variables),
    id: previous['id'],
    ...newMailRevision(resourceName),
  };

  resource[index] = updated;
  return updated;
}

function deleteOneRecord(db: DbState, resourceName: string, id: string | number): BaseRecord {
  const resource = getResource(db, resourceName);
  const index = resource.findIndex((record) => String(record['id']) === String(id));
  const deleted = resource[index];
  if (!deleted) {
    throw new Error(`Item ${id} not found in ${resourceName}`);
  }

  resource.splice(index, 1);
  return deleted;
}

const receivedMailFolderSchema = Type.Union([
  Type.Literal('mail_inbox'), Type.Literal('mail_archive'), Type.Literal('mail_snoozed'),
  Type.Literal('mail_spam'), Type.Literal('mail_trash'),
]);
const mailMoveSchema = Type.Object({
  source: receivedMailFolderSchema,
  target: Type.Union([Type.Literal('mail_archive'), Type.Literal('mail_inbox')]),
  id: Type.Integer({ minimum: 1 }),
  expectedSource: Type.String({ minLength: 1 }),
}, { additionalProperties: false });
const mailSendSchema = Type.Object({
  draftId: Type.Optional(Type.Integer({ minimum: 1 })),
  expectedSource: Type.Optional(Type.String({ minLength: 1 })),
  to: Type.String({ pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' }),
  subject: Type.String({ minLength: 1 }),
  body: Type.String({ minLength: 1 }),
}, { additionalProperties: false });

export type ReceivedMailFolder = 'mail_inbox' | 'mail_archive' | 'mail_snoozed' | 'mail_spam' | 'mail_trash';
export type LocalMailMove = { source: ReceivedMailFolder; target: 'mail_archive' | 'mail_inbox'; id: number; expectedSource: string };
export type LocalMailSend = { draftId?: number; expectedSource?: string; to: string; subject: string; body: string };

function newMailRevision(resource: string): { mailRevision?: string } {
  return ['mail_inbox', 'mail_archive', 'mail_snoozed', 'mail_spam', 'mail_trash', 'mail_draft', 'mail_sent'].includes(resource)
    ? { mailRevision: crypto.randomUUID() } : {};
}

function deleteExpectedMail(db: DbState, resource: string, id: number, expectedSource: string): BaseRecord {
  const matches = getResource(db, resource).filter(row => row['id'] === id);
  if (matches.length !== 1 || !matches[0] || mailSourceFingerprint(matches[0]) !== expectedSource) {
    throw new Error('Mail source changed or its ID is ambiguous. Reload the source before retrying.');
  }
  return deleteOneRecord(db, resource, id);
}

// 仅限本地示例：同一同步调用内校验整库并单次保存，不提供跨浏览器事务或真实投递。
// 授权由 mail-operations 的当前宿主前置检查承担，与普通 DataProvider 一样不是服务器接口。
export function moveLocalMail(input: LocalMailMove): { id: number } {
  if (!Value.Check(mailMoveSchema, input) || input.source === input.target) throw new Error('Invalid mail move');
  const db = getDb(true);
  const source = deleteExpectedMail(db, input.source, input.id, input.expectedSource);
  const target = getResource(db, input.target);
  const id = getNextId(target);
  target.push({ ...source, id, ...newMailRevision(input.target) });
  saveDb(db);
  return { id };
}

export function sendLocalMail(input: LocalMailSend): { id: number } {
  if (!Value.Check(mailSendSchema, input) || !input.subject.trim() || !input.body.trim() ||
    (input.draftId === undefined) !== (input.expectedSource === undefined)) throw new Error('Invalid local mail');
  const db = getDb(true);
  if (input.draftId !== undefined && input.expectedSource !== undefined) deleteExpectedMail(db, 'mail_draft', input.draftId, input.expectedSource);
  const target = getResource(db, 'mail_sent');
  const id = getNextId(target);
  target.push({ id, to: input.to, subject: input.subject, body: input.body, sentAt: new Date().toISOString(), ...newMailRevision('mail_sent') });
  saveDb(db);
  return { id };
}

export const inMemoryDataProvider: DataProvider = {
  getList: async <TData extends BaseRecord = BaseRecord>(params: GetListParams): Promise<GetListResult<TData>> => {
    const db = getDb();
    const resource = getResource(db, params.resource);
    const filtered = applyFilters([...resource], params.filters);
    const sorted = applySorters(filtered, params.sorters);
    const { data, total } = applyPagination(sorted, params.pagination);

    return { data: data as TData[], total };
  },

  getOne: async <TData extends BaseRecord = BaseRecord>(params: GetOneParams): Promise<GetOneResult<TData>> => {
    const item = getResource(getDb(), params.resource).find((record) => String(record['id']) === String(params.id));
    if (!item) {
      throw new Error(`Item ${params.id} not found in ${params.resource}`);
    }
    return { data: item as TData };
  },

  getMany: async <TData extends BaseRecord = BaseRecord>(params: GetManyParams): Promise<GetManyResult<TData>> => {
    const ids = params.ids.map(String);
    const data = getResource(getDb(), params.resource).filter((record) => ids.includes(String(record['id'])));
    return { data: data as TData[] };
  },

  create: async <TData extends BaseRecord = BaseRecord, TVariables = unknown>(
    params: CreateParams<TVariables>,
  ): Promise<CreateResult<TData>> => {
    const db = getDb();
    const resource = getResource(db, params.resource);
    const created: BaseRecord = {
      ...toVariablesRecord(params.variables),
      id: getNextId(resource),
      ...newMailRevision(params.resource),
    };

    resource.push(created);
    saveDb(db);
    return { data: created as TData };
  },

  createMany: async <TData extends BaseRecord = BaseRecord, TVariables = unknown>(
    params: CreateManyParams<TVariables>,
  ): Promise<CreateManyResult<TData>> => {
    const db = getDb();
    const resource = getResource(db, params.resource);
    const created = params.variables.map((variables) => {
      const record: BaseRecord = {
        ...toVariablesRecord(variables),
        id: getNextId(resource),
        ...newMailRevision(params.resource),
      };
      resource.push(record);
      return record;
    });

    saveDb(db);
    return { data: created as TData[] };
  },

  update: async <TData extends BaseRecord = BaseRecord, TVariables = unknown>(
    params: UpdateParams<TVariables>,
  ): Promise<UpdateResult<TData>> => {
    const db = getDb();
    const updated = updateOneRecord(db, params.resource, params.id, params.variables);
    saveDb(db);
    return { data: updated as TData };
  },

  updateMany: async <TData extends BaseRecord = BaseRecord, TVariables = unknown>(
    params: UpdateManyParams<TVariables>,
  ): Promise<UpdateManyResult<TData>> => {
    const db = getDb();
    const updated = params.ids.map((id) => updateOneRecord(db, params.resource, id, params.variables));
    saveDb(db);
    return { data: updated as TData[] };
  },

  deleteOne: async <TData extends BaseRecord = BaseRecord, TVariables = unknown>(
    params: DeleteParams<TVariables>,
  ): Promise<DeleteResult<TData>> => {
    const db = getDb();
    const deleted = deleteOneRecord(db, params.resource, params.id);
    saveDb(db);
    return { data: deleted as TData };
  },

  deleteMany: async <TData extends BaseRecord = BaseRecord, TVariables = unknown>(
    params: DeleteManyParams<TVariables>,
  ): Promise<DeleteManyResult<TData>> => {
    const db = getDb();
    const deleted = params.ids.map((id) => deleteOneRecord(db, params.resource, id));
    saveDb(db);
    return { data: deleted as TData[] };
  },

  getApiUrl: () => 'in-memory://inventory-demo',
};
