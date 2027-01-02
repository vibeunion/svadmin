import { describe, expect, test } from 'bun:test';
import { createMockDataProvider } from '../../core/src/mock-provider';
import { HttpError } from '@svadmin/core/contracts';
import type { DataProvider, ResourceDefinition } from '@svadmin/core/types';
import {
  bindSvelteKitRemoteResource,
  createRemoteDataProvider,
  createResourceStandardSchema,
  type RemoteUpdatablePromise,
  type SvelteKitServerPrimitives,
} from '../src/remote';
import { createStreamingAdminLoad } from '../src/ssr';
import {
  hydrateStreamedAdminQueries,
  type StreamedQueryEnvelope,
} from '../src/streaming-ssr';

const ticketResource: ResourceDefinition = {
  name: 'tickets',
  label: 'Tickets',
  primaryKey: 'id',
  fields: [
    { key: 'id', label: 'ID', type: 'number' },
    { key: 'title', label: 'Title', type: 'text', required: true },
    { key: 'amount', label: 'Amount', type: 'number' },
    { key: 'urgent', label: 'Urgent', type: 'boolean' },
    { key: 'tags', label: 'Tags', type: 'tags' },
  ],
};

function createFakeKitServer(getEvent: () => { locals: { svadmin: { session: { authenticated: boolean; roles?: string[] } } } }) {
  const batchInvocations: unknown[][] = [];

  const primitives: SvelteKitServerPrimitives = {
    getRequestEvent: getEvent,
    query: Object.assign(
      (schema: { '~standard': { validate: (v: unknown) => { value: unknown } | { issues: readonly unknown[] } } }, fn: (arg: unknown) => unknown) => {
        return async (raw: unknown) => {
          const parsed = schema['~standard'].validate(raw);
          if ('issues' in parsed) throw new HttpError('Validation failed', 400);
          return await fn(parsed.value);
        };
      },
      {
        batch: (
          schema: { '~standard': { validate: (v: unknown) => { value: unknown } | { issues: readonly unknown[] } } },
          fn: (args: unknown[]) => Promise<(arg: unknown, idx: number) => unknown>,
        ) => {
          let pending: Array<{ arg: unknown; resolve: (v: unknown) => void; reject: (e: unknown) => void }> = [];
          let scheduled = false;
          return (raw: unknown) => {
            const parsed = schema['~standard'].validate(raw);
            if ('issues' in parsed) return Promise.reject(new HttpError('Validation failed', 400));
            return new Promise((resolve, reject) => {
              pending.push({ arg: parsed.value, resolve, reject });
              if (!scheduled) {
                scheduled = true;
                queueMicrotask(async () => {
                  const batch = pending;
                  pending = [];
                  scheduled = false;
                  batchInvocations.push(batch.map((item) => item.arg));
                  try {
                    const resolver = await fn(batch.map((item) => item.arg));
                    batch.forEach((item, idx) => item.resolve(resolver(item.arg, idx)));
                  } catch (error) {
                    batch.forEach((item) => item.reject(error));
                  }
                });
              }
            });
          };
        },
      },
    ),
    command: (schema, fn) => {
      return (raw: unknown) => {
        const parsed = schema['~standard'].validate(raw);
        if ('issues' in parsed) {
          return Promise.reject(new HttpError('Validation failed', 400));
        }
        const run = async () => await fn(parsed.value);
        const promise = run() as RemoteUpdatablePromise<unknown>;
        promise.updates = async (...targets: unknown[]) => {
          for (const target of targets) {
            if (typeof target === 'function') (target as () => void)();
          }
          return await promise;
        };
        return promise;
      };
    },
    form: (schema, fn) => {
      return async (raw: unknown) => {
        const parsed = schema['~standard'].validate(raw);
        if ('issues' in parsed) return { issues: parsed.issues };
        return await fn(parsed.value, undefined);
      };
    },
  };

  return { primitives, batchInvocations };
}

describe('@svadmin/sveltekit Remote Functions', () => {
  test('derives Standard Schema V1 with form-mode optional boolean coercion and field issues', () => {
    const createSchema = createResourceStandardSchema(ticketResource, 'create');
    const invalid = createSchema['~standard'].validate({ amount: 'not-a-number' });
    expect('issues' in invalid).toBe(true);
    if ('issues' in invalid) {
      expect(invalid.issues.map((i) => i.path?.[0])).toEqual(['title', 'amount']);
    }

    const formSchema = createResourceStandardSchema(ticketResource, 'form');
    const validForm = formSchema['~standard'].validate({
      title: 'Fix billing export',
      amount: '42.5',
      tags: 'urgent, finance',
    });
    expect('value' in validForm).toBe(true);
    if ('value' in validForm) {
      expect(validForm.value).toEqual({
        title: 'Fix billing export',
        amount: 42.5,
        urgent: false,
        tags: ['urgent', 'finance'],
      });
    }
  });

  test('binds list, query.batch getMany, RBAC guard, and Remote DataProvider with single-flight updates', async () => {
    const baseMock = createMockDataProvider({
      initialData: {
        tickets: [
          { id: 1, title: 'Alpha', amount: 10, urgent: false },
          { id: 2, title: 'Beta', amount: 20, urgent: true },
          { id: 3, title: 'Gamma', amount: 30, urgent: false },
        ],
      },
    });
    let getManyCalls = 0;
    const dataProvider: DataProvider = {
      ...baseMock,
      async getMany(params) {
        getManyCalls += 1;
        return await baseMock.getMany(params);
      },
    };

    let currentRoles: string[] = ['admin'];
    const { primitives, batchInvocations } = createFakeKitServer(() => ({
      locals: { svadmin: { session: { authenticated: true, roles: currentRoles } } },
    }));

    const remoteTickets = bindSvelteKitRemoteResource(primitives, {
      resource: ticketResource,
      dataProvider,
      authorize: ({ action, session }) => {
        if (action === 'deleteOne' || action === 'deleteMany') {
          return Boolean(session?.roles?.includes('admin'));
        }
        return Boolean(session?.authenticated);
      },
    });

    // 验证 query.batch 将并发 3 次 getMany 合并为 1 次 DataProvider.getMany 调用
    const batched = await Promise.all([
      remoteTickets.getMany(1),
      remoteTickets.getMany(2),
      remoteTickets.getMany(3),
    ]);
    expect(getManyCalls).toBe(1);
    expect(batchInvocations).toEqual([[1, 2, 3]]);
    expect(batched.map((row) => row?.['title'])).toEqual(['Alpha', 'Beta', 'Gamma']);

    // 绑定为标准 DataProvider 并验证单飞 updates 回调
    let singleFlightTriggered = 0;
    const remoteDp = createRemoteDataProvider({
      tickets: {
        ...remoteTickets,
        singleFlightUpdates: () => [() => { singleFlightTriggered += 1; }],
      },
    });

    const created = await remoteDp.create({ resource: 'tickets', variables: { title: 'Delta', amount: 40 } });
    expect(created.data['title']).toBe('Delta');
    expect(singleFlightTriggered).toBe(1);

    const listed = await remoteDp.getList({ resource: 'tickets', pagination: { current: 1, pageSize: 10 } });
    expect(listed.total).toBe(4);

    // 验证无 admin 角色时拒绝删除（403）
    currentRoles = ['viewer'];
    await expect(remoteDp.deleteOne({ resource: 'tickets', id: 1 })).rejects.toThrow('Forbidden');

    currentRoles = ['admin'];
    await remoteDp.deleteOne({ resource: 'tickets', id: 1 });
    expect((await remoteDp.getList({ resource: 'tickets' })).total).toBe(3);
  });
});

describe('@svadmin/sveltekit Streaming SSR', () => {
  test('dehydrates critical queries immediately and isolates streamed query failures', async () => {
    const load = createStreamingAdminLoad({
      preloadLocale: false,
      now: () => 1_700_000_000_123,
      queries: [{ queryKey: ['users', 'me'], data: { id: 1, name: 'Alice' } }],
      streamedQueries: [
        {
          key: 'analytics',
          queryKey: ['dashboard', 'analytics'],
          load: async () => {
            await new Promise((resolve) => setTimeout(resolve, 10));
            return { revenue: 99_500 };
          },
        },
        {
          key: 'audit',
          queryKey: ['audit', 'recent'],
          load: async () => {
            throw new HttpError('Upstream timeout', 504);
          },
        },
      ],
    });

    const result = await load({
      cookies: { get: () => undefined },
    });

    expect(result.queries).toEqual([{ queryKey: ['users', 'me'], data: { id: 1, name: 'Alice' } }]);

    const cacheWrites: Array<{ queryKey: readonly unknown[]; data: unknown; updatedAt?: number }> = [];
    const errors: Array<Extract<StreamedQueryEnvelope, { readonly ok: false }>> = [];
    const summary = await hydrateStreamedAdminQueries(
      result.streamed,
      {
        setQueryData: (queryKey, data, options) => {
          cacheWrites.push({
            queryKey,
            data,
            ...(options?.updatedAt !== undefined ? { updatedAt: options.updatedAt } : {}),
          });
        },
      },
      { onStreamError: (failure) => errors.push(failure) },
    );

    expect(summary).toEqual({ hydratedKeys: ['analytics'], failedKeys: ['audit'] });
    expect(cacheWrites).toEqual([
      { queryKey: ['dashboard', 'analytics'], data: { revenue: 99_500 }, updatedAt: 1_700_000_000_123 },
    ]);
    expect(errors).toEqual([
      { ok: false, key: 'audit', queryKey: ['audit', 'recent'], error: 'Upstream timeout', status: 504 },
    ]);
  });
});
