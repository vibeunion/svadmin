import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BizError,
  cancelAll,
  createRequestClient,
  ErrorShowType,
} from './request.js';
import { getToastQueue, resetToast } from './toast.svelte.js';

describe('@svadmin/core createRequestClient', () => {
  beforeEach(() => {
    resetToast();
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
      }) as typeof fetch,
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
      }) as typeof fetch,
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
      }) as typeof fetch,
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
});
