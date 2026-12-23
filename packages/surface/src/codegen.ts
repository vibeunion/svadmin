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
import type {
  SurfaceDataSource,
  SurfaceSpec,
  SurfaceWidget,
} from './types.js';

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

// 内置零依赖 FIPS 180-4 SHA-256，确保与最低兼容版本 @svadmin/core 解耦独立运行
const K256 = new Int32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(v: number, b: number): number {
  return (v >>> b) | (v << (32 - b));
}

export function computeCodegenSha256(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const len = bytes.length;
  const total = Math.ceil((len + 9) / 64) * 64;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(total - 8, Math.floor((len * 8) / 0x100000000), false);
  view.setUint32(total - 4, (len * 8) >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const w = new Int32Array(64);

  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getInt32(off + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const w15 = w[i - 15] ?? 0;
      const w2 = w[i - 2] ?? 0;
      const s0 = rotr(w15, 7) ^ rotr(w15, 18) ^ (w15 >>> 3);
      const s1 = rotr(w2, 17) ^ rotr(w2, 19) ^ (w2 >>> 10);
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
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + (K256[i] ?? 0) + (w[i] ?? 0)) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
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
    .map((x) => (x >>> 0).toString(16).padStart(8, '0'))
    .join('');
}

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
    templateLines.push('  <div class="surface-params-bar" role="toolbar">');
    for (const param of options.paramBindings.params) {
      const label = param.label ?? param.name;
      if (param.kind === 'boolean') {
        templateLines.push(
          `    <label><span>${escapeSvelteText(label)}</span><input type="checkbox" checked={Boolean(params[${JSON.stringify(param.name)}])} onchange={(e) => { params[${JSON.stringify(param.name)}] = (e.currentTarget as HTMLInputElement).checked; }} /></label>`,
        );
      } else if (param.kind === 'enum' && Array.isArray(param.options) && param.options.length > 0) {
        templateLines.push(
          `    <label><span>${escapeSvelteText(label)}</span><select value={String(params[${JSON.stringify(param.name)}] ?? '')} onchange={(e) => { params[${JSON.stringify(param.name)}] = (e.currentTarget as HTMLSelectElement).value; }}>${param.options.map((o) => `<option value=${JSON.stringify(String(o ?? ''))}>${escapeSvelteText(String(o ?? ''))}</option>`).join('')}</select></label>`,
        );
      } else {
        templateLines.push(
          `    <label><span>${escapeSvelteText(label)}</span><input value={String(params[${JSON.stringify(param.name)}] ?? '')} oninput={(e) => { params[${JSON.stringify(param.name)}] = (e.currentTarget as HTMLInputElement).value; }} /></label>`,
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

  templateLines.push('  <div class="surface-grid">');
  for (const widget of spec.widgets) {
    if (claimedIds.has(widget.id)) continue;
    templateLines.push(renderSurfaceWidgetMarkup(widget, '    ', 1, renderCtx));
  }
  templateLines.push('  </div>');
  templateLines.push('</PageContainer>');

  const styleBlock = `<style>
  .surface-params-bar { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1rem; }
  .surface-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 1rem; }
  .surface-cell { grid-column: span 12; min-width: 0; }
  .surface-split { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
  .surface-tabs-bar { display: flex; gap: 0.5rem; margin-bottom: 0.75rem; }
  .surface-form-row { display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 0.75rem; }
  .surface-form-row--inline { flex-direction: row; align-items: center; gap: 0.5rem; }
  .surface-collapse-details { interpolate-size: allow-keywords; }
  .surface-collapse-details::details-content { transition: block-size 180ms ease, content-visibility 180ms allow-discrete; overflow: clip; }
  @media (min-width: 48rem) {
    .surface-span-3 { grid-column: span 3; }
    .surface-span-4 { grid-column: span 4; }
    .surface-span-6 { grid-column: span 6; }
    .surface-span-8 { grid-column: span 8; }
    .surface-span-12 { grid-column: span 12; }
  }
</style>`;

  const svelteCode = `${scriptLines.join('\n')}\n\n${templateLines.join('\n')}\n\n${styleBlock}\n`;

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
