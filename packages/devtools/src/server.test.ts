import { describe, expect, test } from 'bun:test';
import { startDevtoolsServer } from './server';
import type { DevtoolsSnapshot } from '@svadmin/devtools-contract';

const snapshot = { version: 1, traceId: 't1' } as unknown as DevtoolsSnapshot;

describe('devtools server', () => {
  test('serves a redacted snapshot to authenticated local clients', async () => {
    const handle = await startDevtoolsServer({ snapshot: () => snapshot, token: 'secret' });
    try {
      const unauthorized = await fetch(`${handle.url}/snapshot`);
      expect(unauthorized.status).toBe(401);
      const authorized = await fetch(`${handle.url}/snapshot`, { headers: { authorization: 'Bearer secret' } });
      expect(authorized.status).toBe(200);
      expect(await authorized.json()).toMatchObject({ traceId: 't1' });
      const missing = await fetch(`${handle.url}/missing`);
      expect(missing.status).toBe(404);
    } finally {
      await handle.close();
    }
  });

  test('reports snapshot failures without leaking causes', async () => {
    const handle = await startDevtoolsServer({
      snapshot: () => { throw new Error('database password leaked'); },
    });
    try {
      const response = await fetch(`${handle.url}/snapshot`);
      expect(response.status).toBe(500);
      expect(await response.text()).not.toContain('password');
    } finally {
      await handle.close();
    }
  });

  test('streams initial snapshot and redacted events over GET /events SSE', async () => {
    const listeners = new Set<(event: { type: string; requestId?: string; secret?: string }) => void>();
    const handle = await startDevtoolsServer({
      snapshot: () => snapshot,
      token: 'sse-token',
      heartbeatMs: 0,
      subscribeEvents: (listener) => {
        listeners.add(listener as (event: { type: string; requestId?: string; secret?: string }) => void);
        return () => listeners.delete(listener as (event: { type: string; requestId?: string; secret?: string }) => void);
      },
    });

    try {
      const unauthorized = await fetch(`${handle.url}/events`);
      expect(unauthorized.status).toBe(401);

      const controller = new AbortController();
      const response = await fetch(`${handle.url}/events`, {
        headers: { authorization: 'Bearer sse-token' },
        signal: controller.signal,
      });
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('text/event-stream');

      const reader = response.body?.getReader();
      if (!reader) throw new Error('Expected readable SSE body');
      const decoder = new TextDecoder();

      const firstChunk = await reader.read();
      const firstText = decoder.decode(firstChunk.value);
      expect(firstText).toContain('event: snapshot');
      expect(firstText).toContain('"traceId":"t1"');

      for (const emit of listeners) {
        emit({ type: 'request.finished', requestId: 'req-99', secret: 'top-secret-token' });
      }
      const secondChunk = await reader.read();
      const secondText = decoder.decode(secondChunk.value);
      expect(secondText).toContain('event: devtools');
      expect(secondText).toContain('req-99');
      expect(secondText).not.toContain('top-secret-token');

      controller.abort();
    } finally {
      await handle.close();
    }
  });
});
