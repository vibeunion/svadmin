/**
 * `@svadmin/core/block-registry` — 跨 CLI（`@svadmin/create`）与浏览器画廊（`@svadmin/ui/block-gallery`）共享的
 * `svadmin-block-registry/v1` 页面区块注册表 TypeBox JSON Schema、纯 TS SHA-256 摘要校验、拓扑依赖解析与内存级 Unified Diff 引擎。
 *
 * 严格保持零 Node 内置模块（`node:fs`/`node:crypto`）与零 Svelte 编译器依赖，可直接在现代浏览器、SSR 与 CLI 中同构运行。
 */
import { Type, type Static } from 'typebox';
import { Value } from 'typebox/value';

export const BLOCK_REGISTRY_SCHEMA_VERSION = 'svadmin-block-registry/v1' as const;
export const BLOCK_REGISTRY_SCHEMA_ID = 'urn:svadmin:schema:block-registry:v1' as const;
export const BLOCK_REGISTRY_JSON_SCHEMA_DIALECT = 'draft/2020-12' as const;
export const MATERIAL_STATE_SCHEMA_VERSION = 1 as const;

export const BlockRegistryCategorySchema = Type.Union([
  Type.Literal('list'),
  Type.Literal('form'),
  Type.Literal('dashboard'),
  Type.Literal('detail'),
  Type.Literal('ai'),
  Type.Literal('settings'),
  Type.Literal('workflow'),
]);

export type BlockRegistryCategory = Static<typeof BlockRegistryCategorySchema>;

export const BlockRegistryFileEntrySchema = Type.Object(
  {
    path: Type.String({ minLength: 1 }),
    content: Type.String(),
    sha256: Type.String({ pattern: '^[0-9a-f]{64}$' }),
  },
  { additionalProperties: false },
);

export interface BlockRegistryFileEntry {
  readonly path: string;
  readonly content: string;
  readonly sha256: string;
}

export const BlockRegistryItemSchema = Type.Object(
  {
    name: Type.String({ pattern: '^[a-z][a-z0-9-]{0,39}$' }),
    version: Type.String({ minLength: 1 }),
    peerRange: Type.String({ minLength: 1 }),
    requires: Type.Array(Type.String({ minLength: 1 })),
    title: Type.String({ minLength: 1 }),
    titleZh: Type.Optional(Type.String()),
    description: Type.String(),
    descriptionZh: Type.Optional(Type.String()),
    category: Type.Optional(BlockRegistryCategorySchema),
    tags: Type.Optional(Type.Array(Type.String({ minLength: 1 }))),
    registrationHint: Type.String(),
    files: Type.Array(BlockRegistryFileEntrySchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

export interface BlockRegistryItem {
  readonly name: string;
  readonly version: string;
  readonly peerRange: string;
  readonly requires: readonly string[];
  readonly title: string;
  readonly titleZh?: string;
  readonly description: string;
  readonly descriptionZh?: string;
  readonly category?: BlockRegistryCategory;
  readonly tags?: readonly string[];
  readonly registrationHint: string;
  readonly files: readonly BlockRegistryFileEntry[];
}

export const BlockRegistryManifestSchema = Type.Object(
  {
    $schema: Type.Optional(Type.String()),
    $schemaVersion: Type.Literal(BLOCK_REGISTRY_SCHEMA_VERSION),
    name: Type.String({ minLength: 1 }),
    generatedAt: Type.String(),
    blocks: Type.Array(BlockRegistryItemSchema),
  },
  {
    $id: BLOCK_REGISTRY_SCHEMA_ID,
    additionalProperties: false,
  },
);

export interface BlockRegistryManifest {
  readonly $schema?: string;
  readonly $schemaVersion: typeof BLOCK_REGISTRY_SCHEMA_VERSION;
  readonly name: string;
  readonly generatedAt: string;
  readonly blocks: readonly BlockRegistryItem[];
}

export const InstalledMaterialEntrySchema = Type.Object(
  {
    version: Type.String({ minLength: 1 }),
    files: Type.Record(Type.String(), Type.String({ pattern: '^[0-9a-f]{64}$' })),
  },
  { additionalProperties: false },
);

export const MaterialStateSchema = Type.Object(
  {
    version: Type.Literal(MATERIAL_STATE_SCHEMA_VERSION),
    blocks: Type.Record(Type.String(), InstalledMaterialEntrySchema),
  },
  { additionalProperties: false },
);

export interface InstalledMaterialSnapshot {
  readonly version: string;
  readonly files: Readonly<Record<string, string>>;
}

export interface MaterialStateSnapshot {
  readonly version: typeof MATERIAL_STATE_SCHEMA_VERSION;
  readonly blocks: Readonly<Record<string, InstalledMaterialSnapshot>>;
}

/** 导出标准 JSON Schema 描述对象，供静态 JSON 清单 `$schema` 字段与编辑器契约校验使用。 */
export function exportBlockRegistryJsonSchema(): Record<string, unknown> {
  return {
    $id: BLOCK_REGISTRY_SCHEMA_ID,
    dialect: BLOCK_REGISTRY_JSON_SCHEMA_DIALECT,
    title: 'SVAdmin Block Registry Manifest v1',
    description: 'Declarative page block material registry manifest consumed by @svadmin/create and BlockGalleryShowcase.',
    ...Value.Clone(BlockRegistryManifestSchema),
  };
}

// ─── 纯 TypeScript FIPS 180-4 SHA-256（浏览器与 Node/Bun 同步零依赖一致输出） ───

const SHA256_K = new Int32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr32(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

export function sha256Hex(content: string): string {
  const bytes = new TextEncoder().encode(content);
  const len = bytes.length;
  const totalLen = Math.ceil((len + 9) / 64) * 64;
  const padded = new Uint8Array(totalLen);
  padded.set(bytes);
  padded[len] = 0x80;

  const view = new DataView(padded.buffer);
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;
  view.setUint32(totalLen - 8, bitLenHi, false);
  view.setUint32(totalLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Int32Array(64);

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getInt32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const w15 = w[i - 15] ?? 0;
      const w2 = w[i - 2] ?? 0;
      const s0 = rotr32(w15, 7) ^ rotr32(w15, 18) ^ (w15 >>> 3);
      const s1 = rotr32(w2, 17) ^ rotr32(w2, 19) ^ (w2 >>> 10);
      w[i] = ((w[i - 16] ?? 0) + s0 + (w[i - 7] ?? 0) + s1) | 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const bigS1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + bigS1 + ch + (SHA256_K[i] ?? 0) + (w[i] ?? 0)) | 0;
      const bigS0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (bigS0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
    h5 = (h5 + f) | 0;
    h6 = (h6 + g) | 0;
    h7 = (h7 + h) | 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((word) => (word >>> 0).toString(16).padStart(8, '0'))
    .join('');
}

function decodeBase64ToHex(b64: string): string | null {
  try {
    const binary = typeof globalThis.atob === 'function' ? globalThis.atob(b64) : '';
    if (!binary) return null;
    const out: string[] = [];
    for (let i = 0; i < binary.length; i += 1) {
      out.push(binary.charCodeAt(i).toString(16).padStart(2, '0'));
    }
    return out.join('');
  } catch {
    return null;
  }
}

export function normalizeExpectedSha256Hex(rawExpected: string): string {
  const trimmed = rawExpected.trim();
  if (/^[0-9a-f]{64}$/iu.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (/^sha256:[0-9a-f]{64}$/iu.test(trimmed)) {
    return trimmed.slice('sha256:'.length).toLowerCase();
  }
  if (trimmed.startsWith('sha256-')) {
    const hex = decodeBase64ToHex(trimmed.slice('sha256-'.length));
    if (hex && hex.length === 64) return hex.toLowerCase();
  }
  throw new Error(
    `Invalid expectedSha256 format "${rawExpected}"; expected 64-char hex or SRI sha256-<base64>`,
  );
}

const REGISTRY_BLOCK_NAME_RE = /^[a-z][a-z0-9-]{0,39}$/u;

export function normalizeSafeRegistryPath(candidate: string): string | null {
  if (!candidate || candidate.startsWith('/') || candidate.startsWith('\\') || /^[A-Za-z]:/u.test(candidate)) {
    return null;
  }
  const segments = candidate.replace(/\\/gu, '/').split('/');
  const stack: string[] = [];
  for (const seg of segments) {
    if (!seg || seg === '.') continue;
    if (seg === '..') return null;
    stack.push(seg);
  }
  return stack.length > 0 ? stack.join('/') : null;
}

/** 按区块名称与依赖特征推导规范化分类标签。 */
export function inferBlockRegistryCategory(item: {
  readonly name: string;
  readonly category?: BlockRegistryCategory | undefined;
  readonly requires?: readonly string[] | undefined;
}): BlockRegistryCategory {
  if (item.category) return item.category;
  const n = item.name.toLowerCase();
  if (n.includes('copilot') || n.includes('ai') || n.includes('generative') || item.requires?.includes('@svadmin/ai-elements')) {
    return 'ai';
  }
  if (n.includes('workflow')) return 'workflow';
  if (n.includes('setting')) return 'settings';
  if (n.includes('form')) return 'form';
  if (n.includes('detail') || n.includes('profile') || n === 'user-info' || n === 'result' || n === 'exception') {
    return 'detail';
  }
  if (n.includes('dashboard') || n.includes('monitor') || n.includes('analysis') || item.requires?.includes('@svadmin/charts')) {
    return 'dashboard';
  }
  return 'list';
}

const VALID_CATEGORIES = new Set<BlockRegistryCategory>([
  'list',
  'form',
  'dashboard',
  'detail',
  'ai',
  'settings',
  'workflow',
]);

/**
 * 解析并校验 `svadmin-block-registry/v1` 清单（支持传入 JSON 字符串或已反序列化对象），
 * 同时执行路径穿越拦截、SHA-256 逐文件摘要校验与 TypeBox JSON Schema 契约验证。
 */
export function parseBlockRegistryManifest(rawJsonOrObject: string | unknown): BlockRegistryManifest {
  let parsed: unknown;
  if (typeof rawJsonOrObject === 'string') {
    try {
      parsed = JSON.parse(rawJsonOrObject);
    } catch (err) {
      throw new Error(
        `Invalid block registry JSON: ${err instanceof Error ? err.message : String(err)}`,
        { cause: err },
      );
    }
  } else {
    parsed = rawJsonOrObject;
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
  const schemaUrl = Reflect.get(parsed, '$schema');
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
    const bTitleZh = Reflect.get(entry, 'titleZh');
    const bDescription = Reflect.get(entry, 'description');
    const bDescriptionZh = Reflect.get(entry, 'descriptionZh');
    const bCategory = Reflect.get(entry, 'category');
    const bTags = Reflect.get(entry, 'tags');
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
    if (bCategory !== undefined && (typeof bCategory !== 'string' || !VALID_CATEGORIES.has(bCategory as BlockRegistryCategory))) {
      throw new Error(`Invalid category "${String(bCategory)}" for block "${bName}"`);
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
      const safePath = typeof fPath === 'string' ? normalizeSafeRegistryPath(fPath) : null;
      if (!safePath) {
        throw new Error(`Unsafe or invalid relative path "${String(fPath)}" in block "${bName}"`);
      }
      if (typeof fContent !== 'string') {
        throw new Error(`Missing string content for "${safePath}" in block "${bName}"`);
      }
      const computedSha = sha256Hex(fContent);
      if (typeof fSha === 'string' && fSha.length > 0 && fSha.toLowerCase() !== computedSha) {
        throw new Error(
          `SHA-256 mismatch for "${safePath}" in block "${bName}": expected ${fSha}, actual ${computedSha}`,
        );
      }
      return {
        path: safePath,
        content: fContent,
        sha256: computedSha,
      };
    });

    const requires = bRequires as string[];
    const explicitCategory = typeof bCategory === 'string' ? (bCategory as BlockRegistryCategory) : undefined;
    const tags =
      Array.isArray(bTags) && bTags.every((t) => typeof t === 'string' && t.length > 0)
        ? (bTags as string[])
        : undefined;

    return {
      name: bName,
      version: bVersion,
      peerRange: bPeerRange,
      requires,
      title: typeof bTitle === 'string' && bTitle ? bTitle : bName,
      ...(typeof bTitleZh === 'string' && bTitleZh ? { titleZh: bTitleZh } : {}),
      description: typeof bDescription === 'string' ? bDescription : '',
      ...(typeof bDescriptionZh === 'string' && bDescriptionZh ? { descriptionZh: bDescriptionZh } : {}),
      ...(explicitCategory ? { category: explicitCategory } : {}),
      ...(tags ? { tags } : {}),
      registrationHint: typeof bHint === 'string' ? bHint : '',
      files,
    };
  });

  const normalized: BlockRegistryManifest = {
    ...(typeof schemaUrl === 'string' && schemaUrl ? { $schema: schemaUrl } : {}),
    $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
    name,
    generatedAt: typeof generatedAt === 'string' ? generatedAt : new Date(0).toISOString(),
    blocks,
  };

  if (!Value.Check(BlockRegistryManifestSchema, normalized)) {
    const firstIssue = [...Value.Errors(BlockRegistryManifestSchema, normalized)][0];
    throw new Error(
      `Block registry manifest failed JSON Schema check${firstIssue ? `: ${firstIssue.message}` : ''}`,
    );
  }

  return normalized;
}

export interface FetchBlockRegistryOptions {
  /** 可选整包清单完整性校验摘要（支持 64 位十六进制、`sha256:<hex>` 或 SRI `sha256-<base64>`）。 */
  readonly expectedSha256?: string;
  readonly timeoutMs?: number;
  readonly maxBytes?: number;
  /** 允许浏览器端拉取同源静态相对路径（如 `/registry/blocks.v1.json`）；CLI 默认 `false`。 */
  readonly allowRelativeUrl?: boolean;
  readonly fetchImpl?: typeof fetch;
}

export function isRemoteRegistryUrl(candidate: string): boolean {
  return /^https?:\/\//iu.test(candidate.trim());
}

function resolveAllowedRegistryFetchUrl(rawUrl: string, allowRelativeUrl: boolean): string {
  const trimmed = rawUrl.trim();
  if (allowRelativeUrl && (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('../')) && !trimmed.startsWith('//')) {
    return trimmed;
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch (err) {
    throw new Error(`Invalid block registry URL "${rawUrl}"`, { cause: err });
  }
  if (parsed.protocol === 'https:') return parsed.toString();
  if (
    parsed.protocol === 'http:' &&
    (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1' || parsed.hostname === '[::1]')
  ) {
    return parsed.toString();
  }
  throw new Error(
    `Remote block registry URL must use HTTPS (or loopback HTTP for local testing): "${rawUrl}"`,
  );
}

export async function fetchBlockRegistryManifest(
  url: string,
  options: FetchBlockRegistryOptions = {},
): Promise<BlockRegistryManifest> {
  const fetchTarget = resolveAllowedRegistryFetchUrl(url, Boolean(options.allowRelativeUrl));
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
    const response = await fetchFn(fetchTarget, {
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

  const byteLen = new TextEncoder().encode(rawBody).byteLength;
  if (byteLen > maxBytes) {
    throw new Error(`Remote block registry manifest exceeds maximum size (${maxBytes} bytes)`);
  }
  if (expectedHex !== undefined) {
    const actualHex = sha256Hex(rawBody);
    if (actualHex !== expectedHex) {
      throw new Error(
        `Remote block registry integrity check failed: expected ${expectedHex}, actual ${actualHex}`,
      );
    }
  }
  return parseBlockRegistryManifest(rawBody);
}

export interface ResolvedBlockDependencies {
  readonly blockOrder: readonly BlockRegistryItem[];
  readonly externalPackages: readonly string[];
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
  readonly registrySha256: string;
  readonly localSha256?: string;
  readonly installedSha256?: string;
  readonly addedLines: number;
  readonly removedLines: number;
}

export function buildUnifiedLineDiff(relativePath: string, localText: string, registryText: string): string {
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

export function countUnifiedDiffChanges(unifiedDiff: string): {
  readonly addedLines: number;
  readonly removedLines: number;
} {
  if (!unifiedDiff) return { addedLines: 0, removedLines: 0 };
  let addedLines = 0;
  let removedLines = 0;
  for (const line of unifiedDiff.split('\n')) {
    if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('@@')) continue;
    if (line.startsWith('+')) addedLines += 1;
    else if (line.startsWith('-')) removedLines += 1;
  }
  return { addedLines, removedLines };
}

/**
 * 纯内存级 `--diff` 比对引擎：对比项目当前文件内容、`svadmin.materials.json` 安装快照与注册表目标版本，
 * 输出与 `@svadmin/create add block --diff` 100% 一致的状态枚举及 Unified Diff 补丁。
 */
export function diffRegistryBlockFiles(options: {
  readonly manifest: BlockRegistryManifest;
  readonly blockName: string;
  readonly localFiles?: Readonly<Record<string, string>>;
  readonly materialState?: MaterialStateSnapshot;
}): readonly BlockFileDiff[] {
  const { manifest, blockName, localFiles = {}, materialState } = options;
  const block = manifest.blocks.find((item) => item.name === blockName);
  if (!block) {
    const available = manifest.blocks.map((item) => item.name).join(', ') || '(empty)';
    throw new Error(`Unknown block "${blockName}" in registry "${manifest.name}"; available: ${available}`);
  }
  const installed = materialState?.blocks[block.name];

  return block.files.map((fileSpec): BlockFileDiff => {
    const localContent = localFiles[fileSpec.path];
    const installedHash = installed?.files[fileSpec.path];
    if (localContent === undefined) {
      const unifiedDiff = buildUnifiedLineDiff(fileSpec.path, '', fileSpec.content);
      const counts = countUnifiedDiffChanges(unifiedDiff);
      return {
        relativePath: fileSpec.path,
        status: 'added',
        unifiedDiff,
        registrySha256: fileSpec.sha256,
        ...(installedHash !== undefined ? { installedSha256: installedHash } : {}),
        addedLines: counts.addedLines,
        removedLines: counts.removedLines,
      };
    }

    const localHash = sha256Hex(localContent);
    if (localHash === fileSpec.sha256) {
      return {
        relativePath: fileSpec.path,
        status: 'unchanged',
        unifiedDiff: '',
        registrySha256: fileSpec.sha256,
        localSha256: localHash,
        ...(installedHash !== undefined ? { installedSha256: installedHash } : {}),
        addedLines: 0,
        removedLines: 0,
      };
    }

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
    const unifiedDiff = buildUnifiedLineDiff(fileSpec.path, localContent, fileSpec.content);
    const counts = countUnifiedDiffChanges(unifiedDiff);
    return {
      relativePath: fileSpec.path,
      status,
      unifiedDiff,
      registrySha256: fileSpec.sha256,
      localSha256: localHash,
      ...(installedHash !== undefined ? { installedSha256: installedHash } : {}),
      addedLines: counts.addedLines,
      removedLines: counts.removedLines,
    };
  });
}
