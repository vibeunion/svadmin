import { definedOptions } from './defined-options';
// Svelte 5 Context — application trees use scoped context while the module-level
// setters remain as a compatibility facade for non-component consumers.

import { createContext } from 'svelte';
import type { DataProvider,AuthProvider,ResourceDefinition,TaskProvider } from './types';
import type { StorageProvider } from './storage-contract';
import type { RouterProvider } from './router-provider';
import type { LiveProvider } from './live.svelte';
import type { RegisteredAccessControlProvider } from './permissions.svelte';
import { captureAccessControlProvider } from './access-control-contract';
import type { AuditLogProvider } from './audit';
import type { AgentProvider,ChatProvider } from './chatProvider.svelte';
import type { EnterpriseRequestContext } from './enterprise';
import {
  createTenantCacheKey,
  resolveTenantProviderMeta,
  withProviderMeta,
} from './provider-bundle';
import { keys } from './query-keys';
import type { QueryMatcher } from './query-keys';
import type {
  DataProviderInput,
  ProviderBundle,
  TenantAdapter,
  TenantCacheKey,
  TenantContext,
} from './provider-bundle';
import { getNotificationProvider as getLegacyNotificationProvider,resetNotificationProvider } from './notification.svelte';
import { getAuditLogProvider as getLegacyAuditLogProvider,resetAuditLogProvider } from './audit';
import { getAccessControlProvider as getLegacyAccessControlProvider,resetAccessControlProvider } from './permissions.svelte';
import { resetAdminOptions } from './options.svelte';
import { resetI18n } from './i18n.svelte';
import {
  getAgentProvider as getLegacyAgentProvider,
  getChatProvider as getLegacyChatProvider,
  resetChatProvider,
} from './chatProvider.svelte';
import { resetToast } from './toast.svelte';
import { resetTheme } from './theme.svelte';
import {
  currentPath as currentLegacyPath,
  currentPathWithProvider,
  formatLink as formatLegacyLink,
  formatLinkWithProvider,
  navigate as navigateLegacy,
  navigateWithProvider,
  resetRouter,
} from './router';
import { runRegisteredContextResetters } from './context-reset';

// 按 resources 数组引用弱缓存 O(1) 名称/标识符索引，避免每次查询、路由与权限校验线性扫描。
interface ResourceLookupCache {
  readonly length: number;
  readonly byKey: Map<string, ResourceDefinition>;
}
const resourceLookupCache = new WeakMap<readonly ResourceDefinition[], ResourceLookupCache>();

function findResourceByKey(
  resourcesList: readonly ResourceDefinition[],
  nameOrIdentifier: string,
): ResourceDefinition | undefined {
  let cached = resourceLookupCache.get(resourcesList);
  if (!cached || cached.length !== resourcesList.length) {
    const byKey = new Map<string, ResourceDefinition>();
    // 逆序写入，使数组前部元素在同名冲突时保持与 Array.prototype.find 完全一致的优先语义。
    for (let i = resourcesList.length - 1; i >= 0; i--) {
      const candidate = resourcesList[i];
      if (!candidate) continue;
      if (candidate.name) byKey.set(candidate.name, candidate);
      if (candidate.identifier) byKey.set(candidate.identifier, candidate);
    }
    cached = { length: resourcesList.length, byKey };
    resourceLookupCache.set(resourcesList, cached);
  }
  const hit = cached.byKey.get(nameOrIdentifier);
  if (hit && (hit.identifier === nameOrIdentifier || hit.name === nameOrIdentifier)) {
    return hit;
  }
  return resourcesList.find(
    (candidate) => candidate.identifier === nameOrIdentifier || candidate.name === nameOrIdentifier,
  );
}

// ─── DataProvider (supports single or multiple) ─────────────────

export type { DataProviderInput } from './provider-bundle';

interface AdminContextSourceBase extends Omit<Partial<ProviderBundle>,'dataProvider'|'taskProvider'> {
  readonly resources: ResourceDefinition[];
  /** Tenant for the request tree; inherits the nearest provideTenantContext when omitted. */
  readonly tenant?: TenantContext | undefined;
  /** Explicit undefined keeps reactive getters assignable under exactOptionalPropertyTypes. */
  readonly taskProvider?: TaskProvider | undefined;
}

/** Requires either the legacy dataProvider or a first-class ProviderBundle; matching top-level fields take precedence. */
export type AdminContextSource=AdminContextSourceBase&(
  |{ readonly dataProvider: DataProviderInput; readonly providerBundle?: ProviderBundle }
  |{ readonly dataProvider?: DataProviderInput; readonly providerBundle: ProviderBundle }
);

export type ResolvedProviderBundle = Omit<ProviderBundle, 'accessControlProvider'> & {
  readonly accessControlProvider?: RegisteredAccessControlProvider | null;
};

export interface AdminContextValue {
  readonly providerBundle: ResolvedProviderBundle;
  readonly providers: Record<string,DataProvider>;
  readonly authProvider: AuthProvider|null;
  readonly resources: ResourceDefinition[];
  readonly routerProvider: RouterProvider|undefined;
  readonly liveProvider: LiveProvider|undefined;
  readonly taskProvider: TaskProvider|undefined;
  readonly accessControlProvider: RegisteredAccessControlProvider|null;
  readonly auditLogProvider: AuditLogProvider|null;
  readonly notificationProvider: ProviderBundle['notificationProvider'];
  readonly chatProvider: ChatProvider|null;
  readonly agentProvider: AgentProvider|null;
  readonly organizationProvider: ProviderBundle['organizationProvider'];
  readonly identityGovernanceProvider: ProviderBundle['identityGovernanceProvider'];
  readonly sessionProvider: ProviderBundle['sessionProvider'];
  readonly credentialProvider: ProviderBundle['credentialProvider'];
  readonly storageProvider: StorageProvider|null|undefined;
  readonly tenant: TenantContext|undefined;
  readonly tenantAdapter: TenantAdapter|undefined;
}

/**
 * Initialization-time snapshot of the owning AdminContext tree.
 *
 * The accessor keeps the scoped context object (whose fields are reactive
 * getters) instead of calling Svelte's getContext from later DOM/query
 * callbacks. When no scoped context exists, getters intentionally continue to
 * read the module-level compatibility setters dynamically.
 */
export interface AdminContextAccessor {
  readonly providerBundle: ResolvedProviderBundle;
  readonly providers: Record<string,DataProvider>|null;
  readonly authProvider: AuthProvider|null;
  readonly resources: ResourceDefinition[];
  readonly routerProvider: RouterProvider|undefined;
  readonly liveProvider: LiveProvider|undefined;
  readonly taskProvider: TaskProvider|undefined;
  readonly accessControlProvider: RegisteredAccessControlProvider|null;
  readonly auditLogProvider: AuditLogProvider|null;
  readonly notificationProvider: ProviderBundle['notificationProvider'];
  readonly chatProvider: ChatProvider|null;
  readonly agentProvider: AgentProvider|null;
  readonly organizationProvider: ProviderBundle['organizationProvider'];
  readonly identityGovernanceProvider: ProviderBundle['identityGovernanceProvider'];
  readonly sessionProvider: ProviderBundle['sessionProvider'];
  readonly credentialProvider: ProviderBundle['credentialProvider'];
  readonly storageProvider: StorageProvider|null|undefined;
  readonly tenant: TenantContext|undefined;
  readonly tenantAdapter: TenantAdapter|undefined;
  readonly tenantCacheKey: TenantCacheKey|undefined;
  readonly enterpriseRequestContext: EnterpriseRequestContext;
  getDataProvider(name?: string): DataProvider;
  getDataProviderNames(): string[];
  resolveDataProviderName(resourceName: string,overrideName?: string): string;
  getDataProviderForResource(resourceName: string,overrideName?: string): DataProvider;
  queryKeys(resourceName?: string,overrideName?: string): ReturnType<typeof keys>;
  queryKeyMatcher(resourceName?: string,overrideName?: string): Pick<QueryMatcher,'provider'|'tenant'>;
  getProviderMeta(resourceName: string|undefined,meta?: Record<string,unknown>): Record<string,unknown>|undefined;
  getResource(nameOrIdentifier: string): ResourceDefinition;
  currentPath(): string;
  formatLink(path: string): string;
  navigate(path: string,options?: { replaceState?: boolean }): Promise<void>;
  back(): void;
}

const [getRequiredAdminContext,setAdminContext]=createContext<AdminContextValue>();
const [getRequiredTenantContext,setScopedTenantContext]=createContext<TenantContext>();

/** Provide tenant state to a request/component subtree. No module-level fallback is created. */
export function provideTenantContext(tenant: TenantContext): TenantContext {
  setScopedTenantContext(tenant);
  return tenant;
}

/** Return the nearest request/tree-scoped tenant when called during initialization. */
export function getTenantContext(): TenantContext|undefined {
  try {
    return getRequiredTenantContext();
  } catch {
    return undefined;
  }
}

function normalizeDataProviders(provider: DataProviderInput): Record<string,DataProvider> {
  return isDataProvider(provider)
    ? { default: provider }
    :provider;
}

function resolveProviderBundle(source: AdminContextSource): ResolvedProviderBundle {
  const bundled=source.providerBundle;
  const dataProvider=source.dataProvider??bundled?.dataProvider;
  if(!dataProvider) {
    throw new Error('ProviderBundle requires a dataProvider.');
  }

  const directAccessControl = source.accessControlProvider;
  const accessControl = directAccessControl !== undefined ? directAccessControl : bundled?.accessControlProvider;
  return Object.freeze(definedOptions({
    dataProvider,
    authProvider: source.authProvider!==undefined? source.authProvider:bundled?.authProvider,
    accessControlProvider: accessControl == null ? accessControl : captureAccessControlProvider(accessControl),
    liveProvider: source.liveProvider??bundled?.liveProvider,
    auditLogProvider: source.auditLogProvider!==undefined? source.auditLogProvider:bundled?.auditLogProvider,
    notificationProvider: source.notificationProvider!==undefined
      ? source.notificationProvider
      :bundled?.notificationProvider,
    chatProvider: source.chatProvider!==undefined? source.chatProvider:bundled?.chatProvider,
    agentProvider: source.agentProvider!==undefined? source.agentProvider:bundled?.agentProvider,
    taskProvider: source.taskProvider??bundled?.taskProvider,
    routerProvider: source.routerProvider??bundled?.routerProvider,
    tenantAdapter: source.tenantAdapter??bundled?.tenantAdapter,
    organizationProvider: source.organizationProvider!==undefined
      ? source.organizationProvider
      :bundled?.organizationProvider,
    identityGovernanceProvider: source.identityGovernanceProvider!==undefined
      ? source.identityGovernanceProvider
      :bundled?.identityGovernanceProvider,
    sessionProvider: source.sessionProvider!==undefined
      ? source.sessionProvider
      :bundled?.sessionProvider,
    credentialProvider: source.credentialProvider!==undefined
      ? source.credentialProvider
      :bundled?.credentialProvider,
    storageProvider: source.storageProvider!==undefined
      ? source.storageProvider
      :bundled?.storageProvider,
  }));
}

export function createAdminContext(source: AdminContextSource): AdminContextValue {
  const inheritedTenant=getTenantContext();
  return Object.freeze({
    get providerBundle() { return resolveProviderBundle(source); },
    get providers() { return normalizeDataProviders(resolveProviderBundle(source).dataProvider); },
    get authProvider() { return resolveProviderBundle(source).authProvider??null; },
    get resources() { return source.resources; },
    get routerProvider() { return resolveProviderBundle(source).routerProvider; },
    get liveProvider() { return resolveProviderBundle(source).liveProvider; },
    get taskProvider() { return resolveProviderBundle(source).taskProvider; },
    get accessControlProvider() { return resolveProviderBundle(source).accessControlProvider??null; },
    get auditLogProvider() { return resolveProviderBundle(source).auditLogProvider??null; },
    get notificationProvider() { return resolveProviderBundle(source).notificationProvider??null; },
    get chatProvider() { return resolveProviderBundle(source).chatProvider??null; },
    get agentProvider() { return resolveProviderBundle(source).agentProvider??null; },
    get organizationProvider() { return resolveProviderBundle(source).organizationProvider??null; },
    get identityGovernanceProvider() { return resolveProviderBundle(source).identityGovernanceProvider??null; },
    get sessionProvider() { return resolveProviderBundle(source).sessionProvider??null; },
    get credentialProvider() { return resolveProviderBundle(source).credentialProvider??null; },
    get storageProvider() { return resolveProviderBundle(source).storageProvider??null; },
    get tenant() { return source.tenant??inheritedTenant; },
    get tenantAdapter() { return resolveProviderBundle(source).tenantAdapter; },
  });
}

/** Provide request/tree-scoped admin state to all descendants. */
export function provideAdminContext(source: AdminContextSource): AdminContextValue {
  const context=createAdminContext(source);
  setAdminContext(context);
  return context;
}

/** Return the current tree context when called during component initialization/render. */
export function getAdminContext(): AdminContextValue|undefined {
  try {
    return getRequiredAdminContext();
  } catch {
    return undefined;
  }
}

let providers=$state<Record<string,DataProvider>|null>(null);

/** Capture the current tree once so delayed callbacks never re-enter getContext. */
export function captureAdminContext(): AdminContextAccessor {
  const scopedContext=getAdminContext();
  const adaptedProviders=new Map<DataProvider,DataProvider>();

  function adaptProvider(provider: DataProvider): DataProvider {
    const hasResourceMetadata=accessor.resources.some((resource) => resource.provider!==undefined);
    if(!accessor.tenant&&!hasResourceMetadata) return provider;
    const cached=adaptedProviders.get(provider);
    if(cached) return cached;
    const adapted=withProviderMeta(provider,({ resource,meta }) => accessor.getProviderMeta(resource,meta));
    adaptedProviders.set(provider,adapted);
    return adapted;
  }

  const accessor: AdminContextAccessor={
    get providerBundle() {
      if(scopedContext) return scopedContext.providerBundle;
      if(!providers) throw new Error('DataProvider not found. Did you call setDataProvider in App.svelte?');
      return Object.freeze(definedOptions({
        dataProvider: providers,
        authProvider,
        accessControlProvider: getLegacyAccessControlProvider(),
        liveProvider: liveProviderState,
        auditLogProvider: getLegacyAuditLogProvider(),
        notificationProvider: getLegacyNotificationProvider(),
        chatProvider: getLegacyChatProvider(),
        agentProvider: getLegacyAgentProvider(),
        taskProvider: taskProviderState,
        storageProvider: storageProviderState,
        routerProvider,
      }));
    },
    get providers() { return scopedContext? scopedContext.providers:providers; },
    get authProvider() { return scopedContext? scopedContext.authProvider:authProvider; },
    get resources() { return scopedContext? scopedContext.resources:resources??[]; },
    get routerProvider() { return scopedContext? scopedContext.routerProvider:routerProvider; },
    get liveProvider() { return scopedContext? scopedContext.liveProvider:liveProviderState; },
    get taskProvider() { return scopedContext? scopedContext.taskProvider:taskProviderState; },
    get accessControlProvider() {
      return scopedContext? scopedContext.accessControlProvider:getLegacyAccessControlProvider();
    },
    get auditLogProvider() { return scopedContext? scopedContext.auditLogProvider:getLegacyAuditLogProvider(); },
    get notificationProvider() {
      return scopedContext? scopedContext.notificationProvider:getLegacyNotificationProvider();
    },
    get chatProvider() { return scopedContext? scopedContext.chatProvider:getLegacyChatProvider(); },
    get agentProvider() { return scopedContext? scopedContext.agentProvider:getLegacyAgentProvider(); },
    get organizationProvider() { return scopedContext?.organizationProvider??null; },
    get identityGovernanceProvider() { return scopedContext?.identityGovernanceProvider??null; },
    get sessionProvider() { return scopedContext?.sessionProvider??null; },
    get credentialProvider() { return scopedContext?.credentialProvider??null; },
    get storageProvider() { return scopedContext? scopedContext.storageProvider:storageProviderState; },
    get tenant() { return scopedContext?.tenant; },
    get tenantAdapter() { return scopedContext?.tenantAdapter; },
    get tenantCacheKey() {
      return accessor.tenant? createTenantCacheKey(accessor.tenant,accessor.tenantAdapter):undefined;
    },
    get enterpriseRequestContext() {
      const tenant=accessor.tenant;
      return definedOptions({
        tenantId: tenant?.tenantId,
        requestId: typeof tenant?.meta?.['requestId']==='string'? tenant.meta['requestId']:undefined,
        traceId: typeof tenant?.meta?.['traceId']==='string'? tenant.meta['traceId']:undefined,
        meta: tenant?.meta,
      });
    },
    getDataProvider(name) {
      const activeProviders=accessor.providers;
      if(!activeProviders) throw new Error('DataProvider not found. Did you call setDataProvider in App.svelte?');
      const key=name??'default';
      const provider=activeProviders[key];
      if(!provider) {
        throw new Error(`DataProvider "${key}" not found. Available: ${Object.keys(activeProviders).join(', ')}`);
      }
      return adaptProvider(provider);
    },
    getDataProviderNames() {
      return accessor.providers? Object.keys(accessor.providers):[];
    },
    resolveDataProviderName(resourceName,overrideName) {
      if(overrideName) {
        try {
          accessor.getDataProvider(overrideName);
          return overrideName;
        } catch {
          // Fallback to resource/default provider as before.
        }
      }

      try {
        const resource=accessor.getResource(resourceName);
        const providerName=resource.provider?.dataProviderName??resource.meta?.dataProviderName;
        if(providerName) {
          accessor.getDataProvider(providerName);
          return providerName;
        }
      } catch {
        // Preserve fallback when a resource is not found or malformed.
      }

      return 'default';
    },
    getDataProviderForResource(resourceName,overrideName) {
      return accessor.getDataProvider(accessor.resolveDataProviderName(resourceName,overrideName));
    },
    queryKeys(resourceName,overrideName) {
      return keys({
        ...definedOptions({
          provider: accessor.resolveDataProviderName(resourceName??'',overrideName),
          tenant: accessor.tenantCacheKey?.__svadminTenant
        })
      });
    },
    queryKeyMatcher(resourceName,overrideName) {
      return {
        provider: accessor.resolveDataProviderName(resourceName??'',overrideName),
        tenant: accessor.tenantCacheKey?.__svadminTenant,
      };
    },
    getProviderMeta(resourceName,meta) {
      const resource=resourceName
        ? findResourceByKey(accessor.resources, resourceName)
        :undefined;
      const providerConfig=resource?.provider;
      const tenant=accessor.tenant;
      if(!providerConfig&&!tenant) return meta;

      return {
        ...(providerConfig?.meta??{}),
        ...(meta??{}),
        ...(providerConfig?.transport===undefined? {}:{ transport: providerConfig.transport }),
        ...(providerConfig?.adapter===undefined? {}:{ adapter: providerConfig.adapter }),
        ...(tenant? resolveTenantProviderMeta(tenant,accessor.tenantAdapter):{}),
      };
    },
    getResource(nameOrIdentifier) {
      const resource=findResourceByKey(accessor.resources, nameOrIdentifier);
      if(!resource) throw new Error(`Resource "${nameOrIdentifier}" not found in resource definitions.`);
      return resource;
    },
    currentPath() {
      if(scopedContext) return currentPathWithProvider(scopedContext.routerProvider);
      return currentLegacyPath();
    },
    formatLink(path) {
      if(scopedContext) return formatLinkWithProvider(scopedContext.routerProvider,path);
      return formatLegacyLink(path);
    },
    async navigate(path,options) {
      if(scopedContext) {
        await navigateWithProvider(scopedContext.routerProvider,path,options);
        return;
      }
      await navigateLegacy(path,options);
    },
    back() {
      const activeRouter=accessor.routerProvider;
      if(activeRouter?.back) {
        activeRouter.back();
      } else if(typeof window!=='undefined') {
        window.history.back();
      }
    },
  };

  Object.defineProperties(accessor, {
    accessControlProvider: { configurable: false },
    providerBundle: { configurable: false },
  });
  return accessor;
}

export function setDataProvider(provider: DataProviderInput): void {
  providers=normalizeDataProviders(provider);
}

export function getDataProvider(name?: string): DataProvider {
  return captureAdminContext().getDataProvider(name);
}

export function getDataProviderNames(): string[] {
  return captureAdminContext().getDataProviderNames();
}

export function getDataProviderForResource(resourceName: string,overrideName?: string): DataProvider {
  return captureAdminContext().getDataProviderForResource(resourceName,overrideName);
}

export function getProviderBundle(): ResolvedProviderBundle {
  return captureAdminContext().providerBundle;
}

function isDataProvider(value: unknown): value is DataProvider {
  return (
    value!==null&&
    typeof value==='object'&&
    'getList' in value&&
    typeof (value as DataProvider).getList==='function'
  );
}

// ─── Auth Provider ──────────────────────────────────────────────

let authProvider=$state<AuthProvider|null>(null);

export function setAuthProvider(provider: AuthProvider|null|undefined): void {
  authProvider=provider||null;
}

export function getAuthProvider(): AuthProvider;
export function getAuthProvider(options: { optional: true }): AuthProvider|null;
export function getAuthProvider(options?: { optional?: boolean }): AuthProvider|null {
  const activeAuthProvider=captureAdminContext().authProvider;
  if(!activeAuthProvider&&!options?.optional) throw new Error('AuthProvider not found. Did you call setAuthProvider in App.svelte?');
  return activeAuthProvider;
}

// ─── Resources ──────────────────────────────────────────────────

let resources=$state.raw<ResourceDefinition[]>([]);

export function setResources(newResources: ResourceDefinition[]): void {
  resources=newResources;
}

export function getResources(): ResourceDefinition[] {
  return captureAdminContext().resources;
}

export function getResource(nameOrIdentifier: string): ResourceDefinition {
  return captureAdminContext().getResource(nameOrIdentifier);
}

// ─── Router Provider ────────────────────────────────────────────

let routerProvider=$state<RouterProvider|undefined>(undefined);

export function setRouterProvider(provider: RouterProvider|undefined): void {
  routerProvider=provider;
}

export function getRouterProvider(): RouterProvider|undefined {
  return captureAdminContext().routerProvider;
}


// ─── Live Provider ──────────────────────────────────────────────

let liveProviderState=$state<LiveProvider|undefined>(undefined);

export function setLiveProvider(provider: LiveProvider): void {
  liveProviderState=provider;
}

export function getLiveProvider(): LiveProvider|undefined {
  return captureAdminContext().liveProvider;
}

// ─── Task Provider ──────────────────────────────────────────────

let taskProviderState=$state<TaskProvider|undefined>(undefined);

export function setTaskProvider(provider: TaskProvider|undefined): void {
  taskProviderState=provider;
}

export function getTaskProvider(): TaskProvider;
export function getTaskProvider(options: { optional: true }): TaskProvider|undefined;
export function getTaskProvider(options?: { optional?: boolean }): TaskProvider|undefined {
  const activeTaskProvider=captureAdminContext().taskProvider;
  if(!activeTaskProvider&&!options?.optional) {
    throw new Error('TaskProvider not found. Did you call setTaskProvider in App.svelte?');
  }
  return activeTaskProvider;
}

// ─── Storage Provider ───────────────────────────────────────────

let storageProviderState=$state<StorageProvider|undefined>(undefined);

export function setStorageProvider(provider: StorageProvider|undefined): void {
  storageProviderState=provider;
}

export function getStorageProvider(): StorageProvider;
export function getStorageProvider(options: { optional: true }): StorageProvider|undefined;
export function getStorageProvider(options?: { optional?: boolean }): StorageProvider|undefined {
  const activeStorageProvider=captureAdminContext().storageProvider;
  if(!activeStorageProvider&&!options?.optional) {
    throw new Error('StorageProvider not found. Did you call setStorageProvider in App.svelte?');
  }
  return activeStorageProvider??undefined;
}

// ─── Reset — for testing / HMR ─────────────────────────────────

export function resetContext(): void {
  providers=null;
  authProvider=null;
  resources=[];
  routerProvider=undefined;
  liveProviderState=undefined;
  taskProviderState=undefined;
  storageProviderState=undefined;
  resetNotificationProvider();
  resetAuditLogProvider();
  resetAccessControlProvider();
  resetAdminOptions();
  resetI18n();
  resetChatProvider();
  resetToast();
  resetTheme();
  resetRouter();
  runRegisteredContextResetters();
}
