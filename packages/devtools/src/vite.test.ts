import { describe, expect, test } from 'bun:test';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createDevtoolsCollector } from './index';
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
});
