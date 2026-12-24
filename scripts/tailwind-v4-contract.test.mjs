import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { verifyStyleBoundary } from './check-style-boundary.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(new URL('../packages/ui/package.json', import.meta.url));
const postcss = require('postcss');

test('@svadmin/ui, @svadmin/ui-enterprise, @svadmin/ai-elements, and @svadmin/surface publish CSS-first tailwind.css entries without retired static shims', () => {
  const distEntryPath = resolve(root, 'packages/ui/dist/tailwind.css');
  assert.equal(existsSync(distEntryPath), true, 'packages/ui/dist/tailwind.css must exist');
  const distEntry = readFileSync(distEntryPath, 'utf8');

  assert.match(distEntry, /@layer theme, base, components, utilities;/u);
  assert.match(distEntry, /@custom-variant dark/u);
  assert.match(distEntry, /@source "\.\/components";/u);
  assert.match(distEntry, /@source "\.\/recipes\.js";/u);
  assert.match(distEntry, /@theme inline/u);
  assert.doesNotMatch(distEntry, /--color-\*:\s*initial/u);

  for (const extraEntry of [
    'packages/ui-enterprise/src/tailwind.css',
    ...(existsSync(resolve(root, 'packages/ui-enterprise/dist/tailwind.css'))
      ? ['packages/ui-enterprise/dist/tailwind.css']
      : []),
    'packages/dock/src/tailwind.css',
    ...(existsSync(resolve(root, 'packages/dock/dist/tailwind.css'))
      ? ['packages/dock/dist/tailwind.css']
      : []),
    'packages/ai-elements/dist/tailwind.css',
    'packages/surface/dist/tailwind.css',
  ]) {
    const absPath = resolve(root, extraEntry);
    assert.equal(existsSync(absPath), true, `${extraEntry} must exist`);
    const content = readFileSync(absPath, 'utf8');
    assert.match(content, /@layer theme, base, components, utilities;/u);
    assert.match(content, /@custom-variant dark/u);
    assert.match(content, /@source "\.\/components";/u);
  }

  for (const retired of [
    'packages/ui/dist/app.css',
    'packages/ui/dist/app.theme.css',
    'packages/ui/src/app.css',
    'packages/ui/src/app-shell.css',
    'packages/ui/src/page-chrome.css',
    'packages/ui/src/data-panel.css',
    'packages/ui/src/class-properties.generated.ts',
    'packages/ui/src/styles/compatibility.prelude.css',
    'packages/ui/src/styles/compatibility.epilogue.css',
    'packages/ui/src/styles/tailwind.generated.css',
    'packages/ui/styles-compatibility.json',
    'example/styles/compatibility.css',
  ]) {
    assert.equal(existsSync(resolve(root, retired)), false, `${retired} must remain removed`);
  }
});

test('anatomy, enterprise, ai-elements, and surface component stylesheets keep 100% of rules inside @layer with zero @apply', () => {
  const anatomyModules = readdirSync(resolve(root, 'packages/ui/dist/styles/anatomy'))
    .filter((file) => file.endsWith('.css'))
    .sort()
    .map((file) => `packages/ui/dist/styles/anatomy/${file}`);
  assert.equal(anatomyModules.length, 7, 'packages/ui/dist/styles/anatomy must contain 7 domain CSS modules');

  for (const relPath of [
    'packages/ui/dist/styles/anatomy.css',
    ...anatomyModules,
    'packages/ui-enterprise/styles/enterprise-components.css',
    'packages/ai-elements/dist/styles/ai-components.css',
    'packages/surface/dist/styles.css',
  ]) {
    const css = readFileSync(resolve(root, relPath), 'utf8');
    const lines = css.split('\n').length;
    assert.ok(lines <= 1600, `${relPath} exceeds modular CSS ceiling (${lines} lines > 1600)`);
    const ast = postcss.parse(css);
    const unlayeredSelectors = [];
    const illegalAtRules = [];

    ast.each((node) => {
      if (node.type === 'rule') {
        unlayeredSelectors.push(node.selector);
      } else if (
        node.type === 'atrule' &&
        !['layer', 'keyframes'].includes(node.name) &&
        !(
          relPath === 'packages/ui/dist/styles/anatomy.css' &&
          node.name === 'import' &&
          /^["']\.\/anatomy\/[a-z-]+\.css["']$/u.test(node.params.trim())
        )
      ) {
        illegalAtRules.push(`@${node.name} ${node.params}`);
      }
    });

    ast.walkAtRules((rule) => {
      if (['apply', 'theme', 'source', 'tailwind', 'utility'].includes(rule.name)) {
        illegalAtRules.push(`@${rule.name}`);
      }
    });

    assert.deepEqual(unlayeredSelectors, [], `${relPath} must not contain unlayered rules`);
    assert.deepEqual(illegalAtRules, [], `${relPath} must not contain illegal top-level/compiler at-rules`);
  }
});

test('monorepo style boundary passes across ui, ai-elements, and surface packages', () => {
  verifyStyleBoundary({ packages: ['ui', 'ai-elements', 'surface'] });
});
