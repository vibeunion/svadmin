import { afterEach, describe, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ServerResponse } from 'node:http';
import { createMockServer, parseMockArguments, type MockServerHandle } from './mock-command';
import type { MockIncomingMessage } from './mock-route-matcher';

describe('svadmin mock server command', () => {
  let activeServer: MockServerHandle | undefined;
  let tempDir: string | undefined;

  afterEach(async () => {
    if (activeServer) {
      await activeServer.close();
      activeServer = undefined;
    }
    if (tempDir && existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
      tempDir = undefined;
    }
  });

  test('parses mock arguments and rejects unknown options', () => {
    expect(parseMockArguments(['--port', '4100', '--schema', 'schema.json', '--prefix', '/v1']))
      .toEqual({ port: 4100, schemaPath: 'schema.json', prefix: '/v1' });
    expect(() => parseMockArguments(['--unknown'])).toThrow(/Unknown option/);
  });

  test('serves CRUD REST endpoints with X-Total-Count and filters from schema seed', async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'svadmin-mock-'));
    const schemaPath = join(tempDir, 'svadmin.schema.json');
    writeFileSync(
      schemaPath,
      JSON.stringify({
        resources: [
          {
            name: 'products',
            fields: [
              { key: 'title', type: 'text' },
              { key: 'price', type: 'number' },
            ],
          },
        ],
      }),
    );

    activeServer = await createMockServer({ port: 0, schemaPath });
    expect(activeServer.resources).toEqual(['products']);

    const listRes = await fetch(`${activeServer.url}/products?page=1&pageSize=2`);
    expect(listRes.status).toBe(200);
    expect(listRes.headers.get('X-Total-Count')).toBe('5');
    const items = await listRes.json() as Array<Record<string, unknown>>;
    expect(items).toHaveLength(2);

    const createRes = await fetch(`${activeServer.url}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Keyboard', price: 199 }),
    });
    expect(createRes.status).toBe(201);
    const created = await createRes.json() as Record<string, unknown>;
    expect(created['title']).toBe('Keyboard');

    const patchRes = await fetch(`${activeServer.url}/products/${created['id']}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 249 }),
    });
    expect(patchRes.status).toBe(200);
    const updated = await patchRes.json() as Record<string, unknown>;
    expect(updated['price']).toBe(249);

    const delRes = await fetch(`${activeServer.url}/products/${created['id']}`, { method: 'DELETE' });
    expect(delRes.status).toBe(200);

    const missingRes = await fetch(`${activeServer.url}/products/${created['id']}`);
    expect(missingRes.status).toBe(404);
  });

  test('supports realistic domain faker values, --watch flag, and custom mock/*.ts routes', async () => {
    expect(parseMockArguments(['--watch'])).toEqual({ watch: true });
    tempDir = mkdtempSync(join(tmpdir(), 'svadmin-mock-custom-'));
    const mockDir = join(tempDir, 'mock');
    const schemaPath = join(tempDir, 'svadmin.schema.json');
    const { mkdirSync } = await import('node:fs');
    mkdirSync(mockDir, { recursive: true });
    writeFileSync(
      join(mockDir, 'stats.mjs'),
      `export default { 'GET /api/custom-ping': { ok: true, source: 'mock-dir' } };\n`,
    );
    writeFileSync(
      schemaPath,
      JSON.stringify({
        resources: [
          { name: 'customers', fields: [{ key: 'email', type: 'email' }, { key: 'amount', type: 'currency' }] },
        ],
      }),
    );

    activeServer = await createMockServer({ port: 0, schemaPath, mockDir, watch: true });
    const pingRes = await fetch(`${activeServer.url.replace('/api', '')}/api/custom-ping`);
    expect(pingRes.status).toBe(200);
    expect(await pingRes.json()).toEqual({ ok: true, source: 'mock-dir' });

    const custRes = await fetch(`${activeServer.url}/customers`);
    const customers = (await custRes.json()) as Array<Record<string, unknown>>;
    expect(String(customers[0]?.['email'])).toContain('@example.test');
  });

  test('supports Express :id path params, RegExp URL matching, and unified configurable response envelope', async () => {
    activeServer = await createMockServer({
      port: 0,
      envelope: {
        dataKey: 'result',
        successKey: 'ok',
        codeKey: 'status',
        messageKey: 'msg',
        totalKey: 'count',
        successCode: 2000,
      },
      routes: [
        {
          method: 'GET',
          pattern: '/api/orgs/:orgId/members/:memberId',
          handler: (
            _req: MockIncomingMessage,
            _res: ServerResponse,
            _body: Record<string, unknown>,
            params?: Record<string, string>,
          ) => ({
            orgId: params?.['orgId'],
            memberId: params?.['memberId'],
          }),
        },
        {
          method: 'GET',
          pattern: /^\/api\/v(\d+)\/reports\/([a-z-]+)$/,
          handler: (req: MockIncomingMessage) => ({ matchedUrl: req.url }),
        },
      ],
    });

    const baseOrigin = activeServer.url.replace('/api', '');
    const paramRes = await fetch(`${baseOrigin}/api/orgs/acme/members/u-42`);
    expect(paramRes.status).toBe(200);
    expect(await paramRes.json()).toEqual({
      ok: true,
      status: 2000,
      result: { orgId: 'acme', memberId: 'u-42' },
      msg: 'ok',
    });

    const regexRes = await fetch(`${baseOrigin}/api/v2/reports/monthly-sales`);
    expect(regexRes.status).toBe(200);
    expect(await regexRes.json()).toEqual({
      ok: true,
      status: 2000,
      result: { matchedUrl: '/api/v2/reports/monthly-sales' },
      msg: 'ok',
    });

    const listRes = await fetch(`${activeServer.url}/users?page=1&pageSize=2`);
    const listBody = await listRes.json() as Record<string, unknown>;
    expect(listBody['ok']).toBe(true);
    expect(listBody['status']).toBe(2000);
    expect(listBody['count']).toBe(3);
    expect(Array.isArray(listBody['result'])).toBe(true);
    expect(listBody['result']).toHaveLength(2);
  });
});
