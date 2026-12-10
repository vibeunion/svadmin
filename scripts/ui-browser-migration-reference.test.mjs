import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import postcss from 'postcss';
import {
  bodyStyleMigration,
  componentClassAdditions,
  disabledButtonContracts,
  radiusAliasOverrides,
  createMigrationReference,
  lightTokenMigration,
  hostNormalizationSelector,
  visualContractAdditions,
  visualContractDisabledSelector,
  stripeDarkTokenMigration,
  stripeLightTokenMigration,
  tableSizeMigration,
} from './ui-browser-migration-reference.mjs';
import {
  collapsibleSummaryMigration,
  collapsibleSummarySelector,
  productDarkTokenMigration,
  productLightTokenMigration,
  productComponentSizeMigration,
  surfaceCardMigration,
} from './ui-browser-product-migration.mjs';

const baseline = readFileSync(new URL('../packages/ui/test/style-baselines/components.css', import.meta.url), 'utf8');

test('reference changes only explicitly approved token, body, table and component declarations', () => {
  assert.equal(Object.keys(lightTokenMigration).length, 11);
  assert.equal(Object.keys(stripeLightTokenMigration).length, 5);
  assert.equal(Object.keys(stripeDarkTokenMigration).length, 7);
  assert.equal(Object.keys(productLightTokenMigration).length, 38);
  assert.equal(Object.keys(productDarkTokenMigration).length, 38);
  assert.equal(Object.keys(bodyStyleMigration).length, 2);
  assert.deepEqual(componentClassAdditions, {
    '.svadmin-skeleton.rounded-md': {
      'border-radius': 'var(--radius-md)',
      background: 'var(--svadmin-fill-2, var(--muted))',
    },
    '[data-bordered="true"] .svadmin-table th, [data-bordered="true"] .svadmin-table td': {
      'border-inline-end': '1px solid var(--border)',
    },
    '[data-bordered="true"] .svadmin-table th:last-child, [data-bordered="true"] .svadmin-table td:last-child': {
      'border-inline-end': '0',
    },
    '[data-slot="skeleton"], .svadmin-skeleton': {
      background: 'var(--svadmin-fill-2, var(--muted))',
    },
    '.svadmin-skeleton[class~="rounded-[var(--radius-sm)]"]': {
      'border-radius': 'var(--radius-sm)',
    },
  });
  assert.deepEqual(tableSizeMigration, {
    '.svadmin-table-head': {
      height: ['2.25rem', '2.5rem'],
      background: [null, 'var(--muted)'],
      color: ['var(--foreground)', 'var(--foreground)'],
      'font-size': [null, '14px'],
      padding: ['0.5rem', '9px 16px'],
      'line-height': [null, '1.5715'],
    },
    '.svadmin-table-cell': {
      height: [null, '2.5rem'], background: [null, 'var(--card)'], 'font-size': [null, '14px'],
      padding: ['0.5rem', '9px 16px'], 'line-height': [null, '1.5715'],
    },
  });
  const reference = postcss.parse(createMigrationReference(baseline));
  const addedProperties = new Set([
    ...Object.keys(visualContractAdditions.light),
    ...Object.keys(visualContractAdditions.dark),
  ]);
  for (const property of addedProperties) {
    reference.walkDecls(property, (declaration) => declaration.remove());
  }
  reference.walkRules(visualContractDisabledSelector, (rule) => rule.remove());
  reference.walkRules(hostNormalizationSelector, (rule) => rule.remove());
  for (const selector of Object.keys(componentClassAdditions)) {
    reference.walkRules(selector, (rule) => rule.remove());
  }
  for (const [selector] of disabledButtonContracts) reference.walkRules(selector, (rule) => rule.remove());
  for (const [property, value] of Object.entries(radiusAliasOverrides)) {
    reference.walkDecls(property, (declaration) => {
      if (declaration.parent?.selector === ':root, .svadmin-theme' && declaration.value === value) {
        const rule = declaration.parent;
        declaration.remove();
        if (rule.nodes.length === 0) rule.remove();
      }
    });
  }
  assert.equal(visualContractAdditions.light['--primary-3'], '#94BFFF');
  assert.equal(visualContractAdditions.dark['--primary-3'], '#0E32A6');
  const migrations = [
    { selector: ':root', values: lightTokenMigration },
    { selector: ':root', values: stripeLightTokenMigration },
    { selector: '.dark', values: stripeDarkTokenMigration },
    { selector: ':root', values: productLightTokenMigration },
    { selector: '.dark', values: productDarkTokenMigration },
    { selector: 'body', values: bodyStyleMigration },
  ].reverse();
  for (const { selector, values } of migrations) {
    for (const [property, [before, after]] of Object.entries(values)) {
      let changed = 0;
      reference.walkDecls(property, declaration => {
        const rule = declaration.parent;
        const parent = rule?.parent;
        const isBase = parent?.name === 'layer' && parent.params === 'base';
        const isTarget = rule?.selector === selector && (selector === 'body'
          ? parent?.type === 'root'
          : parent?.type === 'atrule' && isBase);
        if (isTarget) {
          assert.equal(declaration.value, after);
          declaration.value = before;
          changed++;
        }
      });
      assert.equal(changed, 1);
    }
  }
  for (const [selector, values] of Object.entries(productComponentSizeMigration)) {
    reference.walkRules(selector, rule => {
      if (rule.parent?.name !== 'layer' || rule.parent.params !== 'components') return;
      for (const [property, [before, after]] of Object.entries(values)) {
        const matches = rule.nodes.filter(node => node.type === 'decl' && node.prop === property);
        assert.equal(matches.length, 1);
        assert.equal(matches[0].value, after);
        if (before === null) matches[0].remove();
        else matches[0].value = before;
      }
    });
  }
  reference.walkRules(collapsibleSummarySelector, (rule) => {
    if (rule.parent?.type !== 'root') return;
    for (const [property, [before, after]] of Object.entries(collapsibleSummaryMigration)) {
      const matches = rule.nodes.filter((node) => node.type === 'decl' && node.prop === property);
      assert.equal(matches.length, 1);
      assert.equal(matches[0].value, after);
      matches[0].value = before;
    }
  });
  for (const [selector, values] of Object.entries(tableSizeMigration)) {
    reference.walkRules(selector, rule => {
      if (rule.parent?.name !== 'layer' || rule.parent.params !== 'components') return;
      for (const [property, [before, after]] of Object.entries(values)) {
        const matches = rule.nodes.filter(node => node.type === 'decl' && node.prop === property);
        assert.equal(matches.length, 1);
        assert.equal(matches[0].value, after);
        if (before === null) matches[0].remove();
        else matches[0].value = before;
      }
    });
  }
  reference.walkRules('[data-slot="card"]', rule => {
    if (rule.parent?.type !== 'root') return;
    for (const [property, [before, after]] of Object.entries(surfaceCardMigration)) {
      const matches = rule.nodes.filter((node) => node.type === 'decl' && node.prop === property);
      assert.equal(matches.length, 1);
      assert.equal(matches[0].value, after);
      matches[0].value = before;
    }
  });
  assert.equal(reference.toString(), baseline);
});

test('missing, duplicate, changed, or important historical bindings fail closed', () => {
  const declaration = '--background: oklch(0.982 0.003 264);';
  for (const replacement of ['', `${declaration} ${declaration}`,
    '--background: red;', '--background: oklch(0.982 0.003 264) !important;']) {
    assert.throws(() => createMigrationReference(baseline.replace(declaration, replacement)));
  }
});

test('comment and conditional declarations cannot replace the real root binding', () => {
  const declaration = '--background: oklch(0.982 0.003 264);';
  const missing = baseline.replace(declaration, `/* ${declaration} */`);
  assert.throws(() => createMigrationReference(missing));
  assert.throws(() => createMigrationReference(`${missing}\n@media (width: 0px) { @layer base { :root { ${declaration} } } }`));
});

test('body font migration fails closed when its historical binding drifts', () => {
  const declaration = `font-family: ${bodyStyleMigration['font-family'][0]};`;
  for (const replacement of ['', `${declaration} ${declaration}`, 'font-family: Inter;', `${declaration} !important;`]) {
    assert.throws(() => createMigrationReference(baseline.replace(declaration, replacement)));
  }
});

test('table migrations reject missing, duplicated, conditional or changed historical rules', () => {
  for (const selector of Object.keys(tableSizeMigration)) {
    for (const mutation of ['missing', 'duplicate', 'conditional', 'height', 'font-size']) {
      const root = postcss.parse(baseline);
      const rules = [];
      root.walkRules(selector, rule => {
        if (rule.parent?.name !== 'layer' || rule.parent.params !== 'components') return;
        rules.push(rule);
      });
      for (const rule of rules) {
        if (mutation === 'missing') rule.remove();
        if (mutation === 'duplicate') rule.parent.append(rule.clone());
        if (mutation === 'conditional') {
          const conditional = postcss.atRule({ name: 'media', params: '(width: 0px)' });
          rule.replaceWith(conditional);
          conditional.append(rule);
        }
        if (mutation === 'height' || mutation === 'font-size') {
          rule.append({ prop: mutation, value: '99px' });
        }
      }
      assert.throws(() => createMigrationReference(root.toString()), `${selector}: ${mutation}`);
    }
  }
});
