import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Type } from 'typebox';
import {
  HttpError,
  computeCanonicalJsonDigest,
  createInMemoryIdempotencyStore,
  createLocalFirstSyncEngine,
  defineDomainAction,
  defineResource,
  executeDomainAction,
  inspectContractFields,
  streamList,
  type BaseRecord,
  type DataProvider,
  type StreamingDataProvider,
  type StreamListChunk,
} from './kernel';

const FORBIDDEN_KERNEL_MODULES = [
  'pdf-export',
  'idb-engine',
  'browser-storage',
  'micro-app',
  'inferencer-graphql',
  'spreadsheet',
  'postcss',
  'jspdf',
  'idb',
  'graphql',
  'papaparse',
  'fflate',
];

function collectLocalRelativeImports(entryPath: string, visited = new Set<string>()): Set<string> {
  if (visited.has(entryPath)) return visited;
  visited.add(entryPath);
  const source = readFileSync(entryPath, 'utf8');
  for (const statement of source.split(';')) {
    const trimmed = statement.trim();
    if (/^(?:import|export)\s+type\b/u.test(trimmed)) continue;
    const match = /(?:^|\n)\s*(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/u.exec(trimmed);
    const specifier = match?.[1];
    if (!specifier) continue;
    for (const forbidden of FORBIDDEN_KERNEL_MODULES) {
      if (specifier === forbidden || specifier.includes(`/${forbidden}`)) {
        throw new Error(`Kernel transitive import "${specifier}" in ${entryPath} violated Zero-DOM/Zero-IO rule (${forbidden})`);
      }
    }
    if (!specifier.startsWith('.')) continue;
    const base = resolve(dirname(entryPath), specifier);
    const candidates = [`${base}.ts`, `${base}.svelte.ts`, base, resolve(base, 'index.ts')];
    const hit = candidates.find((candidate) => {
      try {
        readFileSync(candidate, 'utf8');
        return true;
      } catch {
        return false;
      }
    });
    if (hit && !hit.endsWith('.svelte.ts')) {
      collectLocalRelativeImports(hit, visited);
    }
  }
  return visited;
}

describe('@svadmin/core/kernel Zero-DOM isolation', () => {
  test('has zero transitive imports of heavy/browser-only dependencies or unguarded DOM globals', () => {
    const kernelEntry = resolve(import.meta.dir, 'kernel.ts');
    const visited = collectLocalRelativeImports(kernelEntry);
    expect(visited.size).toBeGreaterThanOrEqual(8);

    for (const file of visited) {
      const source = readFileSync(file, 'utf8');
      expect(source).not.toMatch(/\b(?:window|document)\./u);
    }
  });
});

describe('inspectContractFields', () => {
  test('introspects primitive, nullable, enum union, array, and object fields accurately', () => {
    const orderContract = defineResource('orders', {
      record: Type.Object({
        id: Type.String(),
        amount: Type.Number(),
        quantity: Type.Integer(),
        paid: Type.Boolean(),
        status: Type.Union([
          Type.Literal('pending'),
          Type.Literal('paid'),
          Type.Literal('cancelled'),
        ]),
        note: Type.Union([Type.String(), Type.Null()]),
        tags: Type.Array(Type.String()),
        meta: Type.Object({ region: Type.String() }),
      }),
    });

    const fields = inspectContractFields(orderContract, 'show');
    const byKey = new Map(fields.map((field) => [field.key, field]));

    expect(byKey.get('id')).toEqual({ key: 'id', kind: 'string', required: true, nullable: false });
    expect(byKey.get('amount')?.kind).toBe('number');
    expect(byKey.get('quantity')?.kind).toBe('integer');
    expect(byKey.get('paid')?.kind).toBe('boolean');
    expect(byKey.get('status')).toEqual({
      key: 'status',
      kind: 'enum',
      required: true,
      nullable: false,
      enumValues: ['pending', 'paid', 'cancelled'],
    });
    expect(byKey.get('note')).toEqual({ key: 'note', kind: 'string', required: true, nullable: true });
    expect(byKey.get('tags')?.kind).toBe('array');
    expect(byKey.get('meta')?.kind).toBe('object');
  });
});

describe('domain-action contract', () => {
  const refundAction = defineDomainAction('orders.refund', {
    resource: 'orders',
    supportsDryRun: true,
    requiresApproval: true,
    input: Type.Object({
      orderId: Type.String(),
      amount: Type.Number(),
    }),
    output: Type.Object({
      refunded: Type.Boolean(),
      balance: Type.Number(),
    }),
  });

  test('supports dry-run, approval gating, idempotency replay, conflict rejection, and optimistic rollback', async () => {
    const store = createInMemoryIdempotencyStore();
    let balance = 100;
    let executions = 0;

    // 1. Dry-run executes preview without persisting idempotency entry.
    const dryRun = await executeDomainAction(
      refundAction,
      { input: { orderId: 'ORD-1', amount: 25 }, mode: 'dry-run', idempotencyKey: 'key-1' },
      async (input) => ({ refunded: false, balance: balance - input.amount }),
      { idempotencyStore: store, now: () => '2027-01-01T00:00:00Z' },
    );
    expect(dryRun.status).toBe('dry_run');
    if (dryRun.status === 'dry_run') {
      expect(dryRun.data.balance).toBe(75);
    }

    // 2. Execute without approval returns pending_approval ticket without running handler.
    const pending = await executeDomainAction(
      refundAction,
      { input: { orderId: 'ORD-1', amount: 25 }, idempotencyKey: 'key-1' },
      async () => {
        executions += 1;
        return { refunded: true, balance: 0 };
      },
      { idempotencyStore: store },
    );
    expect(pending.status).toBe('pending_approval');
    expect(executions).toBe(0);
    if (pending.status !== 'pending_approval') throw new Error('Expected pending_approval');

    // 3. Matching approval grant commits action and caches idempotent result.
    const digest = computeCanonicalJsonDigest({ amount: 25, orderId: 'ORD-1' });
    expect(pending.inputDigest).toBe(digest);

    const committed = await executeDomainAction(
      refundAction,
      {
        input: { orderId: 'ORD-1', amount: 25 },
        idempotencyKey: 'key-1',
        approvalGrant: { ticketId: pending.approvalTicketId, inputDigest: digest, approvedBy: 'alice' },
      },
      async (input) => {
        executions += 1;
        balance -= input.amount;
        return { refunded: true, balance };
      },
      { idempotencyStore: store, now: () => '2027-01-01T00:01:00Z' },
    );
    expect(committed.status).toBe('committed');
    expect(executions).toBe(1);
    expect(balance).toBe(75);

    // 4. Reusing same idempotencyKey + same digest replays cached output without re-running handler.
    const replayed = await executeDomainAction(
      refundAction,
      {
        input: { orderId: 'ORD-1', amount: 25 },
        idempotencyKey: 'key-1',
        approvalGrant: { ticketId: pending.approvalTicketId, inputDigest: digest, approvedBy: 'alice' },
      },
      async () => {
        executions += 1;
        return { refunded: true, balance: 0 };
      },
      { idempotencyStore: store },
    );
    expect(replayed.status).toBe('replayed');
    expect(executions).toBe(1);

    // 5. Reusing same idempotencyKey with altered input rejects with 409 IDEMPOTENCY_CONFLICT.
    const alteredDigest = computeCanonicalJsonDigest({ orderId: 'ORD-1', amount: 50 });
    const alteredTicketId = `apr_${refundAction.name}_${alteredDigest}`;
    await expect(
      executeDomainAction(
        refundAction,
        {
          input: { orderId: 'ORD-1', amount: 50 },
          idempotencyKey: 'key-1',
          approvalGrant: { ticketId: alteredTicketId, inputDigest: alteredDigest, approvedBy: 'alice' },
        },
        async () => ({ refunded: true, balance: 25 }),
        { idempotencyStore: store },
      ),
    ).rejects.toMatchObject({ statusCode: 409, code: 'IDEMPOTENCY_CONFLICT' });

    // 6. Optimistic hook rolls back automatically when handler fails.
    let localBalance = 75;
    await expect(
      executeDomainAction(
        refundAction,
        {
          input: { orderId: 'ORD-1', amount: 50 },
          idempotencyKey: 'key-fail',
          approvalGrant: { ticketId: alteredTicketId, inputDigest: alteredDigest, approvedBy: 'alice' },
        },
        async () => {
          throw new HttpError('Gateway down', 503);
        },
        {
          idempotencyStore: store,
          optimistic: {
            apply: () => {
              const prev = localBalance;
              localBalance -= 50;
              return prev;
            },
            rollback: (prev) => {
              localBalance = prev;
            },
          },
        },
      ),
    ).rejects.toThrow('Gateway down');
    expect(localBalance).toBe(75);
  });
});

describe('streamList and createLocalFirstSyncEngine', () => {
  test('streams paginated batches and honors native streamList and AbortSignal', async () => {
    const records: BaseRecord[] = Array.from({ length: 5 }, (_, idx) => ({ id: idx + 1, name: `Item ${idx + 1}` }));
    const pagingProvider: StreamingDataProvider = {
      getApiUrl: () => 'mock://paged',
      getList: async <TData extends BaseRecord = BaseRecord>(params: Parameters<DataProvider['getList']>[0]) => {
        const current = params.pagination?.current ?? 1;
        const pageSize = params.pagination?.pageSize ?? 2;
        const start = (current - 1) * pageSize;
        return { data: records.slice(start, start + pageSize) as TData[], total: records.length };
      },
      getOne: async () => ({ data: records[0] as never }),
      create: async () => ({ data: records[0] as never }),
      update: async () => ({ data: records[0] as never }),
      deleteOne: async () => ({ data: records[0] as never }),
    };

    const batches: number[] = [];
    for await (const chunk of streamList(pagingProvider, { resource: 'items' }, { batchSize: 2, maxRecords: 4 })) {
      batches.push(chunk.items.length);
    }
    expect(batches).toEqual([2, 2]);

    const controller = new AbortController();
    controller.abort();
    await expect(async () => {
      let seen = 0;
      for await (const chunk of streamList(pagingProvider, { resource: 'items' }, { signal: controller.signal })) {
        seen += chunk.items.length;
      }
      return seen;
    }).toThrow('Stream cancelled');

    const nativeProvider: StreamingDataProvider = {
      ...pagingProvider,
      async *streamList<TData extends BaseRecord = BaseRecord>(): AsyncGenerator<StreamListChunk<TData>, void, undefined> {
        yield { items: records.slice(0, 3) as TData[], loaded: 3, total: 3, page: 1, done: true };
      },
    };
    const nativeChunks: number[] = [];
    for await (const chunk of streamList(nativeProvider, { resource: 'items' })) {
      nativeChunks.push(chunk.loaded);
    }
    expect(nativeChunks).toEqual([3]);
  });

  test('supports optimistic local mutations, pull preserving dirty records, FIFO push, and 4xx rollback', async () => {
    const engine = createLocalFirstSyncEngine({ conflictPolicy: 'server-wins' });
    engine.seed('tasks', [
      { id: 1, title: 'Old Remote', done: false },
      { id: 2, title: 'Clean Row', done: false },
    ]);

    const events: string[] = [];
    const unsub = engine.subscribe((resource) => events.push(resource));

    engine.mutate({ resource: 'tasks', operation: 'update', id: 1, variables: { title: 'Dirty Local' } });
    engine.mutate({ resource: 'tasks', operation: 'create', variables: { title: 'Offline Created', done: false } });
    expect(engine.getOutbox()).toHaveLength(2);
    expect(engine.getOne('tasks', 1)?.['title']).toBe('Dirty Local');

    const remoteStore: BaseRecord[] = [
      { id: 1, title: 'Server Updated', done: true },
      { id: 2, title: 'Server Clean Row', done: true },
    ];
    const remoteProvider: DataProvider = {
      getApiUrl: () => 'mock://remote',
      getList: async <TData extends BaseRecord = BaseRecord>() => ({ data: remoteStore as TData[], total: remoteStore.length }),
      getOne: async <TData extends BaseRecord = BaseRecord>(params: Parameters<DataProvider['getOne']>[0]) => ({
        data: remoteStore.find((r) => String(r['id']) === String(params.id)) as TData,
      }),
      create: async <TData extends BaseRecord = BaseRecord>(params: Parameters<DataProvider['create']>[0]) => {
        const created: BaseRecord = { ...(params.variables as BaseRecord), id: 100 };
        remoteStore.push(created);
        return { data: created as unknown as TData };
      },
      update: async () => {
        throw new HttpError('Conflict on server', 409);
      },
      deleteOne: async () => ({ data: {} as never }),
    };

    // Pull must preserve dirty record #1 while updating clean record #2.
    await engine.pull(remoteProvider, 'tasks');
    expect(engine.getOne('tasks', 1)?.['title']).toBe('Dirty Local');
    expect(engine.getOne('tasks', 2)?.['title']).toBe('Server Clean Row');

    // Push rolls back update #1 on 409 under server-wins policy and commits create #2.
    const summary = await engine.push(remoteProvider);
    expect(summary).toEqual({ pushed: 1, failed: 1, remaining: 0 });
    expect(engine.getOne('tasks', 1)?.['title']).toBe('Old Remote');
    expect(engine.getOne('tasks', 100)?.['title']).toBe('Offline Created');
    expect(events.length).toBeGreaterThanOrEqual(4);
    unsub();
  });

  test('preserves concurrent mutations during push and remaps offline temp IDs', async () => {
    const engine = createLocalFirstSyncEngine({ conflictPolicy: 'server-wins' });
    const created = engine.mutate({
      resource: 'tasks',
      operation: 'create',
      variables: { title: 'Offline Task' },
    });
    const tempId = created.record?.['id'] as string | number;
    engine.mutate({
      resource: 'tasks',
      operation: 'update',
      id: tempId,
      variables: { title: 'Offline Task Edited' },
    });

    const updatedIds: (string | number)[] = [];
    const provider: DataProvider = {
      getApiUrl: () => 'mock://sync',
      getList: async () => ({ data: [], total: 0 }),
      getOne: async () => ({ data: { id: 0 } as never }),
      create: async <TData extends BaseRecord = BaseRecord>(params: Parameters<DataProvider['create']>[0]) => {
        // Queue a new local mutation while create is in flight.
        engine.mutate({
          resource: 'tasks',
          operation: 'create',
          variables: { title: 'Queued During Push' },
        });
        await Promise.resolve();
        return { data: { ...(params.variables as BaseRecord), id: 500 } as unknown as TData };
      },
      update: async <TData extends BaseRecord = BaseRecord>(params: Parameters<DataProvider['update']>[0]) => {
        updatedIds.push(params.id);
        return { data: { ...(params.variables as BaseRecord), id: params.id } as unknown as TData };
      },
      deleteOne: async () => ({ data: {} as never }),
    };

    const summary = await engine.push(provider);
    expect(updatedIds).toEqual([500]);
    expect(summary).toEqual({ pushed: 2, failed: 0, remaining: 1 });
    expect(engine.getOutbox()).toHaveLength(1);
    expect(engine.getOutbox()[0]?.variables?.['title']).toBe('Queued During Push');
  });

  test('enforces def.idempotent, approval ticketId validation, and output cloning', async () => {
    const nonIdempotent = defineDomainAction('sendPing', {
      input: Type.Object({ message: Type.String() }),
      output: Type.Object({ count: Type.Number(), tags: Type.Array(Type.String()) }),
      idempotent: false,
    });
    const store = createInMemoryIdempotencyStore();
    let calls = 0;
    const handler = async () => {
      calls += 1;
      return { count: calls, tags: ['ok'] };
    };
    const r1 = await executeDomainAction(nonIdempotent, { input: { message: 'a' }, idempotencyKey: 'k1' }, handler, { idempotencyStore: store });
    const r2 = await executeDomainAction(nonIdempotent, { input: { message: 'a' }, idempotencyKey: 'k1' }, handler, { idempotencyStore: store });
    expect(r1.status).toBe('committed');
    expect(r2.status).toBe('committed');
    expect(calls).toBe(2);

    const idempotent = defineDomainAction('mintToken', {
      input: Type.Object({ scope: Type.String() }),
      output: Type.Object({ tags: Type.Array(Type.String()) }),
      requiresApproval: true,
    });
    const pending = await executeDomainAction(idempotent, { input: { scope: 'read' } }, async () => ({ tags: ['orig'] }), { idempotencyStore: store });
    expect(pending.status).toBe('pending_approval');
    if (pending.status !== 'pending_approval') return;

    await expect(
      executeDomainAction(
        idempotent,
        {
          input: { scope: 'read' },
          approvalGrant: { ticketId: 'wrong-ticket', inputDigest: pending.inputDigest, approvedBy: 'alice' },
        },
        async () => ({ tags: ['orig'] }),
        { idempotencyStore: store },
      ),
    ).rejects.toThrow(/ticket/i);

    const committed = await executeDomainAction(
      idempotent,
      {
        input: { scope: 'read' },
        idempotencyKey: 'mint-1',
        approvalGrant: { ticketId: pending.approvalTicketId, inputDigest: pending.inputDigest, approvedBy: 'alice' },
      },
      async () => ({ tags: ['orig'] }),
      { idempotencyStore: store },
    );
    expect(committed.status).toBe('committed');
    if (committed.status === 'committed') committed.data.tags.push('mutated');

    const replayed = await executeDomainAction(
      idempotent,
      {
        input: { scope: 'read' },
        idempotencyKey: 'mint-1',
        approvalGrant: { ticketId: pending.approvalTicketId, inputDigest: pending.inputDigest, approvedBy: 'alice' },
      },
      async () => ({ tags: ['should-not-run'] }),
      { idempotencyStore: store },
    );
    expect(replayed.status).toBe('replayed');
    if (replayed.status === 'replayed') {
      expect(replayed.data.tags).toEqual(['orig']);
    }
  });
});
