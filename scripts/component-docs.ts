/**
 * Generate Props tables, state matrices, and copy-paste Svelte snippets from
 * the authoring registry, the surface design contract, and TypeScript `$props()`.
 *
 * `--write` refreshes docs/components/generated-registry.md and both
 * EN/ZH Starlight API catalogs. `--check` fails when committed docs drift.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import ts from 'typescript';
import { surfaceDesignContract } from '../packages/ui/src/design-contract';
import {
  componentRegistry,
  type ComponentPropMetadata,
  type ComponentRegistryEntry,
} from '../packages/ui/src/component-registry';

export const COMPONENT_DOCS_START = '<!-- component-docs:start -->';
export const COMPONENT_DOCS_END = '<!-- component-docs:end -->';
const REPO_ROOT = resolve(import.meta.dir, '..');
const DOCUMENT_PATH = resolve(REPO_ROOT, 'docs/components/generated-registry.md');
const EN_CATALOG_PATH = resolve(REPO_ROOT, 'docs/src/content/docs/components/api-catalog.md');
const ZH_CATALOG_PATH = resolve(REPO_ROOT, 'docs/src/content/docs/zh-cn/components/api-catalog.md');

export interface ExtractedPropInfo {
  readonly name: string;
  readonly type: string;
  readonly required: boolean;
  readonly bindable: boolean;
  readonly defaultValue: string;
}

export interface DocumentedComponentApi {
  readonly name: string;
  readonly packageName: string;
  readonly sourcePath: string;
  readonly props: readonly ExtractedPropInfo[];
}

interface TypeDeclarationIndex {
  readonly interfaces: ReadonlyMap<string, ts.InterfaceDeclaration>;
  readonly typeAliases: ReadonlyMap<string, ts.TypeAliasDeclaration>;
  readonly imports: ReadonlyMap<string, string>;
  readonly sourceFile: ts.SourceFile;
}

const parsedFileCache = new Map<string, TypeDeclarationIndex>();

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

function resolveImportTarget(fromFile: string, specifier: string): string | null {
  if (!specifier.startsWith('.')) return null;
  const baseDir = dirname(fromFile);
  const raw = specifier.replace(/\.js$/, '.ts');
  const candidates = [
    resolve(baseDir, raw),
    resolve(baseDir, specifier),
    resolve(baseDir, `${raw}.ts`),
    resolve(baseDir, raw.replace(/\.ts$/, '.svelte')),
    resolve(baseDir, raw, 'index.ts'),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

function extractScriptContent(fullPath: string): string {
  const raw = readFileSync(fullPath, 'utf8');
  if (!fullPath.endsWith('.svelte')) return raw;
  const blocks: string[] = [];
  for (const match of raw.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    if (match[1]) blocks.push(match[1]);
  }
  return blocks.join('\n');
}

function getTypeIndex(fullPath: string): TypeDeclarationIndex {
  const cached = parsedFileCache.get(fullPath);
  if (cached) return cached;

  const content = existsSync(fullPath) ? extractScriptContent(fullPath) : '';
  const sourceFile = ts.createSourceFile(fullPath, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const interfaces = new Map<string, ts.InterfaceDeclaration>();
  const typeAliases = new Map<string, ts.TypeAliasDeclaration>();
  const imports = new Map<string, string>();

  for (const stmt of sourceFile.statements) {
    if (ts.isInterfaceDeclaration(stmt)) {
      interfaces.set(stmt.name.text, stmt);
    } else if (ts.isTypeAliasDeclaration(stmt)) {
      typeAliases.set(stmt.name.text, stmt);
    } else if (ts.isImportDeclaration(stmt) && ts.isStringLiteral(stmt.moduleSpecifier)) {
      const target = resolveImportTarget(fullPath, stmt.moduleSpecifier.text);
      if (!target || !stmt.importClause) continue;
      if (stmt.importClause.namedBindings && ts.isNamedImports(stmt.importClause.namedBindings)) {
        for (const spec of stmt.importClause.namedBindings.elements) {
          imports.set(spec.name.text, target);
        }
      }
    }
  }

  const index: TypeDeclarationIndex = { interfaces, typeAliases, imports, sourceFile };
  parsedFileCache.set(fullPath, index);
  return index;
}

function escapeMarkdownCell(raw: string): string {
  const normalized = raw.replace(/\s+/g, ' ').trim();
  const clipped = normalized.length > 110 ? `${normalized.slice(0, 107)}...` : normalized;
  return clipped.replace(/\|/g, '\\|').replace(/`/g, "'");
}

function cleanTypeText(typeNode: ts.TypeNode | undefined, sourceFile: ts.SourceFile): string {
  if (!typeNode) return 'unknown';
  const text = typeNode.getText(sourceFile).replace(/\s*\|\s*undefined\b/g, '').trim();
  return escapeMarkdownCell(text || 'unknown');
}

function readBindableDefault(initializer: ts.Expression, sourceFile: ts.SourceFile): { bindable: boolean; defaultValue: string } {
  if (
    ts.isCallExpression(initializer) &&
    ts.isIdentifier(initializer.expression) &&
    initializer.expression.text === '$bindable'
  ) {
    const firstArg = initializer.arguments[0];
    return {
      bindable: true,
      defaultValue: firstArg ? escapeMarkdownCell(firstArg.getText(sourceFile)) : '',
    };
  }
  return {
    bindable: false,
    defaultValue: escapeMarkdownCell(initializer.getText(sourceFile)),
  };
}

function collectMembersFromTypeNode(
  typeNode: ts.TypeNode,
  ownerFile: string,
  index: TypeDeclarationIndex,
  out: Map<string, { type: string; optional: boolean }>,
  visited: Set<string>,
): void {
  if (ts.isTypeLiteralNode(typeNode)) {
    for (const member of typeNode.members) {
      if (ts.isPropertySignature(member) && member.name) {
        const name = member.name.getText(index.sourceFile).replace(/^['"]|['"]$/g, '');
        if (!name || name === 'children' || name === 'ref') continue;
        out.set(name, {
          type: cleanTypeText(member.type, index.sourceFile),
          optional: Boolean(member.questionToken),
        });
      }
    }
    return;
  }

  if (ts.isIntersectionTypeNode(typeNode) || ts.isUnionTypeNode(typeNode)) {
    for (const branch of typeNode.types) {
      collectMembersFromTypeNode(branch, ownerFile, index, out, visited);
    }
    return;
  }

  if (ts.isParenthesizedTypeNode(typeNode)) {
    collectMembersFromTypeNode(typeNode.type, ownerFile, index, out, visited);
    return;
  }

  if (ts.isTypeReferenceNode(typeNode) && ts.isIdentifier(typeNode.typeName)) {
    const typeName = typeNode.typeName.text;
    if (typeName === 'WithElementRef' && typeNode.typeArguments?.[0]) {
      collectMembersFromTypeNode(typeNode.typeArguments[0], ownerFile, index, out, visited);
      return;
    }
    if (typeName.startsWith('HTML') || typeName === 'Omit' || typeName === 'Pick' || typeName === 'Partial') {
      if (typeName === 'Omit' && typeNode.typeArguments?.[0]) {
        collectMembersFromTypeNode(typeNode.typeArguments[0], ownerFile, index, out, visited);
      }
      return;
    }

    const visitKey = `${ownerFile}::${typeName}`;
    if (visited.has(visitKey)) return;
    visited.add(visitKey);

    const localInterface = index.interfaces.get(typeName);
    if (localInterface) {
      if (localInterface.heritageClauses) {
        for (const clause of localInterface.heritageClauses) {
          for (const baseType of clause.types) {
            if (ts.isIdentifier(baseType.expression)) {
              const baseName = baseType.expression.text;
              const importedFile = index.imports.get(baseName);
              const targetFile = importedFile ?? ownerFile;
              const targetIndex = getTypeIndex(targetFile);
              const fakeRef = ts.factory.createTypeReferenceNode(baseName);
              collectMembersFromTypeNode(fakeRef, targetFile, targetIndex, out, visited);
            }
          }
        }
      }
      for (const member of localInterface.members) {
        if (ts.isPropertySignature(member) && member.name) {
          const name = member.name.getText(index.sourceFile).replace(/^['"]|['"]$/g, '');
          if (!name) continue;
          out.set(name, {
            type: cleanTypeText(member.type, index.sourceFile),
            optional: Boolean(member.questionToken),
          });
        }
      }
      return;
    }

    const localAlias = index.typeAliases.get(typeName);
    if (localAlias) {
      collectMembersFromTypeNode(localAlias.type, ownerFile, index, out, visited);
      return;
    }

    const importedTarget = index.imports.get(typeName);
    if (importedTarget) {
      const targetIndex = getTypeIndex(importedTarget);
      collectMembersFromTypeNode(typeNode, importedTarget, targetIndex, out, visited);
    }
  }
}

export function extractPropsFromSvelteFile(svelteAbsPath: string): ExtractedPropInfo[] {
  if (!existsSync(svelteAbsPath)) return [];
  const index = getTypeIndex(svelteAbsPath);
  const defaults = new Map<string, { bindable: boolean; defaultValue: string }>();
  const declaredTypes = new Map<string, { type: string; optional: boolean }>();

  const visit = (node: ts.Node): void => {
    if (
      ts.isVariableDeclaration(node) &&
      node.initializer &&
      node.initializer.getText(index.sourceFile).includes('$props(')
    ) {
      if (ts.isObjectBindingPattern(node.name)) {
        for (const elem of node.name.elements) {
          if (elem.dotDotDotToken) continue;
          const propName = elem.propertyName
            ? elem.propertyName.getText(index.sourceFile)
            : elem.name.getText(index.sourceFile);
          if (!propName) continue;
          if (elem.initializer) {
            defaults.set(propName, readBindableDefault(elem.initializer, index.sourceFile));
          } else {
            defaults.set(propName, { bindable: false, defaultValue: '' });
          }
        }
      }
      if (node.type) {
        collectMembersFromTypeNode(
          node.type,
          svelteAbsPath,
          index,
          declaredTypes,
          new Set<string>(),
        );
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(index.sourceFile);

  const allNames = new Set<string>([...declaredTypes.keys(), ...defaults.keys()]);
  const result: ExtractedPropInfo[] = [];
  for (const name of allNames) {
    const typeMeta = declaredTypes.get(name);
    const defaultMeta = defaults.get(name);
    const hasDefault = Boolean(defaultMeta && defaultMeta.defaultValue.length > 0);
    const optional = typeMeta ? typeMeta.optional : true;
    result.push({
      name,
      type: typeMeta?.type ?? 'unknown',
      required: !optional && !hasDefault && !(defaultMeta?.bindable ?? false),
      bindable: defaultMeta?.bindable ?? false,
      defaultValue: defaultMeta?.defaultValue ?? '',
    });
  }
  return result;
}

function collectSvelteComponentExports(
  relativeEntryPath: string,
  packageName: string,
  out: Map<string, { packageName: string; absPath: string }>,
  visited = new Set<string>(),
): void {
  const fullPath = resolve(REPO_ROOT, relativeEntryPath);
  if (!existsSync(fullPath) || visited.has(fullPath)) return;
  visited.add(fullPath);

  const source = readFileSync(fullPath, 'utf8');
  for (const m of source.matchAll(/export\s+\*\s+from\s+['"](\.[^'"]+)['"]/g)) {
    const target = resolveImportTarget(fullPath, m[1]);
    if (target) {
      collectSvelteComponentExports(relative(REPO_ROOT, target), packageName, out, visited);
    }
  }

  for (const m of source.matchAll(/export\s+\{([^}]+)\}\s+from\s+['"](\.[^'"]+)['"]/g)) {
    if (m[0].includes('export type')) continue;
    const target = resolveImportTarget(fullPath, m[2]);
    if (!target || !target.endsWith('.svelte')) continue;
    for (const part of m[1].split(',')) {
      const clean = part.replace(/\btype\s+\S+/g, '').trim();
      const defaultAlias = clean.match(/^default\s+as\s+([A-Z][A-Za-z0-9_]*)$/);
      const namedMatch = clean.match(/^([A-Z][A-Za-z0-9_]*)$/);
      const symbol = defaultAlias?.[1] ?? namedMatch?.[1];
      if (symbol && !out.has(symbol)) {
        out.set(symbol, { packageName, absPath: target });
      }
    }
  }
}

export function collectDocumentedComponentApis(): DocumentedComponentApi[] {
  const exportedMap = new Map<string, { packageName: string; absPath: string }>();
  collectSvelteComponentExports('packages/ui/src/index.ts', '@svadmin/ui', exportedMap);
  collectSvelteComponentExports('packages/ui/src/primitives/index.ts', '@svadmin/ui/primitives', exportedMap);
  collectSvelteComponentExports('packages/ui/src/pro/index.ts', '@svadmin/ui/pro', exportedMap);
  collectSvelteComponentExports('packages/charts/src/index.ts', '@svadmin/charts', exportedMap);

  const apis: DocumentedComponentApi[] = [];
  for (const [name, info] of [...exportedMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const props = extractPropsFromSvelteFile(info.absPath);
    if (props.length === 0) continue;
    apis.push({
      name,
      packageName: info.packageName,
      sourcePath: relative(REPO_ROOT, info.absPath).replace(/\\/g, '/'),
      props,
    });
  }
  return apis;
}

function renderPropsApiSummarySection(locale: 'en' | 'zh-CN'): string[] {
  const isZh = locale === 'zh-CN';
  const apis = collectDocumentedComponentApis();
  const lines: string[] = [
    isZh
      ? `## 组件 Props API 摘要（自动解析自 TypeScript \`$props()\`，共 ${apis.length} 个组件）`
      : `## Props API Summary (Auto-Parsed from TypeScript \`$props()\`, ${apis.length} Components)`,
    '',
    isZh
      ? '以下表格由 `scripts/component-docs.ts` 通过 TypeScript AST 自动解析各组件 `<script lang="ts">` 中的 `interface Props` / 导出 Props 类型与 `$props()` 默认值生成。'
      : 'Generated automatically by `scripts/component-docs.ts` via TypeScript AST inspection of `interface Props`, exported prop types, and `$props()` defaults.',
    '',
  ];

  for (const api of apis) {
    lines.push(`### ${api.name}`);
    lines.push('');
    lines.push(
      isZh
        ? `- 包入口：\`${api.packageName}\` · 源码：\`${api.sourcePath}\``
        : `- Package: \`${api.packageName}\` · Source: \`${api.sourcePath}\``,
    );
    lines.push('');
    lines.push(
      isZh
        ? '| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 |'
        : '| Prop | Type | Required | Bindable | Default |',
    );
    lines.push('| --- | --- | --- | --- | --- |');
    for (const prop of api.props) {
      const req = prop.required ? (isZh ? '是' : 'yes') : '';
      const bind = prop.bindable ? '$bindable' : '';
      const def = prop.defaultValue ? `\`${prop.defaultValue}\`` : '';
      lines.push(`| \`${prop.name}\` | \`${prop.type}\` | ${req} | ${bind} | ${def} |`);
    }
    lines.push('');
  }

  return lines;
}

function readBarrelExports(relativeEntryPath: string, visited = new Set<string>()): string[] {
  const fullPath = resolve(REPO_ROOT, relativeEntryPath);
  if (!existsSync(fullPath) || visited.has(fullPath)) return [];
  visited.add(fullPath);
  const source = readFileSync(fullPath, 'utf8');
  const names = new Set<string>();
  for (const m of source.matchAll(/export\s+\*\s+from\s+['"](\.[^'"]+)['"]/g)) {
    const relTarget = m[1].replace(/\.js$/, '.ts');
    const resolved = resolve(fullPath, '..', relTarget);
    const nextRel = resolved.slice(REPO_ROOT.length + 1);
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
    ? '从 component-registry、design-contract 与 TypeScript $props() 自动生成的标准组件 Props、状态矩阵与 Svelte 5 用法示例。'
    : 'Auto-generated Props reference, TypeScript $props() API tables, state matrix, and Svelte 5 snippets.';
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
    ...renderPropsApiSummarySection(locale),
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
