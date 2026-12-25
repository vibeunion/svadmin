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
import { COMPONENT_TOKEN_REGISTRY, type ComponentTokenGroup, type ComponentTokenSpec } from '../packages/ui/src/component-tokens';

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
  readonly description: string;
}

export interface DocumentedComponentApi {
  readonly name: string;
  readonly packageName: string;
  readonly sourcePath: string;
  readonly description: string;
  readonly props: readonly ExtractedPropInfo[];
  readonly events: readonly ExtractedPropInfo[];
  readonly snippets: readonly ExtractedPropInfo[];
}

interface MemberTypeMeta {
  type: string;
  optional: boolean;
  description: string;
}

interface TypeDeclarationIndex {
  readonly interfaces: ReadonlyMap<string, ts.InterfaceDeclaration>;
  readonly typeAliases: ReadonlyMap<string, ts.TypeAliasDeclaration>;
  readonly imports: ReadonlyMap<string, string>;
  readonly sourceFile: ts.SourceFile;
  readonly rawSvelte: string;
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

function extractScriptContent(raw: string, fullPath: string): string {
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

  const rawSvelte = existsSync(fullPath) ? readFileSync(fullPath, 'utf8') : '';
  const content = extractScriptContent(rawSvelte, fullPath);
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
          const importedName = spec.propertyName?.text ?? spec.name.text;
          imports.set(spec.name.text, `${target}::${importedName}`);
        }
      }
    }
  }

  const index: TypeDeclarationIndex = { interfaces, typeAliases, imports, sourceFile, rawSvelte };
  parsedFileCache.set(fullPath, index);
  return index;
}

function escapeMarkdownCell(raw: string): string {
  const normalized = raw.replace(/\s+/g, ' ').trim();
  return normalized.replace(/\|/g, '\\|').replace(/`/g, "'");
}

function cleanTypeText(typeNode: ts.TypeNode | undefined, sourceFile: ts.SourceFile): string {
  if (!typeNode) return 'unknown';
  const text = typeNode.getText(sourceFile).replace(/\s*\|\s*undefined\b/g, '').trim();
  return escapeMarkdownCell(text || 'unknown');
}

function cleanCommentText(raw: string): string {
  const cleaned = raw
    .replace(/^\/\*\*?/, '')
    .replace(/\*\/$/, '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\*\s?/, '').trim())
    .filter((line) => line.length > 0 && !line.startsWith('@param') && !line.startsWith('@returns'))
    .join(' ');
  return escapeMarkdownCell(cleaned);
}

function extractLeadingJsDoc(node: ts.Node, sourceFile: ts.SourceFile): string {
  const fullText = sourceFile.getFullText();
  const ranges = ts.getLeadingCommentRanges(fullText, node.getFullStart());
  if (!ranges || ranges.length === 0) return '';
  for (let i = ranges.length - 1; i >= 0; i -= 1) {
    const range = ranges[i];
    if (!range) continue;
    const raw = fullText.slice(range.pos, range.end);
    if (raw.startsWith('/**')) {
      return cleanCommentText(raw);
    }
  }
  return '';
}

function extractComponentDescription(index: TypeDeclarationIndex): string {
  const htmlMatch = index.rawSvelte.match(/<!--\s*@component\s+([\s\S]*?)-->/);
  if (htmlMatch?.[1]) return escapeMarkdownCell(htmlMatch[1]);
  const propsIface = index.interfaces.get('Props');
  if (propsIface) {
    const doc = extractLeadingJsDoc(propsIface, index.sourceFile);
    if (doc) return doc;
  }
  const propsAlias = index.typeAliases.get('Props');
  if (propsAlias) {
    const doc = extractLeadingJsDoc(propsAlias, index.sourceFile);
    if (doc) return doc;
  }
  for (const stmt of index.sourceFile.statements) {
    const doc = extractLeadingJsDoc(stmt, index.sourceFile);
    if (doc) return doc;
  }
  return '';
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

function extractStringLiteralKeys(
  typeNode: ts.TypeNode,
  ownerFile: string,
  index: TypeDeclarationIndex,
  out = new Set<string>(),
): Set<string> {
  if (ts.isLiteralTypeNode(typeNode) && ts.isStringLiteral(typeNode.literal)) {
    out.add(typeNode.literal.text);
  } else if (ts.isUnionTypeNode(typeNode)) {
    for (const branch of typeNode.types) extractStringLiteralKeys(branch, ownerFile, index, out);
  } else if (ts.isParenthesizedTypeNode(typeNode)) {
    extractStringLiteralKeys(typeNode.type, ownerFile, index, out);
  } else if (ts.isTypeReferenceNode(typeNode) && ts.isIdentifier(typeNode.typeName)) {
    const alias = index.typeAliases.get(typeNode.typeName.text);
    if (alias) extractStringLiteralKeys(alias.type, ownerFile, index, out);
  } else if (ts.isTypeOperatorNode(typeNode) && typeNode.operator === ts.SyntaxKind.KeyOfKeyword) {
    const members = new Map<string, MemberTypeMeta>();
    collectMembersFromTypeNode(typeNode.type, ownerFile, index, members, new Set<string>());
    for (const key of members.keys()) out.add(key);
  }
  return out;
}

function collectMembersFromTypeNode(
  typeNode: ts.TypeNode,
  ownerFile: string,
  index: TypeDeclarationIndex,
  out: Map<string, MemberTypeMeta>,
  visited: Set<string>,
): void {
  if (ts.isTypeLiteralNode(typeNode)) {
    for (const member of typeNode.members) {
      if (ts.isPropertySignature(member) && member.name) {
        const name = member.name.getText(index.sourceFile).replace(/^['"]|['"]$/g, '');
        if (!name || name === 'ref') continue;
        out.set(name, {
          type: cleanTypeText(member.type, index.sourceFile),
          optional: Boolean(member.questionToken),
          description: extractLeadingJsDoc(member, index.sourceFile),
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
    if (typeName === 'Partial' || typeName === 'Required') {
      const targetArg = typeNode.typeArguments?.[0];
      if (!targetArg) return;
      const temp = new Map<string, MemberTypeMeta>();
      collectMembersFromTypeNode(targetArg, ownerFile, index, temp, visited);
      for (const [k, meta] of temp.entries()) {
        out.set(k, { ...meta, optional: typeName === 'Partial' });
      }
      return;
    }
    if ((typeName === 'Pick' || typeName === 'Omit') && typeNode.typeArguments?.[0]) {
      const temp = new Map<string, MemberTypeMeta>();
      collectMembersFromTypeNode(typeNode.typeArguments[0], ownerFile, index, temp, visited);
      const keysNode = typeNode.typeArguments[1];
      const keys = keysNode ? extractStringLiteralKeys(keysNode, ownerFile, index) : new Set<string>();
      for (const [k, meta] of temp.entries()) {
        if (typeName === 'Pick') {
          if (keys.size === 0 || keys.has(k)) out.set(k, meta);
        } else if (!keys.has(k)) {
          out.set(k, meta);
        }
      }
      return;
    }
    if (typeName.startsWith('HTML')) return;

    const visitKey = `${ownerFile}::${typeName}`;
    if (visited.has(visitKey)) return;
    visited.add(visitKey);

    const localInterface = index.interfaces.get(typeName);
    if (localInterface) {
      if (localInterface.heritageClauses) {
        for (const clause of localInterface.heritageClauses) {
          for (const baseType of clause.types) {
            const typeRef = ts.factory.createTypeReferenceNode(
              ts.isIdentifier(baseType.expression) ? baseType.expression : ts.factory.createIdentifier(baseType.expression.getText(index.sourceFile)),
              baseType.typeArguments,
            );
            collectMembersFromTypeNode(typeRef, ownerFile, index, out, visited);
          }
        }
      }
      for (const member of localInterface.members) {
        if (ts.isPropertySignature(member) && member.name) {
          const name = member.name.getText(index.sourceFile).replace(/^['"]|['"]$/g, '');
          if (!name || name === 'ref') continue;
          out.set(name, {
            type: cleanTypeText(member.type, index.sourceFile),
            optional: Boolean(member.questionToken),
            description: extractLeadingJsDoc(member, index.sourceFile),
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

    const importedSpec = index.imports.get(typeName);
    if (importedSpec) {
      const [importedTarget, importedName] = importedSpec.split('::');
      if (importedTarget && importedName) {
        const targetIndex = getTypeIndex(importedTarget);
        const targetRef = ts.factory.createTypeReferenceNode(importedName, typeNode.typeArguments);
        collectMembersFromTypeNode(targetRef, importedTarget, targetIndex, out, visited);
      }
    }
  }
}

function isSnippetEntry(name: string, typeText: string): boolean {
  if (name === 'children') return true;
  const trimmed = typeText.trim();
  return /^(?:\(?Snippet(?:<.*>)?(?:\s*\|\s*(?:null|false))?\)?)$/.test(trimmed);
}

function isEventCallbackEntry(name: string, typeText: string): boolean {
  if (!/^on[A-Za-z]|^after[A-Z]/.test(name)) return false;
  return typeText.includes('=>');
}

export function extractComponentApiFromSvelteFile(svelteAbsPath: string): {
  description: string;
  props: ExtractedPropInfo[];
  events: ExtractedPropInfo[];
  snippets: ExtractedPropInfo[];
} {
  if (!existsSync(svelteAbsPath)) return { description: '', props: [], events: [], snippets: [] };
  const index = getTypeIndex(svelteAbsPath);
  const defaults = new Map<string, { bindable: boolean; defaultValue: string }>();
  const declaredTypes = new Map<string, MemberTypeMeta>();

  const visit = (node: ts.Node): void => {
    if (
      ts.isVariableDeclaration(node) &&
      node.initializer &&
      node.initializer.getText(index.sourceFile).includes('$props')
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
      const typeNode =
        node.type ??
        (ts.isCallExpression(node.initializer) ? node.initializer.typeArguments?.[0] : undefined);
      if (typeNode) {
        collectMembersFromTypeNode(typeNode, svelteAbsPath, index, declaredTypes, new Set<string>());
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(index.sourceFile);

  const allNames = new Set<string>([...declaredTypes.keys(), ...defaults.keys()]);
  const props: ExtractedPropInfo[] = [];
  const events: ExtractedPropInfo[] = [];
  const snippets: ExtractedPropInfo[] = [];

  for (const name of allNames) {
    const typeMeta = declaredTypes.get(name);
    const defaultMeta = defaults.get(name);
    const hasDefault = Boolean(defaultMeta && defaultMeta.defaultValue.length > 0);
    const optional = typeMeta ? typeMeta.optional : true;
    const type = typeMeta?.type ?? 'unknown';
    const info: ExtractedPropInfo = {
      name,
      type,
      required: !optional && !hasDefault && !(defaultMeta?.bindable ?? false),
      bindable: defaultMeta?.bindable ?? false,
      defaultValue: defaultMeta?.defaultValue ?? '',
      description: typeMeta?.description ?? '',
    };
    if (isSnippetEntry(name, type)) snippets.push(info);
    else if (isEventCallbackEntry(name, type)) events.push(info);
    else props.push(info);
  }

  return {
    description: extractComponentDescription(index),
    props,
    events,
    snippets,
  };
}

export function extractPropsFromSvelteFile(svelteAbsPath: string): ExtractedPropInfo[] {
  return extractComponentApiFromSvelteFile(svelteAbsPath).props;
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
  collectSvelteComponentExports('packages/ui-enterprise/src/index.ts', '@svadmin/ui-enterprise', exportedMap);
  collectSvelteComponentExports('packages/charts/src/index.ts', '@svadmin/charts', exportedMap);
  collectSvelteComponentExports('packages/ai-elements/src/index.ts', '@svadmin/ai-elements', exportedMap);
  collectSvelteComponentExports('packages/surface/src/svelte.ts', '@svadmin/surface/svelte', exportedMap);
  collectSvelteComponentExports('packages/editor/src/index.ts', '@svadmin/editor', exportedMap);
  collectSvelteComponentExports('packages/flow/src/index.ts', '@svadmin/flow', exportedMap);
  collectSvelteComponentExports('packages/dock/src/index.ts', '@svadmin/dock', exportedMap);

  const apis: DocumentedComponentApi[] = [];
  for (const [name, info] of [...exportedMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const extracted = extractComponentApiFromSvelteFile(info.absPath);
    if (extracted.props.length === 0 && extracted.events.length === 0 && extracted.snippets.length === 0) {
      continue;
    }
    apis.push({
      name,
      packageName: info.packageName,
      sourcePath: relative(REPO_ROOT, info.absPath).replace(/\\/g, '/'),
      description: extracted.description,
      props: extracted.props,
      events: extracted.events,
      snippets: extracted.snippets,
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
      ? '以下表格由 `scripts/component-docs.ts` 通过 TypeScript AST 自动解析各组件 `<script lang="ts">` 中的 `interface Props`、JSDoc 注释、工具类型展开（`Pick`/`Partial`/`Omit`）、事件回调与 Snippets 生成。'
      : 'Generated automatically by `scripts/component-docs.ts` via TypeScript AST inspection of `interface Props`, JSDoc comments, utility type expansion (`Pick`/`Partial`/`Omit`), events/callbacks, and Svelte 5 snippets.',
    '',
  ];

  for (const api of apis) {
    lines.push(`### ${api.name}`);
    lines.push('');
    if (api.description) {
      lines.push(api.description);
      lines.push('');
    }
    lines.push(
      isZh
        ? `- 包入口：\`${api.packageName}\` · 源码：\`${api.sourcePath}\``
        : `- Package: \`${api.packageName}\` · Source: \`${api.sourcePath}\``,
    );
    lines.push('');
    if (api.props.length > 0) {
      lines.push(isZh ? '#### 属性（Props）' : '#### Props');
      lines.push('');
      lines.push(
        isZh
          ? '| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |'
          : '| Prop | Type | Required | Bindable | Default | Description |',
      );
      lines.push('| --- | --- | --- | --- | --- | --- |');
      for (const prop of api.props) {
        const req = prop.required ? (isZh ? '是' : 'yes') : '';
        const bind = prop.bindable ? '$bindable' : '';
        const def = prop.defaultValue ? `\`${prop.defaultValue}\`` : '';
        lines.push(`| \`${prop.name}\` | \`${prop.type}\` | ${req} | ${bind} | ${def} | ${prop.description} |`);
      }
      lines.push('');
    }
    if (api.events.length > 0) {
      lines.push(isZh ? '#### 事件与回调（Events & Callbacks）' : '#### Events & Callbacks');
      lines.push('');
      lines.push(
        isZh
          ? '| 事件/回调 | 签名 | 必填 | 说明 |'
          : '| Event / Callback | Signature | Required | Description |',
      );
      lines.push('| --- | --- | --- | --- |');
      for (const evt of api.events) {
        const req = evt.required ? (isZh ? '是' : 'yes') : '';
        lines.push(`| \`${evt.name}\` | \`${evt.type}\` | ${req} | ${evt.description} |`);
      }
      lines.push('');
    }
    if (api.snippets.length > 0) {
      lines.push(isZh ? '#### 插槽（Snippets）' : '#### Snippets');
      lines.push('');
      lines.push(
        isZh
          ? '| 插槽 | 类型签名 | 必填 | 说明 |'
          : '| Snippet | Type | Required | Description |',
      );
      lines.push('| --- | --- | --- | --- |');
      for (const snip of api.snippets) {
        const req = snip.required ? (isZh ? '是' : 'yes') : '';
        lines.push(`| \`${snip.name}\` | \`${snip.type}\` | ${req} | ${snip.description} |`);
      }
      lines.push('');
    }
    const matchedTokens = matchComponentTokens(api.name);
    if (matchedTokens.length > 0) {
      lines.push(isZh ? '#### 组件级设计令牌（Component Tokens）' : '#### Component Tokens');
      lines.push('');
      lines.push(isZh ? '| Token Key | CSS 变量 | 回退默认值 | 说明 |' : '| Token Key | CSS Variable | Fallback Default | Description |');
      lines.push('| --- | --- | --- | --- |');
      for (const tok of matchedTokens) {
        lines.push(`| \`${tok.token}\` | \`${tok.cssVar}\` | \`${tok.fallback}\` | ${isZh ? tok.descriptionZh : tok.description} |`);
      }
      lines.push('');
    }
  }

  return lines;
}

const COMPONENT_TOKEN_ALIASES: Record<string, ComponentTokenGroup> = {
  Button: 'Button',
  Input: 'Input',
  TextField: 'Input',
  Select: 'Select',
  RichSelect: 'Select',
  AutoTable: 'Table',
  DataTable: 'Table',
  EditableTable: 'Table',
  TreeTable: 'Table',
  VirtualTable: 'Table',
  Tabs: 'Tabs',
  Card: 'Card',
  ProCard: 'Card',
  Dialog: 'Modal',
  Modal: 'Modal',
  ModalForm: 'Modal',
  Sheet: 'Drawer',
  Drawer: 'Drawer',
  DrawerForm: 'Drawer',
  Sidebar: 'Menu',
  Menu: 'Menu',
  Pagination: 'Pagination',
  ListPagination: 'Pagination',
  Badge: 'Badge',
  Tag: 'Tag',
  CheckableTag: 'Tag',
  Form: 'Form',
  ProForm: 'Form',
  QueryFilter: 'Form',
  DatePicker: 'DatePicker',
  DateRangePicker: 'DatePicker',
  DateTimePicker: 'DatePicker',
  DateTimeRangePicker: 'DatePicker',
  Cascader: 'Cascader',
  Tree: 'Tree',
  DirectoryTree: 'Tree',
  TreeSelect: 'Tree',
  Transfer: 'Transfer',
  TableTransfer: 'Transfer',
  TreeTransfer: 'Transfer',
  Steps: 'Steps',
  StepsForm: 'Steps',
  Collapse: 'Collapse',
  Timeline: 'Timeline',
  Tooltip: 'Tooltip',
  TooltipButton: 'Tooltip',
  Alert: 'Alert',
  Switch: 'Switch',
  Slider: 'Slider',
  RangeSlider: 'Slider',
  Progress: 'Progress',
  Popover: 'Popover',
  Dropdown: 'Dropdown',
  DropdownButton: 'Dropdown',
  FileUpload: 'Upload',
  Upload: 'Upload',
  UploadField: 'Upload',
  Notification: 'Notification',
  NotificationHost: 'Notification',
  NotificationCenter: 'Notification',
  DescriptionList: 'Descriptions',
  Descriptions: 'Descriptions',
  ProDescriptions: 'Descriptions',
  Avatar: 'Avatar',
  AvatarGroup: 'Avatar',
  Breadcrumb: 'Breadcrumb',
  Breadcrumbs: 'Breadcrumb',
  Rate: 'Rate',
  RatingField: 'Rate',
  Statistic: 'Statistic',
  StatisticCard: 'Statistic',
  StatsCard: 'Statistic',
  Skeleton: 'Skeleton',
  ProSkeleton: 'Skeleton',
  PageSkeleton: 'Skeleton',
};

function matchComponentTokens(name: string): readonly ComponentTokenSpec[] {
  const group = COMPONENT_TOKEN_ALIASES[name];
  if (!group) return [];
  return COMPONENT_TOKEN_REGISTRY.filter((tok) => tok.component === group);
}

function renderComponentTokensCatalogSection(locale: 'en' | 'zh-CN'): string[] {
  const isZh = locale === 'zh-CN';
  const groups = [...new Set(COMPONENT_TOKEN_REGISTRY.map((tok) => tok.component))];
  const lines: string[] = [
    isZh
      ? `## 组件级设计令牌全量速查（${groups.length} 组 · ${COMPONENT_TOKEN_REGISTRY.length} 项）`
      : `## Component Design Tokens (${groups.length} groups · ${COMPONENT_TOKEN_REGISTRY.length} tokens)`,
    '',
    isZh
      ? '所有令牌均定义在 `packages/ui/src/styles/component-tokens.css` 并映射至语义基元，可通过 `ConfigProvider.themeConfig.components` 或 CSS 自定义属性覆盖。'
      : 'All tokens are defined in `packages/ui/src/styles/component-tokens.css`, backed by semantic primitives, and overridable via `ConfigProvider.themeConfig.components` or CSS custom properties.',
    '',
  ];
  for (const group of groups) {
    const specs = COMPONENT_TOKEN_REGISTRY.filter((tok) => tok.component === group);
    lines.push(`### ${group}`);
    lines.push('');
    lines.push(isZh ? '| Token Key | CSS 变量 | 回退默认值 | 说明 |' : '| Token Key | CSS Variable | Fallback Default | Description |');
    lines.push('| --- | --- | --- | --- |');
    for (const tok of specs) {
      lines.push(`| \`${tok.token}\` | \`${tok.cssVar}\` | \`${tok.fallback}\` | ${isZh ? tok.descriptionZh : tok.description} |`);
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
    ? '从 component-registry、design-contract 与 TypeScript $props() 自动生成的标准组件 Props、事件回调、Snippets、状态矩阵与 Svelte 5 用法示例。'
    : 'Auto-generated Props reference, TypeScript $props() API tables, events, snippets, state matrix, and Svelte 5 snippets.';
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

  const exportPackages: ReadonlyArray<{ label: string; zhUnit: string; enUnit: string; entry: string }> = [
    { label: '@svadmin/ui', zhUnit: '组件导出', enUnit: 'component exports', entry: 'packages/ui/src/index.ts' },
    { label: '@svadmin/ui/pro', zhUnit: 'Pro 导出', enUnit: 'pro exports', entry: 'packages/ui/src/pro/index.ts' },
    { label: '@svadmin/ui-enterprise', zhUnit: '企业级导出', enUnit: 'enterprise exports', entry: 'packages/ui-enterprise/src/index.ts' },
    { label: '@svadmin/charts', zhUnit: '图表导出', enUnit: 'chart exports', entry: 'packages/charts/src/index.ts' },
    { label: '@svadmin/ai-elements', zhUnit: 'AI 组件导出', enUnit: 'AI component exports', entry: 'packages/ai-elements/src/index.ts' },
    { label: '@svadmin/surface/svelte', zhUnit: '生成式面板导出', enUnit: 'surface exports', entry: 'packages/surface/src/svelte.ts' },
    { label: '@svadmin/editor', zhUnit: '富文本导出', enUnit: 'editor exports', entry: 'packages/editor/src/index.ts' },
    { label: '@svadmin/flow', zhUnit: '流程图导出', enUnit: 'flow exports', entry: 'packages/flow/src/index.ts' },
    { label: '@svadmin/dock', zhUnit: '停靠布局导出', enUnit: 'dock exports', entry: 'packages/dock/src/index.ts' },
  ];
  const indexHeading = isZh ? '## 公共包全量导出索引' : '## Public Package Export Index';
  const exportSections = exportPackages.flatMap((pkg) => {
    const syms = readBarrelExports(pkg.entry);
    const heading = isZh
      ? `### ${pkg.label}（${syms.length} 个${pkg.zhUnit}）`
      : `### ${pkg.label} (${syms.length} ${pkg.enUnit})`;
    return [heading, '', syms.map((n) => `\`${n}\``).join(' · '), ''];
  });

  return [
    `---`,
    `title: ${title}`,
    `description: ${desc}`,
    `---`,
    ``,
    body,
    ``,
    ...renderPropsApiSummarySection(locale),
    ``,
    ...renderComponentTokensCatalogSection(locale),
    ``,
    indexHeading,
    ``,
    ...exportSections,
  ].join('\n');
}

export function componentDocsDrift(
  documentPath = DOCUMENT_PATH,
  options?: { readonly includeStarlightCatalogs?: boolean },
): string[] {
  const drift: string[] = [];
  const targets: Array<[string, string]> = [
    [documentPath, generateComponentDocs().trimEnd()],
  ];
  if (options?.includeStarlightCatalogs) {
    targets.push(
      [EN_CATALOG_PATH, generateStarlightCatalog('en').trimEnd()],
      [ZH_CATALOG_PATH, generateStarlightCatalog('zh-CN').trimEnd()],
    );
  }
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
    const drift = componentDocsDrift(DOCUMENT_PATH, { includeStarlightCatalogs: true });
    if (drift.length > 0) {
      console.error(`[FAIL] ${drift.join(', ')}`);
      process.exit(1);
    }
    console.info('[OK] Component docs match the registry.');
  }
}
