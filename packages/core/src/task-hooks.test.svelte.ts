import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, waitFor } from '@testing-library/svelte';
import { QueryClient } from '@tanstack/svelte-query';
import { resetContext } from './context.svelte';
import { parseQueryKey } from './query-keys';
import type { AuthActionResult, AuthProvider, NotificationProvider, TaskProvider, TaskRecord, SubmitTaskOptions } from './types';
import type { TaskHookState } from './task-hooks.test.types';
import TaskHookHost from './__fixtures__/task-hooks.test-host.svelte';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { svelte2tsx } from 'svelte2tsx';
import ts from 'typescript';

import { requireValue } from '../../../scripts/test-assertions';
const clients: QueryClient[] = [];
function fixture(overrides: Partial<TaskProvider> = {}) {
  const listeners: ((task: TaskRecord) => void)[] = [];
  const stop = vi.fn();
  const provider = {
    submit: vi.fn(async (_name: string, _options?: SubmitTaskOptions) => ({
      id: 'task-1', wait: async () => ({ id: 'task-1', status: 'done' }),
    })),
    get: vi.fn(async (id: string) => ({ id, status: 'running' })),
    list: vi.fn(async (_params?: Record<string, unknown>) => ({ data: [{ id: 'task-1', status: 'queued' }], total: 1 })),
    subscribe: vi.fn((_id: string, callback: (task: TaskRecord) => void) => {
      listeners.push(callback);
      return stop;
    }),
    ...overrides,
  };
  return { provider, listeners, stop };
}
function mount(provider: TaskProvider, onTask?: (task: TaskRecord) => void, onError?: (error: Error) => void,
  options: { authProvider?: AuthProvider; notificationProvider?: NotificationProvider; notifyReads?: boolean; refetchInterval?: number | false;
    onSubmitSuccess?: () => void; onSubmitError?: () => void; mutationRetry?: boolean | number } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: options.mutationRetry ?? false } } });
  clients.push(queryClient);
  let state: TaskHookState | undefined;
  const view = render(TaskHookHost, {
    provider, queryClient,
    ...(onTask ? { onTask } : {}),
    ...(onError ? { onError } : {}),
    ...options,
    onReady: (value: TaskHookState) => { state = value; },
  });
  return {
    view, queryClient,
    read() {
      if (!state) throw new Error('Task hooks have not mounted.');
      return state;
    },
  };
}
function authProvider(login: () => Promise<AuthActionResult>): AuthProvider {
  return {
    login,
    logout: vi.fn(async () => ({ success: true })),
    check: vi.fn(async () => ({ authenticated: true })),
    getIdentity: vi.fn(async () => null),
  };
}
function deferred() {
  let resolve = (_value: TaskRecord) => {};
  const promise = new Promise<TaskRecord>(complete => { resolve = complete; });
  return { promise, resolve };
}

afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
  resetContext();
});

describe('task hooks with the actual query runtime', () => {
  it('never retries an unconfirmed submission through inherited mutation defaults', async () => {
    const submit = vi.fn(async () => { throw new Error('Response lost after dispatch'); });
    const notification = { open: vi.fn(), close: vi.fn() };
    const { provider } = fixture({ submit });
    const app = mount(provider, undefined, undefined, { mutationRetry: 3, notificationProvider: notification });
    await waitFor(() => expect(app.read().list.isSuccess).toBe(true));
    const invalidate = vi.spyOn(app.queryClient, 'invalidateQueries');

    await expect(app.read().submit.mutation.mutateAsync({
      taskName: 'image.generate', options: { body: { prompt: 'poster' } }, errorNotification: false,
    })).rejects.toMatchObject({ code: 'TASK_PROVIDER_FAILED', writeMayHaveSucceeded: true });
    expect(submit).toHaveBeenCalledOnce();
    expect(invalidate).not.toHaveBeenCalled();
    expect(notification.open).not.toHaveBeenCalled();
  });

  it('detaches tenant metadata for each dispatch even when a provider mutates its input', async () => {
    const seen: unknown[] = [];
    const { provider } = fixture({
      list: async params => {
        seen.push(structuredClone(params));
        const meta = params?.['meta'];
        if (typeof meta === 'object' && meta !== null) Reflect.set(meta, 'tenantId', 'changed-by-provider');
        return { data: [], total: 0 };
      },
    });
    const app = mount(provider);
    await waitFor(() => expect(app.read().list.isSuccess).toBe(true));
    await app.read().list.refetch();
    expect(seen).toEqual([
      { meta: { tenantId: 'tenant-1' } },
      { meta: { tenantId: 'tenant-1' } },
    ]);
  });

  it.each([false, true])('passes authoritative tenant metadata to task lists (dlq=%s)', async dlq => {
    const list = vi.fn(async (_params?: Record<string, unknown>) => ({ data: [], total: 0 }));
    const { provider } = fixture({ list, listDlq: list });
    const app = mount(provider);
    await waitFor(() => expect(app.read().list.isSuccess).toBe(true));
    const queryParams = { limit: 10, meta: { tenantId: 'forged', trace: 'retained' } };
    await app.view.rerender({ dlq, queryParams });
    await waitFor(() => expect(list).toHaveBeenLastCalledWith({
      limit: 10, meta: { tenantId: 'tenant-1', trace: 'retained' },
    }));
    expect(queryParams.meta.tenantId).toBe('forged');
    await app.view.rerender({ tenant: 'tenant-2' });
    await waitFor(() => expect(list).toHaveBeenLastCalledWith({
      limit: 10, meta: { tenantId: 'tenant-2', trace: 'retained' },
    }));
  });

  it('strictly compiles task hooks and their reactive fixture contracts', () => {
    const directory = dirname(fileURLToPath(import.meta.url));
    const virtual = new Map(['task-hooks.test-host.svelte', 'task-hooks.test-probe.svelte'].map(file => {
      const filename = resolve(directory, '__fixtures__', file);
      return [`${filename}.tsx`, svelte2tsx(readFileSync(filename, 'utf8'), { filename, isTsFile: true, mode: 'ts' }).code];
    }));
    const options: ts.CompilerOptions = {
      noEmit: true, strict: true, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true,
      noPropertyAccessFromIndexSignature: true, skipLibCheck: true,
      target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
      types: ['svelte', 'node'], jsx: ts.JsxEmit.Preserve, allowImportingTsExtensions: true,
    };
    const host = ts.createCompilerHost(options);
    const read = host.readFile;
    const exists = host.fileExists;
    host.readFile = file => virtual.get(file) ?? read(file);
    host.fileExists = file => virtual.has(file) || exists(file);
    host.resolveModuleNames = (names, from) => names.map(name => {
      const file = resolve(dirname(from), `${name}.tsx`);
      return virtual.has(file) ? { resolvedFileName: file, extension: ts.Extension.Tsx }
        : ts.resolveModuleName(name, from, options, host).resolvedModule;
    });
    const targets = [...virtual.keys(), ...['task-hooks.svelte.ts', 'task-hooks.test.types.ts',
      'task-hooks.test.svelte.ts', 'query-session.svelte.ts', 'session-query.svelte.ts'].map(file => resolve(directory, file))];
    const program = ts.createProgram([...targets,
      resolve(directory, '../../../node_modules/svelte2tsx/svelte-shims-v4.d.ts'),
      resolve(directory, '../../../scripts/fixtures/svelte-ambient.d.ts'),
      resolve(directory, '../../../node_modules/svelte2tsx/svelte-jsx-v4.d.ts')], options, host);
    const diagnostics = targets.flatMap(file => {
      const source = program.getSourceFile(file);
      if (!source) throw new Error(`Missing ${file}`);
      return [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)];
    });
    expect(diagnostics.map(diagnostic =>
      `${diagnostic.file?.fileName}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')}`,
    )).toEqual([]);
  }, 30_000);

  it('supports disabled task queries before a provider is configured', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    clients.push(queryClient);
    const states: TaskHookState[] = [];
    const view = render(TaskHookHost, {
      queryClient, enabled: false, onReady: (state: TaskHookState) => states.push(state),
    });
    await waitFor(() => expect(states).toHaveLength(1));
    const state = states[0];
    if (!state) throw new Error('Expected disabled query state.');
    expect(state.task.fetchStatus).toBe('idle');
    expect(state.list.fetchStatus).toBe('idle');
    expect(state.task.error).toBeNull();
    expect(state.list.error).toBeNull();
    const { provider } = fixture();
    await view.rerender({ provider, enabled: true });
    await waitFor(() => expect(state.task.data?.id).toBe('task-1'));
    await waitFor(() => expect(state.list.data?.data[0]?.id).toBe('task-1'));
  });

  it('submits validated tasks with owning tenant metadata and a checked wait result', async () => {
    const { provider } = fixture();
    const app = mount(provider);
    await waitFor(() => expect(app.read().task.isSuccess).toBe(true));
    const handle = await app.read().submit.mutation.mutateAsync({
      taskName: 'image.generate', options: { body: { prompt: 'poster' } },
      successNotification: false,
    });
    expect(handle.id).toBe('task-1');
    await expect(handle.wait()).resolves.toEqual({ id: 'task-1', status: 'done' });
    expect(provider.submit).toHaveBeenCalledWith('image.generate', {
      body: { prompt: 'poster' }, meta: { tenantId: 'tenant-1' },
    });
  });

  it('invalidates the submission tenant even after the active tenant changes', async () => {
    let finish = () => {};
    const pending = new Promise<void>(resolve => { finish = resolve; });
    const { provider } = fixture({
      submit: async () => {
        await pending;
        return { id: 'submitted-task', wait: async () => ({ id: 'submitted-task' }) };
      },
    });
    const submit = vi.spyOn(provider, 'submit');
    const app = mount(provider);
    await waitFor(() => expect(app.read().list.isSuccess).toBe(true));
    const invalidation = vi.spyOn(app.queryClient, 'invalidateQueries');
    const submission = app.read().submit.mutation.mutateAsync({
      taskName: 'function', successNotification: false,
    });
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    await app.view.rerender({ tenant: 'tenant-2' });
    await waitFor(() => expect(app.queryClient.getQueryCache().getAll().some(
      query => parseQueryKey(query.queryKey)?.tenant === 'tenant-2',
    )).toBe(true));
    finish();
    await submission;
    expect(submit).toHaveBeenCalledWith('function', { meta: { tenantId: 'tenant-1' } });
    const matches = invalidation.mock.calls[0]?.[0]?.predicate;
    if (!matches) throw new Error('Expected scoped invalidation.');
    const affected = app.queryClient.getQueryCache().getAll().filter(matches).map(query => parseQueryKey(query.queryKey)?.tenant);
    expect(affected).toEqual(['tenant-1']);
  });

  it.each(['task', 'list'] as const)('masks cached %s data and saved refetch across login', async (kind) => {
    let finishLogin = () => {};
    const pendingLogin = new Promise<AuthActionResult>(resolve => { finishLogin = () => resolve({ success: true }); });
    const auth = authProvider(() => pendingLogin);
    const { provider } = fixture();
    const app = mount(provider, undefined, undefined, { authProvider: auth, notifyReads: true });
    await waitFor(() => expect(app.read()[kind].isSuccess).toBe(true));
    const saved = app.read()[kind].refetch;
    const login = app.read().login.mutate({});
    expect(app.read()[kind].data).toBeUndefined();
    expect(app.read()[kind].status).toBe('pending');
    await expect(saved()).resolves.toMatchObject({ data: undefined, status: 'pending' });
    finishLogin();
    await login;
    await waitFor(() => expect(app.read()[kind].isSuccess).toBe(true));
    expect(provider.get).toHaveBeenCalledTimes(2);
    expect(provider.list).toHaveBeenCalledTimes(2);
    await expect(saved()).resolves.toMatchObject({ data: undefined, status: 'pending' });
  });

  it.each([
    ['login', 'success'], ['login', 'error'],
    ['tenant', 'success'], ['tenant', 'error'],
    ['unmount', 'success'], ['unmount', 'error'],
  ] as const)('suppresses submit callbacks after %s on late %s', async (change, outcome) => {
    let finish = () => {};
    let fail = (_error: Error) => {};
    const pending = new Promise<void>((resolve, reject) => { finish = resolve; fail = reject; });
    const { provider } = fixture({
      submit: vi.fn(async () => {
        await pending;
        return { id: 'submitted', wait: async () => ({ id: 'submitted' }) };
      }),
    });
    const notificationProvider = { open: vi.fn(), close: vi.fn() };
    const onSubmitSuccess = vi.fn();
    const onSubmitError = vi.fn();
    const app = mount(provider, undefined, undefined, {
      authProvider: authProvider(async () => ({ success: true })),
      notificationProvider, onSubmitSuccess, onSubmitError,
    });
    const result = app.read().submit.mutation.mutateAsync({ taskName: 'job' }).catch(error => error);
    await waitFor(() => expect(provider.submit).toHaveBeenCalledOnce());
    if (change === 'login') await app.read().login.mutate({});
    else if (change === 'tenant') await app.view.rerender({ tenant: 'tenant-2' });
    else app.view.unmount();
    const invalidate = vi.spyOn(app.queryClient, 'invalidateQueries');
    if (outcome === 'success') finish();
    else fail(new Error('Private upstream error'));
    const receipt: unknown = await result;
    expect(receipt).toMatchObject(outcome === 'success' ? { id: 'submitted' } : { code: 'TASK_PROVIDER_FAILED' });
    expect(onSubmitSuccess).not.toHaveBeenCalled();
    expect(onSubmitError).not.toHaveBeenCalled();
    expect(notificationProvider.open).not.toHaveBeenCalled();
    if (change === 'login') expect(invalidate).not.toHaveBeenCalled();
  });

  it('blocks signed-out submits and retains current-session failure callbacks', async () => {
    const { provider } = fixture({ submit: vi.fn(async () => { throw new Error('Private'); }) });
    const onSubmitError = vi.fn();
    const notificationProvider = { open: vi.fn(), close: vi.fn() };
    const app = mount(provider, undefined, undefined, {
      authProvider: authProvider(async () => ({ success: true })), onSubmitError, notificationProvider,
    });
    await expect(app.read().submit.mutation.mutateAsync({ taskName: 'job' }))
      .rejects.toMatchObject({ code: 'TASK_PROVIDER_FAILED', message: 'Task request failed.' });
    expect(onSubmitError).toHaveBeenCalledOnce();
    expect(notificationProvider.open).toHaveBeenCalledOnce();
    await app.read().logout.mutate();
    const notices = notificationProvider.open.mock.calls.length;
    await expect(app.read().submit.mutation.mutateAsync({ taskName: 'job' }))
      .rejects.toMatchObject({ code: 'QUERY_SESSION_SUPERSEDED' });
    expect(provider.submit).toHaveBeenCalledOnce();
    expect(onSubmitError).toHaveBeenCalledOnce();
    expect(notificationProvider.open).toHaveBeenCalledTimes(notices);
  });

  it.each(['success', 'error'] as const)('ignores old %s data and notifications after a same-provider login', async outcome => {
    let finish: (task: TaskRecord) => void = () => {};
    let fail: (error: Error) => void = () => {};
    const pending = new Promise<TaskRecord>((resolve, reject) => { finish = resolve; fail = reject; });
    let fresh = false;
    const provider = fixture({
      get: vi.fn(async () => fresh ? { id: 'task-1', title: 'New' } : pending),
      list: vi.fn(async () => ({ data: [fresh ? { id: 'task-1', title: 'New' } : await pending], total: 1 })),
    }).provider;
    const notificationProvider = { open: vi.fn(), close: vi.fn() };
    const app = mount(provider, undefined, undefined, {
      authProvider: authProvider(async () => ({ success: true })), notificationProvider, notifyReads: true,
    });
    await waitFor(() => expect(provider.get).toHaveBeenCalledOnce());
    await waitFor(() => expect(provider.list).toHaveBeenCalledOnce());
    const old = [...app.queryClient.getQueryCache().getAll()];
    fresh = true;
    await app.read().login.mutate({});
    await waitFor(() => expect(app.read().task.data?.title).toBe('New'));
    await waitFor(() => expect(app.read().list.data?.data[0]?.title).toBe('New'));
    const notices = notificationProvider.open.mock.calls.length;
    expect(notices).toBe(2);
    await act(async () => {
      if (outcome === 'success') finish({ id: 'task-1', title: 'Old' });
      else fail(new Error('Old private error'));
      await pending.catch(() => {});
    });
    await waitFor(() => expect(old.every(query => query.state.status === 'error')).toBe(true));
    expect(old.every(query => query.state.data === undefined)).toBe(true);
    expect(notificationProvider.open).toHaveBeenCalledTimes(notices);
    expect(app.read().task.data?.title).toBe('New');
    expect(app.read().list.data?.data[0]?.title).toBe('New');
  });

  it('keeps signed-out reads disabled until login and isolates auth provider replacement', async () => {
    const provider = fixture().provider;
    const app = mount(provider, undefined, undefined, { authProvider: authProvider(async () => ({ success: true })) });
    await waitFor(() => expect(app.read().task.isSuccess && app.read().list.isSuccess).toBe(true));
    await app.read().logout.mutate();
    expect(app.read().task.data).toBeUndefined();
    expect(app.read().list.data).toBeUndefined();
    const reads = [vi.mocked(provider.get).mock.calls.length, vi.mocked(provider.list).mock.calls.length];
    await app.read().task.refetch();
    await app.read().list.refetch();
    expect([vi.mocked(provider.get).mock.calls.length, vi.mocked(provider.list).mock.calls.length]).toEqual(reads);
    await app.read().login.mutate({});
    await waitFor(() => expect(app.read().task.isSuccess && app.read().list.isSuccess).toBe(true));
    await app.view.rerender({ authProvider: authProvider(async () => ({ success: true })) });
    await waitFor(() => expect(provider.get).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(provider.list).toHaveBeenCalledTimes(3));
  });

  it('retains task polling through the session adapter', async () => {
    const provider = fixture().provider;
    const app = mount(provider, undefined, undefined, { refetchInterval: 10 });
    await waitFor(() => expect(vi.mocked(provider.get).mock.calls.length).toBeGreaterThan(1));
    await waitFor(() => expect(vi.mocked(provider.list).mock.calls.length).toBeGreaterThan(1));
    app.view.unmount();
  });

  it('returns checked single/list records and preserves reactive query members', async () => {
    const { provider } = fixture();
    const app = mount(provider);
    await waitFor(() => expect(app.read().task.data?.status).toBe('running'));
    await waitFor(() => expect(app.read().list.data?.total).toBe(1));
    expect(app.read().list.data?.data[0]?.id).toBe('task-1');
    expect(app.read().task.overtime).toBeDefined();
    await app.view.rerender({ taskId: 'task-2' });
    await waitFor(() => expect(app.read().task.data?.id).toBe('task-2'));
    expect(provider.get).toHaveBeenCalledWith('task-2');
  });

  it('does not admit malformed task records into query cache', async () => {
    const { provider } = fixture({ get: async id => ({ id, status: '' }) });
    const app = mount(provider);
    await waitFor(() => expect(app.read().task.isError).toBe(true));
    expect(app.read().task.error).toMatchObject({ code: 'INVALID_TASK_RESPONSE' });
    expect(app.read().task.data).toBeUndefined();
  });

  it('rejects invalid list totals and sanitizes provider failures', async () => {
    const { provider } = fixture({
      get: async () => { throw new Error('secret service details'); },
      list: async () => ({ data: [], total: -1 }),
    });
    const app = mount(provider);
    await waitFor(() => expect(app.read().task.isError && app.read().list.isError).toBe(true));
    expect(app.read().task.error).toMatchObject({ code: 'TASK_PROVIDER_FAILED', message: 'Task request failed.' });
    expect(app.read().list.error).toMatchObject({ code: 'INVALID_TASK_RESPONSE' });
  });

  it('binds in-flight queries to the ID captured by their key', async () => {
    const pending = deferred();
    const { provider } = fixture({ get: id => id === 'task-1' ? pending.promise : Promise.resolve({ id }) });
    const app = mount(provider);
    await app.view.rerender({ taskId: 'task-2' });
    await waitFor(() => expect(app.read().task.data?.id).toBe('task-2'));
    pending.resolve({ id: 'task-1', title: 'old' });
    await waitFor(() => {
      const old = app.queryClient.getQueryCache().getAll().find(query => parseQueryKey(query.queryKey)?.id === 'task-1');
      expect(old?.state.data).toMatchObject({ id: 'task-1' });
    });
    expect(app.read().task.data?.id).toBe('task-2');
  });

  it('separates provider overrides with identical tenant and task IDs', async () => {
    const pending = deferred();
    const old = fixture({ get: () => pending.promise });
    const fresh = fixture({ get: async id => ({ id, title: 'fresh' }) });
    const app = mount(old.provider);
    await app.view.rerender({ provider: fresh.provider });
    await waitFor(() => expect(app.read().task.data?.title).toBe('fresh'));
    pending.resolve({ id: 'task-1', title: 'stale' });
    await pending.promise;
    await waitFor(() => {
      const details = app.queryClient.getQueryCache().getAll().filter(query => parseQueryKey(query.queryKey)?.action === 'one');
      expect(details).toHaveLength(2);
    });
    expect(app.read().task.data?.title).toBe('fresh');
  });

  it('validates subscription records and ignores events after unmount', async () => {
    const { provider, listeners, stop } = fixture();
    const onTask = vi.fn((_task: TaskRecord) => {});
    const app = mount(provider, onTask);
    await waitFor(() => expect(listeners).toHaveLength(1));
    const listener = listeners[0];
    if (!listener) throw new Error('Expected listener.');
    listener({ id: 'task-1', status: 'running' });
    expect(onTask).toHaveBeenCalledWith({ id: 'task-1', status: 'running' });
    app.view.unmount();
    listener({ id: 'task-1', status: 'done' });
    expect(onTask).toHaveBeenCalledTimes(1);
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('masks subscription events immediately during login and resumes only in the new session', async () => {
    let finish = () => {};
    const loginResult = new Promise<AuthActionResult>(resolve => { finish = () => resolve({ success: true }); });
    const { provider, listeners, stop } = fixture();
    const onTask = vi.fn();
    const onError = vi.fn();
    const app = mount(provider, onTask, onError, { authProvider: authProvider(() => loginResult) });
    await waitFor(() => expect(listeners).toHaveLength(1));
    const old =requireValue( listeners[0]);
    const login = app.read().login.mutate({});
    old({ id: 'task-1', title: 'Old event before cleanup' });
    old({ id: 'wrong-task' });
    expect(onTask).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    await waitFor(() => expect(stop).toHaveBeenCalledOnce());
    expect(listeners).toHaveLength(1);
    finish();
    await login;
    await waitFor(() => expect(listeners).toHaveLength(2));
    old({ id: 'task-1', title: 'Old event after login' });requireValue(
    listeners[1])({ id: 'task-1', title: 'Fresh event' });
    expect(onTask).toHaveBeenCalledExactlyOnceWith({ id: 'task-1', title: 'Fresh event' });
  });

  it('stops subscriptions while signed out and replaces them after tenant and auth-provider changes', async () => {
    const { provider, listeners, stop } = fixture();
    const onTask = vi.fn();
    const app = mount(provider, onTask, undefined, { authProvider: authProvider(async () => ({ success: true })) });
    await waitFor(() => expect(listeners).toHaveLength(1));
    await app.read().logout.mutate();
    await waitFor(() => expect(stop).toHaveBeenCalledOnce());requireValue(
    listeners[0])({ id: 'task-1' });
    expect(onTask).not.toHaveBeenCalled();
    expect(listeners).toHaveLength(1);
    await app.read().login.mutate({});
    await waitFor(() => expect(listeners).toHaveLength(2));
    await app.view.rerender({ tenant: 'tenant-2' });
    await waitFor(() => expect(listeners).toHaveLength(3));
    await app.view.rerender({ authProvider: authProvider(async () => ({ success: true })) });
    await waitFor(() => expect(listeners).toHaveLength(4));
    for (const listener of listeners.slice(0, 3)) listener({ id: 'task-1', title: 'Old' });
    expect(onTask).not.toHaveBeenCalled();requireValue(
    listeners[3])({ id: 'task-1', title: 'Fresh' });
    expect(onTask).toHaveBeenCalledExactlyOnceWith({ id: 'task-1', title: 'Fresh' });
    expect(stop).toHaveBeenCalledTimes(3);
  });

  it('reports malformed subscription data and terminates that subscription', async () => {
    const { provider, listeners, stop } = fixture();
    const onTask = vi.fn((_task: TaskRecord) => {});
    const onError = vi.fn((_error: Error) => {});
    mount(provider, onTask, onError);
    await waitFor(() => expect(listeners).toHaveLength(1));
    const listener = listeners[0];
    if (!listener) throw new Error('Expected listener.');
    listener({ id: 'wrong-task' });
    listener({ id: 'task-1' });
    expect(onTask).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'INVALID_TASK_RESPONSE' }));
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
