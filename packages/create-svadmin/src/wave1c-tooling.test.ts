import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseRecoverReleaseArgs } from '../../../scripts/recover-unpublished-release';
import { parseScaffoldArgs } from '../../../scripts/svadmin-scaffold';
import { readLockfileWorkspaceMetadata } from '../../../scripts/verify-workspace-lockfile';
import { parseInitArguments } from './init-arguments';
import { parseMockArguments } from './mock-command';
import {
  buildCompiledMockRoute,
  isSafeRouteRegExp,
  matchCustomMockRoute,
  resolveNestedRestRoute,
  singularizeResourceName,
} from './mock-route-matcher';
import { resolveOpenApiDocumentRefs } from './openapi-schema-resolver';
import { parseYamlLite } from './yaml-lite';

describe('Wave 1C Tooling — YAML spec, OpenAPI ref containment, rou3/pluralize mock router & CLI parsers', () => {
  test('parseYamlLite handles YAML 1.1 << merge arrays, # inside block scalars, blank lines, flow collections, and \\uXXXX escapes', () => {
    const doc = parseYamlLite(`
defaults: &base
  timeout: 30
  headers: { "X-Env": "prod", tags: [core, v1] }
extra: &extra
  retries: 4
  label: "Hello\\nWorld \\u4E2D\\u6587"
service:
  <<: [*base, *extra]
  timeout: 60
  script: |
    # Keep hash comment inside literal block

    echo "after blank line"
  folded: >-
    First line

    Second paragraph
`) as Record<string, unknown>;

    const service = doc['service'] as Record<string, unknown>;
    expect(service['timeout']).toBe(60);
    expect(service['retries']).toBe(4);
    expect(service['label']).toBe('Hello\nWorld 中文');
    expect(service['headers']).toEqual({ 'X-Env': 'prod', tags: ['core', 'v1'] });
    expect(service['script']).toBe('# Keep hash comment inside literal block\n\necho "after blank line"\n');
    expect(service['folded']).toBe('First line\nSecond paragraph');
  });

  test('resolveOpenApiDocumentRefs blocks ../../ path traversal and symlink escapes outside specBaseDir', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-openapi-sec-'));
    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-openapi-outside-'));
    try {
      const outsideSecret = path.join(outsideDir, 'secret.json');
      fs.writeFileSync(outsideSecret, JSON.stringify({ User: { type: 'object' } }));

      const traversalSpec = {
        openapi: '3.1.0',
        components: {
          schemas: {
            Leak: { $ref: '../../etc/passwd' },
          },
        },
      };
      expect(() => resolveOpenApiDocumentRefs(traversalSpec, { baseDir: tmp })).toThrow(
        /path traversal blocked/iu,
      );
      expect(() => resolveOpenApiDocumentRefs(traversalSpec)).toThrow(/path traversal blocked/iu);

      // Symlink inside baseDir pointing outside baseDir must also be rejected
      const symlinkFile = path.join(tmp, 'escape.json');
      fs.symlinkSync(outsideSecret, symlinkFile);
      const symlinkSpec = {
        openapi: '3.1.0',
        components: {
          schemas: {
            SymlinkLeak: { $ref: './escape.json#/User' },
          },
        },
      };
      expect(() => resolveOpenApiDocumentRefs(symlinkSpec, { baseDir: tmp })).toThrow(
        /traversal blocked/iu,
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
      fs.rmSync(outsideDir, { recursive: true, force: true });
    }
  });

  test('resolveOpenApiDocumentRefs disambiguates colliding schema names from subdirectories (V1User vs V2User)', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-openapi-disambig-'));
    try {
      fs.mkdirSync(path.join(tmp, 'v1'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'v2'), { recursive: true });
      fs.writeFileSync(
        path.join(tmp, 'v1', 'User.yaml'),
        'type: object\nproperties:\n  legacyName:\n    type: string\n',
      );
      fs.writeFileSync(
        path.join(tmp, 'v2', 'User.yaml'),
        'type: object\nproperties:\n  handle:\n    type: string\n',
      );

      const rootSpec = {
        openapi: '3.1.0',
        paths: {
          '/v1/users': {
            get: {
              responses: {
                '200': { content: { 'application/json': { schema: { $ref: './v1/User.yaml' } } } },
              },
            },
          },
          '/v2/users': {
            get: {
              responses: {
                '200': { content: { 'application/json': { schema: { $ref: './v2/User.yaml' } } } },
              },
            },
          },
        },
      };

      const resolved = resolveOpenApiDocumentRefs(rootSpec, { baseDir: tmp });
      const schemas = (resolved['components'] as { schemas: Record<string, Record<string, unknown>> })
        .schemas;
      expect(schemas['V1User']).toBeDefined();
      expect(schemas['V2User']).toBeDefined();
      expect((schemas['V1User']?.['properties'] as Record<string, unknown>)['legacyName']).toBeDefined();
      expect((schemas['V2User']?.['properties'] as Record<string, unknown>)['handle']).toBeDefined();
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('mock-route-matcher uses rou3 radix matching, accurate pluralize.singular, and rejects ReDoS route regexes', () => {
    expect(singularizeResourceName('status')).toBe('status');
    expect(singularizeResourceName('address')).toBe('address');
    expect(singularizeResourceName('analytics')).toBe('analytics');
    expect(singularizeResourceName('news')).toBe('news');
    expect(singularizeResourceName('people')).toBe('person');
    expect(singularizeResourceName('categories')).toBe('category');

    const store = new Map<string, Array<Record<string, unknown>>>([
      ['status', [{ id: 'open' }]],
      ['events', [{ id: 1, statusId: 'open' }]],
      ['people', [{ id: 'p1' }]],
      ['tasks', [{ id: 10, personId: 'p1' }]],
    ]);
    expect(resolveNestedRestRoute(store, '/status/open/events')?.fkKey).toBe('statusId');
    expect(resolveNestedRestRoute(store, '/people/p1/tasks')?.fkKey).toBe('personId');

    const routes = [
      buildCompiledMockRoute('GET', '/api/tenants/:tenantId/invoices/:invoiceId', 'hit-invoice'),
      buildCompiledMockRoute('*', '/api/health', 'hit-health'),
    ];
    const hit = matchCustomMockRoute(routes, 'GET', '/api/tenants/acme%20corp/invoices/inv-9', '/api');
    expect(hit?.route.handler).toBe('hit-invoice');
    expect(hit?.params).toEqual({ tenantId: 'acme corp', invoiceId: 'inv-9' });

    expect(isSafeRouteRegExp(/^\/api\/v(\d+)\/reports\/([a-z-]+)$/u)).toBe(true);
    expect(isSafeRouteRegExp('/^\\/api\\/(a+)+$/')).toBe(false);
    expect(() => buildCompiledMockRoute('GET', /^\/api\/([a-z]+)+$/u, 'bad')).toThrow(/Unsafe/iu);
    expect(() => buildCompiledMockRoute('GET', 'regex:^/api/(a|aa)+$', 'bad')).toThrow(/Unsafe/iu);
  });

  test('CLI argument parsers handle --flag=value, --flag value, boolean flags, -- separator, and Bun.JSONC lockfile', () => {
    const initDashed = parseInitArguments(['--preset=minimal', '--no-install', '--', '-dashed-project']);
    expect(initDashed.projectName).toBe('-dashed-project');
    expect(initDashed.preset).toBe('minimal');
    expect(initDashed.installDependencies).toBe(false);

    const mockEq = parseMockArguments(['--port=4200', '--prefix=/v2', '--watch', '--envelope']);
    expect(mockEq).toEqual({ port: 4200, prefix: '/v2', watch: true, envelope: true });

    const scaffoldEq = parseScaffoldArgs([
      '--type=step-form',
      '--name=AuditFlow',
      '--resource=audits',
      '--dry-run',
      '--',
      'src/pages/AuditFlow.svelte',
    ]);
    expect(scaffoldEq.type).toBe('step-form');
    expect(scaffoldEq.name).toBe('AuditFlow');
    expect(scaffoldEq.resource).toBe('audits');
    expect(scaffoldEq.dryRun).toBe(true);
    expect(scaffoldEq.out).toBe('src/pages/AuditFlow.svelte');

    const recoverEq = parseRecoverReleaseArgs([
      '--dispatch',
      '--max-history-depth=40',
      '--concurrency',
      '4',
      '--repo=vibeunion/svadmin',
      '--ref=main',
    ]);
    expect(recoverEq).toEqual({
      dispatch: true,
      maxHistoryDepth: 40,
      lookupConcurrency: 4,
      repo: 'vibeunion/svadmin',
      ref: 'main',
      help: false,
    });

    const lockMeta = readLockfileWorkspaceMetadata(`{
      // JSONC comment and trailing commas
      "lockfileVersion": 1,
      "workspaces": {
        "packages/lite": { "version": "0.45.0", "name": "@svadmin/lite", },
      },
    }`);
    expect(lockMeta.get('packages/lite')).toEqual({ name: '@svadmin/lite', version: '0.45.0' });
  });
});
