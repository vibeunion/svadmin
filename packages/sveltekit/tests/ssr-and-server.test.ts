import { describe, expect, test } from 'bun:test';
import type { DataProvider, ResourceDefinition } from '@svadmin/core';
import { HttpError } from '../../core/src/types';
import { isActionFailure, isRedirect } from '@sveltejs/kit';
import {
  composeSvelteKitHandles,
  createAdminLayoutServerLoad,
  createFormActionBridge,
  createSvelteKitHandle,
  dehydrateAdminState,
  extractSvelteKitRequestContext,
  hydrateAdminState,
  injectHtmlPageAttributes,
  parseAcceptLanguage,
  parseFormActionPayload,
  resolveSsrContext,
  serializeFormActionPayload,
  type SvelteKitLocalsSvadmin,
} from '../src/ssr';
import {
  createResourceDetailLoader,
  createResourceFormActions,
  createResourceListLoader,
} from '../src/server';

const postsResource: ResourceDefinition = {
  name: 'posts',
  label: 'Posts',
  primaryKey: 'id',
  fields: [
    { key: 'id', label: 'ID', type: 'number', required: true },
    { key: 'title', label: 'Title', type: 'text', required: true },
    { key: 'views', label: 'Views', type: 'number', required: false },
    { key: 'published', label: 'Published', type: 'boolean', required: false },
    { key: 'tags', label: 'Tags', type: 'tags', required: false },
  ],
};

function createMemoryProvider(): DataProvider {
  const rows: Array<Record<string, unknown>> = [
    { id: 1, title: 'SvelteKit 3 SSR', views: 120, published: true, tags: ['ssr'] },
    { id: 2, title: 'Form Actions', views: 45, published: false, tags: ['forms'] },
  ];
  return {
    getApiUrl: () => '/api',
    async getList({ pagination, filters }) {
      let filtered = [...rows];
      for (const f of filters ?? []) {
        if (f.field === 'q' && typeof f.value === 'string') {
          const needle = f.value.toLowerCase();
          filtered = filtered.filter((r) => String(r['title']).toLowerCase().includes(needle));
        } else if (f.field === 'published') {
          filtered = filtered.filter((r) => String(r['published']) === String(f.value));
        }
      }
      const current = pagination?.current ?? 1;
      const pageSize = pagination?.pageSize ?? 20;
      const start = (current - 1) * pageSize;
      return { data: filtered.slice(start, start + pageSize), total: filtered.length };
    },
    async getOne({ id }) {
      const found = rows.find((r) => String(r['id']) === String(id));
      if (!found) throw new Error('Not found');
      return { data: found };
    },
    async create({ variables }) {
      const created = { id: rows.length + 1, ...variables };
      rows.push(created);
      return { data: created };
    },
    async update({ id, variables }) {
      const idx = rows.findIndex((r) => String(r['id']) === String(id));
      if (idx === -1) throw new Error('Not found');
      rows[idx] = { ...rows[idx], ...variables };
      return { data: rows[idx] as Record<string, unknown> };
    },
    async deleteOne({ id }) {
      const idx = rows.findIndex((r) => String(r['id']) === String(id));
      if (idx === -1) throw new Error('Not found');
      const [removed] = rows.splice(idx, 1);
      return { data: removed as Record<string, unknown> };
    },
  };
}

describe('@svadmin/sveltekit SSR state dehydration/hydration & server helpers', () => {
  test('dehydrateAdminState sanitizes non-serializable fields and circular refs, and hydrateAdminState populates queryClient', () => {
    const circular: Record<string, unknown> = { name: 'Ada' };
    circular['self'] = circular;
    circular['fn'] = () => 'ignore';

    const dehydrated = dehydrateAdminState({
      locale: 'zh-CN',
      theme: 'corporate',
      colorScheme: 'dark',
      session: { authenticated: true, user: circular, roles: ['admin'], tenantId: 't-1' },
      initialState: { org: 'svadmin', ignored: undefined },
      queryClient: {
        getQueryCache: () => ({
          getAll: () => [
            {
              queryKey: ['posts', 'list'],
              state: { status: 'success', data: { data: [{ id: 1 }], total: 1 }, dataUpdatedAt: 1700000000 },
            },
          ],
        }),
      },
    });

    expect(() => JSON.stringify(dehydrated)).not.toThrow();
    expect(dehydrated.locale).toBe('zh-CN');
    expect(dehydrated.session?.user?.['name']).toBe('Ada');
    expect(dehydrated.session?.user?.['fn']).toBeUndefined();
    expect(dehydrated.session?.user?.['self']).toBeUndefined();

    const cacheWrites: Array<{ key: readonly unknown[]; data: unknown; opts?: { updatedAt?: number } }> = [];
    const hydrated = hydrateAdminState(dehydrated, {
      queryClient: {
        setQueryData: (key, data, opts) => {
          cacheWrites.push({ key, data, ...(opts ? { opts } : {}) });
        },
      },
    });

    expect(hydrated.locale).toBe('zh-CN');
    expect(hydrated.theme).toBe('corporate');
    expect(hydrated.colorScheme).toBe('dark');
    expect(hydrated.session.authenticated).toBe(true);
    expect(hydrated.initialState).toEqual({ org: 'svadmin' });
    expect(cacheWrites).toHaveLength(1);
    expect(cacheWrites[0]?.key).toEqual(['posts', 'list']);
    expect(cacheWrites[0]?.opts).toEqual({ updatedAt: 1700000000 });
  });

  test('extractSvelteKitRequestContext resolves session, locale, theme, and colorScheme from cookies/headers', () => {
    const cookieValues: Record<string, string> = {
      svadmin_session: 'sess-123',
      svadmin_locale: 'ja-JP',
      svadmin_theme: 'emerald',
      svadmin_color_scheme: 'dark',
    };
    const ctx = extractSvelteKitRequestContext({
      cookies: { get: (name) => cookieValues[name] },
      request: { headers: new Headers({ 'accept-language': 'en-US,en;q=0.9' }) },
    });

    expect(ctx).toEqual({
      hasSession: true,
      token: 'sess-123',
      locale: 'ja-JP',
      theme: 'emerald',
      colorScheme: 'dark',
      session: { authenticated: true },
    });

    const fallbackCtx = extractSvelteKitRequestContext({
      cookies: { get: () => undefined },
      request: { headers: new Headers({ 'accept-language': 'fr-FR,fr;q=0.8', authorization: 'Bearer tok-1' }) },
    });
    expect(fallbackCtx.hasSession).toBe(true);
    expect(fallbackCtx.token).toBe('tok-1');
    expect(fallbackCtx.locale).toBe('fr-FR');
    expect(fallbackCtx.colorScheme).toBe('system');
  });

  test('createResourceListLoader, createResourceDetailLoader, and createResourceFormActions handle CRUD and validation', async () => {
    const dp = createMemoryProvider();
    const listLoader = createResourceListLoader(dp, postsResource);
    const detailLoader = createResourceDetailLoader(dp, postsResource);
    const actions = createResourceFormActions(dp, postsResource);

    const listResult = await listLoader({ url: new URL('https://example.test/resources/posts?q=SvelteKit&page=1&pageSize=5') });
    expect(listResult.total).toBe(1);
    expect(listResult.records[0]?.['title']).toBe('SvelteKit 3 SSR');

    const detailResult = await detailLoader({ params: { id: '2' } });
    expect(detailResult.record['title']).toBe('Form Actions');

    // Invalid create (missing required title, invalid number)
    const badForm = new FormData();
    badForm.set('views', 'not-a-number');
    const badResult = await actions.create({
      request: new Request('https://example.test/resources/posts/create', { method: 'POST', body: badForm }),
    });
    expect(isActionFailure(badResult)).toBe(true);
    if (isActionFailure(badResult)) {
      expect(badResult.status).toBe(422);
      expect(badResult.data.fieldErrors?.['title']).toContain('required');
      expect(badResult.data.fieldErrors?.['views']).toContain('valid number');
    }

    // Valid create
    const goodForm = new FormData();
    goodForm.set('title', 'New Post');
    goodForm.set('views', '77');
    goodForm.set('published', 'true');
    goodForm.set('tags', 'news,sveltekit');
    const createResult = await actions.create({
      request: new Request('https://example.test/resources/posts/create', { method: 'POST', body: goodForm }),
    });
    expect(isActionFailure(createResult)).toBe(false);
    if (!isActionFailure(createResult)) {
      expect(createResult.success).toBe(true);
      expect(createResult.data['title']).toBe('New Post');
      expect(createResult.data['views']).toBe(77);
      expect(createResult.data['published']).toBe(true);
      expect(createResult.data['tags']).toEqual(['news', 'sveltekit']);
    }

    // Valid update
    const editForm = new FormData();
    editForm.set('title', 'Updated Title');
    const updateResult = await actions.update({
      request: new Request('https://example.test/resources/posts/1/edit', { method: 'POST', body: editForm }),
      params: { id: '1' },
    });
    expect(isActionFailure(updateResult)).toBe(false);
    if (!isActionFailure(updateResult)) {
      expect(updateResult.data['title']).toBe('Updated Title');
    }

    // Valid delete
    const deleteForm = new FormData();
    deleteForm.set('id', '2');
    const deleteResult = await actions.delete({
      request: new Request('https://example.test/resources/posts', { method: 'POST', body: deleteForm }),
    });
    expect(isActionFailure(deleteResult)).toBe(false);
  });

  test('createResourceFormActions validates explicitly empty required fields on update and maps HttpError into fail()', async () => {
    const dp = createMemoryProvider();
    const actions = createResourceFormActions(dp, postsResource);

    // Explicitly clearing required title in update payload triggers 422 fieldErrors
    const emptyTitleForm = new FormData();
    emptyTitleForm.set('title', '   ');
    const emptyRes = await actions.update({
      request: new Request('https://example.test/resources/posts/1/edit', { method: 'POST', body: emptyTitleForm }),
      params: { id: '1' },
    });
    expect(isActionFailure(emptyRes)).toBe(true);
    if (isActionFailure(emptyRes)) {
      expect(emptyRes.status).toBe(422);
      expect(emptyRes.data.fieldErrors?.['title']).toContain('required');
    }

    // Partial update omitting title succeeds by default
    const partialForm = new FormData();
    partialForm.set('views', '88');
    const partialRes = await actions.update({
      request: new Request('https://example.test/resources/posts/1/edit', { method: 'POST', body: partialForm }),
      params: { id: '1' },
    });
    expect(isActionFailure(partialRes)).toBe(false);

    // Strict full validation on update rejects missing required fields
    const strictActions = createResourceFormActions(dp, postsResource, { partialUpdate: false });
    const strictRes = await strictActions.update({
      request: new Request('https://example.test/resources/posts/1/edit', { method: 'POST', body: partialForm }),
      params: { id: '1' },
    });
    expect(isActionFailure(strictRes)).toBe(true);
    if (isActionFailure(strictRes)) {
      expect(strictRes.status).toBe(422);
      expect(strictRes.data.fieldErrors?.['title']).toContain('required');
    }

    // HttpError translation for create / update / delete
    const failingProvider: DataProvider = {
      ...dp,
      create: async () => {
        throw new HttpError('Duplicate slug', 409, { title: 'Title already exists' }, { code: 'E_DUPLICATE' });
      },
      update: async () => {
        throw new HttpError('Forbidden edit', 403, undefined, { code: 'E_FORBIDDEN' });
      },
      deleteOne: async () => {
        throw new HttpError('Record locked', 423, undefined, { code: 'E_LOCKED' });
      },
    };
    const errActions = createResourceFormActions(failingProvider, postsResource);

    const createForm = new FormData();
    createForm.set('title', 'Dup');
    const createFail = await errActions.create({
      request: new Request('https://example.test/resources/posts/create', { method: 'POST', body: createForm }),
    });
    expect(isActionFailure(createFail)).toBe(true);
    if (isActionFailure(createFail)) {
      expect(createFail.status).toBe(409);
      expect(createFail.data.code).toBe('E_DUPLICATE');
      expect(createFail.data.fieldErrors?.['title']).toBe('Title already exists');
    }

    const updForm = new FormData();
    updForm.set('title', 'Edit');
    const updateFail = await errActions.update({
      request: new Request('https://example.test/resources/posts/1/edit', { method: 'POST', body: updForm }),
      params: { id: '1' },
    });
    expect(isActionFailure(updateFail)).toBe(true);
    if (isActionFailure(updateFail)) {
      expect(updateFail.status).toBe(403);
      expect(updateFail.data.code).toBe('E_FORBIDDEN');
    }

    const delForm = new FormData();
    delForm.set('id', '1');
    const deleteFail = await errActions.delete({
      request: new Request('https://example.test/resources/posts', { method: 'POST', body: delForm }),
    });
    expect(isActionFailure(deleteFail)).toBe(true);
    if (isActionFailure(deleteFail)) {
      expect(deleteFail.status).toBe(423);
      expect(deleteFail.data.code).toBe('E_LOCKED');
    }
  });

  test('createSvelteKitHandle injects lang/dir/data-color-scheme, preloads locale safely, populates locals.svadmin, and guards routes', async () => {
    const handle = createSvelteKitHandle({
      protectedPrefixes: ['/admin'],
      loginPath: '/login',
      defaultLocale: 'en',
      defaultTheme: 'corporate',
      authGuard: async (_event, ctx) => ({
        authenticated: ctx.token === 'valid-token',
        user: ctx.token === 'valid-token' ? { id: 1, name: 'Ada' } : null,
        roles: ctx.token === 'valid-token' ? ['admin'] : [],
      }),
    });

    // Unauthenticated protected route redirects
    let redirectErr: unknown;
    try {
      await handle({
        event: {
          url: new URL('https://example.test/admin/users'),
          cookies: { get: () => undefined },
          request: { headers: new Headers() },
          locals: {},
        },
        resolve: async () => new Response('ok'),
      });
    } catch (err) {
      redirectErr = err;
    }
    expect(isRedirect(redirectErr)).toBe(true);
    if (isRedirect(redirectErr)) {
      expect(redirectErr.status).toBe(302);
      expect(redirectErr.location).toBe('/login');
    }

    // Authenticated RTL + dark color scheme request
    const locals: { svadmin?: SvelteKitLocalsSvadmin } = {};
    const response = await handle({
      event: {
        url: new URL('https://example.test/admin/users'),
        cookies: {
          get: (name) => ({
            svadmin_session: 'valid-token',
            svadmin_locale: 'ar-EG',
            svadmin_color_scheme: 'dark',
          })[name],
        },
        request: { headers: new Headers() },
        locals,
      },
      resolve: async (_ev, opts) => {
        const rawHtml = '<!doctype html><html lang="en"><body>Hello</body></html>';
        const transformed = await opts?.transformPageChunk?.({ html: rawHtml, done: true }) ?? rawHtml;
        return new Response(transformed, { headers: { 'content-type': 'text/html' } });
      },
    });

    const html = await response.text();
    expect(html).toContain('<html lang="ar-EG" class="dark" dir="rtl" data-theme="corporate" data-theme-mode="dark" data-color-scheme="dark">');
    expect(locals.svadmin?.hasSession).toBe(true);
    expect(locals.svadmin?.locale).toBe('ar-EG');
    expect(locals.svadmin?.direction).toBe('rtl');
    expect(locals.svadmin?.theme).toBe('corporate');
    expect(locals.svadmin?.colorScheme).toBe('dark');
    expect(locals.svadmin?.themeMode).toBe('dark');
    expect(locals.svadmin?.session.user).toEqual({ id: 1, name: 'Ada' });
    expect(locals.svadmin?.translations['ar-EG']?.['common.save']).toBe('حفظ');
  });

  test('parseAcceptLanguage sorts by q weights and matches across all 17 core locales with prefix fallbacks', () => {
    expect(parseAcceptLanguage('en-US;q=0.6, de-AT;q=0.9, *;q=0.1')).toBe('de-DE');
    expect(parseAcceptLanguage('fr-CA;q=0.8, ja;q=0.9')).toBe('ja-JP');
    expect(parseAcceptLanguage('fr-CA, en;q=0.5')).toBe('fr-FR');
    expect(parseAcceptLanguage('zh-Hant;q=0.9, zh-CN;q=0.7')).toBe('zh-TW');
    expect(parseAcceptLanguage('zh-HK;q=0.9, en;q=0.5')).toBe('zh-TW');
    expect(parseAcceptLanguage('es-MX;q=1.0')).toBe('es-ES');
    expect(parseAcceptLanguage('pt-PT;q=0.8')).toBe('pt-BR');
    expect(parseAcceptLanguage('iw-IL')).toBe('he-IL');
    expect(parseAcceptLanguage('ja-JP;q=0, ko-KR;q=0.5')).toBe('ko-KR');
    expect(parseAcceptLanguage('xx-YY, *;q=0.2')).toBeUndefined();
  });

  test('injectHtmlPageAttributes merges theme mode class into existing html class and sets SSR attributes', () => {
    const merged = injectHtmlPageAttributes(
      '<!doctype html><html class="antialiased light" lang="en"><body></body></html>',
      { lang: 'de-DE', dir: 'ltr', theme: 'indigo', themeMode: 'dark', colorScheme: 'system' },
    );
    expect(merged).toContain(
      '<html class="antialiased dark" lang="de-DE" dir="ltr" data-theme="indigo" data-theme-mode="dark" data-color-scheme="system">',
    );

    const lightHtml = injectHtmlPageAttributes('<html><body></body></html>', {
      lang: 'en',
      dir: 'ltr',
      theme: 'default',
      themeMode: 'light',
      colorScheme: 'light',
    });
    expect(lightHtml).toContain(
      '<html class="light" lang="en" dir="ltr" data-theme="default" data-theme-mode="light" data-color-scheme="light">',
    );
  });

  test('resolveSsrContext consumes svadmin_* cookies and dehydrateAdminState carries preloaded translations', async () => {
    const cookieValues: Record<string, string> = {
      svadmin_locale: 'fr-FR',
      svadmin_theme: 'violet',
      svadmin_color_scheme: 'system',
      svadmin_theme_mode: 'dark',
    };
    const ctx = resolveSsrContext({
      cookies: { get: (name) => cookieValues[name] },
      request: { headers: new Headers({ 'accept-language': 'en-US' }) },
    });
    expect(ctx.locale).toBe('fr-FR');
    expect(ctx.direction).toBe('ltr');
    expect(ctx.theme).toBe('violet');
    expect(ctx.colorScheme).toBe('system');
    expect(ctx.themeMode).toBe('dark');

    const handle = createSvelteKitHandle();
    const locals: { svadmin?: SvelteKitLocalsSvadmin } = {};
    const res = await handle({
      event: {
        url: new URL('https://example.test/dashboard'),
        cookies: { get: (name) => cookieValues[name] },
        request: { headers: new Headers() },
        locals,
      },
      resolve: async (_ev, opts) => {
        const html = await opts?.transformPageChunk?.({ html: '<html class="shell"></html>', done: true }) ?? '';
        return new Response(html);
      },
    });
    const rendered = await res.text();
    expect(rendered).toContain('class="shell dark"');
    expect(rendered).toContain('data-theme="violet"');
    expect(rendered).toContain('data-theme-mode="dark"');
    expect(rendered).toContain('data-color-scheme="system"');

    const dehydrated = dehydrateAdminState({
      locals: locals.svadmin,
    });
    expect(dehydrated.locale).toBe('fr-FR');
    expect(dehydrated.theme).toBe('violet');
    expect(dehydrated.colorScheme).toBe('system');
    expect(dehydrated.themeMode).toBe('dark');
    expect(dehydrated.translations?.['fr-FR']?.['common.save']).toBe('Enregistrer');

    const hydrated = hydrateAdminState(dehydrated);
    expect(hydrated.themeMode).toBe('dark');
    expect(hydrated.translations['fr-FR']?.['common.save']).toBe('Enregistrer');
  });

  test('composeSvelteKitHandles chains hooks and transformPageChunk, and canAccessRoute enforces RBAC on protectedPrefixes', async () => {
    const order: string[] = [];
    const svadminHandle = createSvelteKitHandle({
      protectedPrefixes: ['/admin'],
      authGuard: (_ev, ctx) => ({
        authenticated: Boolean(ctx.token),
        roles: ctx.token === 'admin-tok' ? ['admin'] : ['viewer'],
      }),
      canAccessRoute: ({ pathname, session }) => {
        if (pathname.startsWith('/admin/settings')) {
          return Boolean(session.roles?.includes('admin'));
        }
        return true;
      },
    });

    const auditHandle = composeSvelteKitHandles(
      async ({ event, resolve }) => {
        order.push('outer-before');
        const res = await resolve(event, {
          transformPageChunk: ({ html }) => `${html}<!--outer-->`,
        });
        order.push('outer-after');
        return res;
      },
      svadminHandle,
      async ({ event, resolve }) => {
        order.push('inner');
        return resolve(event);
      },
    );

    // Viewer blocked from /admin/settings with 403
    const forbiddenRes = await auditHandle({
      event: {
        url: new URL('https://example.test/admin/settings'),
        cookies: { get: (k) => (k === 'svadmin_session' ? 'viewer-tok' : undefined) },
        request: { headers: new Headers() },
        locals: {},
      },
      resolve: async () => new Response('<html></html>'),
    });
    expect(forbiddenRes.status).toBe(403);

    // Admin allowed through composed handles & HTML transforms
    order.length = 0;
    const okRes = await auditHandle({
      event: {
        url: new URL('https://example.test/admin/settings'),
        cookies: { get: (k) => (k === 'svadmin_session' ? 'admin-tok' : undefined) },
        request: { headers: new Headers() },
        locals: {},
      },
      resolve: async (_ev, opts) => {
        const html = await opts?.transformPageChunk?.({ html: '<html><body>ok</body></html>', done: true }) ?? '';
        return new Response(html);
      },
    });
    expect(okRes.status).toBe(200);
    const body = await okRes.text();
    expect(body).toContain('lang="en"');
    expect(body).toContain('<!--outer-->');
    expect(order).toEqual(['outer-before', 'inner', 'outer-after']);
  });

  test('createAdminLayoutServerLoad returns top-level dehydrated state with translations', async () => {
    const load = createAdminLayoutServerLoad({
      defaultTheme: 'corporate',
      extraLocales: ['ja-JP'],
      initialState: () => ({ workspace: 'ops' }),
      queries: () => [{ queryKey: ['me'], data: { id: 1 }, updatedAt: 12345 }],
      meta: { region: 'ap-east' },
    });

    const state = await load({
      cookies: { get: (k) => (k === 'svadmin_locale' ? 'de-DE' : undefined) },
      request: { headers: new Headers() },
      locals: {},
    });

    expect(state.locale).toBe('de-DE');
    expect(state.theme).toBe('corporate');
    expect(state.translations?.['de-DE']?.['common.save']).toBe('Speichern');
    expect(state.translations?.['ja-JP']?.['common.save']).toBe('保存');
    expect(state.initialState).toEqual({ workspace: 'ops' });
    expect(state.queries?.[0]?.updatedAt).toBe(12345);
    expect(state.meta).toEqual({ region: 'ap-east' });
  });

  test('serializeFormActionPayload & createFormActionBridge preserve File/Blob and support progressive enhance', async () => {
    const avatar = new File(['png-bytes'], 'avatar.png', { type: 'image/png' });
    const attachment = new Blob(['hello'], { type: 'text/plain' });
    const payload = serializeFormActionPayload({
      title: 'Hello',
      avatar,
      attachment,
      tags: ['a', 'b'],
      meta: { draft: true },
      ignored: undefined,
      nullable: null,
    });

    expect(payload.get('title')).toBe('Hello');
    expect(payload.get('avatar')).toBeInstanceOf(File);
    expect((payload.get('avatar') as File).name).toBe('avatar.png');
    expect(payload.get('attachment')).toBeInstanceOf(Blob);
    expect(payload.getAll('tags')).toEqual(['a', 'b']);
    expect(payload.get('meta')).toBe('{"draft":true}');
    expect(payload.has('ignored')).toBe(false);
    expect(payload.has('nullable')).toBe(false);

    const parsed = parseFormActionPayload(payload);
    expect(parsed['avatar']).toBeInstanceOf(File);
    expect(parsed['tags']).toEqual(['a', 'b']);

    const successEvents: unknown[] = [];
    let capturedBody: BodyInit | null | undefined;
    let capturedHeaders: Headers | undefined;
    const bridge = createFormActionBridge({
      action: '?/save',
      fetchImpl: (async (_url: RequestInfo | URL, init?: RequestInit) => {
        capturedBody = init?.body;
        capturedHeaders = new Headers(init?.headers);
        return new Response(JSON.stringify({ type: 'success', status: 200, data: { saved: true } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as typeof fetch,
      onSuccess: (res) => { successEvents.push(res); },
    });

    const submitRes = await bridge.submit({ title: 'Upload', avatar });
    expect(submitRes).toEqual({ type: 'success', status: 200, data: { saved: true } });
    expect(capturedBody).toBeInstanceOf(FormData);
    expect((capturedBody as FormData).get('avatar')).toBeInstanceOf(File);
    expect(capturedHeaders?.get('x-sveltekit-action')).toBe('true');
    expect(successEvents).toHaveLength(1);

    // Progressive enhance callback
    const enhanceFn = bridge.enhance({
      extraData: { source: 'progressive' },
    });
    const formData = new FormData();
    formData.set('name', 'Ada');
    const afterSubmit = await enhanceFn({ formData });
    expect(formData.get('source')).toBe('progressive');
    let updatedOpts: unknown;
    await afterSubmit({
      result: { type: 'success', status: 200, data: { id: 9 } },
      update: async (opts) => { updatedOpts = opts; },
    });
    expect(successEvents).toHaveLength(2);
    expect(updatedOpts).toEqual({});
  });
});
