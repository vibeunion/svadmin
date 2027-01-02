import { describe, expect, test } from 'bun:test';
import { createMockDataProvider } from './mock-provider';
import {
  createLocalFirstDataProvider,
  localFirstDatabaseName,
  type LocalFirstLiveProviderLike,
  type LocalFirstOutboxRecord,
} from './local-first-provider';
import type { LiveEvent } from './live-transport';
import { HttpError, type BaseRecord, type DataProvider } from './types';

function createTicketDataset(count: number): BaseRecord[] {
  const statuses = ['open', 'triaged', 'resolved', 'closed'] as const;
  const rows: BaseRecord[] = [];
  for (let i = 1; i <= count; i += 1) {
    rows.push({
      id: i,
      code: `TCK-${String(i).padStart(5, '0')}`,
      title: i === 7420 ? 'Urgent payment outage refund escalation' : `Operational ticket #${i}`,
      status: statuses[i % statuses.length],
      priority: (i % 5) + 1,
      assignee: i % 3 === 0 ? 'alice' : i % 3 === 1 ? 'bob' : 'carol',
    });
  }
  return rows;
}

describe('@svadmin/core/local-first', () => {
  test('isolates database names deterministically by tenantId and actorId', () => {
    const dbA = localFirstDatabaseName('tenant-a', 'user-1');
    const dbB = localFirstDatabaseName('tenant-b', 'user-1');
    const dbC = localFirstDatabaseName('tenant-a', 'user-2');
    expect(dbA).toMatch(/^svadmin_lf_v1_[0-9a-f]{16}_[0-9a-f]{16}$/);
    expect(dbA).not.toBe(dbB);
    expect(dbA).not.toBe(dbC);
    expect(() => localFirstDatabaseName('tenant-a', ' bad-actor ')).toThrow();
  });

  test('serves 10,000-record filtering, sorting, pagination, and global search locally', async () => {
    const remote = createMockDataProvider({ initialData: { tickets: [] } });
    const provider = createLocalFirstDataProvider({
      remote,
      autoBootstrapOnRead: false,
      searchFields: { tickets: ['code', 'title', 'assignee', 'status'] },
    });

    const dataset = createTicketDataset(10_000);
    await provider.seedResource('tickets', dataset, 'cursor-10000');

    const start = performance.now();
    const list = await provider.getList({
      resource: 'tickets',
      filters: [
        {
          operator: 'and',
          value: [
            { field: 'status', operator: 'eq', value: 'open' },
            { field: 'priority', operator: 'gte', value: 4 },
          ],
        },
        { field: 'assignee', operator: 'eq', value: 'alice' },
      ],
      sorters: [{ field: 'priority', order: 'desc' }, { field: 'id', order: 'desc' }],
      pagination: { current: 1, pageSize: 20 },
    });
    const listDurationMs = performance.now() - start;

    expect(list.total).toBeGreaterThan(0);
    expect(list.data).toHaveLength(20);
    expect(list.data[0]?.['priority']).toBe(5);
    expect(list.data[0]?.['status']).toBe('open');
    expect(list.data[0]?.['assignee']).toBe('alice');
    expect(listDurationMs).toBeLessThan(100);

    const searchStart = performance.now();
    const hits = provider.searchGlobal('payment outage', { resources: ['tickets'], limit: 5 });
    const searchDurationMs = performance.now() - searchStart;

    expect(hits).toHaveLength(1);
    expect(hits[0]?.id).toBe(7420);
    expect(hits[0]?.matchedFields).toContain('title');
    expect(searchDurationMs).toBeLessThan(100);

    const quickList = await provider.getList({
      resource: 'tickets',
      filters: [{ field: 'q', operator: 'contains', value: 'TCK-07420' }],
      pagination: { current: 1, pageSize: 10 },
    });
    expect(quickList.total).toBe(1);
    expect(quickList.data[0]?.['id']).toBe(7420);

    provider.dispose();
  });

  test('supports offline optimistic mutations and flushes outbox on reconnect', async () => {
    let online = false;
    const remote = createMockDataProvider({
      initialData: {
        orders: [
          { id: 1, title: 'Order A', status: 'pending' },
          { id: 2, title: 'Order B', status: 'pending' },
        ],
      },
    });
    const provider = createLocalFirstDataProvider({
      remote,
      autoBootstrapOnRead: false,
      isOnline: () => online,
      now: () => 1_700_000_000_000,
    });
    await provider.seedResource('orders', remote.getData('orders'));

    const created = await provider.create({ resource: 'orders', variables: { title: 'Order C', status: 'draft' } });
    const updatedMany = await provider.updateMany({
      resource: 'orders',
      ids: [1, 2],
      variables: { status: 'approved' },
    });
    expect(updatedMany.data).toHaveLength(2);
    await provider.deleteOne({ resource: 'orders', id: 2 });

    expect(provider.getPendingMutations()).toHaveLength(3);
    expect(provider.getPendingMutations().map((m) => m.action)).toEqual(['create', 'update', 'delete']);
    expect(provider.getSyncState().pendingCount).toBe(3);

    const offlineList = await provider.getList({ resource: 'orders', pagination: { mode: 'off' } });
    expect(offlineList.total).toBe(2);
    expect(offlineList.data.find((r) => r['id'] === 1)?.['status']).toBe('approved');
    expect(offlineList.data.find((r) => r['id'] === created.data['id'])?.['title']).toBe('Order C');

    // 重新上线并回放 Outbox
    online = true;
    const summary = await provider.flushOutbox();
    expect(summary).toEqual({ synced: 3, failed: 0, remaining: 0 });
    expect(provider.getPendingMutations()).toHaveLength(0);

    const serverOrders = remote.getData('orders');
    expect(serverOrders.some((r) => r['title'] === 'Order C')).toBe(true);
    expect(serverOrders.find((r) => r['id'] === 1)?.['status']).toBe('approved');
    expect(serverOrders.find((r) => r['id'] === 2)).toBeUndefined();

    provider.dispose();
  });

  test('rolls back local replica on non-retryable 4xx errors and retains retryable 5xx in outbox', async () => {
    let failMode: 'none' | '422' | '503' = '422';
    const baseRemote = createMockDataProvider({
      initialData: { users: [{ id: 1, name: 'Alice', role: 'viewer' }] },
    });
    const remote: DataProvider = {
      ...baseRemote,
      async update(params) {
        if (failMode === '422') throw new HttpError('Role not allowed', 422);
        if (failMode === '503') throw new HttpError('Service unavailable', 503);
        return await baseRemote.update(params);
      },
    };
    const provider = createLocalFirstDataProvider({ remote, autoBootstrapOnRead: false });
    await provider.seedResource('users', baseRemote.getData('users'));

    await expect(
      provider.update({ resource: 'users', id: 1, variables: { role: 'superadmin' } }),
    ).rejects.toThrow('Role not allowed');

    expect((await provider.getOne({ resource: 'users', id: 1 })).data['role']).toBe('viewer');
    expect(provider.getPendingMutations()).toHaveLength(0);

    failMode = '503';
    const optimistic = await provider.update({ resource: 'users', id: 1, variables: { role: 'editor' } });
    expect(optimistic.data['role']).toBe('editor');
    expect((await provider.getOne({ resource: 'users', id: 1 })).data['role']).toBe('editor');
    expect(provider.getPendingMutations()).toHaveLength(1);

    failMode = 'none';
    const flushed = await provider.flushOutbox();
    expect(flushed).toEqual({ synced: 1, failed: 0, remaining: 0 });
    expect(baseRemote.getData('users')[0]?.['role']).toBe('editor');

    provider.dispose();
  });

  test('supports incremental cursor pull, tombstones, conflict strategy, and LiveProvider deltas', async () => {
    const pages = new Map<string | null, { upserts: BaseRecord[]; deletedIds?: (string | number)[]; nextCursor: string | null; hasMore?: boolean }>([
      [null, { upserts: [{ id: 1, title: 'v1' }, { id: 2, title: 'delete-me' }], nextCursor: 'c1', hasMore: true }],
      ['c1', { upserts: [{ id: 1, title: 'remote-v2' }, { id: 3, title: 'v1' }], deletedIds: [2], nextCursor: 'c2', hasMore: false }],
    ]);
    const remote = createMockDataProvider({ initialData: { docs: [] } });
    let emitLive: ((event: LiveEvent) => void) | undefined;
    const liveProvider: LocalFirstLiveProviderLike = {
      subscribe({ callback }) {
        emitLive = callback;
        return () => {
          emitLive = undefined;
        };
      },
    };

    const pushLog: LocalFirstOutboxRecord[] = [];
    const provider = createLocalFirstDataProvider({
      remote,
      liveProvider,
      resources: ['docs'],
      conflictStrategy: 'client-wins',
      autoBootstrapOnRead: false,
      isOnline: () => true,
      transport: {
        pull: async ({ cursor }) => pages.get(cursor) ?? { upserts: [], nextCursor: cursor, hasMore: false },
        push: async (entries) => {
          pushLog.push(...entries);
          return { syncedIds: [] };
        },
      },
    });

    // 先做本地未同步修改，验证 client-wins 冲突策略
    await provider.seedResource('docs', [{ id: 1, title: 'initial' }], null);
    await provider.update({ resource: 'docs', id: 1, variables: { title: 'local-wins' } });
    expect(pushLog).toHaveLength(1);

    await provider.syncResource('docs');
    expect(provider.getSyncState().cursors['docs']).toBe('c2');
    expect((await provider.getOne({ resource: 'docs', id: 1 })).data['title']).toBe('local-wins');
    expect((await provider.getOne({ resource: 'docs', id: 3 })).data['title']).toBe('v1');
    await expect(provider.getOne({ resource: 'docs', id: 2 })).rejects.toThrow();

    // 实时增量事件（INSERT / UPDATE / DELETE）
    emitLive?.({ type: 'INSERT', resource: 'docs', payload: { id: 4, title: 'live-doc' } });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect((await provider.getOne({ resource: 'docs', id: 4 })).data['title']).toBe('live-doc');

    emitLive?.({ type: 'UPDATE', resource: 'docs', payload: { record: { id: 4, title: 'live-doc-v2' } } });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect((await provider.getOne({ resource: 'docs', id: 4 })).data['title']).toBe('live-doc-v2');

    emitLive?.({ type: 'DELETE', resource: 'docs', payload: { ids: [3, 4] } });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect((await provider.getList({ resource: 'docs', pagination: { mode: 'off' } })).total).toBe(1);

    provider.dispose();
  });
});
