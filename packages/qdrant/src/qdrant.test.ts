import { describe, expect, it, mock } from 'bun:test';
import type { CrudOperator, Filter } from '@svadmin/core';
import {
  createQdrantDataProvider,
  createQdrantClient,
  buildQdrantFilter,
  QdrantClient,
  type QdrantClientLike,
  type QdrantFilter,
  type FetchLike,
} from './index.js';

describe('@svadmin/qdrant DataProvider', () => {
  it('translates svadmin filters into Qdrant filter structure', () => {
    const filter = buildQdrantFilter([
      { field: 'category', operator: 'eq', value: 'electronics' },
      { field: 'price', operator: 'gte', value: 100 },
      { field: 'price', operator: 'lt', value: 1000 },
      { field: 'tags', operator: 'in', value: ['gadget', 'wireless'] },
      { field: 'discontinued', operator: 'ne', value: true },
      {
        operator: 'or',
        value: [
          { field: 'vendor', operator: 'eq', value: 'Acme' },
          { field: 'vendor', operator: 'eq', value: 'Apex' },
        ],
      },
    ]);

    expect(filter).toBeDefined();
    expect(filter?.must).toBeDefined();
    expect(filter?.must_not).toBeDefined();
    expect(filter?.should).toBeDefined();

    // Check must match
    expect(filter?.must).toContainEqual({ key: 'category', match: { value: 'electronics' } });
    expect(filter?.must).toContainEqual({ key: 'price', range: { gte: 100 } });
    expect(filter?.must).toContainEqual({ key: 'price', range: { lt: 1000 } });
    expect(filter?.must).toContainEqual({ key: 'tags', match: { any: ['gadget', 'wireless'] } });

    // Check must_not match
    expect(filter?.must_not).toContainEqual({ key: 'discontinued', match: { value: true } });

    // Check should match
    expect(filter?.should?.length).toBeGreaterThan(0);
  });

  it('correctly distinguishes null vs nnull without inverting nnull to is_empty', () => {
    const standaloneNull = buildQdrantFilter([
      { field: 'deleted_at', operator: 'null', value: true },
    ]);
    expect(standaloneNull).toEqual({
      should: [
        { is_null: { key: 'deleted_at' } },
        { is_empty: { key: 'deleted_at' } },
      ],
    });

    const standaloneNotNull = buildQdrantFilter([
      { field: 'published_at', operator: 'nnull', value: true },
    ]);
    expect(standaloneNotNull).toEqual({
      must_not: [
        { is_null: { key: 'published_at' } },
        { is_empty: { key: 'published_at' } },
      ],
    });
    expect(standaloneNotNull?.must).toBeUndefined();

    // 组合场景：null 与 nnull 与其他过滤条件并存时不污染顶层 should
    const combined = buildQdrantFilter([
      { field: 'status', operator: 'eq', value: 'active' },
      { field: 'deleted_at', operator: 'null', value: true },
      { field: 'published_at', operator: 'nnull', value: true },
    ]);
    expect(combined).toEqual({
      must: [
        { key: 'status', match: { value: 'active' } },
        {
          should: [
            { is_null: { key: 'deleted_at' } },
            { is_empty: { key: 'deleted_at' } },
          ],
        },
      ],
      must_not: [
        { is_null: { key: 'published_at' } },
        { is_empty: { key: 'published_at' } },
      ],
    });
  });

  it('supports nin, between, nbetween, contains, startswith, and rejects invalid operators', () => {
    const filter = buildQdrantFilter([
      { field: 'role', operator: 'nin', value: ['banned', 'suspended'] },
      { field: 'price', operator: 'between', value: [50, 500] },
      { field: 'created_at', operator: 'nbetween', value: ['2025-01-01T00:00:00Z', '2025-12-31T23:59:59Z'] },
      { field: 'summary', operator: 'contains', value: 'vector' },
      { field: 'code', operator: 'startswith', value: 'PRD-' },
    ]);

    // 验证返回值可直接赋值给 @qdrant/js-client-rest Schemas['Filter']
    const sdkTypedFilter: QdrantFilter | undefined = filter;
    expect(sdkTypedFilter).toBeDefined();

    expect(filter?.must).toContainEqual({ key: 'price', range: { gte: 50, lte: 500 } });
    expect(filter?.must).toContainEqual({ key: 'summary', match: { text: 'vector' } });
    expect(filter?.must).toContainEqual({ key: 'code', match: { prefix: 'PRD-' } });
    expect(filter?.must_not).toContainEqual({ key: 'role', match: { any: ['banned', 'suspended'] } });
    expect(filter?.must_not).toContainEqual({
      key: 'created_at',
      range: { gte: '2025-01-01T00:00:00Z', lte: '2025-12-31T23:59:59Z' },
    });

    // 非法操作符与畸形入参必须显式报错
    expect(() =>
      buildQdrantFilter([
        { field: 'status', operator: 'unknown_op' as unknown as CrudOperator, value: 'x' },
      ]),
    ).toThrow('Unsupported Qdrant filter operator: unknown_op');

    expect(() =>
      buildQdrantFilter([{ field: 'price', operator: 'between', value: [10] }]),
    ).toThrow('expected a [min, max] tuple of length 2');

    expect(() =>
      buildQdrantFilter([{ field: 'tags', operator: 'nin', value: [] }]),
    ).toThrow('expected a non-empty array');

    expect(() =>
      buildQdrantFilter([{ operator: 'or', value: [] } as unknown as Filter]),
    ).toThrow('expected a non-empty filter group');
  });

  it('integrates with @qdrant/js-client-rest QdrantClient and createQdrantClient', async () => {
    const realClient = createQdrantClient({
      host: 'https://qdrant.example.com',
      apiKey: 'secret-token',
    });
    expect(realClient).toBeInstanceOf(QdrantClient);

    const mockClient: QdrantClientLike = {
      query: mock(async () => ({
        points: [
          { id: 'vec-1', version: 1, score: 0.99, payload: { title: 'SDK Vector Hit' } },
        ],
      })),
      scroll: mock(async () => ({
        points: [{ id: 'vec-2', payload: { title: 'SDK Scroll Point' } }],
        next_page_offset: null,
      })),
      count: mock(async () => ({ count: 7 })),
      retrieve: mock(async () => [{ id: 'vec-1', payload: { title: 'SDK Retrieved' } }]),
      upsert: mock(async () => ({ operation_id: 10, status: 'completed' as const })),
      setPayload: mock(async () => ({ operation_id: 11, status: 'completed' as const })),
      updateVectors: mock(async () => ({ operation_id: 12, status: 'completed' as const })),
      delete: mock(async () => ({ operation_id: 13, status: 'completed' as const })),
    };

    const provider = createQdrantDataProvider({
      host: 'http://localhost:6333',
      client: mockClient,
    });

    const vectorList = await provider.getList({
      resource: 'docs',
      meta: { vector: [0.1, 0.2] },
      filters: [{ field: 'published_at', operator: 'nnull', value: true }],
    });
    expect(vectorList.total).toBe(7);
    expect(vectorList.data[0]?.['title']).toBe('SDK Vector Hit');
    expect(vectorList.data[0]?.['_score']).toBe(0.99);

    const scrollList = await provider.getList({
      resource: 'docs',
    });
    expect(scrollList.data[0]?.['title']).toBe('SDK Scroll Point');

    const one = await provider.getOne({ resource: 'docs', id: 'vec-1' });
    expect(one.data['title']).toBe('SDK Retrieved');

    const created = await provider.create({
      resource: 'docs',
      variables: { id: 'vec-3', vector: [0.5, 0.6], title: 'New Point' },
    });
    expect(created.data['id']).toBe('vec-3');

    const updated = await provider.update({
      resource: 'docs',
      id: 'vec-3',
      variables: { title: 'Updated Point', vector: [0.7, 0.8] },
    });
    expect(updated.data['title']).toBe('Updated Point');

    const deleted = await provider.deleteOne({ resource: 'docs', id: 'vec-3' });
    expect(deleted.data['id']).toBe('vec-3');
  });

  it('performs vector similarity search when meta.vector is provided', async () => {
    let capturedUrl = '';
    let capturedBody: Record<string, unknown> = {};
    let capturedHeaders: Record<string, string> = {};

    const mockFetch: FetchLike = async (input, init) => {
      capturedUrl = String(input);
      capturedHeaders = (init?.headers as Record<string, string>) || {};
      if (capturedUrl.includes('/points/search')) {
        capturedBody = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
        return new Response(
          JSON.stringify({
            result: [
              {
                id: 'p-1',
                score: 0.94,
                payload: { title: 'Smartphone Pro', price: 999 },
              },
              {
                id: 'p-2',
                score: 0.88,
                payload: { title: 'Tablet Air', price: 699 },
              },
            ],
            status: 'ok',
            time: 0.002,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (capturedUrl.includes('/points/count')) {
        return new Response(
          JSON.stringify({
            result: { count: 2 },
            status: 'ok',
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 200 });
    };

    const provider = createQdrantDataProvider({
      host: 'http://localhost:6333',
      apiKey: 'test-qdrant-key',
      collectionMap: {
        products: 'products_v1',
      },
      fetch: mockFetch,
    });

    const result = await provider.getList({
      resource: 'products',
      pagination: { current: 1, pageSize: 10 },
      meta: {
        vector: [0.12, 0.45, 0.78],
      },
      filters: [{ field: 'in_stock', operator: 'eq', value: true }],
    });

    expect(capturedUrl).toContain('/collections/products_v1/points/');
    expect(capturedHeaders['api-key']).toBe('test-qdrant-key');
    expect(capturedBody['vector']).toEqual([0.12, 0.45, 0.78]);
    expect(capturedBody['limit']).toBe(10);
    expect(capturedBody['filter']).toEqual({
      must: [{ key: 'in_stock', match: { value: true } }],
    });

    expect(result.total).toBe(2);
    expect(result.data.length).toBe(2);
    expect(result.data[0]?.['id']).toBe('p-1');
    expect(result.data[0]?.['_score']).toBe(0.94);
    expect(result.data[0]?.['title']).toBe('Smartphone Pro');
  });

  it('scrolls through points when meta.vector is omitted', async () => {
    const capturedUrls: string[] = [];
    let capturedBody: Record<string, unknown> = {};

    const mockFetch: FetchLike = async (input, init) => {
      const url = String(input);
      capturedUrls.push(url);
      if (url.includes('/points/scroll')) {
        capturedBody = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
        return new Response(
          JSON.stringify({
            result: {
              points: [{ id: 'p-100', payload: { name: 'Item 100' } }],
              next_page_offset: 'p-101',
            },
            status: 'ok',
            time: 0.001,
          }),
          { status: 200 },
        );
      }
      if (url.includes('/points/count')) {
        return new Response(JSON.stringify({ result: { count: 1 } }), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    };

    const provider = createQdrantDataProvider({
      host: 'http://localhost:6333',
      fetch: mockFetch,
    });

    const result = await provider.getList({
      resource: 'items',
      pagination: { current: 1, pageSize: 5 },
    });

    expect(capturedUrls.some((u) => u.includes('/collections/items/points/scroll'))).toBe(true);
    expect(capturedBody['limit']).toBe(5);
    expect(result.data.length).toBe(1);
    expect(result.data[0]?.['id']).toBe('p-100');
    expect(result.data[0]?.['name']).toBe('Item 100');
  });

  it('retrieves a single point via getOne', async () => {
    const mockFetch: FetchLike = async (input) => {
      expect(String(input)).toBe('http://localhost:6333/collections/knowledge/points/doc-77');
      return new Response(
        JSON.stringify({
          result: {
            id: 'doc-77',
            payload: { title: 'Qdrant Architecture', views: 1200 },
          },
        }),
        { status: 200 },
      );
    };

    const provider = createQdrantDataProvider({
      host: 'http://localhost:6333',
      fetch: mockFetch,
    });

    const res = await provider.getOne({
      resource: 'knowledge',
      id: 'doc-77',
    });

    expect(res.data['id']).toBe('doc-77');
    expect(res.data['title']).toBe('Qdrant Architecture');
  });

  it('handles create, update and delete operations', async () => {
    let methodCalled = '';
    let urlCalled = '';
    let bodySent: unknown = null;

    const mockFetch: FetchLike = async (input, init) => {
      urlCalled = String(input);
      methodCalled = init?.method ?? 'GET';
      bodySent = init?.body ? JSON.parse(String(init.body)) : null;
      return new Response(JSON.stringify({ status: 'ok', result: { operation_id: 1 } }), { status: 200 });
    };

    const provider = createQdrantDataProvider({
      host: 'http://localhost:6333',
      fetch: mockFetch,
    });

    // 1. Create point
    const createRes = await provider.create({
      resource: 'embeddings',
      variables: {
        id: 'pt-1',
        vector: [0.1, 0.2, 0.3],
        content: 'Vector document',
      },
    });

    expect(methodCalled).toBe('PUT');
    expect(urlCalled).toBe('http://localhost:6333/collections/embeddings/points?wait=true');
    expect(bodySent).toEqual({
      points: [
        {
          id: 'pt-1',
          vector: [0.1, 0.2, 0.3],
          payload: { content: 'Vector document' },
        },
      ],
    });
    expect(createRes.data['id']).toBe('pt-1');

    // 2. Update point payload
    const updateRes = await provider.update({
      resource: 'embeddings',
      id: 'pt-1',
      variables: {
        content: 'Updated document',
      },
    });

    expect(methodCalled).toBe('POST');
    expect(urlCalled).toBe('http://localhost:6333/collections/embeddings/points/payload?wait=true');
    expect(updateRes.data['content']).toBe('Updated document');

    // 3. Delete point
    const deleteRes = await provider.deleteOne({
      resource: 'embeddings',
      id: 'pt-1',
    });

    expect(methodCalled).toBe('POST');
    expect(urlCalled).toBe('http://localhost:6333/collections/embeddings/points/delete?wait=true');
    expect(deleteRes.data['id']).toBe('pt-1');
  });

  it('supports custom queries and returns base API URL', async () => {
    const mockFetch: FetchLike = async (_input, init) => {
      expect(init?.method).toBe('GET');
      return new Response(JSON.stringify({ result: { collections: [] } }), { status: 200 });
    };

    const provider = createQdrantDataProvider({
      host: 'http://localhost:6333',
      fetch: mockFetch,
    });

    expect(provider.custom).toBeDefined();
    const res = await provider.custom?.({
      url: '/collections',
      method: 'get',
    });

    expect(res?.data).toBeDefined();
    expect(provider.getApiUrl?.()).toBe('http://localhost:6333');
  });
});
