import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_TIMESERIES_URL_STDLIB_FUNCTIONS,
  computeAnomalyDeviation,
  computeCohortHeatmapCells,
  computeDependencyImpactSummary,
  correlationOpenUIRows,
  cosineSimOpenUIVectors,
  emaOpenUISeries,
  evaluateOpenUIComputed,
  extractDomainOpenUIUrl,
  formatOrdinalOpenUINumber,
  generateOpenUIAgentGuide,
  groupCountPctOpenUIRows,
  openuiChatSurfaceCatalog,
  outliersOpenUIRows,
  parseOpenUIArbitraryProgram,
  titleCaseOpenUIText,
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

describe('Horizon-27 Lane 2: Pure-Tailwind FilterChipBar/CohortHeatmap/DependencyGraph/AnomalyAlert & Timeseries/URL Stdlib', () => {
  it('enforces zero <style> blocks, zero hardcoded colors/rgba(), and zero raw Tailwind palettes on OpsCohortTopologySurfaceWidget', () => {
    const src = readFileSync(
      join(currentDir, './components/OpsCohortTopologySurfaceWidget.svelte'),
      'utf8',
    );
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(src).not.toMatch(/\brgba?\(/iu);
    expect(src).not.toMatch(RAW_PALETTE_RE);
  });

  it('registers filter-chip-bar, cohort-heatmap-card, dependency-graph-card, and anomaly-alert-card across Rich & Chat catalogs and Agent Guide', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richTypes = new Set(richDefs.widgets.map((d) => d.type));
    for (const widgetType of [
      'filter-chip-bar',
      'cohort-heatmap-card',
      'dependency-graph-card',
      'anomaly-alert-card',
    ]) {
      expect(richTypes.has(widgetType)).toBe(true);
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === widgetType)).toBe(true);
    }

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('FilterChipBar');
    expect(guide.markdown).toContain('CohortHeatmapCard');
    expect(guide.markdown).toContain('DependencyGraphCard');
    expect(guide.markdown).toContain('AnomalyAlertCard');
    expect(guide.markdown).toContain('@Ema');
    expect(guide.markdown).toContain('@Correlation');
    expect(guide.markdown).toContain('@ExtractDomain');
    expect(guide.markdown).toContain('@TitleCase');
  });

  it('parses, renders, interacts with FilterChipBar/CohortHeatmapCard/DependencyGraphCard/AnomalyAlertCard in-canvas, and compiles to Svelte 5 & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$activeFilters = "region=ap-east,tier=enterprise"',
      '$cohortCell = ""',
      '$selectedNode = ""',
      '$mitigatePool = ""',
      'chips = FilterChipBar("fc_1", {"label":"Applied Filters","param":"$activeFilters","clearValue":"none","chips":[{"key":"region","label":"Region: AP East","value":"ap-east"},{"key":"tier","label":"Tier: Enterprise","value":"enterprise"}]})',
      'cohort = CohortHeatmapCard("ch_1", {"title":"Tenant Retention Matrix","unit":"%","param":"$cohortCell","columns":["W0","W1","W2"],"rows":[{"id":"w48","label":"2026-W48","values":[100,84,76]},{"id":"w49","label":"2026-W49","values":[100,90,85]}]})',
      'topo = DependencyGraphCard("dg_1", {"title":"Inference Mesh Topology","targetService":"llm-router","param":"$selectedNode","nodes":[{"id":"auth-gw","label":"Auth Gateway","tier":"upstream","status":"healthy","latencyMs":6},{"id":"llm-router","label":"LLM Router","tier":"target","status":"degraded","latencyMs":190,"rps":840},{"id":"audit-sink","label":"Audit Log Sink","tier":"downstream","status":"down","latencyMs":920}]})',
      'anom = AnomalyAlertCard("an_1", {"title":"TTFT Latency Spike","metric":"p99_ttft_ms","observed":1500,"expected":500,"lowerBound":350,"upperBound":700,"unit":"ms","dimensions":["region=ap-east"],"actionLabel":"Drain Degraded Pool","actionParam":"$mitigatePool","actionValue":"pool-ap-east-2"})',
      'Stack("ops_workbench_1", [chips, cohort, topo, anom], "Ops & Cohort Workbench", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const hmSummary = computeCohortHeatmapCells({
      columns: ['W0', 'W1'],
      rows: [{ id: 'w1', label: 'W1', values: [100, 50] }],
      min: 0,
      max: 100,
    });
    expect(hmSummary.meanVal).toBe(75);
    expect(hmSummary.rows[0]?.cells[0]?.intensityTier).toBe(4);

    const impact = computeDependencyImpactSummary([
      { id: 'u', label: 'U', tier: 'upstream', status: 'healthy' },
      { id: 'd', label: 'D', tier: 'downstream', status: 'down' },
    ]);
    expect(impact.overallHealth).toBe('down');
    expect(impact.impactedDownstream).toBe(1);

    const anomaly = computeAnomalyDeviation({
      observed: 1500,
      expected: 500,
      lowerBound: 350,
      upperBound: 700,
    });
    expect(anomaly).toEqual({
      deviationPercent: 200,
      direction: 'spike',
      severity: 'critical',
    });

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(view.getByTestId('surface-filter-chip-remove-fc_1-region'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ activeFilters: 'tier=enterprise' }),
    );

    await fireEvent.click(view.getByTestId('surface-filter-chip-clear-fc_1'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ activeFilters: 'none' }));

    await fireEvent.click(view.getByTestId('surface-cohort-cell-ch_1-w49-W2'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ cohortCell: 'w49:W2' }));

    await fireEvent.click(view.getByTestId('surface-dependency-node-dg_1-audit-sink'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedNode: 'audit-sink' }),
    );

    await fireEvent.click(view.getByTestId('surface-anomaly-action-an_1'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ mitigatePool: 'pool-ap-east-2' }),
    );

    const codegen = compileSurfaceToSvelte(parsed.spec, { componentName: 'OpsCohortWorkbench' });
    expect(codegen.svelteCode).toContain('Tenant Retention Matrix');
    expect(codegen.svelteCode).toContain('Inference Mesh Topology');
    expect(codegen.svelteCode).toContain('TTFT Latency Spike');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord.components)).toContain('Tenant Retention Matrix');
    expect(telegram.text).toContain('Inference Mesh Topology');
    expect(whatsapp.interactive.body.text).toContain('TTFT Latency Spike');
  });

  it('evaluates all 8 zero-eval Timeseries/Correlation/URL/Title stdlib functions and blocks prototype-pollution keys', () => {
    expect(BUILTIN_TIMESERIES_URL_STDLIB_FUNCTIONS.map((f) => f.name)).toEqual([
      '@Ema',
      '@Outliers',
      '@Correlation',
      '@CosineSim',
      '@GroupCountPct',
      '@ExtractDomain',
      '@FormatOrdinal',
      '@TitleCase',
    ]);

    expect(emaOpenUISeries([10, 20, 30], 0.5)).toEqual([10, 15, 22.5]);
    expect(outliersOpenUIRows([10, 11, 10, 10, 10, 100], 1.8)).toEqual([100]);

    const rows = [
      { status: 'ok', tokens: 100, latency: 20 },
      { status: 'ok', tokens: 200, latency: 40 },
      { status: 'err', tokens: 300, latency: 60 },
    ];
    expect(correlationOpenUIRows(rows, 'tokens', 'latency')).toBe(1);
    expect(correlationOpenUIRows(rows, '__proto__', 'latency')).toBe(0);
    expect(cosineSimOpenUIVectors([1, 0], [1, 0])).toBe(1);
    expect(groupCountPctOpenUIRows(rows, 'status', 1)).toEqual([
      { key: 'ok', count: 2, percent: 66.7 },
      { key: 'err', count: 1, percent: 33.3 },
    ]);
    expect(extractDomainOpenUIUrl('https://Api.Svadmin.Internal:8443/v1/health')).toBe(
      'api.svadmin.internal',
    );
    expect(formatOrdinalOpenUINumber(1)).toBe('1st');
    expect(formatOrdinalOpenUINumber(12)).toBe('12th');
    expect(formatOrdinalOpenUINumber(23)).toBe('23rd');
    expect(titleCaseOpenUIText('enterprise_sso-gateway')).toBe('Enterprise Sso Gateway');

    const ctx = { data: { rows }, params: {} };
    expect(evaluateOpenUIComputed('@Ema', ['rows', 0.5, 'latency'], ctx)).toEqual([20, 30, 45]);
    expect(evaluateOpenUIComputed('@Outliers', [[1, 1, 1, 1, 50], 1.5], ctx)).toEqual([50]);
    expect(evaluateOpenUIComputed('@Correlation', ['rows', 'tokens', 'latency'], ctx)).toBe(1);
    expect(evaluateOpenUIComputed('@CosineSim', [[3, 4], [6, 8]], ctx)).toBe(1);
    expect(evaluateOpenUIComputed('@GroupCountPct', ['rows', 'status', 0], ctx)).toEqual([
      { key: 'ok', count: 2, percent: 67 },
      { key: 'err', count: 1, percent: 33 },
    ]);
    expect(evaluateOpenUIComputed('@ExtractDomain', ['docs.example.org/guide'], ctx)).toBe(
      'docs.example.org',
    );
    expect(evaluateOpenUIComputed('@FormatOrdinal', [3], ctx)).toBe('3rd');
    expect(evaluateOpenUIComputed('@TitleCase', ['hybrid_vector_search'], ctx)).toBe(
      'Hybrid Vector Search',
    );
  });
});
