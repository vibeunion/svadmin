/**
 * Vite dev-server plugin that mounts `/__svadmin_devtools/events` (SSE) and
 * `/__svadmin_devtools/snapshot` (JSON) so `<DevToolsStatePanel>` connects
 * out of the box without 404s.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createDevtoolsSnapshot, type DevtoolsEvent, type DevtoolsSnapshot } from '@svadmin/devtools-contract';
import type { DevtoolsCollector } from './index';
import { createDevtoolsHttpHandler } from './server';

export const DEFAULT_DEVTOOLS_BASE_PATH = '/__svadmin_devtools';

export interface DevtoolsViteServerLike {
  middlewares: {
    use: (
      handler: (req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) => void,
    ) => void;
  };
  httpServer?: {
    once: (event: string, listener: () => void) => void;
  } | null;
}

export interface DevtoolsVitePluginOptions {
  /** Base path prefix for mounted endpoints (default `'/__svadmin_devtools'`). */
  basePath?: string;
  /** Optional collector instance used as default snapshot/event source. */
  collector?: DevtoolsCollector;
  /** Custom snapshot supplier; defaults to `collector.snapshot()` or an empty snapshot. */
  snapshot?: () => DevtoolsSnapshot | Promise<DevtoolsSnapshot>;
  /** Custom event subscription hook for SSE `devtools` frames. */
  subscribeEvents?: (listener: (event: DevtoolsEvent) => void) => () => void;
  /** Optional bearer token required on `/snapshot` and `/events`. */
  token?: string;
  /** Keep-alive comment interval in ms for SSE connections (default 15000). */
  heartbeatMs?: number;
}

export interface DevtoolsVitePlugin {
  name: string;
  apply: 'serve';
  configureServer: (server: DevtoolsViteServerLike) => void;
}

/**
 * Creates a Vite dev plugin mounting DevTools `/events` SSE and `/snapshot` JSON
 * middleware onto Vite's `configureServer`.
 */
export function createDevtoolsVitePlugin(options: DevtoolsVitePluginOptions = {}): DevtoolsVitePlugin {
  const basePath = options.basePath ?? DEFAULT_DEVTOOLS_BASE_PATH;
  const collector = options.collector;
  const resolveSnapshot = options.snapshot
    ?? (collector
      ? () => collector.snapshot()
      : () => createDevtoolsSnapshot({ source: 'frontend', diagnostics: [], events: [] }));

  const subscribeEvents = options.subscribeEvents
    ?? (collector
      ? (listener: (event: DevtoolsEvent) => void) => {
          let lastEventSignature = '';
          let seenCount = 0;
          return collector.subscribe((snap) => {
            const events = snap.events;
            if (events.length === 0) return;
            const latest = events[events.length - 1];
            if (!latest) return;
            const sig = JSON.stringify(latest);
            if (events.length !== seenCount || sig !== lastEventSignature) {
              seenCount = events.length;
              lastEventSignature = sig;
              listener(latest);
            }
          });
        }
      : undefined);

  return {
    name: 'svadmin:devtools',
    apply: 'serve',
    configureServer(server: DevtoolsViteServerLike) {
      const httpHandler = createDevtoolsHttpHandler({
        basePath,
        snapshot: resolveSnapshot,
        ...(subscribeEvents ? { subscribeEvents } : {}),
        ...(options.token !== undefined ? { token: options.token } : {}),
        ...(options.heartbeatMs !== undefined ? { heartbeatMs: options.heartbeatMs } : {}),
      });

      server.middlewares.use((req, res, next) => {
        void httpHandler.handle(req, res).then(
          (handled) => {
            if (!handled) next();
          },
          (err) => {
            next(err);
          },
        );
      });

      server.httpServer?.once('close', () => {
        httpHandler.close();
      });
    },
  };
}

export const svadminDevtoolsVitePlugin = createDevtoolsVitePlugin;
