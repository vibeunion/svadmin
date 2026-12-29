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

export type DevtoolsEscapeHatchTier =
  | 'level-1-schema'
  | 'level-2-slot'
  | 'level-3-headless'
  | 'level-4-hook';

export interface DevtoolsEscapeAnnotationFinding {
  readonly reason: string;
  readonly validReason: boolean;
}

export interface DevtoolsWritebackSemanticReview {
  readonly formattingOnly: boolean;
  readonly addedTokens: number;
  readonly removedTokens: number;
  readonly highestTier: DevtoolsEscapeHatchTier;
  readonly schemaChanges: readonly string[];
  readonly slotAndGroundingChanges: readonly string[];
  readonly escapeAnnotationsAdded: readonly DevtoolsEscapeAnnotationFinding[];
  readonly unmanagedFetchDetected: boolean;
  readonly mermaidDiagram: string;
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
  semanticReview?: DevtoolsWritebackSemanticReview;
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

function tokenizeForWritebackDiff(source: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  const len = source.length;
  while (i < len) {
    const ch = source.charAt(i);
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f') {
      i += 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '/') {
      i += 2;
      while (i < len && source[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    if (ch === '<' && source.startsWith('<!--', i)) {
      i += 4;
      while (i < len && !source.startsWith('-->', i)) i += 1;
      i += 3;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      const start = i;
      i += 1;
      while (i < len) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      tokens.push(source.slice(start, i));
      continue;
    }
    if (/[A-Za-z0-9_$-]/.test(ch)) {
      const start = i;
      i += 1;
      while (i < len && /[A-Za-z0-9_$-]/.test(source.charAt(i))) i += 1;
      tokens.push(source.slice(start, i));
      continue;
    }
    tokens.push(ch);
    i += 1;
  }
  return tokens;
}

const SCHEMA_MARKERS = [
  'ResourceDefinition',
  'inferFromDatabaseColumns',
  'inferFromJSONSchema',
  'fields',
] as const;

const SLOT_GROUNDING_MARKERS = [
  'AutoTable',
  'AutoForm',
  'SettingsFieldRow',
  'data-svadmin-component',
  'data-svadmin-resource',
  'data-svadmin-field',
] as const;

function hasAdjacentValidEscape(source: string, matchIndex: number): boolean {
  const beforeMatch = source.slice(0, matchIndex);
  const lineStart = beforeMatch.lastIndexOf('\n') + 1;
  const currentLine = source.slice(lineStart, source.indexOf('\n', matchIndex) === -1 ? source.length : source.indexOf('\n', matchIndex));
  const prevLineEnd = Math.max(0, lineStart - 1);
  const prevLineStart = source.slice(0, prevLineEnd).lastIndexOf('\n') + 1;
  const prevLine = lineStart > 0 ? source.slice(prevLineStart, prevLineEnd) : '';
  const markerRe = /@vibe-escape\s*:\s*([^\r\n*]*)/;
  for (const candidate of [currentLine, prevLine]) {
    const m = markerRe.exec(candidate);
    if (m) {
      const reason = (m[1] ?? '').replace(/-->\s*$/, '').trim();
      if (reason.length > 0) return true;
    }
  }
  return false;
}

/**
 * Compute a SeekMoon-style semantic ADE review for an SVAdmin writeback patch:
 * lexical token delta, 4-tier escape-hatch classification, schema/slot changes,
 * unmanaged `fetch`/`axios` detection, and a quoted Mermaid governance flowchart.
 */
export function analyzeWritebackSemanticDiff(
  beforeSource: string,
  afterSource: string,
  filePath = 'patch-target.svelte',
): DevtoolsWritebackSemanticReview {
  const bTokens = tokenizeForWritebackDiff(beforeSource);
  const aTokens = tokenizeForWritebackDiff(afterSource);

  let prefix = 0;
  while (prefix < bTokens.length && prefix < aTokens.length && bTokens[prefix] === aTokens[prefix]) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < bTokens.length - prefix
    && suffix < aTokens.length - prefix
    && bTokens[bTokens.length - 1 - suffix] === aTokens[aTokens.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  const removedTokens = Math.max(0, bTokens.length - prefix - suffix);
  const addedTokens = Math.max(0, aTokens.length - prefix - suffix);
  const formattingOnly = removedTokens === 0 && addedTokens === 0;

  const schemaChanges = SCHEMA_MARKERS.filter((marker) => {
    const beforeHas = beforeSource.includes(marker);
    const afterHas = afterSource.includes(marker);
    return beforeHas !== afterHas || (afterHas && !formattingOnly && beforeSource !== afterSource);
  });

  const slotAndGroundingChanges = SLOT_GROUNDING_MARKERS.filter((marker) => {
    const beforeHas = beforeSource.includes(marker);
    const afterHas = afterSource.includes(marker);
    return beforeHas !== afterHas || (afterHas && !formattingOnly && beforeSource !== afterSource);
  });

  const escapeRe = /@vibe-escape(?:\s*:\s*([^\r\n*]*))?/g;
  const beforeEscapes = [...beforeSource.matchAll(escapeRe)];
  const afterEscapes = [...afterSource.matchAll(escapeRe)];
  const escapeAnnotationsAdded: DevtoolsEscapeAnnotationFinding[] = afterEscapes
    .slice(beforeEscapes.length)
    .map((m) => {
      const reason = (m[1] ?? '').replace(/-->\s*$/, '').trim();
      return { reason, validReason: reason.length > 0 };
    });

  // Detect raw fetch() / axios.* in afterSource unless exempted on the same/previous line.
  let unmanagedFetchDetected = false;
  const rawNetRe = /\b(?:fetch\s*\(|axios\.)/g;
  let netMatch: RegExpExecArray | null = rawNetRe.exec(afterSource);
  while (netMatch !== null) {
    if (!hasAdjacentValidEscape(afterSource, netMatch.index)) {
      unmanagedFetchDetected = true;
      break;
    }
    netMatch = rawNetRe.exec(afterSource);
  }

  const hasLevel3 = /\buse(?:Table|Form)\b/.test(afterSource);
  const hasLevel4 = /\buse[A-Z][A-Za-z0-9_]*\b/.test(afterSource)
    && /\buse(?!Table\b|Form\b)[A-Z][A-Za-z0-9_]*\b/.test(afterSource);
  const highestTier: DevtoolsEscapeHatchTier = hasLevel4
    ? 'level-4-hook'
    : hasLevel3
      ? 'level-3-headless'
      : slotAndGroundingChanges.length > 0
        ? 'level-2-slot'
        : 'level-1-schema';

  const quoteLabel = (text: string): string => `"${text.replaceAll('"', "'").replaceAll('\r', ' ').replaceAll('\n', ' ')}"`;
  const gateLabel = unmanagedFetchDetected
    ? 'BLOCK: unmanaged fetch/axios'
    : escapeAnnotationsAdded.some((e) => !e.validReason)
      ? 'WARN: @vibe-escape missing reason'
      : 'check:vibe-governance';
  const mermaidDiagram = [
    'flowchart LR',
    `  file[${quoteLabel(filePath)}]`,
    `  tier[${quoteLabel(`Tier: ${highestTier}`)}]`,
    `  gate[${quoteLabel(gateLabel)}]`,
    '  file --> tier --> gate',
  ].join('\n');

  return {
    formattingOnly,
    addedTokens,
    removedTokens,
    highestTier,
    schemaChanges,
    slotAndGroundingChanges,
    escapeAnnotationsAdded,
    unmanagedFetchDetected,
    mermaidDiagram,
  };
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
  const semanticReview = analyzeWritebackSemanticDiff(payload.target, payload.replacement, relativePath);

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
      semanticReview,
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
    semanticReview,
  };
}
