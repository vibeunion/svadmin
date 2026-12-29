import { describe, expect, it, mock } from 'bun:test';
import {
  createClickHouseDataProvider,
  createClickHouseClient,
  type ClickHouseClientLike,
} from './index.js';

describe('createClickHouseDataProvider', () => {
  it('constructs correct parameterized query and pagination in getList', async () => {
    const executedCalls: Array<{ query: string; query_params?: Record<string, unknown> }> = [];
    const client: ClickHouseClientLike = {
      query: mock(({ query, query_params }) => {
        executedCalls.push({
          query,
          ...(query_params ? { query_params } : {}),
        });
        if (query.includes('count()')) {
          return Promise.resolve({
            json: () => Promise.resolve({ data: [{ total: 42 }] }),
          });
        }
        return Promise.resolve({
          json: () =>
            Promise.resolve({
              data: [
                { id: '1', event: 'login', timestamp: '2026-11-09' },
                { id: '2', event: 'logout', timestamp: '2026-11-09' },
              ],
            }),
        });
      }),
    };

    const provider = createClickHouseDataProvider(client);
    const result = await provider.getList({
      resource: 'audit_events',
      pagination: { current: 2, pageSize: 10 },
      sorters: [{ field: 'timestamp', order: 'desc' }],
      filters: [{ field: 'event', operator: 'eq', value: 'login' }],
    });

    expect(result.total).toBe(42);
    expect(result.data).toHaveLength(2);
    expect(executedCalls.some((c) => c.query.includes('LIMIT 10 OFFSET 10'))).toBe(true);
    expect(executedCalls.some((c) => c.query.includes('event = {p0:String}'))).toBe(true);
    expect(executedCalls.every((c) => !c.query.includes("'login'"))).toBe(true);
    expect(executedCalls.every((c) => c.query_params?.['p0'] === 'login')).toBe(true);
    expect(executedCalls.some((c) => c.query.includes('ORDER BY timestamp DESC'))).toBe(true);
  });

  it('retrieves single record with parameterized getOne', async () => {
    let capturedQuery = '';
    let capturedParams: Record<string, unknown> | undefined;

    const client: ClickHouseClientLike = {
      query: mock(({ query, query_params }) => {
        capturedQuery = query;
        capturedParams = query_params;
        return Promise.resolve({
          json: () => Promise.resolve({ data: [{ id: 'evt_101', name: 'metric_spike' }] }),
        });
      }),
    };

    const provider = createClickHouseDataProvider(client);
    const result = await provider.getOne({
      resource: 'metrics',
      id: 'evt_101',
    });

    expect(result.data).toEqual({ id: 'evt_101', name: 'metric_spike' });
    expect(capturedQuery).toBe('SELECT * FROM metrics WHERE id = {p0:String} LIMIT 1');
    expect(capturedParams).toEqual({ p0: 'evt_101' });
  });

  it('supports custom aggregation queries', async () => {
    const customQuery =
      'SELECT toDate(time) AS day, count() AS total FROM events GROUP BY day FORMAT JSON';
    const client: ClickHouseClientLike = {
      query: mock(() =>
        Promise.resolve({
          json: () => Promise.resolve({ data: [{ day: '2026-11-09', total: 1200 }] }),
        }),
      ),
    };

    const provider = createClickHouseDataProvider(client);
    if (!provider.custom) throw new Error('custom provider method is required');
    const result = await provider.custom({
      url: customQuery,
      method: 'get',
    });

    expect(result.data).toEqual([{ day: '2026-11-09', total: 1200 }]);
  });

  it('preserves logical filters and binds special string literals as parameters', async () => {
    const executedCalls: Array<{ query: string; query_params?: Record<string, unknown> }> = [];
    const client: ClickHouseClientLike = {
      query: mock(({ query, query_params }) => {
        executedCalls.push({
          query,
          ...(query_params ? { query_params } : {}),
        });
        return Promise.resolve({ json: () => Promise.resolve({ data: [{ total: 0 }] }) });
      }),
    };

    const provider = createClickHouseDataProvider(client);
    await provider.getList({
      resource: 'events',
      filters: [
        {
          operator: 'or',
          value: [
            { field: 'event', operator: 'eq', value: "C:\\tmp'start" },
            { field: 'event', operator: 'contains', value: 'logout' },
          ],
        },
      ],
    });

    expect(
      executedCalls.some((c) =>
        c.query.includes('(event = {p0:String} OR event LIKE {p1:String})'),
      ),
    ).toBe(true);
    expect(executedCalls[0]?.query_params).toEqual({
      p0: "C:\\tmp'start",
      p1: '%logout%',
    });
  });

  it('fails closed for malformed filter groups and unsupported values', async () => {
    const client: ClickHouseClientLike = {
      query: mock(() => Promise.resolve({ json: () => Promise.resolve({ data: [] }) })),
    };
    const provider = createClickHouseDataProvider(client);

    await expect(
      provider.getList({
        resource: 'events',
        filters: [{ operator: 'and', value: [] }],
      }),
    ).rejects.toThrow('expected a non-empty filter group');

    await expect(
      provider.getList({
        resource: 'events',
        filters: [{ field: 'event', operator: 'eq', value: { secret: true } }],
      }),
    ).rejects.toThrow('Unsupported ClickHouse filter value');
  });

  it('neutralizes SQL injection payloads across filters, getOne, create, update, and deleteOne', async () => {
    const injectionPayload = "' OR 1=1 --";
    const executedCalls: Array<{ query: string; query_params?: Record<string, unknown> }> = [];
    const client: ClickHouseClientLike = {
      query: mock(({ query, query_params }) => {
        executedCalls.push({
          query,
          ...(query_params ? { query_params } : {}),
        });
        return Promise.resolve({
          json: () => Promise.resolve({ data: [{ id: '1', total: 1 }] }),
        });
      }),
    };

    const provider = createClickHouseDataProvider(client);

    await provider.getList({
      resource: 'audit_events',
      filters: [
        { field: 'actor', operator: 'eq', value: injectionPayload },
        { field: 'tags', operator: 'in', value: ['normal', injectionPayload] },
        { field: 'latency', operator: 'between', value: [10, 99.5] },
      ],
    });

    await provider.getOne({ resource: 'audit_events', id: injectionPayload });
    await provider.create({
      resource: 'audit_events',
      variables: { id: 'evt_1', actor: injectionPayload, note: null },
    });
    await provider.update({
      resource: 'audit_events',
      id: injectionPayload,
      variables: { actor: injectionPayload },
    });
    await provider.deleteOne({ resource: 'audit_events', id: injectionPayload });

    // 确认所有 SQL 语句文本中绝不内联原始注入载荷
    for (const call of executedCalls) {
      expect(call.query).not.toContain('1=1');
      expect(call.query).not.toContain('--');
    }

    expect(
      executedCalls.some(
        (c) =>
          c.query.includes(
            'WHERE actor = {p0:String} AND tags IN {p1:Array(String)} AND latency BETWEEN {p2:Int64} AND {p3:Float64}',
          ) &&
          c.query_params?.['p0'] === injectionPayload &&
          Array.isArray(c.query_params?.['p1']) &&
          (c.query_params['p1'] as string[])[1] === injectionPayload,
      ),
    ).toBe(true);

    expect(
      executedCalls.some(
        (c) =>
          c.query === 'INSERT INTO audit_events (id, actor, note) VALUES ({p0:String}, {p1:String}, NULL)' &&
          c.query_params?.['p1'] === injectionPayload,
      ),
    ).toBe(true);
  });

  it('rejects malicious identifiers, sort orders, and invalid pagination values', async () => {
    const client: ClickHouseClientLike = {
      query: mock(() => Promise.resolve({ json: () => Promise.resolve({ data: [] }) })),
    };
    const provider = createClickHouseDataProvider(client);

    // 恶意表名与字段名
    await expect(
      provider.getList({ resource: 'events; DROP TABLE users --' }),
    ).rejects.toThrow('Invalid ClickHouse table or column name');

    await expect(
      provider.getList({ resource: '123_starts_with_digit' }),
    ).rejects.toThrow('Invalid ClickHouse table or column name');

    await expect(
      provider.getList({
        resource: 'events',
        filters: [{ field: 'event) OR (1=1', operator: 'eq', value: 'x' }],
      }),
    ).rejects.toThrow('Invalid ClickHouse table or column name');

    // 恶意 sort.order
    await expect(
      provider.getList({
        resource: 'events',
        sorters: [{ field: 'timestamp', order: 'DESC; DROP TABLE events --' as unknown as 'desc' }],
      }),
    ).rejects.toThrow('Invalid ClickHouse sort order');

    await expect(
      provider.getList({
        resource: 'events',
        sorters: [{ field: 'timestamp', order: 'asc ' as unknown as 'asc' }],
      }),
    ).rejects.toThrow('Invalid ClickHouse sort order');

    // 非整数与越界分页
    for (const badPagination of [
      { current: Number.NaN, pageSize: 10 },
      { current: 0, pageSize: 10 },
      { current: -1, pageSize: 10 },
      { current: 1.5, pageSize: 10 },
      { current: 1, pageSize: Number.POSITIVE_INFINITY },
      { current: 1, pageSize: 0 },
      { current: 1, pageSize: 50_000 },
      { current: '1 OR 1=1' as unknown as number, pageSize: 10 },
    ]) {
      await expect(
        provider.getList({
          resource: 'events',
          pagination: badPagination,
        }),
      ).rejects.toThrow('Invalid ClickHouse pagination');
    }
  });

  it('escapes %, _, and \\ wildcards in LIKE pattern operators', async () => {
    const executedCalls: Array<{ query: string; query_params?: Record<string, unknown> }> = [];
    const client: ClickHouseClientLike = {
      query: mock(({ query, query_params }) => {
        executedCalls.push({
          query,
          ...(query_params ? { query_params } : {}),
        });
        return Promise.resolve({ json: () => Promise.resolve({ data: [{ total: 0 }] }) });
      }),
    };

    const provider = createClickHouseDataProvider(client);
    await provider.getList({
      resource: 'events',
      filters: [
        { field: 'path', operator: 'contains', value: '100%_admin\\root' },
        { field: 'prefix', operator: 'startswith', value: 'usr_1%' },
        { field: 'suffix', operator: 'endswith', value: '%_end' },
      ],
    });

    expect(executedCalls[0]?.query_params).toEqual({
      p0: '%100\\%\\_admin\\\\root%',
      p1: 'usr\\_1\\%%',
      p2: '%\\%\\_end',
    });
  });

  it('serializes param_<name> query parameters on custom HTTP fetch transport', async () => {
    const capturedRequests: Array<{ url: string; body: string; headers: Record<string, string> }> = [];
    const mockFetch = mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const body = String(init?.body ?? '');
      capturedRequests.push({
        url,
        body,
        headers: (init?.headers ?? {}) as Record<string, string>,
      });

      const rows = body.includes('count()') ? [{ total: 1 }] : [{ id: '1', event: 'login' }];
      return new Response(JSON.stringify({ data: rows }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const provider = createClickHouseDataProvider({
      url: 'http://localhost:8123',
      database: 'analytics',
      authorization: 'Basic YWRtaW46c2VjcmV0',
      fetch: mockFetch as unknown as typeof fetch,
    });

    const res = await provider.getList({
      resource: 'events',
      filters: [
        { field: 'event', operator: 'eq', value: "' OR 1=1 --" },
        { field: 'kind', operator: 'in', value: ['auth', "b'c"] },
      ],
    });

    expect(res.total).toBe(1);
    expect(capturedRequests).toHaveLength(2);
    const req = capturedRequests[0];
    expect(req).toBeDefined();
    if (!req) throw new Error('Expected captured request');

    const parsedUrl = new URL(req.url);
    expect(parsedUrl.searchParams.get('default_format')).toBe('JSON');
    expect(parsedUrl.searchParams.get('param_p0')).toBe("\\' OR 1=1 --");
    expect(parsedUrl.searchParams.get('param_p1')).toBe("['auth','b\\'c']");
    expect(req.headers['X-ClickHouse-Database']).toBe('analytics');
    expect(req.headers['Authorization']).toBe('Basic YWRtaW46c2VjcmV0');
    expect(req.body).toContain('WHERE event = {p0:String} AND kind IN {p1:Array(String)}');
  });

  it('integrates directly with @clickhouse/client-web createClient instance', async () => {
    const capturedUrls: string[] = [];
    const capturedBodies: string[] = [];

    const mockFetch = mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const body = String(init?.body ?? '');
      capturedUrls.push(url);
      capturedBodies.push(body);

      if (body.startsWith('INSERT') || body.startsWith('ALTER TABLE')) {
        return new Response('', { status: 200 });
      }
      if (body.includes('count()')) {
        return new Response(JSON.stringify({ data: [{ total: 1 }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'X-ClickHouse-Format': 'JSON' },
        });
      }
      return new Response(JSON.stringify({ data: [{ id: '42', status: 'ok' }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'X-ClickHouse-Format': 'JSON' },
      });
    });

    const webClient = createClickHouseClient({
      url: 'http://localhost:8123',
      database: 'telemetry',
      fetch: mockFetch as unknown as typeof fetch,
    });

    const provider = createClickHouseDataProvider(webClient);

    const listRes = await provider.getList({
      resource: 'spans',
      filters: [{ field: 'status', operator: 'eq', value: 'ok' }],
    });

    expect(listRes.total).toBe(1);
    expect(listRes.data).toEqual([{ id: '42', status: 'ok' }]);
    expect(capturedUrls.some((u) => new URL(u).searchParams.get('param_p0') === 'ok')).toBe(true);

    const createRes = await provider.create({
      resource: 'spans',
      variables: { id: '43', status: 'created' },
    });
    expect(createRes.data).toEqual({ id: '43', status: 'created' });
    expect(capturedBodies.some((b) => b.startsWith('INSERT INTO spans (id, status) VALUES ({p0:String}, {p1:String})'))).toBe(true);
  });
});
