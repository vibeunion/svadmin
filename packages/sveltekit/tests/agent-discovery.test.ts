import { describe, expect, test } from 'bun:test';
import type { ResourceDefinition } from '@svadmin/core';
import {
  createLlmsTxtHandler,
  createModelContextManifestHandler,
  svadminAgentDiscoveryVitePlugin,
} from '../src/server';

const resources: ResourceDefinition[] = [
  {
    name: 'projects',
    label: 'Projects',
    fields: [
      { key: 'id', label: 'ID', type: 'text', showInForm: false },
      { key: 'name', label: 'Name', type: 'text', searchable: true, required: true },
      { key: 'stage', label: 'Stage', type: 'select', filterable: true },
    ],
  },
  {
    name: 'billing',
    label: 'Billing',
    fields: [{ key: 'id', label: 'ID', type: 'text', showInForm: false }],
  },
];

describe('@svadmin/sveltekit agent discovery handlers and Vite plugin', () => {
  test('serves per-request permission-filtered /llms.txt and model-context.json', async () => {
    const llmsGet = createLlmsTxtHandler(({ locals }) => ({
      name: 'Portal',
      resources,
      allowedResources: (locals?.['allowed'] as string[] | undefined) ?? ['projects'],
    }));
    const manifestGet = createModelContextManifestHandler(({ locals }) => ({
      name: 'Portal',
      resources,
      allowedResources: (locals?.['allowed'] as string[] | undefined) ?? ['projects'],
    }));

    const req = new Request('http://localhost/llms.txt');
    const url = new URL(req.url);
    const llmsRes = await llmsGet({ request: req, url, locals: { allowed: ['projects'] } });
    expect(llmsRes.status).toBe(200);
    expect(llmsRes.headers.get('cache-control')).toBe('private, no-cache');
    const llmsBody = await llmsRes.text();
    expect(llmsBody).toContain('**Projects** (`projects`)');
    expect(llmsBody).not.toContain('**Billing** (`billing`)');

    const manifestRes = await manifestGet({ request: req, url, locals: { allowed: ['projects'] } });
    const manifestJson = (await manifestRes.json()) as { resources: Array<{ name: string }> };
    expect(manifestJson.resources.map((r) => r.name)).toEqual(['projects']);
  });

  test('Vite plugin serves dev endpoints and emits build bundle assets', () => {
    const plugin = svadminAgentDiscoveryVitePlugin({
      name: 'Static Workbench',
      resources,
    });

    const emitted: Array<{ fileName: string; source: string }> = [];
    plugin.generateBundle.call({
      emitFile(asset) {
        emitted.push({ fileName: asset.fileName, source: asset.source });
      },
    });

    expect(emitted.map((e) => e.fileName)).toEqual([
      'llms.txt',
      '.well-known/model-context.json',
    ]);
    expect(emitted[0]?.source).toContain('# Static Workbench');

    let capturedMiddleware:
      | ((
          req: { method?: string; url?: string },
          res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void },
          next: () => void,
        ) => void)
      | undefined;

    plugin.configureServer({
      middlewares: {
        use(fn) {
          capturedMiddleware = fn;
        },
      },
    });

    let body = '';
    let status = 0;
    capturedMiddleware?.(
      { method: 'GET', url: '/.well-known/model-context.json' },
      {
        get statusCode() {
          return status;
        },
        set statusCode(v: number) {
          status = v;
        },
        setHeader() {},
        end(payload) {
          body = payload;
        },
      },
      () => {},
    );
    expect(status).toBe(200);
    expect(JSON.parse(body).name).toBe('Static Workbench');
  });
});
