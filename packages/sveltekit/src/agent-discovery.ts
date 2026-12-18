import {
  buildSvadminLlmsTxt,
  buildSvadminModelContextManifest,
  type SvadminDiscoveryOptions,
  type SvadminModelContextManifest,
} from '@svadmin/core/webmcp';

export interface AgentDiscoveryRequestContext {
  readonly request: Request;
  readonly url: URL;
  readonly locals?: Record<string, unknown>;
}

export type SvadminDynamicDiscoveryResolver =
  | SvadminDiscoveryOptions
  | ((event: AgentDiscoveryRequestContext) => SvadminDiscoveryOptions | Promise<SvadminDiscoveryOptions>);

async function resolveDiscoveryOptions(
  source: SvadminDynamicDiscoveryResolver,
  event: AgentDiscoveryRequestContext,
): Promise<SvadminDiscoveryOptions> {
  return typeof source === 'function' ? await source(event) : source;
}

/**
 * Creates a SvelteKit `+server.ts` `GET` handler for `/llms.txt` that supports
 * per-request actor permission filtering via `locals`.
 */
export function createLlmsTxtHandler(source: SvadminDynamicDiscoveryResolver) {
  return async (event: AgentDiscoveryRequestContext): Promise<Response> => {
    const options = await resolveDiscoveryOptions(source, event);
    const body = buildSvadminLlmsTxt(options);
    const varyAuth = typeof source === 'function';
    return new Response(body, {
      status: 200,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': varyAuth ? 'private, no-cache' : 'public, max-age=300',
        ...(varyAuth ? { vary: 'Authorization, Cookie' } : {}),
      },
    });
  };
}

/**
 * Creates a SvelteKit `+server.ts` `GET` handler for `/.well-known/model-context.json`.
 */
export function createModelContextManifestHandler(source: SvadminDynamicDiscoveryResolver) {
  return async (event: AgentDiscoveryRequestContext): Promise<Response> => {
    const options = await resolveDiscoveryOptions(source, event);
    const manifest: SvadminModelContextManifest = buildSvadminModelContextManifest(options);
    const varyAuth = typeof source === 'function';
    return new Response(`${JSON.stringify(manifest, null, 2)}\n`, {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': varyAuth ? 'private, no-cache' : 'public, max-age=300',
        ...(varyAuth ? { vary: 'Authorization, Cookie' } : {}),
      },
    });
  };
}

export interface MinimalViteDevMiddlewareReq {
  readonly method?: string;
  readonly url?: string;
}

export interface MinimalViteDevMiddlewareRes {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body: string): void;
}

export interface MinimalViteDevServerLike {
  readonly middlewares: {
    use(
      fn: (
        req: MinimalViteDevMiddlewareReq,
        res: MinimalViteDevMiddlewareRes,
        next: () => void,
      ) => void,
    ): void;
  };
}

export interface MinimalRollupPluginContextLike {
  emitFile(asset: { type: 'asset'; fileName: string; source: string }): void;
}

export interface SvadminViteDiscoveryPlugin {
  readonly name: 'svadmin-agent-discovery';
  configureServer(server: MinimalViteDevServerLike): void;
  generateBundle(this: MinimalRollupPluginContextLike): void;
}

/**
 * Framework-agnostic Vite plugin for SPA and SvelteKit builds that serves
 * `/llms.txt` and `/.well-known/model-context.json` in `vite dev` and emits
 * both static discovery artifacts during `vite build`.
 */
export function svadminAgentDiscoveryVitePlugin(
  optionsInput: SvadminDiscoveryOptions | (() => SvadminDiscoveryOptions),
): SvadminViteDiscoveryPlugin {
  const resolveStatic = (): SvadminDiscoveryOptions =>
    typeof optionsInput === 'function' ? optionsInput() : optionsInput;

  return {
    name: 'svadmin-agent-discovery',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          next();
          return;
        }
        const pathname = (req.url ?? '').split('?')[0] ?? '';
        const opts = resolveStatic();
        const basePrefix = opts.basePath && opts.basePath !== '/'
          ? `/${opts.basePath.replace(/^\/+|\/+$/g, '')}`
          : '';
        const llmsPath = `${basePrefix}/llms.txt`;
        const manifestPath = `${basePrefix}/.well-known/model-context.json`;

        if (pathname === llmsPath || pathname === '/llms.txt') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(buildSvadminLlmsTxt(opts));
          return;
        }
        if (pathname === manifestPath || pathname === '/.well-known/model-context.json') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(`${JSON.stringify(buildSvadminModelContextManifest(opts), null, 2)}\n`);
          return;
        }
        next();
      });
    },
    generateBundle() {
      const opts = resolveStatic();
      this.emitFile({
        type: 'asset',
        fileName: 'llms.txt',
        source: buildSvadminLlmsTxt(opts),
      });
      this.emitFile({
        type: 'asset',
        fileName: '.well-known/model-context.json',
        source: `${JSON.stringify(buildSvadminModelContextManifest(opts), null, 2)}\n`,
      });
    },
  };
}
