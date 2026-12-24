import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_GROUP_DATE_STDLIB_FUNCTIONS,
  clampPercentOpenUI,
  countByOpenUIField,
  dateDiffOpenUI,
  evaluateOpenUIComputed,
  formatSignedOpenUI,
  generateOpenUIAgentGuide,
  indexByOpenUIField,
  normalizeScoreGaugePercent,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  pluckUniqueOpenUIField,
  sumByOpenUIField,
  summarizeLogStreamCounts,
  toOpenUINumber,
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

afterEach(() => {
  cleanup();
});

describe('Horizon-24 Lane 2: Surface Zero-<style> Closure, OpenUI Telemetry/Filter Widgets & Group/Date Stdlib', () => {
  it('enforces zero <style> blocks and zero hardcoded colors across all 10 migrated Surface components and TelemetryControlSurfaceWidget', () => {
    for (const rel of [
      './components/SvarGridWidget.svelte',
      './components/EnterpriseDrilldownWidget.svelte',
      './components/HighDensityChartWidget.svelte',
      './components/SurfacePartialWidget.svelte',
      './components/ResourceTableWidget.svelte',
      './components/PieChartWidget.svelte',
      './components/SurfaceWidgetBoundary.svelte',
      './components/SurfacePolymorphicContainerWidget.svelte',
      './components/OpenUIDevtools.svelte',
      './components/EnterpriseB2bWidget.svelte',
      './components/TelemetryControlSurfaceWidget.svelte',
    ]) {
      const src = readFileSync(join(currentDir, rel), 'utf8');
      expect(src, rel).not.toContain('<style');
      expect(src, rel).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(src, rel).not.toMatch(/\brgba?\(/iu);
    }
  });

  it('registers select-filter, log-stream, score-gauge, and property-card across Rich & Chat catalogs and Agent Guide', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richTypes = new Set(richDefs.widgets.map((d) => d.type));
    expect(richTypes.has('select-filter')).toBe(true);
    expect(richTypes.has('log-stream')).toBe(true);
    expect(richTypes.has('score-gauge')).toBe(true);
    expect(richTypes.has('property-card')).toBe(true);

    expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === 'select-filter')).toBe(true);
    expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === 'log-stream')).toBe(true);
    expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === 'score-gauge')).toBe(true);
    expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === 'property-card')).toBe(true);

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('SelectFilter');
    expect(guide.markdown).toContain('LogStream');
    expect(guide.markdown).toContain('ScoreGauge');
    expect(guide.markdown).toContain('PropertyCard');
    expect(guide.markdown).toContain('@CountBy');
    expect(guide.markdown).toContain('@DateDiff');
  });

  it('parses, renders, interacts with SelectFilter/LogStream/ScoreGauge/PropertyCard in-canvas, and compiles to Svelte 5 & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$env = "prod"',
      '$logLevel = ""',
      '$selectedCluster = ""',
      'envPicker = SelectFilter("env_1", {"label":"Environment","param":"$env","defaultValue":"prod","badge":"Live","options":[{"label":"Production","value":"prod","count":18},{"label":"Staging","value":"staging","count":6}]})',
      'logs = LogStream("logs_1", {"title":"Gateway Event Tail","filterable":true,"param":"$logLevel","entries":[{"timestamp":"12:04:01","level":"info","source":"edge-gw","message":"TLS pool ready"},{"timestamp":"12:04:03","level":"error","source":"auth-db","message":"Replica timeout"}]})',
      'readiness = ScoreGauge("sg_1", {"title":"Release Readiness","value":94,"target":90,"unit":"%","subtitle":"Canary SLO passing","breakdown":[{"label":"Error Budget","value":"99.95%","tone":"success"}]})',
      'clusterCard = PropertyCard("pc_1", {"eyebrow":"PostgreSQL","title":"prod-ap-northeast-1","badge":"Primary","tone":"success","primaryLabel":"Active Connections","primaryValue":"184 / 400","fields":[{"label":"Version","value":"17.2","mono":true}],"actionLabel":"Inspect Cluster","actionParam":"$selectedCluster","actionValue":"prod-ap-northeast-1"})',
      'Stack("telemetry_1", [envPicker, logs, readiness, clusterCard], "Telemetry Desk", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const counts = summarizeLogStreamCounts([
      { timestamp: '12:04:01', level: 'info', message: 'ok' },
      { timestamp: '12:04:02', level: 'warn', message: 'slow' },
      { timestamp: '12:04:03', level: 'error', message: 'fail' },
    ]);
    expect(counts).toEqual({ total: 3, debug: 0, info: 1, warn: 1, error: 1 });

    const gaugeMetrics = normalizeScoreGaugePercent({ value: 94, min: 0, max: 100, target: 90 });
    expect(gaugeMetrics).toEqual({ percent: 94, targetPercent: 90, resolvedTone: 'success' });

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    const selectEl = view.getByTestId('surface-select-filter-control-env_1') as HTMLSelectElement;
    await fireEvent.change(selectEl, { target: { value: 'staging' } });
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ env: 'staging' }));

    expect(view.getByText('TLS pool ready')).toBeTruthy();
    const errorTab = view.getByTestId('surface-log-filter-logs_1-error');
    await fireEvent.click(errorTab);
    expect(view.queryByText('TLS pool ready')).toBeNull();
    expect(view.getByText('Replica timeout')).toBeTruthy();

    expect(view.getByTestId('surface-score-gauge-value-sg_1').textContent).toContain('94%');
    expect(view.getByTestId('surface-score-gauge-target-sg_1')).toBeTruthy();

    const actionBtn = view.getByTestId('surface-property-card-action-pc_1');
    await fireEvent.click(actionBtn);
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ env: 'staging', selectedCluster: 'prod-ap-northeast-1' }),
    );

    const codegen = compileSurfaceToSvelte(parsed.spec, { componentName: 'TelemetryDeskSurface' });
    expect(codegen.svelteCode).toContain('Gateway Event Tail');
    expect(codegen.svelteCode).toContain('Release Readiness');
    expect(codegen.svelteCode).toContain('prod-ap-northeast-1');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord.components)).toContain('Release Readiness');
    expect(telegram.text).toContain('Gateway Event Tail');
    expect(whatsapp.interactive.body.text).toContain('prod-ap-northeast-1');
  });

  it('evaluates all 8 zero-eval Group/Date/Numeric stdlib functions and blocks prototype-pollution keys', () => {
    expect(BUILTIN_GROUP_DATE_STDLIB_FUNCTIONS.map((f) => f.name)).toEqual([
      '@CountBy',
      '@SumBy',
      '@IndexBy',
      '@PluckUnique',
      '@DateDiff',
      '@FormatSigned',
      '@ClampPercent',
      '@ToNumber',
    ]);

    const rows = [
      { id: 'n1', region: 'ap', status: 'healthy', cost: '1,200.5' },
      { id: 'n2', region: 'ap', status: 'degraded', cost: 300.25 },
      { id: 'n3', region: 'eu', status: 'healthy', cost: '499.25' },
    ];

    expect(countByOpenUIField(rows, 'status')).toEqual({ healthy: 2, degraded: 1 });
    expect(countByOpenUIField(rows, '__proto__')).toEqual({});
    expect(sumByOpenUIField(rows, 'region', 'cost')).toEqual({ ap: 1500.75, eu: 499.25 });
    expect(indexByOpenUIField(rows, 'id')['n2']).toEqual(rows[1]);
    expect(pluckUniqueOpenUIField(rows, 'region')).toEqual(['ap', 'eu']);
    expect(dateDiffOpenUI('2026-12-25T12:00:00Z', '2026-12-23T00:00:00Z', 'h')).toBe(60);
    expect(formatSignedOpenUI(12.345, 1)).toBe('+12.3');
    expect(formatSignedOpenUI(-4.2, 1)).toBe('-4.2');
    expect(clampPercentOpenUI(45, 60)).toBe(75);
    expect(toOpenUINumber('2,450.5', 0)).toBe(2450.5);

    const ctx = {
      data: { rows },
      params: {},
    };

    expect(evaluateOpenUIComputed('@CountBy', ['rows', 'status'], ctx)).toEqual({
      healthy: 2,
      degraded: 1,
    });
    expect(evaluateOpenUIComputed('@SumBy', ['rows', 'region', 'cost'], ctx)).toEqual({
      ap: 1500.75,
      eu: 499.25,
    });
    expect(evaluateOpenUIComputed('@IndexBy', ['rows', 'id'], ctx)).toHaveProperty('n1');
    expect(evaluateOpenUIComputed('@PluckUnique', ['rows', 'region'], ctx)).toEqual(['ap', 'eu']);
    expect(
      evaluateOpenUIComputed('@DateDiff', ['2026-12-24T06:00:00Z', '2026-12-23T18:00:00Z', 'h'], ctx),
    ).toBe(12);
    expect(evaluateOpenUIComputed('@FormatSigned', [8.46, 1], ctx)).toBe('+8.5');
    expect(evaluateOpenUIComputed('@ClampPercent', [150, 200], ctx)).toBe(75);
    expect(evaluateOpenUIComputed('@ToNumber', ['9,800'], ctx)).toBe(9800);
  });
});
