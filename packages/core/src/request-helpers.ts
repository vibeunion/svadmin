export type ParamsSerializer = (params: Record<string, unknown>) => string;

export function parseRetryAfterMs(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  if (!trimmed) return undefined;
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const seconds = Number(trimmed);
    return Number.isFinite(seconds) ? Math.max(0, Math.round(seconds * 1000)) : undefined;
  }
  const timestamp = Date.parse(trimmed);
  if (Number.isFinite(timestamp)) {
    return Math.max(0, timestamp - Date.now());
  }
  return undefined;
}

export const DEFAULT_RETRY_METHODS: readonly string[] = ['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE'];
export const DEFAULT_MAX_RETRY_DELAY_MS = 10_000;

export function extractBearerToken(headers: HeadersInit | undefined): string | undefined {
  if (!headers) return undefined;
  const resolved = headers instanceof Headers ? headers : new Headers(headers);
  const auth = resolved.get('Authorization');
  if (!auth) return undefined;
  const match = /^Bearer\s+(.+)$/i.exec(auth.trim());
  return match?.[1]?.trim() || undefined;
}

export function setAuthorizationHeader(headers: HeadersInit | undefined, token: string): Headers {
  const next = headers instanceof Headers ? new Headers(headers) : new Headers(headers);
  next.set('Authorization', `Bearer ${token}`);
  return next;
}

export function computeBoundedRetryDelay(
  baseDelay: number,
  attempt: number,
  maxRetryDelay: number,
  retryAfterMs?: number,
): number {
  const cap = Number.isFinite(maxRetryDelay) && maxRetryDelay >= 0
    ? maxRetryDelay
    : DEFAULT_MAX_RETRY_DELAY_MS;
  if (retryAfterMs !== undefined) {
    return Math.min(cap, Math.max(0, retryAfterMs));
  }
  const safeBase = Number.isFinite(baseDelay) && baseDelay >= 0 ? baseDelay : 300;
  const expDelay = Math.min(cap, safeBase * (2 ** attempt));
  // 等区间抖动 [0.5 * expDelay, expDelay]，避免惊群并严格受 maxRetryDelay 上限约束。
  return Math.round(expDelay * (0.5 + Math.random() * 0.5));
}

export function createAbortError(reason?: unknown): Error {
  if (reason instanceof Error) return reason;
  if (typeof DOMException !== 'undefined') {
    return new DOMException(typeof reason === 'string' && reason ? reason : 'Request aborted', 'AbortError');
  }
  const err = new Error(typeof reason === 'string' && reason ? reason : 'Request aborted');
  err.name = 'AbortError';
  return err;
}

export function isAbortError(error: unknown): boolean {
  if (typeof DOMException !== 'undefined' && error instanceof DOMException && error.name === 'AbortError') {
    return true;
  }
  return error instanceof Error && error.name === 'AbortError';
}

export function combineAbortSignals(signals: Array<AbortSignal | undefined>): {
  signal: AbortSignal | undefined;
  cleanup: () => void;
} {
  const active = signals.filter((s): s is AbortSignal => s !== undefined);
  if (active.length === 0) return { signal: undefined, cleanup: () => {} };
  if (active.length === 1) return { signal: active[0], cleanup: () => {} };
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.any === 'function') {
    return { signal: AbortSignal.any(active), cleanup: () => {} };
  }
  if (typeof AbortController === 'undefined') {
    return { signal: active[0], cleanup: () => {} };
  }
  const combined = new AbortController();
  const cleanups: Array<() => void> = [];
  for (const sig of active) {
    if (sig.aborted) {
      combined.abort(sig.reason);
      return { signal: combined.signal, cleanup: () => {} };
    }
    const onAbort = () => combined.abort(sig.reason);
    sig.addEventListener('abort', onAbort, { once: true });
    cleanups.push(() => sig.removeEventListener('abort', onAbort));
  }
  return {
    signal: combined.signal,
    cleanup: () => {
      for (const fn of cleanups) fn();
    },
  };
}

export async function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    throw createAbortError(signal.reason);
  }
  if (ms <= 0) return;
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError(signal?.reason));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export function serializeHeadersForDedupe(headers: Headers): string {
  return JSON.stringify(
    Array.from(headers.entries()).sort(([a], [b]) => a.localeCompare(b)),
  );
}

const dedupeObjectIds = new WeakMap<object, number>();
let nextDedupeObjectId = 1;

function getDedupeObjectId(obj: object): number {
  let id = dedupeObjectIds.get(obj);
  if (id === undefined) {
    id = nextDedupeObjectId++;
    dedupeObjectIds.set(obj, id);
  }
  return id;
}

function canonicalizeDedupeValue(value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value === 'function') return `fn#${getDedupeObjectId(value)}`;
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(canonicalizeDedupeValue);
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, val]) => val !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, val]) => [key, canonicalizeDedupeValue(val)]);
  return Object.fromEntries(entries);
}

/** 为并发 GET 去重生成包含 URL、响应模式、请求头与信封/凭证/错误处理配置的规范化键。 */
export function buildGetDedupeKey(
  url: string,
  options: {
    responseType?: string | undefined;
    bizEnvelope?: unknown;
    unwrapData?: unknown;
    responseConfig?: unknown;
    credentials?: RequestCredentials | undefined;
    errorConfig?: unknown;
  },
  headers: Headers,
): string {
  const envelopeAndOptions = JSON.stringify(
    canonicalizeDedupeValue({
      bizEnvelope: options.bizEnvelope ?? null,
      unwrapData: options.unwrapData ?? null,
      responseConfig: options.responseConfig ?? null,
      credentials: options.credentials ?? null,
      errorConfig: options.errorConfig ?? null,
    }),
  );
  return `GET::${url}::${options.responseType ?? 'auto'}::${serializeHeadersForDedupe(headers)}::${envelopeAndOptions}`;
}

export type CsrfHeaderOption = boolean | string | { name?: string; value?: string };

const CSRF_MUTATING_METHODS = new Set(['POST', 'PUT', 'DELETE', 'PATCH']);

/** 将 `HeadersInit` 合并为纯键值对象，便于请求拦截器使用展开语法读取或改写请求头。 */
export function mergePlainHeaders(
  base?: HeadersInit,
  override?: HeadersInit,
): Record<string, string> {
  const result: Record<string, string> = {};
  const lowerKeyToActual = new Map<string, string>();
  const setCaseInsensitive = (key: string, value: string) => {
    const lower = key.toLowerCase();
    const prevKey = lowerKeyToActual.get(lower);
    if (prevKey && prevKey !== key) {
      Reflect.deleteProperty(result, prevKey);
    }
    lowerKeyToActual.set(lower, key);
    result[key] = value;
  };
  const appendFrom = (source: HeadersInit | undefined) => {
    if (!source) return;
    if (source instanceof Headers) {
      source.forEach((value, key) => {
        setCaseInsensitive(key, value);
      });
      return;
    }
    if (Array.isArray(source)) {
      for (const pair of source) {
        if (pair[0]) setCaseInsensitive(pair[0], pair[1] ?? '');
      }
      return;
    }
    for (const [key, value] of Object.entries(source)) {
      if (value !== undefined) setCaseInsensitive(key, String(value));
    }
  };
  appendFrom(base);
  appendFrom(override);
  return result;
}

/** 在变更请求方法上按配置注入 CSRF 请求头（默认对齐 http.ts：X-Requested-With: XMLHttpRequest）。 */
export function applyCsrfHeader(
  headers: Headers,
  method: string | undefined,
  csrfProtection: boolean | undefined,
  csrfHeader: CsrfHeaderOption | undefined,
): void {
  if (csrfProtection === false || csrfHeader === false) return;
  const enabled = csrfProtection ?? true;
  if (!enabled) return;
  const upperMethod = (method ?? 'GET').toUpperCase();
  if (!CSRF_MUTATING_METHODS.has(upperMethod)) return;

  let headerName = 'X-Requested-With';
  let headerValue = 'XMLHttpRequest';
  if (typeof csrfHeader === 'string' && csrfHeader.trim()) {
    headerName = csrfHeader.trim();
  } else if (csrfHeader && typeof csrfHeader === 'object') {
    if (typeof csrfHeader.name === 'string' && csrfHeader.name.trim()) {
      headerName = csrfHeader.name.trim();
    }
    if (typeof csrfHeader.value === 'string' && csrfHeader.value.length > 0) {
      headerValue = csrfHeader.value;
    }
  }
  if (!headers.has(headerName)) {
    headers.set(headerName, headerValue);
  }
}

export function defaultSerializeParams(params: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v)) {
      for (const item of v) {
        if (item !== undefined && item !== null) {
          parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(item))}`);
        }
      }
      continue;
    }
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.join('&');
}

export function appendQueryParams(
  rawUrl: string,
  params?: Record<string, unknown>,
  serializer?: ParamsSerializer,
): string {
  if (!params) return rawUrl;
  const qs = (serializer ?? defaultSerializeParams)(params).replace(/^\?/, '');
  if (!qs) return rawUrl;
  return rawUrl.includes('?') ? `${rawUrl}&${qs}` : `${rawUrl}?${qs}`;
}

export function extractFilenameFromDisposition(disposition: string | null): string | undefined {
  if (!disposition) return undefined;
  const utf8Match = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(disposition);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim().replace(/^["']|["']$/g, ''));
    } catch {
      return utf8Match[1].trim();
    }
  }
  const plainMatch = /filename\s*=\s*("([^"]+)"|([^;]+))/i.exec(disposition);
  return (plainMatch?.[2] ?? plainMatch?.[3])?.trim();
}

export function triggerBrowserDownload(blob: Blob, filename?: string): void {
  if (
    typeof document === 'undefined'
    || typeof URL === 'undefined'
    || typeof URL.createObjectURL !== 'function'
  ) {
    return;
  }
  try {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    if (filename) link.download = filename;
    link.style.display = 'none';
    document.body?.appendChild(link);
    link.click();
    link.remove();
    if (typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    // 非标准 DOM 环境下忽略自动触发下载
  }
}

export function normalizeUploadPayload(
  input: File | Blob | FormData | Record<string, unknown>,
): FormData {
  if (typeof FormData !== 'undefined' && input instanceof FormData) {
    return input;
  }
  const formData = new FormData();
  if (
    (typeof File !== 'undefined' && input instanceof File)
    || (typeof Blob !== 'undefined' && input instanceof Blob)
  ) {
    const name = typeof File !== 'undefined' && input instanceof File ? input.name : 'blob';
    formData.append('file', input, name);
    return formData;
  }
  if (input && typeof input === 'object') {
    for (const [key, value] of Object.entries(input)) {
      if (value === undefined || value === null) continue;
      if (typeof Blob !== 'undefined' && value instanceof Blob) {
        formData.append(key, value);
      } else if (Array.isArray(value)) {
        for (const item of value) {
          if (item === undefined || item === null) continue;
          if (typeof Blob !== 'undefined' && item instanceof Blob) {
            formData.append(key, item);
          } else {
            formData.append(key, String(item));
          }
        }
      } else {
        formData.append(key, String(value));
      }
    }
  }
  return formData;
}

export function performLoginRedirect(loginPath: string | undefined, onRedirect?: (targetPath: string) => void): void {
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

export interface RequestProgressEvent {
  loaded: number;
  total: number | undefined;
  percent: number | undefined;
  lengthComputable: boolean;
}

export interface InterceptorManager<TFn> {
  use: (fn: TFn) => number;
  eject: (id: number) => void;
  list: () => readonly TFn[];
}

export function createInterceptorManager<TFn>(initial: readonly TFn[] = []): InterceptorManager<TFn> {
  let nextId = 1;
  const entries: Array<{ id: number; fn: TFn }> = initial.map((fn) => ({ id: nextId++, fn }));
  return {
    use(fn: TFn): number {
      const id = nextId++;
      entries.push({ id, fn });
      return id;
    },
    eject(id: number): void {
      const idx = entries.findIndex((item) => item.id === id);
      if (idx !== -1) entries.splice(idx, 1);
    },
    list(): readonly TFn[] {
      return entries.map((item) => item.fn);
    },
  };
}

export function estimateBodyBytes(body: unknown): number | undefined {
  if (typeof body === 'string') {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(body).byteLength;
    return body.length;
  }
  if (typeof Blob !== 'undefined' && body instanceof Blob) return body.size;
  if (body instanceof ArrayBuffer) return body.byteLength;
  if (ArrayBuffer.isView(body)) return body.byteLength;
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    let total = 0;
    let hasUnknown = false;
    body.forEach((value) => {
      if (typeof value === 'string') {
        total += typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(value).byteLength : value.length;
      } else if (typeof Blob !== 'undefined' && value instanceof Blob) {
        total += value.size;
      } else {
        hasUnknown = true;
      }
    });
    return hasUnknown && total === 0 ? undefined : total;
  }
  return undefined;
}

export function toProgressEvent(loaded: number, total: number | undefined): RequestProgressEvent {
  const validTotal = typeof total === 'number' && Number.isFinite(total) && total > 0 ? total : undefined;
  return {
    loaded,
    total: validTotal,
    percent: validTotal !== undefined ? Math.min(100, Math.round((loaded / validTotal) * 100)) : undefined,
    lengthComputable: validTotal !== undefined,
  };
}

export function wrapResponseWithDownloadProgress(
  response: Response,
  onDownloadProgress: ((event: RequestProgressEvent) => void) | undefined,
): Response {
  if (!onDownloadProgress || !response.body || typeof response.body.getReader !== 'function') {
    return response;
  }
  const rawLength = Number(response.headers.get('content-length'));
  const total = Number.isFinite(rawLength) && rawLength > 0 ? rawLength : undefined;
  const reader = response.body.getReader();
  let loaded = 0;

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        onDownloadProgress(toProgressEvent(loaded, total ?? (loaded > 0 ? loaded : undefined)));
        controller.close();
        return;
      }
      if (value) {
        loaded += value.byteLength;
        onDownloadProgress(toProgressEvent(loaded, total));
        controller.enqueue(value);
      }
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });

  return new Response(stream, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

export function extractErrorBodyMessage(
  body: Record<string, unknown> | undefined,
  fallback: string,
  preferredField?: string,
): string {
  if (!body) return fallback;
  const candidates = preferredField
    ? [preferredField, 'message', 'errorMessage', 'detail', 'error_description']
    : ['message', 'errorMessage', 'detail', 'error_description'];
  for (const key of candidates) {
    const val = body[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val;
    }
  }
  return fallback;
}

export function extractErrorBodyCode(body: Record<string, unknown> | undefined): string | undefined {
  if (!body) return undefined;
  const raw = body['code'] ?? body['errorCode'];
  if (typeof raw === 'string' && raw.trim().length > 0) return raw;
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  return undefined;
}

export function buildRequestBodyAndHeaders(
  initialBody: BodyInit | null | undefined,
  data: unknown,
  mergedHeaders: Headers,
): BodyInit | null | undefined {
  if (initialBody !== undefined || data === undefined) return initialBody;
  if (typeof FormData !== 'undefined' && data instanceof FormData) {
    mergedHeaders.delete('Content-Type');
    return data;
  }
  if (typeof Blob !== 'undefined' && data instanceof Blob) return data;
  if (typeof URLSearchParams !== 'undefined' && data instanceof URLSearchParams) return data;
  if (typeof data === 'string') return data;
  if (!mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  return JSON.stringify(data);
}

export function runRequestInterceptors<TConfig>(
  list: ReadonlyArray<(url: string, config: TConfig) => { url: string; options: TConfig } | Promise<{ url: string; options: TConfig }>>,
  initialUrl: string,
  initialOptions: TConfig,
): { url: string; options: TConfig } | Promise<{ url: string; options: TConfig }> {
  let nextUrl = initialUrl;
  let nextOptions = initialOptions;
  for (let i = 0; i < list.length; i += 1) {
    const interceptor = list[i];
    if (!interceptor) continue;
    const result = interceptor(nextUrl, nextOptions);
    if (result instanceof Promise) {
      return (async () => {
        const awaited = await result;
        let urlAfter = awaited.url;
        let optsAfter = awaited.options;
        for (let j = i + 1; j < list.length; j += 1) {
          const restFn = list[j];
          if (!restFn) continue;
          const nextRes = restFn(urlAfter, optsAfter);
          const resolved = nextRes instanceof Promise ? await nextRes : nextRes;
          urlAfter = resolved.url;
          optsAfter = resolved.options;
        }
        return { url: urlAfter, options: optsAfter };
      })();
    }
    nextUrl = result.url;
    nextOptions = result.options;
  }
  return { url: nextUrl, options: nextOptions };
}

export async function parseErrorResponseDetails(response: Response): Promise<{
  message: string;
  code: string | undefined;
  body: Record<string, unknown> | string;
}> {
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
  return {
    message: extractErrorBodyMessage(parsedBody, response.statusText || `HTTP ${response.status}`),
    code: extractErrorBodyCode(parsedBody),
    body: parsedBody ?? text,
  };
}

function parseXhrResponseHeaders(rawHeaders: string): Headers {
  const headers = new Headers();
  for (const line of rawHeaders.split(/\r?\n/)) {
    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) continue;
    const key = line.slice(0, colonIdx).trim();
    const val = line.slice(colonIdx + 1).trim();
    if (key) headers.append(key, val);
  }
  return headers;
}

export function sendWithXhr(
  url: string,
  options: RequestInit & { onUploadProgress?: (event: RequestProgressEvent) => void },
  signal?: AbortSignal,
): Promise<Response> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError(signal.reason));
  }
  return new Promise<Response>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let settled = false;
    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
    };
    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      try {
        xhr.abort();
      } catch {
        // ignore abort errors during teardown
      }
      reject(createAbortError(signal?.reason));
    };

    xhr.open((options.method ?? 'POST').toUpperCase(), url, true);
    xhr.responseType = 'arraybuffer';
    if (options.credentials === 'include') {
      xhr.withCredentials = true;
    }
    const headers = options.headers instanceof Headers
      ? options.headers
      : new Headers(options.headers);
    headers.forEach((value, key) => {
      xhr.setRequestHeader(key, value);
    });

    if (options.onUploadProgress && xhr.upload) {
      xhr.upload.onprogress = (ev: ProgressEvent) => {
        options.onUploadProgress?.(toProgressEvent(ev.loaded, ev.lengthComputable ? ev.total : undefined));
      };
    }

    xhr.onload = () => {
      if (settled) return;
      settled = true;
      cleanup();
      const status = xhr.status || 200;
      const responseHeaders = parseXhrResponseHeaders(xhr.getAllResponseHeaders?.() ?? '');
      const nullBody = status === 204 || status === 205 || status === 304;
      const bodyPayload = nullBody
        ? null
        : (xhr.response instanceof ArrayBuffer || typeof xhr.response === 'string'
          ? xhr.response
          : (xhr.responseText ?? ''));
      resolve(new Response(bodyPayload, {
        status,
        statusText: xhr.statusText || '',
        headers: responseHeaders,
      }));
    };

    xhr.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new TypeError('Network request failed'));
    };

    xhr.onabort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(createAbortError(signal?.reason));
    };

    signal?.addEventListener('abort', onAbort, { once: true });
    xhr.send((options.body ?? null) as XMLHttpRequestBodyInit | null);
  });
}

export interface InflightGetEntry {
  controller: AbortController;
  promise: Promise<unknown>;
  subscribers: number;
}

export function subscribeToInflightGet<T, TConfig>(
  entry: InflightGetEntry,
  callerSignal: AbortSignal | undefined,
  options: TConfig,
  onErrorSafe: (error: unknown, opts: TConfig) => Promise<unknown>,
): Promise<T> {
  if (callerSignal?.aborted) {
    return onErrorSafe(createAbortError(callerSignal.reason), options).then((processed) => Promise.reject(processed));
  }
  entry.subscribers += 1;
  if (!callerSignal) {
    return (entry.promise as Promise<T>).then(
      (value) => value,
      async (err) => {
        throw await onErrorSafe(err, options);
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
      void onErrorSafe(createAbortError(callerSignal.reason), options).then(reject);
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
        void onErrorSafe(err, options).then(reject);
      },
    );
  });
}
