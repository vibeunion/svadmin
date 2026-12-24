import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_MATH_TEXT_STDLIB_FUNCTIONS,
  cagrOpenUIValue,
  computeQuotaUsageSummary,
  computeTraceWaterfallSpans,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  initialsOpenUIText,
  jaccardOpenUISets,
  maskMiddleOpenUIText,
  normalizeOpenUIValue,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  queryStringOpenUIRecord,
  scoreDecisionMatrixOptions,
  weightedAvgOpenUIRows,
  zipObjectOpenUIArrays,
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

afterEach(() => {
  cleanup();
});

describe('Horizon-26 Lane 2: Pure-Tailwind FinOps/Trace/Decision OpenUI Widgets & Math/Text Stdlib', () => {
  it('enforces zero <style> blocks, zero hardcoded colors/rgba(), and zero raw Tailwind color palettes on FinOpsTraceSurfaceWidget', () => {
    const src = readFileSync(
      join(currentDir, './components/FinOpsTraceSurfaceWidget.svelte'),
      'utf8',
    );
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(src).not.toMatch(/\brgba?\(/iu);
    expect(src).not.toMatch(RAW_PALETTE_RE);
  });

  it('registers quota-usage-card, trace-span-waterfall, decision-matrix-card, and date-preset-bar across Rich & Chat catalogs and Agent Guide', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richTypes = new Set(richDefs.widgets.map((d) => d.type));
    for (const widgetType of [
      'quota-usage-card',
      'trace-span-waterfall',
      'decision-matrix-card',
      'date-preset-bar',
    ]) {
      expect(richTypes.has(widgetType)).toBe(true);
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === widgetType)).toBe(true);
    }

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('QuotaUsageCard');
    expect(guide.markdown).toContain('TraceSpanWaterfall');
    expect(guide.markdown).toContain('DecisionMatrixCard');
    expect(guide.markdown).toContain('DatePresetBar');
    expect(guide.markdown).toContain('@WeightedAvg');
    expect(guide.markdown).toContain('@Cagr');
    expect(guide.markdown).toContain('@MaskMiddle');
    expect(guide.markdown).toContain('@QueryString');
  });

  it('parses, renders, interacts with QuotaUsageCard/TraceSpanWaterfall/DecisionMatrixCard/DatePresetBar in-canvas, and compiles to Svelte 5 & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$window = "24h"',
      '$quotaInspect = ""',
      '$activeSpan = ""',
      '$chosenPlan = ""',
      'presets = DatePresetBar("dp_1", {"label":"Telemetry Window","param":"$window","defaultValue":"24h","timezone":"UTC+8","presets":[{"label":"1h","value":"1h","granularity":"1m"},{"label":"24h","value":"24h","granularity":"15m"},{"label":"7d","value":"7d","granularity":"1h"}]})',
      'quota = QuotaUsageCard("qu_1", {"title":"Tenant FinOps Quotas","tenant":"acme-enterprise","plan":"Enterprise","resetWindow":"6d left","actionLabel":"Request Cap Upgrade","actionParam":"$quotaInspect","actionValue":"acme-enterprise","items":[{"id":"tok","label":"Monthly Tokens","used":94,"limit":100,"unit":"M"},{"id":"rpm","label":"Gateway RPM","used":3100,"limit":5000,"unit":"req/m"}]})',
      'trace = TraceSpanWaterfall("tw_1", {"title":"RAG Completion Trace","traceId":"tr_77c1","param":"$activeSpan","spans":[{"id":"sp_gw","name":"POST /v1/chat","service":"gateway","startMs":0,"durationMs":320,"depth":0,"status":"ok"},{"id":"sp_rag","name":"vector.hybrid_search","service":"pgvector","startMs":20,"durationMs":95,"depth":1,"status":"ok"},{"id":"sp_tool","name":"mcp.billing.fetch","service":"billing-mcp","startMs":130,"durationMs":160,"depth":1,"status":"error"}]})',
      'matrix = DecisionMatrixCard("dm_1", {"title":"Inference Routing Strategy","subtitle":"Weighted latency vs cost tradeoff","param":"$chosenPlan","criteria":[{"key":"latency","label":"Latency","weight":0.6},{"key":"cost","label":"Cost","weight":0.4}],"options":[{"id":"edge_cache","label":"Semantic Edge Cache","scores":{"latency":95,"cost":85}},{"id":"direct_frontier","label":"Direct Frontier Model","scores":{"latency":70,"cost":55}}]})',
      'Stack("finops_obs_1", [presets, quota, trace, matrix], "FinOps & Trace Workbench", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const quotaSummary = computeQuotaUsageSummary({
      items: [
        { id: 'tok', label: 'Monthly Tokens', used: 94, limit: 100, unit: 'M' },
        { id: 'rpm', label: 'Gateway RPM', used: 3100, limit: 5000, unit: 'req/m' },
      ],
    });
    expect(quotaSummary.overallStatus).toBe('critical');
    expect(quotaSummary.peakPercent).toBe(94);

    const traceResult = computeTraceWaterfallSpans({
      spans: [
        { id: 'sp_gw', name: 'POST /v1/chat', startMs: 0, durationMs: 320, status: 'ok' },
        { id: 'sp_tool', name: 'mcp.billing.fetch', startMs: 130, durationMs: 160, status: 'error' },
      ],
    });
    expect(traceResult.totalDurationMs).toBe(320);
    expect(traceResult.errorCount).toBe(1);

    const ranked = scoreDecisionMatrixOptions({
      criteria: [
        { key: 'latency', label: 'Latency', weight: 0.6 },
        { key: 'cost', label: 'Cost', weight: 0.4 },
      ],
      options: [
        { id: 'edge_cache', label: 'Semantic Edge Cache', scores: { latency: 95, cost: 85 } },
        { id: 'direct_frontier', label: 'Direct Frontier Model', scores: { latency: 70, cost: 55 } },
      ],
    });
    expect(ranked[0]?.id).toBe('edge_cache');
    expect(ranked[0]?.weightedScore).toBe(91);

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(view.getByTestId('surface-date-preset-dp_1-7d'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ window: '7d' }));

    await fireEvent.click(view.getByTestId('surface-quota-action-qu_1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ quotaInspect: 'acme-enterprise' }),
    );

    await fireEvent.click(view.getByTestId('surface-trace-span-tw_1-sp_tool'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ activeSpan: 'sp_tool' }));

    await fireEvent.click(view.getByTestId('surface-decision-option-dm_1-direct_frontier'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ chosenPlan: 'direct_frontier' }),
    );

    const codegen = compileSurfaceToSvelte(parsed.spec, { componentName: 'FinOpsTraceWorkbench' });
    expect(codegen.svelteCode).toContain('Tenant FinOps Quotas');
    expect(codegen.svelteCode).toContain('RAG Completion Trace');
    expect(codegen.svelteCode).toContain('Inference Routing Strategy');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord.components)).toContain('Tenant FinOps Quotas');
    expect(telegram.text).toContain('RAG Completion Trace');
    expect(whatsapp.interactive.body.text).toContain('Inference Routing Strategy');
  });

  it('evaluates all 8 zero-eval Math/Text stdlib functions and blocks prototype-pollution keys', () => {
    expect(BUILTIN_MATH_TEXT_STDLIB_FUNCTIONS.map((f) => f.name)).toEqual([
      '@WeightedAvg',
      '@Normalize',
      '@Cagr',
      '@Jaccard',
      '@ZipObject',
      '@Initials',
      '@MaskMiddle',
      '@QueryString',
    ]);

    const rows = [
      { name: 'Latency', score: 90, weight: 0.6 },
      { name: 'Cost', score: 75, weight: 0.4 },
    ];
    expect(weightedAvgOpenUIRows(rows, 'score', 'weight', 1)).toBe(84);
    expect(weightedAvgOpenUIRows(rows, '__proto__', 'weight')).toBe(0);
    expect(normalizeOpenUIValue(75, 50, 100, 2)).toBe(0.5);
    expect(cagrOpenUIValue(144, 100, 2, 1)).toBe(20);
    expect(jaccardOpenUISets(['a', 'b', 'c'], ['b', 'c', 'd'], 2)).toBe(0.5);
    expect(zipObjectOpenUIArrays(['region', '__proto__', 'tier'], ['ap-east', 'bad', 'pro'])).toEqual({
      region: 'ap-east',
      tier: 'pro',
    });
    expect(initialsOpenUIText('Enterprise Security Gateway', 3)).toBe('ESG');
    expect(maskMiddleOpenUIText('sk-live-9876543210abcd', 4, 4, '***')).toBe('sk-l***abcd');
    expect(queryStringOpenUIRecord({ region: 'ap east', page: 2, empty: null })).toBe(
      'region=ap%20east&page=2',
    );

    const ctx = { data: { rows }, params: {} };
    expect(evaluateOpenUIComputed('@WeightedAvg', ['rows', 'score', 'weight', 1], ctx)).toBe(84);
    expect(evaluateOpenUIComputed('@Normalize', [30, 10, 50, 2], ctx)).toBe(0.5);
    expect(evaluateOpenUIComputed('@Cagr', [200, 100, 1, 0], ctx)).toBe(100);
    expect(evaluateOpenUIComputed('@Jaccard', [['x', 'y'], ['y', 'z'], 4], ctx)).toBeCloseTo(
      0.3333,
      3,
    );
    expect(evaluateOpenUIComputed('@ZipObject', [['k1', 'k2'], [10, 20]], ctx)).toEqual({
      k1: 10,
      k2: 20,
    });
    expect(evaluateOpenUIComputed('@Initials', ['Alice Chen'], ctx)).toBe('AC');
    expect(evaluateOpenUIComputed('@MaskMiddle', ['tok_123456789', 3, 2], ctx)).toBe('tok***89');
    expect(evaluateOpenUIComputed('@QueryString', [{ env: 'prod', limit: 50 }], ctx)).toBe(
      'env=prod&limit=50',
    );
  });
});
