import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';
import {
  allRecipes,
  buttonRecipe,
  badgeRecipe,
  cardRecipe,
  alertRecipe,
  tabsRecipe,
  dialogRecipe,
  sheetRecipe,
  inputRecipe,
  selectRecipe,
  contentPageRecipe,
  contentHeaderRecipe,
  metricBlockRecipe,
  productWorkspaceRecipe,
  productStatusRecipe,
  productSettingsRowRecipe,
  surfaceMetricRecipe,
  surfaceTableRecipe,
} from '../dist/recipes.js';

const uiDir = fileURLToPath(new URL('..', import.meta.url));
const tailwindBin = join(uiDir, '../../node_modules/.bin/tailwindcss');
const distTailwindCssPath = join(uiDir, 'dist/tailwind.css');

function compileTailwindHostFixture() {
  const cacheBase = join(uiDir, 'node_modules/.cache');
  mkdirSync(cacheBase, { recursive: true });
  const workDir = mkdtempSync(join(cacheBase, 'tw4-test-'));
  try {
    const inputPath = join(workDir, 'host.css');
    const outputPath = join(workDir, 'out.css');
    writeFileSync(
      inputPath,
      `@import "tailwindcss";
@import ${JSON.stringify(distTailwindCssPath)};
`,
      'utf8',
    );
    execFileSync(tailwindBin, ['-i', inputPath, '-o', outputPath], {
      cwd: uiDir,
      stdio: 'pipe',
    });
    return readFileSync(outputPath, 'utf8');
  } finally {
    rmSync(workDir, { force: true, recursive: true });
  }
}

const css = compileTailwindHostFixture();
const rules = [];
postcss.parse(css).walkRules((rule) => {
  const classes = new Set();
  selectorParser((ast) =>
    ast.walkClasses((node) => {
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.type === 'pseudo' && parent.value === ':not') return;
      }
      classes.add(node.value);
    }),
  ).processSync(rule.selector);
  rules.push({ rule, classes });
});

function declarations(className) {
  const classes = className.split(/\s+/u);
  const values = new Map();
  for (const entry of rules) {
    if (!classes.some((name) => entry.classes.has(name))) continue;
    entry.rule.walkDecls((decl) => values.set(decl.prop, decl.value));
  }
  return values;
}

function requires(className, properties) {
  const values = declarations(className);
  for (const prop of properties) assert.ok(values.has(prop), `${className}: missing ${prop}`);
  return values;
}

test('every recipe slot returns classes with compiled Tailwind v4 / layered declarations', () => {
  for (const [name, recipe] of Object.entries(allRecipes)) {
    const slots = recipe();
    for (const [slot, value] of Object.entries(slots)) {
      assert.equal(typeof value, 'string', `${name}.${slot}`);
      assert.ok(declarations(value).size, `${name}.${slot}: no compiled CSS declarations`);
      assert.doesNotMatch(value, /function|=>|undefined/);
    }
  }
});

for (const width of ['narrow', 'default', 'wide']) {
  test(`content page ${width} compiles expected container max-width`, () => {
    const values = requires(contentPageRecipe({ width }).root, ['width', 'max-width', 'margin-inline']);
    assert.equal(values.get('width'), '100%');
    assert.equal(
      values.get('max-width'),
      width === 'narrow' ? 'var(--container-3xl)' : width === 'wide' ? '92rem' : '74rem',
    );
  });
}

test('header anatomy preserves spacing, wrapping and responsive layout', () => {
  const slots = contentHeaderRecipe();
  requires(slots.heading, ['min-width']);
  requires(slots.row, ['display', 'flex-direction', 'align-items', 'justify-content']);
  requires(slots.title, ['font-size', 'font-weight', 'line-height', 'color']);
  requires(slots.actions, ['flex-wrap', 'flex-shrink', 'gap']);
});

for (const [trendTone, token] of Object.entries({
  positive: 'success',
  negative: 'destructive',
  warning: 'warning-foreground',
  neutral: 'muted-foreground',
})) {
  test(`metric ${trendTone} keeps its semantic color and overflow handling`, () => {
    const slots = metricBlockRecipe({ trendTone });
    assert.equal(requires(slots.trend, ['color']).get('color'), `var(--${token})`);
    requires(slots.value, ['overflow', 'text-overflow', 'white-space', 'font-variant-numeric']);
    requires(slots.skeleton, ['height', 'width', 'margin-top']);
  });
}

test('workspace has an explicit one-column default and optional responsive aside', () => {
  const single = productWorkspaceRecipe().columns;
  const aside = productWorkspaceRecipe({ hasSecondary: true }).columns;
  assert.ok(single.includes('lg:grid-cols-1'));
  assert.ok(!single.includes('lg:grid-cols-['));
  assert.ok(aside.includes('--workspace-secondary-width'));
  requires(aside, ['grid-template-columns', 'align-items']);
  assert.equal(declarations(productWorkspaceRecipe({ hasSecondary: true }).primary).get('order'), '1');
  assert.ok(!productSettingsRowRecipe({ separated: false }).root.includes('border-t'));
  requires(productSettingsRowRecipe({ separated: true }).root, ['border-top-style']);
});

for (const status of ['success', 'warning', 'danger', 'info', 'neutral']) {
  test(`status ${status} keeps a readable fallback and semantic tint`, () => {
    const className = productStatusRecipe({ status }).root;
    const values = requires(className, [
      'background-color',
      'color',
      'border-color',
      '--svadmin-status-color',
    ]);
    const token = status === 'danger' ? 'destructive' : status === 'neutral' ? 'muted-foreground' : status;
    assert.equal(values.get('--svadmin-status-color'), `var(--${token})`);
    const classes = className.split(/\s+/u);
    const hasForegroundFallback = rules.some((entry) => {
      if (!classes.some((name) => entry.classes.has(name))) return false;
      let matched = false;
      entry.rule.walkDecls('color', (decl) => {
        if (decl.value === 'var(--foreground)') matched = true;
      });
      return matched;
    });
    assert.ok(hasForegroundFallback, `${className}: missing var(--foreground) fallback`);
  });
}

test('all Surface tones include state and loaded styles', () => {
  for (const tone of ['neutral', 'success', 'warning', 'danger', 'info']) {
    const metric = surfaceMetricRecipe({ tone });
    requires(metric.card, ['border-inline-start-color', 'border-inline-start-width', 'padding']);
    requires(metric.state, [
      '--svadmin-metric-state-accent',
      '--svadmin-metric-state-padding',
      '--svadmin-metric-state-height',
    ]);
  }
  const table = surfaceTableRecipe();
  requires(table.head, ['padding-block', 'font-size']);
  requires(table.cell, ['padding-block', 'font-size']);
  requires(table.state, ['--svadmin-table-state-height']);
});

test('compact recipes publish their token bindings without changing the default state height', () => {
  for (const [density, token] of [
    ['comfortable', '--svadmin-table-state-min-h'],
    ['compact', '--svadmin-table-state-min-h-compact'],
  ]) {
    const state = surfaceTableRecipe({ density }).state;
    assert.equal(declarations(state).get('--svadmin-table-state-height'), `var(${token})`);
    const values = [];
    postcss.parse(css).walkDecls(token, (declaration) => values.push(declaration.value));
    assert.deepEqual(values, [density === 'compact' ? '6rem' : '8rem']);
  }
  const header = contentHeaderRecipe({ density: 'compact' });
  assert.equal(declarations(header.row).get('gap'), 'var(--svadmin-space-3)');
});

test('primitive recipes preserve null variants and caller classes', () => {
  const btnNull = buttonRecipe({ variant: null, size: null }).root;
  assert.ok(btnNull.includes('svadmin-button'));
  assert.ok(!btnNull.includes('svadmin-button--'));
  assert.ok(!btnNull.includes('svadmin-button-size--'));

  const badgeNull = badgeRecipe({ variant: null }).root;
  assert.ok(badgeNull.includes('svadmin-badge'));
  assert.ok(!badgeNull.includes('svadmin-badge--'));

  const alertNull = alertRecipe({ variant: null }).root;
  assert.ok(alertNull.includes('svadmin-alert'));
  assert.ok(!alertNull.includes('svadmin-alert--'));

  assert.ok(buttonRecipe({ class: 'host-action' }).root.includes('host-action'));
});

test('slot recipes support semantic classNames overrides with conflict merging', () => {
  const header = contentHeaderRecipe({
    classNames: {
      title: 'text-lg text-primary',
      row: 'gap-2',
      actions: 'custom-actions',
    },
  });
  assert.ok(header.title.includes('text-lg'));
  assert.ok(header.title.includes('text-primary'));
  assert.ok(!header.title.includes('text-sv-title'), 'text-lg should override text-sv-title via createTV twMergeConfig');
  assert.ok(!header.title.includes('text-foreground'), 'text-primary should override text-foreground');
  assert.ok(header.row.includes('gap-2'));
  assert.ok(!header.row.includes('gap-sv-5'), 'gap-2 should override gap-sv-5');
  assert.ok(header.actions.includes('custom-actions'));
  assert.ok(header.description.includes('max-w-sv-measure'), 'untouched slots keep semantic tokens');

  const card = cardRecipe({ size: 'sm', hoverable: true, bordered: false, classNames: { root: 'my-card', header: 'pb-4' } });
  assert.ok(card.root.includes('svadmin-card--small'));
  assert.ok(card.root.includes('svadmin-card--hoverable'));
  assert.ok(card.root.includes('border-0'));
  assert.ok(card.root.includes('my-card'));
  assert.ok(card.header.includes('pb-4') && !card.header.includes('pb-2'));

  const alert = alertRecipe({ variant: 'warning', banner: true, classNames: { title: 'font-bold' } });
  assert.ok(alert.root.includes('svadmin-alert--warning'));
  assert.ok(alert.root.includes('svadmin-alert--banner'));
  assert.ok(alert.title.includes('font-bold'));

  const tabs = tabsRecipe({ position: 'left', orientation: 'vertical', hasExtra: true, classNames: { list: 'custom-list' } });
  assert.ok(tabs.root.includes('flex-row'));
  assert.ok(tabs.bar.includes('flex-col') && tabs.bar.includes('justify-between'));
  assert.ok(tabs.list.includes('custom-list'));

  const input = inputRecipe({ wrapped: true, classNames: { wrapper: 'ring-1', input: 'font-mono' } });
  assert.ok(input.wrapper.includes('ring-1'));
  assert.ok(input.input.includes('border-0') && input.input.includes('font-mono'));

  assert.ok(dialogRecipe({ classNames: { close: 'top-4' } }).close.includes('top-4'));
  assert.ok(sheetRecipe({ classNames: { panel: 'w-96' } }).panel.includes('w-96'));
  assert.ok(selectRecipe({ classNames: { root: 'min-w-40' } }).root.includes('min-w-40'));
});

test('dist/tailwind.css enforces single-entry Tailwind v4 CSS-first contract', () => {
  const entry = readFileSync(distTailwindCssPath, 'utf8');
  assert.match(entry, /@layer theme, base, components, utilities;/u);
  assert.match(entry, /@source "\.\/components";/u);
  assert.match(entry, /@source "\.\/recipes\.js";/u);
  assert.doesNotMatch(entry, /--color-\*:\s*initial/u);
  const manifest = JSON.parse(readFileSync(join(uiDir, 'package.json'), 'utf8'));
  assert.ok(manifest.dependencies['tailwind-variants']);
  assert.ok(manifest.peerDependencies?.tailwindcss);
  assert.ok(!manifest.exports['./app.css']);
  assert.ok(!manifest.exports['./app.theme.css']);
  assert.ok(manifest.exports['./tailwind.css']);
});
