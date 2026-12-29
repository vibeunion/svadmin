import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { createSSELiveProvider } from './live-sse';
import { createWebSocketLiveProvider } from './live-websocket';
import type { LiveEvent } from './live.svelte';
import { requireValue } from '../test/assertions';

class Socket {
  static instances: Socket[] = [];
  readyState = 0;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  sent: unknown[] = [];
  constructor(readonly url: string) {
    Socket.instances.push(this);
  }
  send(data: string) {
    this.sent.push(JSON.parse(data) as unknown);
  }
  open() { this.readyState = 1; this.onopen?.(new Event('open')); }
  close() { this.readyState = 3; this.onclose?.(new CloseEvent('close')); }
}

const originals = new Map(['WebSocket', 'setTimeout', 'clearTimeout']
  .map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
const providers: { disconnect(): void }[] = [];

function timers() {
  let id = 0;
  const jobs = new Map<number, { callback: () => void; delay: number }>();
  Object.defineProperty(globalThis, 'setTimeout', {
    configurable: true,
    value: (callback: () => void, delay: number) => {
      jobs.set(++id, { callback, delay });
      return id;
    },
  });
  Object.defineProperty(globalThis, 'clearTimeout', {
    configurable: true,
    value: (timer: number) => { jobs.delete(timer); },
  });
  return {
    jobs,
    next() {
      const [key, job] = requireValue(jobs.entries().next().value);
      jobs.delete(key);
      job.callback();
    },
  };
}

beforeEach(() => {
  Socket.instances = [];
  Object.defineProperty(globalThis, 'WebSocket', { configurable: true, value: Socket });
});

afterEach(() => {
  for (const provider of providers.splice(0)) provider.disconnect();
  for (const [key, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
});

describe('R8-1 live transport resilience (SSE id/retry, offline publish queue, BroadcastChannel)', () => {
  test('SSE parses id: and retry: directives, sends Last-Event-ID on reconnect, and respects retry interval', async () => {
    const clock = timers();
    const requestHeadersList: Array<Record<string, string>> = [];
    let attempt = 0;

    const fetchImpl = mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
      attempt += 1;
      const rawHeaders = init?.headers;
      if (rawHeaders && typeof rawHeaders === 'object' && !Array.isArray(rawHeaders) && !(rawHeaders instanceof Headers)) {
        requestHeadersList.push({ ...(rawHeaders as Record<string, string>) });
      }
      const encoder = new TextEncoder();
      const bodyStream = new ReadableStream<Uint8Array>({
        start(controller) {
          if (attempt === 1) {
            controller.enqueue(encoder.encode(
              `id: evt-42\nretry: 120\nevent: posts\ndata: ${JSON.stringify({ type: 'INSERT', payload: { id: 42 } })}\n\n`,
            ));
          } else {
            controller.enqueue(encoder.encode(
              `id: evt-43\nevent: posts\ndata: ${JSON.stringify({ type: 'UPDATE', payload: { id: 43 } })}\n\n`,
            ));
          }
          controller.close();
        },
      });
      return new Response(bodyStream, {
        status: 200,
        headers: { 'content-type': 'text/event-stream' },
      });
    });

    const provider = createSSELiveProvider({
      url: 'https://live.example.test/stream',
      fetchImpl: fetchImpl as unknown as typeof fetch,
      reconnect: { maxRetries: 2, baseDelayMs: 500, maxDelayMs: 5000, jitter: false },
    });
    providers.push(provider);

    const received: LiveEvent[] = [];
    provider.subscribe({ resource: 'posts', callback: (ev) => { received.push(ev); } });

    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(provider.getLastEventId()).toBe('evt-42');
    expect(requestHeadersList[0]?.['Last-Event-ID']).toBeUndefined();
    expect(clock.jobs.size).toBe(1);
    expect([...clock.jobs.values()][0]?.delay).toBe(120);

    clock.next();
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(requestHeadersList[1]?.['Last-Event-ID']).toBe('evt-42');
    expect(provider.getLastEventId()).toBe('evt-43');
    expect(received.map((ev) => ev.payload['id'])).toEqual([42, 43]);
  });

  test('WebSocket buffers offline publishes in a bounded queue and flushes in FIFO order on reconnect', () => {
    const provider = createWebSocketLiveProvider({
      url: '/ws',
      maxReconnects: 1,
      maxOfflineQueue: 2,
    });
    providers.push(provider);
    const publish = provider.publish;
    expect(typeof publish).toBe('function');

    // Enqueue 3 events while disconnected; oldest (id: 1) must be evicted
    publish?.({ type: 'INSERT', resource: 'posts', payload: { id: 1 } });
    publish?.({ type: 'UPDATE', resource: 'posts', payload: { id: 2 } });
    publish?.({ type: 'DELETE', resource: 'posts', payload: { id: 3 } });
    expect(provider.getOfflineQueueSize()).toBe(2);

    provider.subscribe({ resource: 'posts', callback: () => {} });
    const transport = requireValue(Socket.instances[0]);
    transport.open();

    expect(provider.getOfflineQueueSize()).toBe(0);
    expect(transport.sent).toEqual([
      { type: 'SUBSCRIBE', resource: 'posts' },
      { type: 'UPDATE', resource: 'posts', payload: { id: 2 } },
      { type: 'DELETE', resource: 'posts', payload: { id: 3 } },
    ]);
  });

  test('relays live events across tabs via BroadcastChannel and degrades cleanly in SSR', () => {
    const origBc = Object.getOwnPropertyDescriptor(globalThis, 'BroadcastChannel');
    const channels = new Map<string, Set<{ onmessage: ((ev: MessageEvent<unknown>) => void) | null; postMessage: (data: unknown) => void; close: () => void }>>();

    class MockBroadcastChannel {
      onmessage: ((ev: MessageEvent<unknown>) => void) | null = null;
      constructor(readonly name: string) {
        const set = channels.get(name) ?? new Set();
        set.add(this);
        channels.set(name, set);
      }
      postMessage(data: unknown) {
        const peers = channels.get(this.name);
        if (!peers) return;
        for (const peer of peers) {
          if (peer !== this) {
            peer.onmessage?.(new MessageEvent('message', { data }));
          }
        }
      }
      close() {
        channels.get(this.name)?.delete(this);
      }
    }

    try {
      Object.defineProperty(globalThis, 'BroadcastChannel', { configurable: true, value: MockBroadcastChannel });
      const tabA = createWebSocketLiveProvider({ url: '/ws-a', maxReconnects: 0, broadcastChannelName: 'svadmin-sync' });
      const tabB = createSSELiveProvider({ url: '/sse-b', broadcastChannelName: 'svadmin-sync' });
      providers.push(tabA, tabB);
      const receivedB: LiveEvent[] = [];

      tabA.subscribe({ resource: 'posts', callback: () => {} });
      tabB.subscribe({ resource: 'posts', callback: (ev) => { receivedB.push(ev); } });

      requireValue(Socket.instances[0]).open();
      tabA.publish?.({ type: 'INSERT', resource: 'posts', payload: { id: 99 } });

      expect(receivedB).toEqual([{ type: 'INSERT', resource: 'posts', payload: { id: 99 } }]);

      // SSR safety when BroadcastChannel is unavailable
      Reflect.deleteProperty(globalThis, 'BroadcastChannel');
      const ssrProvider = createWebSocketLiveProvider({ url: '/ws-ssr', maxReconnects: 0, broadcastChannelName: 'svadmin-ssr' });
      providers.push(ssrProvider);
      ssrProvider.subscribe({ resource: 'posts', callback: () => {} });
      requireValue(Socket.instances[1]).open();
      expect(() => ssrProvider.publish?.({ type: 'INSERT', resource: 'posts', payload: { id: 1 } })).not.toThrow();
    } finally {
      if (origBc) Object.defineProperty(globalThis, 'BroadcastChannel', origBc);
      else Reflect.deleteProperty(globalThis, 'BroadcastChannel');
    }
  });

  test('SSE fetch stream does not prematurely dispatch multiline events when CRLF is split across chunks', async () => {
    const encoder = new TextEncoder();
    const fetchImpl = mock(async () => {
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          // Chunk 1 ends right after `\r`; Chunk 2 starts with `\n` followed by a second `data:` line!
          controller.enqueue(encoder.encode('event: posts\r\ndata: {"type":"INSERT",\r'));
          controller.enqueue(encoder.encode('\ndata: "payload":{"id":77}}\r\n\r\n'));
          controller.close();
        },
      });
      return new Response(stream, {
        status: 200,
        headers: { 'content-type': 'text/event-stream' },
      });
    });

    const provider = createSSELiveProvider({
      url: 'https://live.example.test/split-crlf',
      fetchImpl: fetchImpl as unknown as typeof fetch,
      reconnect: { maxRetries: 0 },
    });
    providers.push(provider);

    const received: LiveEvent[] = [];
    provider.subscribe({ resource: 'posts', callback: (ev) => { received.push(ev); } });

    for (let i = 0; i < 6; i += 1) await Promise.resolve();
    expect(received).toEqual([{ type: 'INSERT', resource: 'posts', payload: { id: 77 } }]);
  });
});
