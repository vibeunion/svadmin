/**
 * Dev-Only Vite Middleware & Plugin Bridge for `BlockGalleryShowcase` (`/__svadmin/blocks`).
 *
 * Enables `BlockGalleryShowcase` running in local Vite dev mode to:
 * 1. Inspect real workspace files & `svadmin.materials.json` for live Unified Diff preview (`GET /status`)
 * 2. One-click install topological `requires` DAG blocks directly into the local project (`POST /install`)
 *
 * Security invariants:
 * - Vite `apply: 'serve'` only (never bundled into production builds).
 * - Requires loopback client address (or explicit `allowRemote: false` default) and `x-svadmin-bridge: 1` header.
 * - `POST /install` requires the per-process random `x-svadmin-bridge-token` issued by `GET /status`.
 * - Every file path is validated through `normalizeSafeRegistryPath` and confined strictly within `projectDirectory`.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import {
  exportBlockRegistryManifest,
  normalizeSafeRegistryPath,
  parseBlockRegistryManifest,
  planAddRegistryBlock,
  resolveBlockInstallOrder,
  type BlockRegistryManifest,
} from './block-registry';
import { materialStatePath, readMaterialState, sha256, type MaterialState } from './blocks';

export interface BlockGalleryDevBridgeOptions {
  readonly projectDirectory?: string;
  readonly endpointPrefix?: string;
  readonly manifest?: BlockRegistryManifest;
}

export interface BlockGalleryInstallPayload {
  readonly blockName: string;
  readonly manifest?: BlockRegistryManifest | string;
  readonly force?: boolean;
}

export interface BlockGalleryInstallResult {
  readonly ok: boolean;
  readonly blockName: string;
  readonly installedOrder: readonly string[];
  readonly writtenFiles: readonly string[];
  readonly skippedFiles: readonly string[];
  readonly conflictFiles: readonly string[];
  readonly materialState: MaterialState;
  readonly localFiles: Readonly<Record<string, string>>;
}

function isLoopbackAddress(remoteAddress: string | undefined): boolean {
  if (!remoteAddress) return true;
  return (
    remoteAddress === '127.0.0.1' ||
    remoteAddress === '::1' ||
    remoteAddress === '::ffff:127.0.0.1' ||
    remoteAddress === 'localhost'
  );
}

function resolveConfinedPath(projectDir: string, relPath: string): { readonly absTarget: string; readonly normalized: string } | null {
  let normalized: string | null;
  try {
    normalized = normalizeSafeRegistryPath(relPath);
  } catch {
    return null;
  }
  if (!normalized) return null;
  const absRoot = path.resolve(projectDir);
  const absTarget = path.resolve(absRoot, normalized);
  const relFromRoot = path.relative(absRoot, absTarget);
  if (relFromRoot.startsWith('..') || path.isAbsolute(relFromRoot)) {
    return null;
  }
  return { absTarget, normalized };
}

function collectLocalFilesSnapshot(
  projectDir: string,
  requestedPaths: readonly string[],
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rel of requestedPaths.slice(0, 64)) {
    const resolved = resolveConfinedPath(projectDir, rel);
    if (!resolved || !fs.existsSync(resolved.absTarget)) continue;
    const stat = fs.statSync(resolved.absTarget);
    if (stat.isFile() && stat.size <= 512_000) {
      out[resolved.normalized] = fs.readFileSync(resolved.absTarget, 'utf8');
    }
  }
  return out;
}

export function executeBlockGalleryLocalInstall(
  projectDirectory: string,
  defaultManifest: BlockRegistryManifest,
  payload: BlockGalleryInstallPayload,
): BlockGalleryInstallResult {
  const activeManifest =
    payload.manifest !== undefined
      ? parseBlockRegistryManifest(payload.manifest)
      : defaultManifest;

  const dag = resolveBlockInstallOrder(activeManifest, payload.blockName);
  const writtenFiles: string[] = [];
  const skippedFiles: string[] = [];
  const conflictFiles: string[] = [];
  const inspectedPaths = new Set<string>();

  for (const blk of dag.blockOrder) {
    for (const f of blk.files) inspectedPaths.add(f.path);
    const plan = planAddRegistryBlock(projectDirectory, activeManifest, blk.name, { mode: 'install' });
    let nextState = plan.nextState;

    for (const entry of plan.entries) {
      const confined = resolveConfinedPath(projectDirectory, entry.relativePath);
      if (!confined) {
        throw new Error(`Refused out-of-workspace block file path: ${entry.relativePath}`);
      }
      if (entry.action === 'create' || entry.action === 'update' || (entry.action === 'conflict' && payload.force)) {
        fs.mkdirSync(path.dirname(confined.absTarget), { recursive: true });
        fs.writeFileSync(confined.absTarget, entry.content, 'utf8');
        writtenFiles.push(entry.relativePath);
        if (entry.action === 'conflict' && payload.force) {
          const existingBlock = nextState.blocks[blk.name] ?? { version: blk.version, files: {} };
          nextState = {
            ...nextState,
            blocks: {
              ...nextState.blocks,
              [blk.name]: {
                version: blk.version,
                files: {
                  ...existingBlock.files,
                  [entry.relativePath]: sha256(entry.content),
                },
              },
            },
          };
        }
      } else if (entry.action === 'skip') {
        skippedFiles.push(entry.relativePath);
      } else {
        conflictFiles.push(entry.relativePath);
      }
    }

    const stateFile = materialStatePath(projectDirectory);
    fs.writeFileSync(stateFile, `${JSON.stringify(nextState, null, 2)}\n`, 'utf8');
  }

  return {
    ok: conflictFiles.length === 0,
    blockName: payload.blockName,
    installedOrder: dag.blockOrder.map((b) => b.name),
    writtenFiles,
    skippedFiles,
    conflictFiles,
    materialState: readMaterialState(projectDirectory),
    localFiles: collectLocalFilesSnapshot(projectDirectory, [...inspectedPaths]),
  };
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolveBody, rejectBody) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      total += buf.length;
      if (total > 2_097_152) {
        rejectBody(new Error('Block bridge payload exceeds 2 MiB limit'));
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolveBody(text.trim() ? (JSON.parse(text) as Record<string, unknown>) : {});
      } catch (err) {
        rejectBody(err);
      }
    });
    req.on('error', rejectBody);
  });
}

export function createBlockGalleryDevBridgeMiddleware(
  options: BlockGalleryDevBridgeOptions = {},
): (req: IncomingMessage, res: ServerResponse, next: () => void) => void {
  const projectDir = path.resolve(options.projectDirectory ?? process.cwd());
  const prefix = (options.endpointPrefix ?? '/__svadmin/blocks').replace(/\/+$/u, '');
  const bridgeToken = crypto.randomBytes(16).toString('hex');
  let cachedDefaultManifest: BlockRegistryManifest | null = options.manifest ?? null;

  const getDefaultManifest = (): BlockRegistryManifest => {
    if (!cachedDefaultManifest) {
      cachedDefaultManifest = exportBlockRegistryManifest();
    }
    return cachedDefaultManifest;
  };

  return (req, res, next) => {
    const rawUrl = req.url ?? '';
    if (!rawUrl.startsWith(`${prefix}/`)) {
      next();
      return;
    }

    if (!isLoopbackAddress(req.socket?.remoteAddress)) {
      sendJson(res, 403, { ok: false, error: 'Block dev bridge is restricted to local loopback connections.' });
      return;
    }

    if (req.headers['x-svadmin-bridge'] !== '1') {
      sendJson(res, 403, { ok: false, error: 'Missing required x-svadmin-bridge header.' });
      return;
    }

    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const subRoute = parsedUrl.pathname.slice(prefix.length);

    if (req.method === 'GET' && subRoute === '/status') {
      const rawPaths = parsedUrl.searchParams.get('paths') ?? '';
      const requestedPaths = rawPaths
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      const allPaths =
        requestedPaths.length > 0
          ? requestedPaths
          : getDefaultManifest().blocks.flatMap((b) => b.files.map((f) => f.path));

      sendJson(res, 200, {
        ok: true,
        bridgeToken,
        materialState: readMaterialState(projectDir),
        localFiles: collectLocalFilesSnapshot(projectDir, allPaths),
      });
      return;
    }

    if (req.method === 'POST' && subRoute === '/install') {
      const clientToken = req.headers['x-svadmin-bridge-token'];
      if (clientToken !== bridgeToken) {
        sendJson(res, 403, { ok: false, error: 'Invalid or expired x-svadmin-bridge-token.' });
        return;
      }

      void readJsonBody(req)
        .then((body) => {
          const blockName = typeof body['blockName'] === 'string' ? body['blockName'].trim() : '';
          if (!blockName) {
            sendJson(res, 400, { ok: false, error: 'Missing required `blockName`.' });
            return;
          }
          const result = executeBlockGalleryLocalInstall(projectDir, getDefaultManifest(), {
            blockName,
            ...(body['manifest'] !== undefined
              ? { manifest: body['manifest'] as BlockRegistryManifest | string }
              : {}),
            ...(typeof body['force'] === 'boolean' ? { force: body['force'] } : {}),
          });
          sendJson(res, 200, result);
        })
        .catch((err: unknown) => {
          const message = err instanceof Error ? err.message : String(err);
          sendJson(res, 400, { ok: false, error: message });
        });
      return;
    }

    next();
  };
}

export function createBlockGalleryDevBridge(options: BlockGalleryDevBridgeOptions = {}) {
  return {
    name: 'svadmin:block-gallery-dev-bridge',
    apply: 'serve' as const,
    configureServer(server: {
      config?: { root?: string };
      middlewares: {
        use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void;
      };
    }) {
      const resolvedDir = options.projectDirectory ?? server.config?.root ?? process.cwd();
      server.middlewares.use(
        createBlockGalleryDevBridgeMiddleware({
          ...options,
          projectDirectory: resolvedDir,
        }),
      );
    },
  };
}
