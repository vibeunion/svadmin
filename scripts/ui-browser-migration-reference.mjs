import assert from 'node:assert/strict';
import postcss from 'postcss';
import {
  collapsibleSummaryMigration,
  collapsibleSummarySelector,
  productComponentSizeMigration,
  productDarkTokenMigration,
  productLightTokenMigration,
  surfaceCardMigration,
} from './ui-browser-product-migration.mjs';

// 独立记录历史基线到升级后目标的累计差异；禁止从候选 CSS 或计算样式生成期望。
export const lightTokenMigration = Object.freeze({
  '--background': ['oklch(0.982 0.003 264)', 'oklch(0.985 0.001 264)'],
  '--secondary': ['oklch(0.965 0.004 264)', 'oklch(0.95 0.006 264)'],
  '--muted': ['oklch(0.96 0.004 264)', 'oklch(0.935 0.006 264)'],
  '--border': ['oklch(0.914 0.006 264)', 'oklch(0.925 0.003 264)'],
  '--input': ['oklch(0.88 0.008 264)', 'oklch(0.84 0.01 264)'],
  '--sidebar': ['oklch(0.995 0.001 264)', 'oklch(1 0 0)'],
  '--sidebar-border': ['oklch(0.914 0.006 264)', 'var(--border)'],
  '--svadmin-shadow-control': [
    '0 1px 2px rgb(15 23 42 / 0.05), 0 0 0 1px rgb(15 23 42 / 0.025)',
    '0 1px 2px rgb(15 23 42 / 0.04)',
  ],
  '--svadmin-shadow-surface': [
    '0 1px 2px rgb(15 23 42 / 0.035), 0 1px 3px rgb(15 23 42 / 0.025)',
    '0 1px 2px rgb(15 23 42 / 0.035)',
  ],
  '--svadmin-shadow-surface-hover': [
    '0 2px 5px rgb(15 23 42 / 0.055), 0 1px 2px rgb(15 23 42 / 0.035)',
    '0 2px 5px rgb(15 23 42 / 0.06)',
  ],
  '--svadmin-shadow-overlay': [
    '0 18px 48px rgb(15 23 42 / 0.14), 0 4px 12px rgb(15 23 42 / 0.08)',
    '0 20px 52px rgb(15 23 42 / 0.18), 0 6px 16px rgb(15 23 42 / 0.1)',
  ],
});
for (const values of Object.values(lightTokenMigration)) Object.freeze(values);

// Stripe's default preset is a separate, auditable migration from the earlier
// neutral token cleanup above. Keep the historical baseline intact and record
// every changed root binding explicitly.
export const stripeLightTokenMigration = Object.freeze({
  '--primary': ['oklch(0.558 0.22 278)', 'oklch(0.54 0.24 293)'],
  '--ring': ['oklch(0.558 0.22 278)', 'oklch(0.54 0.24 293)'],
  '--chart-1': ['oklch(0.558 0.22 278)', 'oklch(0.54 0.24 293)'],
  '--sidebar-primary': ['oklch(0.558 0.22 278)', 'oklch(0.54 0.24 293)'],
  '--sidebar-ring': ['oklch(0.558 0.22 278)', 'oklch(0.54 0.24 293)'],
});

export const stripeDarkTokenMigration = Object.freeze({
  '--primary': ['oklch(0.68 0.18 278)', 'oklch(0.72 0.19 293)'],
  '--primary-foreground': ['oklch(0.15 0.03 278)', 'oklch(0.16 0.02 270)'],
  '--ring': ['oklch(0.68 0.18 278)', 'oklch(0.72 0.19 293)'],
  '--chart-1': ['oklch(0.68 0.18 278)', 'oklch(0.72 0.19 293)'],
  '--sidebar-primary': ['oklch(0.68 0.18 278)', 'oklch(0.72 0.19 293)'],
  '--sidebar-primary-foreground': ['oklch(0.15 0.03 278)', 'oklch(0.16 0.02 270)'],
  '--sidebar-ring': ['oklch(0.68 0.18 278)', 'oklch(0.72 0.19 293)'],
});

export const bodyStyleMigration = Object.freeze({
  'font-family': [
    "'Inter', ui-sans-serif, system-ui, sans-serif",
    'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
  ],
  // PR #828 的正文行高；独立写明目标，历史样式表没有这个变量。
  'line-height': ['1.5', '1.5715'],
});

export const visualContractDisabledSelector = ':is([data-slot="button"], .svadmin-button):is([data-variant="default"], .svadmin-button--default):is(:disabled, [aria-disabled="true"], [data-disabled]), :is([data-svadmin-button], .svadmin-button):is([data-variant="default"], .svadmin-button--default):is(:disabled, [aria-disabled="true"], [data-disabled])';

export const hostNormalizationSelector = '[data-slot="input"][aria-invalid="true"]';

export const hostNormalizationDeclarations = Object.freeze({
  'border-color': 'transparent',
  'background-color': 'var(--danger-light-1, #FFECE8)',
  'box-shadow': 'none',
});

export const visualContractAdditions = Object.freeze({
  light: Object.freeze({ '--primary-3': '#94BFFF', '--svadmin-fill-2': '#F2F3F5' }),
  dark: Object.freeze({
    '--primary-3': '#0E32A6',
    '--svadmin-fill-2': 'rgb(255 255 255 / 8%)',
    // 历史样式表没有 danger-light-1；暗色无效态填充需要在参考里显式补上。
    '--danger-light-1': 'rgb(247 105 101 / 20%)',
    '--svadmin-primary-disabled-fg': 'color-mix(in srgb, var(--primary-foreground) 50%, transparent)',
  }),
  disabled: Object.freeze({
    'pointer-events': 'none',
    opacity: '1',
    background: 'var(--primary-3)',
    color: 'var(--primary-foreground)',
    'border-color': 'transparent',
  }),
});

// 已合并的尺寸基线；常量独立于候选 CSS，null 表示历史规则没有该声明。
export const tableSizeMigration = Object.freeze({
  '.svadmin-table-head': Object.freeze({
    height: Object.freeze(['2.25rem', '2.5rem']),
    background: Object.freeze([null, 'var(--muted)']),
    color: Object.freeze(['var(--foreground)', 'var(--foreground)']),
    'font-size': Object.freeze([null, '14px']),
    padding: Object.freeze(['0.5rem', '9px 16px']),
    'line-height': Object.freeze([null, '1.5715']),
  }),
  '.svadmin-table-cell': Object.freeze({
    height: Object.freeze([null, '2.5rem']),
    // 组件令牌迁移后，数据单元格使用卡片表面而不是透明背景。
    background: Object.freeze([null, 'var(--card)']),
    'font-size': Object.freeze([null, '14px']),
    padding: Object.freeze(['0.5rem', '9px 16px']),
    'line-height': Object.freeze([null, '1.5715']),
  }),
});

// #922 added the default rounded-md class to Skeleton. The published utility
// layer resolves that class against the product radius (4px), so the default
// skeleton radius is 2px even though the historical component rule was 6px.
export const componentClassAdditions = Object.freeze({
  '.svadmin-skeleton.rounded-md': Object.freeze({
    'border-radius': 'var(--radius-md)',
    background: 'var(--svadmin-fill-2, var(--muted))',
  }),
  '[data-slot="skeleton"], .svadmin-skeleton': Object.freeze({
    background: 'var(--svadmin-fill-2, var(--muted))',
  }),
  '.svadmin-skeleton[class~="rounded-[var(--radius-sm)]"]': Object.freeze({
    'border-radius': 'var(--radius-sm)',
  }),
  // 现行表格在 data-bordered 时给单元格右侧 1px 分隔；历史样式表没有这条规则。
  '[data-bordered="true"] .svadmin-table th, [data-bordered="true"] .svadmin-table td': Object.freeze({
    'border-inline-end': '1px solid var(--border)',
  }),
  '[data-bordered="true"] .svadmin-table th:last-child, [data-bordered="true"] .svadmin-table td:last-child': Object.freeze({
    'border-inline-end': '0',
  }),
});


export const disabledButtonContracts = Object.freeze([
  [':is([data-slot="button"], .svadmin-button):is(:disabled, [aria-disabled="true"], [data-disabled]), :is([data-svadmin-button], .svadmin-button):is(:disabled, [aria-disabled="true"], [data-disabled])', Object.freeze({
    background: 'var(--svadmin-fill-2, var(--muted))',
    color: 'var(--svadmin-text-4)',
    'border-color': 'var(--border)',
    opacity: '1',
    'pointer-events': 'none',
  })],
  [':is([data-slot="button"], .svadmin-button):is([data-variant="default"], .svadmin-button--default):is(:disabled, [aria-disabled="true"], [data-disabled]), :is([data-svadmin-button], .svadmin-button):is([data-variant="default"], .svadmin-button--default):is(:disabled, [aria-disabled="true"], [data-disabled])', Object.freeze({
    background: 'var(--primary-3, var(--svadmin-fill-2))',
    color: 'var(--svadmin-primary-disabled-fg, var(--primary-foreground))',
    'border-color': 'transparent',
  })],
]);

export const radiusAliasOverrides = Object.freeze({
  '--radius-sm': 'max(2px, calc(var(--radius) - 2px))',
  '--radius-md': 'var(--radius)',
  '--radius-lg': 'calc(var(--radius) + 2px)',
  '--border-radius-small': '2px',
});

for (const migration of [stripeLightTokenMigration, stripeDarkTokenMigration, bodyStyleMigration]) {
  for (const values of Object.values(migration)) Object.freeze(values);
}

function replaceDeclarations(root, selector, migrations, isBaseToken) {
  for (const [property, [before, after]] of Object.entries(migrations)) {
    const matches = [];
    root.walkDecls(property, declaration => {
      const rule = declaration.parent;
      if (rule?.type !== 'rule' || rule.selector !== selector || !isBaseToken(rule)) return;
      matches.push(declaration);
    });
    assert.equal(matches.length, 1, `${selector} ${property}: expected one historical declaration`);
    assert.equal(matches[0].value, before, `${selector} ${property}: historical token drift`);
    assert.equal(Boolean(matches[0].important), false, `${selector} ${property}: unexpected priority`);
    matches[0].value = after;
  }
}

function isBaseToken(rule) {
  const layer = rule.parent;
  return layer?.type === 'atrule' && layer.name === 'layer' && layer.params === 'base' && layer.parent?.type === 'root';
}

function isRootRule(rule) {
  return rule.parent?.type === 'root';
}

function migrateComponentDeclarations(root, migrations) {
  for (const [selector, declarations] of Object.entries(migrations)) {
    const rules = [];
    root.walkRules(selector, rule => {
      const layer = rule.parent;
      if (layer?.type === 'atrule' && layer.name === 'layer'
        && layer.params === 'components' && layer.parent?.type === 'root') rules.push(rule);
    });
    assert.equal(rules.length, 1, `${selector}: expected one historical component rule`);
    const rule = rules[0];
    for (const [property, [before, after]] of Object.entries(declarations)) {
      const matches = rule.nodes.filter(node => node.type === 'decl' && node.prop === property);
      assert.equal(matches.length, before === null ? 0 : 1, `${selector} ${property}: historical declaration drift`);
      if (before === null) {
        rule.append({ prop: property, value: after });
      } else {
        assert.equal(matches[0].value, before, `${selector} ${property}: historical value drift`);
        assert.equal(Boolean(matches[0].important), false, `${selector} ${property}: unexpected priority`);
        matches[0].value = after;
      }
    }
  }
}

export function createMigrationReference(baselineCss) {
  const root = postcss.parse(baselineCss);
  replaceDeclarations(root, ':root', lightTokenMigration, isBaseToken);
  replaceDeclarations(root, ':root', stripeLightTokenMigration, isBaseToken);
  replaceDeclarations(root, '.dark', stripeDarkTokenMigration, isBaseToken);
  replaceDeclarations(root, ':root', productLightTokenMigration, isBaseToken);
  replaceDeclarations(root, '.dark', productDarkTokenMigration, isBaseToken);
  replaceDeclarations(root, 'body', bodyStyleMigration, isRootRule);
  migrateComponentDeclarations(root, tableSizeMigration);
  migrateComponentDeclarations(root, productComponentSizeMigration);
  migrateRootDeclarations(root, collapsibleSummarySelector, collapsibleSummaryMigration);
  migrateRootDeclarations(root, '[data-slot="card"]', surfaceCardMigration);
  appendVisualContract(root);
  appendHostNormalization(root);
  appendComponentClassAdditions(root);
  appendDisabledButtonContracts(root);
  appendRadiusAliases(root);
  return root.toString();
}

function migrateRootDeclarations(root, selector, declarations) {
  const rules = [];
  root.walkRules(selector, (rule) => {
    if (rule.parent?.type === 'root') rules.push(rule);
  });
  assert.equal(rules.length, 1, 'collapsible summary: expected one root rule');
  const rule = rules[0];
  for (const [property, [before, after]] of Object.entries(declarations)) {
    const matches = rule.nodes.filter((node) => node.type === 'decl' && node.prop === property);
    assert.equal(matches.length, 1, `collapsible summary ${property}: historical declaration drift`);
    assert.equal(matches[0].value, before, `collapsible summary ${property}: historical value drift`);
    assert.equal(Boolean(matches[0].important), false, `collapsible summary ${property}: unexpected priority`);
    matches[0].value = after;
  }
}

function appendHostNormalization(root) {
  const rule = postcss.rule({ selector: hostNormalizationSelector });
  for (const [prop, value] of Object.entries(hostNormalizationDeclarations)) rule.append({ prop, value });
  root.append(rule);
}

function appendComponentClassAdditions(root) {
  for (const [selector, declarations] of Object.entries(componentClassAdditions)) {
    let found = 0;
    root.walkRules(selector, () => { found += 1; });
    assert.equal(found, 0, `${selector}: unexpected historical rule`);
    const rule = postcss.rule({ selector });
    for (const [prop, value] of Object.entries(declarations)) rule.append({ prop, value });
    root.append(rule);
  }
}



function appendDisabledButtonContracts(root) {
  for (const [selector, declarations] of disabledButtonContracts) {
    const rule = postcss.rule({ selector });
    for (const [prop, value] of Object.entries(declarations)) rule.append({ prop, value });
    root.append(rule);
  }
}

function appendRadiusAliases(root) {
  const rule = postcss.rule({ selector: ':root, .svadmin-theme' });
  for (const [prop, value] of Object.entries(radiusAliasOverrides)) rule.append({ prop, value });
  root.append(rule);
}

function appendToken(root, selector, prop, value) {
  let found = 0;
  root.walkRules(selector, (rule) => {
    if (!isBaseToken(rule)) return;
    rule.append({ prop, value });
    found += 1;
  });
  assert.equal(found, 1, `${selector} ${prop}: expected one base rule for the visual-contract addition`);
}

function appendVisualContract(root) {
  for (const [prop, value] of Object.entries(visualContractAdditions.light)) appendToken(root, ':root', prop, value);
  for (const [prop, value] of Object.entries(visualContractAdditions.dark)) appendToken(root, '.dark', prop, value);
  let layer;
  root.walkRules((rule) => {
    if (rule.parent?.type === 'atrule' && rule.parent.name === 'layer' && rule.parent.params === 'components'
      && rule.selector.includes(':disabled') && rule.selector.includes('svadmin-button')) {
      layer = rule.parent;
    }
  });
  assert.ok(layer, 'historical button disabled rule is missing');
  const rule = postcss.rule({ selector: visualContractDisabledSelector });
  for (const [prop, value] of Object.entries(visualContractAdditions.disabled)) rule.append({ prop, value });
  layer.append(rule);
}
