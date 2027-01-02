/**
 * `@svadmin/core/kernel` — Zero-DOM / Zero-IO 纯 TypeScript 微内核入口。
 *
 * 严格约束（由 `tsconfig.strict.json` `"types": []` 与 `nextgen-kernel.test.ts` AST 检查双门禁守卫）：
 * 不包含任何 `window` / `document` / `indexedDB` / `postcss` / `jspdf` / `graphql` / `papaparse` / `fflate`
 * 等重型或浏览器独占依赖，可直接运行于 Bun、QuickJS、Cloudflare Worker 及 GPUI 原生宿主。
 */
export {
  HttpError,
  UndoError,
  DeleteManyPartialError,
  CRUD_FIELD_OPERATORS,
  isCrudFieldOperator,
} from './types';
export type {
  HttpErrorOptions,
  ValidationErrors,
  BaseRecord,
  CursorPageInfo,
  Pagination,
  Sort,
  CrudOperator,
  FieldFilter,
  LogicalFilter,
  Filter,
  GetListParams,
  GetListResult,
  GetOneParams,
  GetOneResult,
  GetManyParams,
  GetManyResult,
  CreateParams,
  CreateResult,
  CreateManyParams,
  CreateManyResult,
  UpdateParams,
  UpdateResult,
  UpdateManyParams,
  UpdateManyResult,
  DeleteParams,
  DeleteResult,
  DeleteManyParams,
  DeleteManyResult,
  CustomParams,
  CustomResult,
  DataProvider,
  AuthProvider,
  NotificationProvider,
  MutationMode,
  ResourceTransportConfig,
  ResourceAdapterConfig,
  ResourceProviderConfig,
  ResourceDefinition,
  MenuItem,
  DateInputOptions,
  FieldDefinition,
  ResourceTypeMap,
  ResourceInputMap,
  ResourceInputOperation,
  InferResourceInput,
  KnownResources,
  InferData,
  ResourceRecord,
} from './types';

export {
  ok,
  err,
  isOk,
  isErr,
  unwrapResult,
  unwrapOr,
  mapResult,
  mapErr,
  flatMapResult,
  matchResult,
  fromThrowable,
  fromPromise,
} from './result';
export type { Ok, Err, Result } from './result';

export {
  ValidationError,
  ConflictError,
  AuthError,
  NetworkError,
  ContractDecodingError,
  NotFoundError,
  ServerInternalError,
  BadRequestError,
  RateLimitError,
  UnavailableError,
  CancelledError,
  AbortedError,
  UndoneError,
  matchError,
  toDomainError,
} from './domain-errors';
export type {
  ConflictErrorOptions,
  AuthErrorOptions,
  NetworkErrorOptions,
  ContractDecodingErrorOptions,
  NotFoundErrorOptions,
  ServerInternalErrorOptions,
  DomainError,
  DomainErrorTag,
  ErrorPattern,
} from './domain-errors';

export { definedOptions, definedReactiveOptions } from './defined-options';
export type { DefinedOptions } from './defined-options';

export {
  normalizeValueEnum,
  resolveValueEnumEntry,
  valueEnumToOptions,
} from './value-enum';
export type {
  ValueEnumStatus,
  ValueEnumItem,
  ValueEnumMap,
  NormalizedValueEnumEntry,
} from './value-enum';

export {
  createProviderBundle,
  createTenantCacheKey,
  defaultTenantAdapter,
  isTenantCacheKey,
  resolveTenantProviderMeta,
  withProviderMeta,
  withTenantDataProvider,
} from './provider-bundle';
export type {
  DataProviderInput,
  ProviderBundle,
  ProviderMetaInput,
  ProviderMetaResolver,
  TenantAdapter,
  TenantCacheIdentity,
  TenantCacheKey,
  TenantContext,
  TenantId,
} from './provider-bundle';

export {
  defineResource,
  resolveResourceContract,
  getContractFormFields,
  inspectContractFields,
  withContractProjection,
  contractKey,
  validateContractId,
  closeContractSchema,
} from './resource-contract';
export type {
  ContractInspectedField,
  ContractFormAction,
  ContractFormDraft,
  ContractFormValues,
  ContractProjectionOptions,
  ResourceContract,
  ContractSchemas,
  ContractRecord,
  ContractId,
  ContractInput,
  SafeSchema,
  SchemaValue,
} from './resource-contract';

export { defineCommand, safeCommandDiagnostic } from './command-contract';
export type {
  CommandContract,
  CommandInput,
  CommandOutput,
  CommandErrorDiagnostic,
  CommandErrorDiagnostics,
  CommandDiagnostics,
} from './command-contract';

export {
  defineDomainAction,
  executeDomainAction,
  createInMemoryIdempotencyStore,
  computeCanonicalJsonDigest,
} from './domain-action';
export type {
  DomainActionApprovalGrant,
  DomainActionConfig,
  DomainActionContext,
  DomainActionContract,
  DomainActionHandler,
  DomainActionIdempotencyStore,
  DomainActionOptimisticHook,
  DomainActionOutcome,
  DomainActionProvenance,
  DomainActionRequest,
  ExecuteDomainActionOptions,
  IdempotencyRecord,
} from './domain-action';

export {
  streamList,
  createMemorySyncStorage,
  createLocalFirstSyncEngine,
} from './sync-stream';
export type {
  StreamListChunk,
  StreamingDataProvider,
  StreamListOptions,
  LocalSyncOperation,
  LocalOutboxMutation,
  LocalSyncStorageAdapter,
  LocalSyncConflictPolicy,
  LocalSyncConflictResolver,
  LocalFirstSyncEngineOptions,
  LocalSyncMutateInput,
  LocalSyncPushSummary,
  LocalFirstSyncEngine,
} from './sync-stream';

export {
  defineAdminConfig,
  defineSvadminPlugin,
  resolveAdminConfig,
  assertAdminConfig,
  toAdminContextSource,
  normalizeAdminResource,
} from './admin-config';
export type {
  AdminConfig,
  AdminConfigDiagnostic,
  AdminConfigDiagnosticCode,
  AdminConfigInput,
  AdminPluginCapability,
  AdminPluginContribution,
  AdminPluginDescriptor,
  AdminPluginDocs,
  AdminResourceDefinition,
  AdminResourceInput,
  ResolvedAdminConfig,
  ResolvedAdminContextSource,
} from './admin-config';

export { buildAdminManifest } from './admin-manifest';
export type {
  AdminManifest,
  AdminManifestField,
  AdminManifestPlugin,
  AdminManifestProject,
  AdminManifestResource,
} from './admin-manifest';
