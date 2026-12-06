import { definedOptions } from './defined-options';
import { notify } from './notification.svelte';
import { toast } from './toast.svelte';
import { HttpError } from './types';

export const ErrorShowType = {
  SILENT: 0,
  WARN_MESSAGE: 1,
  ERROR_MESSAGE: 2,
  NOTIFICATION: 4,
  REDIRECT: 9,
} as const;

export type ErrorShowTypeValue = (typeof ErrorShowType)[keyof typeof ErrorShowType];

export interface RequestConfig extends RequestInit {
  url?: string;
  baseURL?: string;
  params?: Record<string, string | number | boolean | null | undefined>;
  data?: unknown;
  timeout?: number;
  retry?: number;
  retryDelay?: number;
  skipErrorHandler?: boolean;
  getResponse?: boolean;
  _retried?: boolean;
  [key: string]: unknown;
}

export interface RequestBizErrorInfo {
  success?: boolean;
  data?: unknown;
  errorCode?: string | number;
  errorMessage?: string;
  showType?: ErrorShowTypeValue;
}

export class BizError extends HttpError {
  showType: ErrorShowTypeValue;
  info?: RequestBizErrorInfo;

  constructor(
    message: string,
    showType: ErrorShowTypeValue = ErrorShowType.ERROR_MESSAGE,
    code?: string | number,
    info?: RequestBizErrorInfo,
  ) {
    super(message, 200, undefined, definedOptions({
      code: code === undefined ? undefined : String(code),
      details: info,
    }));
    this.name = 'BizError';
    this.showType = showType;
    if (info !== undefined) this.info = info;
  }
}

export type RequestInterceptor = (
  url: string,
  config: RequestConfig,
) => { url: string; options: RequestConfig } | Promise<{ url: string; options: RequestConfig }>;

export type ResponseInterceptor = (
  response: Response,
  config: RequestConfig,
) => Response | Promise<Response>;

export type ErrorInterceptor = (
  error: unknown,
  config: RequestConfig,
) => unknown;

export interface RequestErrorConfig {
  errorThrower?: (res: unknown) => void;
  errorHandler?: (error: unknown, opts: RequestConfig) => void;
  adaptResponse?: (data: unknown) => RequestBizErrorInfo | undefined;
}

export interface RequestClientOptions {
  baseURL?: string;
  headers?: Record<string, string>;
  timeout?: number;
  retry?: number;
  retryDelay?: number;
  fetchImpl?: typeof fetch;
  requestInterceptors?: RequestInterceptor[];
  responseInterceptors?: ResponseInterceptor[];
  errorInterceptors?: ErrorInterceptor[];
  errorConfig?: RequestErrorConfig;
  refreshToken?: (() => Promise<string | boolean>) | (() => Promise<void>);
  onUnauthorized?: (error: unknown) => void;
  onRedirect?: (targetPath: string) => void;
  loginPath?: string;
}

export interface RequestClient {
  <T = unknown>(url: string, config?: RequestConfig): Promise<T>;
  get: <T = unknown>(url: string, config?: RequestConfig) => Promise<T>;
  post: <T = unknown>(url: string, data?: unknown, config?: RequestConfig) => Promise<T>;
  put: <T = unknown>(url: string, data?: unknown, config?: RequestConfig) => Promise<T>;
  patch: <T = unknown>(url: string, data?: unknown, config?: RequestConfig) => Promise<T>;
  delete: <T = unknown>(url: string, config?: RequestConfig) => Promise<T>;
}

function appendQueryParams(
  rawUrl: string,
  params?: Record<string, string | number | boolean | null | undefined>,
): string {
  if (!params) return rawUrl;
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null);
  if (entries.length === 0) return rawUrl;
  const qs = entries
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return rawUrl.includes('?') ? `${rawUrl}&${qs}` : `${rawUrl}?${qs}`;
}

function performLoginRedirect(loginPath: string | undefined, onRedirect?: (targetPath: string) => void): void {
  if (!loginPath) return;
  if (onRedirect) {
    onRedirect(loginPath);
    return;
  }
  if (typeof window === 'undefined') return;
  if (loginPath.startsWith('#') || window.location.hash.startsWith('#/')) {
    window.location.hash = `#${loginPath.replace(/^#/, '')}`;
    return;
  }
  const normalizedPath = loginPath.startsWith('/') ? loginPath : `/${loginPath}`;
  if (typeof window.history?.pushState === 'function') {
    window.history.pushState(null, '', normalizedPath);
    window.dispatchEvent(new PopStateEvent('popstate'));
  } else {
    window.location.assign(normalizedPath);
  }
}

function defaultDispatchShowType(
  message: string,
  showType: ErrorShowTypeValue,
  loginPath?: string,
  onRedirect?: (targetPath: string) => void,
): void {
  switch (showType) {
    case ErrorShowType.SILENT:
      return;
    case ErrorShowType.WARN_MESSAGE:
      toast.warning(message);
      return;
    case ErrorShowType.NOTIFICATION:
      notify({ type: 'error', message });
      return;
    case ErrorShowType.REDIRECT:
      toast.error(message);
      performLoginRedirect(loginPath, onRedirect);
      return;
    case ErrorShowType.ERROR_MESSAGE:
    default:
      toast.error(message);
  }
}

export function createRequestClient(clientConfig: RequestClientOptions = {}): RequestClient {
  const fetchFn = clientConfig.fetchImpl ?? globalThis.fetch;
  let inflightRefresh: Promise<string | boolean | undefined> | Promise<void> | null = null;
  let refreshedAccessToken: string | undefined;

  async function runSingleFlightRefresh(): Promise<{ ok: boolean; token?: string }> {
    if (!clientConfig.refreshToken) return { ok: false };
    if (!inflightRefresh) {
      inflightRefresh = clientConfig.refreshToken().finally(() => {
        inflightRefresh = null;
      });
    }
    try {
      const res = await inflightRefresh;
      if (typeof res === 'string' && res.length > 0) {
        refreshedAccessToken = res;
        return { ok: true, token: res };
      }
      return { ok: res !== false };
    } catch {
      return { ok: false };
    }
  }

  function handleError(error: unknown, opts: RequestConfig): never {
    let processed = error;
    for (const interceptor of clientConfig.errorInterceptors ?? []) {
      const next = interceptor(processed, opts);
      if (next !== undefined) processed = next;
    }
    if (!opts.skipErrorHandler) {
      if (clientConfig.errorConfig?.errorHandler) {
        clientConfig.errorConfig.errorHandler(processed, opts);
      } else if (processed instanceof BizError) {
        defaultDispatchShowType(processed.message, processed.showType, clientConfig.loginPath, clientConfig.onRedirect);
      } else if (processed instanceof HttpError) {
        const showType = processed.statusCode === 401 ? ErrorShowType.REDIRECT : ErrorShowType.ERROR_MESSAGE;
        defaultDispatchShowType(processed.message, showType, clientConfig.loginPath, clientConfig.onRedirect);
      } else if (processed instanceof Error) {
        defaultDispatchShowType(processed.message, ErrorShowType.ERROR_MESSAGE, clientConfig.loginPath, clientConfig.onRedirect);
      }
    }
    throw processed;
  }

  async function sleep(ms: number): Promise<void> {
    if (ms <= 0) return;
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function execute<T = unknown>(rawUrl: string, initialConfig: RequestConfig = {}, retryAttempt = 0): Promise<T> {
    let url = rawUrl;
    const baseURL = initialConfig.baseURL ?? clientConfig.baseURL ?? '';
    if (baseURL && !/^https?:\/\//i.test(url)) {
      url = `${baseURL.replace(/\/+$/, '')}/${url.replace(/^\/+/, '')}`;
    }
    url = appendQueryParams(url, initialConfig.params);

    const mergedHeaders = new Headers({
      ...(clientConfig.headers ?? {}),
      ...(initialConfig.headers instanceof Headers
        ? Object.fromEntries(initialConfig.headers.entries())
        : (initialConfig.headers as Record<string, string> | undefined) ?? {}),
    });

    if (refreshedAccessToken && !mergedHeaders.has('Authorization')) {
      mergedHeaders.set('Authorization', `Bearer ${refreshedAccessToken}`);
    }

    let body = initialConfig.body;
    if (body === undefined && initialConfig.data !== undefined) {
      if (typeof FormData !== 'undefined' && initialConfig.data instanceof FormData) {
        body = initialConfig.data;
      } else if (typeof initialConfig.data === 'string') {
        body = initialConfig.data;
      } else {
        body = JSON.stringify(initialConfig.data);
        if (!mergedHeaders.has('Content-Type')) {
          mergedHeaders.set('Content-Type', 'application/json');
        }
      }
    }

    let options: RequestConfig = {
      ...initialConfig,
      headers: mergedHeaders,
      ...(body !== undefined ? { body } : {}),
    };

    for (const interceptor of clientConfig.requestInterceptors ?? []) {
      const intercepted = await interceptor(url, options);
      url = intercepted.url;
      options = intercepted.options;
    }

    const timeout = options.timeout ?? clientConfig.timeout;
    const controller = typeof AbortController !== 'undefined' && timeout && !options.signal
      ? new AbortController()
      : undefined;
    const timer = controller && timeout
      ? setTimeout(() => controller.abort(new Error(`Request timeout after ${timeout}ms`)), timeout)
      : undefined;

    try {
      let response = await fetchFn(url, {
        ...options,
        ...(controller ? { signal: controller.signal } : {}),
      });

      if (response.status === 401 && clientConfig.refreshToken && !options._retried) {
        const refreshed = await runSingleFlightRefresh();
        if (refreshed.ok) {
          const retryHeaders = new Headers(options.headers);
          if (refreshed.token) retryHeaders.set('Authorization', `Bearer ${refreshed.token}`);
          return await execute<T>(rawUrl, {
            ...initialConfig,
            headers: retryHeaders,
            _retried: true,
          });
        }
        clientConfig.onUnauthorized?.(new HttpError('Unauthorized', 401));
      }

      for (const interceptor of clientConfig.responseInterceptors ?? []) {
        response = await interceptor(response, options);
      }

      if (response.status >= 500 && response.status < 600) {
        const maxRetries = Math.max(0, options.retry ?? clientConfig.retry ?? 0);
        if (retryAttempt < maxRetries) {
          const baseDelay = options.retryDelay ?? clientConfig.retryDelay ?? 300;
          await sleep(baseDelay * (2 ** retryAttempt));
          return await execute<T>(rawUrl, initialConfig, retryAttempt + 1);
        }
      }

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        let parsedBody: Record<string, unknown> | undefined;
        try {
          const json = text ? (JSON.parse(text) as unknown) : undefined;
          if (json && typeof json === 'object' && !Array.isArray(json)) {
            parsedBody = json as Record<string, unknown>;
          }
        } catch {
          // non-JSON response body
        }
        const message = typeof parsedBody?.['message'] === 'string'
          ? parsedBody['message']
          : response.statusText || `HTTP ${response.status}`;
        const err = new HttpError(message, response.status, undefined, definedOptions({
          code: typeof parsedBody?.['code'] === 'string' ? parsedBody['code'] : undefined,
          body: parsedBody ?? text,
        }));
        if (response.status === 401) clientConfig.onUnauthorized?.(err);
        return handleError(err, options);
      }

      if (options.getResponse) {
        return response as unknown as T;
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (response.status === 204 || !contentType) {
        const text = await response.text().catch(() => '');
        if (!text) return undefined as unknown as T;
        try {
          const parsed = JSON.parse(text) as unknown;
          checkBizEnvelope(parsed);
          return parsed as T;
        } catch (err) {
          if (err instanceof BizError) return handleError(err, options);
          return text as unknown as T;
        }
      }

      if (contentType.includes('application/json')) {
        const data = await response.json();
        try {
          checkBizEnvelope(data);
        } catch (err) {
          return handleError(err, options);
        }
        return data as T;
      }

      return (await response.text()) as unknown as T;
    } catch (err) {
      return handleError(err, options);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  function checkBizEnvelope(payload: unknown): void {
    if (clientConfig.errorConfig?.errorThrower) {
      clientConfig.errorConfig.errorThrower(payload);
      return;
    }
    if (clientConfig.errorConfig?.adaptResponse) {
      const info = clientConfig.errorConfig.adaptResponse(payload);
      if (info && info.success === false) {
        throw new BizError(
          info.errorMessage ?? 'Request failed',
          info.showType ?? ErrorShowType.ERROR_MESSAGE,
          info.errorCode,
          info,
        );
      }
    }
  }

  const client = execute as RequestClient;
  client.get = <T = unknown>(url: string, config?: RequestConfig) => execute<T>(url, { ...config, method: 'GET' });
  client.post = <T = unknown>(url: string, data?: unknown, config?: RequestConfig) => execute<T>(url, { ...config, method: 'POST', data });
  client.put = <T = unknown>(url: string, data?: unknown, config?: RequestConfig) => execute<T>(url, { ...config, method: 'PUT', data });
  client.patch = <T = unknown>(url: string, data?: unknown, config?: RequestConfig) => execute<T>(url, { ...config, method: 'PATCH', data });
  client.delete = <T = unknown>(url: string, config?: RequestConfig) => execute<T>(url, { ...config, method: 'DELETE' });
  return client;
}
