import { beforeEach, describe, expect, mock, test } from 'bun:test';
import { attachRouterGuards, navigateWithProvider } from '@svadmin/core/router';

const gotoMock = mock((_url: string, _options?: {
  replace?: boolean;
  reset?: boolean;
  refreshAll?: boolean;
}) => Promise.resolve());
const pathsState = {
  base: '/admin',
};
const resolveMock = mock((path: string) => {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return normalized === '/' ? `${pathsState.base}/` : `${pathsState.base}${normalized}`;
});
const pageState = {
  url: new URL('https://example.test/admin/posts?page=2'),
  params: { resource: 'posts', action: 'list' },
};

mock.module('$app/navigation', () => ({ goto: gotoMock }));
mock.module('$app/state', () => ({ page: pageState }));
mock.module('$app/paths', () => ({
  resolve: resolveMock,
}));

const { createSvelteKitRouterProvider } = await import('../src/router-provider');

describe('createSvelteKitRouterProvider', () => {
  beforeEach(() => {
    gotoMock.mockClear();
    resolveMock.mockClear();
    pathsState.base = '/admin';
    pageState.url = new URL('https://example.test/admin/posts?page=2');
  });

  test('resolves internal paths before navigation and link formatting', () => {
    const provider = createSvelteKitRouterProvider();

    provider.go({
      to: '/posts',
      query: { search: 'hello world' },
      hash: 'details',
      type: 'replace',
    });

    expect(gotoMock).toHaveBeenCalledWith(
      '/admin/posts?search=hello+world#details',
      {
        replace: true,
        reset: false,
        refreshAll: false,
      },
    );
    expect(provider.formatLink?.('posts')).toBe('/admin/posts');
  });

  test('derives the configured base from resolve() and strips it from the current pathname', () => {
    const provider = createSvelteKitRouterProvider();

    expect(provider.parse()).toMatchObject({
      resource: 'posts',
      action: 'list',
      pathname: '/posts',
      params: { page: '2' },
    });
  });

  test('maps the exact configured base to the router root', () => {
    pageState.url = new URL('https://example.test/admin');

    expect(createSvelteKitRouterProvider().parse().pathname).toBe('/');
  });

  test('does not strip a pathname that only shares the base prefix', () => {
    pageState.url = new URL('https://example.test/administrator/posts');

    expect(createSvelteKitRouterProvider().parse().pathname).toBe('/administrator/posts');
  });

  test('leaves absolute pathnames unchanged for an app at the root base', () => {
    pathsState.base = '';
    pageState.url = new URL('https://example.test/posts');

    expect(createSvelteKitRouterProvider().parse().pathname).toBe('/posts');
  });

  test('go() awaits goto() and returns false on error or cancellation so afterEach only runs on settled navigation', async () => {
    const provider = createSvelteKitRouterProvider();
    const afterEvents: string[] = [];
    const detach = attachRouterGuards(provider, {
      afterEach: (to: string) => afterEvents.push(to),
    });

    let resolveGoto!: () => void;
    gotoMock.mockImplementationOnce(() => new Promise<void>((res) => {
      resolveGoto = res;
    }));

    const pendingNav = navigateWithProvider(provider, '/posts/1');
    await Promise.resolve();
    expect(afterEvents).toEqual([]);

    resolveGoto();
    expect(await pendingNav).toBe(true);
    expect(afterEvents).toEqual(['/posts/1']);

    gotoMock.mockImplementationOnce(async () => {
      throw new Error('Cancelled by beforeNavigate');
    });
    const origErr = console.error;
    console.error = () => {};
    try {
      const failedNav = await navigateWithProvider(provider, '/posts/2');
      expect(failedNav).toBe(false);
      expect(afterEvents).toEqual(['/posts/1']);
    } finally {
      console.error = origErr;
      detach();
    }
  });
});