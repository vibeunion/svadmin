import {
  getLocaleDirection,
  LOCALE_DISPLAY_NAMES,
  preloadLocalePacks,
  type LocaleDirection,
} from '@svadmin/core/locales/loader';
import { definedOptions } from '@svadmin/core/options';
import { redirect } from '@sveltejs/kit';
import {
  composeSvelteKitHandles,
  injectHtmlPageAttributes,
  isPlainObject,
  sanitizeJsonValue,
  sanitizeRecord,
  type AdminColorScheme,
  type AdminThemeMode,
  type InjectHtmlPageAttributesInput,
  type SvelteKitCookieReader,
  type SvelteKitHandle,
  type SvelteKitHandleEventLike,
  type SvelteKitResolveOptionsLike,
} from './ssr-helpers';

export {
  composeSvelteKitHandles,
  injectHtmlPageAttributes,
  type AdminColorScheme,
  type AdminThemeMode,
  type InjectHtmlPageAttributesInput,
  type SvelteKitCookieReader,
  type SvelteKitHandle,
  type SvelteKitHandleEventLike,
  type SvelteKitResolveOptionsLike,
};

export {
  createFormActionBridge,
  parseFormActionPayload,
  serializeFormActionPayload,
} from './form-bridge';
export type {
  FormActionBridgeErrorResult,
  FormActionBridgeFailureResult,
  FormActionBridgeOptions,
  FormActionBridgeRedirectResult,
  FormActionBridgeResult,
  FormActionBridgeSuccessResult,
  FormActionEnhanceInput,
  FormActionEnhanceOptions,
  FormActionInput,
  FormActionSubmitOptions,
  SerializeFormActionPayloadOptions,
} from './form-bridge';

import {
  buildStreamedQueryMap,
  hydrateStreamedAdminQueries,
  type HydrateStreamedSummary,
  type StreamedQueryEnvelope,
  type StreamedQueryTask,
  type StreamingAdminLoadOptions,
  type StreamingAdminPageData,
} from './streaming-ssr';

export {
  hydrateStreamedAdminQueries,
  type HydrateStreamedSummary,
  type StreamedQueryEnvelope,
  type StreamedQueryTask,
  type StreamingAdminLoadOptions,
  type StreamingAdminPageData,
};

export interface AdminSsrSession {
  authenticated: boolean;
  user?: Record<string, unknown> | null;
  roles?: string[];
  tenantId?: string;
}

export interface AdminDehydratedQuery {
  queryKey: readonly unknown[];
  data: unknown;
  updatedAt?: number;
}

export interface AdminSsrState {
  locale?: string;
  theme?: string;
  colorScheme?: AdminColorScheme;
  themeMode?: AdminThemeMode;
  session?: AdminSsrSession;
  initialState?: Record<string, unknown>;
  queries?: AdminDehydratedQuery[];
  translations?: Record<string, Record<string, string>>;
  meta?: Record<string, unknown>;
}

export interface HydratedAdminState {
  locale: string;
  theme: string;
  colorScheme: AdminColorScheme;
  themeMode: AdminThemeMode;
  session: AdminSsrSession;
  initialState: Record<string, unknown>;
  queries: AdminDehydratedQuery[];
  translations: Record<string, Record<string, string>>;
  meta: Record<string, unknown>;
}

export interface QueryClientLike {
  getQueryCache?: () => {
    getAll?: () => ReadonlyArray<{
      queryKey: readonly unknown[];
      state?: {
        data?: unknown;
        dataUpdatedAt?: number;
        status?: string;
      };
    }>;
  };
}

export interface QueryClientHydrator {
  setQueryData: (
    queryKey: readonly unknown[],
    updater: unknown,
    options?: { updatedAt?: number },
  ) => unknown;
}

export interface DehydrateAdminStateInput {
  locale?: string;
  theme?: string;
  colorScheme?: AdminColorScheme;
  themeMode?: AdminThemeMode;
  session?: AdminSsrSession | null;
  initialState?: Record<string, unknown>;
  queries?: ReadonlyArray<AdminDehydratedQuery>;
  queryClient?: QueryClientLike;
  translations?: Record<string, Record<string, string>>;
  locals?: Partial<SvelteKitLocalsSvadmin>;
  meta?: Record<string, unknown>;
}

export interface HydrateAdminStateOptions {
  defaultLocale?: string;
  defaultTheme?: string;
  defaultColorScheme?: AdminColorScheme;
  defaultThemeMode?: AdminThemeMode;
  queryClient?: QueryClientHydrator;
}

export interface SvelteKitRequestContext {
  hasSession: boolean;
  token?: string;
  locale: string;
  theme: string;
  colorScheme: AdminColorScheme;
  themeMode?: AdminThemeMode;
  session: AdminSsrSession;
}

export interface ResolvedSsrContext extends Omit<SvelteKitRequestContext, 'themeMode'> {
  direction: LocaleDirection;
  themeMode: AdminThemeMode;
}

export interface ExtractSvelteKitContextOptions {
  sessionCookieName?: string;
  localeCookieName?: string;
  themeCookieName?: string;
  colorSchemeCookieName?: string;
  themeModeCookieName?: string;
  defaultLocale?: string;
  defaultTheme?: string;
  defaultColorScheme?: AdminColorScheme;
  defaultThemeMode?: AdminThemeMode;
}

function normalizeColorScheme(value: unknown, fallback: AdminColorScheme = 'system'): AdminColorScheme {
  if (value === 'light' || value === 'dark' || value === 'system') return value;
  return fallback;
}

function normalizeThemeMode(value: unknown): AdminThemeMode | undefined {
  if (value === 'light' || value === 'dark') return value;
  return undefined;
}

function resolveThemeMode(
  explicitMode: unknown,
  colorScheme: AdminColorScheme,
  fallback: AdminThemeMode = 'light',
): AdminThemeMode {
  const normalized = normalizeThemeMode(explicitMode);
  if (normalized) return normalized;
  if (colorScheme === 'light' || colorScheme === 'dark') return colorScheme;
  return fallback;
}

function sanitizeTranslationsMap(
  translations: Record<string, Record<string, string>> | undefined,
): Record<string, Record<string, string>> | undefined {
  if (!translations || !isPlainObject(translations)) return undefined;
  const out: Record<string, Record<string, string>> = {};
  for (const [localeKey, dict] of Object.entries(translations)) {
    if (!localeKey || !isPlainObject(dict)) continue;
    const cleanDict: Record<string, string> = {};
    for (const [msgKey, msgVal] of Object.entries(dict)) {
      if (typeof msgVal === 'string') {
        cleanDict[msgKey] = msgVal;
      }
    }
    if (Object.keys(cleanDict).length > 0) {
      out[localeKey] = cleanDict;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function cloneTranslationsMap(
  translations: Record<string, Record<string, string>> | undefined,
): Record<string, Record<string, string>> {
  const sanitized = sanitizeTranslationsMap(translations);
  if (!sanitized) return {};
  const cloned: Record<string, Record<string, string>> = {};
  for (const [loc, dict] of Object.entries(sanitized)) {
    cloned[loc] = { ...dict };
  }
  return cloned;
}

const CORE_LOCALES = Object.keys(LOCALE_DISPLAY_NAMES);
const CORE_LOCALE_BY_LOWER = new Map<string, string>(
  CORE_LOCALES.map((code) => [code.toLowerCase(), code]),
);
const CORE_LOCALE_PREFIX_FALLBACKS: Record<string, string> = (() => {
  const map: Record<string, string> = {
    zh: 'zh-CN',
    'zh-cn': 'zh-CN',
    'zh-sg': 'zh-CN',
    'zh-hans': 'zh-CN',
    'zh-tw': 'zh-TW',
    'zh-hk': 'zh-TW',
    'zh-mo': 'zh-TW',
    'zh-hant': 'zh-TW',
    en: 'en',
    iw: 'he-IL',
    pt: 'pt-BR',
  };
  for (const code of CORE_LOCALES) {
    const [prefix] = code.toLowerCase().split('-');
    if (prefix && !map[prefix]) {
      map[prefix] = code;
    }
  }
  return map;
})();

function matchCoreLocale(tag: string): string | undefined {
  const normalized = tag.trim().toLowerCase().replaceAll('_', '-');
  if (!normalized || normalized === '*') return undefined;
  const exact = CORE_LOCALE_BY_LOWER.get(normalized);
  if (exact) return exact;
  const aliased = CORE_LOCALE_PREFIX_FALLBACKS[normalized];
  if (aliased) return aliased;
  if (normalized.startsWith('zh-hant')) return 'zh-TW';
  if (normalized.startsWith('zh-hans')) return 'zh-CN';
  const [prefix] = normalized.split('-');
  if (prefix) {
    const prefixMatch = CORE_LOCALE_PREFIX_FALLBACKS[prefix];
    if (prefixMatch) return prefixMatch;
  }
  return undefined;
}

/**
 * 解析 HTTP `Accept-Language` 请求头：按 `;q=` 权重降序排序，
 * 并在全部 17 种内置语言及语言前缀（如 `de-AT -> de-DE`、`zh-Hant -> zh-TW`）中匹配最优语言。
 */
export function parseAcceptLanguage(header: string | null | undefined): string | undefined {
  if (!header) return undefined;
  const candidates: Array<{ tag: string; q: number; index: number }> = [];
  const parts = header.split(',');
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (!part) continue;
    const segments = part.split(';');
    const tag = segments[0]?.trim() ?? '';
    if (!tag || tag === '*') continue;
    let q = 1;
    let invalidQ = false;
    for (let j = 1; j < segments.length; j += 1) {
      const param = segments[j]?.trim() ?? '';
      const qMatch = /^q\s*=\s*(.+)$/i.exec(param);
      if (qMatch?.[1] !== undefined) {
        const parsed = Number(qMatch[1].trim());
        if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
          invalidQ = true;
          break;
        }
        q = parsed;
      }
    }
    if (invalidQ || q <= 0) continue;
    candidates.push({ tag, q, index: i });
  }
  candidates.sort((a, b) => (b.q !== a.q ? b.q - a.q : a.index - b.index));
  for (const candidate of candidates) {
    const matched = matchCoreLocale(candidate.tag);
    if (matched) return matched;
  }
  return undefined;
}

/**
 * 将 SSR 阶段的用户会话、语言、主题、初始状态与查询缓存脱敏序列化为可安全通过
 * SvelteKit `load()` 传递的纯 JSON 结构，避免不可序列化对象或循环引用。
 */
export function dehydrateAdminState(input: DehydrateAdminStateInput = {}): AdminSsrState {
  const queries: AdminDehydratedQuery[] = [];
  if (input.queries) {
    for (const q of input.queries) {
      const key = sanitizeJsonValue([...q.queryKey]);
      const data = sanitizeJsonValue(q.data);
      if (Array.isArray(key) && data !== undefined) {
        queries.push(definedOptions({
          queryKey: key,
          data,
          updatedAt: typeof q.updatedAt === 'number' && Number.isFinite(q.updatedAt) ? q.updatedAt : undefined,
        }));
      }
    }
  }

  if (input.queryClient?.getQueryCache) {
    const entries = input.queryClient.getQueryCache()?.getAll?.() ?? [];
    for (const entry of entries) {
      if (entry.state?.status !== 'success' && entry.state?.data === undefined) continue;
      const key = sanitizeJsonValue([...entry.queryKey]);
      const data = sanitizeJsonValue(entry.state?.data);
      if (Array.isArray(key) && data !== undefined) {
        queries.push(definedOptions({
          queryKey: key,
          data,
          updatedAt: typeof entry.state?.dataUpdatedAt === 'number' ? entry.state.dataUpdatedAt : undefined,
        }));
      }
    }
  }

  const rawLocale = input.locale ?? input.locals?.locale;
  const rawTheme = input.theme ?? input.locals?.theme;
  const rawColorScheme = input.colorScheme ?? input.locals?.colorScheme;
  const rawThemeMode = input.themeMode ?? input.locals?.themeMode;
  const rawSession = input.session === undefined ? input.locals?.session : input.session;
  const rawTranslations = input.translations ?? input.locals?.translations;

  const session: AdminSsrSession | undefined = rawSession
    ? definedOptions({
        authenticated: Boolean(rawSession.authenticated),
        user: rawSession.user === null
          ? null
          : sanitizeRecord(rawSession.user ?? undefined),
        roles: Array.isArray(rawSession.roles)
          ? rawSession.roles.filter((r): r is string => typeof r === 'string')
          : undefined,
        tenantId: typeof rawSession.tenantId === 'string' ? rawSession.tenantId : undefined,
      })
    : undefined;

  return definedOptions({
    locale: typeof rawLocale === 'string' && rawLocale.trim() ? rawLocale.trim() : undefined,
    theme: typeof rawTheme === 'string' && rawTheme.trim() ? rawTheme.trim() : undefined,
    colorScheme: rawColorScheme ? normalizeColorScheme(rawColorScheme) : undefined,
    themeMode: rawThemeMode ? normalizeThemeMode(rawThemeMode) : undefined,
    session,
    initialState: sanitizeRecord(input.initialState),
    queries: queries.length > 0 ? queries : undefined,
    translations: sanitizeTranslationsMap(rawTranslations),
    meta: sanitizeRecord(input.meta),
  });
}

/**
 * 在根 `+layout.svelte` 或客户端入口恢复由服务端 `load` 脱水传入的 SSR 状态，
 * 并可选同步填充 TanStack Query 缓存。
 */
export function hydrateAdminState(
  dehydrated: AdminSsrState | undefined | null,
  options: HydrateAdminStateOptions = {},
): HydratedAdminState {
  const queries = Array.isArray(dehydrated?.queries) ? dehydrated.queries : [];
  if (options.queryClient) {
    for (const q of queries) {
      if (q.updatedAt !== undefined) {
        options.queryClient.setQueryData(q.queryKey, q.data, { updatedAt: q.updatedAt });
      } else {
        options.queryClient.setQueryData(q.queryKey, q.data);
      }
    }
  }

  const rawSession = dehydrated?.session;
  const session: AdminSsrSession = definedOptions({
    authenticated: Boolean(rawSession?.authenticated),
    user: rawSession?.user ?? undefined,
    roles: Array.isArray(rawSession?.roles) ? [...rawSession.roles] : undefined,
    tenantId: typeof rawSession?.tenantId === 'string' ? rawSession.tenantId : undefined,
  });

  const colorScheme = normalizeColorScheme(dehydrated?.colorScheme, options.defaultColorScheme ?? 'system');
  const themeMode = resolveThemeMode(dehydrated?.themeMode, colorScheme, options.defaultThemeMode ?? 'light');

  return {
    locale: dehydrated?.locale?.trim() || options.defaultLocale || 'en',
    theme: dehydrated?.theme?.trim() || options.defaultTheme || 'default',
    colorScheme,
    themeMode,
    session,
    initialState: dehydrated?.initialState ? { ...dehydrated.initialState } : {},
    queries: [...queries],
    translations: cloneTranslationsMap(dehydrated?.translations),
    meta: dehydrated?.meta ? { ...dehydrated.meta } : {},
  };
}

/**
 * 解析完整的 SvelteKit SSR 请求上下文（含 `svadmin_locale`、`svadmin_theme`、
 * `svadmin_color_scheme`、`svadmin_theme_mode` Cookie 与 `Accept-Language` / `direction`）。
 */
export function resolveSsrContext(
  event: {
    cookies: SvelteKitCookieReader;
    request?: { headers?: { get: (name: string) => string | null } };
  },
  options: ExtractSvelteKitContextOptions = {},
): ResolvedSsrContext {
  const sessionCookie = event.cookies.get(options.sessionCookieName ?? 'svadmin_session');
  const authHeader = event.request?.headers?.get('authorization');
  const bearerMatch = authHeader ? /^Bearer\s+(.+)$/i.exec(authHeader.trim()) : null;
  const token = sessionCookie?.trim() || bearerMatch?.[1]?.trim() || undefined;
  const hasSession = Boolean(token);

  const localeCookie = event.cookies.get(options.localeCookieName ?? 'svadmin_locale');
  const acceptLocale = parseAcceptLanguage(event.request?.headers?.get('accept-language'));
  const locale = localeCookie?.trim() || acceptLocale || options.defaultLocale || 'en';
  const direction = getLocaleDirection(locale);

  const theme = event.cookies.get(options.themeCookieName ?? 'svadmin_theme')?.trim()
    || options.defaultTheme
    || 'default';

  const rawColorScheme = event.cookies.get(options.colorSchemeCookieName ?? 'svadmin_color_scheme');
  const colorScheme = normalizeColorScheme(rawColorScheme, options.defaultColorScheme ?? 'system');
  const rawThemeMode = event.cookies.get(options.themeModeCookieName ?? 'svadmin_theme_mode');
  const themeMode = resolveThemeMode(rawThemeMode, colorScheme, options.defaultThemeMode ?? 'light');

  return definedOptions({
    hasSession,
    token,
    locale,
    direction,
    theme,
    colorScheme,
    themeMode,
    session: {
      authenticated: hasSession,
    },
  });
}

/**
 * 从 SvelteKit `RequestEvent`（`cookies` 与 `request.headers`）提取服务端渲染上下文，
 * 供 `hooks.server.ts` 统一填充 `event.locals`。
 */
export function extractSvelteKitRequestContext(
  event: {
    cookies: SvelteKitCookieReader;
    request?: { headers?: { get: (name: string) => string | null } };
  },
  options: ExtractSvelteKitContextOptions = {},
): SvelteKitRequestContext {
  const resolved = resolveSsrContext(event, options);
  const explicitThemeMode = normalizeThemeMode(
    event.cookies.get(options.themeModeCookieName ?? 'svadmin_theme_mode'),
  );
  return definedOptions({
    hasSession: resolved.hasSession,
    token: resolved.token,
    locale: resolved.locale,
    theme: resolved.theme,
    colorScheme: resolved.colorScheme,
    themeMode: explicitThemeMode,
    session: resolved.session,
  });
}

export interface SvelteKitLocalsSvadmin {
  hasSession: boolean;
  token?: string;
  locale: string;
  direction: LocaleDirection;
  theme: string;
  colorScheme: AdminColorScheme;
  themeMode: AdminThemeMode;
  session: AdminSsrSession;
  translations: Record<string, Record<string, string>>;
}

export interface SvelteKitHandleAuthResult {
  authenticated: boolean;
  user?: Record<string, unknown> | null;
  roles?: string[];
  tenantId?: string;
}

export interface CanAccessRouteInput<TEvent extends SvelteKitHandleEventLike = SvelteKitHandleEventLike> {
  event: TEvent;
  pathname: string;
  session: AdminSsrSession;
  context: SvelteKitRequestContext;
  locals: SvelteKitLocalsSvadmin;
}

export interface CreateSvelteKitHandleOptions extends ExtractSvelteKitContextOptions {
  /** Optional custom authentication/authorization check for each request. */
  authGuard?: (
    event: SvelteKitHandleEventLike,
    context: SvelteKitRequestContext,
  ) => boolean | SvelteKitHandleAuthResult | Promise<boolean | SvelteKitHandleAuthResult>;
  /** Optional RBAC check invoked for authenticated requests matching `protectedPrefixes`. */
  canAccessRoute?: (input: CanAccessRouteInput) => boolean | Promise<boolean>;
  /** Optional redirect target when `canAccessRoute` returns `false` (returns 403 Response if omitted). */
  forbiddenPath?: string;
  /** Optional custom forbidden response handler when `canAccessRoute` returns `false`. */
  onForbidden?: (input: {
    event: SvelteKitHandleEventLike;
    pathname: string;
    session: AdminSsrSession;
  }) => Response | Promise<Response>;
  /** Route prefixes requiring authentication (e.g. `['/admin', '/dashboard']`). */
  protectedPrefixes?: readonly string[];
  /** Redirect path for unauthenticated requests to protected routes (default `'/login'`). */
  loginPath?: string;
  /** Optional query param name to attach the original URL on redirect (e.g. `'redirect'`). */
  redirectParam?: string;
  /** Preload extended locale dictionary into `event.locals.svadmin.translations` safely (default `true`). */
  preloadLocale?: boolean;
  /** Inject `lang`, `dir`, and `data-color-scheme` onto `<html>` via `transformPageChunk` (default `true`). */
  injectHtmlAttributes?: boolean;
  /** Override SvelteKit's `redirect` helper (useful in unit tests). */
  redirectTo?: (status: number, location: string) => never;
}

function normalizeRoutePrefix(prefix: string): string {
  const withSlash = prefix.startsWith('/') ? prefix : `/${prefix}`;
  return withSlash.length > 1 && withSlash.endsWith('/') ? withSlash.slice(0, -1) : withSlash;
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  const normalized = normalizeRoutePrefix(prefix);
  if (normalized === '/') return true;
  return pathname === normalized || pathname.startsWith(`${normalized}/`);
}

/**
 * 一站式 SvelteKit `hooks.server.ts` `handle` 工厂：
 * 1. 提取会话、语言、主题与色系，并安全预加载扩展语言包（不污染全局 `locales`）。
 * 2. 填充 `event.locals.svadmin`。
 * 3. 可选校验 `protectedPrefixes` 并在未登录时重定向到 `loginPath`。
 * 4. 通过 `transformPageChunk` 为 `<html>` 注入 `lang`、`dir` 与 `data-color-scheme`。
 */
export function createSvelteKitHandle(options: CreateSvelteKitHandleOptions = {}) {
  const loginPath = normalizeRoutePrefix(options.loginPath ?? '/login');

  return async <TEvent extends SvelteKitHandleEventLike>({
    event,
    resolve,
  }: {
    event: TEvent;
    resolve: (event: TEvent, opts?: SvelteKitResolveOptionsLike) => Promise<Response> | Response;
  }): Promise<Response> => {
    const context = resolveSsrContext(event, options);
    const direction = context.direction;
    const translations = options.preloadLocale === false
      ? {}
      : await preloadLocalePacks([context.locale], { global: false });

    let session: AdminSsrSession = context.session;
    if (options.authGuard) {
      const decision = await options.authGuard(event, context);
      if (typeof decision === 'boolean') {
        session = { ...context.session, authenticated: decision };
      } else {
        session = definedOptions({
          authenticated: Boolean(decision.authenticated),
          user: decision.user === null ? null : sanitizeRecord(decision.user ?? undefined),
          roles: Array.isArray(decision.roles) ? [...decision.roles] : undefined,
          tenantId: typeof decision.tenantId === 'string' ? decision.tenantId : undefined,
        });
      }
    }

    const localsSvadmin: SvelteKitLocalsSvadmin = definedOptions({
      hasSession: session.authenticated,
      token: context.token,
      locale: context.locale,
      direction,
      theme: context.theme,
      colorScheme: context.colorScheme,
      themeMode: context.themeMode,
      session,
      translations,
    });
    (event.locals as Record<string, unknown>)['svadmin'] = localsSvadmin;

    const prefixes = options.protectedPrefixes ?? [];
    const pathname = event.url.pathname;
    const isProtected = prefixes.some((prefix) => matchesPrefix(pathname, prefix));
    const isLoginRoute = matchesPrefix(pathname, loginPath);

    if (isProtected && !isLoginRoute && !session.authenticated) {
      const target = options.redirectParam
        ? `${loginPath}?${encodeURIComponent(options.redirectParam)}=${encodeURIComponent(`${pathname}${event.url.search}`)}`
        : loginPath;
      const doRedirect = options.redirectTo ?? ((status: number, location: string): never => redirect(status, location));
      doRedirect(302, target);
    }

    if (isProtected && !isLoginRoute && session.authenticated && options.canAccessRoute) {
      const allowed = await options.canAccessRoute({
        event,
        pathname,
        session,
        context,
        locals: localsSvadmin,
      });
      if (!allowed) {
        if (options.onForbidden) {
          return await options.onForbidden({ event, pathname, session });
        }
        if (options.forbiddenPath) {
          const doRedirect = options.redirectTo ?? ((status: number, location: string): never => redirect(status, location));
          doRedirect(302, normalizeRoutePrefix(options.forbiddenPath));
        }
        return new Response('Forbidden', {
          status: 403,
          headers: { 'content-type': 'text/plain; charset=utf-8' },
        });
      }
    }

    if (options.injectHtmlAttributes === false) {
      return await resolve(event);
    }

    return await resolve(event, {
      transformPageChunk: ({ html }) => injectHtmlPageAttributes(html, {
        lang: context.locale,
        dir: direction,
        theme: context.theme,
        themeMode: context.themeMode,
        colorScheme: context.colorScheme,
      }),
    });
  };
}

export interface CreateAdminLayoutServerLoadOptions<
  TEvent extends {
    cookies: SvelteKitCookieReader;
    request?: { headers?: { get: (name: string) => string | null } };
    locals?: object;
  } = {
    cookies: SvelteKitCookieReader;
    request?: { headers?: { get: (name: string) => string | null } };
    locals?: object;
  },
> extends ExtractSvelteKitContextOptions {
  preloadLocale?: boolean;
  extraLocales?: readonly string[];
  initialState?: Record<string, unknown> | ((event: TEvent) => Record<string, unknown> | Promise<Record<string, unknown>>);
  queries?: ReadonlyArray<AdminDehydratedQuery> | ((event: TEvent) => ReadonlyArray<AdminDehydratedQuery> | Promise<ReadonlyArray<AdminDehydratedQuery>>);
  meta?: Record<string, unknown> | ((event: TEvent) => Record<string, unknown> | Promise<Record<string, unknown>>);
  session?: AdminSsrSession | ((event: TEvent) => AdminSsrSession | null | undefined | Promise<AdminSsrSession | null | undefined>);
}

/** 创建面向 `+layout.server.ts` 的顶层布局加载器，直接返回脱水后的 `AdminSsrState`（含 `translations`）。 */
export function createAdminLayoutServerLoad<
  TEvent extends {
    cookies: SvelteKitCookieReader;
    request?: { headers?: { get: (name: string) => string | null } };
    locals?: object;
  } = {
    cookies: SvelteKitCookieReader;
    request?: { headers?: { get: (name: string) => string | null } };
    locals?: object;
  },
>(options: CreateAdminLayoutServerLoadOptions<TEvent> = {}) {
  return async (event: TEvent): Promise<AdminSsrState> => {
    const localsSvadmin = (event.locals as { svadmin?: Partial<SvelteKitLocalsSvadmin> } | undefined)?.svadmin;
    const fallbackCtx = localsSvadmin ? undefined : resolveSsrContext(event, options);
    const locale = localsSvadmin?.locale ?? fallbackCtx?.locale ?? options.defaultLocale ?? 'en';

    let translations = localsSvadmin?.translations;
    const shouldPreload = options.preloadLocale !== false;
    const missingPrimary = !translations || Object.keys(translations).length === 0;
    if (shouldPreload && (missingPrimary || (options.extraLocales && options.extraLocales.length > 0))) {
      const targetLocales = [
        ...(missingPrimary ? [locale] : []),
        ...(options.extraLocales ?? []),
      ];
      if (targetLocales.length > 0) {
        const loaded = await preloadLocalePacks(targetLocales, { global: false });
        translations = { ...(translations ?? {}), ...loaded };
      }
    }

    const session = typeof options.session === 'function'
      ? await options.session(event)
      : options.session;
    const initialState = typeof options.initialState === 'function'
      ? await options.initialState(event)
      : options.initialState;
    const queries = typeof options.queries === 'function'
      ? await options.queries(event)
      : options.queries;
    const meta = typeof options.meta === 'function'
      ? await options.meta(event)
      : options.meta;

    return dehydrateAdminState(definedOptions({
      locale,
      theme: localsSvadmin?.theme ?? fallbackCtx?.theme,
      colorScheme: localsSvadmin?.colorScheme ?? fallbackCtx?.colorScheme,
      themeMode: localsSvadmin?.themeMode ?? fallbackCtx?.themeMode,
      session: session === undefined ? (localsSvadmin?.session ?? fallbackCtx?.session) : session,
      locals: localsSvadmin,
      translations,
      initialState,
      queries,
      meta,
    }));
  };
}

/**
 * 构建支持关键数据同步脱水 + 非关键数据流式注水的 SvelteKit 3 `load` 函数。
 * 每个流式 Promise 都在内部捕获异常并封装为 `StreamedQueryEnvelope`，避免单个慢接口中断整条流。
 */
export function createStreamingAdminLoad<
  TEvent extends {
    cookies: SvelteKitCookieReader;
    request?: { headers?: { get: (name: string) => string | null } };
    locals?: object;
  } = {
    cookies: SvelteKitCookieReader;
    request?: { headers?: { get: (name: string) => string | null } };
    locals?: object;
  },
>(options: StreamingAdminLoadOptions<TEvent> = {}) {
  const baseLoader = createAdminLayoutServerLoad(options);
  const streamedTasks = options.streamedQueries ?? [];
  const now = options.now ?? (() => Date.now());

  return async (event: TEvent): Promise<StreamingAdminPageData> => {
    const state = await baseLoader(event);
    const streamed = buildStreamedQueryMap(event, streamedTasks, now);
    return { ...state, streamed };
  };
}
