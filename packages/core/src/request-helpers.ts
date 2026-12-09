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
