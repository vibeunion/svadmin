/**
 * `@svadmin/create` Surface 纯 TS 编译内核。
 *
 * 负责将单份 JSON `SurfaceSpec` 或 `surface-dsl` (`.dsl` / `.surface`) 源码经由
 * `@svadmin/surface` 白名单目录与 RBAC 策略完成零妥协 Fail-Closed 校验，并编译为
 * Svelte 5 Runes (`.svelte`) 构件及 `svadmin-block-registry/v1` 区块清单。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SURFACE_LIMITS,
  parseSurfaceDslResilient,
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
  applySurfaceWritebackPatch,
  compileSurfaceToGpuiSvelte,
  compileSurfaceToRustGpui,
  compileSurfaceToSvelte,
  computeCodegenSha256,
  exportSurfaceAsRegistryManifest,
  type CompiledSurfaceRustGpuiArtifact,
  type CompiledSurfaceSvelteArtifact,
  type ExportSurfaceBlockOptions,
  type SurfaceCompileTarget,
  type SurfaceWritebackPatch,
} from '@svadmin/surface/codegen';
import { createRichSurfaceDefinitions } from '@svadmin/surface/rich-contracts';
import {
  parseBlockRegistryManifest,
  type BlockRegistryManifest,
} from './block-registry';
import { loadScaffoldManifest } from './project-manifest';

export type SurfaceInputFormat = 'auto' | 'json' | 'dsl';
export type { SurfaceCompileTarget, SurfaceWritebackPatch };

export interface CompiledSurfaceCliOutput {
  readonly spec: SurfaceSpec;
  readonly inputFormat: 'json' | 'dsl';
  readonly target: SurfaceCompileTarget;
  readonly artifact: CompiledSurfaceSvelteArtifact;
  readonly rustArtifact?: CompiledSurfaceRustGpuiArtifact;
  readonly manifest: BlockRegistryManifest;
  readonly blockName: string;
  readonly repairsCount: number;
  readonly droppedWidgetsCount: number;
}

export function resolveShippedUiPeerRange(): string {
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
    createRichSurfaceDefinitions(createBusinessSurfaceDefinitions()),
  );
  return versionOverride !== undefined ? { version: versionOverride, widgets: full.widgets } : full;
}

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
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

export function parsePolicyJsonFile(policyFilePath: string): SurfacePolicy {
  if (!fs.existsSync(policyFilePath)) {
    throw new Error(`Surface policy file not found: ${policyFilePath}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(policyFilePath, 'utf8'));
  } catch (err) {
    throw new Error(
      `Invalid JSON in policy file ${policyFilePath}: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }
  if (!isPlainRecord(parsed) || !isPlainRecord(parsed['resources'])) {
    throw new Error(`Invalid SurfacePolicy in ${policyFilePath}: expected { "resources": { ... } }`);
  }
  return parsed as unknown as SurfacePolicy;
}

export function parseParamBindingsFile(paramsFilePath: string): SurfaceParamBindingsSpec {
  if (!fs.existsSync(paramsFilePath)) {
    throw new Error(`Surface params file not found: ${paramsFilePath}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(paramsFilePath, 'utf8'));
  } catch (err) {
    throw new Error(
      `Invalid JSON in params file ${paramsFilePath}: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }
  if (!isPlainRecord(parsed) || !Array.isArray(parsed['params'])) {
    throw new Error(`Invalid SurfaceParamBindingsSpec in ${paramsFilePath}: expected { "params": [...] }`);
  }
  return parsed as unknown as SurfaceParamBindingsSpec;
}

export function detectSurfaceInputFormat(
  rawText: string,
  filePath: string,
  requested: SurfaceInputFormat,
): 'json' | 'dsl' {
  if (requested === 'json' || requested === 'dsl') return requested;
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.dsl' || ext === '.surface') return 'dsl';
  if (ext === '.json') return 'json';
  return rawText.trimStart().startsWith('{') ? 'json' : 'dsl';
}

const KNOWN_PATCH_OPS = new Set([
  'updateSurfaceTitle',
  'updateWidgetProps',
  'resizeWidgetSpan',
  'reorderWidgets',
  'removeWidget',
  'hideTableColumn',
  'reorderTableColumns',
]);

export function parseWritebackPatchesFile(patchFilePath: string): readonly SurfaceWritebackPatch[] {
  if (!fs.existsSync(patchFilePath)) {
    throw new Error(`Surface patch file not found: ${patchFilePath}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(patchFilePath, 'utf8'));
  } catch (err) {
    throw new Error(
      `Invalid JSON in patch file ${patchFilePath}: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }
  const list = Array.isArray(parsed) ? parsed : [parsed];
  if (
    list.length === 0 ||
    !list.every(
      (item) =>
        isPlainRecord(item) &&
        typeof item['op'] === 'string' &&
        KNOWN_PATCH_OPS.has(item['op']),
    )
  ) {
    throw new Error(
      `Invalid SurfaceWritebackPatch in ${patchFilePath}: expected patch object or array with supported "op"`,
    );
  }
  return list as unknown as readonly SurfaceWritebackPatch[];
}

function toBlockSlug(raw: string): string {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 38);
  if (!slug || !/^[a-z]/u.test(slug)) return `surface-${slug || 'view'}`.slice(0, 38);
  return slug;
}

/**
 * 解析并校验输入的 JSON `SurfaceSpec` 或 `surface-dsl` 文本，支持可选 `SurfaceWritebackPatch` 增量回写，
 * 并输出 `svelte`、`gpui-svelte` 或 `rust-gpui` 目标构件与标准 `svadmin-block-registry/v1` 清单。
 */
export function compileSurfaceSourceInput(input: {
  readonly sourceText: string;
  readonly sourcePath?: string;
  readonly format?: SurfaceInputFormat;
  readonly target?: SurfaceCompileTarget;
  readonly patches?: readonly SurfaceWritebackPatch[];
  readonly policy?: SurfacePolicy;
  readonly paramBindings?: SurfaceParamBindingsSpec;
  readonly blockName?: string;
  readonly componentName?: string;
  readonly registryName?: string;
  readonly peerRange?: string;
  readonly generatedAt?: string;
}): CompiledSurfaceCliOutput {
  const target: SurfaceCompileTarget = input.target ?? 'svelte';
  const format = detectSurfaceInputFormat(
    input.sourceText,
    input.sourcePath ?? 'surface.json',
    input.format ?? 'auto',
  );

  let validatedSpec: SurfaceSpec;
  let effectiveCatalog: SurfaceCatalog;
  let effectivePolicy: SurfacePolicy;
  let repairsCount = 0;
  let droppedWidgetsCount = 0;

  if (format === 'json') {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(input.sourceText);
    } catch (err) {
      throw new Error(
        `Failed to parse SurfaceSpec JSON: ${err instanceof Error ? err.message : String(err)}`,
        { cause: err },
      );
    }
    if (!isPlainRecord(parsedJson)) {
      throw new Error('SurfaceSpec JSON root must be an object');
    }
    const candidateVersion =
      typeof parsedJson['catalogVersion'] === 'string' && parsedJson['catalogVersion'].trim().length > 0
        ? parsedJson['catalogVersion']
        : undefined;
    effectiveCatalog = buildCliSurfaceCatalog(candidateVersion);
    effectivePolicy = input.policy ?? deriveLocalDevPolicyFromJsonSpec(parsedJson, effectiveCatalog);
    const validation = validateSurfaceSpec(parsedJson, effectiveCatalog, effectivePolicy);
    if (!validation.ok) {
      const formattedIssues = validation.issues
        .map((issue) => `${issue.code} at ${issue.path || '/'}: ${issue.message}`)
        .join('; ');
      throw new Error(`SurfaceSpec validation failed: ${formattedIssues}`);
    }
    validatedSpec = validation.value;
  } else {
    effectiveCatalog = buildCliSurfaceCatalog();
    effectivePolicy = input.policy ?? deriveLocalDevPolicyFromDsl(input.sourceText);
    const dslResult = parseSurfaceDslResilient(input.sourceText, effectiveCatalog, effectivePolicy, {
      autoRepair: true,
      isolateWidgetErrors: true,
    });
    if (!dslResult.ok) {
      const detail = dslResult.error.issues.length > 0
        ? dslResult.error.issues.map((i) => `${i.code} at ${i.path || '/'}: ${i.message}`).join('; ')
        : dslResult.error.message;
      throw new Error(`Surface DSL validation failed (${dslResult.error.code}): ${detail}`);
    }
    if (dslResult.droppedWidgets.length > 0) {
      const dropped = dslResult.droppedWidgets
        .map((w) => `${w.code} on "${w.widgetId ?? w.ref}": ${w.message}`)
        .join('; ');
      throw new Error(`Surface DSL validation failed: ${dropped}`);
    }
    if (dslResult.action === 'cannot-fulfill' || !dslResult.preview) {
      const reason = dslResult.action === 'cannot-fulfill' ? dslResult.response.message : 'Empty Surface preview';
      throw new Error(`Surface DSL did not produce a compilable SurfaceSpec: ${reason}`);
    }
    validatedSpec = dslResult.preview;
    repairsCount = dslResult.repairs.length;
    droppedWidgetsCount = dslResult.droppedWidgets.length;
  }

  if (input.patches && input.patches.length > 0) {
    const patched = applySurfaceWritebackPatch(validatedSpec, input.patches);
    const revalidation = validateSurfaceSpec(patched, effectiveCatalog, effectivePolicy);
    if (!revalidation.ok) {
      const formattedIssues = revalidation.issues
        .map((issue) => `${issue.code} at ${issue.path || '/'}: ${issue.message}`)
        .join('; ');
      throw new Error(`Patched SurfaceSpec validation failed: ${formattedIssues}`);
    }
    validatedSpec = revalidation.value;
  }

  const blockOptions: ExportSurfaceBlockOptions & { registryName?: string; generatedAt?: string } = {
    peerRange: input.peerRange ?? resolveShippedUiPeerRange(),
    ...(input.blockName !== undefined ? { blockName: input.blockName } : {}),
    ...(input.componentName !== undefined ? { componentName: input.componentName } : {}),
    ...(input.paramBindings !== undefined ? { paramBindings: input.paramBindings } : {}),
    ...(input.registryName !== undefined ? { registryName: input.registryName } : {}),
    ...(input.generatedAt !== undefined ? { generatedAt: input.generatedAt } : {}),
  };

  if (target === 'gpui-svelte') {
    const blockName = toBlockSlug(input.blockName ?? validatedSpec.surfaceId);
    const gpuiArtifact = compileSurfaceToGpuiSvelte(validatedSpec, {
      ...(input.componentName !== undefined ? { componentName: input.componentName } : {}),
      ...(input.paramBindings !== undefined ? { paramBindings: input.paramBindings } : {}),
    });
    const targetPath = `src/features/${blockName}/${gpuiArtifact.fileName}`;
    const rawManifest = {
      $schema: 'urn:svadmin:schema:block-registry:v1',
      $schemaVersion: 'svadmin-block-registry/v1',
      name: input.registryName ?? 'surface-gpui-blocks',
      generatedAt: input.generatedAt ?? new Date().toISOString(),
      blocks: [
        {
          name: blockName,
          version: '1.0.0',
          peerRange: blockOptions.peerRange ?? '^0.149.0',
          requires: ['@svadmin/core', '@svadmin/gpui'],
          title: validatedSpec.title,
          description: `GPUI-safe Svelte 5 block compiled from SurfaceSpec "${validatedSpec.surfaceId}".`,
          category: 'dashboard' as const,
          registrationHint: `Render ${targetPath} via @svadmin/gpui (gpuix-svelte) or web preview.`,
          files: [
            {
              path: targetPath,
              content: gpuiArtifact.svelteCode,
              sha256: computeCodegenSha256(gpuiArtifact.svelteCode),
            },
          ],
        },
      ],
    };
    const manifest = parseBlockRegistryManifest(rawManifest);
    return {
      spec: validatedSpec,
      inputFormat: format,
      target,
      artifact: gpuiArtifact,
      manifest,
      blockName,
      repairsCount,
      droppedWidgetsCount,
    };
  }

  if (target === 'rust-gpui') {
    const blockName = toBlockSlug(input.blockName ?? validatedSpec.surfaceId);
    const rustArtifact = compileSurfaceToRustGpui(validatedSpec, {
      ...(input.componentName !== undefined ? { structName: input.componentName } : {}),
      crateName: blockName,
    });
    const viewFile = rustArtifact.files.find((f) => f.path === 'src/surface_view.rs');
    const rawManifest = {
      $schema: 'urn:svadmin:schema:block-registry:v1',
      $schemaVersion: 'svadmin-block-registry/v1',
      name: input.registryName ?? 'surface-rust-gpui-blocks',
      generatedAt: input.generatedAt ?? new Date().toISOString(),
      blocks: [
        {
          name: blockName,
          version: '0.1.0',
          peerRange: blockOptions.peerRange ?? '^0.149.0',
          requires: [],
          title: validatedSpec.title,
          description: `Route B pure Rust GPUI (Edition ${rustArtifact.edition}) crate generated from SurfaceSpec "${validatedSpec.surfaceId}".`,
          category: 'dashboard' as const,
          registrationHint: `Run "cargo run" inside src/features/${blockName} with Rust toolchain.`,
          files: rustArtifact.files.map((file) => ({
            path: `src/features/${blockName}/${file.path}`,
            content: file.content,
            sha256: file.sha256,
          })),
        },
      ],
    };
    const manifest = parseBlockRegistryManifest(rawManifest);
    return {
      spec: validatedSpec,
      inputFormat: format,
      target,
      artifact: {
        componentName: rustArtifact.structName,
        fileName: 'src/surface_view.rs',
        svelteCode: viewFile?.content ?? '',
        requiredPackages: [],
        widgetCount: rustArtifact.widgetCount,
      },
      rustArtifact,
      manifest,
      blockName,
      repairsCount,
      droppedWidgetsCount,
    };
  }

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
    target: 'svelte',
    artifact,
    manifest,
    blockName: firstBlock.name,
    repairsCount,
    droppedWidgetsCount,
  };
}
