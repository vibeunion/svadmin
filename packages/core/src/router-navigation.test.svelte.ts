import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RouterProvider } from './router-provider';
import {
  afterEach as registerAfterEach,
  attachRouterGuards,
  beforeEach as registerBeforeEach,
  createScopedRouterGuards,
  currentPathWithProvider,
  formatLinkWithProvider,
  navigateWithProvider,
  registerRouterSync,
  resetRouter,
} from './router';

function createRouter(): RouterProvider {
  return {
    go: vi.fn(),
    back: vi.fn(),
    parse: () => ({
      resource: 'posts',
      params: { page: '2' },
      pathname: '/posts',
    }),
    formatLink: (path) => `/admin${path}`,
  };
}

afterEach(() => {
  resetRouter();
  registerRouterSync(() => {});
});

describe('scoped router navigation', () => {
  it('preserves guards, router sync and after hooks for an explicit provider', async () => {
    const router = createRouter();
    const guard = vi.fn(async () => true);
    const after = vi.fn();
    const sync = vi.fn();
    registerBeforeEach(guard);
    registerAfterEach(after);
    registerRouterSync(sync);

    await navigateWithProvider(router, '/posts/edit/1', { replaceState: true });

    expect(guard).toHaveBeenCalledWith('/posts/edit/1', '/posts?page=2');
    expect(router.go).toHaveBeenCalledWith({ to: '/posts/edit/1', type: 'replace' });
    expect(sync).toHaveBeenCalledTimes(1);
    expect(after).toHaveBeenCalledWith('/posts/edit/1', '/posts?page=2');
  });

  it('waits for an asynchronous provider before syncing and running after hooks', async () => {
    let finishNavigation = () => {};
    const navigation = new Promise<void>((resolve) => {
      finishNavigation = resolve;
    });
    const router = createRouter();
    router.go = vi.fn(() => navigation);
    const after = vi.fn();
    const sync = vi.fn();
    registerAfterEach(after);
    registerRouterSync(sync);

    const pending = navigateWithProvider(router, '/posts/edit/1');
    await Promise.resolve();

    expect(sync).not.toHaveBeenCalled();
    expect(after).not.toHaveBeenCalled();

    finishNavigation();
    await pending;

    expect(sync).toHaveBeenCalledTimes(1);
    expect(after).toHaveBeenCalledWith('/posts/edit/1', '/posts?page=2');
  });

  it('does not navigate or sync when a guard rejects the route', async () => {
    const router = createRouter();
    const sync = vi.fn();
    registerBeforeEach(() => false);
    registerRouterSync(sync);

    await navigateWithProvider(router, '/blocked');

    expect(router.go).not.toHaveBeenCalled();
    expect(sync).not.toHaveBeenCalled();
  });

  it('does not dispatch navigation after its owning request becomes inactive during a guard', async () => {
    const router = createRouter();
    let active = true;
    let proceed = (_allowed: boolean) => {};
    registerBeforeEach(() => new Promise<boolean>(resolve => { proceed = resolve; }));
    const sync = vi.fn();
    registerRouterSync(sync);
    const pending = navigateWithProvider(router, '/old-session', undefined, () => active);
    active = false;
    proceed(true);
    await pending;
    expect(router.go).not.toHaveBeenCalled();
    expect(sync).not.toHaveBeenCalled();
  });

  it('does not sync or run after hooks when the provider cancels navigation', async () => {
    const router = createRouter();
    router.go = vi.fn(async () => false as const);
    const after = vi.fn();
    const sync = vi.fn();
    registerAfterEach(after);
    registerRouterSync(sync);

    await navigateWithProvider(router, '/cancelled');

    expect(sync).not.toHaveBeenCalled();
    expect(after).not.toHaveBeenCalled();
  });

  it('uses the explicit provider for current paths and formatted links', () => {
    const router = createRouter();

    expect(currentPathWithProvider(router)).toBe('/posts?page=2');
    expect(formatLinkWithProvider(router, '/posts')).toBe('/admin/posts');
  });

  it('isolates scoped router guards per RouterProvider and aborts afterEach on rejection or throw', async () => {
    const routerA = createRouter();
    const routerB = createRouter();
    const logA: string[] = [];
    const logB: string[] = [];

    const scopeA = createScopedRouterGuards(routerA);
    scopeA.beforeEach((to) => {
      logA.push(`before:${to}`);
      return to !== '/forbidden';
    });
    scopeA.afterEach((to) => {
      logA.push(`after:${to}`);
    });

    const detachB = attachRouterGuards(routerB, {
      afterEach: (to: string) => logB.push(`afterB:${to}`),
    });

    expect(await navigateWithProvider(routerA, '/allowed')).toBe(true);
    expect(logA).toEqual(['before:/allowed', 'after:/allowed']);
    expect(logB).toEqual([]);

    expect(await navigateWithProvider(routerA, '/forbidden')).toBe(false);
    expect(logA).toEqual(['before:/allowed', 'after:/allowed', 'before:/forbidden']);

    expect(await navigateWithProvider(routerB, '/page-b')).toBe(true);
    expect(logB).toEqual(['afterB:/page-b']);
    expect(logA).toEqual(['before:/allowed', 'after:/allowed', 'before:/forbidden']);

    // Throwing provider.go aborts afterEach
    const brokenRouter = createRouter();
    brokenRouter.go = vi.fn(async () => {
      throw new Error('navigation crash');
    });
    const scopedAfterBroken = vi.fn();
    attachRouterGuards(brokenRouter, { afterEach: scopedAfterBroken });
    await expect(navigateWithProvider(brokenRouter, '/crash')).rejects.toThrow('navigation crash');
    expect(scopedAfterBroken).not.toHaveBeenCalled();

    detachB();
    scopeA.clear();
  });
});
