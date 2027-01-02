import { describe, expect, test } from 'bun:test';
import {
  clearMicroAppLifeCycles,
  createSandboxWindow,
  getMicroApps,
  initGlobalState,
  loadRemoteEntry,
  matchMicroApp,
  mountMicroApp,
  mountRemoteMicroApp,
  prefetchApps,
  registerMicroApp,
  registerMicroAppLifeCycles,
  resetMicroApps,
  scopeCss,
  syncMicroAppRoute,
  unmountMicroApp,
  updateMicroAppProps,
} from './micro-app';

describe('@svadmin/core micro-app runtime', () => {
  test('manages registration, route matching, props update, route sync, and lifecycle errors', async () => {
    resetMicroApps();
    const events: string[] = [];

    registerMicroApp({
      name: 'bi-portal',
      entry: 'https://bi.example.test/entry.js',
      activeRule: '/bi',
      defaultProps: { theme: 'light' },
      bootstrap: () => { events.push('bootstrap'); },
      mount: (ctx) => { events.push(`mount:${String(ctx.props['theme'])}`); },
      update: (ctx) => { events.push(`update:${String(ctx.props['theme'])}`); },
      onRouteSync: (route) => { events.push(`route:${route}`); },
      unmount: () => { events.push('unmount'); },
    });

    expect(getMicroApps()).toHaveLength(1);
    expect(matchMicroApp('/bi/reports')?.name).toBe('bi-portal');

    const mounted = await mountMicroApp('bi-portal', null, { theme: 'dark' });
    expect(mounted.status).toBe('mounted');
    expect(mounted.bootstrapped).toBe(true);

    await updateMicroAppProps('bi-portal', { theme: 'contrast' });
    await syncMicroAppRoute('bi-portal', '/bi/reports/q4');
    const unmounted = await unmountMicroApp('bi-portal');
    expect(unmounted?.status).toBe('unmounted');
    expect(events).toEqual([
      'bootstrap',
      'mount:dark',
      'update:contrast',
      'route:/bi/reports/q4',
      'unmount',
    ]);

    registerMicroApp({
      name: 'broken-app',
      entry: 'https://broken.example.test/app.js',
      activeRule: '/broken',
      mount: () => { throw new Error('ChunkLoadError'); },
    });
    const failed = await mountMicroApp('broken-app', null);
    expect(failed.status).toBe('error');
    expect(failed.lastError?.message).toBe('ChunkLoadError');
  });

  test('loadRemoteEntry parses HTML & ESM entries, scopes CSS, and respects AbortSignal & timeoutMs', async () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <link rel="stylesheet" href="./styles/app.css" />
          <link rel="modulepreload" href="/vendor/chunk.js" />
          <style>
            :root { --accent: #2563eb; }
            .card, body.theme-dark .btn { color: var(--accent); }
            @media (min-width: 768px) { .card { padding: 12px; } }
            @keyframes pulse { from { opacity: 0.5; } to { opacity: 1; } }
          </style>
        </head>
        <body>
          <div id="subapp-root">Hello</div>
          <script type="module" src="./entry.js" entry></script>
          <script src="javascript:alert(1)"></script>
          <script>window.__INIT__ = true;</script>
        </body>
      </html>
    `;

    const htmlAssets = await loadRemoteEntry('https://sub.example.test/portal/index.html', {
      scopeSelector: '[data-micro-app="portal"]',
      fetchImpl: (async () => new Response(html, {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      })) as unknown as typeof fetch,
    });

    expect(htmlAssets.kind).toBe('html');
    expect(htmlAssets.template).toContain('<div id="subapp-root">Hello</div>');
    expect(htmlAssets.template).not.toContain('<script');
    expect(htmlAssets.template).not.toContain('<style');
    expect(htmlAssets.links).toEqual([
      { rel: 'stylesheet', href: 'https://sub.example.test/portal/styles/app.css' },
      { rel: 'modulepreload', href: 'https://sub.example.test/vendor/chunk.js' },
    ]);
    expect(htmlAssets.styles).toHaveLength(2);
    expect(htmlAssets.styles[0]?.scopedCode).toContain('[data-micro-app="portal"] { --accent: #2563eb; }');
    expect(htmlAssets.styles[0]?.scopedCode).toContain('[data-micro-app="portal"] .card, [data-micro-app="portal"].theme-dark .btn');
    expect(htmlAssets.styles[0]?.scopedCode).toContain('@media (min-width: 768px) { [data-micro-app="portal"] .card { padding: 12px; } }');
    expect(htmlAssets.styles[0]?.scopedCode).toContain('@keyframes pulse { from { opacity: 0.5; } to { opacity: 1; } }');
    expect(htmlAssets.scripts).toEqual([
      {
        src: 'https://sub.example.test/portal/entry.js',
        type: 'module',
        isModule: true,
        entry: true,
      },
      {
        code: 'window.__INIT__ = true;',
        isModule: false,
      },
    ]);

    // ESM entry
    const esmAssets = await loadRemoteEntry('https://sub.example.test/entry.mjs', {
      fetchImpl: (async () => new Response('export const mount = () => {};', {
        status: 200,
        headers: { 'content-type': 'application/javascript' },
      })) as unknown as typeof fetch,
    });
    expect(esmAssets.kind).toBe('esm');
    expect(esmAssets.scripts[0]).toMatchObject({
      src: 'https://sub.example.test/entry.mjs',
      isModule: true,
      entry: true,
    });

    // AbortSignal
    const controller = new AbortController();
    controller.abort(new DOMException('Cancelled', 'AbortError'));
    await expect(
      loadRemoteEntry('https://sub.example.test/abort.html', {
        signal: controller.signal,
        fetchImpl: (async () => new Response('ok')) as unknown as typeof fetch,
      }),
    ).rejects.toThrow();

    // Timeout
    await expect(
      loadRemoteEntry('https://sub.example.test/slow.html', {
        timeoutMs: 15,
        fetchImpl: ((_url: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_res, rej) => {
          init?.signal?.addEventListener('abort', () => rej(init.signal?.reason ?? new Error('Aborted')));
        })) as unknown as typeof fetch,
      }),
    ).rejects.toThrow('Remote entry timeout');

    expect(scopeCss('.box { color: red; }', '#host')).toBe('#host .box { color: red; }');
  });

  test('createSandboxWindow isolates globals and cleans up registered event listeners on dispose', () => {
    const listeners = new Map<string, Set<EventListenerOrEventListenerObject>>();
    const baseWindow = {
      existingGlobal: 'host-value',
      addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
        const set = listeners.get(type) ?? new Set();
        set.add(listener);
        listeners.set(type, set);
      },
      removeEventListener(type: string, listener: EventListenerOrEventListenerObject) {
        listeners.get(type)?.delete(listener);
      },
    } as unknown as Window & typeof globalThis;

    const sandboxA = createSandboxWindow({ baseWindow, initialProps: { appName: 'A' } });
    const sandboxB = createSandboxWindow({ baseWindow, initialProps: { appName: 'B' } });

    expect(sandboxA.proxy).toBe(sandboxA);
    expect(sandboxA.window).toBe(sandboxA);
    expect(sandboxA['existingGlobal']).toBe('host-value');
    expect(sandboxA['appName']).toBe('A');
    expect(sandboxB['appName']).toBe('B');

    sandboxA['sharedKey'] = 'from-A';
    expect(sandboxA['sharedKey']).toBe('from-A');
    expect(sandboxB['sharedKey']).toBeUndefined();
    expect((baseWindow as unknown as Record<string, unknown>)['sharedKey']).toBeUndefined();

    const handler = () => {};
    sandboxA.addEventListener('resize', handler);
    expect(listeners.get('resize')?.size).toBe(1);

    sandboxA.deactivate();
    expect(sandboxA['appName']).toBeUndefined();
    sandboxA.activate();
    expect(sandboxA['appName']).toBe('A');

    sandboxA.dispose();
    expect(listeners.get('resize')?.size).toBe(0);
    expect(sandboxA.getModifiedKeys()).toEqual([]);
  });

  test('mountRemoteMicroApp executes HTML/ESM entries inside createSandboxWindow, invokes lifecycles, and cleans scoped styles on unmount', async () => {
    const mountedNodes: Array<{ tag: string; attrs: Record<string, string>; text: string; inner: string; removed: boolean }> = [];
    const containerAttrs: Record<string, string> = {};
    const containerChildren: unknown[] = [];

    const makeMockElement = (tagName: string) => {
      const node = {
        tag: tagName,
        attrs: {} as Record<string, string>,
        text: '',
        inner: '',
        rel: '',
        href: '',
        removed: false,
        setAttribute(k: string, v: string) { this.attrs[k] = v; },
        getAttribute(k: string) { return this.attrs[k] ?? null; },
        set textContent(v: string) { this.text = v; },
        get textContent() { return this.text; },
        set innerHTML(v: string) { this.inner = v; },
        get innerHTML() { return this.inner; },
        remove() {
          this.removed = true;
          const idx = containerChildren.indexOf(this);
          if (idx !== -1) containerChildren.splice(idx, 1);
        },
      };
      mountedNodes.push(node);
      return node;
    };

    const origDocument = globalThis.document;
    const mockDocument = {
      createElement: (tag: string) => makeMockElement(tag),
    } as unknown as Document;
    Object.defineProperty(globalThis, 'document', { configurable: true, value: mockDocument });

    const mockContainer = {
      setAttribute(k: string, v: string) { containerAttrs[k] = v; },
      removeAttribute(k: string) { Reflect.deleteProperty(containerAttrs, k); },
      appendChild(child: unknown) { containerChildren.push(child); return child; },
    } as unknown as HTMLElement;

    try {
      const html = `
        <style>.panel { color: red; }</style>
        <div class="panel">Remote Widget</div>
        <script>
          window.__REMOTE_ONLY__ = 'isolated-html';
          window.__LIFECYCLE_TRACE__ = [];
        </script>
        <script type="module">
          export async function bootstrap(ctx) {
            window.__LIFECYCLE_TRACE__.push('bootstrap:' + ctx.name + ':' + String(ctx.props.mode));
          }
          export async function mount(ctx) {
            window.__LIFECYCLE_TRACE__.push('mount:' + ctx.route);
          }
          export async function update(ctx) {
            window.__LIFECYCLE_TRACE__.push('update:' + String(ctx.props.mode));
          }
          export async function unmount(ctx) {
            window.__LIFECYCLE_TRACE__.push('unmount:' + ctx.name);
          }
        </script>
      `;

      const handle = await mountRemoteMicroApp('https://remote.example.test/widget/index.html', {
        name: 'billing-widget',
        container: mockContainer,
        props: { mode: 'compact' },
        route: '/billing/invoices',
        fetchImpl: (async () => new Response(html, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        })) as unknown as typeof fetch,
      });

      expect(containerAttrs['data-svadmin-micro-app-host']).toBe('billing-widget');
      expect((globalThis as Record<string, unknown>)['__REMOTE_ONLY__']).toBeUndefined();
      expect(handle.sandbox?.['__REMOTE_ONLY__']).toBe('isolated-html');

      const styleNode = mountedNodes.find((n) => n.tag === 'style');
      expect(styleNode?.attrs['data-svadmin-micro-app']).toBe('style');
      expect(styleNode?.text).toContain('[data-svadmin-micro-app-host="billing-widget"] .panel { color: red; }');
      expect(styleNode?.removed).toBe(false);

      const contentNode = mountedNodes.find((n) => n.tag === 'div');
      expect(contentNode?.inner).toContain('<div class="panel">Remote Widget</div>');

      await handle.update({ mode: 'expanded' });
      const traceBeforeUnmount = [...(handle.sandbox?.['__LIFECYCLE_TRACE__'] as string[])];
      expect(traceBeforeUnmount).toEqual([
        'bootstrap:billing-widget:compact',
        'mount:/billing/invoices',
        'update:expanded',
      ]);

      await handle.unmount();
      expect(styleNode?.removed).toBe(true);
      expect(contentNode?.removed).toBe(true);
      expect(containerAttrs['data-svadmin-micro-app-host']).toBeUndefined();
      expect(handle.sandbox?.getModifiedKeys()).toEqual([]);

      // Also verify standalone ESM entry mounting
      const esmHandle = await mountRemoteMicroApp('https://remote.example.test/entry.mjs', {
        name: 'esm-widget',
        fetchImpl: (async () => new Response(`
          export function bootstrap(ctx) { window.__ESM_BOOT__ = ctx.name; }
          export function mount() { window.__ESM_MOUNTED__ = true; }
          export function unmount() { window.__ESM_UNMOUNTED__ = true; }
        `, {
          status: 200,
          headers: { 'content-type': 'application/javascript' },
        })) as unknown as typeof fetch,
      });
      expect(esmHandle.sandbox?.['__ESM_BOOT__']).toBe('esm-widget');
      expect(esmHandle.sandbox?.['__ESM_MOUNTED__']).toBe(true);
      expect((globalThis as Record<string, unknown>)['__ESM_MOUNTED__']).toBeUndefined();
      await esmHandle.unmount();
    } finally {
      if (origDocument !== undefined) {
        Object.defineProperty(globalThis, 'document', { configurable: true, value: origDocument });
      } else {
        Reflect.deleteProperty(globalThis, 'document');
      }
    }
  });

  test('hardens scopeCss lexer against braces/comments inside quotes and urls, and fetches external <link rel="stylesheet">', async () => {
    const trickyCss = `
      /* comment with } and { and ; */
      .icon::before { content: "} /* not a comment */ {"; color: red; }
      .bg { background: url("data:image/svg+xml,<svg>{fill:red}</svg>"); }
      @media (min-width: 640px) {
        .btn[data-label="a}b"] { border: 1px solid #000; }
      }
    `;
    const scoped = scopeCss(trickyCss, '[data-app="crm"]');
    expect(scoped).toContain('[data-app="crm"] .icon::before { content: "} /* not a comment */ {"; color: red; }');
    expect(scoped).toContain('[data-app="crm"] .bg { background: url("data:image/svg+xml,<svg>{fill:red}</svg>"); }');
    expect(scoped).toContain('@media (min-width: 640px) {');
    expect(scoped).toContain('[data-app="crm"] .btn[data-label="a}b"] { border: 1px solid #000; }');

    const html = `
      <html>
        <head><link rel="stylesheet" href="./theme.css" /></head>
        <body><div id="root">App</div></body>
      </html>
    `;
    const assets = await loadRemoteEntry('https://cdn.example.test/app/index.html', {
      scopeSelector: '[data-app="crm"]',
      fetchImpl: (async (input: RequestInfo | URL) => {
        const target = String(input);
        if (target.endsWith('/theme.css')) {
          return new Response('.panel { content: "x}y"; padding: 8px; }', {
            status: 200,
            headers: { 'content-type': 'text/css' },
          });
        }
        return new Response(html, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        });
      }) as typeof fetch,
    });
    expect(assets.styles).toHaveLength(1);
    expect(assets.styles[0]?.href).toBe('https://cdn.example.test/app/theme.css');
    expect(assets.styles[0]?.scopedCode).toContain('[data-app="crm"] .panel { content: "x}y"; padding: 8px; }');
  });

  test('createSandboxWindow proxies document title/cookie/head/body, timers, namespaced storage, history, and bare globals', async () => {
    const clearedTimeouts: unknown[] = [];
    const clearedIntervals: unknown[] = [];
    const cancelledRafs: unknown[] = [];
    let timerSeq = 100;

    const headChildren: Array<{ tag: string; removed: boolean; remove: () => void }> = [];
    const bodyChildren: Array<{ tag: string; removed: boolean; remove: () => void }> = [];
    const listeners = new Map<string, Set<EventListenerOrEventListenerObject>>();
    const docListeners = new Map<string, Set<EventListenerOrEventListenerObject>>();

    const makeBackingStorage = (): Storage => {
      const map = new Map<string, string>();
      return {
        get length() { return map.size; },
        clear() { map.clear(); },
        getItem(k: string) { return map.get(k) ?? null; },
        key(i: number) { return Array.from(map.keys())[i] ?? null; },
        removeItem(k: string) { map.delete(k); },
        setItem(k: string, v: string) { map.set(k, v); },
      };
    };

    const backingLocal = makeBackingStorage();
    const backingSession = makeBackingStorage();
    backingLocal.setItem('host_key', 'keep-me');

    const mockDoc = {
      title: 'Host Title',
      cookie: 'host=1',
      head: {
        appendChild(node: { tag: string; removed: boolean; remove: () => void }) {
          headChildren.push(node);
          return node;
        },
      },
      body: {
        appendChild(node: { tag: string; removed: boolean; remove: () => void }) {
          bodyChildren.push(node);
          return node;
        },
      },
      addEventListener(type: string, fn: EventListenerOrEventListenerObject) {
        const set = docListeners.get(type) ?? new Set();
        set.add(fn);
        docListeners.set(type, set);
      },
      removeEventListener(type: string, fn: EventListenerOrEventListenerObject) {
        docListeners.get(type)?.delete(fn);
      },
      createElement(tag: string) {
        const el = {
          tag,
          removed: false,
          remove() { this.removed = true; },
        };
        return el;
      },
    } as unknown as Document;

    const mockWin = {
      localStorage: backingLocal,
      sessionStorage: backingSession,
      history: { pushState: () => {}, replaceState: () => {} },
      setTimeout: () => ++timerSeq,
      clearTimeout: (id: unknown) => { clearedTimeouts.push(id); },
      setInterval: () => ++timerSeq,
      clearInterval: (id: unknown) => { clearedIntervals.push(id); },
      requestAnimationFrame: () => ++timerSeq,
      cancelAnimationFrame: (id: unknown) => { cancelledRafs.push(id); },
      addEventListener(type: string, fn: EventListenerOrEventListenerObject) {
        const set = listeners.get(type) ?? new Set();
        set.add(fn);
        listeners.set(type, set);
      },
      removeEventListener(type: string, fn: EventListenerOrEventListenerObject) {
        listeners.get(type)?.delete(fn);
      },
    } as unknown as Window & typeof globalThis;

    const sandboxA = createSandboxWindow({ baseWindow: mockWin, baseDocument: mockDoc, appName: 'alpha' });
    const sandboxB = createSandboxWindow({ baseWindow: mockWin, baseDocument: mockDoc, appName: 'beta' });

    // document.title & restore
    const sDoc = sandboxA['document'] as Document;
    sDoc.title = 'Alpha App';
    expect(mockDoc.title).toBe('Alpha App');
    sandboxA.deactivate();
    expect(mockDoc.title).toBe('Host Title');
    sandboxA.activate();
    expect(mockDoc.title).toBe('Alpha App');

    // document.head / body tracking
    const headNode = sDoc.createElement('style');
    const bodyNode = sDoc.createElement('div');
    sDoc.head.appendChild(headNode);
    sDoc.body.appendChild(bodyNode);
    expect(headChildren).toHaveLength(1);
    expect(bodyChildren).toHaveLength(1);

    // document & history listeners
    sDoc.addEventListener('visibilitychange', () => {});
    const hist = sandboxA['history'] as { listen: (cb: () => void) => () => void };
    hist.listen(() => {});
    expect(docListeners.get('visibilitychange')?.size).toBe(1);
    expect(listeners.get('popstate')?.size).toBe(1);

    // timers
    const tId = (sandboxA['setTimeout'] as (cb: () => void, ms: number) => number)(() => {}, 500);
    const iId = (sandboxA['setInterval'] as (cb: () => void, ms: number) => number)(() => {}, 500);
    const rId = (sandboxA['requestAnimationFrame'] as (cb: () => void) => number)(() => {});

    // namespaced storage
    const lsA = sandboxA['localStorage'] as Storage;
    const lsB = sandboxB['localStorage'] as Storage;
    lsA.setItem('token', 'a-1');
    lsB.setItem('token', 'b-2');
    expect(lsA.getItem('token')).toBe('a-1');
    expect(lsB.getItem('token')).toBe('b-2');
    expect(lsA.length).toBe(1);
    lsA.clear();
    expect(lsA.getItem('token')).toBeNull();
    expect(lsB.getItem('token')).toBe('b-2');
    expect(backingLocal.getItem('host_key')).toBe('keep-me');

    // dispose cleans everything
    sandboxA.dispose();
    expect(mockDoc.title).toBe('Host Title');
    expect((headNode as unknown as { removed: boolean }).removed).toBe(true);
    expect((bodyNode as unknown as { removed: boolean }).removed).toBe(true);
    expect(docListeners.get('visibilitychange')?.size).toBe(0);
    expect(listeners.get('popstate')?.size).toBe(0);
    expect(clearedTimeouts).toContain(tId);
    expect(clearedIntervals).toContain(iId);
    expect(cancelledRafs).toContain(rId);

    // Bare-global isolation in non-module script via mountRemoteMicroApp
    const bareHtml = `
      <script>
        bareSecretGlobal = 'sandbox-only';
        function mount() { return Promise.resolve(); }
      </script>
    `;
    const bareHandle = await mountRemoteMicroApp('https://bare.example.test/index.html', {
      name: 'bare-app',
      fetchImpl: (async () => new Response(bareHtml, {
        status: 200,
        headers: { 'content-type': 'text/html' },
      })) as unknown as typeof fetch,
    });
    expect(bareHandle.sandbox?.['bareSecretGlobal']).toBe('sandbox-only');
    expect((globalThis as Record<string, unknown>)['bareSecretGlobal']).toBeUndefined();
    await bareHandle.unmount();
  });

  test('supports Qiankun global lifecycle hooks, prefetchApps(), and reactive initGlobalState()', async () => {
    resetMicroApps();
    const hookTrace: string[] = [];
    const unregisterHooks = registerMicroAppLifeCycles({
      beforeLoad: (ctx) => { hookTrace.push(`beforeLoad:${ctx.name}`); },
      beforeMount: (ctx) => { hookTrace.push(`beforeMount:${ctx.name}`); },
      afterMount: (ctx) => { hookTrace.push(`afterMount:${ctx.name}`); },
      beforeUnmount: (ctx) => { hookTrace.push(`beforeUnmount:${ctx.name}`); },
      afterUnmount: (ctx) => { hookTrace.push(`afterUnmount:${ctx.name}`); },
    });

    let fetchCount = 0;
    const mockFetch = (async () => {
      fetchCount += 1;
      return new Response('<style>.x{color:blue}</style><script>window.mount = () => {};</script>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      });
    }) as unknown as typeof fetch;

    registerMicroApp({
      name: 'orders',
      entry: 'https://orders.example.test/index.html',
      activeRule: '/orders',
      remote: { fetchImpl: mockFetch },
    });

    const prefetched = await prefetchApps(['orders']);
    expect(prefetched.get('orders')?.template).toBe('');
    expect(fetchCount).toBe(1);

    // Mounting uses prefetched assets without fetching again
    await mountMicroApp('orders', null);
    expect(fetchCount).toBe(1);
    await unmountMicroApp('orders');
    expect(hookTrace).toEqual([
      'beforeLoad:orders',
      'beforeMount:orders',
      'afterMount:orders',
      'beforeUnmount:orders',
      'afterUnmount:orders',
    ]);
    unregisterHooks();
    clearMicroAppLifeCycles();

    // Global state pub-sub
    const actions = initGlobalState({ theme: 'light', count: 0 });
    const changes: Array<{ next: Record<string, unknown>; prev: Record<string, unknown> }> = [];
    const cb = (next: Record<string, unknown>, prev: Record<string, unknown>) => {
      changes.push({ next, prev });
    };
    actions.onGlobalStateChange(cb, true);
    expect(changes).toHaveLength(1);
    expect(changes[0]?.next).toEqual({ theme: 'light', count: 0 });

    // No-op when value unchanged
    expect(actions.setGlobalState({ theme: 'light' })).toBe(false);
    expect(changes).toHaveLength(1);

    // Mutates and emits diff
    expect(actions.setGlobalState({ theme: 'dark', count: 1 })).toBe(true);
    expect(changes).toHaveLength(2);
    expect(changes[1]?.prev).toEqual({ theme: 'light', count: 0 });
    expect(changes[1]?.next).toEqual({ theme: 'dark', count: 1 });
    expect(actions.getGlobalState()).toEqual({ theme: 'dark', count: 1 });

    expect(actions.offGlobalStateChange(cb)).toBe(true);
    expect(actions.setGlobalState({ count: 2 })).toBe(true);
    expect(changes).toHaveLength(2);
  });

  test('blocks eval/Function sandbox escapes, isolates fetch, supports strict-mode preambles, and scopes nested CSS & :where(body)', async () => {
    const sandbox = createSandboxWindow({ appName: 'sec-test' });
    expect(sandbox['fetch']).not.toBe(globalThis.fetch);
    expect(() => (sandbox['eval'] as (code: string) => unknown)('1+1')).toThrow(/blocked/i);
    expect(() => (sandbox['Function'] as (...args: string[]) => unknown)('return this')).toThrow(/blocked/i);

    const strictAndEscapeHtml = `
      <script>
        'use strict';
        window.__STRICT_PREAMBLE_OK__ = true;
        try {
          eval('globalThis.__SANDBOX_PWNED__ = true');
        } catch (err) {
          window.__EVAL_BLOCKED__ = String(err.message || err);
        }
        try {
          Function('globalThis.__SANDBOX_PWNED__ = true')();
        } catch (err) {
          window.__FUNCTION_BLOCKED__ = String(err.message || err);
        }
        window.__FETCH_IS_RAW_HOST__ = (fetch === undefined ? true : false);
        function mount() {}
      </script>
    `;
    const handle = await mountRemoteMicroApp('https://sec.example.test/index.html', {
      name: 'sec-app',
      fetchImpl: (async () => new Response(strictAndEscapeHtml, {
        status: 200,
        headers: { 'content-type': 'text/html' },
      })) as unknown as typeof fetch,
    });

    expect((globalThis as Record<string, unknown>)['__SANDBOX_PWNED__']).toBeUndefined();
    expect(handle.sandbox?.['__STRICT_PREAMBLE_OK__']).toBe(true);
    expect(String(handle.sandbox?.['__EVAL_BLOCKED__'])).toMatch(/blocked/i);
    expect(String(handle.sandbox?.['__FUNCTION_BLOCKED__'])).toMatch(/blocked/i);
    expect(handle.sandbox?.['__FETCH_IS_RAW_HOST__']).toBe(false);
    await handle.unmount();

    const modernCss = ':where(body) { margin: 0; } html body .shell { display: flex; } .card { color: red; &:hover { color: blue; } body.dark & { color: white; } }';
    const scopedModern = scopeCss(modernCss, '[data-app="modern"]');
    expect(scopedModern).toContain(':where([data-app="modern"]) { margin: 0; }');
    expect(scopedModern).toContain('[data-app="modern"] .shell { display: flex; }');
    expect(scopedModern).toContain('[data-app="modern"] .card { color: red; &:hover { color: blue; } [data-app="modern"].dark & { color: white; } }');

    const edgeCss = '@keyframes spin { from { opacity: 0; } to { opacity: 1; } } [data-x="a,b"], .foo { color: red; } body-card { display: block; } .card { @media (min-width: 640px) { &:hover { color: green; } } }';
    const scopedEdge = scopeCss(edgeCss, '[data-app="edge"]');
    expect(scopedEdge).toContain('@keyframes spin { from { opacity: 0; } to { opacity: 1; } }');
    expect(scopedEdge).toContain('[data-app="edge"] [data-x="a,b"], [data-app="edge"] .foo { color: red; }');
    expect(scopedEdge).toContain('[data-app="edge"] body-card { display: block; }');
    expect(scopedEdge).toContain('[data-app="edge"] .card { @media (min-width: 640px) { &:hover { color: green; } } }');

    // 验证注释分隔、转义花括号、换行空白已 scoped、:where/:is 混合分支隔离与 html body 折叠
    expect(scopeCss('.a { border: 1px/*c*/solid/*c*/red; }', '[data-app="x"]')).toBe('[data-app="x"] .a { border: 1px solid red; }');
    expect(scopeCss('.foo/*c*/.bar { color: blue; }', '[data-app="x"]')).toBe('[data-app="x"] .foo.bar { color: blue; }');
    expect(scopeCss('.a { --x: \\}; } .b { color: red; }', '[data-app="x"]')).toBe('[data-app="x"] .a { --x: \\}; } [data-app="x"] .b { color: red; }');
    expect(scopeCss('[data-app="x"]\n.btn { color: red; }', '[data-app="x"]')).toBe('[data-app="x"]\n.btn { color: red; }');
    expect(scopeCss(':where(.a, body) { color: red; }', '[data-app="x"]')).toBe(':where([data-app="x"] .a, [data-app="x"]) { color: red; }');
    expect(scopeCss(':is(.a, body) { color: red; }', '[data-app="x"]')).toBe(':is([data-app="x"] .a, [data-app="x"]) { color: red; }');
    expect(scopeCss(':where(.btn):where(body) { color: red; }', '[data-app="x"]')).toBe(':where(.btn):where([data-app="x"]) { color: red; }');
    expect(scopeCss(':where(html body) { color: red; }', '[data-app="x"]')).toBe(':where([data-app="x"]) { color: red; }');
  });
});
