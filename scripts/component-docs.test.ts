import { expect, test } from 'bun:test';
import { componentDocsDrift, generateComponentDocs, generateStarlightCatalog } from './component-docs';

test('generated component docs include props, states, and a svelte snippet', () => {
  const document = generateComponentDocs();
  expect(document).toContain('## PagePattern');
  expect(document).toContain('| Prop | Kind | Required | Default | Values | Description |');
  expect(document).toContain('| State | Component |');
  expect(document).toContain('```svelte');
  expect(document).toContain('svadmin/design-v1');
  expect(document).toContain('ready, loading, empty, filtered-empty, error, forbidden');
});

test('committed component docs and bilingual Starlight catalogs match the registry', () => {
  expect(componentDocsDrift(undefined, { includeStarlightCatalogs: true })).toEqual([]);
});

test('generated bilingual Starlight catalogs include V6 props and multi-package barrel exports', () => {
  const enCatalog = generateStarlightCatalog('en');
  const zhCatalog = generateStarlightCatalog('zh-CN');
  expect(enCatalog).toContain('title: Component API Catalog');
  expect(enCatalog).toContain('| `confirmDirtyDiff` | `ConfirmDirtyDiffProp` |');
  expect(enCatalog).toContain('`FormDirtyDiffModal`');
  expect(enCatalog).toContain('`OKLCH_QUICK_SEEDS`');
  expect(enCatalog).toContain('### @svadmin/ai-elements');
  expect(enCatalog).toContain('`AgentHandoffCard`');
  expect(enCatalog).toContain('`KnowledgeIngestionCard`');
  expect(enCatalog).toContain('### @svadmin/surface/svelte');
  expect(enCatalog).toContain('`SurfaceRenderer`');
  expect(enCatalog).toContain('### @svadmin/editor');
  expect(enCatalog).toContain('### @svadmin/flow');
  expect(enCatalog).toContain('### @svadmin/dock');
  expect(enCatalog).toContain('`ProFormOtp`');
  expect(enCatalog).toContain('`TableDropdown`');
  expect(zhCatalog).toContain('title: 组件 API 全量索引');
  expect(zhCatalog).toContain('| `confirmDirtyDiff` | `ConfirmDirtyDiffProp` |');
  expect(zhCatalog).toContain('### @svadmin/ai-elements');
});
