import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BizError,
  cancelAll,
  createRequestClient,
  ErrorShowType,
} from './request.js';
import { HttpError } from './types.js';
import { getToastQueue, resetToast } from './toast.svelte.js';

describe('@svadmin/core createRequestClient', () => {
  beforeEach(() => {
    resetToast();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('applies request/response interceptors, query params, and JSON decoding', async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const target = String(url);
      expect(target).toBe('https://api.local/v1/orders?status=open&page=2');
      const headers = new Headers(init?.headers);
      expect(headers.get('X-Trace')).toBe('abc-123');
      return new Response(JSON.stringify({ items: [{ id: 1 }] }), {
        status: 200,
        headers: { 'content-type': 'application/json', 'x-custom': 'yes' },
      });
    });

    const client = createRequestClient({
      baseURL: 'https://api.local/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
      requestInterceptors: [
        (url, options) => ({
          url,
          options: { ...options, headers: { ...options.headers, 'X-Trace': 'abc-123' } },
        }),
      ],
      responseInterceptors: [
        (response) => response,
      ],
    });

    const res = await client.get<{ items: Array<{ id: number }> }>('/orders', {
      params: { status: 'open', page: 2 },
    });
    expect(res.items).toEqual([{ id: 1 }]);
  });

  it('dispatches ErrorShowType toast notifications unless skipErrorHandler is true', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ success: false, errorCode: 'E_QUOTA', errorMessage: 'Quota exceeded', showType: ErrorShowType.WARN_MESSAGE }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const client = createRequestClient({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      errorConfig: {
        adaptResponse: (data) => data as { success: boolean; errorCode: string; errorMessage: string; showType: 1 },
      },
    });

    await expect(client.get('/quota')).rejects.toBeInstanceOf(BizError);
    expect(getToastQueue().some((item) => item.type === 'warning' && item.message === 'Quota exceeded')).toBe(true);

    resetToast();
    await expect(client.get('/quota', { skipErrorHandler: true })).rejects.toBeInstanceOf(BizError);
    expect(getToastQueue()).toHaveLength(0);
  });

  it('deduplicates concurrent 401 token refreshes (single-flight) and replays queued requests', async () => {
    let tokenVersion = 0;
    const refreshToken = vi.fn(async () => {
      tokenVersion += 1;
      await Promise.resolve();
      return `fresh-token-${tokenVersion}`;
    });

    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (headers.get('Authorization')?.startsWith('Bearer fresh-token')) {
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ message: 'Expired' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      });
    });

    const client = createRequestClient({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      refreshToken,
    });

    const [a, b] = await Promise.all([client.get('/me'), client.get('/settings')]);
    expect(a).toEqual({ ok: true });
    expect(b).toEqual({ ok: true });
    expect(refreshToken).toHaveBeenCalledTimes(1);
  });

  it('supports responseType blob, download(), upload(), and custom paramsSerializer', async () => {
    const calls: Array<{
      url: string;
      method?: string | undefined;
      body?: BodyInit | null | undefined;
      contentType?: string | null | undefined;
    }> = [];
    const client = createRequestClient({
      baseURL: 'https://api.local',
      paramsSerializer: (params) =>
        Object.entries(params)
          .map(([k, v]) => `q_${k}=${encodeURIComponent(String(v))}`)
          .join('&'),
      fetchImpl: (async (url: string | URL | Request, init?: RequestInit) => {
        const headers = new Headers(init?.headers);
        calls.push({
          url: String(url),
          method: init?.method,
          body: init?.body,
          contentType: headers.get('content-type'),
        });
        if (String(url).includes('/export')) {
          return new Response(new Blob(['id,name\n1,Ada'], { type: 'text/csv' }), {
            status: 200,
            headers: {
              'content-type': 'text/csv',
              'content-disposition': 'attachment; filename="users.csv"',
            },
          });
        }
        return new Response(JSON.stringify({ uploaded: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as typeof fetch,
    });

    const blob = await client.get<Blob>('/export', {
      params: { status: 'active' },
      responseType: 'blob',
    });
    expect(blob).toBeInstanceOf(Blob);
    expect(await blob.text()).toBe('id,name\n1,Ada');
    expect(calls[0]?.url).toBe('https://api.local/export?q_status=active');

    const downloaded = await client.download('/export', 'custom.csv');
    expect(downloaded).toBeInstanceOf(Blob);
    expect(await downloaded.text()).toBe('id,name\n1,Ada');

    const file = new File(['hello'], 'note.txt', { type: 'text/plain' });
    const uploaded = await client.upload<{ uploaded: boolean }>('/upload', file);
    expect(uploaded.uploaded).toBe(true);
    expect(calls[2]?.body).toBeInstanceOf(FormData);
    expect(calls[2]?.contentType).toBeNull();
  });

  it('deduplicates concurrent identical GET requests and honors dedupe:false opt-out', async () => {
    let resolveFirst!: (res: Response) => void;
    let callCount = 0;
    const fetchImpl = vi.fn(() => {
      callCount += 1;
      if (callCount === 1) {
        return new Promise<Response>((resolve) => {
          resolveFirst = resolve;
        });
      }
      return Promise.resolve(
        new Response(JSON.stringify({ seq: callCount }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
    });

    const client = createRequestClient({
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    const p1 = client.get<{ seq: number }>('/users', { params: { page: 1 } });
    const p2 = client.get<{ seq: number }>('/users', { params: { page: 1 } });
    const pOptOut = client.get<{ seq: number }>('/users', { params: { page: 1 }, dedupe: false });

    resolveFirst(
      new Response(JSON.stringify({ seq: 1 }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const [r1, r2, r3] = await Promise.all([p1, p2, pOptOut]);
    expect(r1).toEqual({ seq: 1 });
    expect(r2).toEqual({ seq: 1 });
    expect(r3).toEqual({ seq: 2 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('retries 429 Too Many Requests respecting Retry-After and retries transient network errors', async () => {
    let attempts429 = 0;
    const client429 = createRequestClient({
      retry: 2,
      retryDelay: 5,
      fetchImpl: (async () => {
        attempts429 += 1;
        if (attempts429 === 1) {
          return new Response('rate limited', {
            status: 429,
            headers: { 'Retry-After': '0' },
          });
        }
        return new Response(JSON.stringify({ ok: true, attempts: attempts429 }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });

    const ok429 = await client429.get<{ ok: boolean; attempts: number }>('/rate-limit');
    expect(ok429).toEqual({ ok: true, attempts: 2 });

    let netAttempts = 0;
    const clientNet = createRequestClient({
      retry: 2,
      retryDelay: 5,
      fetchImpl: (async () => {
        netAttempts += 1;
        if (netAttempts < 3) {
          throw new TypeError('Failed to fetch');
        }
        return new Response(JSON.stringify({ recovered: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });

    const okNet = await clientNet.get<{ recovered: boolean }>('/flaky');
    expect(okNet).toEqual({ recovered: true });
    expect(netAttempts).toBe(3);

    // AbortSignal stops retry immediately without waiting
    let abortedAttempts = 0;
    const controller = new AbortController();
    const clientAbort = createRequestClient({
      retry: 3,
      retryDelay: 5000,
      errorConfig: { errorHandler: () => {} },
      fetchImpl: (async () => {
        abortedAttempts += 1;
        controller.abort(new DOMException('Stopped by caller', 'AbortError'));
        throw new TypeError('network down');
      }) as unknown as typeof fetch,
    });
    await expect(clientAbort.get('/abort-retry', { signal: controller.signal })).rejects.toThrow();
    expect(abortedAttempts).toBe(1);
  });

  it('cancels all active requests via client.cancelAll and global cancelAll(reason)', async () => {
    const signals: AbortSignal[] = [];
    const clientA = createRequestClient({
      errorConfig: { errorHandler: () => {} },
      fetchImpl: ((_url: string | URL | Request, init?: RequestInit) => {
        if (init?.signal) signals.push(init.signal);
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(init.signal?.reason ?? new DOMException('Aborted', 'AbortError'));
          });
        });
      }) as typeof fetch,
    });
    const clientB = createRequestClient({
      errorConfig: { errorHandler: () => {} },
      fetchImpl: ((_url: string | URL | Request, init?: RequestInit) => {
        if (init?.signal) signals.push(init.signal);
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(init.signal?.reason ?? new DOMException('Aborted', 'AbortError'));
          });
        });
      }) as typeof fetch,
    });

    const reqA = clientA.get('/a');
    const reqB = clientB.get('/b');
    await vi.waitFor(() => expect(signals).toHaveLength(2));

    clientA.cancelAll('client-a-stop');
    await expect(reqA).rejects.toBe('client-a-stop');
    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]?.aborted).toBe(false);

    cancelAll('global-stop');
    await expect(reqB).rejects.toBe('global-stop');
    expect(signals[1]?.aborted).toBe(true);
  });

  it('supports built-in bizEnvelope / responseConfig and fallback error body message extraction', async () => {
    const client = createRequestClient({
      bizEnvelope: true,
      fetchImpl: (async (url: RequestInfo | URL) => {
        const target = String(url);
        if (target.endsWith('/ok-raw')) {
          return new Response(JSON.stringify({ success: true, data: { id: 42 }, total: 1 }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        if (target.endsWith('/biz-fail')) {
          return new Response(JSON.stringify({
            success: false,
            errorCode: 'E_PLAN',
            errorMessage: 'Upgrade required',
            showType: ErrorShowType.WARN_MESSAGE,
          }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        if (target.endsWith('/err-detail')) {
          return new Response(JSON.stringify({
            errorCode: 'E_DETAIL',
            detail: 'Validation failed on field email',
          }), {
            status: 422,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ error_description: 'Token expired' }), {
          status: 400,
          headers: { 'content-type': 'application/json' },
        });
      }) as typeof fetch,
    });

    const raw = await client.get<{ success: boolean; data: { id: number }; total: number }>('/ok-raw');
    expect(raw.data.id).toBe(42);

    const unwrapped = await client.get<{ id: number }>('/ok-raw', {
      responseConfig: { unwrapData: true },
    });
    expect(unwrapped).toEqual({ id: 42 });

    await expect(client.get('/biz-fail')).rejects.toBeInstanceOf(BizError);
    expect(getToastQueue().some((item) => item.type === 'warning' && item.message === 'Upgrade required')).toBe(true);

    let caughtDetail: unknown;
    try {
      await client.get('/err-detail', { skipErrorHandler: true });
    } catch (err) {
      caughtDetail = err;
    }
    expect(caughtDetail).toBeInstanceOf(HttpError);
    expect((caughtDetail as HttpError).message).toBe('Validation failed on field email');
    expect((caughtDetail as HttpError).code).toBe('E_DETAIL');

    await expect(client.get('/oauth-err', { skipErrorHandler: true })).rejects.toMatchObject({
      message: 'Token expired',
      statusCode: 400,
    });
  });

  it('uses XMLHttpRequest upload progress in browser when enabled and falls back to fetch when mocked or in SSR', async () => {
    class MockXmlHttpRequest {
      upload: { onprogress?: ((ev: ProgressEvent) => void) | null } = {};
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      responseType = '';
      withCredentials = false;
      status = 200;
      statusText = 'OK';
      response: ArrayBuffer = new TextEncoder().encode(JSON.stringify({ ok: true, via: 'xhr' })).buffer;
      headers: Record<string, string> = {};
      open = vi.fn();
      setRequestHeader = vi.fn((k: string, v: string) => {
        this.headers[k] = v;
      });
      getAllResponseHeaders = () => 'content-type: application/json\r\n';
      abort = vi.fn(() => {
        this.onabort?.();
      });
      send = vi.fn(() => {
        this.upload.onprogress?.({ loaded: 5, total: 10, lengthComputable: true } as ProgressEvent);
        this.upload.onprogress?.({ loaded: 10, total: 10, lengthComputable: true } as ProgressEvent);
        this.onload?.();
      });
    }

    vi.stubGlobal('XMLHttpRequest', MockXmlHttpRequest);
    const xhrEvents: Array<number | undefined> = [];
    const xhrClient = createRequestClient({ useXhrForUploadProgress: true });
    const xhrRes = await xhrClient.post<{ ok: boolean; via: string }>('/upload-xhr', '0123456789', {
      onUploadProgress: (ev) => xhrEvents.push(ev.percent),
    });
    expect(xhrRes).toEqual({ ok: true, via: 'xhr' });
    expect(xhrEvents).toEqual([50, 100]);

    // Falls back to fetch when fetchImpl is explicitly mocked
    const fetchEvents: Array<number | undefined> = [];
    const mockedClient = createRequestClient({
      useXhrForUploadProgress: true,
      fetchImpl: (async () => new Response(JSON.stringify({ via: 'fetch' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as unknown as typeof fetch,
    });
    const fetchRes = await mockedClient.post<{ via: string }>('/upload-fetch', 'abcd', {
      onUploadProgress: (ev) => fetchEvents.push(ev.percent),
    });
    expect(fetchRes).toEqual({ via: 'fetch' });
    expect(fetchEvents).toEqual([0, 100]);

    // Falls back to fetch in SSR when window is undefined
    const ssrFetch = vi.fn(async () => new Response(JSON.stringify({ via: 'ssr-fetch' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }));
    vi.stubGlobal('window', undefined);
    vi.stubGlobal('fetch', ssrFetch);
    const ssrEvents: Array<number | undefined> = [];
    const ssrClient = createRequestClient({ useXhrForUploadProgress: true });
    await expect(ssrClient.post<{ via: string }>('https://api.test/upload-ssr', 'abcd', {
      onUploadProgress: (ev) => ssrEvents.push(ev.percent),
    })).resolves.toEqual({ via: 'ssr-fetch' });
    expect(ssrFetch).toHaveBeenCalledTimes(1);
    expect(ssrEvents).toEqual([0, 100]);
  });

  it('calls onUnauthorized once per unrecovered 401 and reuses refreshed token across overlapping generations', async () => {
    const onUnauthorized = vi.fn();
    let refreshCount = 0;
    const refreshToken = vi.fn(async () => {
      refreshCount += 1;
      await Promise.resolve();
      if (refreshCount === 1) return 'fresh-gen-1';
      return false;
    });

    const seenAuthHeaders: Array<string | null> = [];
    const fetchFailRefresh = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const auth = new Headers(init?.headers).get('Authorization');
      seenAuthHeaders.push(auth);
      if (auth === 'Bearer fresh-gen-1') {
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ message: 'Expired token' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      });
    });

    const client = createRequestClient({
      fetchImpl: fetchFailRefresh as unknown as typeof fetch,
      refreshToken,
      onUnauthorized,
      errorConfig: { errorHandler: () => {} },
      requestInterceptors: [
        (url, options) => ({
          url,
          options: {
            ...options,
            headers: {
              ...(options.headers instanceof Headers
                ? Object.fromEntries(options.headers.entries())
                : (options.headers as Record<string, string> | undefined) ?? {}),
              // Simulate a naive request interceptor that injects a stale token from external storage.
              Authorization: 'Bearer stale-token',
            },
          },
        }),
      ],
    });

    // Request A gets 401 and refreshes to fresh-gen-1; retry must keep fresh-gen-1 after requestInterceptor.
    await expect(client.get('/protected-a')).resolves.toEqual({ ok: true });
    expect(refreshToken).toHaveBeenCalledTimes(1);
    expect(seenAuthHeaders).toEqual(['Bearer stale-token', 'Bearer fresh-gen-1']);
    expect(onUnauthorized).not.toHaveBeenCalled();

    // Overlapping request that started in generation 0 and received 401 after refresh already finished
    // reuses fresh-gen-1 without calling refreshToken() again; simulate via concurrent delayed 401.
    let releaseSecond!: () => void;
    const secondGate = new Promise<void>((res) => { releaseSecond = res; });
    let gen2RefreshCalls = 0;
    let callIdx = 0;
    const overlappingClient = createRequestClient({
      refreshToken: async () => {
        gen2RefreshCalls += 1;
        return `rot-token-${gen2RefreshCalls}`;
      },
      onUnauthorized,
      errorConfig: { errorHandler: () => {} },
      fetchImpl: (async (url: RequestInfo | URL, init?: RequestInit) => {
        const auth = new Headers(init?.headers).get('Authorization');
        if (auth === 'Bearer rot-token-1') {
          return new Response(JSON.stringify({ ok: String(url) }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        callIdx += 1;
        if (callIdx === 2) {
          await secondGate;
        }
        return new Response(JSON.stringify({ message: 'Unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });

    const p1 = overlappingClient.get('/first', { headers: { Authorization: 'Bearer old-0' } });
    const p2 = overlappingClient.get('/second', { headers: { Authorization: 'Bearer old-0' } });
    await expect(p1).resolves.toEqual({ ok: '/first' });
    releaseSecond();
    await expect(p2).resolves.toEqual({ ok: '/second' });
    expect(gen2RefreshCalls).toBe(1);

    // Failed second refresh invokes onUnauthorized exactly once (not twice!).
    const failingClient = createRequestClient({
      fetchImpl: (async () => new Response(JSON.stringify({ message: 'Revoked' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      })) as unknown as typeof fetch,
      refreshToken: async () => false,
      onUnauthorized,
      errorConfig: { errorHandler: () => {} },
    });
    await expect(failingClient.get('/revoked')).rejects.toBeInstanceOf(HttpError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('skips retrying non-idempotent POST/PATCH by default, honors retryMethods/shouldRetry, and caps backoff at maxRetryDelay', async () => {
    let postCalls = 0;
    let patchCalls = 0;
    let customPostCalls = 0;
    let getCalls = 0;
    const timeoutDelays: number[] = [];
    const origSetTimeout = globalThis.setTimeout;
    vi.spyOn(globalThis, 'setTimeout').mockImplementation(((cb: (...args: unknown[]) => void, ms?: number) => {
      if (typeof ms === 'number') timeoutDelays.push(ms);
      return origSetTimeout(cb, 0);
    }) as typeof setTimeout);

    const client = createRequestClient({
      retry: 3,
      retryDelay: 500,
      maxRetryDelay: 700,
      errorConfig: { errorHandler: () => {} },
      fetchImpl: (async (url: RequestInfo | URL) => {
        const target = String(url);
        if (target.endsWith('/post-503')) {
          postCalls += 1;
          return new Response('unavailable', { status: 503 });
        }
        if (target.endsWith('/patch-429')) {
          patchCalls += 1;
          return new Response('rate limited', { status: 429, headers: { 'Retry-After': '0' } });
        }
        if (target.endsWith('/post-idempotent')) {
          customPostCalls += 1;
          if (customPostCalls < 2) return new Response('retry me', { status: 503 });
          return new Response(JSON.stringify({ retried: true }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        getCalls += 1;
        if (getCalls < 4) return new Response('err', { status: 502 });
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });

    await expect(client.post('/post-503', { name: 'a' })).rejects.toBeInstanceOf(HttpError);
    expect(postCalls).toBe(1);

    await expect(client.patch('/patch-429', { name: 'b' })).rejects.toBeInstanceOf(HttpError);
    expect(patchCalls).toBe(1);

    await expect(client.post('/post-idempotent', { name: 'c' }, {
      shouldRetry: (res) => res?.status === 503,
    })).resolves.toEqual({ retried: true });
    expect(customPostCalls).toBe(2);

    timeoutDelays.length = 0;
    await expect(client.get('/get-502')).resolves.toEqual({ ok: true });
    expect(getCalls).toBe(4);
    expect(timeoutDelays.length).toBe(3);
    for (const delay of timeoutDelays) {
      expect(delay).toBeLessThanOrEqual(700);
      expect(delay).toBeGreaterThanOrEqual(0);
    }
  });

  it('runs requestInterceptors before URL/params/data serialization so mutations reach fetch()', async () => {
    const seen: Array<{ url: string; body: string | null; headers: Record<string, string> }> = [];
    const client = createRequestClient({
      baseURL: 'https://v1.api.test',
      headers: { 'X-Client': 'core' },
      fetchImpl: (async (url: RequestInfo | URL, init?: RequestInit) => {
        const headers = new Headers(init?.headers);
        seen.push({
          url: String(url),
          body: typeof init?.body === 'string' ? init.body : null,
          headers: Object.fromEntries(Array.from(headers.entries(), ([k, v]) => [k.toLowerCase(), v])),
        });
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as typeof fetch,
      requestInterceptors: [
        (url, options) => ({
          url: `${url}/signed`,
          options: {
            ...options,
            baseURL: 'https://v2.api.test',
            params: { ...(options.params ?? {}), sig: 'xyz' },
            data: { ...(options.data as Record<string, unknown>), tenant: 'acme' },
            headers: {
              ...(options.headers as Record<string, string>),
              'X-Intercepted': 'yes',
            },
          },
        }),
      ],
    });

    await client.post('/items', { name: 'widget' }, { params: { page: 1 } });
    expect(seen).toHaveLength(1);
    expect(seen[0]?.url).toBe('https://v2.api.test/items/signed?page=1&sig=xyz');
    expect(JSON.parse(seen[0]?.body ?? '{}')).toEqual({ name: 'widget', tenant: 'acme' });
    expect(seen[0]?.headers['x-client']).toBe('core');
    expect(seen[0]?.headers['x-intercepted']).toBe('yes');
    expect(seen[0]?.headers['x-requested-with']).toBe('XMLHttpRequest');
  });

  it('includes bizEnvelope, unwrapData, responseConfig, credentials, and errorConfig in GET dedupeKey', async () => {
    let fetchCount = 0;
    const gates: Array<() => void> = [];
    const client = createRequestClient({
      bizEnvelope: true,
      fetchImpl: (async () => {
        fetchCount += 1;
        const seq = fetchCount;
        await new Promise<void>((res) => { gates.push(res); });
        return new Response(JSON.stringify({ success: true, data: { seq } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });

    const pRaw = client.get<{ success: boolean; data: { seq: number } }>('/profile');
    const pUnwrapped = client.get<{ seq: number }>('/profile', { unwrapData: true });
    const pRespCfg = client.get<{ seq: number }>('/profile', { responseConfig: { unwrapData: true } });
    const pCreds = client.get<{ success: boolean; data: { seq: number } }>('/profile', { credentials: 'include' });
    const pErrA = client.get('/profile', { errorConfig: { errorThrower: () => {} } });
    const pErrB = client.get('/profile', { errorConfig: { errorThrower: () => {} } });

    await vi.waitFor(() => expect(gates).toHaveLength(6));
    for (const release of gates) release();

    const [rRaw, rUnwrapped, rRespCfg, rCreds, rErrA, rErrB] = await Promise.all([
      pRaw, pUnwrapped, pRespCfg, pCreds, pErrA, pErrB,
    ]);
    expect(fetchCount).toBe(6);
    expect(rRaw.data.seq).toBe(1);
    expect(rUnwrapped).toEqual({ seq: 2 });
    expect(rRespCfg).toEqual({ seq: 3 });
    expect(rCreds.data.seq).toBe(4);
    expect(rErrA).toBeDefined();
    expect(rErrB).toBeDefined();
  });

  it('propagates refreshed tokens via onTokenRefreshed to subsequent requests and requires explicit true/token in runSingleFlightRefresh', async () => {
    const refreshedCallbacks: Array<string | undefined> = [];
    const seenAuth: Array<string | null> = [];
    let tokenSeq = 0;

    const client = createRequestClient({
      headers: { Authorization: 'Bearer stale-default' },
      refreshToken: async () => {
        tokenSeq += 1;
        return `fresh-v${tokenSeq}`;
      },
      onTokenRefreshed: (token) => {
        refreshedCallbacks.push(token);
      },
      fetchImpl: (async (_url: RequestInfo | URL, init?: RequestInit) => {
        const auth = new Headers(init?.headers).get('Authorization');
        seenAuth.push(auth);
        if (auth === 'Bearer fresh-v1') {
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ message: 'Expired' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }) as typeof fetch,
    });

    await expect(client.get('/first')).resolves.toEqual({ ok: true });
    // Subsequent request must automatically carry fresh-v1 instead of stale-default
    await expect(client.get('/second')).resolves.toEqual({ ok: true });
    expect(refreshedCallbacks).toEqual(['fresh-v1']);
    expect(seenAuth).toEqual(['Bearer stale-default', 'Bearer fresh-v1', 'Bearer fresh-v1']);

    // When refreshToken() returns void (undefined), concurrent queued calls must NOT treat it as success
    let releaseSecond401!: () => void;
    const gate = new Promise<void>((res) => { releaseSecond401 = res; });
    let callIdx = 0;
    let voidRefreshCalls = 0;
    const voidClient = createRequestClient({
      errorConfig: { errorHandler: () => {} },
      refreshToken: (async () => {
        voidRefreshCalls += 1;
      }) as unknown as () => Promise<void>,
      fetchImpl: (async () => {
        callIdx += 1;
        if (callIdx === 2) await gate;
        return new Response(JSON.stringify({ message: 'Unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });

    const v1 = voidClient.get('/v1').catch((e) => e);
    const v2 = voidClient.get('/v2').catch((e) => e);
    const err1 = await v1;
    releaseSecond401();
    const err2 = await v2;
    expect(err1).toBeInstanceOf(HttpError);
    expect(err2).toBeInstanceOf(HttpError);
    expect(voidRefreshCalls).toBe(2);
  });

  it('supports CSRF header injection and opt-out on mutating methods', async () => {
    const capturedHeaders: Array<Record<string, string>> = [];
    const fetchImpl = (async (_url: RequestInfo | URL, init?: RequestInit) => {
      capturedHeaders.push(
        Object.fromEntries(Array.from(new Headers(init?.headers).entries(), ([k, v]) => [k.toLowerCase(), v])),
      );
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as typeof fetch;

    const defaultClient = createRequestClient({ fetchImpl });
    await defaultClient.get('/safe');
    await defaultClient.post('/mutate', { a: 1 });
    await defaultClient.post('/opt-out', { a: 1 }, { csrfProtection: false });

    const customClient = createRequestClient({
      fetchImpl,
      csrfHeader: { name: 'X-CSRF-Token', value: 'token-123' },
    });
    await customClient.put('/custom', { a: 1 });

    expect(capturedHeaders[0]?.['x-requested-with']).toBeUndefined();
    expect(capturedHeaders[1]?.['x-requested-with']).toBe('XMLHttpRequest');
    expect(capturedHeaders[2]?.['x-requested-with']).toBeUndefined();
    expect(capturedHeaders[3]?.['x-csrf-token']).toBe('token-123');
  });
});
