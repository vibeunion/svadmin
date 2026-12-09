import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { ResourceDefinition } from '@svadmin/core';
import { inferFromOpenAPI } from '@svadmin/core/inferencer';
import { INIT_PRESETS, parseInitArguments } from './init-arguments';
import { buildInitWizardQuestions } from './init-wizard';
import { buildSchemaSeedJson } from './openapi-codegen';
import { buildSvelteKitScaffoldFiles } from './sveltekit-scaffold';
import {
  createMockMiddleware,
  createMockPlugin,
  executeMockGraphql,
  type ViteMockDevServerLike,
} from './vite-mock-plugin';

describe('Wave R8-5 CLI wizard, OpenAPI schema seed, Vite mock plugin & SvelteKit scaffold', () => {
  test('init-wizard includes minimal/lite presets, conditional ssr prompt, fromOpenApi, and validator choices', () => {
    const parsed = parseInitArguments(['demo-app', '--validator=zod']);
    expect(parsed.validator).toBe('zod');
    expect(() => parseInitArguments(['--validator', 'joi'])).toThrow(/Unknown validator/);

    const questions = buildInitWizardQuestions({ projectName: 'my-app' }, undefined);
    const byName = new Map(questions.map((q) => [String(q['name']), q]));

    const presetQ = byName.get('preset') as { choices?: Array<{ value: string }> } | undefined;
    const presetValues = presetQ?.choices?.map((c) => c.value) ?? [];
    expect(presetValues).toContain('minimal');
    expect(presetValues).toContain('lite');
    expect(INIT_PRESETS.minimal).toEqual({ dataProvider: 'none', authProvider: 'none' });
    expect(INIT_PRESETS.lite).toEqual({ dataProvider: 'simple-rest', authProvider: 'none' });

    const ssrQ = byName.get('ssr') as { type?: (prev: unknown, vals: Record<string, unknown>) => unknown } | undefined;
    expect(ssrQ).toBeDefined();
    expect(ssrQ?.type?.(undefined, { framework: 'sveltekit' })).toBe('confirm');
    expect(ssrQ?.type?.(undefined, { framework: 'vite' })).toBeNull();

    const openApiQ = byName.get('fromOpenApi');
    expect(openApiQ).toBeDefined();

    const validatorQ = byName.get('validator') as {
      type?: (prev: unknown, vals: Record<string, unknown>) => unknown;
      choices?: Array<{ value: string }>;
    } | undefined;
    expect(validatorQ).toBeDefined();
    expect(validatorQ?.type?.(undefined, { fromOpenApi: '' })).toBeNull();
    expect(validatorQ?.type?.(undefined, { fromOpenApi: './openapi.yaml' })).toBe('select');
    expect(validatorQ?.choices?.map((c) => c.value)).toEqual(['typebox', 'zod']);
  });

  test('buildSchemaSeedJson preserves enum, required, minimum/maximum, pattern, example, and nested object fields', () => {
    const spec = {
      openapi: '3.1.0',
      info: { title: 'Catalog', version: '1.0.0' },
      paths: {
        '/products': { get: { responses: { '200': { content: { 'application/json': { schema: { $ref: '#/components/schemas/Product' } } } } } } },
      },
      components: {
        schemas: {
          Product: {
            type: 'object',
            required: ['id', 'sku', 'price'],
            properties: {
              id: { type: 'integer', minimum: 1 },
              sku: { type: 'string', pattern: '^[A-Z]{3}-[0-9]{4}$', example: 'SKU-1024' },
              price: { type: 'number', minimum: 0, maximum: 100000, example: 99.5 },
              tier: { type: 'string', enum: ['free', 'pro', 'enterprise'], example: 'pro' },
              dimensions: {
                type: 'object',
                required: ['weightKg'],
                properties: {
                  weightKg: { type: 'number', minimum: 0.1, maximum: 500, example: 1.2 },
                  unit: { type: 'string', enum: ['metric', 'imperial'] },
                },
              },
            },
          },
        },
      },
    };

    const resources = inferFromOpenAPI(spec);
    const seed = JSON.parse(buildSchemaSeedJson(resources, spec)) as {
      resources: Array<{
        name: string;
        fields: Array<{
          key: string;
          required?: boolean;
          enum?: unknown[];
          minimum?: number;
          maximum?: number;
          pattern?: string;
          example?: unknown;
          fields?: Array<{ key: string; required?: boolean; enum?: unknown[]; minimum?: number; maximum?: number; example?: unknown }>;
        }>;
      }>;
    };

    const product = seed.resources.find((r) => r.name === 'products');
    expect(product).toBeDefined();
    const sku = product?.fields.find((f) => f.key === 'sku');
    expect(sku?.required).toBe(true);
    expect(sku?.pattern).toBe('^[A-Z]{3}-[0-9]{4}$');
    expect(sku?.example).toBe('SKU-1024');

    const price = product?.fields.find((f) => f.key === 'price');
    expect(price?.required).toBe(true);
    expect(price?.minimum).toBe(0);
    expect(price?.maximum).toBe(100000);
    expect(price?.example).toBe(99.5);

    const tier = product?.fields.find((f) => f.key === 'tier');
    expect(tier?.enum).toEqual(['free', 'pro', 'enterprise']);
    expect(tier?.example).toBe('pro');

    const dimensions = product?.fields.find((f) => f.key === 'dimensions');
    expect(dimensions?.fields).toBeDefined();
    const weight = dimensions?.fields?.find((f) => f.key === 'weightKg');
    expect(weight?.required).toBe(true);
    expect(weight?.minimum).toBe(0.1);
    expect(weight?.maximum).toBe(500);
    expect(weight?.example).toBe(1.2);
    const unit = dimensions?.fields?.find((f) => f.key === 'unit');
    expect(unit?.enum).toEqual(['metric', 'imperial']);

    // Also preserves direct FieldDefinition attributes when no spec is passed
    const manualRes: ResourceDefinition = {
      name: 'tickets',
      label: 'Tickets',
      fields: [
        { key: 'priority', label: 'Priority', type: 'number', required: true, min: 1, max: 5 },
        {
          key: 'tags',
          label: 'Tags',
          type: 'select',
          options: [{ label: 'Bug', value: 'bug' }, { label: 'Feature', value: 'feature' }],
        },
      ],
    };
    const manualSeed = JSON.parse(buildSchemaSeedJson([manualRes])) as typeof seed;
    const prio = manualSeed.resources[0]?.fields.find((f) => f.key === 'priority');
    expect(prio?.required).toBe(true);
    expect(prio?.minimum).toBe(1);
    expect(prio?.maximum).toBe(5);
    expect(manualSeed.resources[0]?.fields.find((f) => f.key === 'tags')?.enum).toEqual(['bug', 'feature']);
  });

  test('viteMockPlugin supports nested REST routes, Math.max + 1 ID generation, and custom svadmin:mock-updated HMR event', async () => {
    const middleware = createMockMiddleware({
      resources: [
        {
          name: 'posts',
          rows: [
            { id: 1, title: 'First Post' },
            { id: 5, title: 'Fifth Post' },
          ],
        },
        {
          name: 'comments',
          rows: [
            { id: 10, postId: 1, body: 'Hello 1' },
            { id: 12, postId: 5, body: 'Hello 5' },
          ],
        },
      ],
    });

    const invoke = async (urlPath: string, method = 'GET', body?: unknown) => {
      const server = http.createServer((req, res) => {
        void middleware(req, res, () => {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: 'Not found' }));
        });
      });
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const port = (server.address() as { port: number }).port;
      try {
        const res = await fetch(`http://127.0.0.1:${port}${urlPath}`, {
          method,
          headers: body ? { 'Content-Type': 'application/json' } : {},
          ...(body ? { body: JSON.stringify(body) } : {}),
        });
        return { status: res.status, json: (await res.json()) as Record<string, unknown> };
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    };

    // Collision-free Math.max(...) + 1 ID generation after delete
    await invoke('/api/posts/1', 'DELETE');
    const createdPost = await invoke('/api/posts', 'POST', { title: 'Sixth Post' });
    expect(createdPost.status).toBe(201);
    expect(createdPost.json['id']).toBe(6);

    // Nested REST GET /api/:parent/:parentId/:child
    const listComments = await invoke('/api/posts/5/comments');
    expect(listComments.status).toBe(200);
    expect(listComments.json['total']).toBe(1);
    expect((listComments.json['data'] as Array<Record<string, unknown>>)[0]?.['body']).toBe('Hello 5');

    // Missing parent returns 404
    const missingParent = await invoke('/api/posts/999/comments');
    expect(missingParent.status).toBe(404);

    // Nested REST POST attaches FK and uses Math.max + 1
    const createdComment = await invoke('/api/posts/5/comments', 'POST', { body: 'Second on 5' });
    expect(createdComment.status).toBe(201);
    expect(createdComment.json['id']).toBe(13);
    expect(createdComment.json['postId']).toBe(5);

    // Nested REST PATCH and DELETE
    const patchedComment = await invoke('/api/posts/5/comments/13', 'PATCH', { body: 'Edited on 5' });
    expect(patchedComment.status).toBe(200);
    expect(patchedComment.json['body']).toBe('Edited on 5');

    const deletedComment = await invoke('/api/posts/5/comments/13', 'DELETE');
    expect(deletedComment.status).toBe(200);

    // GraphQL create also uses Math.max + 1
    const store = new Map<string, Array<Record<string, unknown>>>([
      ['items', [{ id: 1 }, { id: 9 }]],
    ]);
    const gqlCreate = executeMockGraphql(store, {
      query: 'mutation { createItems { id name } }',
      variables: { name: 'Next' },
    });
    expect((gqlCreate.data?.['createItems'] as Record<string, unknown>)['id']).toBe(10);

    // Custom HMR event emitted instead of full-reload
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-mock-custom-hmr-'));
    const schemaPath = path.join(tmp, 'svadmin.schema.json');
    const mockDir = path.join(tmp, 'mock');
    fs.mkdirSync(mockDir, { recursive: true });
    fs.writeFileSync(schemaPath, JSON.stringify({ resources: [{ name: 'notes', fields: [{ key: 'title', type: 'text' }] }] }));

    const sentPayloads: Array<{ type: string; event?: string; data?: unknown }> = [];
    const fakeServer: ViteMockDevServerLike = {
      middlewares: { use: () => {} },
      ws: {
        send: (payload) => {
          sentPayloads.push(payload);
        },
      },
    };
    try {
      const plugin = createMockPlugin({ schemaPath, mockDir });
      plugin.configureServer(fakeServer);
      plugin.handleHotUpdate({ file: schemaPath, server: fakeServer });
      expect(sentPayloads).toHaveLength(1);
      expect(sentPayloads[0]).toMatchObject({
        type: 'custom',
        event: 'svadmin:mock-updated',
      });
      expect(sentPayloads.some((p) => p.type === 'full-reload')).toBe(false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('SvelteKit scaffold stores translations at top level and passes SSR state cleanly without $effect singletons', () => {
    const files = buildSvelteKitScaffoldFiles('clean-kit', { ssr: true });
    const byPath = new Map(files.map((f) => [f.path, f.content]));

    const layoutServer = byPath.get('src/routes/+layout.server.ts') ?? '';
    expect(layoutServer).toContain('dehydrateAdminState({\n    locale,\n    theme,\n    colorScheme,\n    translations,');
    expect(layoutServer).not.toContain('meta: { translations }');

    const createSvelte = byPath.get('src/routes/resources/[resource]/create/+page.svelte') ?? '';
    expect(createSvelte).toContain('value instanceof Blob');
    expect(createSvelte).toContain('syncDraftToFormData');
  });
});
