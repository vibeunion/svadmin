import fs from 'node:fs';
import path from 'node:path';

export const SVADMIN_WRITEBACK_MARKER = '[SVADMIN_WRITEBACK_PATCH]' as const;

export interface DevtoolsWritebackPayload {
  marker?: string;
  patch?: string;
  agentPrompt?: string;
  file: string;
  target: string;
  replacement: string;
  dryRun?: boolean;
}

export interface DevtoolsWritebackResult {
  ok: true;
  applied: boolean;
  dryRun: boolean;
  changed: boolean;
  file: string;
  preview?: string;
  before?: string;
  after?: string;
}

export class WritebackHttpError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = 'WritebackHttpError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isInsideRoot(canonicalRoot: string, candidate: string): boolean {
  const prefix = canonicalRoot.endsWith(path.sep) ? canonicalRoot : `${canonicalRoot}${path.sep}`;
  return candidate.startsWith(prefix);
}

/**
 * Resolve a relative writeback path strictly within `rootDir`, rejecting any `..`
 * traversal, absolute paths, null bytes, or symlinks escaping workspace root.
 */
export function resolveJailedWritebackPath(
  rootDir: string,
  requestedPath: string,
): { realPath: string; relativePath: string } {
  if (typeof requestedPath !== 'string' || !requestedPath.trim()) {
    throw new WritebackHttpError(400, 'invalid_path', 'Target file path must be a non-empty relative path.');
  }
  if (requestedPath.includes('\0')) {
    throw new WritebackHttpError(403, 'invalid_path', 'Target file path contains null bytes.');
  }

  const trimmed = requestedPath.trim();
  if (
    path.isAbsolute(trimmed)
    || trimmed.startsWith('/')
    || trimmed.startsWith('\\')
    || /^[A-Za-z]:/.test(trimmed)
  ) {
    throw new WritebackHttpError(
      403,
      'absolute_path_denied',
      'Absolute paths are not allowed; provide a path relative to workspace root.',
    );
  }

  const segments = trimmed.split(/[/\\]+/).filter((seg) => seg.length > 0 && seg !== '.');
  if (segments.length === 0 || trimmed.endsWith('/') || trimmed.endsWith('\\')) {
    throw new WritebackHttpError(400, 'invalid_path', 'Target file path must point to a file.');
  }
  if (segments.some((seg) => seg === '..')) {
    throw new WritebackHttpError(403, 'path_traversal_denied', 'Path traversal ("..") is not allowed.');
  }

  let canonicalRoot: string;
  try {
    canonicalRoot = fs.realpathSync(path.resolve(rootDir));
  } catch {
    throw new WritebackHttpError(500, 'invalid_root', 'Workspace root does not exist.');
  }

  // Walk every existing segment to reject symlinks escaping workspace root.
  let current = canonicalRoot;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (!seg) continue;
    current = path.join(current, seg);
    if (!isInsideRoot(canonicalRoot, current)) {
      throw new WritebackHttpError(403, 'path_traversal_denied', 'Resolved path escapes workspace root.');
    }
    if (!fs.existsSync(current)) {
      throw new WritebackHttpError(404, 'file_not_found', `Target file not found: ${segments.join('/')}`);
    }
    const stat = fs.lstatSync(current);
    const resolvedSeg = fs.realpathSync(current);
    if (!isInsideRoot(canonicalRoot, resolvedSeg)) {
      throw new WritebackHttpError(
        403,
        'symlink_escape_denied',
        'Symlink target escapes workspace root.',
      );
    }
    if (i === segments.length - 1) {
      const targetStat = stat.isSymbolicLink() ? fs.statSync(resolvedSeg) : stat;
      if (!targetStat.isFile()) {
        throw new WritebackHttpError(400, 'not_a_file', 'Writeback target must be a regular file.');
      }
      return {
        realPath: resolvedSeg,
        relativePath: path.relative(canonicalRoot, resolvedSeg).split(path.sep).join('/'),
      };
    }
  }

  throw new WritebackHttpError(400, 'invalid_path', 'Target file path could not be resolved.');
}

/**
 * Validate a `[SVADMIN_WRITEBACK_PATCH]` JSON payload before path resolution or file I/O.
 */
export function validateWritebackPayload(raw: unknown): DevtoolsWritebackPayload {
  if (!isPlainRecord(raw)) {
    throw new WritebackHttpError(400, 'invalid_payload', 'Writeback payload must be a JSON object.');
  }

  const marker = typeof raw['marker'] === 'string' ? raw['marker'].trim() : undefined;
  const patch = typeof raw['patch'] === 'string' ? raw['patch'] : undefined;
  const agentPrompt = typeof raw['agentPrompt'] === 'string' ? raw['agentPrompt'] : undefined;
  const hasValidMarker =
    marker === SVADMIN_WRITEBACK_MARKER
    || (patch !== undefined && patch.includes(SVADMIN_WRITEBACK_MARKER))
    || (agentPrompt !== undefined && agentPrompt.includes(SVADMIN_WRITEBACK_MARKER));

  if (!hasValidMarker) {
    throw new WritebackHttpError(
      400,
      'invalid_writeback_patch',
      `Writeback payload must include ${SVADMIN_WRITEBACK_MARKER} marker or patch header.`,
    );
  }

  const rawFile = raw['file'] ?? raw['targetFile'];
  if (typeof rawFile !== 'string' || !rawFile.trim()) {
    throw new WritebackHttpError(400, 'missing_file', 'Writeback payload requires a relative target file path.');
  }

  const target = raw['target'];
  if (typeof target !== 'string' || target.length === 0) {
    throw new WritebackHttpError(400, 'missing_target', 'Writeback payload requires a non-empty target block.');
  }

  const replacement = raw['replacement'];
  if (typeof replacement !== 'string') {
    throw new WritebackHttpError(400, 'missing_replacement', 'Writeback payload requires a string replacement block.');
  }

  if (raw['dryRun'] !== undefined && typeof raw['dryRun'] !== 'boolean') {
    throw new WritebackHttpError(400, 'invalid_dry_run', 'dryRun must be a boolean.');
  }

  return {
    ...(marker !== undefined ? { marker } : {}),
    ...(patch !== undefined ? { patch } : {}),
    ...(agentPrompt !== undefined ? { agentPrompt } : {}),
    file: rawFile,
    target,
    replacement,
    dryRun: raw['dryRun'] === true,
  };
}

function writeFileAtomic(filePath: string, content: string, mode: number): void {
  const dir = path.dirname(filePath);
  const tmpName = `.svadmin-writeback-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.tmp`;
  const tmpPath = path.join(dir, tmpName);
  try {
    fs.writeFileSync(tmpPath, content, { encoding: 'utf8', mode });
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore cleanup error
    }
    throw err;
  }
}

/**
 * Validate and apply (or preview when `dryRun` is true) a `[SVADMIN_WRITEBACK_PATCH]`
 * payload strictly inside `rootDir` using atomic temp-file rename.
 */
export function applyWritebackPatch(rootDir: string, rawPayload: unknown): DevtoolsWritebackResult {
  const payload = validateWritebackPayload(rawPayload);
  const { realPath, relativePath } = resolveJailedWritebackPath(rootDir, payload.file);

  const original = fs.readFileSync(realPath, 'utf8');
  const firstIdx = original.indexOf(payload.target);
  if (firstIdx === -1) {
    throw new WritebackHttpError(
      409,
      'target_not_found',
      `Target block was not found in ${relativePath}.`,
    );
  }
  if (original.indexOf(payload.target, firstIdx + 1) !== -1) {
    throw new WritebackHttpError(
      409,
      'ambiguous_target',
      `Target block matched multiple locations in ${relativePath}; provide a more specific target block.`,
    );
  }

  const nextContent =
    original.slice(0, firstIdx)
    + payload.replacement
    + original.slice(firstIdx + payload.target.length);
  const changed = nextContent !== original;

  if (payload.dryRun) {
    return {
      ok: true,
      applied: false,
      dryRun: true,
      changed,
      file: relativePath,
      preview: nextContent,
      before: payload.target,
      after: payload.replacement,
    };
  }

  const stat = fs.statSync(realPath);
  writeFileAtomic(realPath, nextContent, stat.mode);

  return {
    ok: true,
    applied: true,
    dryRun: false,
    changed,
    file: relativePath,
  };
}
