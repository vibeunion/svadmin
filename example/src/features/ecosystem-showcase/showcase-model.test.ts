import { describe, expect, test } from 'bun:test';
import { defaultSurfaceDefinitions } from '@svadmin/surface/workflows';
import { formatGridRangeAsTsv } from '@svadmin/ui/virtual-window';
import { resolveSemanticAnatomy, mergeSemanticClassNamesConfig } from '@svadmin/ui/semantic-anatomy';
import { createResources } from '../../resources';
import {
  SEMANTIC_THEME_PRESETS,
  buildSemanticPresetConfig,
  createInitialShowcaseParams,
  createWideTelemetryGrid,
  deriveShowcaseSurfacePolicy,
  evaluateShowcaseSurface,
  getShowcaseBaseDsl,
  loadRemoteSkuPage,
} from './showcase-model';

describe('ecosystem-showcase interactive lab pipeline', () => {
  const resources = createResources('en');

  test('resolves reactive $params filters/sorts locally, applies line-level DSL patches, and isolates single broken widgets', async () => {
    const policy = await deriveShowcaseSurfacePolicy(resources);
    expect(Object.keys(policy.resources).sort()).toEqual(['products', 'sales_orders', 'warehouses']);

    // 1. Default reactive $params evaluation + intent slicing token savings
    const initialParams = createInitialShowcaseParams();
    const baseEval = evaluateShowcaseSurface({
      dsl: getShowcaseBaseDsl(false),
      catalog: defaultSurfaceDefinitions,
      policy,
      paramValues: {
        ...initialParams,
        orderStatus: 'shipped',
        maxStock: 50,
        productKeyword: 'Chair',
        sortField: 'price',
        sortOrder: 'desc',
        pageSize: 4,
      },
    });
    expect(baseEval.errorMessage).toBe('');
    expect(baseEval.droppedWidgets).toHaveLength(0);
    expect(baseEval.promptSavingsPct).toBeGreaterThan(0);

    const productsSource = baseEval.spec?.dataSources.find((s) => s.id === 'products');
    const ordersSource = baseEval.spec?.dataSources.find((s) => s.id === 'orders');
    expect(productsSource).toMatchObject({
      type: 'resource-list',
      pageSize: 4,
      sorters: [{ field: 'price', order: 'desc' }],
      filters: [
        { field: 'stock', operator: 'lte', value: 50 },
        { field: 'name', operator: 'contains', value: 'Chair' },
      ],
    });
    expect(ordersSource).toMatchObject({
      type: 'resource-list',
      pageSize: 4,
      filters: [{ field: 'status', operator: 'eq', value: 'shipped' }],
    });

    // 2. Line-level incremental patch adds warehouses source + KPI widget without full regeneration
    const patchedEval = evaluateShowcaseSurface({
      dsl: getShowcaseBaseDsl(false),
      catalog: defaultSurfaceDefinitions,
      policy,
      paramValues: initialParams,
      applyPatch: true,
    });
    expect(patchedEval.errorMessage).toBe('');
    expect(patchedEval.spec?.dataSources.some((s) => s.id === 'warehouses')).toBe(true);
    expect(patchedEval.spec?.widgets.some((w) => w.id === 'kpi-warehouses')).toBe(true);

    // 3. Single hallucinated widget is isolated into droppedWidgets while valid widgets render
    const isolatedEval = evaluateShowcaseSurface({
      dsl: getShowcaseBaseDsl(true),
      catalog: defaultSurfaceDefinitions,
      policy,
      paramValues: initialParams,
    });
    expect(isolatedEval.errorMessage).toBe('');
    expect(isolatedEval.droppedWidgets).toHaveLength(1);
    expect(isolatedEval.droppedWidgets[0]?.ref).toBe('brokenSpark');
    expect(isolatedEval.spec?.widgets.length).toBe(5);
  });

  test('generates 2,000 × 64 ultra-wide telemetry grid with pinned edges and formats TSV cell ranges', () => {
    const grid = createWideTelemetryGrid(2000, 60);
    expect(grid.columns).toHaveLength(64);
    expect(grid.rows).toHaveLength(2000);
    expect(grid.columns[0]?.fixed).toBe('left');
    expect(grid.columns[1]?.fixed).toBe('left');
    expect(grid.columns[62]?.fixed).toBe('right');
    expect(grid.columns[63]?.fixed).toBe('right');

    const tsv = formatGridRangeAsTsv(
      grid.rows,
      grid.columns.map((c) => c.key),
      {
        anchor: { rowIndex: 0, colIndex: 0 },
        focus: { rowIndex: 1, colIndex: 2 },
      },
    );
    expect(tsv.split('\n')).toHaveLength(2);
    expect(tsv).toContain('NODE-0001\tgateway-edge\t');
  });

  test('merges nested semantic slot presets and paginates remote SKU batches cleanly', () => {
    for (const preset of SEMANTIC_THEME_PRESETS) {
      const cfg = buildSemanticPresetConfig(preset.id);
      const merged = mergeSemanticClassNamesConfig(cfg.parentClassNames, cfg.childClassNames);
      const dangerAnatomy = resolveSemanticAnatomy({
        component: 'Button',
        props: { variant: 'destructive', disabled: true },
        configClassNames: merged,
        configStyles: cfg.parentStyles,
      });
      expect(dangerAnatomy.classes.root.length).toBeGreaterThan(0);
    }

    const page0 = loadRemoteSkuPage(0, 20, 45);
    expect(page0.items).toHaveLength(20);
    expect(page0.hasMore).toBe(true);

    const page2 = loadRemoteSkuPage(2, 20, 45);
    expect(page2.items).toHaveLength(5);
    expect(page2.hasMore).toBe(false);
  });
});
