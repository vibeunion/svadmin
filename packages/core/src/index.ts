// Core barrel exports
export { decodeApprovalRecord, decodeApprovalList, decodeApprovalTransition, decodeApprovalReceipt, ApprovalContractError } from './approval-contract';
export type { ApprovalRecord, ApprovalTransition, ApprovalList, ApprovalReceipt, ApprovalProvider } from './approval-contract';

export {
  setDataProvider, getDataProvider, getDataProviderForResource, getDataProviderNames,
  setAuthProvider, getAuthProvider,
  setResources, getResources, getResource,
  setRouterProvider, getRouterProvider,
  setLiveProvider, getLiveProvider,
  setTaskProvider, getTaskProvider,
  setStorageProvider, getStorageProvider,
  createAdminContext, provideAdminContext, getAdminContext, captureAdminContext,
  provideTenantContext, getTenantContext, getProviderBundle,
  resetContext,
} from './context.svelte';
export type { DataProviderInput, AdminContextSource, AdminContextValue, AdminContextAccessor, ResolvedProviderBundle } from './context.svelte';
export {
  createProviderBundle,
  createTenantCacheKey,
  defaultTenantAdapter,
  isTenantCacheKey,
  resolveTenantProviderMeta,
  withProviderMeta,
  withTenantDataProvider,
} from './provider-bundle';
export {
  dataQueryMatches,
  isQueryKey,
  keys,
  parseQueryKey,
  queryKeyMatches,
  queryKeys,
} from './query-keys';
export type {
  DataQueryMatcher,
  QueryDescriptor,
  QueryKey,
  QueryKeysBuilder,
  QueryKeysContext,
  QueryMatcher,
} from './query-keys';
export type {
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
  useApiUrl,
  useNavigation, useGo, useBack,
  useGetToPath, useLink,
  useMutationMode, useWarnAboutChange, useSyncWithLocation, useMeta,
  useResource, useResourceParams, useKeys,
  useModal, useDrawer,
  useOvertime, useLoadingOvertime,
  useTitle,
  useNotification,
  useMenu, useBreadcrumb,
  createThemedLayoutContext, provideThemedLayoutContext, useThemedLayoutContext,
  resetSidebarCollapsed,
} from './hooks.svelte';
export type { ThemedLayoutContext, ThemedLayoutContextOptions } from './hooks.svelte';
export {
  useList, useSimpleList, useOne, useShow, useMany, useInfiniteList, useSelect, useTable,
  useCreate, useUpdate, useDelete, useCreateMany, useUpdateMany, useDeleteMany, useForm,
  useInvalidate,
} from './strict-hooks.svelte';
export { useEditableTable } from './editable-table.svelte';
export { createEditableTableController } from './editable-table';
export type { EditableTableSnapshot } from './editable-table';
export { defineResource, getContractFormFields, withContractProjection } from './resource-contract';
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
  MicroAppRegistration,
  ResolvedAdminConfig,
  ResolvedAdminContextSource,
} from './admin-config';
export { provideAdminConfig } from './admin-config-runtime.svelte';
export { provideResourceScope } from './resource-scope.svelte';
export type { ResourceScope } from './resource-scope.svelte';
export { buildAdminManifest } from './admin-manifest';
export type {
  AdminManifest,
  AdminManifestField,
  AdminManifestPlugin,
  AdminManifestProject,
  AdminManifestResource,
} from './admin-manifest';
export { UpdateManyPartialError } from './update-many-contract';
export { CreateManyPartialError } from './create-many-contract';
export type { ContractCreateOptions as UseCreateOptions } from './create-hooks.svelte';
export type { ContractCreateParams as UseCreateMutateParams } from './create-contract';
export type { ContractUpdateOptions as UseUpdateOptions } from './update-hooks.svelte';
export type { ContractUpdateParams as UseUpdateMutateParams } from './update-contract';
export type { ContractDeleteOptions as UseDeleteOptions } from './delete-hooks.svelte';
export type { ContractDeleteParams as UseDeleteMutateParams } from './delete-contract';
export type { ContractFormAction, ContractFormDraft, ContractFormValues } from './resource-contract';
export type { AutoSaveOptions, AutoSaveState, AutoSaveStatus } from './contract-form.svelte';
export type { ContractProjectionOptions } from './resource-contract';
export type { ResourceContract, ContractSchemas, ContractRecord, ContractId, ContractInput } from './resource-contract';
export type { ContractFilter, ContractSort } from './strict-hooks.svelte';
export { defineCommand } from './command-contract';
export type { CommandContract, CommandInput, CommandOutput, CommandErrorDiagnostic, CommandErrorDiagnostics,
  CommandDiagnostics } from './command-contract';
export { useCustom, useCustomMutation } from './strict-command-hooks.svelte';
export {
  matchRoute,
  navigate,
  navigateWithProvider,
  currentPath,
  currentPathWithProvider,
  formatLink,
  formatLinkWithProvider,
  setActiveRouterProvider,
  beforeEach,
  afterEach,
  createScopedRouterGuards,
  attachRouterGuards,
  resetRouter,
} from './router';
export type {
  AfterRouteGuard,
  AttachRouterGuardsOptions,
  RouteGuard,
  RouterGuardsScope,
} from './router';
export {
  appendListQuery,
  appendListQueryFromPath,
  readURLState,
  sanitizeListQueryParams,
  writeURLState,
} from './url-sync';
export { setAccessControlProvider, getAccessControlProvider, getAccessControlOptions, resetAccessControlProvider, canAccessAsync, createFeatureGate } from './permissions.svelte';
export {
  canonicalPermission,
  createPermissionAccessControlProvider,
  decodePermissionCatalog,
  decodePermissionSnapshot,
} from './permission-catalog';
export type {
  PermissionCatalog,
  PermissionCatalogBinding,
  PermissionProjectionOptions,
  PermissionSnapshot,
} from './permission-catalog';
export { useLive, useSubscription, usePublish } from './live.svelte';
export { createAblyLiveProvider } from './adapters/ably';
export type { AblyAdapterOptions, AblyChannelLike, AblyClientLike, AblyMessage } from './adapters/ably';
export { createFirebaseLiveProvider } from './adapters/firebase';
export type { FirebaseAdapterOptions, FirebaseLiveTransport } from './adapters/firebase';
export { createGraphQLSubscriptionLiveProvider } from './adapters/graphql-subscription';
export type { GraphQLSubscriptionTransport } from './adapters/graphql-subscription';
export {
  toast,
  configureToast,
  getToastConfig,
  getToastQueue,
  consumeToastQueue,
  getPromiseQueue,
  consumePromiseQueue,
  getToasts,
  removeToast,
  resetToast,
} from './toast.svelte';
export type { ToastGlobalConfig } from './toast.svelte';
export {
  notify,
  notifyWithProvider,
  closeNotification,
  setNotificationProvider,
  getNotificationProvider,
} from './notification.svelte';
export type { NotificationParams } from './notification.svelte';
export { t, translateForLocale, setLocale, switchLocaleAsync, getLocale, getAvailableLocales, addTranslations, useTranslation, setI18nProvider, getI18nProvider, createI18nScope, provideI18nScope, getI18nScope, resetI18n } from './i18n.svelte';
export type { I18nParams, I18nParamValue, I18nProvider, I18nScope, I18nScopeOptions, SwitchLocaleOptions } from './i18n.svelte';
export { buildPivot, buildPivotCacheKey, buildPivotDrilldown, buildPivotExportRequest, decodePivotResult, snapshotPivotQuery, snapshotPivotExportTaskResult, formatPivotValue, PIVOT_LIMITS } from './pivot';
export type { PivotAggregation, PivotCache, PivotDimension, PivotDimensionValue, PivotOptions, PivotPayload, PivotProvider, PivotQuery, PivotResult, PivotDrilldown, PivotExportRequest, PivotExportTaskResult } from './pivot';
export { civilDateTimeToInstant, parseDateTimeInstant, formatCivilDateTime } from './date-time';
export type { DateTimeValueMode, DateTimeDisambiguation } from './date-time';
export {
  formatAdminCopy,
  formatAdminCurrency,
  formatAdminDate,
  formatAdminEllipsis,
  formatAdminEmDash,
  formatAdminEnglishPunctuation,
  formatAdminLessThanOrEqual,
  formatAdminNumber,
  formatAdminNumericRange,
  formatAdminPercent,
  formatAdminTime,
  spaceCjkLatin,
} from './copy-format';
export type {
  AdminCurrencyOptions,
  AdminDateOptions,
  AdminNumberOptions,
  AdminPercentOptions,
  AdminTimeOptions,
} from './copy-format';
export { validateGantt, GANTT_LIMITS } from './gantt';
export type { GanttTaskShape, GanttValidationError } from './gantt';
export { audit, auditWithProvider, writeAuditEntry, recordMutationRollback, setAuditHandler, setAuditLogProvider, getAuditLogProvider, withValidatedAuditProvider, AuditError } from './audit';
export { useLog, useLogList } from './audit-hooks.svelte';
export type { UseLogOptions, UseLogMutation, UseLogListOptions, UseLogListResult } from './audit-hooks.svelte';
export type { AuditLogProvider, AuditLogTransport, AuditCreateParams, AuditQueryParams, AuditDraft } from './audit';
export { TaskError } from './task-contract';
export { withValidatedTaskProvider } from './task-provider';
export type { TaskTransport } from './task-provider';
export type {
  ApiCredentialSummary,
  CreatedApiCredential,
  CredentialProvider,
  EnterpriseActionError,
  EnterpriseActionResult,
  EnterpriseRequestContext,
  EnterpriseRequestContextInput,
  EnterpriseProviderRequestContext,
  StrictEnterpriseRequestContext,
  EnterpriseSecurityEvent,
  EnterpriseSecurityPolicy,
  IdentityGovernanceProvider,
  IdentityProviderProtocol,
  IdentityProviderStatus,
  IdentityProviderSummary,
  MfaState,
  Organization,
  OrganizationProvider,
  SessionInfo,
  SessionProvider,
  WebhookSummary,
} from './enterprise';
export { assertEnterpriseRequestContext, createEnterpriseRequestContext } from './enterprise';
export {
  DashboardContractError, decodeDashboardQuery, decodeDashboardSnapshot,
  type DashboardDrilldown, type DashboardMetric, type DashboardProvider, type DashboardQuery,
  type DashboardSnapshot, type DashboardTimeRange, type DashboardWidget,
} from './dashboard-contract';
export { setChatProvider, getChatProvider, setChatContext, getChatContext, setAgentProvider, getAgentProvider, registerApproval, resolveApproval, hasPendingApprovals, resetChatProvider, defineAdminTool, decodeAdminToolArgs, executeAdminTool, projectAdminToolSchema } from './chatProvider.svelte';
export { ENTERPRISE_MATURITY, enterpriseMaturityFor } from './enterprise-maturity';
export type {
  EnterpriseMaturityEntry,
  EnterpriseMaturityStatus,
  EnterpriseMaturityTier,
} from './enterprise-maturity';
export type {
  ChatProvider, ChatMessage, ChatMessagePart, ChatContext, ChatAttachment, ChatSource,
  MessageStatus, ToolState, AgentProvider, AgentEvent, AgentOptions, ApprovalResponseOptions,
  AdminTool, ToolResult,
} from './chatProvider.svelte';
export { THEME_STORAGE_KEY, COLOR_THEME_STORAGE_KEY, provideThemeScope, getTheme, setTheme, toggleTheme, getResolvedTheme, getColorTheme, setColorTheme, getColorThemes, configureTheme, getThemeConfig, clearCssOverrides, builtinPresets, registerColorPreset, getColorPresets, registerColorTheme, exportColorThemes, importColorThemes, registerThemeOwner, updateThemeOwner, unregisterThemeOwner, resetTheme } from './theme.svelte';
export { deriveColorPreset, deriveSemanticColorScale, exportThemeTokens, generateColorScale, hexContrastRatio, hexLuminance, hexToOklch, interactionRamps, oklchToHex, parseThemeTokens, pickReadableForeground, withPrimaryInteractionRamps } from './color-scale';
export type { ColorScaleStep, DerivedColorPreset, InteractionRamps, ThemeTokenDocument } from './color-scale';
export type { ThemeMode, ThemeLayoutPreset, ColorTheme, BuiltinColorTheme, ThemeStrategy, ThemeConfig, ColorPreset, ThemeOwnerOptions, ThemeOwnerToken, ThemeScope } from './theme.svelte';
export { setUnsavedChanges, getUnsavedChanges, initUnsavedChangesNotifier, resetUnsavedChanges } from './unsaved-changes.svelte';
export { setAdminOptions, getAdminOptions, getTextTransformers } from './options.svelte';
export type { AdminOptions, TextTransformers, OvertimeConfig } from './options.svelte';
export { checkError } from './hook-utils.svelte';
export type { NotificationConfig, OvertimeOptions, OvertimeResult, LiveSubscriptionParams } from './hook-utils.svelte';
export { createCursorPageCache, createCursorProvider } from './cursor-provider';
export { createCursorListController, CursorListError } from './cursor-list-controller';
export type { CursorListController, CursorListState, CursorListRequestOptions } from './cursor-list-controller';
export type { CursorPage, CursorPageCache, CursorPageFetcher, CursorProvider, CursorProviderInput } from './cursor-provider';

export { CRUD_FIELD_OPERATORS, DeleteManyPartialError, HttpError, UndoError, isCrudFieldOperator } from './types';
export {
  FILTER_PROVIDER_IDS,
  PROVIDER_FILTER_CAPABILITIES,
  assertFiltersExecutable,
  providerSupportsOperator,
} from './provider-filter-capabilities';
export type { FilterProviderId, ProviderFilterCapability } from './provider-filter-capabilities';
export { withResourceSchemas } from './resource-schemas';
export type { ResourceSchemas, ResourceSchemaMap, InferSchemaResourceMap, InferSchemaInputMap } from './resource-schemas';
export type {
  DataProvider, AuthProvider, NotificationProvider, MutationMode,
  ValidationErrors, HttpErrorOptions, CrudOperator, LogicalFilter, FieldFilter,
  CustomParams, CustomResult,
  GetListParams, GetListResult,
  GetOneParams, GetOneResult,
  GetManyParams, GetManyResult,
  CreateParams, CreateResult,
  CreateManyParams, CreateManyResult,
  UpdateParams, UpdateResult,
  UpdateManyParams, UpdateManyResult,
  DeleteParams, DeleteResult,
  DeleteManyParams, DeleteManyResult,
  Pagination, Sort, Filter, Identity, CursorPageInfo,
  ResourceDefinition, ResourceProviderConfig, ResourceTransportConfig, ResourceAdapterConfig,
  FieldDefinition, DateInputOptions, MenuItem, AppListItem,
  AuthActionResult, CheckResult,
  ResourceTypeMap, ResourceInputMap, ResourceInputOperation, InferResourceInput, KnownResources, InferData,
  BaseRecord, Role, AuditLog
} from './types';
export type { InvalidateScope } from './options.svelte';
export type { LiveProvider, LiveEvent, LiveMode } from './live.svelte';
export type { Action, CanParams, CanResult, AccessControlProvider, RegisteredAccessControlProvider, AccessControlOptions, FeatureGateConfig, FeatureGateUser } from './permissions.svelte';
export type { AuditEntry, AuditHandler, AuditAction } from './audit';
export { useCan } from './useCan';
export type { UseCanOptions, UseCanResult } from './useCan';
export { createCaslAccessControl } from './adapters/casl';
export { createCasbinAccessControl } from './adapters/casbin';
export { createCerbosAccessControl } from './adapters/cerbos';
export type { CerbosAdapterOptions, CerbosOptions, CerbosPrincipal } from './adapters/cerbos';
export { createPermitAccessControl } from './adapters/permit';
export type { PermitAdapterOptions, PermitOptions } from './adapters/permit';
export type { CasbinAdapterOptions } from './adapters/casbin';
export { downloadData, toCsv, toJson, toXlsx, toXlsxBytes, toPdfBytes, parseCSV } from './data-transfer.svelte';
export type { DownloadDataOptions, PdfColumnDefinition, ToXlsxBytesOptions, ToPdfBytesOptions, XlsxColumnDefinition, XlsxSheetInput } from './data-transfer.svelte';
export { parseSpreadsheetClipboard, serializeSpreadsheetClipboard } from './spreadsheet-clipboard';
export { parseSpreadsheetWorkbook, serializeSpreadsheetWorkbook, snapshotSpreadsheetWorkbook, SPREADSHEET_WORKBOOK_LIMITS } from './spreadsheet-workbook';
export type { SpreadsheetCellFormat, SpreadsheetSheet, SpreadsheetWorkbook } from './spreadsheet-workbook';
export { FILTER_COLLECTION_LIMIT, isNumericFilterField, isCollectionFilterOperator,
  filterOperatorsForField, isFilterScalarValue, isFilterCollectionValue } from './filter-values';
export {
  assertSchemaFormSchema, prepareSchemaFormValue, readSchemaFormPath,
  matchesSchemaFormCondition, isSchemaFormNodeVisible, validateSchemaFormValue,
  resolveDeclaredFieldLayout, resolveSchemaFormLayout,
} from './schema-form';
export type {
  SchemaFormScalar, SchemaFormCondition, SchemaFormLayout, SchemaFormLayoutPlan, SchemaFormSchema,
  SchemaFormValidationError,
} from './schema-form';
export {
  auditThemeContrast, exportDtcgTheme, failingContrastChecks, parseDtcgTheme, presetFromDtcg,
} from './theme-dtcg';
export type { ContrastCheck, DtcgColorToken, DtcgIssue, DtcgTheme, DtcgThemeDocument } from './theme-dtcg';
export { useExport } from './export-hooks.svelte';
export { snapshotExportTaskResult, downloadExportArtifact, safeArtifactUrl } from './export-format';
export type { ExportTaskResult } from './export-format';
export type { UseExportOptions } from './export-hooks.svelte';
export { useImport } from './import-hooks.svelte';
export type { ImportArtifact, ImportArtifactProvider, ImportTaskResult, ImportPreviewFailure, ImportPreviewResult } from './import-contract';
export { snapshotImportArtifact, snapshotImportTaskResult, invalidImportPreviewFailure } from './import-contract';
export { IMPORT_LIMITS, parseImportRows } from './import-contract';
export type { UseImportOptions, ImportProgress, ImportResult } from './import-hooks.svelte';
export type { ExportFormat } from './data-transfer.svelte';
export {
  useLogin, useLogout,
  useRegister, useForgotPassword, useUpdatePassword,
  useUpdateIdentity, useUpdateProfile,
  useGetIdentity, useIsAuthenticated,
  useOnError, usePermissions,
  getLogoutVersion, resetLogoutVersion,
  captureAuthLiveScope as captureAuthSession,
} from './auth-hooks.svelte';
export type { AuthNotificationOptions } from './auth-hooks.svelte';
export { AuthQueryError, AuthErrorHandlingError, decodeAuthCheck, decodeAuthErrorResult, decodeIdentity } from './auth-query-contract';
export type { AuthErrorHandlingResult, AuthErrorResult } from './auth-query-contract';
export { AuthMutationError, decodeAuthAction } from './auth-mutation-contract';
export { decodeCanResult } from './access-control-contract';
export { snapshotLiveEvent } from './live-transport';
export { useResourceContract } from './resource-binding.svelte';
export { PermissionHintsError } from './permission-hints-contract';
export type { PermissionHints } from './permission-hints-contract';
export {
  useSubmitTask,
  useTask,
  useTaskList,
  useTaskSubscription,
} from './task-hooks.svelte';
export type { UseSubmitTaskOptions, UseSubmitTaskMutateParams } from './task-hooks.svelte';
export { useParsed, resetGlobalPath, syncGlobalPath } from './useParsed.svelte';
export type { UseStepsFormOptions, UseStepsFormReturn } from './useStepsForm.svelte';
export { useStepsForm } from './useStepsForm.svelte';
export { createHashRouterProvider, createHistoryRouterProvider } from './router-provider';
export type { RouterNavigationResult, RouterProvider } from './router-provider';
export {
  inferFieldType,
  inferResource,
  generateTypeBoxSchemaCode,
  generateListPageCode,
  generateCreatePageCode,
  generateEditPageCode,
  generateShowPageCode,
  generateResourceCode,
  generateResourceContractCode,
  generateComponentCode,
  generateResourceBundle,
} from './inferencer';
export type { InferResult, InferReview, InferReviewWarning, InferReviewWarningCode } from './inferencer';
export { createMockDataProvider } from './mock-provider';
export type { MockDataProviderOptions, MockDataProviderInstance } from './mock-provider';
export { createWebSocketLiveProvider } from './live-websocket';
export type { WebSocketFactory, WebSocketLike, WebSocketLiveProviderOptions } from './live-websocket';
export { createSSELiveProvider } from './live-sse';
export type { SSELiveProviderOptions } from './live-sse';
export {
  inferFromOpenAPI,
  extractOpenApiOperations,
  extractOpenApiSecuritySchemes,
} from './inferencer-openapi';
export type {
  InferFromOpenAPIOptions,
  OpenApiOperationInfo,
  OpenApiPaginationEnvelope,
  OpenApiParameterInfo,
} from './inferencer-openapi';
export { inferFromDatabaseColumns, inferFromJSONSchema } from './inferencer-schema';
export type { DatabaseColumnMeta, InferFromDatabaseOptions, JSONSchemaInput, JSONSchemaProperty } from './inferencer-schema';
export { inferFromGraphQL, parseGraphQLSDL, GRAPHQL_INTROSPECTION_QUERY } from './inferencer-graphql';
export type {
  InferFromGraphQLOptions, GraphQLIntrospectionSchema, GraphQLSchemaBody, GraphQLTypeDescriptor,
  GraphQLFieldDescriptor, GraphQLInputValueDescriptor, GraphQLTypeRef,
  GraphQLOperationArgument, GraphQLOperationDefinition, GraphQLOperationKind, GraphQLPaginationShape, GraphQLParsedDocument,
} from './inferencer-graphql';
export {
  getDefaultFilter, getDefaultSortOrder,
  unionFilters, unionSorters,
  file2Base64, generateDefaultDocumentTitle,
  deriveValidator,
  createTypeBoxValidator,
} from './helpers';
export type { TypeBoxValidatorLike } from './helpers';
export type {
  StrictUseListOptions as UseListOptions,
  StrictUseOneOptions as UseOneOptions,
  StrictUseManyOptions as UseManyOptions,
  StrictUseInfiniteListOptions as UseInfiniteListOptions,
  StrictUseSelectOptions as UseSelectOptions,
  StrictUseDeleteManyOptions as UseDeleteManyOptions,
  StrictUseDeleteManyMutateParams as UseDeleteManyMutateParams,
  StrictUseCreateManyMutateParams as UseCreateManyMutateParams,
  StrictUseUpdateManyMutateParams as UseUpdateManyMutateParams,
  StrictUseFormOptions as UseFormOptions,
  StrictUseFormReturn as UseFormReturn,
} from './strict-hooks.svelte';
export type {
  TaskProvider,
  TaskDateValue,
  TaskMessageValue,
  TaskRecord,
  SubmitTaskOptions,
  TaskHandle,
  TaskListResult,
  TaskSubscription,
} from './types';

// HTTP fetch utilities
export { createFetchWithInterceptor, fetchWithInterceptor } from './http';
export type { FetchWithInterceptor, FetchWithInterceptorOptions } from './http';

// Product planning contracts keep business decisions separate from resources, pages and menus.
export {
  PRODUCT_PLAN_SCHEMA_VERSION,
  ProductPlanValidationError,
  parseProductPlan,
  validateProductPlan,
} from './product-plan';
export type {
  ProductAction,
  ProductBrief,
  ProductDisclosure,
  ProductField,
  ProductFrequency,
  ProductId,
  ProductMenuNode,
  ProductMenuPlacement,
  ProductNavigationNode,
  ProductPageKind,
  ProductPlan,
  ProductPlanValidationIssue,
  ProductPlanValidationResult,
  ProductPriority,
  ProductResource,
  ProductRole,
  ProductSurface,
  ProductWorkflow,
} from './product-plan';
export {
  buildProductNavigation,
  flattenVisibleProductNavigation,
  buildProductMenuItems,
} from './product-navigation';
export type {
  ProductNavigationContext,
  ProductMenuOptions,
} from './product-navigation';
export { buildProductPagePlan } from './product-pages';
export type { ProductPagePlan, ProductPageSection } from './product-pages';
export { formatProductPreview, runProductPipeline } from './product-pipeline';
export type { ProductPipelineInput, ProductPipelineOutput } from './product-pipeline';
export { reviewProductPlan } from './product-review';
export type { ProductReviewIssue, ProductReviewMetrics, ProductReviewReport, ProductReviewSeverity } from './product-review';

// High-Rigor Typed Result, Domain Errors & Resilience
export {
  ok, err, isOk, isErr, unwrapResult, unwrapOr,
  mapResult, mapErr, flatMapResult, matchResult,
  fromThrowable, fromPromise,
} from './result';
export type { Result, Ok, Err } from './result';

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
  DomainError,
  DomainErrorTag,
  ErrorPattern,
  ConflictErrorOptions,
  AuthErrorOptions,
  NetworkErrorOptions,
  ContractDecodingErrorOptions,
  NotFoundErrorOptions,
  ServerInternalErrorOptions,
} from './domain-errors';

export {
  ConcurrencyLimitClearedError,
  createConcurrencyLimiter,
  withRetry,
  wrapDataProviderWithResult,
} from './resilience';
export type {
  ConcurrencyLimiter,
  RetryOptions,
  SafeDataProvider,
} from './resilience';

export { useStorage } from './storage-hooks.svelte';
export type {
  StorageProvider,
  StorageUploadOptions,
  StorageUploadResult,
  StoragePresignedUrlOptions,
  StorageFileItem,
  StorageListOptions,
} from './storage-contract';

export {
  ErrorShowType,
  BizError,
  createRequestClient,
  cancelAll,
} from './request';
export type {
  CsrfHeaderOption,
  ErrorShowTypeValue,
  RequestConfig,
  ResolvedRequestConfig,
  ShouldRetryPredicate,
  RequestResponseType,
  ResponseEnvelopeConfig,
  ParamsSerializer,
  RequestProgressEvent,
  InterceptorManager,
  RequestBizErrorInfo,
  RequestInterceptor,
  ResponseInterceptor,
  ErrorInterceptor,
  RequestErrorConfig,
  RequestClientOptions,
  RequestClient,
} from './request';

export {
  provideInitialState,
  useInitialState,
} from './initial-state.svelte';
export type { InitialStateController } from './initial-state.svelte';

export {
  dismissToast,
  getToastDismissQueue,
  consumeToastDismissQueue,
} from './toast.svelte';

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
  useRequest,
  provideRequestCache,
  getCurrentRequestSignal,
  getCache,
  setCache,
  clearCache,
  clearRequestCache,
  invalidateRequestCache,
  resolveRequestCacheKey,
  resolveDataState,
} from './useRequest.svelte';
export type {
  BlockingRequestDataState,
  InvalidateRequestCacheOptions,
  RequestCacheKeyResolver,
  RequestCacheMatcher,
  RequestDataStateKind,
  RequestStateLike,
  ResolveDataStateOptions,
  ResolvedRequestDataState,
  UseRequestOptions,
  UseRequestResult,
  RequestCacheEntryView,
  SetRequestCacheOptions,
  RequestCacheStore,
} from './useRequest.svelte';
export {
  usePagination,
  useLoadMore,
} from './useRequest-pro.svelte';
export type {
  PaginationServiceParams,
  PaginationState,
  UsePaginationOptions,
  UsePaginationResult,
  LoadMoreData,
  LoadMoreServiceParams,
  UseLoadMoreOptions,
  UseLoadMoreResult,
} from './useRequest-pro.svelte';

export { createRouteTabs } from './route-tabs.svelte';
export type { RouteTabEntry, RouteTabOpenInput, CreateRouteTabsOptions } from './route-tabs.svelte';

export { registerModel, provideModels, useModel, useModelValue, clearRegisteredModels } from './model.svelte';
export type { ModelFactory, ModelRegistry } from './model.svelte';

export {
  provideDictProvider,
  provideDictBatchProvider,
  useDict,
  useDicts,
  dictItemsToValueEnum,
  clearDictCache,
} from './dict.svelte';
export type {
  DictItem,
  DictProvider,
  DictBatchProvider,
  ProvideDictProviderOptions,
  UseDictOptions,
  UseDictResult,
  UseDictsResult,
} from './dict.svelte';

export { provideAccess, useAccess, canAccess } from './access.svelte';
export type { AccessMap, AccessFactory, AccessPredicate, AccessRuleValue } from './access.svelte';

export {
  getLocaleDirection,
  getLocaleDisplayName,
  getLocaleMetadata,
  isRtlLocale,
  loadLocalePack,
  preloadLocalePacks,
  LOCALE_DISPLAY_NAMES,
  LOCALE_METADATA,
  resolveExtraLocaleCode,
  RTL_LOCALES,
} from './locales/loader';
export type { LoadLocalePackOptions, PreloadLocalePacksTarget } from './locales/loader';
export type { ExtraLocaleCode, LocaleCode, LocaleDirection, LocaleMetadata } from './locales/meta';

export {
  clearMicroAppLifeCycles,
  createMicroAppBridge,
  createMicroAppRuntime,
  createSandboxWindow,
  getMicroApps,
  initGlobalState,
  loadRemoteEntry,
  matchMicroApp,
  mountMicroApp,
  mountRemoteMicroApp,
  prefetchApps,
  registerMicroApp,
  registerMicroAppLifeCycles,
  resetMicroApps,
  scopeCss,
  syncMicroAppRoute,
  unmountMicroApp,
  unregisterMicroApp,
  updateMicroAppProps,
} from './micro-app';
export type {
  LoadRemoteEntryOptions,
  MicroAppBridge,
  MicroAppBridgeMessage,
  MicroAppBridgeOptions,
  MicroAppDefinition,
  MicroAppGlobalHook,
  MicroAppGlobalLifecycleHooks,
  MicroAppGlobalState,
  MicroAppGlobalStateActions,
  MicroAppInstance,
  MicroAppLifecycleContext,
  MicroAppLifecycleStatus,
  MicroAppRuntime,
  MountedRemoteMicroApp,
  MountRemoteMicroAppOptions,
  OnGlobalStateChangeCallback,
  PrefetchAppsOptions,
  PrefetchAppTarget,
  RemoteEntryAssets,
  RemoteEntryLink,
  RemoteEntryScript,
  RemoteEntryStyle,
  RemoteMicroAppLifecycleContext,
  RemoteMicroAppLifecycles,
  SandboxCookieIsolationMode,
  SandboxWindow,
  SandboxWindowOptions,
} from './micro-app';

// Controlled browser IndexedDB primitives (scoped drafts, mutation outboxes, auth wipe lifecycle)
export {
  DEFAULT_DRAFT_TTL_MS, DEFAULT_DRAFT_WAL_MAX_BYTES,
  DEFAULT_IDB_DELETE_TIMEOUT_MS, DEFAULT_IDB_OPEN_TIMEOUT_MS,
  DEFAULT_OUTBOX_MAX_ENTRIES, DEFAULT_OUTBOX_TTL_MS, DEFAULT_OUTBOX_WAL_MAX_BYTES,
  SCOPED_DRAFT_WAL_PREFIX, SCOPED_IDB_CHANNEL_NAME, SCOPED_IDB_PREFIX, SCOPED_IDB_REGISTRY_KEY,
  SCOPED_IDB_STORES, SCOPED_IDB_VERSION, SCOPED_OUTBOX_WAL_PREFIX,
  ScopedIdbError, clearEmergencyWalForDatabase, commandDefinition,
  createScopedDraftStore, createScopedOutboxStore, defineDraftContract, defineOutboxContract,
  deleteScopedDatabase, executeCommand, fnv1a64Hex, getScopedDatabaseCoordinator,
  notifyExplicitLogout, notifyIdentityVerified, notifySessionExpired,
  parseCommandInput, parseCommandResponse, prepareCommand,
  readScopedOwnerRegistry, registerScopedDatabaseOwner, scopedActorDatabaseName, validateScopedIdentity,
} from './browser-storage';
export type {
  BroadcastChannelLike, BrowserStorageLike, CommandExecutionOptions,
  DraftContract, DraftContractOptions, DraftPayloadCipher,
  EnqueueOutboxRequest, EnqueueOutboxResult, OutboxBannerMutation, OutboxCommandMap,
  OutboxContract, OutboxContractOptions, ReplayOutboxOptions, ReplayOutboxSummary,
  ScopedDatabaseCoordinator, ScopedDatabaseEnvironment, ScopedDatabaseOwnerRecord,
  ScopedDraftReadResult, ScopedDraftStore, ScopedDraftUnavailableReason, ScopedDraftWriteResult,
  ScopedIdbErrorCode, ScopedIdbStoreName, ScopedOutboxEntry, ScopedOutboxStatus, ScopedOutboxStore,
  ScopedStorageIdentity, SessionExpiryWipePolicy, TransactionTaskOutcome,
} from './browser-storage';
export { useScopedOutbox } from './scoped-outbox-hooks.svelte';
export type {
  ExecuteOrEnqueueResult, UseScopedOutboxOptions, UseScopedOutboxResult,
} from './scoped-outbox-hooks.svelte';
export {
  buildSvadminLlmsTxt, buildSvadminModelContextManifest, createSvadminAgentRegistry,
  getSvadminAgentBridge, isPotentiallyTrustworthyOrigin, normalizeWebMcpAnnotations,
  projectSafeAgentRecord, registerAdminToolAsWebMcp, registerWebMcpTool,
} from './webmcp';
export type {
  SafeRecordProjectionOptions, SvadminAgentBridge, SvadminAgentRouteDescriptor,
  SvadminDiscoveryOptions, SvadminDiscoveryResourceEntry, SvadminModelContextManifest,
  W3cModelContext, WebMcpCallOptions, WebMcpCallResult, WebMcpExecuteToolOptions,
  WebMcpExecutionContext, WebMcpGetToolsOptions, WebMcpInputSchema, WebMcpPropertySchema,
  WebMcpRegisterOptions, WebMcpRegisteredTool, WebMcpRegistrationHandle, WebMcpToolAnnotations,
  WebMcpToolDefinition, WebMcpToolDescriptor,
} from './webmcp';
export { useAgentTool, type UseAgentToolOptions } from './agent-tool.svelte';
export { deriveDensityGeometryTokens, deriveTintedNeutralScale, exportAlgorithmicThemeDtcgJson, exportAlgorithmicThemeTailwindV4Css, parseDtcgAlgorithmicSeed, synthesizeAlgorithmicTheme, type AlgorithmicThemeSeed, type ContrastAuditPair, type SynthesizedAlgorithmicTheme, type ThemeDensityAlgorithm } from './color-algorithm';
