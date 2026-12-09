import { definedOptions } from './defined-options';
import { notify } from './notification.svelte';
import {
  appendQueryParams,
  combineAbortSignals,
  createAbortError,
  extractFilenameFromDisposition,
  isAbortError,
  normalizeUploadPayload,
  parseRetryAfterMs,
  performLoginRedirect,
  serializeHeadersForDedupe,
  sleepWithAbort,
  triggerBrowserDownload,
  type ParamsSerializer,
} from './request-helpers';
import { toast } from './toast.svelte';
import { HttpError } from './types';

export type { ParamsSerializer };

export const ErrorShowType = {
  SILENT: 0,
  WARN_MESSAGE: 1,
  ERROR_MESSAGE: 2,
  NOTIFICATION: 4,
  REDIRECT: 9,
} as const;

export type ErrorShowTypeValue = (typeof ErrorShowType)[keyof typeof ErrorShowType];

export type RequestResponseType = 'json' | 'text' | 'blob' | 'arraybuffer';

export interface RequestConfig extends RequestInit {
  url?: string;
  baseURL?: string;
  params?: Record<string, unknown>;
  paramsSerializer?: ParamsSerializer;
  responseType?: RequestResponseType;
  data?: unknown;
  timeout?: number;
  retry?: number;
  retryDelay?: number;
  /** 是否对并发的相同 GET 请求自动去重（默认 true）。 */
  dedupe?: boolean;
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
  /** 是否对并发的相同 GET 请求自动去重（默认 true）。 */
  dedupe?: boolean;
  fetchImpl?: typeof fetch;
  paramsSerializer?: ParamsSerializer;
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
  download: (url: string, filename?: string, config?: RequestConfig) => Promise<Blob>;
  upload: <T = unknown>(
    url: string,
    fileOrFormData: File | Blob | FormData | Record<string, unknown>,
    config?: RequestConfig,
  ) => Promise<T>;
  cancelAll: (reason?: unknown) => void;
}

const globalActiveControllers = new Set<AbortController>();

/** 取消所有通过 createRequestClient 发起的活跃请求。 */
export function cancelAll(reason?: unknown): void {
  for (const controller of [...globalActiveControllers]) {
    controller.abort(reason);
  }
}

function isTransientNetworkError(error: unknown): boolean {
  return !isAbortError(error) && !(error instanceof BizError) && !(error instanceof HttpError);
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

interface InflightGetEntry {
  controller: AbortController;
  promise: Promise<unknown>;
  subscribers: number;
}

export function createRequestClient(clientConfig: RequestClientOptions = {}): RequestClient {
  const fetchFn = clientConfig.fetchImpl ?? globalThis.fetch;
  let inflightRefresh: Promise<string | boolean | undefined> | Promise<void> | null = null;
  let refreshedAccessToken: string | undefined;
  const clientActiveControllers = new Set<AbortController>();
  const inflightGets = new Map<string, InflightGetEntry>();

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

  function prepareOptionsSync(
    rawUrl: string,
    initialConfig: RequestConfig,
  ): { url: string; options: RequestConfig; headers: Headers } {
    let url = rawUrl;
    const baseURL = initialConfig.baseURL ?? clientConfig.baseURL ?? '';
    if (baseURL && !/^https?:\/\//i.test(url)) {
      url = `${baseURL.replace(/\/+$/, '')}/${url.replace(/^\/+/, '')}`;
    }
    url = appendQueryParams(
      url,
      initialConfig.params,
      initialConfig.paramsSerializer ?? clientConfig.paramsSerializer,
    );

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
        mergedHeaders.delete('Content-Type');
      } else if (typeof Blob !== 'undefined' && initialConfig.data instanceof Blob) {
        body = initialConfig.data;
      } else if (typeof URLSearchParams !== 'undefined' && initialConfig.data instanceof URLSearchParams) {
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

    const options: RequestConfig = {
      ...initialConfig,
      headers: mergedHeaders,
      ...(body !== undefined ? { body } : {}),
    };

    return { url, options, headers: mergedHeaders };
  }

  async function runAttemptLoop<T = unknown>(
    rawUrl: string,
    initialConfig: RequestConfig,
    resolvedUrl: string,
    resolvedOptions: RequestConfig,
    requestController: AbortController,
    callerSignal: AbortSignal | undefined,
    retryAttempt = 0,
  ): Promise<T> {
    const outerSignalBundle = combineAbortSignals([requestController.signal, callerSignal]);
    const outerSignal = outerSignalBundle.signal;

    const timeout = resolvedOptions.timeout ?? clientConfig.timeout;
    const timeoutController = typeof AbortController !== 'undefined' && timeout
      ? new AbortController()
      : undefined;
    const attemptSignalBundle = combineAbortSignals([outerSignal, timeoutController?.signal]);
    const attemptSignal = attemptSignalBundle.signal;

    const timer = timeoutController && timeout
      ? setTimeout(() => timeoutController.abort(new Error(`Request timeout after ${timeout}ms`)), timeout)
      : undefined;

    let retryPlan: { delayMs: number; nextOptions?: RequestConfig } | null = null;
    let attemptError: unknown;
    let hasAttemptError = false;

    try {
      try {
        if (outerSignal?.aborted) {
          throw createAbortError(outerSignal.reason);
        }

        let response = await fetchFn(resolvedUrl, {
          ...resolvedOptions,
          ...(attemptSignal ? { signal: attemptSignal } : {}),
        });

        if (response.status === 401 && clientConfig.refreshToken && !resolvedOptions._retried) {
          const refreshed = await runSingleFlightRefresh();
          if (refreshed.ok) {
            const retryHeaders = new Headers(resolvedOptions.headers);
            if (refreshed.token) retryHeaders.set('Authorization', `Bearer ${refreshed.token}`);
            const nextConfig: RequestConfig = {
              ...initialConfig,
              headers: retryHeaders,
              _retried: true,
            };
            const prepared = prepareOptionsSync(rawUrl, nextConfig);
            return await runAttemptLoop<T>(
              rawUrl,
              nextConfig,
              prepared.url,
              prepared.options,
              requestController,
              callerSignal,
              0,
            );
          }
          clientConfig.onUnauthorized?.(new HttpError('Unauthorized', 401));
        }

        for (const interceptor of clientConfig.responseInterceptors ?? []) {
          response = await interceptor(response, resolvedOptions);
        }

        const isRetryStatus = response.status === 429 || (response.status >= 500 && response.status < 600);
        const maxRetries = Math.max(0, resolvedOptions.retry ?? clientConfig.retry ?? 0);
        if (isRetryStatus && retryAttempt < maxRetries && !outerSignal?.aborted) {
          const baseDelay = resolvedOptions.retryDelay ?? clientConfig.retryDelay ?? 300;
          const retryAfterMs = response.status === 429
            ? parseRetryAfterMs(response.headers.get('Retry-After'))
            : undefined;
          const delayMs = retryAfterMs ?? baseDelay * (2 ** retryAttempt);
          void response.body?.cancel?.().catch(() => {});
          retryPlan = { delayMs };
        } else if (!response.ok) {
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
          return handleError(err, resolvedOptions);
        } else if (resolvedOptions.getResponse) {
          return response as unknown as T;
        } else if (resolvedOptions.responseType === 'blob') {
          return (await response.blob()) as unknown as T;
        } else if (resolvedOptions.responseType === 'arraybuffer') {
          return (await response.arrayBuffer()) as unknown as T;
        } else if (resolvedOptions.responseType === 'text') {
          return (await response.text()) as unknown as T;
        } else if (resolvedOptions.responseType === 'json') {
          const data = await response.json();
          try {
            checkBizEnvelope(data);
          } catch (err) {
            return handleError(err, resolvedOptions);
          }
          return data as T;
        } else {
          const contentType = response.headers.get('content-type') ?? '';
          if (response.status === 204 || !contentType) {
            const text = await response.text().catch(() => '');
            if (!text) return undefined as unknown as T;
            try {
              const parsed = JSON.parse(text) as unknown;
              checkBizEnvelope(parsed);
              return parsed as T;
            } catch (err) {
              if (err instanceof BizError) return handleError(err, resolvedOptions);
              return text as unknown as T;
            }
          }

          if (contentType.includes('application/json')) {
            const data = await response.json();
            try {
              checkBizEnvelope(data);
            } catch (err) {
              return handleError(err, resolvedOptions);
            }
            return data as T;
          }

          return (await response.text()) as unknown as T;
        }
      } catch (err) {
        const maxRetries = Math.max(0, resolvedOptions.retry ?? clientConfig.retry ?? 0);
        if (!outerSignal?.aborted && retryAttempt < maxRetries && isTransientNetworkError(err)) {
          const baseDelay = resolvedOptions.retryDelay ?? clientConfig.retryDelay ?? 300;
          retryPlan = { delayMs: baseDelay * (2 ** retryAttempt) };
        } else {
          attemptError = err;
          hasAttemptError = true;
        }
      } finally {
        if (timer !== undefined) clearTimeout(timer);
        attemptSignalBundle.cleanup();
      }

      if (retryPlan) {
        try {
          await sleepWithAbort(retryPlan.delayMs, outerSignal);
        } catch (abortErr) {
          return handleError(abortErr, resolvedOptions);
        }
        return await runAttemptLoop<T>(
          rawUrl,
          initialConfig,
          resolvedUrl,
          retryPlan.nextOptions ?? resolvedOptions,
          requestController,
          callerSignal,
          retryAttempt + 1,
        );
      }

      if (hasAttemptError) {
        return handleError(attemptError, resolvedOptions);
      }

      return undefined as unknown as T;
    } finally {
      outerSignalBundle.cleanup();
    }
  }

  function trackAndRun<T = unknown>(
    rawUrl: string,
    initialConfig: RequestConfig,
    resolvedUrl: string,
    resolvedOptions: RequestConfig,
    controller: AbortController,
    callerSignal: AbortSignal | undefined,
  ): Promise<T> {
    globalActiveControllers.add(controller);
    clientActiveControllers.add(controller);
    return runAttemptLoop<T>(
      rawUrl,
      initialConfig,
      resolvedUrl,
      resolvedOptions,
      controller,
      callerSignal,
      0,
    ).finally(() => {
      globalActiveControllers.delete(controller);
      clientActiveControllers.delete(controller);
    });
  }

  function subscribeToInflightGet<T>(
    entry: InflightGetEntry,
    callerSignal: AbortSignal | undefined,
    options: RequestConfig,
  ): Promise<T> {
    if (callerSignal?.aborted) {
      return Promise.reject(handleErrorSafe(createAbortError(callerSignal.reason), options));
    }
    entry.subscribers += 1;
    if (!callerSignal) {
      return (entry.promise as Promise<T>).finally(() => {
        entry.subscribers = Math.max(0, entry.subscribers - 1);
      });
    }
    return new Promise<T>((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        callerSignal.removeEventListener('abort', onCallerAbort);
      };
      const onCallerAbort = () => {
        if (settled) return;
        settled = true;
        cleanup();
        entry.subscribers = Math.max(0, entry.subscribers - 1);
        if (entry.subscribers === 0 && !entry.controller.signal.aborted) {
          entry.controller.abort(callerSignal.reason);
        }
        reject(handleErrorSafe(createAbortError(callerSignal.reason), options));
      };
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
      (entry.promise as Promise<T>).then(
        (value) => {
          if (settled) return;
          settled = true;
          cleanup();
          entry.subscribers = Math.max(0, entry.subscribers - 1);
          resolve(value);
        },
        (err) => {
          if (settled) return;
          settled = true;
          cleanup();
          entry.subscribers = Math.max(0, entry.subscribers - 1);
          reject(err);
        },
      );
    });
  }

  function handleErrorSafe(error: unknown, opts: RequestConfig): unknown {
    try {
      return handleError(error, opts);
    } catch (processed) {
      return processed;
    }
  }

  async function execute<T = unknown>(rawUrl: string, initialConfig: RequestConfig = {}): Promise<T> {
    const prepared = prepareOptionsSync(rawUrl, initialConfig);
    let url = prepared.url;
    let options = prepared.options;

    for (const interceptor of clientConfig.requestInterceptors ?? []) {
      const next = interceptor(url, options);
      const intercepted = next instanceof Promise ? await next : next;
      url = intercepted.url;
      options = intercepted.options;
    }

    const method = (options.method ?? 'GET').toUpperCase();
    const shouldDedupe = method === 'GET'
      && options.dedupe !== false
      && clientConfig.dedupe !== false
      && !options.getResponse
      && !options._retried;

    if (shouldDedupe) {
      const callerSignal = options.signal ?? undefined;
      if (callerSignal?.aborted) {
        return handleError(createAbortError(callerSignal.reason), options);
      }
      const resolvedHeaders = options.headers instanceof Headers
        ? options.headers
        : new Headers(options.headers as HeadersInit | undefined);
      const dedupeKey = `GET::${url}::${options.responseType ?? 'auto'}::${serializeHeadersForDedupe(resolvedHeaders)}`;
      const existing = inflightGets.get(dedupeKey);
      if (existing && !existing.controller.signal.aborted) {
        return subscribeToInflightGet<T>(existing, callerSignal, options);
      }
      const sharedController = new AbortController();
      let resolveRaw!: (value: unknown) => void;
      let rejectRaw!: (reason?: unknown) => void;
      const rawPromise = new Promise<unknown>((res, rej) => {
        resolveRaw = res;
        rejectRaw = rej;
      });
      rawPromise.catch(() => {});
      const entry: InflightGetEntry = {
        controller: sharedController,
        promise: rawPromise,
        subscribers: 0,
      };
      inflightGets.set(dedupeKey, entry);
      const subscriberPromise = subscribeToInflightGet<T>(entry, callerSignal, options);
      const sharedOptions: RequestConfig = { ...options };
      delete sharedOptions.signal;
      trackAndRun<T>(
        rawUrl,
        initialConfig,
        url,
        sharedOptions,
        sharedController,
        undefined,
      ).then(
        (val) => resolveRaw(val),
        (err) => rejectRaw(err),
      ).finally(() => {
        if (inflightGets.get(dedupeKey) === entry) {
          inflightGets.delete(dedupeKey);
        }
      });
      return subscriberPromise;
    }

    const controller = new AbortController();
    return trackAndRun<T>(
      rawUrl,
      initialConfig,
      url,
      options,
      controller,
      options.signal ?? undefined,
    );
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
  client.download = async (url: string, filename?: string, config?: RequestConfig): Promise<Blob> => {
    const response = await execute<Response>(url, {
      ...config,
      method: config?.method ?? 'GET',
      getResponse: true,
    });
    const resolvedFilename = filename ?? extractFilenameFromDisposition(response.headers.get('content-disposition'));
    const blob = await response.blob();
    triggerBrowserDownload(blob, resolvedFilename);
    return blob;
  };
  client.upload = <T = unknown>(
    url: string,
    fileOrFormData: File | Blob | FormData | Record<string, unknown>,
    config?: RequestConfig,
  ) => {
    const formData = normalizeUploadPayload(fileOrFormData);
    return execute<T>(url, {
      ...config,
      method: config?.method ?? 'POST',
      data: formData,
    });
  };
  client.cancelAll = (reason?: unknown) => {
    for (const controller of [...clientActiveControllers]) {
      controller.abort(reason);
    }
  };
  return client;
}
