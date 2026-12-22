import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { resolve } from 'node:path';
import { createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { SurfaceCatalog } from '@svadmin/surface';
import type * as OpenUIMod from '@svadmin/surface/openui';
import type * as PresetsMod from '../generative-workbench/workbench-openui-presets.js';

const repoRoot = resolve(import.meta.dir, '../../../..');

type RenderFn = (component: unknown, options: { props?: Record<string, unknown> }) => { body: string };
type SvelteModule = { default: unknown };

interface RichSurfaceApi {
  createRichSurfaceCatalog: () => SurfaceCatalog;
}

interface V8ModelApi {
  readonly V8_PASTE_SAMPLE_TEXT: string;
  buildV8XlsxArtifact: () => {
    readonly bytes: Uint8Array;
    readonly byteLength: number;
    readonly magicHex: string;
    readonly sheetNames: readonly string[];
    readonly mergeRanges: readonly string[];
    readonly formulas: readonly string[];
  };
  computeV8HierarchySpans: () => ReadonlyArray<{
    readonly rowIndex: number;
    readonly regionRowSpan: number;
    readonly teamRowSpan: number;
    readonly teamCovered: boolean;
  }>;
  previewV8BatchPaste: (
    rawText: string,
    selectedValues: readonly (string | number)[],
  ) => {
    readonly matchedValues: readonly (string | number)[];
    readonly addedValues: readonly (string | number)[];
    readonly unmatchedTokens: readonly string[];
    readonly nextSelected: readonly (string | number)[];
  };
  resolveV8ZonedWallClock: (timeZone: 'Asia/Shanghai' | 'America/New_York' | 'UTC') => string;
  resolveV8BusinessRangePresets: (
    timeZone: 'Asia/Shanghai' | 'America/New_York' | 'UTC',
    fiscalYearStartMonth: 1 | 4 | 7 | 10,
    locale: 'en' | 'zh',
  ) => ReadonlyArray<{ readonly label: string; readonly start: string; readonly end: string }>;
}

interface V8TestHarness {
  render: RenderFn;
  openui: typeof OpenUIMod;
  presets: typeof PresetsMod;
  v8Model: V8ModelApi;
  rich: RichSurfaceApi;
}

async function createHarness(): Promise<{ harness: V8TestHarness; vite: ViteDevServer }> {
  const vite = await createServer({
    root: repoRoot,
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true },
    plugins: [svelte()],
    resolve: {
      alias: [
        { find: /^@svadmin\/ui\/(.+)$/, replacement: `${resolve(repoRoot, 'packages/ui/src')}/$1` },
        { find: '@svadmin/ui', replacement: resolve(repoRoot, 'packages/ui/src/index.ts') },
        { find: '@svadmin/surface/openui', replacement: resolve(repoRoot, 'packages/surface/src/openui.ts') },
        { find: '@svadmin/surface/svelte', replacement: resolve(repoRoot, 'packages/surface/src/svelte.ts') },
        { find: '@svadmin/surface/rich', replacement: resolve(repoRoot, 'packages/surface/src/rich.ts') },
        { find: '@svadmin/surface', replacement: resolve(repoRoot, 'packages/surface/src/index.ts') },
      ],
    },
    ssr: {
      noExternal: [
        /^@svadmin\//,
        '@tanstack/svelte-query',
        'bits-ui',
        'runed',
        'svelte-toolbelt',
        'svelte-sonner',
        'tailwind-variants',
        '@tanstack/svelte-store',
        '@tanstack/svelte-table',
        '@tanstack/table-core',
        '@floating-ui/dom',
        'esm-env',
        '@svadmin/devtools',
        '@svadmin/devtools-contract',
        '@vibeunion/devtools-devframe',
        /^svelte(\/|$)/,
        /^@lucide\//,
      ],
    },
  });

  const { render } = (await vite.ssrLoadModule('svelte/server')) as { render: RenderFn };
  const openui = (await vite.ssrLoadModule('/packages/surface/src/openui.ts')) as typeof OpenUIMod;
  const rich = (await vite.ssrLoadModule('/packages/surface/src/rich.ts')) as RichSurfaceApi;
  const presets = (await vite.ssrLoadModule(
    '/example/src/features/generative-workbench/workbench-openui-presets.ts',
  )) as typeof PresetsMod;
  const v8Model = (await vite.ssrLoadModule(
    '/example/src/features/ecosystem-showcase/showcase-v8-model.ts',
  )) as V8ModelApi;

  return { harness: { render, openui, presets, v8Model, rich }, vite };
}

let viteServer: ViteDevServer | undefined;
let harness: V8TestHarness | undefined;

beforeAll(async () => {
  const created = await createHarness();
  viteServer = created.vite;
  harness = created.harness;
}, 120_000);

afterAll(async () => {
  if (viteServer) await viteServer.close();
}, 30_000);

function requireHarness(): V8TestHarness {
  if (!harness) throw new Error('Vite SSR harness not initialized');
  return harness;
}

function requireServer(): ViteDevServer {
  if (!viteServer) throw new Error('Vite SSR server not initialized');
  return viteServer;
}

describe('Horizon-5 V8 SSR sections and enterprise interaction pipeline', () => {
  it('renders WorkbenchOpenUIDevtoolsSection and EcosystemV8Section in pure server runtime without DOM globals', async () => {
    const runtime = requireHarness();
    const server = requireServer();
    expect(typeof globalThis.window).toBe('undefined');
    expect(typeof globalThis.document).toBe('undefined');

    const sectionMod = (await server.ssrLoadModule(
      '/example/src/features/generative-workbench/WorkbenchOpenUIDevtoolsSection.svelte',
    )) as SvelteModule;
    const devtoolsHtml = runtime.render(sectionMod.default, { props: { isZh: true } }).body;
    expect(devtoolsHtml).toContain('data-testid="openui-devtools"');
    expect(devtoolsHtml).toContain('data-testid="openui-devtools-tab-replay"');
    expect(devtoolsHtml).toContain('data-testid="openui-a2ui-projection"');
    expect(devtoolsHtml).toContain('data-testid="openui-matrix-projection"');
    expect(devtoolsHtml).toContain('data-testid="openui-computed-metrics"');

    const v8Mod = (await server.ssrLoadModule(
      '/example/src/features/ecosystem-showcase/EcosystemV8Section.svelte',
    )) as SvelteModule;
    const v8Html = runtime.render(v8Mod.default, { props: { isZh: true } }).body;
    expect(v8Html).toContain('data-testid="ecosystem-v8-section"');
    expect(v8Html).toContain('data-testid="v8-xlsx-magic"');
    expect(v8Html).toContain('PKZIP 0x50 0x4B 0x03 0x04');
    expect(v8Html).toContain('data-testid="v8-richselect-card"');
    expect(v8Html).toContain('data-testid="v8-timezone-card"');
    expect(v8Html).toContain('data-testid="v8-business-presets"');

    expect(typeof globalThis.window).toBe('undefined');
    expect(typeof globalThis.document).toBe('undefined');
  });

  it('evaluates preset computed expressions, compiles .svelte, strips prompts and projects A2UI/Matrix channels', () => {
    const runtime = requireHarness();
    const { openui, presets, rich } = runtime;
    const presetList = presets.WORKBENCH_OPENUI_PRESETS;
    expect(presetList.length).toBeGreaterThanOrEqual(3);

    const opsPreset = presetList.find((preset) => preset.id === 'ops_console');
    const autofixPreset = presetList.find((preset) => preset.id === 'autofix_diff');
    const channelPreset = presetList.find((preset) => preset.id === 'channel_projection');
    expect(opsPreset).toBeDefined();
    expect(autofixPreset).toBeDefined();
    expect(channelPreset).toBeDefined();
    if (!opsPreset || !autofixPreset || !channelPreset) return;

    const catalog = rich.createRichSurfaceCatalog();
    const policy = presets.WORKBENCH_OPENUI_POLICY;

    // 端侧 @Filter/@Sum/@Avg/@Round/@Count 求值（无 eval、零 LLM 往返）
    const orders = presets.WORKBENCH_OPENUI_DATASETS['orders'] ?? [];
    const context = { data: { orders }, params: { status: 'active' } };
    const filteredExpr = openui.createOpenUIComputedCall('@Filter', ['orders', 'status', 'eq', '$status']);
    expect(openui.evaluateOpenUIValue(openui.createOpenUIComputedCall('@Count', [filteredExpr]), context)).toBe(2);
    expect(
      openui.evaluateOpenUIValue(openui.createOpenUIComputedCall('@Sum', [filteredExpr, 'amount']), context),
    ).toBeCloseTo(2470.5, 4);
    expect(
      openui.evaluateOpenUIValue(
        openui.createOpenUIComputedCall('@Round', [
          openui.createOpenUIComputedCall('@Avg', [filteredExpr, 'amount']),
          2,
        ]),
        context,
      ),
    ).toBeCloseTo(1235.25, 4);

    // 一键编译 .svelte 与注册表块
    const svelteArtifact = openui.compileOpenUIProgramToSvelte(opsPreset.program, { catalog, policy });
    expect(svelteArtifact.fileName).toBe('OpsConsoleSurface.svelte');
    expect(svelteArtifact.svelteCode).toContain('<PageContainer');
    expect(svelteArtifact.svelteCode).toContain('useList');

    // 语法瑕疵程序可被清洗修复
    const sanitized = openui.sanitizeOpenUIProgramLines(autofixPreset.program, { catalog });
    expect(sanitized.issues.length).toBeGreaterThan(0);
    const repairedArtifact = openui.compileOpenUIProgramToSvelte(sanitized.program, { catalog, policy });
    expect(repairedArtifact.svelteCode).toContain('<PageContainer title="Order Fulfillment Console">');

    // 条件裁剪提示词省流
    const fullPrompt = openui.generateConditionalOpenUIPrompt(catalog, policy, {
      includeReactiveParams: true,
      includeComputedFunctions: true,
      includeControlledActions: true,
    });
    const scopedPrompt = openui.generateConditionalOpenUIPrompt(catalog, policy, {
      allowedWidgetTypes: ['metric', 'surface-form'],
      includeReactiveParams: true,
      includeComputedFunctions: true,
      includeControlledActions: true,
      editMode: 'delta',
    });
    expect(scopedPrompt.length).toBeLessThan(fullPrompt.length);
    expect(scopedPrompt).toContain('Delta Edit Mode:');

    // A2UI v0.9 与 Matrix App Card v1 双通道投影
    const a2uiMessages = openui.projectOpenUIToA2UIMessages(channelPreset.program, { catalog, policy });
    expect(a2uiMessages.length).toBeGreaterThanOrEqual(3);
    expect(a2uiMessages[0]).toMatchObject({
      version: '0.9',
      type: 'createSurface',
      surfaceId: 'ops_channel',
    });
    expect(a2uiMessages[1]?.type).toBe('updateComponents');

    const matrixCard = openui.projectOpenUIToMatrixAppCard(channelPreset.program, { catalog, policy });
    expect(matrixCard.msgtype).toBe('com.xigu.app.card');
    expect(matrixCard.version).toBe('1.0');
    expect(matrixCard.metrics).toHaveLength(1);
    expect(matrixCard.metrics[0]?.id).toBe('m_total');
    expect(
      matrixCard.actions.some((action) => action.kind === 'mutation' && action.resource === 'orders'),
    ).toBe(true);
  }, 120_000);

  it('builds multi-sheet .xlsx bytes with hierarchical autoRowSpan, batch paste tokens and timezone presets', () => {
    const runtime = requireHarness();
    const model = runtime.v8Model;

    const artifact = model.buildV8XlsxArtifact();
    expect(artifact.magicHex).toBe('0x50 0x4B 0x03 0x04');
    expect(artifact.bytes[0]).toBe(0x50);
    expect(artifact.bytes[1]).toBe(0x4b);
    expect(artifact.byteLength).toBeGreaterThan(1000);
    expect(artifact.sheetNames).toEqual(['Revenue Ledger', 'Region Notes']);
    expect(artifact.formulas.some((formula) => formula.startsWith('SUM('))).toBe(true);
    expect(artifact.formulas.some((formula) => formula.startsWith('AVERAGE('))).toBe(true);
    expect(artifact.mergeRanges).toContain('A2:A4');
    expect(artifact.mergeRanges).toContain('B2:B3');
    expect(artifact.mergeRanges).not.toContain('B2:B4');

    const spans = model.computeV8HierarchySpans();
    expect(spans[0]).toMatchObject({ rowIndex: 0, regionRowSpan: 3, teamRowSpan: 2, teamCovered: false });
    expect(spans[1]).toMatchObject({ rowIndex: 1, regionRowSpan: 0, teamRowSpan: 0, teamCovered: true });
    expect(spans[2]?.regionRowSpan).toBe(0);
    expect(spans[3]).toMatchObject({ rowIndex: 3, regionRowSpan: 1, teamRowSpan: 1, teamCovered: false });

    const paste = model.previewV8BatchPaste(model.V8_PASTE_SAMPLE_TEXT, []);
    expect(paste.matchedValues).toEqual(['sg-core', 'tyo-edge', 'sg-core']);
    expect(paste.addedValues).toEqual(['custom-branch']);
    expect(paste.unmatchedTokens).toEqual([]);
    expect(paste.nextSelected).toEqual(['sg-core', 'tyo-edge', 'custom-branch']);

    expect(model.resolveV8ZonedWallClock('Asia/Shanghai')).toBe('2026-05-20T16:00:00+08:00');
    expect(model.resolveV8ZonedWallClock('America/New_York')).toBe('2026-05-20T04:00:00-04:00');
    expect(model.resolveV8ZonedWallClock('UTC')).toBe('2026-05-20T08:00:00+00:00');

    const aprilPresets = model.resolveV8BusinessRangePresets('Asia/Shanghai', 4, 'en');
    const fqtd = aprilPresets.find((preset) => preset.label.includes('FQ1'));
    expect(fqtd).toBeDefined();
    expect(fqtd?.start).toBe('2026-04-01');
    expect(fqtd?.end).toBe('2026-05-20');

    const januaryPresets = model.resolveV8BusinessRangePresets('UTC', 1, 'en');
    expect(januaryPresets.some((preset) => preset.label.includes('Q2'))).toBe(true);
  }, 60_000);
});
