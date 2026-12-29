import { describe, it, expect, mock } from 'bun:test';
import type { CrudOperator, Filter } from '@svadmin/core';
import {
  createPostgrestDataProvider,
  createPostgrestClient,
  mapOperatorToPostgrest,
  buildPostgrestFilterQuery,
} from './index.js';

describe('@svadmin/postgrest', () => {
  it('maps SvAdmin operators to PostgREST syntax correctly', () => {
    expect(mapOperatorToPostgrest('eq')).toBe('eq');
    expect(mapOperatorToPostgrest('ne')).toBe('neq');
    expect(mapOperatorToPostgrest('gt')).toBe('gt');
    expect(mapOperatorToPostgrest('gte')).toBe('gte');
    expect(mapOperatorToPostgrest('lt')).toBe('lt');
    expect(mapOperatorToPostgrest('lte')).toBe('lte');
    expect(mapOperatorToPostgrest('in')).toBe('in');
    expect(mapOperatorToPostgrest('nin')).toBe('not.in');
    expect(mapOperatorToPostgrest('contains')).toBe('cs');
    expect(mapOperatorToPostgrest('null')).toBe('is.null');
    expect(mapOperatorToPostgrest('nnull')).toBe('not.is.null');
  });

  it('builds query parameters from filter structures', () => {
    const params = buildPostgrestFilterQuery([
      { field: 'status', operator: 'eq', value: 'active' },
      { field: 'category', operator: 'in', value: ['tech', 'news'] },
      { field: 'deleted_at', operator: 'null', value: true },
      { field: 'name', operator: 'contains', value: 'admin' },
    ]);

    expect(params.get('status')).toBe('eq.active');
    expect(params.get('category')).toBe('in.(tech,news)');
    expect(params.get('deleted_at')).toBe('is.null');
    expect(params.get('name')).toBe('ilike.*admin*');
  });

  it('double-quotes and escapes commas, quotes, parens, backslashes, and whitespace in in, nin, and or/and filters', () => {
    const params = buildPostgrestFilterQuery([
      {
        field: 'tag',
        operator: 'in',
        value: ['a,b', 'c"d', 'plain'],
      },
      {
        field: 'role',
        operator: 'nin',
        value: ['guest(temp)', 'ops\\root', 'team lead', ''],
      },
      {
        operator: 'or',
        value: [
          { field: 'title', operator: 'eq', value: 'hello,id.eq.1' },
          { field: 'note', operator: 'eq', value: 'quote"and(paren)' },
          {
            operator: 'and',
            value: [
              { field: 'category', operator: 'in', value: ['x,y', 'z"w'] },
              { field: 'archived_at', operator: 'null', value: true },
            ],
          },
        ],
      },
    ]);

    expect(params.get('tag')).toBe('in.("a,b","c\\"d",plain)');
    expect(params.get('role')).toBe('not.in.("guest(temp)","ops\\\\root","team lead","")');
    expect(params.get('or')).toBe(
      '(title.eq."hello,id.eq.1",note.eq."quote\\"and(paren)",and(category.in.("x,y","z\\"w"),archived_at.is.null))',
    );
  });

  it('supports between, nbetween, nnull, and escaped pattern operators', () => {
    const params = buildPostgrestFilterQuery([
      { field: 'price', operator: 'between', value: [10, 250] },
      { field: 'score', operator: 'nbetween', value: [0, 5] },
      { field: 'published_at', operator: 'nnull', value: true },
      { field: 'bio', operator: 'ncontains', value: '50%_off\\deal' },
      { field: 'slug', operator: 'startswith', value: 'post_1%' },
      { field: 'code', operator: 'endswiths', value: '_v2' },
    ]);

    expect(params.get('and')).toBe('(price.gte.10,price.lte.250)');
    expect(params.get('or')).toBe('(score.lt.0,score.gt.5)');
    expect(params.get('published_at')).toBe('not.is.null');
    expect(params.get('bio')).toBe('not.ilike.*50\\%\\_off\\\\deal*');
    expect(params.get('slug')).toBe('ilike.post\\_1\\%*');
    expect(params.get('code')).toBe('like.*\\_v2');
  });

  it('throws descriptive errors for unsupported or malformed operators instead of falling back to eq', () => {
    expect(() => mapOperatorToPostgrest('unknown_op' as unknown as CrudOperator)).toThrow(
      'Unsupported PostgREST filter operator: unknown_op',
    );

    expect(() =>
      buildPostgrestFilterQuery([
        { field: 'status', operator: 'bogus' as unknown as CrudOperator, value: 'x' },
      ]),
    ).toThrow('Unsupported PostgREST filter operator: bogus');

    // between 长度不合法时拒绝静默降级为 eq
    expect(() =>
      buildPostgrestFilterQuery([{ field: 'price', operator: 'between', value: [10] }]),
    ).toThrow('expected a [min, max] tuple of length 2');

    expect(() =>
      buildPostgrestFilterQuery([{ field: 'price', operator: 'nbetween', value: '10,20' }]),
    ).toThrow('expected a [min, max] tuple of length 2');

    // in / nin 非数组入参拒绝执行
    expect(() =>
      buildPostgrestFilterQuery([{ field: 'tag', operator: 'in', value: 'not-an-array' }]),
    ).toThrow('expected an array');

    // 空逻辑分组或非法字段名拒绝执行
    expect(() =>
      buildPostgrestFilterQuery([{ operator: 'or', value: [] } as unknown as Filter]),
    ).toThrow('expected a non-empty filter group');

    expect(() =>
      buildPostgrestFilterQuery([
        { field: 'status=eq.1&admin', operator: 'eq', value: 'active' },
      ]),
    ).toThrow('Invalid PostgREST column identifier');
  });

  it('executes getList with Range pagination and exact count header', async () => {
    let capturedUrl = '';
    let capturedHeaders: HeadersInit | undefined;

    const mockFetch = mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedHeaders = init?.headers;

      return new Response(JSON.stringify([{ id: 1, title: 'Item 1' }]), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Content-Range': '0-9/42',
        },
      });
    });

    const dataProvider = createPostgrestDataProvider({
      apiUrl: 'https://api.example.com',
      fetch: mockFetch,
    });

    const result = await dataProvider.getList({
      resource: 'posts',
      pagination: { current: 1, pageSize: 10 },
      sorters: [{ field: 'created_at', order: 'desc' }],
    });

    expect(capturedUrl).toContain('https://api.example.com/posts');
    expect(capturedUrl).toContain('order=created_at.desc');
    expect(capturedUrl).toContain('select=*');
    const headers = capturedHeaders as Record<string, string>;
    expect(headers['Range']).toBe('0-9');
    expect(headers['Prefer']).toBe('count=exact');

    expect(result.data).toHaveLength(1);
    expect(result.total).toBe(42);
  });

  it('does not request an exact count for unpaginated lists', async () => {
    let capturedHeaders: HeadersInit | undefined;
    const mockFetch = mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
      capturedHeaders = init?.headers;
      return new Response(JSON.stringify([{ id: 1 }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const dataProvider = createPostgrestDataProvider({
      apiUrl: 'https://api.example.com',
      fetch: mockFetch,
    });

    await dataProvider.getList({
      resource: 'posts',
      pagination: { mode: 'off' },
    });

    const headers = capturedHeaders as Record<string, string>;
    expect(headers['Prefer']).toBeUndefined();
    expect(headers['Range']).toBeUndefined();
  });

  it('does not send a sentinel range for client-side or disabled pagination', async () => {
    const captured: Array<Record<string, string>> = [];
    const mockFetch = mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
      captured.push((init?.headers ?? {}) as Record<string, string>);
      return new Response(JSON.stringify([{ id: 1 }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const dataProvider = createPostgrestDataProvider({
      apiUrl: 'https://api.example.com',
      fetch: mockFetch,
    });

    await dataProvider.getList({
      resource: 'posts',
      pagination: { current: 1, pageSize: 999999, mode: 'client' },
    });
    await dataProvider.getList({
      resource: 'posts',
      pagination: { current: 1, pageSize: 999999, mode: 'off' },
    });

    expect(captured).toHaveLength(2);
    for (const headers of captured) {
      expect(headers['Range']).toBeUndefined();
      expect(headers['Prefer']).toBeUndefined();
    }
  });

  it('allows a list to select a cheaper PostgREST count strategy', async () => {
    let capturedHeaders: HeadersInit | undefined;
    const mockFetch = mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
      capturedHeaders = init?.headers;
      return new Response(JSON.stringify([{ id: 1 }]), { status: 200 });
    });

    const dataProvider = createPostgrestDataProvider({
      apiUrl: 'https://api.example.com',
      fetch: mockFetch,
    });

    await dataProvider.getList({
      resource: 'posts',
      pagination: { current: 1, pageSize: 10 },
      meta: { count: 'planned' },
    });

    expect((capturedHeaders as Record<string, string>)['Prefer']).toBe('count=planned');
  });

  it('retrieves a single object using application/vnd.pgrst.object+json', async () => {
    let capturedHeaders: HeadersInit | undefined;

    const mockFetch = mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
      capturedHeaders = init?.headers;
      return new Response(JSON.stringify({ id: 101, title: 'Deep Post' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const dataProvider = createPostgrestDataProvider({
      apiUrl: 'https://api.example.com',
      fetch: mockFetch,
    });

    const result = await dataProvider.getOne({
      resource: 'posts',
      id: 101,
    });

    const headers = capturedHeaders as Record<string, string>;
    expect(headers['Accept']).toBe('application/vnd.pgrst.object+json');
    expect(result.data).toEqual({ id: 101, title: 'Deep Post' });
  });

  it('creates and updates entities requesting representation returns', async () => {
    const mockFetch = mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return new Response(JSON.stringify({ id: 200, ...body }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const dataProvider = createPostgrestDataProvider({
      apiUrl: 'https://api.example.com',
      fetch: mockFetch,
    });

    const createResult = await dataProvider.create({
      resource: 'posts',
      variables: { title: 'Created Post' },
    });
    expect(createResult.data).toEqual({ id: 200, title: 'Created Post' });

    const updateResult = await dataProvider.update({
      resource: 'posts',
      id: 200,
      variables: { title: 'Updated Post' },
    });
    expect(updateResult.data).toEqual({ id: 200, title: 'Updated Post' });
  });

  it('deletes an entity and returns result', async () => {
    const mockFetch = mock(async () => {
      return new Response(JSON.stringify({ id: 300 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const dataProvider = createPostgrestDataProvider({
      apiUrl: 'https://api.example.com',
      fetch: mockFetch,
    });

    const result = await dataProvider.deleteOne({
      resource: 'posts',
      id: 300,
    });

    expect(result.data).toEqual({ id: 300 });
  });

  it('supports custom stored procedure (RPC) calls and PostgrestClient creation', async () => {
    let capturedMethod = '';
    let capturedBody = '';
    let capturedAuth = '';

    const mockFetch = mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
      capturedMethod = init?.method ?? '';
      capturedBody = String(init?.body);
      const h = (init?.headers ?? {}) as Record<string, string>;
      capturedAuth = h['Authorization'] ?? '';
      return new Response(JSON.stringify({ success: true, count: 5 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const options = {
      apiUrl: 'https://api.example.com',
      headers: async () => ({ Authorization: 'Bearer test-jwt' }),
      fetch: mockFetch,
    };

    const dataProvider = createPostgrestDataProvider(options);

    expect(dataProvider.custom).toBeDefined();
    if (!dataProvider.custom) {
      throw new Error('custom method must be defined');
    }
    const result = await dataProvider.custom({
      url: '/rpc/bulk_archive',
      method: 'post',
      payload: { ids: [1, 2, 3] },
    });

    expect(capturedMethod).toBe('POST');
    expect(capturedBody).toContain('ids');
    expect(capturedAuth).toBe('Bearer test-jwt');
    expect(result.data).toEqual({ success: true, count: 5 });
    expect(dataProvider.getApiUrl()).toBe('https://api.example.com');

    // 验证导出的 @supabase/postgrest-js PostgrestClient 实例也能通过动态头与自定义 fetch 正常请求
    const pgClient = createPostgrestClient(options);
    const rpcRes = await pgClient.from('posts').select('id').eq('id', 1);
    expect(rpcRes.error).toBeNull();
    expect(capturedAuth).toBe('Bearer test-jwt');
  });
});
