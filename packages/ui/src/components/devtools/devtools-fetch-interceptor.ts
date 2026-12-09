export interface DevtoolsHttpRequestEntry {
  readonly id: number;
  readonly method: string;
  readonly url: string;
  readonly status: number | null;
  readonly ok: boolean;
  readonly durationMs: number;
  readonly startedAt: number;
  readonly error?: string;
}

const SENSITIVE_QUERY_KEYS = /^(?:token|access_token|refresh_token|secret|password|passwd|api_?key|key|auth|authorization|code|signature|sig)$/i;

/** Redacts sensitive query parameters from a request URL before storing in DevTools telemetry. */
export function redactFetchUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl, 'http://localhost');
    for (const key of [...parsed.searchParams.keys()]) {
      if (SENSITIVE_QUERY_KEYS.test(key)) {
        parsed.searchParams.set(key, '[REDACTED]');
      }
    }
    return rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
      ? parsed.toString()
      : `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return rawUrl;
  }
}

function extractRequestMeta(input: RequestInfo | URL, init?: RequestInit): { method: string; url: string } {
  const method = (init?.method ?? (typeof Request !== 'undefined' && input instanceof Request ? input.method : 'GET')).toUpperCase();
  const rawUrl = typeof input === 'string'
    ? input
    : input instanceof URL
      ? input.toString()
      : typeof Request !== 'undefined' && input instanceof Request
        ? input.url
        : String(input);
  return { method, url: redactFetchUrl(rawUrl) };
}

export interface FetchInterceptorOptions {
  maxEntries?: number;
  targetGlobal?: { fetch?: typeof globalThis.fetch };
  onRecord: (entry: DevtoolsHttpRequestEntry) => void;
}

/**
 * Installs a lightweight development-only `fetch` telemetry wrapper.
 * Restores the original `fetch` cleanly when the returned disposer is called.
 */
export function attachFetchInterceptor(options: FetchInterceptorOptions): () => void {
  const host = options.targetGlobal ?? (typeof globalThis !== 'undefined' ? globalThis : undefined);
  const originalFetch = host?.fetch;
  if (!host || typeof originalFetch !== 'function') {
    return () => {};
  }

  let seq = 0;
  const wrappedFn = async (
    input: Parameters<typeof globalThis.fetch>[0],
    init?: Parameters<typeof globalThis.fetch>[1],
  ): Promise<Response> => {
    const startedAt = Date.now();
    const startPerf = typeof performance !== 'undefined' ? performance.now() : startedAt;
    const { method, url } = extractRequestMeta(input, init);
    const id = ++seq;
    try {
      const response = await originalFetch.call(host, input, init);
      const durationMs = Math.max(0, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startPerf));
      options.onRecord({
        id,
        method,
        url,
        status: response.status,
        ok: response.ok,
        durationMs,
        startedAt,
      });
      return response;
    } catch (err) {
      const durationMs = Math.max(0, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startPerf));
      options.onRecord({
        id,
        method,
        url,
        status: null,
        ok: false,
        durationMs,
        startedAt,
        error: err instanceof Error ? err.message : 'Network error',
      });
      throw err;
    }
  };
  const preconnectCandidate = (originalFetch as unknown as {
    preconnect?: (url: string | URL, init?: { dns?: boolean; tcp?: boolean; http?: boolean; https?: boolean }) => void;
  }).preconnect;
  const wrappedFetch: typeof globalThis.fetch = Object.assign(wrappedFn, {
    preconnect: (url: string | URL, init?: { dns?: boolean; tcp?: boolean; http?: boolean; https?: boolean }) => {
      if (typeof preconnectCandidate === 'function') {
        preconnectCandidate.call(originalFetch, url, init);
      }
    },
  }) as unknown as typeof globalThis.fetch;

  host.fetch = wrappedFetch;

  return () => {
    if (host.fetch === wrappedFetch) {
      host.fetch = originalFetch;
    }
  };
}
