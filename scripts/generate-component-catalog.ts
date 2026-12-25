/**
 * Build-time Svelte 5 Component AST Auto-Indexer (`scripts/generate-component-catalog.ts`).
 *
 * Scans public barrel exports of `@svadmin/ui`, `@svadmin/ui/pro`, `@svadmin/ui-enterprise`,
 * and `@svadmin/ai-elements`, parses `<script lang="ts">` blocks with TypeScript AST to extract:
 * - `interface Props` / `type Props` property kinds, literal enum unions, and required flags
 * - `$props()` default values and `$bindable()` two-way bindings
 * - `Snippet` slot props and template `data-slot="..."` semantic hooks
 *
 * Emits sharded (< 600 lines per file) catalog manifests:
 * 1. `packages/ui/src/generated-component-catalog-{a,b}.ts` + `generated-component-catalog.ts`
 * 2. `packages/mcp/src/generated-design-catalog-{a,b}.ts` + `generated-design-catalog.ts`
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import ts from 'typescript';

const ROOT = resolve(import.meta.dir, '..');

type PropKind = 'string' | 'string[]' | 'boolean' | 'enum' | 'number' | 'string | number' | 'callback';

interface ExtractedPropMeta {
  readonly kind: PropKind;
  readonly required?: boolean;
  readonly values?: readonly string[];
  readonly default?: string | number | boolean;
}

type DesignCategory =
  | 'shell-layout'
  | 'data-table'
  | 'form-input'
  | 'pro-crud'
  | 'overlay-feedback'
  | 'data-display'
  | 'generative-surface'
  | 'ai-workspace';

interface IndexedComponentRecord {
  readonly name: string;
  readonly id: string;
  readonly packageName: '@svadmin/ui' | '@svadmin/ui-enterprise' | '@svadmin/surface' | '@svadmin/ai-elements' | '@svadmin/charts' | '@svadmin/editor' | '@svadmin/flow' | '@svadmin/dock' | '@svadmin/editor' | '@svadmin/flow' | '@svadmin/dock';
  readonly importPath: string;
  readonly styleEntry: string;
  readonly sourcePath: string;
  readonly category: DesignCategory;
  readonly summary: string;
  readonly props: Readonly<Record<string, ExtractedPropMeta>>;
  readonly keyProps: readonly string[];
  readonly bindableProps: readonly string[];
  readonly snippets: readonly string[];
  readonly anatomySlots: readonly string[];
}

function sanitizeText(raw: string): string {
  return raw.replace(/\s+/gu, ' ').trim();
}

function toKebabCase(input: string): string {
  return input
    .trim()
    .replace(/([a-z0-9])([A-Z])/gu, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/gu, '$1-$2')
    .toLowerCase();
}

interface DiscoveredExport {
  readonly exportName: string;
  readonly svelteFile: string;
  readonly packageName: '@svadmin/ui' | '@svadmin/ui-enterprise' | '@svadmin/surface' | '@svadmin/ai-elements' | '@svadmin/charts' | '@svadmin/editor' | '@svadmin/flow' | '@svadmin/dock' | '@svadmin/editor' | '@svadmin/flow' | '@svadmin/dock';
  readonly importPath: string;
  readonly styleEntry: string;
}

function resolveTsOrSvelteTarget(baseDir: string, specifier: string): string | null {
  if (!specifier.startsWith('.')) return null;
  const raw = resolve(baseDir, specifier);
  const candidates = [
    raw,
    raw.replace(/\.js$/u, '.ts'),
    raw.replace(/\.js$/u, '.svelte.ts'),
    raw.replace(/\.js$/u, '.svelte'),
    `${raw}.ts`,
    `${raw}.svelte`,
    resolve(raw, 'index.ts'),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

function collectBarrelSvelteExports(
  entryFile: string,
  meta: Omit<DiscoveredExport, 'exportName' | 'svelteFile'>,
  visited = new Set<string>(),
  out = new Map<string, DiscoveredExport>(),
): Map<string, DiscoveredExport> {
  if (visited.has(entryFile) || !existsSync(entryFile)) return out;
  visited.add(entryFile);

  const content = readFileSync(entryFile, 'utf8');
  const sf = ts.createSourceFile(entryFile, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const dir = dirname(entryFile);

  for (const stmt of sf.statements) {
    if (!ts.isExportDeclaration(stmt) || stmt.isTypeOnly || !stmt.moduleSpecifier) continue;
    if (!ts.isStringLiteral(stmt.moduleSpecifier)) continue;
    const spec = stmt.moduleSpecifier.text;
    const resolved = resolveTsOrSvelteTarget(dir, spec);
    if (!resolved) continue;

    if (!stmt.exportClause) {
      if (resolved.endsWith('.ts')) {
        collectBarrelSvelteExports(resolved, meta, visited, out);
      }
      continue;
    }

    if (ts.isNamedExports(stmt.exportClause)) {
      if (resolved.endsWith('.svelte')) {
        for (const el of stmt.exportClause.elements) {
          if (el.isTypeOnly) continue;
          const local = el.propertyName ? el.propertyName.text : el.name.text;
          const exported = el.name.text;
          if ((local === 'default' || /^[A-Z]/u.test(exported)) && /^[A-Z][A-Za-z0-9]*$/u.test(exported)) {
            if (!out.has(exported)) {
              out.set(exported, { ...meta, exportName: exported, svelteFile: resolved });
            }
          }
        }
      } else if (resolved.endsWith('.ts')) {
        const subMap = collectBarrelSvelteExports(resolved, meta, new Set(visited), new Map());
        for (const el of stmt.exportClause.elements) {
          if (el.isTypeOnly) continue;
          const local = el.propertyName ? el.propertyName.text : el.name.text;
          const exported = el.name.text;
          const hit = subMap.get(local);
          if (hit && !out.has(exported)) {
            out.set(exported, { ...hit, exportName: exported });
          } else if (/^[A-Z][A-Za-z0-9]*$/u.test(exported)) {
            const directSvelte = resolve(
              dirname(resolved),
              `${exported.charAt(0).toLowerCase()}${exported.slice(1)}.svelte`,
            );
            const pascalSvelte = resolve(dirname(resolved), `${exported}.svelte`);
            const found = existsSync(pascalSvelte)
              ? pascalSvelte
              : existsSync(directSvelte)
                ? directSvelte
                : null;
            if (found && !out.has(exported)) {
              out.set(exported, { ...meta, exportName: exported, svelteFile: found });
            }
          }
        }
      }
    }
  }
  return out;
}

function classifyComponent(
  name: string,
  pkg: IndexedComponentRecord['packageName'],
  relPath: string,
): DesignCategory {
  if (pkg === '@svadmin/ai-elements' || /Copilot|AiExplainer|Thought|Reasoning|Prompt/u.test(name)) {
    return 'ai-workspace';
  }
  if (pkg === '@svadmin/surface') {
    return 'generative-surface';
  }
  if (pkg === '@svadmin/dock') {
    return 'shell-layout';
  }
  if (pkg === '@svadmin/editor') {
    return 'form-input';
  }
  if (pkg === '@svadmin/charts' || pkg === '@svadmin/flow') {
    return 'data-display';
  }
  if (/Table|Grid|Pivot|Spreadsheet|Column|ListPagination|CursorList|RowActions/u.test(name)) {
    return 'data-table';
  }
  if (
    /AutoForm|StepsForm|ModalForm|DrawerForm|StepForm|QueryFilter|LightFilter|Inferencer|ListPage|CreatePage|EditPage|ShowPage|ResourceOperations|ImportWizard|ExcelImport|BatchEdit/u.test(
      name,
    )
  ) {
    return 'pro-crud';
  }
  if (
    /Input|Select|Cascader|DatePicker|TimePicker|DateRange|TimeRange|Checkbox|Radio|Switch|Slider|Rate|ColorPicker|Upload|Mentions|Otp|Form|Transfer|FilterBuilder|QueryBuilder|RuleExpression|CronExpression|SignaturePad/u.test(
      name,
    ) ||
    relPath.includes('/pro-form/')
  ) {
    return 'form-input';
  }
  if (
    /Modal|Drawer|Dialog|Sheet|Popover|Tooltip|Popconfirm|Dropdown|ContextMenu|Tour|Toast|Notification|Alert|Confirm|Spin|Skeleton|Progress|Result|Empty|ErrorBoundary|Watermark|LockScreen/u.test(
      name,
    )
  ) {
    return 'overlay-feedback';
  }
  if (
    /AdminApp|Layout|Header|Sidebar|AppFooter|PageContainer|PageHeader|PagePattern|ContentPage|Workspace|Breadcrumbs|Tabs|Menu|Steps|Anchor|Affix|Splitter|SplitPane|MultiTab|ThemeSettings|ConfigProvider|Space|Flex|Row|Col|Divider/u.test(
      name,
    )
  ) {
    return 'shell-layout';
  }
  return 'data-display';
}

function extractScriptContent(svelteSource: string): string {
  const blocks = [...svelteSource.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gu)];
  return blocks.map((b) => b[1] ?? '').join('\n');
}

function extractDataSlots(svelteSource: string): string[] {
  const slots = new Set<string>();
  for (const m of svelteSource.matchAll(/\bdata-slot=["']([a-zA-Z0-9_-]+)["']/gu)) {
    if (m[1]) slots.add(m[1]);
  }
  return [...slots].slice(0, 12);
}

function parseTypeNodeToProp(
  typeNode: ts.TypeNode | undefined,
  optional: boolean,
): { isSnippet: boolean; meta: ExtractedPropMeta } {
  const required = !optional;
  if (!typeNode) {
    return { isSnippet: false, meta: { kind: 'string', ...(required ? { required: true } : {}) } };
  }

  const text = typeNode.getText().trim();
  if (/\bSnippet\b/u.test(text)) {
    return { isSnippet: true, meta: { kind: 'callback', ...(required ? { required: true } : {}) } };
  }

  if (ts.isFunctionTypeNode(typeNode) || /=>/u.test(text)) {
    return { isSnippet: false, meta: { kind: 'callback', ...(required ? { required: true } : {}) } };
  }

  if (typeNode.kind === ts.SyntaxKind.BooleanKeyword || text === 'boolean' || text === 'boolean | undefined') {
    return { isSnippet: false, meta: { kind: 'boolean', ...(required ? { required: true } : {}) } };
  }

  if (typeNode.kind === ts.SyntaxKind.NumberKeyword || text === 'number' || text === 'number | undefined') {
    return { isSnippet: false, meta: { kind: 'number', ...(required ? { required: true } : {}) } };
  }

  if (text === 'string[]' || text === 'readonly string[]') {
    return { isSnippet: false, meta: { kind: 'string[]', ...(required ? { required: true } : {}) } };
  }

  if (ts.isUnionTypeNode(typeNode)) {
    const nonUndefined = typeNode.types.filter(
      (t) =>
        t.kind !== ts.SyntaxKind.UndefinedKeyword &&
        t.kind !== ts.SyntaxKind.NullKeyword &&
        !(ts.isLiteralTypeNode(t) && t.literal.kind === ts.SyntaxKind.NullKeyword),
    );
    const stringLiterals: string[] = [];
    let allStrLit = nonUndefined.length > 0;
    let hasStr = false;
    let hasNum = false;
    let hasBool = false;
    for (const part of nonUndefined) {
      if (ts.isLiteralTypeNode(part) && ts.isStringLiteral(part.literal)) {
        stringLiterals.push(part.literal.text);
      } else {
        allStrLit = false;
        if (part.kind === ts.SyntaxKind.StringKeyword) hasStr = true;
        if (part.kind === ts.SyntaxKind.NumberKeyword) hasNum = true;
        if (part.kind === ts.SyntaxKind.BooleanKeyword) hasBool = true;
      }
    }
    if (allStrLit && stringLiterals.length > 0 && stringLiterals.length <= 12) {
      return {
        isSnippet: false,
        meta: {
          kind: 'enum',
          values: stringLiterals,
          ...(required ? { required: true } : {}),
        },
      };
    }
    if (hasStr && hasNum && nonUndefined.length === 2) {
      return {
        isSnippet: false,
        meta: { kind: 'string | number', ...(required ? { required: true } : {}) },
      };
    }
    if (hasBool && nonUndefined.length === 1) {
      return { isSnippet: false, meta: { kind: 'boolean', ...(required ? { required: true } : {}) } };
    }
    if (hasNum && nonUndefined.length === 1) {
      return { isSnippet: false, meta: { kind: 'number', ...(required ? { required: true } : {}) } };
    }
  }

  return { isSnippet: false, meta: { kind: 'string', ...(required ? { required: true } : {}) } };
}

function parseLiteralInitializer(expr: ts.Expression): {
  isBindable: boolean;
  defaultVal?: string | number | boolean;
} {
  if (ts.isCallExpression(expr) && expr.expression.getText() === '$bindable') {
    const arg = expr.arguments[0];
    if (!arg) return { isBindable: true };
    const nested = parseLiteralInitializer(arg);
    return {
      isBindable: true,
      ...(nested.defaultVal !== undefined ? { defaultVal: nested.defaultVal } : {}),
    };
  }
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
    return { isBindable: false, defaultVal: expr.text };
  }
  if (ts.isNumericLiteral(expr)) {
    return { isBindable: false, defaultVal: Number(expr.text) };
  }
  if (
    ts.isPrefixUnaryExpression(expr) &&
    expr.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(expr.operand)
  ) {
    return { isBindable: false, defaultVal: -Number(expr.operand.text) };
  }
  if (expr.kind === ts.SyntaxKind.TrueKeyword) {
    return { isBindable: false, defaultVal: true };
  }
  if (expr.kind === ts.SyntaxKind.FalseKeyword) {
    return { isBindable: false, defaultVal: false };
  }
  return { isBindable: false };
}

function inspectSvelteComponent(exp: DiscoveredExport): IndexedComponentRecord {
  const raw = readFileSync(exp.svelteFile, 'utf8');
  const script = extractScriptContent(raw);
  const sf = ts.createSourceFile(exp.svelteFile, script, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

  const propsMap = new Map<string, ExtractedPropMeta>();
  const snippetsSet = new Set<string>();
  const bindablesSet = new Set<string>();
  const defaultsMap = new Map<string, string | number | boolean>();
  let docSummary = '';

  const leadingCommentMatch = raw.match(/\/\*\*([\s\S]*?)\*\//u);
  if (leadingCommentMatch?.[1]) {
    const cleaned = leadingCommentMatch[1]
      .split(/\r?\n/u)
      .map((line) => line.replace(/^\s*\*\s?/u, '').trim())
      .filter((line) => line.length > 0 && !line.startsWith('@'))
      .join(' ');
    if (cleaned.length >= 16) {
      docSummary = sanitizeText(cleaned).slice(0, 180);
    }
  }

  function collectMembers(members: ts.NodeArray<ts.TypeElement>): void {
    for (const member of members) {
      if (!ts.isPropertySignature(member) || !member.name) continue;
      const propName = ts.isIdentifier(member.name) || ts.isStringLiteral(member.name)
        ? member.name.text
        : member.name.getText();
      if (!propName || propName.startsWith('_')) continue;
      const optional = Boolean(member.questionToken);
      const parsed = parseTypeNodeToProp(member.type, optional);
      if (parsed.isSnippet || propName === 'children') {
        snippetsSet.add(propName);
      } else {
        propsMap.set(propName, parsed.meta);
      }
    }
  }

  for (const stmt of sf.statements) {
    if (ts.isInterfaceDeclaration(stmt) && /Props$/u.test(stmt.name.text)) {
      collectMembers(stmt.members);
    } else if (ts.isTypeAliasDeclaration(stmt) && /Props$/u.test(stmt.name.text)) {
      if (ts.isTypeLiteralNode(stmt.type)) {
        collectMembers(stmt.type.members);
      } else if (ts.isIntersectionTypeNode(stmt.type)) {
        for (const branch of stmt.type.types) {
          if (ts.isTypeLiteralNode(branch)) collectMembers(branch.members);
        }
      }
    } else if (ts.isVariableStatement(stmt)) {
      for (const decl of stmt.declarationList.declarations) {
        if (
          decl.initializer &&
          ts.isCallExpression(decl.initializer) &&
          decl.initializer.expression.getText() === '$props' &&
          ts.isObjectBindingPattern(decl.name)
        ) {
          if (decl.type && ts.isTypeLiteralNode(decl.type)) {
            collectMembers(decl.type.members);
          }
          for (const elem of decl.name.elements) {
            if (elem.dotDotDotToken) continue;
            const externalName = elem.propertyName
              ? elem.propertyName.getText()
              : elem.name.getText();
            if (!externalName || externalName.startsWith('_')) continue;
            if (elem.initializer) {
              const initInfo = parseLiteralInitializer(elem.initializer);
              if (initInfo.isBindable) bindablesSet.add(externalName);
              if (initInfo.defaultVal !== undefined) {
                defaultsMap.set(externalName, initInfo.defaultVal);
              }
            }
            if (!propsMap.has(externalName) && !snippetsSet.has(externalName)) {
              if (externalName === 'children') {
                snippetsSet.add('children');
              } else {
                const def = defaultsMap.get(externalName);
                const inferredKind: PropKind =
                  typeof def === 'boolean'
                    ? 'boolean'
                    : typeof def === 'number'
                      ? 'number'
                      : /^on[A-Z]/u.test(externalName)
                        ? 'callback'
                        : 'string';
                propsMap.set(externalName, { kind: inferredKind });
              }
            }
          }
        }
      }
    }
  }

  const finalProps: Record<string, ExtractedPropMeta> = {};
  for (const [k, meta] of propsMap.entries()) {
    const def = defaultsMap.get(k);
    const merged: ExtractedPropMeta =
      def !== undefined
        ? {
            ...meta,
            ...(meta.kind === 'string' && typeof def === 'boolean' ? { kind: 'boolean' } : {}),
            ...(meta.kind === 'string' && typeof def === 'number' ? { kind: 'number' } : {}),
            default: def,
          }
        : meta;
    if (def !== undefined && merged.required) {
      const { required: _omit, ...rest } = merged;
      void _omit;
      finalProps[k] = rest;
    } else {
      finalProps[k] = merged;
    }
    if (Object.keys(finalProps).length >= 36) break;
  }

  const relSource = relative(ROOT, exp.svelteFile).replace(/\\/gu, '/');
  const category = classifyComponent(exp.exportName, exp.packageName, relSource);
  const keyProps = Object.keys(finalProps)
    .filter((p) => p !== 'class' && p !== 'style')
    .slice(0, 24);
  const anatomySlots = extractDataSlots(raw);
  const fallbackSummary = `Svelte 5 ${category} component (${exp.exportName}) from ${exp.packageName} using semantic OKLCH design tokens.`;

  return {
    name: exp.exportName,
    id: toKebabCase(exp.exportName),
    packageName: exp.packageName,
    importPath: exp.importPath,
    styleEntry: exp.styleEntry,
    sourcePath: `${exp.packageName}/${relSource.replace(/^packages\/[^/]+\/src\//u, '')}`,
    category,
    summary: docSummary || fallbackSummary,
    props: finalProps,
    keyProps,
    bindableProps: [...bindablesSet],
    snippets: [...snippetsSet],
    anatomySlots,
  };
}

function isPureIconFile(exportName: string, svelteFile: string): boolean {
  const norm = svelteFile.replace(/\\/gu, '/');
  if (/\/(?:icons|ai-icons|brand-icons|provider-icons)\//iu.test(norm)) return true;
  if (exportName !== 'Icon' && /(?:Icon|Logo)\.svelte$/u.test(norm) && !norm.includes('SvadminLogo')) {
    return true;
  }
  return false;
}

function buildAllRecords(): IndexedComponentRecord[] {
  const discovered = new Map<string, DiscoveredExport>();

  collectBarrelSvelteExports(
    resolve(ROOT, 'packages/ui/src/index.ts'),
    {
      packageName: '@svadmin/ui',
      importPath: '@svadmin/ui',
      styleEntry: '@svadmin/ui/tailwind.css',
    },
    new Set(),
    discovered,
  );

  collectBarrelSvelteExports(
    resolve(ROOT, 'packages/ui/src/pro/index.ts'),
    {
      packageName: '@svadmin/ui',
      importPath: '@svadmin/ui/pro',
      styleEntry: '@svadmin/ui/tailwind.css',
    },
    new Set(),
    discovered,
  );

  collectBarrelSvelteExports(
    resolve(ROOT, 'packages/ui-enterprise/src/index.ts'),
    {
      packageName: '@svadmin/ui-enterprise',
      importPath: '@svadmin/ui-enterprise',
      styleEntry: '@svadmin/ui-enterprise/tailwind.css',
    },
    new Set(),
    discovered,
  );

  collectBarrelSvelteExports(
    resolve(ROOT, 'packages/ai-elements/src/index.ts'),
    {
      packageName: '@svadmin/ai-elements',
      importPath: '@svadmin/ai-elements',
      styleEntry: '@svadmin/ai-elements/tailwind.css',
    },
    new Set(),
    discovered,
  );

  collectBarrelSvelteExports(
    resolve(ROOT, 'packages/surface/src/svelte.ts'),
    {
      packageName: '@svadmin/surface',
      importPath: '@svadmin/surface/svelte',
      styleEntry: '@svadmin/surface/tailwind.css',
    },
    new Set(),
    discovered,
  );

  collectBarrelSvelteExports(
    resolve(ROOT, 'packages/charts/src/index.ts'),
    {
      packageName: '@svadmin/charts',
      importPath: '@svadmin/charts',
      styleEntry: '@svadmin/ui/tailwind.css',
    },
    new Set(),
    discovered,
  );

  collectBarrelSvelteExports(
    resolve(ROOT, 'packages/editor/src/index.ts'),
    {
      packageName: '@svadmin/editor',
      importPath: '@svadmin/editor',
      styleEntry: '@svadmin/editor/tailwind.css',
    },
    new Set(),
    discovered,
  );

  collectBarrelSvelteExports(
    resolve(ROOT, 'packages/flow/src/index.ts'),
    {
      packageName: '@svadmin/flow',
      importPath: '@svadmin/flow',
      styleEntry: '@svadmin/flow/tailwind.css',
    },
    new Set(),
    discovered,
  );

  collectBarrelSvelteExports(
    resolve(ROOT, 'packages/dock/src/index.ts'),
    {
      packageName: '@svadmin/dock',
      importPath: '@svadmin/dock',
      styleEntry: '@svadmin/dock/tailwind.css',
    },
    new Set(),
    discovered,
  );

  const seenSvelteFiles = new Set<string>();
  const records: IndexedComponentRecord[] = [];
  const sortedExports = [...discovered.values()].sort((a, b) => a.exportName.localeCompare(b.exportName));

  const primaryByFile = new Map<string, DiscoveredExport>();
  for (const item of sortedExports) {
    const fileBase = item.svelteFile.replace(/\.svelte$/u, '').split('/').pop() ?? '';
    const existing = primaryByFile.get(item.svelteFile);
    if (!existing || item.exportName.toLowerCase() === fileBase.toLowerCase()) {
      primaryByFile.set(item.svelteFile, item);
    }
  }

  const ordered = [...primaryByFile.values()].sort((a, b) => a.exportName.localeCompare(b.exportName));
  for (const exp of ordered) {
    if (seenSvelteFiles.has(exp.svelteFile)) continue;
    if (isPureIconFile(exp.exportName, exp.svelteFile)) continue;
    seenSvelteFiles.add(exp.svelteFile);
    records.push(inspectSvelteComponent(exp));
  }

  return records;
}

interface EmittedFile {
  readonly path: string;
  readonly content: string;
}

function buildUiCatalogFiles(records: readonly IndexedComponentRecord[]): EmittedFile[] {
  const uiRecords = records.filter(
    (r) => r.packageName === '@svadmin/ui' || r.packageName === '@svadmin/ui-enterprise',
  );
  const mid = Math.ceil(uiRecords.length / 2);
  const shardA = uiRecords.slice(0, mid);
  const shardB = uiRecords.slice(mid);

  const formatShard = (items: readonly IndexedComponentRecord[], exportConst: string): string => [
    '// AUTO-GENERATED by scripts/generate-component-catalog.ts — DO NOT EDIT MANUALLY.',
    "import type { GeneratedCatalogComponentEntry } from './generated-component-catalog-types.js';",
    '',
    `export const ${exportConst}: readonly GeneratedCatalogComponentEntry[] = [`,
    ...items.map((r) =>
      `  ${JSON.stringify({
        id: r.id,
        displayName: r.name,
        importPath: r.importPath,
        sourcePath: r.sourcePath,
        props: r.props,
        snippets: r.snippets,
        anatomySlots: r.anatomySlots,
      })},`,
    ),
    '];',
    '',
  ].join('\n');

  const typesContent = [
    '// AUTO-GENERATED by scripts/generate-component-catalog.ts — DO NOT EDIT MANUALLY.',
    "import type { ComponentPropMetadata } from './component-registry.js';",
    '',
    'export interface GeneratedCatalogComponentEntry {',
    '  readonly id: string;',
    '  readonly displayName: string;',
    '  readonly importPath: string;',
    '  readonly sourcePath: string;',
    '  readonly props: Readonly<Record<string, ComponentPropMetadata>>;',
    '  readonly snippets: readonly string[];',
    '  readonly anatomySlots: readonly string[];',
    '}',
    '',
  ].join('\n');

  const indexContent = [
    '// AUTO-GENERATED by scripts/generate-component-catalog.ts — DO NOT EDIT MANUALLY.',
    "export type { GeneratedCatalogComponentEntry } from './generated-component-catalog-types.js';",
    "import { GENERATED_COMPONENT_CATALOG_A } from './generated-component-catalog-a.js';",
    "import { GENERATED_COMPONENT_CATALOG_B } from './generated-component-catalog-b.js';",
    "import type { GeneratedCatalogComponentEntry } from './generated-component-catalog-types.js';",
    '',
    'export const GENERATED_COMPONENT_CATALOG: readonly GeneratedCatalogComponentEntry[] = [',
    '  ...GENERATED_COMPONENT_CATALOG_A,',
    '  ...GENERATED_COMPONENT_CATALOG_B,',
    '];',
    '',
  ].join('\n');

  return [
    { path: resolve(ROOT, 'packages/ui/src/generated-component-catalog-types.ts'), content: typesContent },
    { path: resolve(ROOT, 'packages/ui/src/generated-component-catalog-a.ts'), content: formatShard(shardA, 'GENERATED_COMPONENT_CATALOG_A') },
    { path: resolve(ROOT, 'packages/ui/src/generated-component-catalog-b.ts'), content: formatShard(shardB, 'GENERATED_COMPONENT_CATALOG_B') },
    { path: resolve(ROOT, 'packages/ui/src/generated-component-catalog.ts'), content: indexContent },
  ];
}

function buildMcpCatalogFiles(records: readonly IndexedComponentRecord[]): EmittedFile[] {
  const third = Math.ceil(records.length / 3);
  const shardA = records.slice(0, third);
  const shardB = records.slice(third, third * 2);
  const shardC = records.slice(third * 2);

  const formatShard = (items: readonly IndexedComponentRecord[], exportConst: string): string => [
    '// AUTO-GENERATED by scripts/generate-component-catalog.ts — DO NOT EDIT MANUALLY.',
    "import type { GeneratedDesignComponentSpec } from './generated-design-catalog-types';",
    '',
    `export const ${exportConst}: readonly GeneratedDesignComponentSpec[] = [`,
    ...items.map((r) =>
      `  ${JSON.stringify({
        name: r.name,
        packageName: r.packageName,
        importPath: r.importPath,
        styleEntry: r.styleEntry,
        category: r.category,
        summary: r.summary,
        keyProps: r.keyProps,
        bindableProps: r.bindableProps,
        snippets: r.snippets,
        anatomySlots: r.anatomySlots.length > 0 ? r.anatomySlots : ['root'],
        tokenPrefix: `--svadmin-${r.id}-`,
        pitfalls: [
          `Import via \`import { ${r.name} } from "${r.importPath}"\` and style with semantic OKLCH tokens from \`${r.styleEntry}\`.`,
        ],
      })},`,
    ),
    '];',
    '',
  ].join('\n');

  const typesContent = [
    '// AUTO-GENERATED by scripts/generate-component-catalog.ts — DO NOT EDIT MANUALLY.',
    '',
    'export interface GeneratedDesignComponentSpec {',
    '  readonly name: string;',
    "  readonly packageName: '@svadmin/ui' | '@svadmin/ui-enterprise' | '@svadmin/surface' | '@svadmin/ai-elements' | '@svadmin/charts' | '@svadmin/editor' | '@svadmin/flow' | '@svadmin/dock';",
    '  readonly importPath: string;',
    '  readonly styleEntry: string;',
    "  readonly category: 'shell-layout' | 'data-table' | 'form-input' | 'pro-crud' | 'overlay-feedback' | 'data-display' | 'generative-surface' | 'ai-workspace';",
    '  readonly summary: string;',
    '  readonly keyProps: readonly string[];',
    '  readonly bindableProps: readonly string[];',
    '  readonly snippets: readonly string[];',
    '  readonly anatomySlots: readonly string[];',
    '  readonly tokenPrefix: string;',
    '  readonly pitfalls: readonly string[];',
    '}',
    '',
  ].join('\n');

  const indexContent = [
    '// AUTO-GENERATED by scripts/generate-component-catalog.ts — DO NOT EDIT MANUALLY.',
    "export type { GeneratedDesignComponentSpec } from './generated-design-catalog-types';",
    "import { GENERATED_DESIGN_CATALOG_A } from './generated-design-catalog-a';",
    "import { GENERATED_DESIGN_CATALOG_B } from './generated-design-catalog-b';",
    "import { GENERATED_DESIGN_CATALOG_C } from './generated-design-catalog-c';",
    "import type { GeneratedDesignComponentSpec } from './generated-design-catalog-types';",
    '',
    'export const GENERATED_DESIGN_COMPONENT_CATALOG: readonly GeneratedDesignComponentSpec[] = [',
    '  ...GENERATED_DESIGN_CATALOG_A,',
    '  ...GENERATED_DESIGN_CATALOG_B,',
    '  ...GENERATED_DESIGN_CATALOG_C,',
    '];',
    '',
  ].join('\n');

  return [
    { path: resolve(ROOT, 'packages/mcp/src/generated-design-catalog-types.ts'), content: typesContent },
    { path: resolve(ROOT, 'packages/mcp/src/generated-design-catalog-a.ts'), content: formatShard(shardA, 'GENERATED_DESIGN_CATALOG_A') },
    { path: resolve(ROOT, 'packages/mcp/src/generated-design-catalog-b.ts'), content: formatShard(shardB, 'GENERATED_DESIGN_CATALOG_B') },
    { path: resolve(ROOT, 'packages/mcp/src/generated-design-catalog-c.ts'), content: formatShard(shardC, 'GENERATED_DESIGN_CATALOG_C') },
    { path: resolve(ROOT, 'packages/mcp/src/generated-design-catalog.ts'), content: indexContent },
  ];
}

const checkMode = process.argv.includes('--check');
const allRecords = buildAllRecords();
const emitted = [...buildUiCatalogFiles(allRecords), ...buildMcpCatalogFiles(allRecords)];

if (checkMode) {
  for (const file of emitted) {
    const cur = existsSync(file.path) ? readFileSync(file.path, 'utf8') : '';
    if (cur !== file.content) {
      throw new Error(
        `Generated catalog ${relative(ROOT, file.path)} is out of date. Run \`bun scripts/generate-component-catalog.ts\`.`,
      );
    }
  }
  console.info(`Component catalog check passed (${allRecords.length} components indexed).`);
} else {
  for (const file of emitted) {
    writeFileSync(file.path, file.content, 'utf8');
  }
  const maxLines = Math.max(...emitted.map((f) => f.content.split('\n').length));
  console.info(
    `Generated ${emitted.length} sharded catalog files (${allRecords.length} components indexed, maxLines=${maxLines}).`,
  );
}
