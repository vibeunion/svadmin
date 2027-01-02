import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(new URL('../packages/ui/package.json', import.meta.url));
const postcss = require('postcss');
const selectorParser = require('postcss-selector-parser');

const staticTargets = {
  'ai-elements': ['packages/ai-elements/src', 'packages/ai-elements/src/utilities.css'],
};

const tailwindCssFirstTargets = {
  ui: {
    sourceDir: 'packages/ui/src',
    entryCss: 'packages/ui/src/tailwind.css',
    expectedImports: ['./styles/tokens.css', './styles/base.css'],
  },
  'ui-enterprise-tailwind': {
    sourceDir: 'packages/ui-enterprise/src',
    entryCss: 'packages/ui-enterprise/src/tailwind.css',
    expectedImports: ['../styles/enterprise-components.css'],
  },
  'ai-elements-tailwind': {
    sourceDir: 'packages/ai-elements/src',
    entryCss: 'packages/ai-elements/src/tailwind.css',
    expectedImports: ['./styles/ai-components.css'],
  },
  'surface-tailwind': {
    sourceDir: 'packages/surface/src',
    entryCss: 'packages/surface/src/tailwind.css',
    expectedImports: ['./styles.css'],
  },
  'dock-tailwind': {
    sourceDir: 'packages/dock/src',
    entryCss: 'packages/dock/src/tailwind.css',
    expectedImports: [],
  },
  'editor-tailwind': {
    sourceDir: 'packages/editor/src',
    entryCss: 'packages/editor/src/tailwind.css',
    expectedImports: ['./styles/editor.css'],
  },
  'flow-tailwind': {
    sourceDir: 'packages/flow/src',
    entryCss: 'packages/flow/src/tailwind.css',
    expectedImports: ['./flow.css'],
  },
  'charts-tailwind': {
    sourceDir: 'packages/charts/src',
    entryCss: 'packages/charts/src/tailwind.css',
    expectedImports: ['./layerchart/svadmin-layerchart.css'],
  },
  example: {
    sourceDir: 'example/src',
    entryCss: 'example/src/app.css',
    expectedImports: [
      '@svadmin/ui/tailwind.css',
      '@svadmin/ui-enterprise/tailwind.css',
      '@svadmin/ai-elements/tailwind.css',
      '@svadmin/surface/tailwind.css',
      '@svadmin/dock/tailwind.css',
      '../../packages/editor/src/components',
      '../../packages/flow/src/components',
      '../../packages/charts/src/components',
      '../../packages/charts/src/echarts',
      '../../packages/charts/src/layerchart',
    ],
    forbiddenImports: [
      '@svadmin/ui-enterprise/enterprise.css',
      '@svadmin/ai-elements/ai.css',
    ],
    forbiddenSourceImports: [
      '@svadmin/ui-enterprise/enterprise.css',
      '@svadmin/ai-elements/ai.css',
    ],
  },
};

for (const name of process.argv.slice(2)) {
  if (Object.hasOwn(staticTargets, name)) {
    const [source, stylesheet] = staticTargets[name].map((path) => resolve(root, path));
    const classes = new Set();
    const css = postcss.parse(readFileSync(stylesheet, 'utf8'));
    css.walkAtRules((rule) =>
      assert.ok(
        !['theme', 'source', 'apply', 'tailwind', 'utility'].includes(rule.name),
        `${name}: compiler directive @${rule.name}`,
      ),
    );
    css.walkRules((rule) => {
      selectorParser((ast) => ast.walkClasses((node) => classes.add(node.value))).processSync(rule.selector);
    });
    const missing = new Set();
    for (const file of readdirSync(source, { recursive: true })) {
      if (!file.endsWith('.svelte')) continue;
      for (const [alias] of readFileSync(resolve(source, file), 'utf8').matchAll(/svadmin-u-[a-f0-9]{12}/gu)) {
        if (!classes.has(alias)) missing.add(alias);
      }
    }
    assert.deepEqual([...missing], [], `${name}: missing native compatibility selectors`);
    console.info(`[native-styles] ${name}: ${classes.size} selectors; component aliases covered`);
    continue;
  }

  assert.ok(Object.hasOwn(tailwindCssFirstTargets, name), `Unknown stylesheet target: ${name}`);
  const target = tailwindCssFirstTargets[name];
  const source = resolve(root, target.sourceDir);
  const entryText = readFileSync(resolve(root, target.entryCss), 'utf8');
  for (const expectedImport of target.expectedImports) {
    assert.ok(
      entryText.includes(expectedImport),
      `${name}: expected ${target.entryCss} to reference ${expectedImport}`,
    );
  }
  for (const forbiddenImport of target.forbiddenImports ?? []) {
    assert.ok(
      !entryText.includes(forbiddenImport),
      `${name}: expected ${target.entryCss} not to reference ${forbiddenImport}`,
    );
  }
  const staleAliases = [];
  const forbiddenSourceHits = [];
  for (const file of readdirSync(source, { recursive: true })) {
    if (!file.endsWith('.svelte') && !file.endsWith('.ts')) continue;
    const content = readFileSync(resolve(source, file), 'utf8');
    for (const [alias] of content.matchAll(/svadmin-u-[a-f0-9]{12}/gu)) {
      staleAliases.push(`${file}:${alias}`);
    }
    for (const forbiddenSourceImport of target.forbiddenSourceImports ?? []) {
      if (content.includes(forbiddenSourceImport)) {
        forbiddenSourceHits.push(`${file}:${forbiddenSourceImport}`);
      }
    }
  }
  assert.deepEqual(staleAliases, [], `${name}: retired svadmin-u-* utility aliases found`);
  assert.deepEqual(forbiddenSourceHits, [], `${name}: legacy stylesheet imports found in source`);
  console.info(`[tailwind-v4-styles] ${name}: zero legacy utility hashes; CSS-first entry verified`);
}
