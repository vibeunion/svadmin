import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { expect, test } from 'bun:test';

function propertyName(name: ts.PropertyName): string {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text;
  throw new Error('Locale keys must be static property names');
}

function readDictionarySource(
  relativePath: string,
  exportName: string,
  keys: Set<string>,
  localeName: string,
  processing: Map<string, string>,
): void {
  const text = readFileSync(new URL(relativePath, import.meta.url), 'utf8');
  const source = ts.createSourceFile(relativePath, text, ts.ScriptTarget.Latest, true);
  const declarations = source.statements.flatMap((statement) =>
    ts.isVariableStatement(statement) ? statement.declarationList.declarations : [],
  );
  const declaration = declarations.find(
    (candidate) => ts.isIdentifier(candidate.name) && candidate.name.text === exportName,
  );
  const initializer = declaration?.initializer;
  if (!initializer || !ts.isObjectLiteralExpression(initializer)) {
    throw new Error(`Missing dictionary literal ${exportName} in ${relativePath}`);
  }
  for (const entry of initializer.properties) {
    if (!ts.isPropertyAssignment(entry)) throw new Error(`Invalid locale entry in ${relativePath}`);
    const key = propertyName(entry.name);
    if (keys.has(key)) throw new Error(`Duplicate translation: ${localeName}.${key}`);
    keys.add(key);
    if (key === 'common.processing' && ts.isStringLiteral(entry.initializer)) {
      processing.set(localeName, entry.initializer.text);
    }
  }
}

// 从 AST 检查拆分后的源词典，避免跨文件或单文件内重复键在运行时被对象展开静默覆盖。
test('base locale dictionaries contain unique keys and retain processing labels', () => {
  const zhKeys = new Set<string>();
  const enKeys = new Set<string>();
  const processing = new Map<string, string>();

  readDictionarySource('./locales/zh-CN-core.ts', 'zhCNCore', zhKeys, 'zh-CN', processing);
  readDictionarySource('./locales/zh-CN-widgets.ts', 'zhCNWidgets', zhKeys, 'zh-CN', processing);
  readDictionarySource('./locales/zh-CN-widgets-pro.ts', 'zhCNWidgetsPro', zhKeys, 'zh-CN', processing);
  readDictionarySource('./locales/en-core.ts', 'enCore', enKeys, 'en', processing);
  readDictionarySource('./locales/en-widgets.ts', 'enWidgets', enKeys, 'en', processing);
  readDictionarySource('./locales/en-widgets-pro.ts', 'enWidgetsPro', enKeys, 'en', processing);

  expect(processing.get('zh-CN')).toBe('处理中…');
  expect(processing.get('en')).toBe('Processing…');

  expect([...enKeys].filter((k) => !zhKeys.has(k))).toEqual([]);
  expect([...zhKeys].filter((k) => !enKeys.has(k))).toEqual([]);
  for (const requiredKey of [
    'common.apply',
    'common.columnSettings',
    'common.keyboardShortcuts',
    'common.warnUnsavedChanges',
    'permissions.title',
    'notificationCenter.title',
    'themeSettings.description',
    'headerFilter.filterField',
  ]) {
    expect(zhKeys.has(requiredKey)).toBe(true);
    expect(enKeys.has(requiredKey)).toBe(true);
  }
});
