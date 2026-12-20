/**
 * `svadmin surface --dir <specs-dir>` — 目录级批量 Surface 扫描、RBAC 校验与多区块 `blocks.v1.json` 团队注册表合成器。
 *
 * 支持递归扫描目录内多份 `.dsl`、`.surface` 与 `.surface.json`（及包含 `SurfaceSpec` 根字段的 `.json`），
 * 自动关联同名 `<stem>.policy.json` / `<stem>.params.json` 伴随配置，执行区块 slug 与目标路径冲突拦截，
 * 合成符合 `svadmin-block-registry/v1` Schema 的团队物料注册表或一键批量固化至项目 `svadmin.materials.json`。
 */
import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';
import type { SurfaceParamBindingsSpec, SurfacePolicy } from '@svadmin/surface';
import {
  BLOCK_REGISTRY_SCHEMA_ID,
  BLOCK_REGISTRY_SCHEMA_VERSION,
  diffInstalledRegistryBlock,
  parseBlockRegistryManifest,
  planAddRegistryBlock,
  type BlockFileDiff,
  type BlockRegistryManifest,
} from './block-registry';
import {
  serializeAddBlockPlan,
  writeAddBlock,
  type AddBlockPlan,
} from './blocks';
import {
  compileSurfaceSourceInput,
  isPlainRecord,
  parseParamBindingsFile,
  parsePolicyJsonFile,
  resolveShippedUiPeerRange,
  type CompiledSurfaceCliOutput,
  type SurfaceInputFormat,
} from './surface-compiler';

const IGNORED_DIRECTORY_NAMES = new Set(['node_modules', 'dist', 'build', '.svelte-kit', '.git']);

const IGNORED_JSON_BASENAMES = new Set([
  'policy.json',
  'params.json',
  'blocks.v1.json',
  'package.json',
  'package-lock.json',
  'svadmin.materials.json',
  'svadmin.ai.json',
  'svadmin.schema.json',
  'svadmin.preferences.json',
  'scaffold-manifest.json',
]);

const IGNORED_JSON_SUFFIXES = [
  '.policy.json',
  '.params.json',
  '.blocks.v1.json',
  '.schema.json',
] as const;

export interface DiscoveredSurfaceDirectoryEntry {
  readonly absolutePath: string;
  readonly relativePath: string;
  readonly stem: string;
  readonly sidecarPolicyFile?: string;
  readonly sidecarParamsFile?: string;
}

export interface DiscoverSurfaceDirectoryOptions {
  readonly recursive?: boolean;
  readonly excludeFiles?: readonly string[];
}

export interface CompiledSurfaceBatchItem {
  readonly entry: DiscoveredSurfaceDirectoryEntry;
  readonly compiled: CompiledSurfaceCliOutput;
  readonly appliedPolicyFile?: string;
  readonly appliedParamsFile?: string;
}

export interface CompiledSurfaceDirectoryOutput {
  readonly directory: string;
  readonly items: readonly CompiledSurfaceBatchItem[];
  readonly manifest: BlockRegistryManifest;
  readonly blockNames: readonly string[];
  readonly totalWidgetsCount: number;
  readonly totalRepairsCount: number;
}

export interface BatchSurfaceCommandExecutionOptions {
  readonly inputDir: string;
  readonly recursive: boolean;
  readonly format: SurfaceInputFormat;
  readonly projectDirectory: string;
  readonly policyFile?: string;
  readonly paramsFile?: string;
  readonly exportManifest?: string | true;
  readonly registryName?: string;
  readonly write: boolean;
  readonly upgrade: boolean;
  readonly remove: boolean;
  readonly diff: boolean;
  readonly json: boolean;
}

function stripSurfaceFileStem(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.surface.json')) return fileName.slice(0, -'.surface.json'.length);
  if (lower.endsWith('.dsl')) return fileName.slice(0, -'.dsl'.length);
  if (lower.endsWith('.surface')) return fileName.slice(0, -'.surface'.length);
  if (lower.endsWith('.json')) return fileName.slice(0, -'.json'.length);
  return fileName;
}

function isIgnoredJsonMetadataFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  if (IGNORED_JSON_BASENAMES.has(lower)) return true;
  if (/^tsconfig(?:\..+)?\.json$/u.test(lower)) return true;
  return IGNORED_JSON_SUFFIXES.some((suffix) => lower.endsWith(suffix));
}

function isCandidatePlainJsonSurface(absolutePath: string, relativePath: string): boolean {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(absolutePath, 'utf8'));
  } catch (err) {
    throw new Error(
      `Invalid JSON file "${relativePath}" in Surface directory: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }
  if (!isPlainRecord(parsed)) return false;
  if (parsed['$schemaVersion'] === BLOCK_REGISTRY_SCHEMA_VERSION) return false;
  return 'schemaVersion' in parsed || 'surfaceId' in parsed || 'widgets' in parsed;
}

/**
 * 确定性扫描指定目录内的所有 Surface 规格文件（`.dsl`、`.surface`、`.surface.json` 及 `SurfaceSpec` JSON），
 * 自动过滤伴随 `.policy.json` / `.params.json` / `blocks.v1.json` 并按 POSIX 相对路径字典序稳定排序。
 */
export function discoverSurfaceDirectoryEntries(
  directoryPath: string,
  options: DiscoverSurfaceDirectoryOptions = {},
): readonly DiscoveredSurfaceDirectoryEntry[] {
  const resolvedDir = path.resolve(directoryPath);
  if (!fs.existsSync(resolvedDir)) {
    throw new Error(`Surface directory not found: ${resolvedDir}`);
  }
  if (!fs.statSync(resolvedDir).isDirectory()) {
    throw new Error(`Surface --dir path is not a directory: ${resolvedDir}`);
  }

  const recursive = options.recursive ?? true;
  const excludedSet = new Set(
    (options.excludeFiles ?? []).map((filePath) => path.resolve(filePath)),
  );
  const discovered: DiscoveredSurfaceDirectoryEntry[] = [];

  function walk(currentDir: string): void {
    const dirEntries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const dirent of dirEntries) {
      if (dirent.name.startsWith('.')) continue;
      const absPath = path.join(currentDir, dirent.name);
      if (dirent.isDirectory()) {
        if (recursive && !IGNORED_DIRECTORY_NAMES.has(dirent.name)) {
          walk(absPath);
        }
        continue;
      }
      if (!dirent.isFile() || excludedSet.has(absPath)) continue;

      const lower = dirent.name.toLowerCase();
      const relPosix = path.relative(resolvedDir, absPath).split(path.sep).join('/');
      const isExplicitSurface =
        lower.endsWith('.dsl') || lower.endsWith('.surface') || lower.endsWith('.surface.json');
      const isPlainJson =
        !isExplicitSurface &&
        lower.endsWith('.json') &&
        !isIgnoredJsonMetadataFile(dirent.name) &&
        isCandidatePlainJsonSurface(absPath, relPosix);

      if (!isExplicitSurface && !isPlainJson) continue;

      const stem = stripSurfaceFileStem(dirent.name);
      const parentDir = path.dirname(absPath);
      const candidatePolicy = path.join(parentDir, `${stem}.policy.json`);
      const candidateParams = path.join(parentDir, `${stem}.params.json`);
      const hasSidecarPolicy =
        fs.existsSync(candidatePolicy) && fs.statSync(candidatePolicy).isFile();
      const hasSidecarParams =
        fs.existsSync(candidateParams) && fs.statSync(candidateParams).isFile();

      discovered.push({
        absolutePath: absPath,
        relativePath: relPosix,
        stem,
        ...(hasSidecarPolicy ? { sidecarPolicyFile: candidatePolicy } : {}),
        ...(hasSidecarParams ? { sidecarParamsFile: candidateParams } : {}),
      });
    }
  }

  walk(resolvedDir);
  discovered.sort((a, b) => (a.relativePath < b.relativePath ? -1 : a.relativePath > b.relativePath ? 1 : 0));
  return discovered;
}

/**
 * 批量校验并编译目录内的全部 Surface 规格文件，拦截重复 `blockName` 或输出路径冲突，
 * 合成单个经过 `parseBlockRegistryManifest` Schema 严格验证的多区块 `svadmin-block-registry/v1` 清单。
 */
export function compileSurfaceDirectory(input: {
  readonly directory: string;
  readonly recursive?: boolean;
  readonly format?: SurfaceInputFormat;
  readonly policy?: SurfacePolicy;
  readonly policyFile?: string;
  readonly paramBindings?: SurfaceParamBindingsSpec;
  readonly paramsFile?: string;
  readonly registryName?: string;
  readonly peerRange?: string;
  readonly generatedAt?: string;
  readonly excludeFiles?: readonly string[];
}): CompiledSurfaceDirectoryOutput {
  const resolvedDir = path.resolve(input.directory);
  const excludeFiles: string[] = [...(input.excludeFiles ?? [])];
  if (input.policyFile !== undefined) excludeFiles.push(input.policyFile);
  if (input.paramsFile !== undefined) excludeFiles.push(input.paramsFile);

  const entries = discoverSurfaceDirectoryEntries(resolvedDir, {
    ...(input.recursive !== undefined ? { recursive: input.recursive } : {}),
    excludeFiles,
  });
  if (entries.length === 0) {
    throw new Error(`No Surface specification files (.dsl, .surface, .surface.json) found in directory: ${resolvedDir}`);
  }

  const globalPolicy =
    input.policy ?? (input.policyFile !== undefined ? parsePolicyJsonFile(input.policyFile) : undefined);
  const globalParams =
    input.paramBindings ??
    (input.paramsFile !== undefined ? parseParamBindingsFile(input.paramsFile) : undefined);
  const peerRange = input.peerRange ?? resolveShippedUiPeerRange();
  const generatedAt = input.generatedAt ?? new Date().toISOString();

  const seenBlocks = new Map<string, string>();
  const seenOutputPaths = new Map<string, string>();
  const items: CompiledSurfaceBatchItem[] = [];

  for (const entry of entries) {
    const appliedPolicyFile =
      input.policyFile ?? (globalPolicy === undefined ? entry.sidecarPolicyFile : undefined);
    const effectivePolicy =
      globalPolicy ??
      (entry.sidecarPolicyFile !== undefined ? parsePolicyJsonFile(entry.sidecarPolicyFile) : undefined);

    const appliedParamsFile =
      input.paramsFile ?? (globalParams === undefined ? entry.sidecarParamsFile : undefined);
    const effectiveParams =
      globalParams ??
      (entry.sidecarParamsFile !== undefined ? parseParamBindingsFile(entry.sidecarParamsFile) : undefined);

    const sourceText = fs.readFileSync(entry.absolutePath, 'utf8');
    let compiled: CompiledSurfaceCliOutput;
    try {
      compiled = compileSurfaceSourceInput({
        sourceText,
        sourcePath: entry.absolutePath,
        format: input.format ?? 'auto',
        peerRange,
        generatedAt,
        ...(effectivePolicy !== undefined ? { policy: effectivePolicy } : {}),
        ...(effectiveParams !== undefined ? { paramBindings: effectiveParams } : {}),
        ...(input.registryName !== undefined ? { registryName: input.registryName } : {}),
      });
    } catch (err) {
      throw new Error(
        `Failed to compile "${entry.relativePath}": ${err instanceof Error ? err.message : String(err)}`,
        { cause: err },
      );
    }

    const existingBlockSource = seenBlocks.get(compiled.blockName);
    if (existingBlockSource !== undefined) {
      throw new Error(
        `Duplicate block slug "${compiled.blockName}" in Surface directory: both "${existingBlockSource}" and "${entry.relativePath}" resolve to block "${compiled.blockName}"`,
      );
    }
    seenBlocks.set(compiled.blockName, entry.relativePath);

    for (const block of compiled.manifest.blocks) {
      for (const file of block.files) {
        const existingPathSource = seenOutputPaths.get(file.path);
        if (existingPathSource !== undefined) {
          throw new Error(
            `Duplicate output file path "${file.path}" in Surface directory: both "${existingPathSource}" and "${entry.relativePath}" target "${file.path}"`,
          );
        }
        seenOutputPaths.set(file.path, entry.relativePath);
      }
    }

    items.push({
      entry,
      compiled,
      ...(appliedPolicyFile !== undefined ? { appliedPolicyFile } : {}),
      ...(appliedParamsFile !== undefined ? { appliedParamsFile } : {}),
    });
  }

  const mergedRawManifest = {
    $schema: BLOCK_REGISTRY_SCHEMA_ID,
    $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
    name: input.registryName ?? 'surface-ejected-blocks',
    generatedAt,
    blocks: items.flatMap((item) => item.compiled.manifest.blocks),
  };
  const manifest = parseBlockRegistryManifest(mergedRawManifest);

  return {
    directory: resolvedDir,
    items,
    manifest,
    blockNames: items.map((item) => item.compiled.blockName),
    totalWidgetsCount: items.reduce((sum, item) => sum + item.compiled.artifact.widgetCount, 0),
    totalRepairsCount: items.reduce((sum, item) => sum + item.compiled.repairsCount, 0),
  };
}

export function runBatchSurfaceCommand(options: BatchSurfaceCommandExecutionOptions): void {
  const excludeFiles: string[] = [];
  if (typeof options.exportManifest === 'string') {
    excludeFiles.push(options.exportManifest);
  }

  const batch = compileSurfaceDirectory({
    directory: options.inputDir,
    recursive: options.recursive,
    format: options.format,
    excludeFiles,
    ...(options.policyFile !== undefined ? { policyFile: options.policyFile } : {}),
    ...(options.paramsFile !== undefined ? { paramsFile: options.paramsFile } : {}),
    ...(options.registryName !== undefined ? { registryName: options.registryName } : {}),
  });

  const hasProjectLifecycleAction = options.write || options.diff || options.upgrade || options.remove;

  if (options.exportManifest !== undefined) {
    const serialized = `${JSON.stringify(batch.manifest, null, 2)}\n`;
    if (typeof options.exportManifest === 'string') {
      fs.mkdirSync(path.dirname(options.exportManifest), { recursive: true });
      fs.writeFileSync(options.exportManifest, serialized, 'utf8');
      if (!options.json) {
        console.log(
          pc.green(
            `  ✔ exported merged svadmin-block-registry/v1 manifest (${batch.items.length} blocks: ${batch.blockNames.join(', ')}) to ${options.exportManifest}`,
          ),
        );
      }
      if (!hasProjectLifecycleAction) {
        if (options.json) {
          console.log(
            JSON.stringify(
              {
                mode: 'batch-export-manifest',
                directory: batch.directory,
                exportedManifest: options.exportManifest,
                registryName: batch.manifest.name,
                blockCount: batch.items.length,
                totalWidgetsCount: batch.totalWidgetsCount,
                blocks: batch.items.map((item) => ({
                  block: item.compiled.blockName,
                  sourceFile: item.entry.relativePath,
                  surfaceId: item.compiled.spec.surfaceId,
                  inputFormat: item.compiled.inputFormat,
                  componentName: item.compiled.artifact.componentName,
                  widgetCount: item.compiled.artifact.widgetCount,
                })),
              },
              null,
              2,
            ),
          );
        }
        return;
      }
    } else if (!hasProjectLifecycleAction) {
      process.stdout.write(serialized);
      return;
    }
  }

  if (options.diff) {
    const perBlockDiffs: {
      readonly block: string;
      readonly sourceFile: string;
      readonly files: readonly BlockFileDiff[];
    }[] = batch.items.map((item) => ({
      block: item.compiled.blockName,
      sourceFile: item.entry.relativePath,
      files: diffInstalledRegistryBlock(options.projectDirectory, batch.manifest, item.compiled.blockName),
    }));
    if (options.json) {
      console.log(
        JSON.stringify(
          {
            mode: 'batch-diff',
            directory: batch.directory,
            projectDirectory: options.projectDirectory,
            blockCount: batch.items.length,
            blocks: perBlockDiffs,
          },
          null,
          2,
        ),
      );
      return;
    }
    console.log(`\nsvadmin surface --dir ${batch.directory} --diff — ${options.projectDirectory}`);
    for (const blockDiff of perBlockDiffs) {
      console.log(`  ${pc.bold(blockDiff.block)} ${pc.dim(`(${blockDiff.sourceFile})`)}`);
      for (const fileDiff of blockDiff.files) {
        console.log(`    [${fileDiff.status}] ${fileDiff.relativePath}`);
        if (fileDiff.unifiedDiff) {
          process.stdout.write(fileDiff.unifiedDiff);
        }
      }
    }
    return;
  }

  const lifecycleMode = options.remove ? 'remove' : options.upgrade ? 'upgrade' : undefined;
  const blockExecutions: {
    readonly item: CompiledSurfaceBatchItem;
    readonly plan: AddBlockPlan;
    readonly written: readonly string[];
    readonly preserved: readonly string[];
    readonly conflicts: readonly string[];
  }[] = [];

  for (const item of batch.items) {
    const plan = planAddRegistryBlock(
      options.projectDirectory,
      batch.manifest,
      item.compiled.blockName,
      lifecycleMode !== undefined ? { mode: lifecycleMode } : {},
    );
    if (options.write) {
      const writeResult = writeAddBlock(plan);
      blockExecutions.push({
        item,
        plan,
        written: writeResult.written,
        preserved: writeResult.preserved,
        conflicts: writeResult.conflicts,
      });
    } else {
      blockExecutions.push({
        item,
        plan,
        written: [],
        preserved: [],
        conflicts: plan.entries.filter((e) => e.action === 'conflict').map((e) => e.relativePath),
      });
    }
  }

  if (options.json) {
    console.log(
      JSON.stringify(
        {
          mode: 'batch-project',
          wrote: options.write,
          directory: batch.directory,
          projectDirectory: options.projectDirectory,
          registryName: batch.manifest.name,
          blockCount: batch.items.length,
          totalWidgetsCount: batch.totalWidgetsCount,
          ...(typeof options.exportManifest === 'string' ? { exportedManifest: options.exportManifest } : {}),
          blocks: blockExecutions.map((exec) => ({
            ...serializeAddBlockPlan(exec.plan),
            sourceFile: exec.item.entry.relativePath,
            surfaceId: exec.item.compiled.spec.surfaceId,
            inputFormat: exec.item.compiled.inputFormat,
            componentName: exec.item.compiled.artifact.componentName,
            widgetCount: exec.item.compiled.artifact.widgetCount,
            written: exec.written,
            conflicts: exec.conflicts,
          })),
        },
        null,
        2,
      ),
    );
    return;
  }

  console.log(`\nsvadmin surface --dir ${batch.directory} (${batch.items.length} blocks) — ${options.projectDirectory}`);
  let hasAnyConflict = false;
  for (const exec of blockExecutions) {
    console.log(
      `  ${pc.bold(exec.plan.blockName)} ${pc.dim(`<- ${exec.item.entry.relativePath} (${exec.item.compiled.inputFormat}, ${exec.item.compiled.artifact.widgetCount} widgets, mode: ${exec.plan.mode})`)}`,
    );
    for (const entry of exec.plan.entries) {
      if (entry.action === 'conflict') hasAnyConflict = true;
      const marker = entry.action === 'conflict'
        ? pc.red('conflict')
        : entry.action === 'skip'
          ? pc.dim('skip    ')
          : pc.green(entry.action.padEnd(8));
      console.log(`    ${marker} ${entry.relativePath}`);
    }
    if (options.write && exec.written.length > 0) {
      console.log(pc.green(`    ✔ wrote ${exec.written.join(', ')}`));
    }
  }
  if (hasAnyConflict) {
    console.log(pc.yellow('\n  Locally modified files are never overwritten. Run with --diff to inspect changes.'));
  }
  if (!options.write) {
    console.log('\nDry run only; re-run with --write to eject all Svelte 5 blocks and record svadmin.materials.json.\n');
    return;
  }
  console.log();
}
