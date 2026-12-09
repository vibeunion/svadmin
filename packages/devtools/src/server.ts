/**
 * Minimal read-only DevTools snapshot & optional SSE event stream server.
 *
 * Intended for local development only: it exposes the same redacted snapshot
 * contract used by the in-app DevTools overlay so a separate inspector process
 * can poll `/snapshot` or subscribe to `/events`. Never mount this in production.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { redactDevtoolsRecord, type DevtoolsEvent, type DevtoolsSnapshot } from '@svadmin/devtools-contract';
import { applyWritebackPatch, WritebackHttpError } from './writeback';
export {
  SVADMIN_WRITEBACK_MARKER,
  WritebackHttpError,
  applyWritebackPatch,
  resolveJailedWritebackPath,
  validateWritebackPayload,
  type DevtoolsWritebackPayload,
  type DevtoolsWritebackResult,
} from './writeback';

export interface DevtoolsHttpHandlerOptions {
  snapshot: () => DevtoolsSnapshot | Promise<DevtoolsSnapshot>;
  /** Optional event subscription hook enabling the `GET /events` SSE stream. */
  subscribeEvents?: (listener: (event: DevtoolsEvent) => void) => () => void;
  /** Route prefix (e.g. `'/__svadmin_devtools'` for Vite middleware or `''` for standalone server). */
  basePath?: string;
  /** Optional bearer token; when omitted requests are allowed without Authorization header. */
  token?: string;
  /** Keep-alive comment interval in ms for SSE connections (default 15000). */
  heartbeatMs?: number;
  /**
   * Optional workspace root directory enabling dev-only `POST <basePath>/writeback`.
   * Leave undefined in production/standalone read-only inspection servers.
   */
  writebackRoot?: string;
}

export interface DevtoolsHttpHandler {
  handle: (request: IncomingMessage, response: ServerResponse) => Promise<boolean>;
  close: () => void;
}

export interface DevtoolsServerOptions extends Omit<DevtoolsHttpHandlerOptions, 'basePath'> {
  host?: string;
  port?: number;
}

export interface DevtoolsServerHandle {
  readonly url: string;
  close: () => Promise<void>;
}

function unauthorized(response: ServerResponse): void {
  response.writeHead(401, { 'content-type': 'application/json' });
  response.end(JSON.stringify({ error: 'unauthorized' }));
}

function isAuthorized(request: IncomingMessage, token: string | undefined): boolean {
  if (token === undefined) return true;
  return request.headers.authorization === `Bearer ${token}`;
}

function normalizeBasePath(basePath: string | undefined): string {
  if (!basePath || basePath === '/') return '';
  const withLeading = basePath.startsWith('/') ? basePath : `/${basePath}`;
  return withLeading.replace(/\/+$/u, '');
}

const MAX_WRITEBACK_BODY_BYTES = 1024 * 1024;

function sendJson(response: ServerResponse, statusCode: number, payload: unknown): void {
  response.writeHead(statusCode, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  response.end(JSON.stringify(payload));
}

async function readWritebackJsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of request) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    totalBytes += buf.length;
    if (totalBytes > MAX_WRITEBACK_BODY_BYTES) {
      throw new WritebackHttpError(413, 'payload_too_large', 'Writeback request body exceeds 1 MiB limit.');
    }
    chunks.push(buf);
  }
  const rawText = Buffer.concat(chunks).toString('utf8').trim();
  if (!rawText) {
    throw new WritebackHttpError(400, 'invalid_json', 'Writeback request body must be non-empty JSON.');
  }
  try {
    return JSON.parse(rawText) as unknown;
  } catch {
    throw new WritebackHttpError(400, 'invalid_json', 'Writeback request body is not valid JSON.');
  }
}

/**
 * Shared Node HTTP/SSE handler for DevTools `/snapshot` and `/events` endpoints.
 * Returns `true` from `handle()` when the request matched a DevTools endpoint.
 */
export function createDevtoolsHttpHandler(options: DevtoolsHttpHandlerOptions): DevtoolsHttpHandler {
  const basePath = normalizeBasePath(options.basePath);
  const snapshotPath = `${basePath}/snapshot`;
  const eventsPath = `${basePath}/events`;
  const writebackPath = `${basePath}/writeback`;
  const token = options.token;
  const heartbeatMs = options.heartbeatMs ?? 15_000;
  const writebackRoot = options.writebackRoot;
  const activeStreams = new Set<() => void>();

  const handleSse = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    response.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
    });

    let closed = false;
    let unsubscribeEvents: (() => void) | undefined;
    let heartbeatTimer: ReturnType<typeof setInterval> | undefined;

    const cleanup = (): void => {
      if (closed) return;
      closed = true;
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      unsubscribeEvents?.();
      activeStreams.delete(cleanup);
      if (!response.writableEnded) {
        response.end();
      }
    };

    activeStreams.add(cleanup);
    request.on('close', cleanup);
    response.on('close', cleanup);

    try {
      const initial = await options.snapshot();
      if (closed) return;
      response.write(`event: snapshot\ndata: ${JSON.stringify(initial)}\n\n`);
    } catch {
      if (closed) return;
      response.write(`event: error\ndata: ${JSON.stringify({ error: 'snapshot_unavailable' })}\n\n`);
    }

    if (options.subscribeEvents && !closed) {
      unsubscribeEvents = options.subscribeEvents((event) => {
        if (closed || response.writableEnded) return;
        const safeEvent = redactDevtoolsRecord(event as unknown as Record<string, unknown>);
        response.write(`event: devtools\ndata: ${JSON.stringify(safeEvent)}\n\n`);
      });
    }

    if (heartbeatMs > 0 && !closed) {
      heartbeatTimer = setInterval(() => {
        if (!closed && !response.writableEnded) {
          response.write(': heartbeat\n\n');
        }
      }, heartbeatMs);
    }
  };

  const handle = async (request: IncomingMessage, response: ServerResponse): Promise<boolean> => {
    const url = new URL(request.url ?? '/', `http://${request.headers.host ?? '127.0.0.1'}`);
    if (url.pathname === writebackPath && writebackRoot !== undefined) {
      if (request.method !== 'POST') {
        sendJson(response, 405, { error: 'method_not_allowed' });
        return true;
      }
      if (!isAuthorized(request, token)) {
        unauthorized(response);
        return true;
      }
      try {
        const body = await readWritebackJsonBody(request);
        const result = applyWritebackPatch(writebackRoot, body);
        sendJson(response, 200, result);
      } catch (err) {
        if (err instanceof WritebackHttpError) {
          sendJson(response, err.statusCode, { error: err.code, message: err.message });
        } else {
          sendJson(response, 500, { error: 'writeback_failed', message: 'Failed to apply writeback patch' });
        }
      }
      return true;
    }

    if (request.method !== 'GET' || (url.pathname !== snapshotPath && url.pathname !== eventsPath)) {
      return false;
    }
    if (!isAuthorized(request, token)) {
      unauthorized(response);
      return true;
    }
    if (url.pathname === eventsPath) {
      await handleSse(request, response);
      return true;
    }
    try {
      const snapshot = await options.snapshot();
      response.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      response.end(JSON.stringify(snapshot));
    } catch {
      response.writeHead(500, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ error: 'snapshot_unavailable' }));
    }
    return true;
  };

  return {
    handle,
    close: () => {
      for (const cleanup of [...activeStreams]) cleanup();
    },
  };
}

export async function startDevtoolsServer(options: DevtoolsServerOptions): Promise<DevtoolsServerHandle> {
  const host = options.host ?? '127.0.0.1';
  const port = options.port ?? 0;
  const httpHandler = createDevtoolsHttpHandler(options);

  const server: Server = createServer((request, response) => {
    void httpHandler.handle(request, response).then((handled) => {
      if (!handled && !response.writableEnded) {
        response.writeHead(404, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ error: 'not_found' }));
      }
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => { server.off('error', reject); resolve(); });
  });
  const address = server.address();
  const selectedPort = typeof address === 'object' && address !== null ? address.port : port;
  return {
    url: `http://${host}:${selectedPort}`,
    close: () => {
      httpHandler.close();
      return new Promise<void>((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
      });
    },
  };
}

export type DevtoolsServer = typeof startDevtoolsServer;
