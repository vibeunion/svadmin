import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BizError,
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
});
