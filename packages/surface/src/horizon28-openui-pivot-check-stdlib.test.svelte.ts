import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_FINANCE_FUZZY_STDLIB_FUNCTIONS,
  computePivotCrossTabSummary,
  computeSlaCountdownState,
  editDistanceOpenUIStrings,
  evaluateOpenUIComputed,
  formatSlaOpenUIMinutes,
  fuzzyRatioOpenUIStrings,
  generateOpenUIAgentGuide,
  histogramOpenUISeries,
  npvOpenUICashflows,
  openuiChatSurfaceCatalog,
  paretoOpenUIRows,
  parseOpenUIArbitraryProgram,
  pmtOpenUIAmortization,
  rankByOpenUIRows,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import type { SurfacePolicy } from './types.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };
const RAW_PALETTE_RE =
  /\b(?:emerald|amber|orange|slate|zinc|gray|red|green|blue|yellow)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

function collectSvelteFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...collectSvelteFiles(full));
    } else if (entry.endsWith('.svelte')) {
      out.push(full);
    }
  }
  return out;
}

afterEach(() => {
  cleanup();
});

describe('Horizon-28 Lane 2: 100% Zero-<style> @svadmin/surface Closure, CheckCard/Pivot/Cascader/SLA Widgets & Finance/Fuzzy Stdlib', () => {
  it('enforces 100% package-wide zero <style> blocks across all 48 @svadmin/surface Svelte components and zero raw palettes on new widgets', () => {
    const allSurfaceSvelte = collectSvelteFiles(currentDir);
    expect(allSurfaceSvelte.length).toBeGreaterThanOrEqual(48);
    for (const filePath of allSurfaceSvelte) {
      expect(readFileSync(filePath, 'utf8'), filePath).not.toContain('<style');
    }

    for (const rel of [
      './components/SurfaceRenderer.svelte',
      './components/PivotCheckCascaderSlaSurfaceWidget.svelte',
    ]) {
      const src = readFileSync(join(currentDir, rel), 'utf8');
      expect(src, rel).not.toContain('<style');
      expect(src, rel).not.toMatch(/\brgba?\(/iu);
      expect(src, rel).not.toMatch(RAW_PALETTE_RE);
    }
  });

  it('registers check-card-group, pivot-cross-tab, cascader-path-bar, and sla-countdown-card across Rich & Chat catalogs and Agent Guide', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richTypes = new Set(richDefs.widgets.map((d) => d.type));
    for (const widgetType of [
      'check-card-group',
      'pivot-cross-tab',
      'cascader-path-bar',
      'sla-countdown-card',
    ]) {
      expect(richTypes.has(widgetType)).toBe(true);
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === widgetType)).toBe(true);
    }

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('CheckCardGroup');
    expect(guide.markdown).toContain('PivotCrossTab');
    expect(guide.markdown).toContain('CascaderPathBar');
    expect(guide.markdown).toContain('SlaCountdownCard');
    expect(guide.markdown).toContain('@Npv');
    expect(guide.markdown).toContain('@Pareto');
    expect(guide.markdown).toContain('@FuzzyRatio');
    expect(guide.markdown).toContain('@FormatSla');
  });

  it('parses, renders, interacts with CheckCardGroup/PivotCrossTab/CascaderPathBar/SlaCountdownCard in-canvas, and compiles to Svelte 5 & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedTier = "single-az"',
      '$pivotCell = ""',
      '$scopePath = "apac/tokyo"',
      '$escalatedId = ""',
      'cards = CheckCardGroup("cc_1", {"title":"HA Tier Plan","param":"$selectedTier","defaultValue":"single-az","options":[{"value":"single-az","title":"Single-AZ","badge":"99.9%","metric":"$180/mo"},{"value":"multi-az","title":"Multi-AZ","badge":"99.99%","metric":"$460/mo"}]})',
      'pivot = PivotCrossTab("pv_1", {"title":"ARR by Region & Tier","rowDimensionLabel":"Region","unit":"k","param":"$pivotCell","columns":["Pro","Ent"],"rows":[{"id":"apac","label":"APAC","values":[100,250]},{"id":"emea","label":"EMEA","values":[80,170]}]})',
      'casc = CascaderPathBar("cp_1", {"label":"Scope","param":"$scopePath","path":[{"key":"apac","label":"APAC"},{"key":"tokyo","label":"Tokyo"}],"childrenOptions":[{"key":"payments-ns","label":"payments-ns","count":12}]})',
      'sla = SlaCountdownCard("sl_1", {"title":"P1 Incident SLA","targetName":"INC-884","remainingMinutes":15,"budgetMinutes":60,"warningThresholdMinutes":20,"owner":"SRE","actionLabel":"Escalate","actionParam":"$escalatedId","actionValue":"INC-884"})',
      'Stack("h28_workbench_1", [cards, pivot, casc, sla], "Enterprise Operations Workbench", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const pvSummary = computePivotCrossTabSummary({
      columns: ['Pro', 'Ent'],
      rows: [
        { id: 'apac', label: 'APAC', values: [100, 250] },
        { id: 'emea', label: 'EMEA', values: [80, 170] },
      ],
    });
    expect(pvSummary.columnTotals).toEqual([180, 420]);
    expect(pvSummary.grandTotal).toBe(600);

    const slaState = computeSlaCountdownState({
      remainingMinutes: 15,
      budgetMinutes: 60,
      warningThresholdMinutes: 20,
    });
    expect(slaState).toEqual({
      status: 'warning',
      consumedPercent: 75,
      formattedRemaining: '15m',
    });

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(view.getByTestId('surface-check-card-cc_1-multi-az'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedTier: 'multi-az' }),
    );

    await fireEvent.click(view.getByTestId('surface-pivot-cell-pv_1-apac-Ent'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ pivotCell: 'apac:Ent' }));

    await fireEvent.click(view.getByTestId('surface-cascader-child-cp_1-payments-ns'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ scopePath: 'apac/tokyo/payments-ns' }),
    );

    await fireEvent.click(view.getByTestId('surface-cascader-seg-cp_1-apac'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ scopePath: 'apac' }));

    await fireEvent.click(view.getByTestId('surface-sla-action-sl_1'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ escalatedId: 'INC-884' }),
    );

    const codegen = compileSurfaceToSvelte(parsed.spec, { componentName: 'H28OpsWorkbench' });
    expect(codegen.svelteCode).toContain('HA Tier Plan');
    expect(codegen.svelteCode).toContain('ARR by Region &amp; Tier');
    expect(codegen.svelteCode).toContain('P1 Incident SLA');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord.components)).toContain('HA Tier Plan');
    expect(telegram.text).toContain('ARR by Region &amp; Tier');
    expect(whatsapp.interactive.body.text).toContain('P1 Incident SLA');
  });

  it('evaluates all 8 zero-eval Finance/Histogram/Pareto/Rank/Fuzzy stdlib functions and blocks prototype-pollution keys', () => {
    expect(BUILTIN_FINANCE_FUZZY_STDLIB_FUNCTIONS.map((f) => f.name)).toEqual([
      '@Npv',
      '@Pmt',
      '@Histogram',
      '@Pareto',
      '@RankBy',
      '@EditDistance',
      '@FuzzyRatio',
      '@FormatSla',
    ]);

    expect(npvOpenUICashflows(0.1, [-100, 110], 2)).toBe(0);
    expect(pmtOpenUIAmortization(0, 10, 1000, 2)).toBe(100);
    expect(histogramOpenUISeries([10, 20, 30, 40], 2)).toEqual([
      { min: 10, max: 25, count: 2, percent: 50 },
      { min: 25, max: 40, count: 2, percent: 50 },
    ]);

    const rows = [
      { svc: 'db', cost: 80 },
      { svc: 'cache', cost: 20 },
    ];
    expect(paretoOpenUIRows(rows, 'svc', 'cost', 0)).toEqual([
      { label: 'db', value: 80, sharePct: 80, cumulativePct: 80 },
      { label: 'cache', value: 20, sharePct: 20, cumulativePct: 100 },
    ]);
    expect(paretoOpenUIRows(rows, '__proto__', 'cost')).toEqual([]);
    expect(rankByOpenUIRows(rows, 'cost')).toEqual([
      { svc: 'db', cost: 80, rank: 1 },
      { svc: 'cache', cost: 20, rank: 2 },
    ]);
    expect(editDistanceOpenUIStrings('kitten', 'sitting')).toBe(3);
    expect(fuzzyRatioOpenUIStrings('Gateway', 'gateway')).toBe(1);
    expect(formatSlaOpenUIMinutes(135)).toBe('2h 15m');
    expect(formatSlaOpenUIMinutes(-18)).toBe('-18m overdue');

    const ctx = { data: { rows }, params: {} };
    expect(evaluateOpenUIComputed('@Npv', [0.1, [-100, 110]], ctx)).toBe(0);
    expect(evaluateOpenUIComputed('@Pmt', [0, 4, 400], ctx)).toBe(100);
    expect(evaluateOpenUIComputed('@Histogram', ['rows', 2, 'cost'], ctx)).toHaveLength(2);
    expect(evaluateOpenUIComputed('@Pareto', ['rows', 'svc', 'cost', 0], ctx)).toHaveLength(2);
    expect(evaluateOpenUIComputed('@RankBy', ['rows', 'cost', 'asc'], ctx)).toEqual([
      { svc: 'cache', cost: 20, rank: 1 },
      { svc: 'db', cost: 80, rank: 2 },
    ]);
    expect(evaluateOpenUIComputed('@EditDistance', ['abc', 'adc'], ctx)).toBe(1);
    expect(evaluateOpenUIComputed('@FuzzyRatio', ['router', 'ROUTER'], ctx)).toBe(1);
    expect(evaluateOpenUIComputed('@FormatSla', [75], ctx)).toBe('1h 15m');
  });
});
