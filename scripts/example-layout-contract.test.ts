import { expect, test } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { transform } from 'lightningcss';
import { parse } from 'svelte/compiler';
import { assertExampleLayoutCss } from './example-layout-contract.js';
import { readResolvedCssFile } from '../packages/ui/test/read-resolved-css.js';

const root = resolve(import.meta.dir, '..');
const modularStyleImports = new Set([
  './styles/tokens.css',
  './styles/base.css',
  './styles/component-tokens.css',
  './styles/anatomy.css',
  './styles/aliases.css',
]);
const localStylesheetImport = /^@import\s+["'](\.[^"']+\.css)["'];\s*$/gm;
// A module the contract does not inline stays an `@import`, and CSS requires
// every `@import` to precede all rules. Replacing the inlined modules in place
// used to leave a newly added module below them, which is invalid CSS: Lightning
// CSS then rejected the bundle with a parse error instead of the contract, so a
// pull request that merely added a style module failed here. Keeping the
// remaining imports above the inlined bodies preserves their relative order.
function readUiAppCss(): string {
  const uiSrc = resolve(root, 'packages/ui/src');
  const entry = readFileSync(resolve(uiSrc, 'tailwind.css'), 'utf8');
  const hoisted: string[] = [];
  const inlined: string[] = [];
  for (const match of entry.matchAll(localStylesheetImport)) {
    const [statement, specifier] = match;
    if (!specifier || !modularStyleImports.has(specifier)) {
      hoisted.push(statement);
    } else {
      inlined.push(readResolvedCssFile(resolve(uiSrc, specifier)).trimEnd());
    }
  }
  return ['@layer theme, base, components, utilities;', ...hoisted, ...inlined].join('\n');
}
const states = readUiAppCss();
const radius = '.rounded-lg { border-radius: var(--radius) }';
const css = states + radius;

test('emitted layout contract requires actual sidebar hooks, width bindings and table radius', () => {
  expect(() => assertExampleLayoutCss(css)).not.toThrow();
  expect(() =>
    assertExampleLayoutCss(css.replace('--svadmin-sidebar-width: 70px', '--svadmin-sidebar-width: 71px')),
  ).toThrow('collapsed sidebar width');
  expect(() =>
    assertExampleLayoutCss(css.replace('--svadmin-sidebar-width: 252px', '--svadmin-sidebar-width: 253px')),
  ).toThrow('expanded sidebar width');
  expect(() =>
    assertExampleLayoutCss(css.replace(/width:\s*var\(--svadmin-sidebar-width\)/gu, 'width: 252px')),
  ).toThrow('width binding');
  expect(() => assertExampleLayoutCss(states)).toThrow('table container radius');
});

test('desktop, mobile and RTL offsets retain exact breakpoint and direction coverage', () => {
  expect(() =>
    assertExampleLayoutCss(css.replaceAll('margin-inline-start: 252px', 'margin-inline-start: 253px')),
  ).toThrow('expanded desktop');
  expect(() =>
    assertExampleLayoutCss(css.replaceAll('margin-inline-start: 70px', 'margin-inline-start: 71px')),
  ).toThrow('collapsed desktop');
  expect(() => assertExampleLayoutCss(css.replaceAll('(min-width: 768px)', '(min-width: 769px)'))).toThrow('desktop');
  expect(() => assertExampleLayoutCss(css.replaceAll('(max-width: 767px)', '(max-width: 766px)'))).toThrow('mobile');
  expect(() =>
    assertExampleLayoutCss(
      css.replaceAll(/margin-inline:\s*0;/gu, 'margin-inline-start: 0; margin-inline-end: 70px;'),
    ),
  ).toThrow('mobile margin-inline-end');
  expect(() =>
    assertExampleLayoutCss(
      css.replaceAll(/margin-inline:\s*0;/gu, 'margin-inline-start: 70px; margin-inline-end: 0;'),
    ),
  ).toThrow('mobile margin-inline-start');
  expect(() =>
    assertExampleLayoutCss(css.replaceAll(/margin-inline-end:\s*0;/gu, 'margin-inline-end: 70px;')),
  ).toThrow('RTL end reset');
  expect(() =>
    assertExampleLayoutCss(css.replaceAll('margin-inline-start: 252px', 'margin-inline-start: 253px')),
  ).toThrow('RTL start offset');
  expect(() =>
    assertExampleLayoutCss(css.replaceAll('margin-inline-start: 70px', 'margin-inline-start: 71px')),
  ).toThrow('RTL start offset');
  expect(() => assertExampleLayoutCss(css.replaceAll('[dir="rtl"]', '[dir="ltr"]'))).toThrow('RTL');
});

test('Lightning CSS output retains the same desktop, mobile and RTL layout contract', () => {
  const emitted = transform({
    filename: 'layout.css',
    code: Buffer.from(css),
    minify: true,
    targets: { chrome: 105 << 16 },
  }).code.toString();
  expect(emitted).toContain('(width>=768px)');
  expect(emitted).toContain('(width<=767px)');
  expect(() => assertExampleLayoutCss(emitted)).not.toThrow();
  expect(() => assertExampleLayoutCss(emitted.replaceAll('(width>=768px)', '(width>768px)'))).toThrow('desktop');
  expect(() => assertExampleLayoutCss(emitted.replaceAll('(width<=767px)', '(width<767px)'))).toThrow('mobile');
  expect(() => assertExampleLayoutCss(emitted.replaceAll('(width>=768px)', '(width>=769px)'))).toThrow('desktop');
  expect(() => assertExampleLayoutCss(emitted.replaceAll('(width<=767px)', '(width<=766px)'))).toThrow('mobile');
});

test('keeps every module the contract does not inline above the inlined rules', () => {
  const emitted = readUiAppCss();
  const lines = emitted.split('\n');
  const firstRule = lines.findIndex((line) => line.trim() !== '' && !line.trimStart().startsWith('@import'));
  expect(firstRule).toBeGreaterThan(-1);
  expect(lines.slice(firstRule).some((line) => line.trimStart().startsWith('@import'))).toBe(false);
  expect(emitted).not.toMatch(/^@import\s+["']\.\/styles\/anatomy\.css["'];$/m);
});

test('comments, conditional or qualified hooks cannot satisfy unconditional declarations', () => {
  expect(() => assertExampleLayoutCss('/* .svadmin-sidebar-expanded { --svadmin-sidebar-width: 252px; } */')).toThrow();
  expect(() => assertExampleLayoutCss(`@supports (display: grid) { ${css} }`)).toThrow();
  expect(() =>
    assertExampleLayoutCss(css.replaceAll('.svadmin-sidebar-expanded', '.host .svadmin-sidebar-expanded')),
  ).toThrow('expanded sidebar width');
  expect(() =>
    assertExampleLayoutCss(css.replace('--svadmin-sidebar-width: 70px;', '--svadmin-sidebar-width: 70px !important;')),
  ).toThrow('collapsed sidebar width');
});

test('production components bind the exact expanded and collapsed state hooks', () => {
  const sidebar = classDirectives(readFileSync(resolve(root, 'packages/ui/src/components/Sidebar.svelte'), 'utf8'));
  const layout = classDirectives(readFileSync(resolve(root, 'packages/ui/src/components/Layout.svelte'), 'utf8'));
  for (const state of ['expanded', 'collapsed']) {
    expect(sidebar).toContain(`svadmin-sidebar-${state}`);
    expect(layout).toContain(`svadmin-sidebar-content-${state}`);
    expect(layout).toContain(`sidebar-content-${state}`);
  }
});

function classDirectives(source: string): string[] {
  const result: string[] = [];
  function visit(node: unknown): void {
    if (node === null || typeof node !== 'object') return;
    if ('type' in node && node.type === 'ClassDirective' && 'name' in node && typeof node.name === 'string')
      result.push(node.name);
    for (const value of Object.values(node)) visit(value);
  }
  visit(parse(source, { modern: true }));
  return result;
}
function isLegacy(name: string): boolean {
  return /^svadmin-u-[a-f0-9]{12}$/u.test(name) || /[:[\]]/u.test(name);
}

test('the Svelte AST gate detects directives rather than strings or comments', () => {
  expect(classDirectives('<div class:w-[70px]={true} class:md:ml-[70px]={true}></div>').filter(isLegacy)).toHaveLength(
    2,
  );
  expect(
    classDirectives('<!-- class:w-[70px]={true} --><div class:svadmin-sidebar--collapsed={true}></div>').filter(
      isLegacy,
    ),
  ).toEqual([]);
});
// 递归扫描整个工作区，冷启动（首次读盘 + AST）在慢机器上会超过默认 5s。
test('every production Svelte class directive uses owned native classes', () => {
  const problems: string[] = [];
  for (const directory of [
    'example/src',
    ...['ui', 'ai-elements', 'surface', 'flow', 'editor', 'lite'].map((name) => `packages/${name}/src`),
  ]) {
    for (const file of readdirSync(resolve(root, directory), { recursive: true })) {
      if (!file.endsWith('.svelte') || /\.(test|spec)[.-]/.test(file)) continue;
      for (const name of classDirectives(readFileSync(resolve(root, directory, file), 'utf8'))) {
        if (isLegacy(name)) problems.push(`${directory}/${file}: class:${name}`);
      }
    }
  }
  expect(problems).toEqual([]);
}, 30_000);
