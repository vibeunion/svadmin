import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Type } from 'typebox';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createChartsSurfaceCatalog } from './charts.js';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_DESIGN_A11Y_PERF_STDLIB_FUNCTIONS,
  bundleBudgetPctOpenUI,
  computeA11yContrastSummary,
  computeAgentHandoffSummary,
  computeCssBundleBudgetSummary,
  computeDesignTokenAuditSummary,
  contrastRatioOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  groupRangeOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  remToPxOpenUI,
  styleZeroScoreOpenUI,
  tokenCoveragePctOpenUI,
  wcagComplianceGradeOpenUI,
  zScoreOutliersOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import { createSvarSurfaceCatalog } from './svar-catalog.js';
import type { SurfacePolicy } from './types.js';
import { createInteractiveSurfaceDefinitions } from './workflows/catalog.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-38 Lane 2: 115 Rich / 127 Total OpenUI Design-Token, A11y, Bundle & Handoff Widgets & 173-Function Zero-Eval Stdlib', () => {
  it('enforces zero-<style>, zero raw palettes, and zero hardcoded #hex/rgb on DesignA11yBundleHandoffSurfaceWidget and compileSurfaceToSvelte output', () => {
    const widgetSrc = readFileSync(
      resolve(SRC_DIR, 'components/DesignA11yBundleHandoffSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSrc.split('\n').length).toBeLessThanOrEqual(800);
    expect(widgetSrc).not.toContain('<style');
    expect(widgetSrc).not.toMatch(RAW_PALETTE_RE);
    expect(widgetSrc).not.toMatch(HEX_OR_RGB_RE);

    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(119);
    const svarChartsCatalog = createSvarSurfaceCatalog(
      createChartsSurfaceCatalog(createRichSurfaceCatalog()),
    );
    expect(svarChartsCatalog.widgets.length).toBeGreaterThanOrEqual(130);
    const fullInteractiveDefs = createInteractiveSurfaceDefinitions(
      [
        {
          id: 'tokens.audit',
          version: 'v1',
          label: 'Audit Design Tokens',
          approval: 'confirm',
          inputSchema: Type.Object(
            { packageName: Type.String({ minLength: 1, maxLength: 64 }) },
            { additionalProperties: false },
          ),
        },
      ],
      svarChartsCatalog,
    );
    expect(fullInteractiveDefs.widgets.length).toBeGreaterThanOrEqual(131);

    const compiled = compileSurfaceToSvelte(
      {
        schemaVersion: 'surface/v1',
        catalogVersion: richDefs.version,
        surfaceId: 'h38_design_a11y_handoff_cockpit',
        title: 'Design System, A11y, Bundle & Handoff Cockpit',
        layout: { type: 'grid', columns: 12, gap: 'md' },
        dataSources: [],
        widgets: [
          {
            id: 'tok_card',
            type: 'design-token-audit-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Token Compliance',
              packages: [
                {
                  id: 'p1',
                  packageName: '@svadmin/ui',
                  totalComponents: 720,
                  zeroStyleComponents: 719,
                  hardcodedLiterals: 0,
                  legacyVarCount: 0,
                  status: 'compliant',
                },
              ],
            },
          },
          {
            id: 'a11y_tbl',
            type: 'a11y-contrast-matrix-table',
            placement: { columnSpan: 6 },
            props: {
              title: 'Contrast Matrix',
              pairs: [
                {
                  id: 'c1',
                  pairName: 'Foreground / Background',
                  foregroundToken: '--foreground',
                  backgroundToken: '--background',
                  contrastRatio: 15.2,
                  apcaLc: 94,
                  requiredRatio: 4.5,
                  status: 'aaa',
                },
              ],
            },
          },
          {
            id: 'bud_card',
            type: 'css-bundle-budget-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'CSS Budgets',
              bundles: [
                {
                  id: 'b1',
                  entryName: '@svadmin/ui/tailwind.css',
                  rawKb: 140,
                  brotliKb: 22,
                  budgetKb: 35,
                  unlayeredRules: 0,
                  status: 'within-budget',
                },
              ],
            },
          },
          {
            id: 'hop_card',
            type: 'agent-handoff-topology-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Agent Handoffs',
              handoffs: [
                {
                  id: 'h1',
                  fromAgent: 'planner',
                  toAgent: 'executor',
                  protocol: 'a2a',
                  transferredTokens: 2400,
                  redactedKeys: 1,
                  latencyMs: 120,
                  status: 'completed',
                },
              ],
            },
          },
        ],
      },
      { componentName: 'DesignA11yHandoffCockpit' },
    );

    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('data-surface-widget="design-token-audit-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="a11y-contrast-matrix-table"');
    expect(compiled.svelteCode).toContain('data-surface-widget="css-bundle-budget-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="agent-handoff-topology-card"');
  });

  it('computes deterministic summaries and renders all 4 interactive Horizon-38 OpenUI widgets with $param / actionParam events and IM channels', async () => {
    expect(
      computeDesignTokenAuditSummary([
        { id: 'u1', packageName: '@svadmin/ui', totalComponents: 100, zeroStyleComponents: 99, hardcodedLiterals: 0, legacyVarCount: 0, status: 'compliant' },
        { id: 'u2', packageName: '@svadmin/lite', totalComponents: 100, zeroStyleComponents: 50, hardcodedLiterals: 4, legacyVarCount: 2, status: 'violation' },
      ]),
    ).toEqual({
      totalPackages: 2,
      compliantCount: 1,
      violationCount: 1,
      totalComponents: 200,
      totalZeroStyleComponents: 149,
      zeroStyleCoveragePercent: 74.5,
      totalHardcodedLiterals: 4,
      totalLegacyVars: 2,
    });

    expect(
      computeA11yContrastSummary([
        { id: 'c1', pairName: 'Body', foregroundToken: '--foreground', backgroundToken: '--background', contrastRatio: 15, apcaLc: 95, requiredRatio: 4.5, status: 'aaa' },
        { id: 'c2', pairName: 'Muted', foregroundToken: '--muted-foreground', backgroundToken: '--card', contrastRatio: 5.1, apcaLc: 60, requiredRatio: 4.5, status: 'aa' },
      ]),
    ).toEqual({
      totalPairs: 2,
      aaaCount: 1,
      aaCount: 1,
      failCount: 0,
      passRatePercent: 100,
      minContrastRatio: 5.1,
    });

    expect(
      computeCssBundleBudgetSummary([
        { id: 'b1', entryName: 'ui', rawKb: 100, brotliKb: 20, budgetKb: 40, unlayeredRules: 0, status: 'within-budget' },
        { id: 'b2', entryName: 'ent', rawKb: 200, brotliKb: 30, budgetKb: 60, unlayeredRules: 0, status: 'within-budget' },
      ]),
    ).toEqual({
      totalBundles: 2,
      withinBudgetCount: 2,
      overBudgetCount: 0,
      totalBrotliKb: 50,
      totalBudgetKb: 100,
      totalUnlayeredRules: 0,
      budgetUtilizationPercent: 50,
    });

    expect(
      computeAgentHandoffSummary([
        { id: 'h1', fromAgent: 'a', toAgent: 'b', protocol: 'a2a', transferredTokens: 1000, redactedKeys: 2, latencyMs: 80, status: 'completed' },
        { id: 'h2', fromAgent: 'b', toAgent: 'c', protocol: 'mcp', transferredTokens: 500, redactedKeys: 1, latencyMs: 240, status: 'gated' },
      ]),
    ).toEqual({
      totalHandoffs: 2,
      completedCount: 1,
      gatedCount: 1,
      rejectedCount: 0,
      totalTransferredTokens: 1500,
      totalRedactedKeys: 3,
      maxLatencyMs: 240,
    });

    for (const wt of [
      'design-token-audit-card',
      'a11y-contrast-matrix-table',
      'css-bundle-budget-card',
      'agent-handoff-topology-card',
    ]) {
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === wt)).toBe(true);
    }

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedPkg = ""',
      '$tokenAction = ""',
      '$selectedPair = ""',
      '$selectedHop = ""',
      'tok = DesignTokenAuditCard("tok1", {"title":"Token Audit","param":"$selectedPkg","actionLabel":"Audit","actionParam":"$tokenAction","packages":[{"id":"pkg-ui","packageName":"@svadmin/ui","totalComponents":720,"zeroStyleComponents":719,"hardcodedLiterals":0,"legacyVarCount":0,"status":"compliant"}]})',
      'con = A11yContrastMatrixTable("con1", {"title":"Contrast Matrix","param":"$selectedPair","pairs":[{"id":"pair-body","pairName":"Body Text","foregroundToken":"--foreground","backgroundToken":"--background","contrastRatio":15.2,"apcaLc":94,"requiredRatio":4.5,"status":"aaa"}]})',
      'bud = CssBundleBudgetCard("bud1", {"title":"Bundle Budgets","actionLabel":"Recheck","actionParam":"$tokenAction","bundles":[{"id":"bun-ui","entryName":"@svadmin/ui/tailwind.css","rawKb":140,"brotliKb":22,"budgetKb":35,"unlayeredRules":0,"status":"within-budget"}]})',
      'hop = AgentHandoffTopologyCard("hop1", {"title":"Agent Handoffs","param":"$selectedHop","handoffs":[{"id":"hop-1","fromAgent":"planner","toAgent":"verifier","protocol":"a2a","transferredTokens":1800,"redactedKeys":2,"latencyMs":110,"status":"completed"}]})',
      'Stack("h38_live", [tok, con, bud, hop], "Horizon 38 Surface", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(view.getByTestId('surface-token-audit-row-tok1-pkg-ui'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ selectedPkg: 'pkg-ui' }));

    await fireEvent.click(view.getByTestId('surface-token-audit-action-tok1'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ tokenAction: 'run_token_audit' }));

    await fireEvent.click(view.getByTestId('surface-contrast-row-con1-pair-body'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ selectedPair: 'pair-body' }));

    await fireEvent.click(view.getByTestId('surface-bundle-action-bud1'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ tokenAction: 'recheck_css_budgets' }));

    await fireEvent.click(view.getByTestId('surface-handoff-row-hop1-hop-1'));
    expect(onParamChange).toHaveBeenLastCalledWith(expect.objectContaining({ selectedHop: 'hop-1' }));

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord)).toContain('@svadmin/ui');
    expect(telegram.text).toContain('Body Text');
    expect(whatsapp.interactive.body.text).toContain('planner');
  });

  it('registers all 173 built-in extended zero-eval stdlib functions and evaluates Horizon-38 functions safely', () => {
    expect(BUILTIN_DESIGN_A11Y_PERF_STDLIB_FUNCTIONS.length).toBe(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(181);

    const guide = generateOpenUIAgentGuide();
    for (const token of [
      'DesignTokenAuditCard',
      'A11yContrastMatrixTable',
      'CssBundleBudgetCard',
      'AgentHandoffTopologyCard',
      '@ContrastRatio',
      '@WcagComplianceGrade',
      '@TokenCoveragePct',
      '@BundleBudgetPct',
      '@StyleZeroScore',
      '@RemToPx',
      '@GroupRange',
      '@ZScoreOutliers',
    ]) {
      expect(guide.markdown).toContain(token);
    }

    expect(contrastRatioOpenUI(1, 0)).toBe(21);
    expect(wcagComplianceGradeOpenUI(7.5)).toBe('AAA');
    expect(wcagComplianceGradeOpenUI(5.0)).toBe('AA');
    expect(wcagComplianceGradeOpenUI(3.2, true)).toBe('AA');
    expect(wcagComplianceGradeOpenUI(3.2, false)).toBe('FAIL');
    expect(tokenCoveragePctOpenUI(719, 720)).toBe(99.9);
    expect(bundleBudgetPctOpenUI(22, 40)).toBe(55);
    expect(styleZeroScoreOpenUI(98, 100, 1)).toBe(96);
    expect(remToPxOpenUI(1.5)).toBe(24);
    expect(zScoreOutliersOpenUI([10, 10, 10, 10, 10, 10, 10, 10, 10, 100], 2)).toBe(1);

    const rows = [
      { team: 'ui', latency: 10 },
      { team: 'ui', latency: 45 },
      { team: 'core', latency: 5 },
      { team: '__proto__', latency: 99 },
    ];
    expect(groupRangeOpenUI(rows, 'team', 'latency')).toEqual({ ui: 35, core: 0 });
    expect(groupRangeOpenUI(rows, '__proto__', 'latency')).toEqual({});

    const ctx = { data: { rows, series: [10, 10, 10, 10, 10, 10, 10, 10, 10, 100] }, params: {} };
    expect(evaluateOpenUIComputed('@ContrastRatio', [1, 0], ctx)).toBe(21);
    expect(evaluateOpenUIComputed('@WcagComplianceGrade', [7.2], ctx)).toBe('AAA');
    expect(evaluateOpenUIComputed('@TokenCoveragePct', [9, 10], ctx)).toBe(90);
    expect(evaluateOpenUIComputed('@BundleBudgetPct', [15, 30], ctx)).toBe(50);
    expect(evaluateOpenUIComputed('@StyleZeroScore', [100, 100, 0], ctx)).toBe(100);
    expect(evaluateOpenUIComputed('@RemToPx', [2, 16], ctx)).toBe(32);
    expect(evaluateOpenUIComputed('@GroupRange', ['rows', 'team', 'latency'], ctx)).toEqual({ ui: 35, core: 0 });
    expect(evaluateOpenUIComputed('@ZScoreOutliers', ['series', 2], ctx)).toBe(1);
  });
});
