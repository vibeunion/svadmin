/**
 * `svadmin surface` / `svadmin compile-surface` — 生成式画布到 Svelte 5 页面区块与 `svadmin-block-registry/v1` 的 CLI 反向固化引擎。
 *
 * 支持直接读取本地 JSON `SurfaceSpec` 或 `surface-dsl` (`.dsl` / `.surface`) 源码：
 * 1. 通过 `@svadmin/surface` 纯 TS 契约与可选 `--policy` RBAC 白名单完成零妥协 Fail-Closed 校验；
 * 2. 调用 `@svadmin/surface/codegen` 确定性编译为标准 Svelte 5 Runes (`.svelte`) 页面组件；
 * 3. 无缝接入 `svadmin.materials.json` SHA-256 物料账本、`--diff` 五态冲突补丁预览与 `--export-manifest` 区块清单导出。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pc from 'picocolors';
import {
  SURFACE_LIMITS,
  parseSurfaceDslResilient,
  styledSurfaceDefinitions,
  validateSurfaceSpec,
  type SurfaceCatalog,
  type SurfaceParamBindingsSpec,
  type SurfacePolicy,
  type SurfaceResourcePolicy,
  type SurfaceSpec,
} from '@svadmin/surface';
import { createBusinessSurfaceDefinitions } from '@svadmin/surface/business-contracts';
import { createChartsSurfaceDefinitions } from '@svadmin/surface/charts-contracts';
import {
  compileSurfaceToSvelte,
  exportSurfaceAsRegistryManifest,
  type CompiledSurfaceSvelteArtifact,
  type ExportSurfaceBlockOptions,
} from '@svadmin/surface/codegen';
import { createRichSurfaceDefinitions } from '@svadmin/surface/rich-contracts';
import {
  diffInstalledRegistryBlock,
  parseBlockRegistryManifest,
  planAddRegistryBlock,
  type BlockFileDiff,
  type BlockRegistryManifest,
} from './block-registry';
import {
  serializeAddBlockPlan,
  sha256,
  writeAddBlock,
  type AddBlockPlan,
} from './blocks';
import { loadScaffoldManifest } from './project-manifest';

export type SurfaceInputFormat = 'auto' | 'json' | 'dsl';

export interface SurfaceCommandArguments {
  readonly inputFile: string;
  readonly format: SurfaceInputFormat;
  readonly projectDirectory: string;
  readonly policyFile?: string;
  readonly paramsFile?: string;
  readonly blockName?: string;
  readonly componentName?: string;
  readonly outFile?: string;
  readonly exportManifest?: string | true;
  readonly registryName?: string;
  readonly write: boolean;
  readonly upgrade: boolean;
  readonly remove: boolean;
  readonly diff: boolean;
  readonly json: boolean;
}

export interface CompiledSurfaceCliOutput {
  readonly spec: SurfaceSpec;
  readonly inputFormat: 'json' | 'dsl';
  readonly artifact: CompiledSurfaceSvelteArtifact;
  readonly manifest: BlockRegistryManifest;
  readonly blockName: string;
  readonly repairsCount: number;
  readonly droppedWidgetsCount: number;
}

function resolveShippedUiPeerRange(): string {
  try {
    const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const scaffold = loadScaffoldManifest(path.join(pkgRoot, 'scaffold-manifest.json'));
    return scaffold.dependencies['@svadmin/ui'] ?? '^0.149.0';
  } catch {
    return '^0.149.0';
  }
}

/** 构造覆盖基础组件、业务详情、容器表单与高级统计图表的全量纯 TS 校验目录。 */
export function buildCliSurfaceCatalog(versionOverride?: string): SurfaceCatalog {
  const full = createChartsSurfaceDefinitions(
    createRichSurfaceDefinitions(createBusinessSurfaceDefinitions(styledSurfaceDefinitions)),
  );
  return versionOverride !== undefined ? { version: versionOverride, widgets: full.widgets } : full;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 当用户未显式传入 `--policy <policy.json>` 时，根据本地开发态的 Spec/DSL 引用自动推导最小可用开发策略；
 * 所有高危属性拦截（`innerHTML`、`href`、`src`、`on*`、`__proto__`）与 Schema 严格校验仍 100% 强制生效。
 */
function deriveLocalDevPolicyFromJsonSpec(
  rawSpec: Record<string, unknown>,
  catalog: SurfaceCatalog,
): SurfacePolicy {
  const defs = new Map(catalog.widgets.map((d) => [d.type, d]));
  const resourcesMap = new Map<
    string,
    { read: Set<string>; filter: Set<string>; sort: Set<string> }
  >();
  const ensureRes = (name: string) => {
    let entry = resourcesMap.get(name);
    if (!entry) {
      entry = { read: new Set<string>(['id']), filter: new Set<string>(), sort: new Set<string>() };
      resourcesMap.set(name, entry);
    }
    return entry;
  };

  const sourceResourceById = new Map<string, string>();
  const rawSources = Array.isArray(rawSpec['dataSources']) ? rawSpec['dataSources'] : [];
  for (const item of rawSources) {
    if (!isPlainRecord(item)) continue;
    const id = typeof item['id'] === 'string' ? item['id'] : '';
    const resource = typeof item['resource'] === 'string' ? item['resource'] : '';
    if (!resource) continue;
    if (id) sourceResourceById.set(id, resource);
    const bucket = ensureRes(resource);
    if (Array.isArray(item['filters'])) {
      for (const f of item['filters']) {
        if (isPlainRecord(f) && typeof f['field'] === 'string') bucket.filter.add(f['field']);
      }
    }
    if (Array.isArray(item['sorters'])) {
      for (const s of item['sorters']) {
        if (isPlainRecord(s) && typeof s['field'] === 'string') bucket.sort.add(s['field']);
      }
    }
  }

  const rawWidgets = Array.isArray(rawSpec['widgets']) ? rawSpec['widgets'] : [];
  for (const w of rawWidgets) {
    if (!isPlainRecord(w) || typeof w['type'] !== 'string') continue;
    const binding = isPlainRecord(w['binding']) ? w['binding'] : undefined;
    const sourceId = typeof binding?.['sourceId'] === 'string' ? binding['sourceId'] : '';
    const resource = sourceResourceById.get(sourceId);
    if (!resource) continue;
    const bucket = ensureRes(resource);
    const pointer = typeof binding?.['pointer'] === 'string' ? binding['pointer'] : '';
    if (pointer.startsWith('/') && pointer !== '/items' && pointer !== '/total' && !pointer.slice(1).includes('/')) {
      bucket.read.add(pointer.slice(1));
    }
    const def = defs.get(w['type']);
    if (def?.getReferencedFields && isPlainRecord(w['props'])) {
      try {
        for (const field of def.getReferencedFields(w['props'] as SurfaceSpec['widgets'][number]['props'])) {
          if (typeof field === 'string' && field.length > 0) bucket.read.add(field);
        }
      } catch {
        // 交由后续 validateSurfaceSpec 统一输出精确诊断错误
      }
    }
  }

  const resources: Record<string, SurfaceResourcePolicy> = {};
  for (const [resName, sets] of resourcesMap) {
    resources[resName] = {
      readFields: [...sets.read],
      filterFields: [...sets.filter],
      sortFields: [...sets.sort],
      allowGetOne: true,
      maxPageSize: SURFACE_LIMITS.maxPageSize,
    };
  }
  return { resources };
}

function deriveLocalDevPolicyFromDsl(dslText: string): SurfacePolicy {
  const resourceNames = new Set<string>();
  const resourceRegex = /"resource"\s*:\s*"([A-Za-z][A-Za-z0-9_-]{0,63})"/gu;
  for (const match of dslText.matchAll(resourceRegex)) {
    const res = match[1];
    if (res) resourceNames.add(res);
  }
  const fieldTokens = new Set<string>(['id']);
  const quotedIdentifierRegex = /"([A-Za-z][A-Za-z0-9_-]{0,63})"/gu;
  for (const match of dslText.matchAll(quotedIdentifierRegex)) {
    const token = match[1];
    if (token) fieldTokens.add(token);
  }
  const pointerFieldRegex = /"\/([A-Za-z][A-Za-z0-9_-]{0,63})"/gu;
  for (const match of dslText.matchAll(pointerFieldRegex)) {
    const ptr = match[1];
    if (ptr && ptr !== 'items' && ptr !== 'total') fieldTokens.add(ptr);
  }
  const allFields = [...fieldTokens];
  const resources: Record<string, SurfaceResourcePolicy> = {};
  for (const res of resourceNames) {
    resources[res] = {
      readFields: allFields,
      filterFields: allFields,
      sortFields: allFields,
      allowGetOne: true,
      maxPageSize: SURFACE_LIMITS.maxPageSize,
    };
  }
  return { resources };
}

function parsePolicyJsonFile(policyFilePath: string): SurfacePolicy {
  if (!fs.existsSync(policyFilePath)) {
    throw new Error(`Surface policy file not found: ${policyFilePath}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(policyFilePath, 'utf8'));
  } catch (err) {
    throw new Error(`Invalid JSON in policy file ${policyFilePath}: ${err instanceof Error ? err.message : String(err)}`);
  }
  if (!isPlainRecord(parsed) || !isPlainRecord(parsed['resources'])) {
    throw new Error(`Invalid SurfacePolicy in ${policyFilePath}: expected { "resources": { ... } }`);
  }
  return parsed as unknown as SurfacePolicy;
}

function parseParamBindingsFile(paramsFilePath: string): SurfaceParamBindingsSpec {
  if (!fs.existsSync(paramsFilePath)) {
    throw new Error(`Surface params file not found: ${paramsFilePath}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(paramsFilePath, 'utf8'));
  } catch (err) {
    throw new Error(`Invalid JSON in params file ${paramsFilePath}: ${err instanceof Error ? err.message : String(err)}`);
  }
  if (!isPlainRecord(parsed) || !Array.isArray(parsed['params'])) {
    throw new Error(`Invalid SurfaceParamBindingsSpec in ${paramsFilePath}: expected { "params": [...] }`);
  }
  return parsed as unknown as SurfaceParamBindingsSpec;
}

export function detectSurfaceInputFormat(rawText: string, filePath: string, requested: SurfaceInputFormat): 'json' | 'dsl' {
  if (requested === 'json' || requested === 'dsl') return requested;
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.dsl' || ext === '.surface') return 'dsl';
  if (ext === '.json') return 'json';
  return rawText.trimStart().startsWith('{') ? 'json' : 'dsl';
}

/**
 * 解析并校验输入的 JSON `SurfaceSpec` 或 `surface-dsl` 文本，输出编译后的 Svelte 5 构件与标准 `svadmin-block-registry/v1` 清单。
 */
export function compileSurfaceSourceInput(input: {
  readonly sourceText: string;
  readonly sourcePath?: string;
  readonly format?: SurfaceInputFormat;
  readonly policy?: SurfacePolicy;
  readonly paramBindings?: SurfaceParamBindingsSpec;
  readonly blockName?: string;
  readonly componentName?: string;
  readonly registryName?: string;
  readonly peerRange?: string;
  readonly generatedAt?: string;
}): CompiledSurfaceCliOutput {
  const format = detectSurfaceInputFormat(
    input.sourceText,
    input.sourcePath ?? 'surface.json',
    input.format ?? 'auto',
  );

  let validatedSpec: SurfaceSpec;
  let repairsCount = 0;
  let droppedWidgetsCount = 0;

  if (format === 'json') {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(input.sourceText);
    } catch (err) {
      throw new Error(`Failed to parse SurfaceSpec JSON: ${err instanceof Error ? err.message : String(err)}`);
    }
    if (!isPlainRecord(parsedJson)) {
      throw new Error('SurfaceSpec JSON root must be an object');
    }
    const candidateVersion =
      typeof parsedJson['catalogVersion'] === 'string' && parsedJson['catalogVersion'].trim().length > 0
        ? parsedJson['catalogVersion']
        : undefined;
    const catalog = buildCliSurfaceCatalog(candidateVersion);
    const effectivePolicy = input.policy ?? deriveLocalDevPolicyFromJsonSpec(parsedJson, catalog);
    const validation = validateSurfaceSpec(parsedJson, catalog, effectivePolicy);
    if (!validation.ok) {
      const formattedIssues = validation.issues
        .map((issue) => `${issue.code} at ${issue.path || '/'}: ${issue.message}`)
        .join('; ');
      throw new Error(`SurfaceSpec validation failed: ${formattedIssues}`);
    }
    validatedSpec = validation.value;
  } else {
    const catalog = buildCliSurfaceCatalog();
    const effectivePolicy = input.policy ?? deriveLocalDevPolicyFromDsl(input.sourceText);
    const dslResult = parseSurfaceDslResilient(input.sourceText, catalog, effectivePolicy, {
      autoRepair: true,
      isolateWidgetErrors: false,
    });
    if (!dslResult.ok) {
      throw new Error(`Surface DSL validation failed (${dslResult.error.code}): ${dslResult.error.message}`);
    }
    if (dslResult.action === 'cannot-fulfill' || !dslResult.preview) {
      const reason = dslResult.action === 'cannot-fulfill' ? dslResult.response.message : 'Empty Surface preview';
      throw new Error(`Surface DSL did not produce a compilable SurfaceSpec: ${reason}`);
    }
    validatedSpec = dslResult.preview;
    repairsCount = dslResult.repairs.length;
    droppedWidgetsCount = dslResult.droppedWidgets.length;
  }

  const blockOptions: ExportSurfaceBlockOptions & { registryName?: string; generatedAt?: string } = {
    peerRange: input.peerRange ?? resolveShippedUiPeerRange(),
    ...(input.blockName !== undefined ? { blockName: input.blockName } : {}),
    ...(input.componentName !== undefined ? { componentName: input.componentName } : {}),
    ...(input.paramBindings !== undefined ? { paramBindings: input.paramBindings } : {}),
    ...(input.registryName !== undefined ? { registryName: input.registryName } : {}),
    ...(input.generatedAt !== undefined ? { generatedAt: input.generatedAt } : {}),
  };

  const artifact = compileSurfaceToSvelte(validatedSpec, blockOptions);
  const rawManifest = exportSurfaceAsRegistryManifest(validatedSpec, blockOptions);
  const manifest = parseBlockRegistryManifest(rawManifest);
  const firstBlock = manifest.blocks[0];
  if (!firstBlock) {
    throw new Error('Surface compilation produced an empty block registry manifest');
  }

  return {
    spec: validatedSpec,
    inputFormat: format,
    artifact,
    manifest,
    blockName: firstBlock.name,
    repairsCount,
    droppedWidgetsCount,
  };
}

export function parseSurfaceCommandArguments(args: string[]): SurfaceCommandArguments {
  let format: SurfaceInputFormat = 'auto';
  let projectDirectory = process.cwd();
  let policyFile: string | undefined;
  let paramsFile: string | undefined;
  let blockName: string | undefined;
  let componentName: string | undefined;
  let outFile: string | undefined;
  let exportManifest: string | true | undefined;
  let registryName: string | undefined;
  let write = false;
  let explicitDryRun = false;
  let upgrade = false;
  let remove = false;
  let diff = false;
  let json = false;
  const positional: string[] = [];

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === undefined) continue;
    if (arg === '--write') {
      write = true;
    } else if (arg === '--dry-run') {
      explicitDryRun = true;
    } else if (arg === '--upgrade') {
      upgrade = true;
    } else if (arg === '--remove') {
      remove = true;
    } else if (arg === '--diff') {
      diff = true;
    } else if (arg === '--json') {
      json = true;
    } else if (arg === '--format') {
      const val = args[i + 1];
      if (val !== 'auto' && val !== 'json' && val !== 'dsl') {
        throw new Error('--format expects one of: auto, json, dsl');
      }
      format = val;
      i += 1;
    } else if (arg.startsWith('--format=')) {
      const val = arg.slice('--format='.length);
      if (val !== 'auto' && val !== 'json' && val !== 'dsl') {
        throw new Error('--format expects one of: auto, json, dsl');
      }
      format = val;
    } else if (arg === '--project-dir') {
      const val = args[i + 1];
      if (!val) throw new Error('--project-dir requires a directory path');
      projectDirectory = path.resolve(process.cwd(), val);
      i += 1;
    } else if (arg.startsWith('--project-dir=')) {
      const val = arg.slice('--project-dir='.length);
      if (!val) throw new Error('--project-dir requires a directory path');
      projectDirectory = path.resolve(process.cwd(), val);
    } else if (arg === '--policy') {
      const val = args[i + 1];
      if (!val) throw new Error('--policy requires a JSON file path');
      policyFile = path.resolve(process.cwd(), val);
      i += 1;
    } else if (arg.startsWith('--policy=')) {
      const val = arg.slice('--policy='.length);
      if (!val) throw new Error('--policy requires a JSON file path');
      policyFile = path.resolve(process.cwd(), val);
    } else if (arg === '--params') {
      const val = args[i + 1];
      if (!val) throw new Error('--params requires a JSON file path');
      paramsFile = path.resolve(process.cwd(), val);
      i += 1;
    } else if (arg.startsWith('--params=')) {
      const val = arg.slice('--params='.length);
      if (!val) throw new Error('--params requires a JSON file path');
      paramsFile = path.resolve(process.cwd(), val);
    } else if (arg === '--block-name') {
      const val = args[i + 1];
      if (!val) throw new Error('--block-name requires a block slug');
      blockName = val;
      i += 1;
    } else if (arg.startsWith('--block-name=')) {
      const val = arg.slice('--block-name='.length);
      if (!val) throw new Error('--block-name requires a block slug');
      blockName = val;
    } else if (arg === '--component-name') {
      const val = args[i + 1];
      if (!val) throw new Error('--component-name requires a PascalCase component identifier');
      componentName = val;
      i += 1;
    } else if (arg.startsWith('--component-name=')) {
      const val = arg.slice('--component-name='.length);
      if (!val) throw new Error('--component-name requires a PascalCase component identifier');
      componentName = val;
    } else if (arg === '--out') {
      const val = args[i + 1];
      if (!val) throw new Error('--out requires an output .svelte file path');
      outFile = path.resolve(process.cwd(), val);
      i += 1;
    } else if (arg.startsWith('--out=')) {
      const val = arg.slice('--out='.length);
      if (!val) throw new Error('--out requires an output .svelte file path');
      outFile = path.resolve(process.cwd(), val);
    } else if (arg === '--registry-name') {
      const val = args[i + 1];
      if (!val) throw new Error('--registry-name requires a value');
      registryName = val;
      i += 1;
    } else if (arg.startsWith('--registry-name=')) {
      const val = arg.slice('--registry-name='.length);
      if (!val) throw new Error('--registry-name requires a value');
      registryName = val;
    } else if (arg === '--export-manifest') {
      const next = args[i + 1];
      if (next !== undefined && !next.startsWith('-')) {
        exportManifest = path.resolve(process.cwd(), next);
        i += 1;
      } else {
        exportManifest = true;
      }
    } else if (arg.startsWith('--export-manifest=')) {
      const val = arg.slice('--export-manifest='.length);
      exportManifest = val ? path.resolve(process.cwd(), val) : true;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }

  if (positional.length !== 1) {
    throw new Error(
      'Usage: create-svadmin surface <spec.json|surface.dsl> [--project-dir <dir>] [--policy <policy.json>] [--params <params.json>] [--block-name <slug>] [--component-name <Name>] [--out <file.svelte>] [--export-manifest [blocks.v1.json]] [--dry-run|--write|--diff|--upgrade|--remove] [--json]',
    );
  }
  if (explicitDryRun && write) throw new Error('--dry-run and --write are mutually exclusive');
  if (diff && write) throw new Error('--diff and --write are mutually exclusive');
  if (upgrade && remove) throw new Error('--upgrade and --remove are mutually exclusive');
  if (outFile !== undefined && (diff || upgrade || remove)) {
    throw new Error('--out standalone file mode cannot be combined with --diff, --upgrade, or --remove');
  }

  return {
    inputFile: path.resolve(process.cwd(), positional[0] as string),
    format,
    projectDirectory,
    write,
    upgrade,
    remove,
    diff,
    json,
    ...(policyFile !== undefined ? { policyFile } : {}),
    ...(paramsFile !== undefined ? { paramsFile } : {}),
    ...(blockName !== undefined ? { blockName } : {}),
    ...(componentName !== undefined ? { componentName } : {}),
    ...(outFile !== undefined ? { outFile } : {}),
    ...(exportManifest !== undefined ? { exportManifest } : {}),
    ...(registryName !== undefined ? { registryName } : {}),
  };
}

export function planSurfaceProjectBlock(
  projectDirectory: string,
  compiled: CompiledSurfaceCliOutput,
  options: { readonly mode?: 'install' | 'upgrade' | 'remove' } = {},
): AddBlockPlan {
  return planAddRegistryBlock(
    projectDirectory,
    compiled.manifest,
    compiled.blockName,
    options.mode !== undefined ? { mode: options.mode } : {},
  );
}

export function diffSurfaceProjectBlock(
  projectDirectory: string,
  compiled: CompiledSurfaceCliOutput,
): readonly BlockFileDiff[] {
  return diffInstalledRegistryBlock(projectDirectory, compiled.manifest, compiled.blockName);
}

export function surfaceCommand(args: string[]): void {
  const options = parseSurfaceCommandArguments(args);
  if (!fs.existsSync(options.inputFile)) {
    throw new Error(`Surface input file not found: ${options.inputFile}`);
  }
  const sourceText = fs.readFileSync(options.inputFile, 'utf8');
  const policy = options.policyFile !== undefined ? parsePolicyJsonFile(options.policyFile) : undefined;
  const paramBindings = options.paramsFile !== undefined ? parseParamBindingsFile(options.paramsFile) : undefined;

  const compiled = compileSurfaceSourceInput({
    sourceText,
    sourcePath: options.inputFile,
    format: options.format,
    ...(policy !== undefined ? { policy } : {}),
    ...(paramBindings !== undefined ? { paramBindings } : {}),
    ...(options.blockName !== undefined ? { blockName: options.blockName } : {}),
    ...(options.componentName !== undefined ? { componentName: options.componentName } : {}),
    ...(options.registryName !== undefined ? { registryName: options.registryName } : {}),
  });

  if (options.exportManifest !== undefined) {
    const serialized = `${JSON.stringify(compiled.manifest, null, 2)}\n`;
    if (typeof options.exportManifest === 'string') {
      fs.mkdirSync(path.dirname(options.exportManifest), { recursive: true });
      fs.writeFileSync(options.exportManifest, serialized, 'utf8');
      if (!options.json) {
        console.log(pc.green(`  ✔ exported svadmin-block-registry/v1 manifest (${compiled.blockName}) to ${options.exportManifest}`));
      }
    } else if (options.outFile === undefined && !options.write && !options.diff) {
      process.stdout.write(serialized);
      return;
    }
    if (typeof options.exportManifest === 'string' && options.outFile === undefined && !options.write && !options.diff) {
      if (options.json) {
        console.log(JSON.stringify({
          exportedManifest: options.exportManifest,
          block: compiled.blockName,
          componentName: compiled.artifact.componentName,
          widgetCount: compiled.artifact.widgetCount,
          sha256: sha256(compiled.artifact.svelteCode),
        }, null, 2));
      }
      return;
    }
  }

  if (options.outFile !== undefined) {
    const digest = sha256(compiled.artifact.svelteCode);
    if (options.write) {
      fs.mkdirSync(path.dirname(options.outFile), { recursive: true });
      fs.writeFileSync(options.outFile, compiled.artifact.svelteCode, 'utf8');
    }
    if (options.json) {
      console.log(JSON.stringify({
        mode: 'standalone-file',
        wrote: options.write,
        outFile: options.outFile,
        componentName: compiled.artifact.componentName,
        surfaceId: compiled.spec.surfaceId,
        inputFormat: compiled.inputFormat,
        widgetCount: compiled.artifact.widgetCount,
        requiredPackages: compiled.artifact.requiredPackages,
        sha256: digest,
      }, null, 2));
      return;
    }
    console.log(`\nsvadmin surface — ${options.outFile}`);
    console.log(`  ${pc.dim(`surface "${compiled.spec.surfaceId}" (${compiled.inputFormat}, ${compiled.artifact.widgetCount} widgets)`)}`);
    if (options.write) {
      console.log(pc.green(`  ✔ wrote ${options.outFile} (${digest.slice(0, 12)})`));
    } else {
      console.log(`  ${pc.green('create  ')} ${options.outFile}`);
      console.log('\nDry run only; re-run with --write to emit the Svelte 5 component.');
    }
    console.log();
    return;
  }

  if (options.diff) {
    const diffs = diffSurfaceProjectBlock(options.projectDirectory, compiled);
    if (options.json) {
      console.log(JSON.stringify(diffs, null, 2));
      return;
    }
    console.log(`\nsvadmin surface --diff ${compiled.blockName} — ${options.projectDirectory}`);
    for (const fileDiff of diffs) {
      console.log(`  [${fileDiff.status}] ${fileDiff.relativePath}`);
      if (fileDiff.unifiedDiff) {
        process.stdout.write(fileDiff.unifiedDiff);
      }
    }
    return;
  }

  const mode = options.remove ? 'remove' : options.upgrade ? 'upgrade' : undefined;
  const plan = planSurfaceProjectBlock(
    options.projectDirectory,
    compiled,
    mode !== undefined ? { mode } : {},
  );

  if (options.json) {
    const payload = {
      ...serializeAddBlockPlan(plan),
      surfaceId: compiled.spec.surfaceId,
      inputFormat: compiled.inputFormat,
      componentName: compiled.artifact.componentName,
      widgetCount: compiled.artifact.widgetCount,
      repairsCount: compiled.repairsCount,
      ...(typeof options.exportManifest === 'string' ? { exportedManifest: options.exportManifest } : {}),
    };
    if (options.write) {
      const result = writeAddBlock(plan);
      console.log(JSON.stringify({ ...payload, wrote: true, written: result.written, conflicts: result.conflicts }, null, 2));
      return;
    }
    console.log(JSON.stringify({ ...payload, wrote: false }, null, 2));
    return;
  }

  console.log(`\nsvadmin surface ${compiled.blockName} — ${options.projectDirectory}`);
  console.log(`  ${pc.dim(`surface "${compiled.spec.surfaceId}" (${compiled.inputFormat}, ${compiled.artifact.widgetCount} widgets) -> mode: ${plan.mode}`)}`);
  for (const entry of plan.entries) {
    const marker = entry.action === 'conflict'
      ? pc.red('conflict')
      : entry.action === 'skip'
        ? pc.dim('skip    ')
        : pc.green(entry.action.padEnd(8));
    console.log(`  ${marker} ${entry.relativePath}`);
  }
  if (plan.entries.some((entry) => entry.action === 'conflict')) {
    console.log(pc.yellow('\n  Locally modified files are never overwritten. Run with --diff to inspect changes.'));
  }
  if (!options.write) {
    console.log('\nDry run only; re-run with --write to eject the Svelte 5 block and record svadmin.materials.json.');
    if (plan.mode !== 'remove') console.log(`\n${plan.registrationHint}\n`);
    return;
  }

  const writeResult = writeAddBlock(plan);
  if (writeResult.written.length > 0) {
    console.log(pc.green(`  ✔ wrote ${writeResult.written.join(', ')}`));
  }
  if (writeResult.preserved.length > 0) {
    console.log(pc.dim(`  • preserved ${writeResult.preserved.join(', ')}`));
  }
  if (writeResult.conflicts.length > 0) {
    console.log(pc.yellow(`  ${writeResult.conflicts.length} file(s) left untouched: ${writeResult.conflicts.join(', ')}`));
  }
  if (plan.mode !== 'remove') {
    console.log(`\n${plan.registrationHint}`);
  }
  console.log();
}
