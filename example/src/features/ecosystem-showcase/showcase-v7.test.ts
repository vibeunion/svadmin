import { Type } from 'typebox';
import { describe, expect, it } from 'bun:test';
import { buildInteractiveComponentDocPayload } from '@svadmin/ui/doc-catalog';
import { SUPPORTED_COMPONENT_LOCALES, getBuiltinLocalePack, resolveLocaleDirection } from '@svadmin/ui/locales';
import { buildScopedThemeStyle, deriveThemeTokens, oklchToHex } from '@svadmin/ui/theme-algorithm';
import { createSurfaceParamController, type SurfaceCatalog, type SurfacePolicy } from '@svadmin/surface';
import { buildCompactSurfaceOpenUIMessages, buildSurfaceOpenUIMessages, parseReactiveOpenUISurface } from '@svadmin/surface/openui';

describe('Ecosystem V7 Showcase integration pipeline', () => {
  it('resolves doc-catalog AI context cards, 16-locale RTL + zh-TW packs, and scoped OKLCH styles', () => {
    const buttonDoc = buildInteractiveComponentDocPayload('Button');
    expect(buttonDoc?.aiContextPrompt).toContain('### SVAdmin Component Context: Button');
    expect(SUPPORTED_COMPONENT_LOCALES).toHaveLength(16);
    expect(resolveLocaleDirection('ar-EG')).toBe('rtl');
    expect(getBuiltinLocalePack('zh-TW')?.messages['common.confirm']).toBe('確認');

    const scoped = deriveThemeTokens(
      { colorPrimary: oklchToHex({ l: 0.68, c: 0.15, h: 232 }) },
      { algorithms: ['dark', 'compact'] },
    );
    const inlineCss = buildScopedThemeStyle(scoped);
    expect(inlineCss).toContain('--svadmin-density:compact');
    expect(inlineCss).toContain('--primary:');
  });

  it('compresses OpenUI system prompt and drives zero-LLM $param reactive widget visibility', () => {
    const catalog: SurfaceCatalog = {
      version: 'v1',
      widgets: [
        {
          type: 'kpi-card',
          dataKind: 'items',
          propsSchema: Type.Object({ title: Type.String() }, { additionalProperties: false }),
        },
        {
          type: 'note-banner',
          dataKind: 'none',
          propsSchema: Type.Object({ text: Type.String() }, { additionalProperties: false }),
        },
      ],
    };
    const policy: SurfacePolicy = {
      resources: {
        orders: { readFields: ['id', 'status'], filterFields: ['status'] },
      },
    };

    const full = buildSurfaceOpenUIMessages('Orders', catalog, policy);
    const compact = buildCompactSurfaceOpenUIMessages('Orders', catalog, policy);
    expect(compact[0].content.length).toBeLessThan((full[0]?.content.length ?? 0) * 0.7);

    const parsed = parseReactiveOpenUISurface(
      [
        'root = Surface("ops", "Ops", [src], [w1, w2], "md")',
        '$status = Param("enum", "active", "Status", ["active", "closed"])',
        'src = Source({"id":"orders","type":"resource-list","resource":"orders","pageSize":10})',
        'bf = BindFilter("orders", "status", "eq", "$status")',
        'vw = VisibleWhen("w2", "$status", "eq", "closed")',
        'w1 = KpiCard("w1", "Active KPI", "orders", 6)',
        'w2 = NoteBanner("w2", "Closed Archive", 6)',
      ].join('\n'),
      { catalog, policy },
    );

    const ctrl = createSurfaceParamController({
      baseSpec: parsed.spec,
      bindings: parsed.paramBindings,
      catalog,
      policy,
    });
    expect(ctrl.setParam('status', 'closed').ok).toBe(true);
    const spec = ctrl.getSpec();
    expect(spec.dataSources[0]).toMatchObject({
      filters: [{ field: 'status', operator: 'eq', value: 'closed' }],
    });
  });
});
