/**
 * `@svadmin/surface/codegen` — 生成式画布到静态 Svelte 5 源码与 `svadmin-block-registry/v1` 物料包的确定性反向固化编译器。
 *
 * 将任意通过 `validateSurfaceSpec` 校验的 `SurfaceSpec`（含全目录 16+ 组件、3 层递归容器、`visibleWhen` 条件显隐、
 * `$params` 端侧响应式过滤/排序联动、7 类统计图表完整字段映射、详情/动态流/SvarGrid 与受控表单 DataProvider Mutation）
 * 一键无损编译为标准 Svelte 5 Runes (`.svelte`) 页面组件，或打包为 `@svadmin/create add block` 可安装的区块清单。
 */
import {
  CHART_WIDGET_TYPES,
  buildSourceDeclarations,
  escapeSvelteText,
  renderSurfaceWidgetMarkup,
} from './codegen-widgets.js';
import type { SurfaceMutationBinding } from './mutations.js';
import type { SurfaceParamBindingsSpec } from './reactive-params.js';
import {
  compileSurfaceToGpuiSvelte,
  type CompileSurfaceToGpuiOptions,
  type CompiledSurfaceGpuiArtifact,
} from './codegen-gpui.js';
import {
  compileSurfaceToRustGpui,
  type CompileSurfaceToRustGpuiOptions,
  type CompiledRustGpuiFile,
  type CompiledSurfaceRustGpuiArtifact,
} from './codegen-rust-gpui.js';
import {
  applySurfaceWritebackPatch,
  type SurfaceCompileTarget,
  type SurfaceWritebackPatch,
} from './surface-writeback.js';
import { validateSurfaceSpec } from './validation.js';
import type {
  SurfaceCatalog,
  SurfaceDataSource,
  SurfacePolicy,
  SurfaceSpec,
  SurfaceWidget,
} from './types.js';

export {
  applySurfaceWritebackPatch,
  compileSurfaceToGpuiSvelte,
  compileSurfaceToRustGpui,
  type CompileSurfaceToGpuiOptions,
  type CompileSurfaceToRustGpuiOptions,
  type CompiledRustGpuiFile,
  type CompiledSurfaceGpuiArtifact,
  type CompiledSurfaceRustGpuiArtifact,
  type SurfaceCompileTarget,
  type SurfaceWritebackPatch,
};

export interface CompileSurfaceToSvelteOptions {
  /** 生成的组件类名（PascalCase），默认根据 `spec.surfaceId` 推导。 */
  readonly componentName?: string;
  /** 可选 `$params` 响应式筛选栏定义，提供时自动生成 `$state` 筛选器、双向绑定控件及 `$derived` 数据源重查参数。 */
  readonly paramBindings?: SurfaceParamBindingsSpec;
  /** 可选受控表单写回绑定（`widgetId -> SurfaceMutationBinding`），自动生成 `useCreate` / `useUpdate` DataProvider 接入代码。 */
  readonly mutations?: Readonly<Record<string, SurfaceMutationBinding>>;
  /** 是否在顶部生成来源注释头，默认 `true`。 */
  readonly includeBanner?: boolean;
}

export interface CompiledSurfaceSvelteArtifact {
  readonly componentName: string;
  readonly fileName: string;
  readonly svelteCode: string;
  readonly requiredPackages: readonly string[];
  readonly widgetCount: number;
}

export interface ExportedSurfaceRegistryFile {
  readonly path: string;
  readonly content: string;
  readonly sha256: string;
}

export interface ExportedSurfaceRegistryBlock {
  readonly name: string;
  readonly version: string;
  readonly peerRange: string;
  readonly requires: readonly string[];
  readonly title: string;
  readonly titleZh?: string;
  readonly description: string;
  readonly descriptionZh?: string;
  readonly category: 'list' | 'form' | 'dashboard' | 'detail' | 'ai';
  readonly registrationHint: string;
  readonly files: readonly ExportedSurfaceRegistryFile[];
}

export interface ExportedSurfaceRegistryManifest {
  readonly $schema: string;
  readonly $schemaVersion: 'svadmin-block-registry/v1';
  readonly name: string;
  readonly generatedAt: string;
  readonly blocks: readonly ExportedSurfaceRegistryBlock[];
}

import { computeCodegenSha256 } from './codegen-hash.js';
export { computeCodegenSha256 };

function toPascalIdentifier(raw: string): string {
  const cleaned = raw
    .split(/[^A-Za-z0-9]+/u)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  return /^[A-Z]/u.test(cleaned) ? cleaned : `Surface${cleaned || 'Page'}`;
}

function toKebabSlug(raw: string): string {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 38);
  if (!slug || !/^[a-z]/u.test(slug)) return `surface-${slug || 'view'}`.slice(0, 38);
  return slug;
}

function toCamelVar(prefix: string, id: string): string {
  const suffix = toPascalIdentifier(id);
  return `${prefix}${suffix}`;
}

function extractChildIds(widget: SurfaceWidget): readonly string[] {
  const p = widget.props;
  if (widget.type === 'stack-container' && Array.isArray(p['widgetIds'])) {
    return (p['widgetIds'] as unknown[]).filter((x): x is string => typeof x === 'string');
  }
  if (widget.type === 'tabs-container' && Array.isArray(p['tabs'])) {
    return p['tabs'].flatMap((tab) =>
      tab && typeof tab === 'object' && Array.isArray((tab as Record<string, unknown>)['widgetIds'])
        ? ((tab as Record<string, unknown>)['widgetIds'] as unknown[]).filter(
            (x): x is string => typeof x === 'string',
          )
        : [],
    );
  }
  if (widget.type === 'collapse-container' && Array.isArray(p['panels'])) {
    return p['panels'].flatMap((panel) =>
      panel &&
      typeof panel === 'object' &&
      Array.isArray((panel as Record<string, unknown>)['widgetIds'])
        ? ((panel as Record<string, unknown>)['widgetIds'] as unknown[]).filter(
            (x): x is string => typeof x === 'string',
          )
        : [],
    );
  }
  if (widget.type === 'split-container') {
    const left = Array.isArray(p['leftWidgetIds'])
      ? (p['leftWidgetIds'] as unknown[]).filter((x): x is string => typeof x === 'string')
      : [];
    const right = Array.isArray(p['rightWidgetIds'])
      ? (p['rightWidgetIds'] as unknown[]).filter((x): x is string => typeof x === 'string')
      : [];
    return [...left, ...right];
  }
  return [];
}

function buildSourceBindingAccess(
  widget: SurfaceWidget,
  sourceVars: ReadonlyMap<string, { varName: string; source: SurfaceDataSource }>,
): string {
  if (!widget.binding) return 'undefined';
  const entry = sourceVars.get(widget.binding.sourceId);
  if (!entry) return 'undefined';
  const baseExpr =
    entry.source.type === 'resource-list'
      ? `{ items: ${entry.varName}.data ?? [], total: ${entry.varName}.total ?? 0 }`
      : `${entry.varName}.data`;
  const ptr = widget.binding.pointer?.trim() ?? '';
  if (!ptr || ptr === '/') return baseExpr;
  if (entry.source.type === 'resource-list' && ptr === '/items') {
    return `(${entry.varName}.data ?? [])`;
  }
  if (entry.source.type === 'resource-list' && ptr === '/total') {
    return `(${entry.varName}.total ?? 0)`;
  }
  const segments = ptr
    .split('/')
    .filter(Boolean)
    .map((seg) => `[${JSON.stringify(seg)}]`)
    .join('?.');
  return `(${baseExpr} as Record<string, unknown> | undefined)?.${segments}`;
}

/**
 * 将已校验的 `SurfaceSpec` 无损编译为静态可维护的 Svelte 5 Runes `.svelte` 组件代码。
 */
export function compileSurfaceToSvelte(
  spec: SurfaceSpec,
  options: CompileSurfaceToSvelteOptions = {},
): CompiledSurfaceSvelteArtifact {
  const componentName = options.componentName ?? `${toPascalIdentifier(spec.surfaceId)}Surface`;
  const fileName = `${componentName}.svelte`;
  const includeBanner = options.includeBanner ?? true;
  const mutations = options.mutations ?? {};

  const hasListSource = spec.dataSources.some((s) => s.type === 'resource-list');
  const hasOneSource = spec.dataSources.some((s) => s.type === 'resource-one');
  const hasCreateMutation = Object.values(mutations).some((m) => m.operation === 'create');
  const hasUpdateMutation = Object.values(mutations).some((m) => m.operation === 'update');

  const hasCharts = spec.widgets.some((w) => CHART_WIDGET_TYPES.has(w.type));
  const hasTables = spec.widgets.some((w) => w.type === 'resource-table' || w.type === 'table');
  const hasMetrics = spec.widgets.some((w) => w.type === 'metric');
  const hasForms = spec.widgets.some((w) => w.type === 'surface-form' || w.type === 'resource-form');
  const hasDetails = spec.widgets.some((w) => w.type === 'resource-detail');
  const hasActivities = spec.widgets.some((w) => w.type === 'activity-feed');
  const hasSvarGrid = spec.widgets.some((w) => w.type === 'svar-data-grid');

  const coreImports: string[] = [];
  if (hasListSource) coreImports.push('useList');
  if (hasOneSource) coreImports.push('useOne');
  if (hasCreateMutation) coreImports.push('useCreate');
  if (hasUpdateMutation) coreImports.push('useUpdate');

  const uiImports: string[] = ['PageContainer', 'Card'];
  if (hasMetrics) uiImports.push('MetricBlock');
  if (hasTables) uiImports.push('AutoTable');
  if (hasDetails) uiImports.push('ProDescriptions');
  if (hasActivities) uiImports.push('ActivityFeed');
  if (hasSvarGrid) uiImports.push('SvarDataGrid');
  if (hasForms) uiImports.push('Button', 'Input');

  const requiredPackages = ['@svadmin/ui'];
  if (coreImports.length > 0) requiredPackages.unshift('@svadmin/core');
  if (hasCharts) requiredPackages.push('@svadmin/charts');

  const sourceVars = new Map<string, { varName: string; source: SurfaceDataSource }>();
  for (const src of spec.dataSources) {
    sourceVars.set(src.id, { varName: toCamelVar('source', src.id), source: src });
  }

  const mutationVarNames = new Map<string, string>();
  for (const [widgetId] of Object.entries(mutations)) {
    mutationVarNames.set(widgetId, toCamelVar('mutate', widgetId));
  }

  const widgetsById = new Map<string, SurfaceWidget>(spec.widgets.map((w) => [w.id, w]));
  const claimedIds = new Set<string>();
  for (const w of spec.widgets) {
    for (const cid of extractChildIds(w)) claimedIds.add(cid);
  }

  const scriptLines: string[] = ['<script lang="ts">'];
  if (includeBanner) {
    scriptLines.push(`  // Generated from SurfaceSpec "${spec.surfaceId}" (${spec.schemaVersion})`);
  }
  if (coreImports.length > 0) {
    scriptLines.push(`  import { ${coreImports.join(', ')} } from '@svadmin/core';`);
  }
  scriptLines.push(`  import { ${uiImports.join(', ')} } from '@svadmin/ui';`);
  if (hasCharts) {
    scriptLines.push("  import { Chart } from '@svadmin/charts';");
  }

  if (options.paramBindings && options.paramBindings.params.length > 0) {
    const initialParamsObj: Record<string, unknown> = {};
    for (const p of options.paramBindings.params) {
      initialParamsObj[p.name] = p.defaultValue;
    }
    scriptLines.push('');
    scriptLines.push(
      `  let params = $state<Record<string, string | number | boolean | null>>(${JSON.stringify(initialParamsObj, null, 2).replace(/\n/gu, '\n  ')});`,
    );
  }

  const hasTabs = spec.widgets.some((w) => w.type === 'tabs-container');
  if (hasTabs) {
    const tabDefaults: Record<string, string> = {};
    for (const w of spec.widgets) {
      if (w.type === 'tabs-container') {
        const tabs = Array.isArray(w.props['tabs']) ? w.props['tabs'] : [];
        const firstTab = tabs[0];
        const firstKey =
          firstTab &&
          typeof firstTab === 'object' &&
          typeof (firstTab as Record<string, unknown>)['key'] === 'string'
            ? ((firstTab as Record<string, unknown>)['key'] as string)
            : 'tab-1';
        tabDefaults[w.id] =
          typeof w.props['defaultTab'] === 'string' ? (w.props['defaultTab'] as string) : firstKey;
      }
    }
    scriptLines.push(`  let activeTabs = $state<Record<string, string>>(${JSON.stringify(tabDefaults)});`);
  }

  if (hasForms) {
    scriptLines.push('  let formDrafts = $state<Record<string, Record<string, unknown>>>({});');
    scriptLines.push(
      '  interface Props { onFormSubmit?: (widgetId: string, values: Record<string, unknown>) => void }',
    );
    scriptLines.push('  let { onFormSubmit }: Props = $props();');
  }

  if (spec.dataSources.length > 0) {
    scriptLines.push('');
    scriptLines.push(...buildSourceDeclarations(spec.dataSources, sourceVars, options.paramBindings));
  }

  const mutationEntries = Object.entries(mutations);
  if (mutationEntries.length > 0) {
    scriptLines.push('');
    for (const [widgetId, binding] of mutationEntries) {
      const mVar = mutationVarNames.get(widgetId) ?? 'mutateForm';
      const hookName = binding.operation === 'update' ? 'useUpdate' : 'useCreate';
      scriptLines.push(`  const ${mVar} = ${hookName}({ resource: ${JSON.stringify(binding.resource)} });`);
    }
  }

  scriptLines.push('</script>');

  const templateLines: string[] = [`<PageContainer title=${JSON.stringify(spec.title)}>`];

  if (options.paramBindings && options.paramBindings.params.length > 0) {
    templateLines.push('  <div class="surface-params-bar mb-4 flex flex-wrap gap-3" role="toolbar">');
    for (const param of options.paramBindings.params) {
      const label = param.label ?? param.name;
      if (param.kind === 'boolean') {
        templateLines.push(
          `    <label class="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><span>${escapeSvelteText(label)}</span><input type="checkbox" checked={Boolean(params[${JSON.stringify(param.name)}])} onchange={(e) => { params[${JSON.stringify(param.name)}] = (e.currentTarget as HTMLInputElement).checked; }} /></label>`,
        );
      } else if (param.kind === 'enum' && Array.isArray(param.options) && param.options.length > 0) {
        templateLines.push(
          `    <label class="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><span>${escapeSvelteText(label)}</span><select class="h-8 rounded-[2px] border border-border bg-card px-2 text-xs text-foreground" value={String(params[${JSON.stringify(param.name)}] ?? '')} onchange={(e) => { params[${JSON.stringify(param.name)}] = (e.currentTarget as HTMLSelectElement).value; }}>${param.options.map((o) => `<option value=${JSON.stringify(String(o ?? ''))}>${escapeSvelteText(String(o ?? ''))}</option>`).join('')}</select></label>`,
        );
      } else {
        templateLines.push(
          `    <label class="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><span>${escapeSvelteText(label)}</span><input class="h-8 rounded-[2px] border border-border bg-card px-2 text-xs text-foreground" value={String(params[${JSON.stringify(param.name)}] ?? '')} oninput={(e) => { params[${JSON.stringify(param.name)}] = (e.currentTarget as HTMLInputElement).value; }} /></label>`,
        );
      }
    }
    templateLines.push('  </div>');
  }

  const renderCtx = {
    widgetsById,
    sourceVars,
    mutations,
    mutationVarNames,
    buildSourceBindingAccess: (w: SurfaceWidget) => buildSourceBindingAccess(w, sourceVars),
  };

  templateLines.push('  <div class="surface-grid grid grid-cols-12 gap-4">');
  for (const widget of spec.widgets) {
    if (claimedIds.has(widget.id)) continue;
    templateLines.push(renderSurfaceWidgetMarkup(widget, '    ', 1, renderCtx));
  }
  templateLines.push('  </div>');
  templateLines.push('</PageContainer>');

  const svelteCode = `${scriptLines.join('\n')}\n\n${templateLines.join('\n')}\n`;

  return {
    componentName,
    fileName,
    svelteCode,
    requiredPackages,
    widgetCount: spec.widgets.length,
  };
}

export interface ExportSurfaceBlockOptions extends CompileSurfaceToSvelteOptions {
  readonly blockName?: string;
  readonly version?: string;
  readonly peerRange?: string;
  readonly titleZh?: string;
  readonly description?: string;
  readonly descriptionZh?: string;
  readonly category?: ExportedSurfaceRegistryBlock['category'];
}

/**
 * 将 `SurfaceSpec` 直接打包为符合 `svadmin-block-registry/v1` JSON Schema 的可安装区块条目（含精确 SHA-256）。
 */
export function exportSurfaceAsRegistryBlock(
  spec: SurfaceSpec,
  options: ExportSurfaceBlockOptions = {},
): ExportedSurfaceRegistryBlock {
  const blockName = options.blockName ? toKebabSlug(options.blockName) : toKebabSlug(spec.surfaceId);
  const compiled = compileSurfaceToSvelte(spec, options);
  const targetPath = `src/features/${blockName}/${compiled.fileName}`;
  const inferredCategory: ExportedSurfaceRegistryBlock['category'] =
    options.category ??
    (spec.widgets.some((w) => w.type === 'surface-form' || w.type === 'resource-form')
      ? 'form'
      : spec.widgets.some((w) => w.type === 'resource-detail')
        ? 'detail'
        : spec.widgets.some((w) => CHART_WIDGET_TYPES.has(w.type) || w.type === 'metric')
          ? 'dashboard'
          : 'list');

  return {
    name: blockName,
    version: options.version ?? '1.0.0',
    peerRange: options.peerRange ?? '^0.149.0',
    requires: compiled.requiredPackages,
    title: spec.title,
    ...(options.titleZh ? { titleZh: options.titleZh } : {}),
    description:
      options.description ??
      `Ejected Svelte 5 page block compiled from SurfaceSpec "${spec.surfaceId}" (${compiled.widgetCount} widgets).`,
    ...(options.descriptionZh ? { descriptionZh: options.descriptionZh } : {}),
    category: inferredCategory,
    registrationHint: `Import ${targetPath} and register it in your feature routes.`,
    files: [
      {
        path: targetPath,
        content: compiled.svelteCode,
        sha256: computeCodegenSha256(compiled.svelteCode),
      },
    ],
  };
}

/**
 * 将一个或多个 `SurfaceSpec` 导出为完整的 `svadmin-block-registry/v1` JSON 清单，
 * 可直接传入 `<BlockGalleryShowcase manifest={...} />` 或 `@svadmin/create add block --block-registry`。
 */
export function exportSurfaceAsRegistryManifest(
  spec: SurfaceSpec,
  options?: ExportSurfaceBlockOptions & { readonly registryName?: string; readonly generatedAt?: string },
): ExportedSurfaceRegistryManifest;
export function exportSurfaceAsRegistryManifest(
  specs: readonly { readonly spec: SurfaceSpec; readonly options?: ExportSurfaceBlockOptions }[],
  manifestOptions?: { readonly registryName?: string; readonly generatedAt?: string },
): ExportedSurfaceRegistryManifest;
export function exportSurfaceAsRegistryManifest(
  specsOrSingle:
    | SurfaceSpec
    | readonly { readonly spec: SurfaceSpec; readonly options?: ExportSurfaceBlockOptions }[],
  secondArg:
    | (ExportSurfaceBlockOptions & { readonly registryName?: string; readonly generatedAt?: string })
    | { readonly registryName?: string; readonly generatedAt?: string } = {},
): ExportedSurfaceRegistryManifest {
  const isBatch = Array.isArray(specsOrSingle);
  const blocks = isBatch
    ? specsOrSingle.map((item) => exportSurfaceAsRegistryBlock(item.spec, item.options))
    : [
        exportSurfaceAsRegistryBlock(
          specsOrSingle as SurfaceSpec,
          secondArg as ExportSurfaceBlockOptions,
        ),
      ];
  return {
    $schema: 'urn:svadmin:schema:block-registry:v1',
    $schemaVersion: 'svadmin-block-registry/v1',
    name: secondArg.registryName ?? 'surface-ejected-blocks',
    generatedAt: secondArg.generatedAt ?? new Date().toISOString(),
    blocks,
  };
}

export interface CompilePatchedSurfaceOptions {
  readonly target: SurfaceCompileTarget;
  readonly catalog?: SurfaceCatalog;
  readonly policy?: SurfacePolicy;
  readonly svelte?: CompileSurfaceToSvelteOptions;
  readonly gpuiSvelte?: CompileSurfaceToGpuiOptions;
  readonly rustGpui?: CompileSurfaceToRustGpuiOptions;
}

export type CompilePatchedSurfaceResult =
  | { readonly target: 'svelte'; readonly spec: SurfaceSpec; readonly artifact: CompiledSurfaceSvelteArtifact }
  | { readonly target: 'gpui-svelte'; readonly spec: SurfaceSpec; readonly artifact: CompiledSurfaceGpuiArtifact }
  | { readonly target: 'rust-gpui'; readonly spec: SurfaceSpec; readonly artifact: CompiledSurfaceRustGpuiArtifact };

/**
 * 顺序应用结构化 `SurfaceWritebackPatch`，在提供 `catalog` + `policy` 时强制执行 Fail-Closed 校验，
 * 然后编译到目标运行时（`svelte` | `gpui-svelte` | `rust-gpui`）。
 */
export function compilePatchedSurface(
  spec: SurfaceSpec,
  patchOrPatches: SurfaceWritebackPatch | readonly SurfaceWritebackPatch[],
  options: CompilePatchedSurfaceOptions,
): CompilePatchedSurfaceResult {
  const patched = applySurfaceWritebackPatch(spec, patchOrPatches);
  let effectiveSpec = patched;
  if ((options.catalog !== undefined) !== (options.policy !== undefined)) {
    throw new Error('compilePatchedSurface requires both catalog and policy when validation is requested');
  }
  if (options.catalog && options.policy) {
    const validated = validateSurfaceSpec(patched, options.catalog, options.policy);
    if (!validated.ok) {
      const details = validated.issues.map((i) => `${i.code} at ${i.path || '/'}: ${i.message}`).join('; ');
      throw new Error(`Surface validation failed: ${details}`);
    }
    effectiveSpec = validated.value;
  }
  switch (options.target) {
    case 'gpui-svelte':
      return {
        target: 'gpui-svelte',
        spec: effectiveSpec,
        artifact: compileSurfaceToGpuiSvelte(effectiveSpec, options.gpuiSvelte),
      };
    case 'rust-gpui':
      return {
        target: 'rust-gpui',
        spec: effectiveSpec,
        artifact: compileSurfaceToRustGpui(effectiveSpec, options.rustGpui),
      };
    case 'svelte':
    default:
      return {
        target: 'svelte',
        spec: effectiveSpec,
        artifact: compileSurfaceToSvelte(effectiveSpec, options.svelte),
      };
  }
}
