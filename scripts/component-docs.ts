/**
 * Generate Props tables, state matrices, and copy-paste Svelte snippets from
 * the authoring registry and the surface design contract.
 *
 * `--write` refreshes docs/components/generated-registry.md. `--check` fails
 * when the committed document drifts.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { surfaceDesignContract } from '../packages/ui/src/design-contract';
import {
  componentRegistry,
  type ComponentPropMetadata,
  type ComponentRegistryEntry,
} from '../packages/ui/src/component-registry';

export const COMPONENT_DOCS_START = '<!-- component-docs:start -->';
export const COMPONENT_DOCS_END = '<!-- component-docs:end -->';
const DOCUMENT_PATH = resolve(import.meta.dir, '..', 'docs/components/generated-registry.md');
const EN_CATALOG_PATH = resolve(import.meta.dir, '..', 'docs/src/content/docs/components/api-catalog.md');
const ZH_CATALOG_PATH = resolve(import.meta.dir, '..', 'docs/src/content/docs/zh-cn/components/api-catalog.md');

function componentName(entry: ComponentRegistryEntry): string {
  const file = entry.component.split('/').pop() ?? entry.component;
  return file.replace(/\.svelte$/, '');
}

function propAttribute(name: string, meta: ComponentPropMetadata): string | undefined {
  if (name === 'class' || meta.kind === 'callback') return undefined;
  const required = meta.required === true;
  if (!required && meta.default === undefined) return undefined;
  if (meta.kind === 'boolean') {
    const value = meta.default === undefined ? true : meta.default;
    return `${name}={${value ? 'true' : 'false'}}`;
  }
  if (meta.kind === 'number' || meta.kind === 'string | number') {
    const value = typeof meta.default === 'number' ? meta.default : 0;
    return `${name}={${value}}`;
  }
  if (meta.kind === 'string[]') return `${name}={[]}`;
  if (meta.kind === 'enum') {
    const value = typeof meta.default === 'string' ? meta.default : meta.values?.[0];
    return value === undefined ? undefined : `${name}="${value}"`;
  }
  const value = typeof meta.default === 'string' ? meta.default : 'Title';
  return `${name}="${value}"`;
}

function snippetFor(entry: ComponentRegistryEntry): string {
  const name = componentName(entry);
  const attributes = Object.entries(entry.props)
    .map(([prop, meta]) => propAttribute(prop, meta))
    .filter((attribute): attribute is string => attribute !== undefined);
  const slots = Object.keys(entry.slots);
  const open = attributes.length > 0 ? `<${name}\n  ${attributes.join('\n  ')}\n>` : `<${name}>`;
  if (slots.length === 0) return `${open.replace(/>$/, ' />')}`;
  const bodies = slots.map((slot) => `  {#snippet ${slot}()}\n  {/snippet}`);
  return `${open}\n${bodies.join('\n')}\n</${name}>`;
}

function propRows(entry: ComponentRegistryEntry): string[] {
  return Object.entries(entry.props).map(([name, meta]) => {
    const values = meta.values ? meta.values.join(', ') : '';
    const fallback = meta.default === undefined ? '' : String(meta.default);
    return `| ${name} | ${meta.kind} | ${meta.required === true ? 'yes' : ''} | ${fallback} | ${values} | ${meta.description ?? ''} |`;
  });
}

export function generateComponentDocs(
  entries: readonly ComponentRegistryEntry[] = componentRegistry,
): string {
  const sections = entries.map((entry) => {
    const states = entry.states.map((state) => `| ${state} | ${entry.id} |`).join('\n');
    return [
      `## ${componentName(entry)}`,
      '',
      `\`${entry.component}\``,
      '',
      '### Props',
      '',
      '| Prop | Kind | Required | Default | Values | Description |',
      '| --- | --- | --- | --- | --- | --- |',
      ...propRows(entry),
      '',
      '### State matrix',
      '',
      '| State | Component |',
      '| --- | --- |',
      states,
      '',
      '### Copy as Svelte',
      '',
      '```svelte',
      snippetFor(entry),
      '```',
    ].join('\n');
  });
  return [
    COMPONENT_DOCS_START,
    '# Generated component reference',
    '',
    'Generated from `packages/ui/src/component-registry.ts` and `packages/ui/src/design-contract.ts`.',
    'Do not edit by hand. Refresh with `bun scripts/component-docs.ts --write`.',
    '',
    '## Design contract',
    '',
    `| Contract | ${surfaceDesignContract.version} |`,
    `| Page families | ${surfaceDesignContract.pageFamilies.join(', ')} |`,
    `| Page states | ${surfaceDesignContract.pageStates.join(', ')} |`,
    `| Metric tones | ${surfaceDesignContract.metric.tone.join(', ')} |`,
    '',
    ...sections,
    COMPONENT_DOCS_END,
    '',
  ].join('\n');
}

function readBarrelExports(relativeEntryPath: string, visited = new Set<string>()): string[] {
  const fullPath = resolve(import.meta.dir, '..', relativeEntryPath);
  if (!existsSync(fullPath) || visited.has(fullPath)) return [];
  visited.add(fullPath);
  const source = readFileSync(fullPath, 'utf8');
  const names = new Set<string>();
  for (const m of source.matchAll(/export\s+\*\s+from\s+['"](\.[^'"]+)['"]/g)) {
    const relTarget = m[1].replace(/\.js$/, '.ts');
    const resolved = resolve(fullPath, '..', relTarget);
    const nextRel = resolved.slice(resolve(import.meta.dir, '..').length + 1);
    for (const sym of readBarrelExports(nextRel, visited)) names.add(sym);
  }
  for (const m of source.matchAll(/export\s+\{\s*default\s+as\s+([A-Z][A-Za-z0-9_]*)/g)) {
    if (m[1]) names.add(m[1]);
  }
  for (const m of source.matchAll(/export\s+\{([^}]+)\}\s+from\s+/g)) {
    const block = m[1] ?? '';
    if (!m[0].includes('export type')) {
      for (const part of block.split(',')) {
        const clean = part.replace(/\btype\s+\S+/g, '').trim();
        const aliasMatch = clean.match(/\bas\s+([A-Z][A-Za-z0-9_]*)$/);
        const symbol = aliasMatch?.[1] ?? (/^[A-Z][A-Za-z0-9_]*$/.test(clean) ? clean : undefined);
        if (symbol) names.add(symbol);
      }
    }
  }
  return [...names].sort();
}

export function generateStarlightCatalog(locale: 'en' | 'zh-CN'): string {
  const isZh = locale === 'zh-CN';
  const title = isZh ? '组件 API 全量索引' : 'Component API Catalog';
  const desc = isZh
    ? '从 component-registry 与 design-contract 自动生成的标准组件 Props、状态矩阵与 Svelte 5 用法示例。'
    : 'Auto-generated Props reference, state matrix, and Svelte 5 snippets from the component registry.';
  let body = generateComponentDocs()
    .replace(COMPONENT_DOCS_START, '')
    .replace(COMPONENT_DOCS_END, '')
    .trim();

  if (isZh) {
    body = body
      .replace(/^# Generated component reference$/m, '# 组件参考与 Props 清单')
      .replace(/^## Design contract$/m, '## 设计契约（Design Contract）')
      .replace(/^### Props$/gm, '### 属性（Props）')
      .replace(/^\| Prop \| Kind \| Required \| Default \| Values \| Description \|$/gm, '| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |')
      .replace(/^### State matrix$/gm, '### 状态矩阵（State Matrix）')
      .replace(/^\| State \| Component \|$/gm, '| 状态 | 组件 |')
      .replace(/^### Copy as Svelte$/gm, '### 复制 Svelte 5 代码示例');
  }

  const uiExports = readBarrelExports('packages/ui/src/index.ts');
  const enterpriseExports = readBarrelExports('packages/ui-enterprise/src/index.ts');
  const chartExports = readBarrelExports('packages/charts/src/index.ts');
  const indexHeading = isZh ? '## 公共包全量导出索引' : '## Public Package Export Index';
  const uiSub = isZh ? `### @svadmin/ui（${uiExports.length} 个组件导出）` : `### @svadmin/ui (${uiExports.length} component exports)`;
  const entSub = isZh ? `### @svadmin/ui-enterprise（${enterpriseExports.length} 个企业级导出）` : `### @svadmin/ui-enterprise (${enterpriseExports.length} enterprise exports)`;
  const chartsSub = isZh ? `### @svadmin/charts（${chartExports.length} 个图表导出）` : `### @svadmin/charts (${chartExports.length} chart exports)`;

  return [
    `---`,
    `title: ${title}`,
    `description: ${desc}`,
    `---`,
    ``,
    body,
    ``,
    indexHeading,
    ``,
    uiSub,
    ``,
    uiExports.map((n) => `\`${n}\``).join(' · '),
    ``,
    entSub,
    ``,
    enterpriseExports.map((n) => `\`${n}\``).join(' · '),
    ``,
    chartsSub,
    ``,
    chartExports.map((n) => `\`${n}\``).join(' · '),
    ``,
  ].join('\n');
}

export function componentDocsDrift(documentPath = DOCUMENT_PATH): string[] {
  const drift: string[] = [];
  const targets: Array<[string, string]> = [
    [documentPath, generateComponentDocs().trimEnd()],
    [EN_CATALOG_PATH, generateStarlightCatalog('en').trimEnd()],
    [ZH_CATALOG_PATH, generateStarlightCatalog('zh-CN').trimEnd()],
  ];
  for (const [path, expected] of targets) {
    if (!existsSync(path)) drift.push(`${path} (missing)`);
    else if (readFileSync(path, 'utf8').trimEnd() !== expected) drift.push(`${path} (out of date)`);
  }
  return drift;
}

if (import.meta.main) {
  const write = process.argv.includes('--write');
  const check = process.argv.includes('--check');
  if (write) {
    writeFileSync(DOCUMENT_PATH, generateComponentDocs());
    writeFileSync(EN_CATALOG_PATH, generateStarlightCatalog('en'));
    writeFileSync(ZH_CATALOG_PATH, generateStarlightCatalog('zh-CN'));
    console.info(`[OK] Wrote ${DOCUMENT_PATH}, ${EN_CATALOG_PATH}, ${ZH_CATALOG_PATH}`);
  } else {
    console.info(generateComponentDocs());
  }
  if (check) {
    const drift = componentDocsDrift();
    if (drift.length > 0) {
      console.error(`[FAIL] ${drift.join(', ')}`);
      process.exit(1);
    }
    console.info('[OK] Component docs match the registry.');
  }
}
