import { definedOptions } from './defined-options';
import {
  applyBizEnvelopeCheck,
  BizError,
  defaultDispatchShowType,
  ErrorShowType,
  resolveEnvelopeConfig,
  type ErrorShowTypeValue,
  type RequestBizErrorInfo,
  type ResponseEnvelopeConfig,
} from './request-envelope';
import {
  appendQueryParams,
  buildRequestBodyAndHeaders,
  combineAbortSignals,
  computeBoundedRetryDelay,
  createAbortError,
  createInterceptorManager,
  DEFAULT_MAX_RETRY_DELAY_MS,
  DEFAULT_RETRY_METHODS,
  estimateBodyBytes,
  extractBearerToken,
  extractFilenameFromDisposition,
  isAbortError,
  normalizeUploadPayload,
  parseErrorResponseDetails,
  parseRetryAfterMs,
  runRequestInterceptors,
  sendWithXhr,
  serializeHeadersForDedupe,
  setAuthorizationHeader,
  sleepWithAbort,
  toProgressEvent,
  triggerBrowserDownload,
  wrapResponseWithDownloadProgress,
  type InterceptorManager,
  type ParamsSerializer,
  type RequestProgressEvent,
} from './request-helpers';
import { HttpError } from './types';

export { ErrorShowType, BizError };
export type {
  ErrorShowTypeValue,
  ParamsSerializer,
  RequestProgressEvent,
  InterceptorManager,
  RequestBizErrorInfo,
  ResponseEnvelopeConfig,
};

export type RequestResponseType = 'json' | 'text' | 'blob' | 'arraybuffer';

export interface ResolvedRequestConfig extends RequestConfig {
  url: string;
  method: string;
  headers: Headers;
}

export type ShouldRetryPredicate = (
  response: Response | undefined,
  error: unknown,
  attempt: number,
  config: ResolvedRequestConfig,
) => boolean;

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
  maxRetryDelay?: number;
  retryMethods?: readonly string[];
  shouldRetry?: ShouldRetryPredicate;
  /** 是否对并发的相同 GET 请求自动去重（默认 true）。 */
  dedupe?: boolean;
  skipErrorHandler?: boolean;
  getResponse?: boolean;
  onUploadProgress?: (event: RequestProgressEvent) => void;
  onDownloadProgress?: (event: RequestProgressEvent) => void;
  /** Enable built-in `{ success, data, errorCode, errorMessage, showType }` envelope handling. */
  bizEnvelope?: boolean | ResponseEnvelopeConfig;
  responseConfig?: ResponseEnvelopeConfig;
  /** Use browser `XMLHttpRequest` transport when `onUploadProgress` is provided (falls back to `fetch` in SSR/mocked `fetchImpl`). */
  useXhrForUploadProgress?: boolean;
  _retried?: boolean;
  [key: string]: unknown;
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
) => unknown | Promise<unknown>;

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
  maxRetryDelay?: number;
  retryMethods?: readonly string[];
  shouldRetry?: ShouldRetryPredicate;
  /** 是否对并发的相同 GET 请求自动去重（默认 true）。 */
  dedupe?: boolean;
  fetchImpl?: typeof fetch;
  paramsSerializer?: ParamsSerializer;
  requestInterceptors?: RequestInterceptor[];
  responseInterceptors?: ResponseInterceptor[];
  errorInterceptors?: ErrorInterceptor[];
  errorConfig?: RequestErrorConfig;
  bizEnvelope?: boolean | ResponseEnvelopeConfig;
  responseConfig?: ResponseEnvelopeConfig;
  useXhrForUploadProgress?: boolean;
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
  clearToken: () => void;
  resetAuth: () => void;
  readonly interceptors: {
    readonly request: InterceptorManager<RequestInterceptor>;
    readonly response: InterceptorManager<ResponseInterceptor>;
    readonly error: InterceptorManager<ErrorInterceptor>;
  };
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

interface InflightGetEntry {
  controller: AbortController;
  promise: Promise<unknown>;
  subscribers: number;
}

export function createRequestClient(clientConfig: RequestClientOptions = {}): RequestClient {
  const fetchFn = clientConfig.fetchImpl ?? globalThis.fetch;
  let inflightRefresh: Promise<string | boolean | undefined> | null = null;
  let refreshedAccessToken: string | undefined;
  let lastRefreshedToken: string | undefined;
  let lastRefreshHadToken = false;
  let refreshGeneration = 0;
  const clientActiveControllers = new Set<AbortController>();
  const inflightGets = new Map<string, InflightGetEntry>();
  const requestInterceptorMgr = createInterceptorManager(clientConfig.requestInterceptors);
  const responseInterceptorMgr = createInterceptorManager(clientConfig.responseInterceptors);
  const errorInterceptorMgr = createInterceptorManager(clientConfig.errorInterceptors);

  function applyRequestInterceptors(
    initialUrl: string,
    initialOptions: RequestConfig,
  ): { url: string; options: RequestConfig } | Promise<{ url: string; options: RequestConfig }> {
    return runRequestInterceptors(requestInterceptorMgr.list(), initialUrl, initialOptions);
  }

  function clearToken(): void {
    refreshedAccessToken = undefined;
    lastRefreshedToken = undefined;
    lastRefreshHadToken = false;
  }

  function resetAuth(): void {
    refreshedAccessToken = undefined;
    lastRefreshedToken = undefined;
    lastRefreshHadToken = false;
    inflightRefresh = null;
    refreshGeneration = 0;
  }

  async function runSingleFlightRefresh(
    requestGeneration = refreshGeneration,
    sentToken?: string,
  ): Promise<{ ok: boolean; token?: string }> {
    if (!clientConfig.refreshToken) return { ok: false };
    // 若在并发请求等待响应期间，另一路刚完成过一轮刷新，则复用最新令牌以避免重复消耗旋转 refresh token。
    if (!inflightRefresh && requestGeneration < refreshGeneration) {
      if (lastRefreshHadToken) {
        if (lastRefreshedToken !== undefined && sentToken !== lastRefreshedToken) {
          return { ok: true, token: lastRefreshedToken };
        }
      } else {
        return { ok: true };
      }
    }
    if (!inflightRefresh) {
      inflightRefresh = Promise.resolve(clientConfig.refreshToken())
        .then((res): string | boolean | undefined => {
          if (typeof res === 'string' && res.length > 0) {
            refreshedAccessToken = res;
            lastRefreshedToken = res;
            lastRefreshHadToken = true;
            refreshGeneration += 1;
            return res;
          }
          if (res !== false) {
            lastRefreshHadToken = false;
            refreshGeneration += 1;
            return true;
          }
          return false;
        })
        .finally(() => {
          inflightRefresh = null;
        });
    }
    try {
      const res = await inflightRefresh;
      if (typeof res === 'string' && res.length > 0) {
        return { ok: true, token: res };
      }
      return { ok: res !== false };
    } catch {
      return { ok: false };
    }
  }

  async function handleError(error: unknown, opts: RequestConfig): Promise<never> {
    let processed = error;
    for (const interceptor of errorInterceptorMgr.list()) {
      const next = await interceptor(processed, opts);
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

    const body = buildRequestBodyAndHeaders(initialConfig.body, initialConfig.data, mergedHeaders);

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
    attemptRefreshGeneration = refreshGeneration,
  ): Promise<T> {
    const outerSignalBundle = combineAbortSignals([requestController.signal, callerSignal]);
    const outerSignal = outerSignalBundle.signal;
    const method = (resolvedOptions.method ?? 'GET').toUpperCase();
    const resolvedHeaders = resolvedOptions.headers instanceof Headers
      ? resolvedOptions.headers
      : new Headers(resolvedOptions.headers as HeadersInit | undefined);
    const resolvedConfig: ResolvedRequestConfig = {
      ...resolvedOptions,
      url: resolvedUrl,
      method,
      headers: resolvedHeaders,
    };
    const allowedRetryMethods = (resolvedOptions.retryMethods ?? clientConfig.retryMethods ?? DEFAULT_RETRY_METHODS)
      .map((item) => item.toUpperCase());
    const isMethodRetryable = allowedRetryMethods.includes(method);
    const customShouldRetry = resolvedOptions.shouldRetry ?? clientConfig.shouldRetry;
    const maxRetryDelay = resolvedOptions.maxRetryDelay ?? clientConfig.maxRetryDelay ?? DEFAULT_MAX_RETRY_DELAY_MS;
    const sentToken = extractBearerToken(resolvedHeaders);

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

        const useXhrTransport = Boolean(
          resolvedOptions.onUploadProgress
          && resolvedOptions.body !== undefined
          && (resolvedOptions.useXhrForUploadProgress ?? clientConfig.useXhrForUploadProgress)
          && !clientConfig.fetchImpl
          && typeof window !== 'undefined'
          && typeof XMLHttpRequest !== 'undefined',
        );

        let response: Response;
        if (useXhrTransport) {
          response = await sendWithXhr(resolvedUrl, resolvedOptions, attemptSignal);
        } else {
          const uploadTotal = estimateBodyBytes(resolvedOptions.body);
          if (resolvedOptions.onUploadProgress && resolvedOptions.body !== undefined) {
            resolvedOptions.onUploadProgress(toProgressEvent(0, uploadTotal));
          }
          response = await fetchFn(resolvedUrl, {
            ...resolvedOptions,
            ...(attemptSignal ? { signal: attemptSignal } : {}),
          });
          if (resolvedOptions.onUploadProgress && resolvedOptions.body !== undefined) {
            resolvedOptions.onUploadProgress(toProgressEvent(uploadTotal ?? 0, uploadTotal));
          }
        }
        response = wrapResponseWithDownloadProgress(response, resolvedOptions.onDownloadProgress);

        if (response.status === 401 && clientConfig.refreshToken && !resolvedOptions._retried) {
          const refreshed = await runSingleFlightRefresh(attemptRefreshGeneration, sentToken);
          if (refreshed.ok) {
            const retryHeaders = refreshed.token
              ? setAuthorizationHeader(resolvedOptions.headers, refreshed.token)
              : new Headers(resolvedOptions.headers);
            const nextConfig: RequestConfig = {
              ...initialConfig,
              headers: retryHeaders,
              _retried: true,
            };
            const prepared = prepareOptionsSync(rawUrl, nextConfig);
            const reIntercepted = await applyRequestInterceptors(prepared.url, prepared.options);
            // 在请求拦截器之后再次覆盖 Authorization，防止拦截器注入旧令牌。
            const finalRetryOptions = refreshed.token
              ? {
                  ...reIntercepted.options,
                  headers: setAuthorizationHeader(reIntercepted.options.headers, refreshed.token),
                }
              : reIntercepted.options;
            return await runAttemptLoop<T>(
              rawUrl,
              nextConfig,
              reIntercepted.url,
              finalRetryOptions,
              requestController,
              callerSignal,
              0,
              refreshGeneration,
            );
          }
        }

        for (const interceptor of responseInterceptorMgr.list()) {
          response = await interceptor(response, resolvedOptions);
        }

        const isRetryStatus = response.status === 429 || (response.status >= 500 && response.status < 600);
        const maxRetries = Math.max(0, resolvedOptions.retry ?? clientConfig.retry ?? 0);
        const shouldRetryResponse = retryAttempt < maxRetries && !outerSignal?.aborted && (
          customShouldRetry
            ? customShouldRetry(response, undefined, retryAttempt, resolvedConfig)
            : (isRetryStatus && isMethodRetryable)
        );
        if (shouldRetryResponse) {
          const baseDelay = resolvedOptions.retryDelay ?? clientConfig.retryDelay ?? 300;
          const retryAfterMs = response.status === 429
            ? parseRetryAfterMs(response.headers.get('Retry-After'))
            : undefined;
          const delayMs = computeBoundedRetryDelay(baseDelay, retryAttempt, maxRetryDelay, retryAfterMs);
          void response.body?.cancel?.().catch(() => {});
          retryPlan = { delayMs };
        } else if (!response.ok) {
          const details = await parseErrorResponseDetails(response);
          const err = new HttpError(details.message, response.status, undefined, definedOptions({
            code: details.code,
            body: details.body,
          }));
          if (response.status === 401) clientConfig.onUnauthorized?.(err);
          return await handleError(err, resolvedOptions);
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
            return checkBizEnvelope(data, resolvedOptions) as T;
          } catch (err) {
            return await handleError(err, resolvedOptions);
          }
        } else {
          const contentType = response.headers.get('content-type') ?? '';
          if (response.status === 204 || !contentType) {
            const text = await response.text().catch(() => '');
            if (!text) return undefined as unknown as T;
            try {
              const parsed = JSON.parse(text) as unknown;
              return checkBizEnvelope(parsed, resolvedOptions) as T;
            } catch (err) {
              if (err instanceof BizError) return await handleError(err, resolvedOptions);
              return text as unknown as T;
            }
          }

          if (contentType.includes('application/json')) {
            const data = await response.json();
            try {
              return checkBizEnvelope(data, resolvedOptions) as T;
            } catch (err) {
              return await handleError(err, resolvedOptions);
            }
          }

          return (await response.text()) as unknown as T;
        }
      } catch (err) {
        const maxRetries = Math.max(0, resolvedOptions.retry ?? clientConfig.retry ?? 0);
        const shouldRetryError = !outerSignal?.aborted && !isAbortError(err) && retryAttempt < maxRetries && (
          customShouldRetry
            ? customShouldRetry(undefined, err, retryAttempt, resolvedConfig)
            : (isTransientNetworkError(err) && isMethodRetryable)
        );
        if (shouldRetryError) {
          const baseDelay = resolvedOptions.retryDelay ?? clientConfig.retryDelay ?? 300;
          retryPlan = { delayMs: computeBoundedRetryDelay(baseDelay, retryAttempt, maxRetryDelay) };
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
          return await handleError(abortErr, resolvedOptions);
        }
        return await runAttemptLoop<T>(
          rawUrl,
          initialConfig,
          resolvedUrl,
          retryPlan.nextOptions ?? resolvedOptions,
          requestController,
          callerSignal,
          retryAttempt + 1,
          attemptRefreshGeneration,
        );
      }

      if (hasAttemptError) {
        return await handleError(attemptError, resolvedOptions);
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
    attemptRefreshGeneration: number,
  ): Promise<T> {
    const trackGlobal = typeof window !== 'undefined';
    if (trackGlobal) globalActiveControllers.add(controller);
    clientActiveControllers.add(controller);
    return runAttemptLoop<T>(
      rawUrl,
      initialConfig,
      resolvedUrl,
      resolvedOptions,
      controller,
      callerSignal,
      0,
      attemptRefreshGeneration,
    ).finally(() => {
      if (trackGlobal) globalActiveControllers.delete(controller);
      clientActiveControllers.delete(controller);
    });
  }

  function subscribeToInflightGet<T>(
    entry: InflightGetEntry,
    callerSignal: AbortSignal | undefined,
    options: RequestConfig,
  ): Promise<T> {
    if (callerSignal?.aborted) {
      return handleErrorSafe(createAbortError(callerSignal.reason), options).then((processed) => Promise.reject(processed));
    }
    entry.subscribers += 1;
    if (!callerSignal) {
      return (entry.promise as Promise<T>).then(
        (value) => value,
        async (err) => {
          throw await handleErrorSafe(err, options);
        },
      ).finally(() => {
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
        void handleErrorSafe(createAbortError(callerSignal.reason), options).then(reject);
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
          void handleErrorSafe(err, options).then(reject);
        },
      );
    });
  }

  async function handleErrorSafe(error: unknown, opts: RequestConfig): Promise<unknown> {
    try {
      return await handleError(error, opts);
    } catch (processed) {
      return processed;
    }
  }

  function executeIntercepted<T = unknown>(
    rawUrl: string,
    initialConfig: RequestConfig,
    url: string,
    options: RequestConfig,
    attemptRefreshGeneration: number,
  ): Promise<T> {
    const method = (options.method ?? 'GET').toUpperCase();
    const shouldDedupe = method === 'GET'
      && options.dedupe !== false
      && clientConfig.dedupe !== false
      && !options.getResponse
      && !options._retried
      && !options.onDownloadProgress;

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
      const sharedOptions: RequestConfig = { ...options, skipErrorHandler: true };
      delete sharedOptions.signal;
      trackAndRun<T>(
        rawUrl,
        { ...initialConfig, skipErrorHandler: true },
        url,
        sharedOptions,
        sharedController,
        undefined,
        attemptRefreshGeneration,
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
      attemptRefreshGeneration,
    );
  }

  function execute<T = unknown>(rawUrl: string, initialConfig: RequestConfig = {}): Promise<T> {
    const attemptRefreshGeneration = refreshGeneration;
    const prepared = prepareOptionsSync(rawUrl, initialConfig);
    const maybeIntercepted = applyRequestInterceptors(prepared.url, prepared.options);
    if (maybeIntercepted instanceof Promise) {
      return maybeIntercepted.then((intercepted) =>
        executeIntercepted<T>(rawUrl, initialConfig, intercepted.url, intercepted.options, attemptRefreshGeneration),
      );
    }
    return executeIntercepted<T>(rawUrl, initialConfig, maybeIntercepted.url, maybeIntercepted.options, attemptRefreshGeneration);
  }

  function checkBizEnvelope(payload: unknown, opts: RequestConfig): unknown {
    return applyBizEnvelopeCheck(payload, {
      errorThrower: clientConfig.errorConfig?.errorThrower,
      adaptResponse: clientConfig.errorConfig?.adaptResponse,
      envelope: resolveEnvelopeConfig({
        clientResponseConfig: clientConfig.responseConfig,
        clientBizEnvelope: clientConfig.bizEnvelope,
        requestResponseConfig: opts.responseConfig,
        requestBizEnvelope: opts.bizEnvelope,
      }),
    });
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
  client.clearToken = clearToken;
  client.resetAuth = resetAuth;
  Object.defineProperty(client, 'interceptors', {
    value: {
      request: requestInterceptorMgr,
      response: responseInterceptorMgr,
      error: errorInterceptorMgr,
    },
    enumerable: true,
    configurable: false,
    writable: false,
  });
  return client;
}
