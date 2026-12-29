import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createDevtoolsCollector } from './index';
import { SVADMIN_WRITEBACK_MARKER } from './server';
import { createDevtoolsVitePlugin, svadminDevtoolsVitePlugin, type DevtoolsViteServerLike } from './vite';

describe('devtools vite plugin', () => {
  test('mounts /__svadmin_devtools/snapshot and /__svadmin_devtools/events without intercepting app routes', async () => {
    const collector = createDevtoolsCollector({ source: 'frontend' });
    collector.recordEvent({
      type: 'query.finished',
      provider: 'primary',
      operation: 'list',
      requestId: 'req-1',
      resource: 'orders',
    });

    const middlewares: Array<(req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) => void> = [];
    let closeListener: (() => void) | undefined;

    const fakeViteServer: DevtoolsViteServerLike = {
      middlewares: {
        use: (fn) => {
          middlewares.push(fn);
        },
      },
      httpServer: {
        once: (event, listener) => {
          if (event === 'close') closeListener = listener;
        },
      },
    };

    expect(svadminDevtoolsVitePlugin).toBe(createDevtoolsVitePlugin);
    const plugin = createDevtoolsVitePlugin({ collector, heartbeatMs: 0 });
    expect(plugin.apply).toBe('serve');
    plugin.configureServer(fakeViteServer);
    expect(middlewares).toHaveLength(1);

    const server = createServer((req, res) => {
      const mw = middlewares[0];
      if (!mw) {
        res.statusCode = 500;
        res.end();
        return;
      }
      mw(req, res, () => {
        res.writeHead(200, { 'content-type': 'text/plain' });
        res.end('app-fallback');
      });
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      // Unrelated routes pass through to next()
      const appRes = await fetch(`${baseUrl}/dashboard`);
      expect(appRes.status).toBe(200);
      expect(await appRes.text()).toBe('app-fallback');

      // Snapshot endpoint serves current collector snapshot
      const snapRes = await fetch(`${baseUrl}/__svadmin_devtools/snapshot`);
      expect(snapRes.status).toBe(200);
      const snapJson = (await snapRes.json()) as { source: string; events: Array<{ requestId?: string }> };
      expect(snapJson.source).toBe('frontend');
      expect(snapJson.events.some((e) => e.requestId === 'req-1')).toBe(true);

      // SSE endpoint streams initial snapshot and subsequent collector events
      const controller = new AbortController();
      const sseRes = await fetch(`${baseUrl}/__svadmin_devtools/events`, { signal: controller.signal });
      expect(sseRes.status).toBe(200);
      expect(sseRes.headers.get('content-type')).toContain('text/event-stream');

      const reader = sseRes.body?.getReader();
      if (!reader) throw new Error('Expected SSE reader');
      const decoder = new TextDecoder();

      const firstChunk = await reader.read();
      const firstText = decoder.decode(firstChunk.value);
      expect(firstText).toContain('event: snapshot');
      expect(firstText).toContain('req-1');

      collector.recordEvent({ type: 'request.finished', requestId: 'req-2', token: 'secret-value' } as never);
      const secondChunk = await reader.read();
      const secondText = decoder.decode(secondChunk.value);
      expect(secondText).toContain('event: devtools');
      expect(secondText).toContain('req-2');
      expect(secondText).not.toContain('secret-value');

      controller.abort();
    } finally {
      closeListener?.();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  test('supports path-jailed POST /__svadmin_devtools/writeback with dryRun, atomic write, and traversal/symlink rejection', async () => {
    const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-writeback-'));
    const workspaceRoot = path.join(tmpBase, 'workspace');
    const outsideDir = path.join(tmpBase, 'outside');
    fs.mkdirSync(path.join(workspaceRoot, 'src'), { recursive: true });
    fs.mkdirSync(outsideDir, { recursive: true });

    const targetRelPath = 'src/posts.ts';
    const targetFullPath = path.join(workspaceRoot, targetRelPath);
    const originalSource = [
      'export const postsResource = {',
      "  name: 'posts',",
      '  pageSize: 10,',
      '};',
      '',
    ].join('\n');
    fs.writeFileSync(targetFullPath, originalSource, 'utf8');

    const outsideSecretPath = path.join(outsideDir, 'secret.ts');
    fs.writeFileSync(outsideSecretPath, 'export const secret = true;\n', 'utf8');
    const escapingSymlinkPath = path.join(workspaceRoot, 'src', 'escape-link.ts');
    fs.symlinkSync(outsideSecretPath, escapingSymlinkPath);

    const middlewares: Array<(req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) => void> = [];
    let closeListener: (() => void) | undefined;

    const fakeViteServer: DevtoolsViteServerLike = {
      config: { root: workspaceRoot },
      middlewares: {
        use: (fn) => {
          middlewares.push(fn);
        },
      },
      httpServer: {
        once: (event, listener) => {
          if (event === 'close') closeListener = listener;
        },
      },
    };

    const plugin = createDevtoolsVitePlugin({ token: 'dev-secret' });
    plugin.configureServer(fakeViteServer);

    const server = createServer((req, res) => {
      const mw = middlewares[0];
      if (!mw) {
        res.statusCode = 500;
        res.end();
        return;
      }
      mw(req, res, () => {
        res.statusCode = 404;
        res.end('not-handled');
      });
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    const writebackUrl = `http://127.0.0.1:${port}/__svadmin_devtools/writeback`;
    const authHeaders = {
      'content-type': 'application/json',
      authorization: 'Bearer dev-secret',
    };

    try {
      // Unauthorized writeback is rejected
      const unauthRes = await fetch(writebackUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          marker: SVADMIN_WRITEBACK_MARKER,
          file: targetRelPath,
          target: '  pageSize: 10,',
          replacement: '  pageSize: 25,',
        }),
      });
      expect(unauthRes.status).toBe(401);

      // Non-POST method is rejected
      const getRes = await fetch(writebackUrl, { method: 'GET', headers: { authorization: 'Bearer dev-secret' } });
      expect(getRes.status).toBe(405);

      // Missing [SVADMIN_WRITEBACK_PATCH] marker is rejected
      const missingMarkerRes = await fetch(writebackUrl, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          file: targetRelPath,
          target: '  pageSize: 10,',
          replacement: '  pageSize: 25,',
        }),
      });
      expect(missingMarkerRes.status).toBe(400);

      // Path traversal (..) is rejected
      for (const badPath of ['../outside/secret.ts', 'src/../../outside/secret.ts']) {
        const traversalRes = await fetch(writebackUrl, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            marker: SVADMIN_WRITEBACK_MARKER,
            file: badPath,
            target: 'secret = true',
            replacement: 'secret = false',
          }),
        });
        expect(traversalRes.status).toBe(403);
      }

      // Absolute path outside root is rejected
      const absRes = await fetch(writebackUrl, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          marker: SVADMIN_WRITEBACK_MARKER,
          file: outsideSecretPath,
          target: 'secret = true',
          replacement: 'secret = false',
        }),
      });
      expect(absRes.status).toBe(403);

      // Symlink escaping workspace root is rejected
      const symlinkRes = await fetch(writebackUrl, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          marker: SVADMIN_WRITEBACK_MARKER,
          file: 'src/escape-link.ts',
          target: 'secret = true',
          replacement: 'secret = false',
        }),
      });
      expect(symlinkRes.status).toBe(403);
      expect(fs.readFileSync(outsideSecretPath, 'utf8')).toBe('export const secret = true;\n');

      // dryRun returns preview without mutating disk
      const dryRunRes = await fetch(writebackUrl, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          marker: SVADMIN_WRITEBACK_MARKER,
          file: targetRelPath,
          target: '  pageSize: 10,',
          replacement: '  pageSize: 25,',
          dryRun: true,
        }),
      });
      expect(dryRunRes.status).toBe(200);
      const dryRunJson = (await dryRunRes.json()) as {
        ok: boolean;
        applied: boolean;
        dryRun: boolean;
        changed: boolean;
        file: string;
        preview?: string;
      };
      expect(dryRunJson).toMatchObject({
        ok: true,
        applied: false,
        dryRun: true,
        changed: true,
        file: targetRelPath,
      });
      expect(dryRunJson.preview).toContain('  pageSize: 25,');
      expect(fs.readFileSync(targetFullPath, 'utf8')).toBe(originalSource);

      // Valid writeback via patch header applies atomically to disk
      const applyRes = await fetch(writebackUrl, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          patch: `${SVADMIN_WRITEBACK_MARKER}\nResource: posts\nAction: updatePageSize`,
          file: targetRelPath,
          target: '  pageSize: 10,',
          replacement: '  pageSize: 50,',
        }),
      });
      expect(applyRes.status).toBe(200);
      const applyJson = (await applyRes.json()) as {
        ok: boolean;
        applied: boolean;
        dryRun: boolean;
        changed: boolean;
        file: string;
        semanticReview: {
          formattingOnly: boolean;
          addedTokens: number;
          removedTokens: number;
          highestTier: string;
          unmanagedFetchDetected: boolean;
        };
      };
      expect(applyJson).toMatchObject({
        ok: true,
        applied: true,
        dryRun: false,
        changed: true,
        file: targetRelPath,
        semanticReview: {
          formattingOnly: false,
          addedTokens: 1,
          removedTokens: 1,
          highestTier: 'level-1-schema',
          unmanagedFetchDetected: false,
        },
      });
      expect(fs.readFileSync(targetFullPath, 'utf8')).toContain('  pageSize: 50,');
      expect(fs.readdirSync(path.join(workspaceRoot, 'src')).filter((f) => f.includes('.tmp'))).toHaveLength(0);
    } finally {
      closeListener?.();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      fs.rmSync(tmpBase, { recursive: true, force: true });
    }
  });
});
