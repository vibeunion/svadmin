import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { ResourceDefinition } from '@svadmin/core';
import {
  createMockPlugin,
  invalidateMockCache,
  loadCustomMockRoutes,
  type ViteMockDevServerLike,
} from './vite-mock-plugin';
import { formatPropertyKey, generateOpenApiClient } from './openapi-codegen';
import { parseInferArguments, planGeneratedFiles } from './infer-command';
import { planMigrations } from './migrate-command';
import { doctorProjectFiles, runDoctorDiagnostics } from './project-maintenance';
import { createProjectPackageJson, loadScaffoldManifest } from './project-manifest';

const scaffold = loadScaffoldManifest(path.resolve(import.meta.dir, '..', 'scaffold-manifest.json'));

describe('Wave R4-5B CLI, OpenAPI codegen, Vite mock HMR, migrate & doctor', () => {
  test('openapi-codegen emits valid @svadmin/core hooks, { current, pageSize } pagination, quoted keys, Zod/TypeBox validators, DataProvider & custom endpoints', () => {
    expect(formatPropertyKey('first-name')).toBe("'first-name'");
    expect(formatPropertyKey('@id')).toBe("'@id'");
    expect(formatPropertyKey('userId')).toBe('userId');

    const resources: ResourceDefinition[] = [
      {
        name: 'orders',
        label: 'Orders',
        primaryKey: 'id',
        fields: [
          { key: 'id', label: 'ID', type: 'number', required: true },
          { key: 'first-name', label: 'First Name', type: 'text', required: true },
          { key: '@id', label: 'External ID', type: 'text', required: false },
          { key: 'status', label: 'Status', type: 'select', options: [{ label: 'Open', value: 'open' }, { label: 'Paid', value: 'paid' }] },
        ],
        meta: {
          openapi: {
            pagination: { listKey: 'items', totalKey: 'total' },
            operations: [
              { path: '/v1/orders', method: 'GET', parameters: [], hasMultipartUpload: false, multipartFields: [] },
              { path: '/v1/orders/{id}', method: 'PATCH', parameters: [], hasMultipartUpload: false, multipartFields: [] },
              {
                path: '/v1/orders/{id}/cancel',
                method: 'POST',
                operationId: 'cancelOrder',
                parameters: [
                  { name: 'id', in: 'path', required: true, fieldType: 'number', tsType: 'number' },
                  { name: 'dry-run', in: 'query', required: false, fieldType: 'boolean', tsType: 'boolean' },
                ],
                hasMultipartUpload: false,
                multipartFields: [],
              },
            ],
          },
        },
      },
    ];

    const typeboxCode = generateOpenApiClient(resources, { validator: 'typebox' });
    expect(typeboxCode).toContain("import { Type, type Static } from 'typebox';");
    expect(typeboxCode).toContain("defineResource('orders'");
    expect(typeboxCode).toContain("'first-name': string;");
    expect(typeboxCode).toContain("'@id'?: string;");
    expect(typeboxCode).toContain("pagination?: { current?: number; pageSize?: number; mode?: Pagination['mode']; cursor?: string | null };");
    expect(typeboxCode).not.toContain('perPage');
    expect(typeboxCode).toContain('return useList({ resource: ordersResource, ...params });');
    expect(typeboxCode).toContain('export function useOrdersOne(id: number');
    expect(typeboxCode).toContain('return useOne({ resource: ordersResource, id, ...options });');
    expect(typeboxCode).toContain('return useCreate({ resource: ordersResource, ...options });');
    expect(typeboxCode).toContain('return useUpdate({ resource: ordersResource, id, ...options });');
    expect(typeboxCode).toContain('return useDelete({ resource: ordersResource, id, ...options });');
    expect(typeboxCode).toContain('export function createOpenApiDataProvider');
    expect(typeboxCode).toContain('cancelOrder:');
    expect(typeboxCode).toContain("'dry-run'?: boolean");

    const zodCode = generateOpenApiClient(resources, { validator: 'zod' });
    expect(zodCode).toContain("import { z } from 'zod';");
    expect(zodCode).toContain('export const OrdersSchema = z.object({');
    expect(zodCode).toContain("'first-name': z.string(),");
    expect(zodCode).toContain("'@id': z.string().optional(),");

    const parsedInfer = parseInferArguments(['--validator=zod', '--file', 'spec.json']);
    expect(parsedInfer.validator).toBe('zod');
    const planned = planGeneratedFiles(resources, new Map(), 'all', { sourceType: 'openapi', validator: 'zod' });
    const apiClientFile = planned.find((f) => f.relativePath === 'api-client.ts');
    expect(apiClientFile?.content).toContain("import { z } from 'zod';");
  });

  test('viteMockPlugin watches schema/mock recursively, reloads updates, and cleans up unlinked mock files/dirs', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-mock-hmr-'));
    const mockDir = path.join(tmp, 'mock');
    const nestedDir = path.join(mockDir, 'nested');
    const schemaPath = path.join(tmp, 'svadmin.schema.json');
    fs.mkdirSync(nestedDir, { recursive: true });
    fs.writeFileSync(
      path.join(nestedDir, 'ping.mjs'),
      "export default { 'GET /api/ping': { version: 1 } };\n",
    );
    fs.writeFileSync(
      schemaPath,
      JSON.stringify({ resources: [{ name: 'widgets', fields: [{ key: 'title', type: 'text' }] }] }),
    );

    try {
      invalidateMockCache();
      const initialRoutes = await loadCustomMockRoutes(mockDir);
      expect(initialRoutes.some((r) => r.pathname === '/api/ping')).toBe(true);

      const listeners = new Map<string, Array<(filePath: string) => void>>();
      let middlewareFn: ((req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => void) | undefined;
      let reloadCount = 0;

      const fakeServer: ViteMockDevServerLike = {
        middlewares: {
          use: (fn) => {
            middlewareFn = fn;
          },
        },
        watcher: {
          on: (event, cb) => {
            const list = listeners.get(event) ?? [];
            list.push(cb);
            listeners.set(event, list);
          },
        },
        ws: {
          send: () => {
            reloadCount++;
          },
        },
      };

      const plugin = createMockPlugin({ schemaPath, mockDir });
      plugin.configureServer(fakeServer);
      expect(middlewareFn).toBeDefined();

      const httpServer = http.createServer((req, res) => {
        middlewareFn?.(req, res, () => {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: 'Not found' }));
        });
      });
      await new Promise<void>((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
      const port = (httpServer.address() as { port: number }).port;

      try {
        const res1 = await fetch(`http://127.0.0.1:${port}/api/ping`);
        expect(await res1.json()).toEqual({ version: 1 });

        // Update svadmin.schema.json and trigger handleHotUpdate
        fs.writeFileSync(
          schemaPath,
          JSON.stringify({ resources: [{ name: 'gadgets', fields: [{ key: 'label', type: 'text' }] }] }),
        );
        const hmrResult = plugin.handleHotUpdate({ file: schemaPath, server: fakeServer });
        expect(hmrResult).toEqual([]);
        const gadgetsRes = await fetch(`http://127.0.0.1:${port}/api/gadgets`);
        expect(gadgetsRes.status).toBe(200);
        const oldWidgetsRes = await fetch(`http://127.0.0.1:${port}/api/widgets`);
        expect(oldWidgetsRes.status).toBe(404);

        // Delete nested mock directory and emit unlinkDir
        fs.rmSync(nestedDir, { recursive: true, force: true });
        for (const cb of listeners.get('unlinkDir') ?? []) {
          cb(nestedDir);
        }
        const afterUnlink = await fetch(`http://127.0.0.1:${port}/api/ping`);
        expect(afterUnlink.status).toBe(404);
        expect(reloadCount).toBeGreaterThanOrEqual(2);
      } finally {
        await new Promise<void>((resolve) => httpServer.close(() => resolve()));
      }

        const templateVite = fs.readFileSync(
        path.resolve(import.meta.dir, '..', 'template', 'vite.config.ts'),
        'utf8',
      );
      expect(templateVite).toContain('@svadmin/create/vite-mock-plugin');
      expect(templateVite).toContain('svadminMockVitePlugin');

      // Test ssrLoadModule for .ts mock handler, Express :id param, RegExp matching, and unified envelope
      const tsMockFile = path.join(mockDir, 'dynamic-users.ts');
      fs.writeFileSync(tsMockFile, '// TypeScript mock module loaded via server.ssrLoadModule\nexport default {};\n');
      const ssrLoadedFiles: string[] = [];
      let ssrMiddlewareFn: ((req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => void) | undefined;
      const ssrFakeServer: ViteMockDevServerLike = {
        middlewares: {
          use: (fn) => {
            ssrMiddlewareFn = fn;
          },
        },
        ssrLoadModule: async (url) => {
          ssrLoadedFiles.push(url);
          return {
            default: {
              'GET /api/tenants/:tenantId/users/:userId': (
                _req: unknown,
                _res: unknown,
                _body: unknown,
                params?: Record<string, string>,
              ) => ({
                tenantId: params?.['tenantId'],
                userId: params?.['userId'],
              }),
              'GET /^\\/api\\/regex-check\\/([0-9]+)$/': (req: { url?: string }) => ({
                matched: req.url,
              }),
            },
          };
        },
      };
      invalidateMockCache();
      const ssrPlugin = createMockPlugin({ schemaPath, mockDir, envelope: true });
      ssrPlugin.configureServer(ssrFakeServer);
      const ssrHttpServer = http.createServer((req, res) => {
        ssrMiddlewareFn?.(req, res, () => {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: 'Not found' }));
        });
      });
      await new Promise<void>((resolve) => ssrHttpServer.listen(0, '127.0.0.1', resolve));
      const ssrPort = (ssrHttpServer.address() as { port: number }).port;
      try {
        const paramRes = await fetch(`http://127.0.0.1:${ssrPort}/api/tenants/acme/users/42`);
        expect(paramRes.status).toBe(200);
        expect(await paramRes.json()).toEqual({
          success: true,
          code: 0,
          data: { tenantId: 'acme', userId: '42' },
          message: 'ok',
        });
        expect(ssrLoadedFiles.some((file) => file.endsWith('dynamic-users.ts'))).toBe(true);

        const regexRes = await fetch(`http://127.0.0.1:${ssrPort}/api/regex-check/999`);
        expect(regexRes.status).toBe(200);
        expect(await regexRes.json()).toEqual({
          success: true,
          code: 0,
          data: { matched: '/api/regex-check/999' },
          message: 'ok',
        });
      } finally {
        await new Promise<void>((resolve) => ssrHttpServer.close(() => resolve()));
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('migrate handles v2 imports, CSS entries, TypeBox v1, and deprecated aliases advisories', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-migrate-r4-5b-'));
    try {
      const srcDir = path.join(tmp, 'src');
      fs.mkdirSync(srcDir, { recursive: true });
      fs.writeFileSync(
        path.join(srcDir, 'app.css'),
        `@import '@svadmin/ui/dist/app.css';\n:root { --sv-color-primary: #111; }\n`,
      );
      fs.writeFileSync(
        path.join(srcDir, 'App.svelte'),
        `<script lang="ts">
  import { Type } from '@sinclair/typebox';
  import { defineAdminConfig } from 'svadmin/app';
  import { useSimpleList } from '@svadmin/core/src/hooks';
  import { ScreenLock } from '@svadmin/ui/src';
  import '@svadmin/ui/app.theme.css';
  const list = useSimpleList({ pagination: { page: 1, perPage: 10 } });
</script>
<div data-theme-mode="dark"><ScreenLock /></div>`,
      );

      const plan = planMigrations(tmp);
      const cssMatch = plan.matches.find((m) => m.relativePath === 'src/app.css');
      const appMatch = plan.matches.find((m) => m.relativePath === 'src/App.svelte');
      expect(cssMatch?.ruleIds).toContain('tailwind-v4-css-entry');
      expect(appMatch?.ruleIds).toContain('typebox-v1-import');
      expect(appMatch?.ruleIds).toContain('app-package-scope');
      expect(appMatch?.ruleIds).toContain('v2-core-deep-import');
      expect(appMatch?.ruleIds).toContain('v2-ui-src-import');
      expect(appMatch?.ruleIds).toContain('css-theme-attribute');
      expect(appMatch?.ruleIds).toContain('tailwind-v4-script-css-import');
      expect(cssMatch?.nextContent).toContain('@import "tailwindcss";');
      expect(cssMatch?.nextContent).toContain('@import "@svadmin/ui/tailwind.css";');
      expect(appMatch?.nextContent).toContain("import './app.css';");
      expect(appMatch?.nextContent).toContain("from 'typebox'");
      expect(appMatch?.nextContent).toContain("from '@svadmin/core'");
      expect(appMatch?.nextContent).toContain('data-color-scheme="dark"');

      const advisoryIds = plan.advisories.map((a) => a.ruleId);
      expect(advisoryIds).toContain('deprecated-hook-alias');
      expect(advisoryIds).toContain('deprecated-component-alias');
      expect(advisoryIds).toContain('legacy-pagination-keys');
      expect(advisoryIds).toContain('legacy-css-tokens');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('doctor diagnostics check schema JSON validity, CSS entry conflicts, lockfiles, and workspace exports', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-doctor-r4-5b-'));
    try {
      const project = createProjectPackageJson(scaffold, {
        projectName: 'doctor-r4-5b',
        dataProvider: 'none',
        authProvider: 'none',
      });
      project.devDependencies['@svadmin/core'] = '^0.85.0'; // duplicate across dependencies & devDependencies

      fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
      fs.writeFileSync(joinPath(tmp, 'tsconfig.json'), '{}');
      fs.writeFileSync(joinPath(tmp, 'src/svadmin.config.ts'), 'export default {};');
      fs.writeFileSync(
        joinPath(tmp, 'src/app.css'),
        `@import '@svadmin/ui/app.css';\n@import '@svadmin/ui/app.theme.css';\n`,
      );
      fs.writeFileSync(joinPath(tmp, 'bun.lock'), '');
      fs.writeFileSync(joinPath(tmp, 'package-lock.json'), '{}');
      fs.writeFileSync(
        joinPath(tmp, 'svadmin.schema.json'),
        JSON.stringify({ resources: [{ name: 123 }] }),
      );

      // Simulate broken @svadmin/ui export in node_modules
      const uiDir = path.join(tmp, 'node_modules', '@svadmin', 'ui');
      fs.mkdirSync(uiDir, { recursive: true });
      fs.writeFileSync(
        path.join(uiDir, 'package.json'),
        JSON.stringify({
          name: '@svadmin/ui',
          exports: {
            '.': './dist/index.js',
            './app.css': './dist/app.css',
          },
          peerDependencies: {
            svelte: '^4.0.0',
          },
        }),
      );

      const issues = runDoctorDiagnostics(tmp, { ...project });
      const categories = new Set(issues.map((i) => i.category));
      expect(categories.has('css')).toBe(true);
      expect(categories.has('lockfile')).toBe(true);
      expect(categories.has('schema')).toBe(true);
      expect(categories.has('exports')).toBe(true);
      expect(categories.has('peers')).toBe(true);
      expect(issues.every((i) => i.action.length > 0)).toBe(true);

      const fileWarnings = doctorProjectFiles(tmp);
      expect(fileWarnings.some((w) => w.includes('app.theme.css'))).toBe(true);
      expect(fileWarnings.some((w) => w.includes('svadmin.schema.json'))).toBe(true);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

function joinPath(dir: string, rel: string): string {
  return path.join(dir, rel);
}
