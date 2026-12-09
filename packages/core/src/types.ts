// Core type definitions — DataProvider + AuthProvider + Providers

import type { Component } from 'svelte';
import type { TaskRecord, SubmitTaskOptions, TaskError } from './task-contract';
import type { Identity, CheckResult, AuthErrorResult } from './auth-query-contract';
export type { Identity, CheckResult } from './auth-query-contract';
import type { AuthActionResult } from './auth-mutation-contract';
import type { ResourceContract } from './resource-contract';
export type { AuthActionResult } from './auth-mutation-contract';
export type { TaskRecord, SubmitTaskOptions, TaskDateValue, TaskMessageValue } from './task-contract';

// ─── HttpError ─────────────────────────────────────────────────

export type ValidationErrors = Record<string, string | string[]>;

export interface HttpErrorOptions {
  code?: string;
  details?: unknown;
  body?: unknown;
  cause?: unknown;
}

export class HttpError extends Error {
  statusCode: number;
  errors: ValidationErrors | undefined;
  code: string | undefined;
  details?: unknown;
  body?: unknown;
  override cause?: unknown;

  constructor(
    message: string,
    statusCode: number,
    errors?: ValidationErrors,
    options: HttpErrorOptions = {},
  ) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.code = options.code;
    this.details = options.details;
    this.body = options.body;
    this.cause = options.cause;
  }
}

export class UndoError extends Error {
  constructor() {
    super('Mutation undone');
    this.name = 'UndoError';
  }
}

/** Raised when a delete-many fallback removed some records but not all. */
export class DeleteManyPartialError extends Error {
  readonly succeededIds: (string | number)[];
  readonly failedIds: (string | number)[];
  readonly causes: unknown[];

  constructor(
    succeededIds: (string | number)[],
    failedIds: (string | number)[],
    causes: unknown[] = [],
  ) {
    super(`Delete many partially failed: ${failedIds.length}/${succeededIds.length + failedIds.length} failed`);
    this.name = 'DeleteManyPartialError';
    this.succeededIds = [...succeededIds];
    this.failedIds = [...failedIds];
    this.causes = [...causes];
  }
}

// ─── Base Types ───────────────────────────────────────────────

export type BaseRecord = Record<string, unknown>;

// ─── DataProvider ─────────────────────────────────────────────

export interface CursorPageInfo {
  nextCursor?: string | null;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  [key: string]: unknown;
}

export interface Pagination {
  current?: number;
  pageSize?: number;
  mode?: 'server' | 'client' | 'cursor' | 'off';
  /** Opaque cursor supplied by a cursor-mode provider. */
  cursor?: string | null;
}

export interface Sort {
  field: string;
  order: 'asc' | 'desc';
}

/**
 * Refine v5 字段运算符。`and` / `or` 不在这里，它们属于可带 key 的条件过滤器。
 * 带 s 的是大小写敏感变体；`ina` / `nina` 表示数组包含 / 不包含全部给定值。
 */
export const CRUD_FIELD_OPERATORS = [
  'eq', 'ne', 'eqs', 'nes',
  'lt', 'gt', 'lte', 'gte',
  'in', 'nin', 'ina', 'nina',
  'contains', 'ncontains', 'containss', 'ncontainss',
  'startswith', 'nstartswith', 'startswiths', 'nstartswiths',
  'endswith', 'nendswith', 'endswiths', 'nendswiths',
  'null', 'nnull',
  'between', 'nbetween',
] as const;

export type CrudOperator = (typeof CRUD_FIELD_OPERATORS)[number];

export function isCrudFieldOperator(value: unknown): value is CrudOperator {
  return typeof value === 'string' && (CRUD_FIELD_OPERATORS as readonly string[]).includes(value);
}

export interface FieldFilter {
  field: string;
  operator: CrudOperator;
  value: unknown;
}

export type Filter = FieldFilter | LogicalFilter;

export interface LogicalFilter {
  /** 顶层多个条件过滤器用 key 区分，避免被合并成同一组。 */
  key?: string;
  operator: 'or' | 'and';
  value: Filter[];
}

export interface GetListParams {
  resource: string;
  pagination?: Pagination;
  sorters?: Sort[];
  filters?: Filter[];
  meta?: Record<string, unknown>;
}

export interface GetListResult<TData extends BaseRecord = BaseRecord> {
  data: TData[];
  total: number;
  /** Cursor navigation metadata; offset providers may omit it. */
  cursor?: CursorPageInfo | string;
  [key: string]: unknown;
}

export interface GetOneParams {
  resource: string;
  id: string | number;
  meta?: Record<string, unknown>;
}

export interface GetOneResult<TData extends BaseRecord = BaseRecord> {
  data: TData;
}

export interface GetManyParams {
  resource: string;
  ids: (string | number)[];
  meta?: Record<string, unknown>;
}

export interface GetManyResult<TData extends BaseRecord = BaseRecord> {
  data: TData[];
}

export interface CreateParams<TVariables = unknown> {
  resource: string;
  variables: TVariables;
  meta?: Record<string, unknown>;
}

export interface CreateResult<TData extends BaseRecord = BaseRecord> {
  data: TData;
}

export interface CreateManyParams<TVariables = unknown> {
  resource: string;
  variables: TVariables[];
  meta?: Record<string, unknown>;
}

export interface CreateManyResult<TData extends BaseRecord = BaseRecord> {
  data: TData[];
}

export interface UpdateParams<TVariables = unknown> {
  resource: string;
  id: string | number;
  variables: TVariables;
  meta?: Record<string, unknown>;
}

export interface UpdateResult<TData extends BaseRecord = BaseRecord> {
  data: TData;
}

export interface UpdateManyParams<TVariables = unknown> {
  resource: string;
  ids: (string | number)[];
  variables: TVariables;
  meta?: Record<string, unknown>;
}

export interface UpdateManyResult<TData extends BaseRecord = BaseRecord> {
  data: TData[];
}

export interface DeleteParams<TVariables = unknown> {
  resource: string;
  id: string | number;
  variables?: TVariables;
  meta?: Record<string, unknown>;
}

export interface DeleteResult<TData extends BaseRecord = BaseRecord> {
  data: TData;
}

export interface DeleteManyParams<TVariables = unknown> {
  resource: string;
  ids: (string | number)[];
  variables?: TVariables;
  meta?: Record<string, unknown>;
}

export interface DeleteManyResult<TData extends BaseRecord = BaseRecord> {
  data: TData[];
}

export interface CustomParams<TVariables = unknown> {
  url: string;
  method: 'get' | 'post' | 'put' | 'patch' | 'delete';
  payload?: TVariables;
  query?: Record<string, unknown>;
  headers?: Record<string, string>;
  sorters?: Sort[];
  filters?: Filter[];
  meta?: Record<string, unknown>;
}

export interface CustomResult<TData = unknown> {
  data: TData;
}

export interface DataProvider {
  // Required methods
  getList: (params: GetListParams) => Promise<GetListResult>;
  getOne: (params: GetOneParams) => Promise<GetOneResult>;
  create: (params: CreateParams) => Promise<CreateResult>;
  update: (params: UpdateParams) => Promise<UpdateResult>;
  deleteOne: (params: DeleteParams) => Promise<DeleteResult>;
  getApiUrl: () => string;

  // Optional bulk methods
  getMany?: (params: GetManyParams) => Promise<GetManyResult>;
  createMany?: (params: CreateManyParams) => Promise<CreateManyResult>;
  updateMany?: (params: UpdateManyParams) => Promise<UpdateManyResult>;
  deleteMany?: (params: DeleteManyParams) => Promise<DeleteManyResult>;

  // Optional custom method
  custom?: (params: CustomParams) => Promise<CustomResult>;
}

// ─── TaskProvider ─────────────────────────────────────────────

export interface TaskSubscription {
  unsubscribe(): void;
}

export interface TaskHandle<TTask extends TaskRecord = TaskRecord> {
  id: string;
  wait(): Promise<TTask>;
  subscribe?(callback: (task: TTask) => void, onError?: (error: TaskError) => void): TaskSubscription | (() => void);
  cancel?(): Promise<TTask>;
  retry?(): Promise<TTask>;
}

export interface TaskListResult<TTask extends TaskRecord = TaskRecord> {
  data: TTask[];
  total?: number;
}

export interface TaskProvider<TTask extends TaskRecord = TaskRecord> {
  submit(taskName: string, options?: SubmitTaskOptions): Promise<TaskHandle<TTask>>;
  get(taskId: string): Promise<TTask>;
  list?(params?: Record<string, unknown>): Promise<TaskListResult<TTask>>;
  listDlq?(params?: Record<string, unknown>): Promise<TaskListResult<TTask>>;
  cancel?(taskId: string): Promise<TTask>;
  retry?(taskId: string): Promise<TTask>;
  subscribe?(taskId: string, callback: (task: TTask) => void, onError?: (error: TaskError) => void): TaskSubscription | (() => void);
}

// ─── AuthProvider ─────────────────────────────────────────────

export interface Role {
  id: string;
  name: string;
  description?: string;
  [key: string]: unknown;
}

export interface AuthProvider {
  login: (params: Record<string, unknown>) => Promise<AuthActionResult>;
  logout: (params?: Record<string, unknown>) => Promise<AuthActionResult>;
  check: (params?: Record<string, unknown>) => Promise<CheckResult>;
  getIdentity: () => Promise<Identity | null>;
  /**
   * Returns UI-only permission hints for labels, navigation, or disabled controls.
   * Browser-visible values are not authorization evidence: API, RLS, and action
   * handlers must authenticate and authorize the request independently.
   */
  getPermissions?: (params?: Record<string, unknown>) => Promise<unknown>;
  register?: (params: Record<string, unknown>) => Promise<AuthActionResult>;
  forgotPassword?: (params: Record<string, unknown>) => Promise<AuthActionResult>;
  updatePassword?: (params: Record<string, unknown>) => Promise<AuthActionResult>;
  /** Update current user's identity fields such as name or email. */
  updateIdentity?: (params: Partial<Identity> & Record<string, unknown>) => Promise<AuthActionResult>;
  /** Update user profile (name, avatar, etc.) */
  updateProfile?: (params: { name?: string; avatar?: string | File; [key: string]: unknown }) => Promise<AuthActionResult>;
  /** Get list of system roles for RBAC mapping */
  getRoles?: () => Promise<Role[]>;
  /** Get specific role permissions as a matrix map, e.g. { "users": ["create", "read"] } */
  getRolePermissions?: (roleId: string) => Promise<Record<string, string[]>>;
  /** Update permissions for a specific role */
  updateRolePermissions?: (roleId: string, permissions: Record<string, string[]>) => Promise<AuthActionResult>;
  /** Get recent audit logs */
  getAuditLogs?: (params?: { page?: number; pageSize?: number }) => Promise<{ data: AuditLog[]; total: number }>;
  onError?: (error: unknown) => Promise<AuthErrorResult>;
}

export interface AuditLog {
  id: string | number;
  userId?: string | number;
  userName?: string;
  action: string;
  resource?: string;
  createdAt: string | Date;
  ipAddress?: string;
  details?: Record<string, unknown> | string;
}

// ─── NotificationProvider ─────────────────────────────────────

export interface NotificationProvider {
  open: (params: { type: 'success' | 'error' | 'warning' | 'info'; message: string; description?: string; key?: string }) => void;
  close: (key: string) => void;
}

// ─── MutationMode ─────────────────────────────────────────────

export type MutationMode = 'pessimistic' | 'optimistic' | 'undoable';

// ─── ResourceDefinition ───────────────────────────────────────

/** Declares a resource transport protocol; the corresponding provider owns URL and serialization behavior. */
export interface ResourceTransportConfig {
  readonly type: string;
  readonly endpoint?: string;
  readonly options?: Readonly<Record<string, unknown>>;
}

/** Declares a resource backend adapter without binding Core to a concrete runtime implementation. */
export interface ResourceAdapterConfig {
  readonly name: string;
  readonly version?: string;
  readonly options?: Readonly<Record<string, unknown>>;
}

/** Per-resource provider selection and declarative transport/adapter metadata. */
export interface ResourceProviderConfig {
  readonly dataProviderName?: string;
  readonly transport?: string | ResourceTransportConfig;
  readonly adapter?: string | ResourceAdapterConfig;
  readonly meta?: Readonly<Record<string, unknown>>;
}

export interface ResourceDefinition {
  name: string;
  /** Runtime contract required by schema-bound metadata-driven data components. */
  contract?: ResourceContract;
  /** Unique identifier — use when multiple resources share the same `name` but target different DataProviders */
  identifier?: string;
  label: string;
  icon?: string;
  primaryKey?: string;
  fields: FieldDefinition[];
  defaultSort?: Sort;
  pageSize?: number;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canShow?: boolean;
  showInMenu?: boolean;
  parentName?: string;
  menuOrder?: number;
  /** Navigation group name — resources with the same group are displayed in a collapsible section */
  group?: string;
  /** DataProvider selection and declarative transport/adapter metadata. */
  provider?: ResourceProviderConfig;
  /** @deprecated New code should select the DataProvider through `provider.dataProviderName`. */
  meta?: Record<string, unknown> & { dataProviderName?: string; parent?: string };
}

// ─── MenuItem & AppListItem (Multi-Level Menu & App Switcher) ─

export interface AppListItem {
  title: string;
  desc?: string;
  icon?: string | Component;
  url?: string;
  href?: string;
  target?: string;
  group?: string;
  onClick?: () => void;
}

export interface MenuItem {
  /** Unique identifier, also used as i18n fallback key: t(`menu.${name}`) */
  name: string;
  /** Display label. Falls back to `t('menu.${name}')` if omitted */
  label?: string;
  /** Icon name string (maps to lucide icon set) or Svelte component */
  icon?: string | Component;
  /** Navigation path — omit for parent-only menu nodes */
  href?: string;
  /** Open in new tab (useful for external links) */
  target?: '_blank' | '_self';
  /** Badge text or count shown on the right side of the menu item */
  badge?: string | number;
  /** Visual variant for the menu badge */
  badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline';
  /** Render parent link without child submenu in sidebar */
  hideChildrenInMenu?: boolean;
  /** Exclude this route node from automatic breadcrumb trail */
  hideInBreadcrumb?: boolean;
  /** Parent menu item names to highlight when this route is active */
  parentKeys?: string[];
  /** Promote child menu items up to the parent's menu level */
  flatMenu?: boolean;
  /** Permission check metadata */
  meta?: {
    resource?: string;
    action?: string;
    /** Hide this item from the menu entirely */
    hidden?: boolean;
  };
  /** Sub-menu items — supports infinite nesting */
  children?: MenuItem[];
}

export interface DateInputOptions {
  min?: string;
  max?: string;
  step?: number;
  /** 仅用于 daterange；其他日期字段由 field.type 决定输入模式。 */
  rangeMode?: 'date' | 'time' | 'datetime';
  disabledDate?: (date: string) => boolean;
  presets?: { label: string; value: { start: string; end: string } }[];
  /** datetime 字段的输出语义；默认保留本地 datetime-local 字符串。 */
  valueMode?: 'civil' | 'instant';
  /** valueMode=instant 时必填的 IANA 时区。 */
  timeZone?: string;
  /** 仅用于 datetime，重复本地时刻默认拒绝，允许明确选择较早或较晚的一次。 */
  disambiguation?: 'reject' | 'earlier' | 'later';
}

export interface FieldDefinition {
  key: string;
  label: string;
  description?: string;
  type: 'text' | 'number' | 'boolean' | 'date' | 'time' | 'datetime' | 'daterange' | 'select' | 'multiselect' | 'tags'
    | 'textarea' | 'richtext' | 'image' | 'images' | 'json' | 'relation' | 'color'
    | 'url' | 'email' | 'phone' | 'currency' | 'money' | 'percent' | 'file' | 'markdown' | 'password' | 'array'
    | 'tree-select' | 'treeselect' | 'cascader' | 'transfer' | 'rate' | 'rating' | 'avatar' | 'copy' | 'code'
    | 'digitRange' | 'segmented' | 'slider' | 'otp' | 'checkbox-group' | 'radio' | 'radioButton'
    | 'dateWeek' | 'dateMonth' | 'dateQuarter' | 'dateYear' | 'dateTimeRange' | 'timeRange'
    | 'fromNow' | 'index' | 'indexBorder' | 'progress' | 'second' | 'jsonCode';
  required?: boolean;
  searchable?: boolean;
  sortable?: boolean;
  filterable?: boolean;
  width?: string;
  colProps?: { span?: number; xs?: number; sm?: number; md?: number; lg?: number; xl?: number };
  ellipsis?: boolean;
  copyable?: boolean;
  tooltip?: string;
  align?: 'left' | 'center' | 'right';
  showInList?: boolean;
  showInForm?: boolean;
  showInCreate?: boolean;
  showInEdit?: boolean;
  showInShow?: boolean;
  options?: { label: string; value: string | number; children?: unknown[]; disabled?: boolean }[];
  valueEnum?: import('./value-enum').ValueEnumMap;
  /** 远程字典编码，结合 `provideDictProvider` / `useDict` 自动解析枚举选项。 */
  dict?: string;
  treeOptions?: { label: string; value: string | number; children?: unknown[]; disabled?: boolean }[];
  cascaderOptions?: { label: string; value: string | number; children?: unknown[]; disabled?: boolean }[];
  transferData?: { key: string | number; title: string; description?: string; disabled?: boolean }[];
  multiple?: boolean;
  changeOnSelect?: boolean;
  separator?: string;
  defaultValue?: unknown;
  // Numeric input contract
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  currency?: string;
  otpLength?: number;
  locale?: string;
  scale?: '100' | '1';
  // 日期输入策略与数值上下限分离，不隐式转换时区。
  dateInput?: DateInputOptions;
  // File upload contract
  accept?: string;
  maxSize?: number;
  // Relation support
  resource?: string;       // related resource name
  optionLabel?: string;    // field to use as label
  optionValue?: string;    // field to use as value
  // Array support
  subFields?: FieldDefinition[]; // nested fields for array types
  // Validation
  validate?: (value: unknown, values?: Record<string, unknown>) => string | null;
  // Value conversion hooks
  convertValue?: (value: unknown, values: Record<string, unknown>) => unknown;
  transform?: (value: unknown, values: Record<string, unknown>) => unknown;
  // Grouping
  group?: string;
  /**
   * 声明式排版，与 schema `layout` 使用同一投影规则。
   * 只影响 AutoForm 呈现，不参与校验和提交。
   */
  layout?: {
    type: 'grid' | 'section' | 'steps';
    title?: string;
    description?: string;
    columns?: 1 | 2 | 3 | 4;
    span?: 1 | 2 | 3 | 4;
    step?: number;
  };
}

// ─── Resource Type Registry ───────────────────────────────────

/**
 * Extend this interface via declaration merging to register resource types.
 * Query and mutation hooks infer data from explicit resource names.
 * Extend ResourceInputMap as well to infer mutation payloads.
 *
 * @example
 * ```ts
 * declare module '@svadmin/core' {
 *   interface ResourceTypeMap {
 *     users: { id: string; name: string; email: string }
 *     posts: { id: string; title: string; content: string }
 *   }
 * }
 *
 * // Now hooks auto-infer:
 * const list = useList({ resource: 'users' })
 * // list.data?.data -> { id: string; name: string; email: string }[] | undefined
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ResourceTypeMap {}

/** Extend alongside ResourceTypeMap to register create/update/delete payloads. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ResourceInputMap {}

export type ResourceInputOperation = 'create' | 'update' | 'delete';

/** Unregistered inputs retain the legacy dynamic payload contract. */
export type InferResourceInput<R extends string, O extends ResourceInputOperation> =
  R extends keyof ResourceInputMap
    ? O extends keyof ResourceInputMap[R] ? ResourceInputMap[R][O] : never
    : O extends 'delete' ? Record<string, unknown> | undefined : Record<string, unknown>;

/** When ResourceTypeMap is empty → string; otherwise → registered keys */
export type KnownResources = keyof ResourceTypeMap extends never
  ? string
  : Extract<keyof ResourceTypeMap, string>

/** Infer data type from resource name. Falls back to Record<string, unknown> for unregistered resources */
export type InferData<R extends string> = R extends keyof ResourceTypeMap
  ? ResourceTypeMap[R]
  : Record<string, unknown>

// Map interface models without adding an index signature; distribute over unions.
type RecordShape<T> = T extends object ? { [K in keyof T]: T[K] } : never;

/** @internal Normalized record shape for resource-aware hook signatures. */
export type ResourceRecord<R extends string> = RecordShape<InferData<R>>;
