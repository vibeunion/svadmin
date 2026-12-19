/**
 * `svadmin-block-registry/v1` — 开放式 JSON 页面区块物料注册中心协议。
 *
 * 支持：
 * 1. 将内置物料集导出为标准 `svadmin-block-registry/v1` JSON 清单（供私有仓库、内网静态站或团队共享）；
 * 2. 从本地 JSON 文件加载第三方/团队自定义页面物料清单，并校验文件相对路径安全（拒绝 `..` 与绝对路径）及 SHA-256 摘要一致性；
 * 3. 复用 `svadmin.materials.json` 冲突保护状态机完成安装、升级与卸载计划计算。
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  BLOCKS,
  MATERIAL_STATE_VERSION,
  materialStatePath,
  readMaterialState,
  sha256,
  type AddBlockPlan,
  type BlockMaterial,
  type BlockPlanEntry,
  type MaterialState,
} from './blocks';

export const BLOCK_REGISTRY_SCHEMA_VERSION = 'svadmin-block-registry/v1';

export interface BlockRegistryFileEntry {
  readonly path: string;
  readonly content: string;
  readonly sha256: string;
}

export interface BlockRegistryItem {
  readonly name: string;
  readonly version: string;
  readonly peerRange: string;
  readonly requires: readonly string[];
  readonly title: string;
  readonly description: string;
  readonly registrationHint: string;
  readonly files: readonly BlockRegistryFileEntry[];
}

export interface BlockRegistryManifest {
  readonly $schemaVersion: typeof BLOCK_REGISTRY_SCHEMA_VERSION;
  readonly name: string;
  readonly generatedAt: string;
  readonly blocks: readonly BlockRegistryItem[];
}

const REGISTRY_BLOCK_NAME_RE = /^[a-z][a-z0-9-]{0,39}$/u;

function isSafeRelativePath(candidate: string): boolean {
  if (!candidate || path.isAbsolute(candidate) || candidate.startsWith('/') || candidate.startsWith('\\')) {
    return false;
  }
  const normalized = path.posix.normalize(candidate.replace(/\\/gu, '/'));
  if (normalized.startsWith('../') || normalized === '..' || normalized.includes('/../')) {
    return false;
  }
  return normalized.length > 0 && normalized !== '.';
}

export function exportBlockRegistryManifest(options: {
  readonly registryName?: string;
  readonly generatedAt?: string;
  readonly materials?: readonly BlockMaterial[];
} = {}): BlockRegistryManifest {
  const materials = options.materials ?? BLOCKS;
  const blocks: BlockRegistryItem[] = materials.map((block) => {
    const fileMap = block.files(block.name);
    const files: BlockRegistryFileEntry[] = Object.entries(fileMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([relPath, content]) => ({
        path: relPath,
        content,
        sha256: sha256(content),
      }));
    return {
      name: block.name,
      version: block.version,
      peerRange: block.peerRange,
      requires: [...block.requires],
      title: block.title,
      description: block.description,
      registrationHint: block.registrationHint,
      files,
    };
  });

  return {
    $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
    name: options.registryName ?? 'svadmin-official-blocks',
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    blocks,
  };
}

export function parseBlockRegistryManifest(rawJson: string): BlockRegistryManifest {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    throw new Error(
      `Invalid block registry JSON: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Invalid block registry manifest: root must be a JSON object');
  }
  const schemaVersion = Reflect.get(parsed, '$schemaVersion');
  if (schemaVersion !== BLOCK_REGISTRY_SCHEMA_VERSION) {
    throw new Error(
      `Unsupported block registry schema "${String(schemaVersion)}"; expected "${BLOCK_REGISTRY_SCHEMA_VERSION}"`,
    );
  }
  const name = Reflect.get(parsed, 'name');
  const generatedAt = Reflect.get(parsed, 'generatedAt');
  const blocksRaw = Reflect.get(parsed, 'blocks');
  if (typeof name !== 'string' || !name.trim()) {
    throw new Error('Invalid block registry manifest: "name" must be a non-empty string');
  }
  if (!Array.isArray(blocksRaw)) {
    throw new Error('Invalid block registry manifest: "blocks" must be an array');
  }

  const seenNames = new Set<string>();
  const blocks: BlockRegistryItem[] = blocksRaw.map((entry, idx) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      throw new Error(`Invalid block entry at index ${idx}`);
    }
    const bName = Reflect.get(entry, 'name');
    const bVersion = Reflect.get(entry, 'version');
    const bPeerRange = Reflect.get(entry, 'peerRange');
    const bRequires = Reflect.get(entry, 'requires');
    const bTitle = Reflect.get(entry, 'title');
    const bDescription = Reflect.get(entry, 'description');
    const bHint = Reflect.get(entry, 'registrationHint');
    const bFiles = Reflect.get(entry, 'files');

    if (typeof bName !== 'string' || !REGISTRY_BLOCK_NAME_RE.test(bName)) {
      throw new Error(`Invalid block name "${String(bName)}" at index ${idx}`);
    }
    if (seenNames.has(bName)) {
      throw new Error(`Duplicate block name "${bName}" in block registry manifest`);
    }
    seenNames.add(bName);

    if (typeof bVersion !== 'string' || !bVersion.trim()) {
      throw new Error(`Invalid version for block "${bName}"`);
    }
    if (typeof bPeerRange !== 'string' || !bPeerRange.trim()) {
      throw new Error(`Invalid peerRange for block "${bName}"`);
    }
    if (!Array.isArray(bRequires) || !bRequires.every((r) => typeof r === 'string' && r.length > 0)) {
      throw new Error(`Invalid requires array for block "${bName}"`);
    }
    if (!Array.isArray(bFiles) || bFiles.length === 0) {
      throw new Error(`Block "${bName}" must declare at least one file`);
    }

    const files: BlockRegistryFileEntry[] = bFiles.map((fEntry, fIdx) => {
      if (typeof fEntry !== 'object' || fEntry === null) {
        throw new Error(`Invalid file entry ${fIdx} in block "${bName}"`);
      }
      const fPath = Reflect.get(fEntry, 'path');
      const fContent = Reflect.get(fEntry, 'content');
      const fSha = Reflect.get(fEntry, 'sha256');
      if (typeof fPath !== 'string' || !isSafeRelativePath(fPath)) {
        throw new Error(`Unsafe or invalid relative path "${String(fPath)}" in block "${bName}"`);
      }
      if (typeof fContent !== 'string') {
        throw new Error(`Missing string content for "${fPath}" in block "${bName}"`);
      }
      const computedSha = sha256(fContent);
      if (typeof fSha === 'string' && fSha.length > 0 && fSha !== computedSha) {
        throw new Error(
          `SHA-256 mismatch for "${fPath}" in block "${bName}": expected ${fSha}, actual ${computedSha}`,
        );
      }
      return {
        path: path.posix.normalize(fPath.replace(/\\/gu, '/')),
        content: fContent,
        sha256: computedSha,
      };
    });

    return {
      name: bName,
      version: bVersion,
      peerRange: bPeerRange,
      requires: bRequires as string[],
      title: typeof bTitle === 'string' && bTitle ? bTitle : bName,
      description: typeof bDescription === 'string' ? bDescription : '',
      registrationHint: typeof bHint === 'string' ? bHint : '',
      files,
    };
  });

  return {
    $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
    name,
    generatedAt: typeof generatedAt === 'string' ? generatedAt : new Date(0).toISOString(),
    blocks,
  };
}

export function loadBlockRegistryFromFile(registryFilePath: string): BlockRegistryManifest {
  const resolved = path.resolve(registryFilePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Block registry file not found: ${resolved}`);
  }
  return parseBlockRegistryManifest(fs.readFileSync(resolved, 'utf8'));
}

export function planAddRegistryBlock(
  projectDirectory: string,
  manifest: BlockRegistryManifest,
  blockName: string,
  options: { mode?: 'install' | 'upgrade' | 'remove' } = {},
): AddBlockPlan {
  if (!fs.existsSync(path.join(projectDirectory, 'package.json'))) {
    throw new Error(`Not a Node project: ${path.join(projectDirectory, 'package.json')} is missing`);
  }
  const block = manifest.blocks.find((item) => item.name === blockName);
  if (!block) {
    const available = manifest.blocks.map((item) => item.name).join(', ') || '(empty)';
    throw new Error(`Unknown block "${blockName}" in registry "${manifest.name}"; available: ${available}`);
  }

  const state = readMaterialState(projectDirectory);
  const installed = state.blocks[block.name];
  const mode = options.mode ?? (installed ? 'upgrade' : 'install');
  if (mode !== 'install' && installed === undefined) {
    throw new Error(`Block "${block.name}" is not installed in ${projectDirectory}`);
  }

  const nextState: MaterialState = {
    version: MATERIAL_STATE_VERSION,
    blocks: { ...state.blocks },
  };
  const entries: BlockPlanEntry[] = [];

  for (const fileSpec of block.files) {
    const relativePath = fileSpec.path;
    const content = fileSpec.content;
    const filePath = path.join(projectDirectory, relativePath);
    const exists = fs.existsSync(filePath);
    const currentHash = exists ? sha256(fs.readFileSync(filePath, 'utf8')) : undefined;
    const installedHash = installed?.files[relativePath];
    const contentHash = fileSpec.sha256;
    const base = { relativePath, filePath, content, exists, ...(installedHash ? { installedHash } : {}) };

    if (mode === 'remove') {
      if (!exists) entries.push({ ...base, action: 'skip' });
      else if (currentHash === installedHash) entries.push({ ...base, action: 'update' });
      else entries.push({ ...base, action: 'conflict' });
      continue;
    }

    if (!exists) entries.push({ ...base, action: 'create' });
    else if (currentHash === contentHash) entries.push({ ...base, action: 'skip' });
    else if (installedHash === undefined) entries.push({ ...base, action: 'conflict' });
    else if (currentHash === installedHash) entries.push({ ...base, action: 'update' });
    else entries.push({ ...base, action: 'conflict' });
  }

  const previousFiles = installed?.files ?? {};
  const removed = new Set(
    entries
      .filter((entry) => mode === 'remove' && (entry.action === 'update' || entry.action === 'skip'))
      .map((entry) => entry.relativePath),
  );
  const ownedFiles: Record<string, string> = {};
  for (const [file, hash] of Object.entries(previousFiles)) {
    if (!removed.has(file)) ownedFiles[file] = hash;
  }
  if (mode !== 'remove') {
    for (const entry of entries) {
      if (entry.action !== 'conflict') ownedFiles[entry.relativePath] = sha256(entry.content);
    }
  }
  const conflicted = entries.some((entry) => entry.action === 'conflict');
  const keepBlock = mode === 'remove'
    ? conflicted && installed !== undefined
    : Object.keys(ownedFiles).length > 0;
  const blocks = Object.fromEntries(Object.entries(nextState.blocks).filter(([name]) => name !== block.name));
  if (keepBlock) {
    blocks[block.name] = {
      version: conflicted && installed !== undefined ? installed.version : block.version,
      files: ownedFiles,
    };
  }
  nextState.blocks = blocks;

  return {
    projectDirectory,
    blockName: block.name,
    version: block.version,
    peerRange: block.peerRange,
    requires: block.requires,
    mode,
    entries,
    statePath: materialStatePath(projectDirectory),
    nextState,
    registrationHint: block.registrationHint,
  };
}

export interface FetchRemoteBlockRegistryOptions {
  /** 可选整包清单完整性校验摘要（支持 64 位十六进制、`sha256:<hex>` 或 SRI `sha256-<base64>`）。 */
  readonly expectedSha256?: string;
  readonly timeoutMs?: number;
  readonly maxBytes?: number;
  readonly fetchImpl?: typeof fetch;
}

export interface ResolvedBlockDependencies {
  readonly blockOrder: readonly BlockRegistryItem[];
  readonly externalPackages: readonly string[];
}

export type BlockDiffStatus =
  | 'unchanged'
  | 'added'
  | 'registry-updated'
  | 'locally-modified'
  | 'diverged';

export interface BlockFileDiff {
  readonly relativePath: string;
  readonly status: BlockDiffStatus;
  readonly unifiedDiff: string;
}

export function isRemoteRegistryUrl(candidate: string): boolean {
  return /^https?:\/\//iu.test(candidate.trim());
}

function assertAllowedRemoteRegistryUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch (err) {
    throw new Error(`Invalid block registry URL "${rawUrl}"`, { cause: err });
  }
  if (parsed.protocol === 'https:') return parsed;
  if (
    parsed.protocol === 'http:' &&
    (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1' || parsed.hostname === '[::1]')
  ) {
    return parsed;
  }
  throw new Error(
    `Remote block registry URL must use HTTPS (or loopback HTTP for local testing): "${rawUrl}"`,
  );
}

function normalizeExpectedSha256Hex(rawExpected: string): string {
  const trimmed = rawExpected.trim();
  if (/^[0-9a-f]{64}$/iu.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (/^sha256:[0-9a-f]{64}$/iu.test(trimmed)) {
    return trimmed.slice('sha256:'.length).toLowerCase();
  }
  if (trimmed.startsWith('sha256-')) {
    const b64 = trimmed.slice('sha256-'.length);
    const hex = Buffer.from(b64, 'base64').toString('hex');
    if (hex.length === 64) return hex.toLowerCase();
  }
  throw new Error(
    `Invalid expectedSha256 format "${rawExpected}"; expected 64-char hex or SRI sha256-<base64>`,
  );
}

export async function fetchRemoteBlockRegistry(
  url: string,
  options: FetchRemoteBlockRegistryOptions = {},
): Promise<BlockRegistryManifest> {
  const parsedUrl = assertAllowedRemoteRegistryUrl(url);
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = Math.max(200, Math.trunc(options.timeoutMs ?? 10_000));
  const maxBytes = Math.max(4096, Math.trunc(options.maxBytes ?? 5 * 1024 * 1024));
  const expectedHex = options.expectedSha256
    ? normalizeExpectedSha256Hex(options.expectedSha256)
    : undefined;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let rawBody: string;
  try {
    const response = await fetchFn(parsedUrl.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Remote block registry responded with HTTP ${response.status}`);
    }
    rawBody = await response.text();
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Remote block registry request timed out after ${timeoutMs}ms`, { cause: err });
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  if (Buffer.byteLength(rawBody, 'utf8') > maxBytes) {
    throw new Error(`Remote block registry manifest exceeds maximum size (${maxBytes} bytes)`);
  }
  if (expectedHex !== undefined) {
    const actualHex = sha256(rawBody);
    if (actualHex !== expectedHex) {
      throw new Error(
        `Remote block registry integrity check failed: expected ${expectedHex}, actual ${actualHex}`,
      );
    }
  }
  return parseBlockRegistryManifest(rawBody);
}

/**
 * 解析区块在清单内的拓扑依赖安装顺序（支持 `block:<name>` 或直接引用同清单内区块名，自动检测循环依赖）。
 */
export function resolveBlockInstallOrder(
  manifest: BlockRegistryManifest,
  targetBlockName: string,
): ResolvedBlockDependencies {
  const byName = new Map(manifest.blocks.map((b) => [b.name, b]));
  const rootBlock = byName.get(targetBlockName);
  if (!rootBlock) {
    const available = manifest.blocks.map((b) => b.name).join(', ') || '(empty)';
    throw new Error(`Unknown block "${targetBlockName}" in registry "${manifest.name}"; available: ${available}`);
  }

  const ordered: BlockRegistryItem[] = [];
  const externalPackages = new Set<string>();
  const visiting = new Set<string>();
  const visited = new Set<string>();

  function visit(block: BlockRegistryItem, chain: readonly string[]): void {
    if (visited.has(block.name)) return;
    if (visiting.has(block.name)) {
      throw new Error(`Circular block dependency detected: ${[...chain, block.name].join(' -> ')}`);
    }
    visiting.add(block.name);
    for (const req of block.requires) {
      if (req.startsWith('block:')) {
        const depName = req.slice('block:'.length);
        const depBlock = byName.get(depName);
        if (!depBlock) {
          throw new Error(`Block "${block.name}" requires missing registry block "${depName}"`);
        }
        visit(depBlock, [...chain, block.name]);
      } else {
        const sibling = byName.get(req);
        if (sibling && sibling.name !== block.name) {
          visit(sibling, [...chain, block.name]);
        } else {
          externalPackages.add(req);
        }
      }
    }
    visiting.delete(block.name);
    visited.add(block.name);
    ordered.push(block);
  }

  visit(rootBlock, []);
  return {
    blockOrder: ordered,
    externalPackages: [...externalPackages],
  };
}

function buildUnifiedLineDiff(relativePath: string, localText: string, registryText: string): string {
  if (localText === registryText) return '';
  const oldLines = localText.length === 0 ? [] : localText.replace(/\r\n/gu, '\n').replace(/\n$/u, '').split('\n');
  const newLines = registryText.length === 0 ? [] : registryText.replace(/\r\n/gu, '\n').replace(/\n$/u, '').split('\n');

  const m = oldLines.length;
  const n = newLines.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      const rowI = dp[i];
      const rowNext = dp[i + 1];
      if (!rowI || !rowNext) continue;
      if (oldLines[i] === newLines[j]) {
        rowI[j] = (rowNext[j + 1] ?? 0) + 1;
      } else {
        rowI[j] = Math.max(rowNext[j] ?? 0, rowI[j + 1] ?? 0);
      }
    }
  }

  const hunks: string[] = [
    `--- a/${relativePath}`,
    `+++ b/${relativePath}`,
    `@@ -1,${m} +1,${n} @@`,
  ];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (oldLines[i] === newLines[j]) {
      hunks.push(` ${oldLines[i] ?? ''}`);
      i += 1;
      j += 1;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      hunks.push(`-${oldLines[i] ?? ''}`);
      i += 1;
    } else {
      hunks.push(`+${newLines[j] ?? ''}`);
      j += 1;
    }
  }
  while (i < m) {
    hunks.push(`-${oldLines[i] ?? ''}`);
    i += 1;
  }
  while (j < n) {
    hunks.push(`+${newLines[j] ?? ''}`);
    j += 1;
  }
  return `${hunks.join('\n')}\n`;
}

/**
 * 对比项目本地已安装/已修改的物料文件与注册表目标版本，输出结构化状态与 Unified Diff 补丁预览。
 */
export function diffInstalledRegistryBlock(
  projectDirectory: string,
  manifest: BlockRegistryManifest,
  blockName: string,
): readonly BlockFileDiff[] {
  const block = manifest.blocks.find((item) => item.name === blockName);
  if (!block) {
    const available = manifest.blocks.map((item) => item.name).join(', ') || '(empty)';
    throw new Error(`Unknown block "${blockName}" in registry "${manifest.name}"; available: ${available}`);
  }
  const state = readMaterialState(projectDirectory);
  const installed = state.blocks[block.name];

  return block.files.map((fileSpec): BlockFileDiff => {
    const absPath = path.join(projectDirectory, fileSpec.path);
    const exists = fs.existsSync(absPath);
    if (!exists) {
      return {
        relativePath: fileSpec.path,
        status: 'added',
        unifiedDiff: buildUnifiedLineDiff(fileSpec.path, '', fileSpec.content),
      };
    }
    const localContent = fs.readFileSync(absPath, 'utf8');
    const localHash = sha256(localContent);
    if (localHash === fileSpec.sha256) {
      return {
        relativePath: fileSpec.path,
        status: 'unchanged',
        unifiedDiff: '',
      };
    }
    const installedHash = installed?.files[fileSpec.path];
    let status: BlockDiffStatus;
    if (installedHash === undefined) {
      status = 'diverged';
    } else if (localHash === installedHash) {
      status = 'registry-updated';
    } else if (installedHash === fileSpec.sha256) {
      status = 'locally-modified';
    } else {
      status = 'diverged';
    }
    return {
      relativePath: fileSpec.path,
      status,
      unifiedDiff: buildUnifiedLineDiff(fileSpec.path, localContent, fileSpec.content),
    };
  });
}
