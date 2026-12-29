import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { parseInitArguments } from './init-arguments';
import { buildInitWizardQuestions, INIT_LOCALE_CHOICES } from './init-wizard';
import { LOCALE_METADATA } from '../../core/src/locales/meta';
import { parseAddArguments } from './add-command';
import { parseYamlLite } from './yaml-lite';
import { synthesizeFieldValue } from './mock-faker';
import {
  buildSchemaMockStore,
  createMockMiddleware,
  createMockPlugin,
  executeMockGraphql,
  viteMockPlugin,
} from './index';
import { GENERATED_MARKER_END, GENERATED_MARKER_START, generateOpenApiClient } from './openapi-codegen';
import { writeDiffSafeGeneratedFile } from './infer-command';
import { planSwizzle } from './swizzle-command';
import { applyMigrations, planMigrations } from './migrate-command';
import { doctorProjectFiles } from './project-maintenance';

describe('Batch 7 CLI, YAML, OpenAPI DTO/Hooks, Mock, Eject & Migrate', () => {
  test('parses --locale and --registry in init and add commands and builds wizard questions', () => {
    const parsed = parseInitArguments(['my-app', '--locale=ja-JP', '--registry', 'https://registry.example.test']);
    expect(parsed.locale).toBe('ja-JP');
    expect(parsed.registry).toBe('https://registry.example.test');

    const questions = buildInitWizardQuestions({ projectName: 'my-app' }, undefined);
    const names = questions.map((q) => q['name']);
    expect(names).toContain('framework');
    expect(names).toContain('preset');
    expect(names).toContain('locale');
    expect(names).toContain('installDeps');

    // Verify all 17 @svadmin/core locales are exposed in init-wizard
    const allCoreLocales = Object.keys(LOCALE_METADATA);
    expect(allCoreLocales).toHaveLength(17);
    expect(INIT_LOCALE_CHOICES).toHaveLength(17);
    const wizardLocaleCodes = INIT_LOCALE_CHOICES.map((c) => c.value);
    for (const code of allCoreLocales) {
      expect(wizardLocaleCodes).toContain(code);
    }
    const localeQuestion = questions.find((q) => q['name'] === 'locale') as { choices?: Array<{ value: string }> } | undefined;
    expect(localeQuestion?.choices).toHaveLength(17);

    const addArgs = parseAddArguments(['block', 'analytics', '--registry=https://custom.registry.test']);
    expect(addArgs.registry).toBe('https://custom.registry.test');
  });

  test('yaml-lite supports anchors, aliases, merge keys, and folded/literal multiline blocks', () => {
    const doc = parseYamlLite(`
defaults: &base
  timeout: 30
  retries: 2
service:
  <<: *base
  name: billing
  notes: |
    Line one
    Line two
  summary: >-
    Folded
    paragraph
items:
  - *base
`) as Record<string, unknown>;

    const service = doc['service'] as Record<string, unknown>;
    expect(service['timeout']).toBe(30);
    expect(service['retries']).toBe(2);
    expect(service['name']).toBe('billing');
    expect(service['notes']).toBe('Line one\nLine two\n');
    expect(service['summary']).toBe('Folded paragraph');
    const items = doc['items'] as Array<Record<string, unknown>>;
    expect(items[0]?.['retries']).toBe(2);
  });

  test('openapi-codegen emits typed DTOs and @svadmin/core CRUD hooks', () => {
    const code = generateOpenApiClient([
      {
        name: 'orders',
        label: 'Orders',
        primaryKey: 'id',
        fields: [
          { key: 'id', label: 'ID', type: 'text', required: true },
          { key: 'amount', label: 'Amount', type: 'currency', required: true },
          { key: 'status', label: 'Status', type: 'select', options: [{ label: 'Open', value: 'open' }, { label: 'Paid', value: 'paid' }] },
        ],
      },
    ]);

    expect(code).toContain('export interface OrdersDto');
    expect(code).toContain("status?: 'open' | 'paid';");
    expect(code).toContain('export function useOrdersList');
    expect(code).toContain('export function useOrdersCreate');
    expect(code).toContain('createApiClient');
  });

  test('locale-aware mock faker, schema-driven CRUD store, and GraphQL mock resolver', () => {
    const zhName = synthesizeFieldValue({ key: 'owner_name', type: 'text' }, 0, { locale: 'zh-CN' });
    const jaCompany = synthesizeFieldValue({ key: 'company', type: 'text' }, 0, { locale: 'ja-JP' });
    expect(typeof zhName).toBe('string');
    expect(zhName).not.toContain('Avery');
    expect(jaCompany).toContain('株式会社');

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-mock-store-'));
    try {
      const schemaFile = path.join(tmp, 'svadmin.schema.json');
      fs.writeFileSync(schemaFile, JSON.stringify({
        resources: [{ name: 'products', fields: [{ key: 'id', type: 'number' }, { key: 'name', type: 'text' }] }],
      }));
      const store = buildSchemaMockStore(schemaFile, 'zh-CN');
      expect(store.get('products')).toHaveLength(6);

      const listRes = executeMockGraphql(store, { query: 'query { listProducts { id name } }' });
      expect(Array.isArray(listRes.data?.['listProducts'])).toBe(true);

      const createRes = executeMockGraphql(store, {
        query: 'mutation { createProducts { id name } }',
        variables: { name: 'Studio Desk' },
      });
      expect((createRes.data?.['createProducts'] as Record<string, unknown>)['name']).toBe('Studio Desk');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('swizzle --eject resolves full source and migrate codemod transforms deprecated patterns', () => {
    const ejectPlan = planSwizzle({ component: 'AutoTable', eject: true });
    expect(ejectPlan.content.length).toBeGreaterThan(200);
    expect(ejectPlan.sourceFilePath).toBeDefined();

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-migrate-'));
    try {
      const srcDir = path.join(tmp, 'src');
      fs.mkdirSync(srcDir, { recursive: true });
      const sampleFile = path.join(srcDir, 'App.svelte');
      fs.writeFileSync(sampleFile, `<script>
  import { createSvadminTheme, setToastConfig } from 'svadmin/core';
  import { AutoTable } from 'svadmin/ui';
  import { AreaChart } from 'svadmin/charts';
</script>
<AutoTable getRowKey="id" />`);

      const plan = planMigrations(tmp);
      expect(plan.matches).toHaveLength(1);
      expect(plan.matches[0]?.ruleIds).toContain('theme-register');
      expect(plan.matches[0]?.ruleIds).toContain('table-primary-key');
      expect(plan.matches[0]?.ruleIds).toContain('core-package-scope');
      expect(plan.matches[0]?.ruleIds).toContain('ui-package-scope');
      expect(plan.matches[0]?.ruleIds).toContain('charts-package-scope');
      expect(plan.matches[0]?.ruleIds).toContain('toast-configure');

      const written = applyMigrations(plan);
      expect(written).toHaveLength(1);
      const updated = fs.readFileSync(sampleFile, 'utf8');
      expect(updated).toContain('registerColorTheme');
      expect(updated).toContain('configureToast');
      expect(updated).toContain("@svadmin/core'");
      expect(updated).toContain("@svadmin/ui'");
      expect(updated).toContain("@svadmin/charts'");
      expect(updated).toContain('primaryKey="id"');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('viteMockPlugin supports seed, delay, errorStatus/errorRate, cursor/page pagination, search, JWT/cookie auth, and GraphQL', async () => {
    expect(viteMockPlugin).toBe(createMockPlugin);
    const middleware = createMockMiddleware({
      seed: 42,
      delay: 1,
      errorStatus: 503,
      auth: { required: true, token: 'secret-jwt', cookieName: 'sid' },
      resources: [
        {
          name: 'items',
          rows: [
            { id: 1, name: 'Alpha Widget', status: 'active' },
            { id: 2, name: 'Beta Gadget', status: 'draft' },
            { id: 3, name: 'Alpha Pro', status: 'active' },
          ],
        },
      ],
    });

    const invoke = async (urlPath: string, headers: Record<string, string> = {}, method = 'GET', body?: unknown) => {
      const server = http.createServer((req, res) => {
        void middleware(req, res, () => {
          res.statusCode = 404;
          res.end('not found');
        });
      });
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      try {
        const res = await fetch(`http://127.0.0.1:${port}${urlPath}`, {
          method,
          headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
          ...(body ? { body: JSON.stringify(body) } : {}),
        });
        return { status: res.status, headers: res.headers, json: await res.json() as Record<string, unknown> };
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    };

    // Unauthenticated request returns 401
    const unauth = await invoke('/api/items');
    expect(unauth.status).toBe(401);

    // Bearer JWT + search + page pagination
    const page1 = await invoke('/api/items?q=alpha&page=1&pageSize=1', { Authorization: 'Bearer secret-jwt' });
    expect(page1.status).toBe(200);
    expect(page1.json['total']).toBe(2);
    expect(page1.json['data']).toHaveLength(1);
    expect(page1.headers.get('X-Total-Count')).toBe('2');

    // Cookie auth + cursor pagination
    const cursor1 = await invoke('/api/items?cursor=&limit=2', { Cookie: 'sid=secret-jwt' });
    expect(cursor1.status).toBe(200);
    expect(cursor1.json['hasMore']).toBe(true);
    expect(cursor1.json['nextCursor']).toBe('2');

    // Simulated error status override
    const errRes = await invoke('/api/items?__status=429', { Authorization: 'Bearer secret-jwt' });
    expect(errRes.status).toBe(429);

    // GraphQL query with search variable
    const gqlRes = await invoke(
      '/graphql',
      { Authorization: 'Bearer secret-jwt' },
      'POST',
      { query: 'query { listItems { id name } }', variables: { q: 'gadget' } },
    );
    expect(gqlRes.status).toBe(200);
    const gqlData = gqlRes.json['data'] as Record<string, Array<Record<string, unknown>>>;
    expect(gqlData['listItems']).toHaveLength(1);
    expect(gqlData['listItems']?.[0]?.['name']).toBe('Beta Gadget');
  });

  test('openapi-codegen emits pagination/upload helpers, diff-safe markers preserve manual code, and doctorProjectFiles checks SvelteKit', () => {
    const code = generateOpenApiClient([
      {
        name: 'documents',
        label: 'Documents',
        primaryKey: 'id',
        fields: [
          { key: 'id', label: 'ID', type: 'text', required: true },
          { key: 'file', label: 'File', type: 'file', required: true },
        ],
        meta: {
          openapi: {
            pagination: { listKey: 'items', totalKey: 'total' },
            hasMultipartUpload: true,
            parameters: {
              query: [{ name: 'folder', in: 'query', required: false, fieldType: 'text', tsType: 'string' }],
            },
            operations: [
              { path: '/v1/documents', method: 'GET', parameters: [], hasMultipartUpload: false, multipartFields: [] },
              { path: '/v1/documents/{docId}', method: 'PUT', parameters: [], hasMultipartUpload: false, multipartFields: [] },
            ],
          },
        },
      },
    ]);

    expect(code).toContain(GENERATED_MARKER_START);
    expect(code).toContain(GENERATED_MARKER_END);
    expect(code).toContain('export interface DocumentsListParams');
    expect(code).toContain('export interface DocumentsListResponse');
    expect(code).toContain("client.put<DocumentsDto>");
    expect(code).toContain("client.upload<DocumentsDto>('/v1/documents'");

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-diffsafe-'));
    try {
      const clientFile = path.join(tmp, 'api-client.ts');
      fs.writeFileSync(clientFile, `// Manual header\n${GENERATED_MARKER_START}\nold()\n${GENERATED_MARKER_END}\nexport const customHelper = 1;\n`);
      const changed = writeDiffSafeGeneratedFile(clientFile, code);
      expect(changed).toBe(true);
      const merged = fs.readFileSync(clientFile, 'utf8');
      expect(merged).toContain('// Manual header');
      expect(merged).toContain('export const customHelper = 1;');
      expect(merged).toContain('export interface DocumentsListResponse');
      expect(writeDiffSafeGeneratedFile(clientFile, code)).toBe(false);

      fs.writeFileSync(path.join(tmp, 'svelte.config.js'), 'export default {};');
      const warnings = doctorProjectFiles(tmp);
      expect(warnings.some((w) => w.includes('src/routes/+layout.svelte'))).toBe(true);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
