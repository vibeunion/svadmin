/**
 * 去中心化页面区块打包发布器与 `npm:` 物料包解析器（`svadmin-block-registry/v1`）。
 *
 * 支持团队直接将本地业务特性目录（如 `src/features/order-audit`）一键打包为经过 TypeBox + SHA-256 校验的
 * `BlockRegistryManifest` JSON 资产，并通过 `--block-registry npm:@team/blocks` 从任意已安装 npm 包消费区块。
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import {
  BLOCK_REGISTRY_SCHEMA_ID,
  BLOCK_REGISTRY_SCHEMA_VERSION,
  inferBlockRegistryCategory,
  normalizeSafeRegistryPath,
  parseBlockRegistryManifest,
  sha256Hex,
  type BlockRegistryCategory,
  type BlockRegistryFileEntry,
  type BlockRegistryItem,
  type BlockRegistryManifest,
} from '@svadmin/core/block-registry';

const NPM_REGISTRY_PREFIX = 'npm:';
const PACKAGE_NAME_RE = /^(@[a-z0-9._-]+\/[a-z0-9._-]+|[a-z0-9._-]+)(?:\/(.+))?$/u;
const PACKABLE_EXTENSIONS = new Set(['.svelte', '.ts', '.js', '.mjs', '.css', '.json']);
const IGNORED_DIRS = new Set(['node_modules', 'dist', 'build', '.svelte-kit', '.git', '__tests__']);
const DEFAULT_NPM_MANIFEST_CANDIDATES = [
  'svadmin-blocks.json',
  'blocks.registry.json',
  'registry/blocks.v1.json',
  'dist/blocks.registry.json',
] as const;

const BUILTIN_RUNTIME_IMPORTS = new Set([
  'svelte',
  'svelte/animate',
  'svelte/easing',
  'svelte/motion',
  'svelte/reactivity',
  'svelte/store',
  'svelte/transition',
]);

export interface ParsedNpmRegistrySpecifier {
  readonly packageName: string;
  readonly subpath?: string;
}

export function isNpmRegistrySpecifier(candidate: string): boolean {
  const trimmed = candidate.trim();
  if (!trimmed.startsWith(NPM_REGISTRY_PREFIX)) return false;
  const rest = trimmed.slice(NPM_REGISTRY_PREFIX.length);
  const match = PACKAGE_NAME_RE.exec(rest);
  if (!match) return false;
  const subpath = match[2];
  if (subpath !== undefined && normalizeSafeRegistryPath(subpath) === null) {
    return false;
  }
  return true;
}

export function parseNpmRegistrySpecifier(specifier: string): ParsedNpmRegistrySpecifier {
  const trimmed = specifier.trim();
  if (!trimmed.startsWith(NPM_REGISTRY_PREFIX)) {
    throw new Error(`Invalid npm block registry specifier "${specifier}"; expected "npm:<package>[/<file>]"`);
  }
  const rest = trimmed.slice(NPM_REGISTRY_PREFIX.length);
  const match = PACKAGE_NAME_RE.exec(rest);
  if (!match || !match[1]) {
    throw new Error(`Invalid npm package name in block registry specifier "${specifier}"`);
  }
  const rawSubpath = match[2];
  if (rawSubpath !== undefined) {
    const normalized = normalizeSafeRegistryPath(rawSubpath);
    if (!normalized) {
      throw new Error(`Unsafe subpath "${rawSubpath}" in npm block registry specifier "${specifier}"`);
    }
    return { packageName: match[1], subpath: normalized };
  }
  return { packageName: match[1] };
}

function findInstalledPackageDir(packageName: string, startDirectory: string): string | null {
  let current = path.resolve(startDirectory);
  for (;;) {
    const candidate = path.join(current, 'node_modules', ...packageName.split('/'));
    if (fs.existsSync(path.join(candidate, 'package.json'))) {
      return candidate;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  try {
    const req = createRequire(path.join(path.resolve(startDirectory), 'package.json'));
    const pkgJsonPath = req.resolve(`${packageName}/package.json`);
    return path.dirname(pkgJsonPath);
  } catch {
    return null;
  }
}

/**
 * 将 `npm:@team/blocks` 或 `npm:@team/blocks/custom.json` 解析为本地 `node_modules` 内的真实清单文件路径。
 */
export function resolveNpmBlockRegistryPath(
  specifier: string,
  projectDirectory: string = process.cwd(),
): string {
  const { packageName, subpath } = parseNpmRegistrySpecifier(specifier);
  const pkgDir = findInstalledPackageDir(packageName, projectDirectory);
  if (!pkgDir) {
    throw new Error(
      `Cannot locate installed npm block registry package "${packageName}" from ${path.resolve(projectDirectory)}`,
    );
  }

  if (subpath !== undefined) {
    const explicitFile = path.join(pkgDir, subpath);
    if (!fs.existsSync(explicitFile)) {
      throw new Error(`Block registry file "${subpath}" not found inside package "${packageName}"`);
    }
    return explicitFile;
  }

  const pkgJsonRaw = fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8');
  const pkgJson = JSON.parse(pkgJsonRaw) as Record<string, unknown>;
  const declaredDirect = pkgJson['svadminBlocks'];
  const svadminMeta = pkgJson['svadmin'];
  const declaredNested =
    typeof svadminMeta === 'object' && svadminMeta !== null
      ? (svadminMeta as Record<string, unknown>)['blockRegistry']
      : undefined;
  const declaredRel =
    typeof declaredDirect === 'string'
      ? declaredDirect
      : typeof declaredNested === 'string'
        ? declaredNested
        : undefined;

  if (declaredRel) {
    const safeRel = normalizeSafeRegistryPath(declaredRel);
    if (!safeRel) {
      throw new Error(`Unsafe "svadminBlocks" path "${declaredRel}" in ${packageName}/package.json`);
    }
    const target = path.join(pkgDir, safeRel);
    if (!fs.existsSync(target)) {
      throw new Error(`Declared block registry "${safeRel}" is missing in package "${packageName}"`);
    }
    return target;
  }

  for (const candidate of DEFAULT_NPM_MANIFEST_CANDIDATES) {
    const target = path.join(pkgDir, candidate);
    if (fs.existsSync(target)) return target;
  }

  throw new Error(
    `Package "${packageName}" does not contain a block registry manifest (checked "svadminBlocks" field and ${DEFAULT_NPM_MANIFEST_CANDIDATES.join(', ')})`,
  );
}

export interface ExtractedBlockSourceMetadata {
  readonly externalPackages: readonly string[];
  readonly cssVariables: readonly string[];
  readonly webMcpReady: boolean;
}

function normalizeBarePackageName(specifier: string): string | null {
  if (
    !specifier ||
    specifier.startsWith('.') ||
    specifier.startsWith('/') ||
    specifier.startsWith('$') ||
    specifier.startsWith('node:') ||
    specifier.startsWith('virtual:')
  ) {
    return null;
  }
  if (BUILTIN_RUNTIME_IMPORTS.has(specifier) || specifier.startsWith('svelte/')) {
    return null;
  }
  if (specifier.startsWith('@')) {
    const parts = specifier.split('/');
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : null;
  }
  const first = specifier.split('/')[0];
  return first ? first : null;
}

export function extractBlockSourceMetadata(sources: readonly string[]): ExtractedBlockSourceMetadata {
  const packages = new Set<string>();
  const cssVars = new Set<string>();
  let webMcpReady = false;

  const importRe = /\b(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/gu;
  const dynamicImportRe = /\bimport\(\s*['"]([^'"]+)['"]\s*\)/gu;
  const tokenRe = /--svadmin-[a-z0-9-]+/gu;
  const webMcpRe =
    /\b(?:registerWebMcpTool|bindAutoTableAgentTools|bindAutoFormAgentTools|modelContext)\b/u;

  for (const content of sources) {
    for (const match of content.matchAll(importRe)) {
      const pkg = normalizeBarePackageName(match[1] ?? '');
      if (pkg) packages.add(pkg);
    }
    for (const match of content.matchAll(dynamicImportRe)) {
      const pkg = normalizeBarePackageName(match[1] ?? '');
      if (pkg) packages.add(pkg);
    }
    for (const match of content.matchAll(tokenRe)) {
      if (match[0]) cssVars.add(match[0]);
    }
    if (!webMcpReady && webMcpRe.test(content)) {
      webMcpReady = true;
    }
  }

  return {
    externalPackages: [...packages].sort((a, b) => a.localeCompare(b)),
    cssVariables: [...cssVars].sort((a, b) => a.localeCompare(b)),
    webMcpReady,
  };
}

function sanitizeBlockName(raw: string): string {
  const kebab = raw
    .trim()
    .replace(/([a-z0-9])([A-Z])/gu, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 40);
  if (!kebab || !/^[a-z][a-z0-9-]{0,39}$/u.test(kebab)) {
    throw new Error(`Cannot derive valid block name from "${raw}"; pass an explicit kebab-case name`);
  }
  return kebab;
}

function humanizeBlockTitle(blockName: string): string {
  return blockName
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function collectPackableFiles(rootDir: string, currentDir: string = rootDir): string[] {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      results.push(...collectPackableFiles(rootDir, fullPath));
    } else if (entry.isFile()) {
      if (/\.(?:test|spec)\.[^.]+$/iu.test(entry.name)) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (PACKABLE_EXTENSIONS.has(ext)) {
        results.push(fullPath);
      }
    }
  }
  return results.sort((a, b) => a.localeCompare(b));
}

export interface PackFeatureBlockOptions {
  readonly sourceDirectory: string;
  readonly name?: string;
  readonly version?: string;
  readonly peerRange?: string;
  readonly title?: string;
  readonly titleZh?: string;
  readonly description?: string;
  readonly descriptionZh?: string;
  readonly category?: BlockRegistryCategory;
  readonly tags?: readonly string[];
  readonly extraRequires?: readonly string[];
  /** 安装到消费者项目时的目标目录前缀，默认 `src/blocks/<name>`。 */
  readonly targetDirectoryPrefix?: string;
  readonly registrationHint?: string;
}

export interface PackFeatureManifestOptions extends PackFeatureBlockOptions {
  readonly registryName?: string;
  readonly generatedAt?: string;
  readonly schemaUrl?: string;
  /** 若提供既有清单，则按 `block.name` 幂等合并更新（便于单包发布多个区块）。 */
  readonly baseManifest?: BlockRegistryManifest;
}

export function packFeatureAsRegistryItem(options: PackFeatureBlockOptions): {
  readonly item: BlockRegistryItem;
  readonly metadata: ExtractedBlockSourceMetadata;
} {
  const resolvedSourceDir = path.resolve(options.sourceDirectory);
  if (!fs.existsSync(resolvedSourceDir) || !fs.statSync(resolvedSourceDir).isDirectory()) {
    throw new Error(`Block source directory does not exist: ${resolvedSourceDir}`);
  }

  const blockName = sanitizeBlockName(options.name ?? path.basename(resolvedSourceDir));
  const rawFiles = collectPackableFiles(resolvedSourceDir);
  if (rawFiles.length === 0) {
    throw new Error(`No packable source files (.svelte, .ts, .js, .css, .json) found in ${resolvedSourceDir}`);
  }

  const targetPrefix = normalizeSafeRegistryPath(
    options.targetDirectoryPrefix ?? `src/blocks/${blockName}`,
  );
  if (!targetPrefix) {
    throw new Error(`Unsafe targetDirectoryPrefix for block "${blockName}"`);
  }

  const contents: string[] = [];
  const files: BlockRegistryFileEntry[] = rawFiles.map((absFile) => {
    const relFromSource = path.relative(resolvedSourceDir, absFile).replace(/\\/gu, '/');
    const safeTarget = normalizeSafeRegistryPath(`${targetPrefix}/${relFromSource}`);
    if (!safeTarget) {
      throw new Error(`Unsafe relative file path "${relFromSource}" in ${resolvedSourceDir}`);
    }
    const content = fs.readFileSync(absFile, 'utf8');
    contents.push(content);
    return {
      path: safeTarget,
      content,
      sha256: sha256Hex(content),
    };
  });

  const metadata = extractBlockSourceMetadata(contents);
  const requiresSet = new Set<string>([
    ...metadata.externalPackages,
    ...(options.extraRequires ?? []),
  ]);
  if (requiresSet.size === 0) {
    requiresSet.add('@svadmin/ui');
  }
  const requires = [...requiresSet].sort((a, b) => a.localeCompare(b));
  const category =
    options.category ?? inferBlockRegistryCategory({ name: blockName, requires });

  const tagSet = new Set<string>(options.tags ?? []);
  if (metadata.webMcpReady) tagSet.add('webmcp-ready');
  if (metadata.cssVariables.length > 0) tagSet.add('tokenized');
  const tags = tagSet.size > 0 ? [...tagSet] : undefined;

  const entryFile =
    files.find((f) => f.path.endsWith('.svelte'))?.path ?? files[0]?.path ?? `${targetPrefix}/index.ts`;

  const item: BlockRegistryItem = {
    name: blockName,
    version: options.version ?? '0.1.0',
    peerRange: options.peerRange ?? '>=0.150.0',
    requires,
    title: options.title ?? humanizeBlockTitle(blockName),
    ...(options.titleZh ? { titleZh: options.titleZh } : {}),
    description:
      options.description ??
      `Reusable ${category} block packed from ${path.basename(resolvedSourceDir)} (${files.length} files).`,
    ...(options.descriptionZh ? { descriptionZh: options.descriptionZh } : {}),
    category,
    ...(tags ? { tags } : {}),
    registrationHint:
      options.registrationHint ??
      `Import from "${entryFile}" and mount inside your route or workspace shell.`,
    files,
  };

  return { item, metadata };
}

export function packFeatureAsRegistryManifest(options: PackFeatureManifestOptions): BlockRegistryManifest {
  const { item } = packFeatureAsRegistryItem(options);
  const existingBlocks = options.baseManifest
    ? options.baseManifest.blocks.filter((b) => b.name !== item.name)
    : [];
  const candidate: BlockRegistryManifest = {
    $schema: options.schemaUrl ?? options.baseManifest?.$schema ?? BLOCK_REGISTRY_SCHEMA_ID,
    $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
    name: options.registryName ?? options.baseManifest?.name ?? `${item.name}-registry`,
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    blocks: [...existingBlocks, item],
  };
  return parseBlockRegistryManifest(candidate);
}

export function runPackBlockCli(
  args: readonly string[],
  cwd: string = process.cwd(),
): { readonly manifest: BlockRegistryManifest; readonly outputPath?: string } {
  let sourceDir: string | undefined;
  let name: string | undefined;
  let registryName: string | undefined;
  let title: string | undefined;
  let titleZh: string | undefined;
  let description: string | undefined;
  let version: string | undefined;
  let outFile: string | undefined;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--pack' || arg === '--pack-block') {
      sourceDir = args[i + 1];
      i += 1;
    } else if (arg === '--name') {
      name = args[i + 1];
      i += 1;
    } else if (arg === '--registry-name') {
      registryName = args[i + 1];
      i += 1;
    } else if (arg === '--title') {
      title = args[i + 1];
      i += 1;
    } else if (arg === '--title-zh') {
      titleZh = args[i + 1];
      i += 1;
    } else if (arg === '--description') {
      description = args[i + 1];
      i += 1;
    } else if (arg === '--version') {
      version = args[i + 1];
      i += 1;
    } else if (arg === '--out' || arg === '-o') {
      outFile = args[i + 1];
      i += 1;
    }
  }

  if (!sourceDir) {
    throw new Error(
      'Usage: create-svadmin add block --pack <feature-dir> [--name <kebab-name>] [--registry-name <name>] [--out <registry.json>]',
    );
  }

  const resolvedOut = outFile ? path.resolve(cwd, outFile) : undefined;
  const baseManifest =
    resolvedOut && fs.existsSync(resolvedOut)
      ? parseBlockRegistryManifest(fs.readFileSync(resolvedOut, 'utf8'))
      : undefined;

  const manifest = packFeatureAsRegistryManifest({
    sourceDirectory: path.resolve(cwd, sourceDir),
    ...(name ? { name } : {}),
    ...(registryName ? { registryName } : {}),
    ...(title ? { title } : {}),
    ...(titleZh ? { titleZh } : {}),
    ...(description ? { description } : {}),
    ...(version ? { version } : {}),
    ...(baseManifest ? { baseManifest } : {}),
  });

  if (resolvedOut) {
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    fs.writeFileSync(resolvedOut, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  }

  return {
    manifest,
    ...(resolvedOut ? { outputPath: resolvedOut } : {}),
  };
}
