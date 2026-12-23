import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_STAT_ARRAY_STDLIB_FUNCTIONS,
  chunkOpenUIArray,
  evaluateOpenUIComputed,
  flattenOpenUIArray,
  generateOpenUIAgentGuide,
  medianOpenUINumbers,
  omitOpenUIFields,
  parseOpenUIArbitraryProgram,
  percentileOpenUINumbers,
  pickOpenUIFields,
  rangeOpenUINumbers,
  rateOpenUINumbers,
  summarizeStatusMatrixCounts,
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

describe('Horizon-23 Lane 2: Surface Custom CSS Cleanup, OpenUI Operational/Matrix Widgets & Stat/Array Stdlib', () => {
  it('enforces zero <style> blocks and zero hardcoded colors across all 8 cleaned Surface components and OperationalMatrixSurfaceWidget', () => {
    for (const rel of [
      './components/SurfaceFormWidget.svelte',
      './components/DualAxesChartWidget.svelte',
      './components/FunnelChartWidget.svelte',
      './components/GaugeChartWidget.svelte',
      './components/RadarChartWidget.svelte',
      './components/BarChartWidget.svelte',
      './components/LineChartWidget.svelte',
      './components/OpenUIStreamSelfHealPlayground.svelte',
      './components/OperationalMatrixSurfaceWidget.svelte',
    ]) {
      const src = readFileSync(join(currentDir, rel), 'utf8');
      expect(src, rel).not.toContain('<style');
      expect(src, rel).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(src, rel).not.toMatch(/\brgba?\(/iu);
    }

    const richDefs = createRichSurfaceDefinitions();
    const types = new Set(richDefs.widgets.map((w) => w.type));
    expect(types.has('range-filter')).toBe(true);
    expect(types.has('key-value-grid')).toBe(true);
    expect(types.has('status-matrix')).toBe(true);
    expect(types.has('command-snippet')).toBe(true);

    const richCatalog = createRichSurfaceCatalog();
    expect(richCatalog.widgets.some((w) => w.type === 'range-filter')).toBe(true);
    expect(richCatalog.widgets.some((w) => w.type === 'status-matrix')).toBe(true);
  });

  it('parses OpenUI Lang programs for RangeFilter, KeyValueGrid, StatusMatrix, and CommandSnippet and compiles to Svelte 5 & IM channels (h23-7)', () => {
    const catalog = createRichSurfaceDefinitions();
    const dsl = [
      'rf = RangeFilter("rf_1", {"label":"Max P95 Latency","param":"$maxLatency","min":10,"max":500,"step":10,"defaultValue":120,"unit":"ms","badge":"SLO"})',
      'kv = KeyValueGrid("kv_1", {"title":"Cluster Metadata","columns":2,"items":[{"key":"Engine","value":"PostgreSQL 17.2","mono":true,"badge":"TLS","tone":"success"},{"key":"Pool","value":"Transaction"}]})',
      'mat = StatusMatrix("sm_1", {"title":"Regional Health","columns":["ap-east","eu-central"],"rows":[{"label":"Gateway","cells":[{"text":"OK","tone":"success"},{"text":"142ms","tone":"warning"}]}]})',
      'cmd = CommandSnippet("cs_1", {"title":"Check Locks","shell":"psql","command":"SELECT count(*) FROM pg_locks;","badge":"Read-only"})',
      'Stack("ops_matrix_1", [rf, kv, mat, cmd], "Operations Desk", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(dsl, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const svelteArtifact = compileSurfaceToSvelte(parsed.spec, {
      componentName: 'OperationsDeskSurface',
    });
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="range-filter"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="key-value-grid"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="status-matrix"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="command-snippet"');

    const discord = JSON.stringify(compileSurfaceToDiscordComponentsV2(parsed.spec).components);
    expect(discord).toContain('Max P95 Latency');
    expect(discord).toContain('Regional Health');

    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    expect(telegram.text).toContain('PostgreSQL 17.2');
    expect(telegram.text).toContain('SELECT count(*) FROM pg_locks;');

    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(whatsapp.interactive.body.text).toContain('Gateway');
  });

  it('updates reactive $param in-canvas with zero round-trip across RangeFilter & CommandSnippet and renders flat SurfaceFormWidget controls (h23-6 & h23-7)', async () => {
    const matrixSummary = summarizeStatusMatrixCounts([
      {
        label: 'Auth',
        cells: [
          { text: 'OK', tone: 'success' },
          { text: '150ms', tone: 'warning' },
          { text: 'Down', tone: 'danger' },
        ],
      },
    ]);
    expect(matrixSummary).toEqual({
      total: 3,
      healthy: 1,
      warning: 1,
      danger: 1,
      info: 0,
      neutral: 0,
    });

    const onParamChange = vi.fn();
    const catalog = createRichSurfaceCatalog();
    const dsl = [
      '$maxLatency = 100',
      '$runCheck = ""',
      'rf = RangeFilter("rf_live", {"label":"P95 Budget","param":"$maxLatency","min":20,"max":400,"step":20,"defaultValue":100,"unit":"ms"})',
      'kv = KeyValueGrid("kv_live", {"title":"Runtime","columns":2,"items":[{"key":"Version","value":"17.2","mono":true}]})',
      'mat = StatusMatrix("sm_live", {"title":"Zones","columns":["z1","z2"],"rows":[{"label":"API","cells":[{"text":"OK","tone":"success"},{"text":"Warn","tone":"warning"}]}]})',
      'cmd = CommandSnippet("cs_live", {"title":"Vacuum Check","command":"VACUUM ANALYZE;","warning":"Run during off-peak window","actionLabel":"Stage Command","actionParam":"$runCheck","actionValue":"vacuum_ready"})',
      'sf = SurfaceForm("sf_flat", {"title":"Filter Scenario","fields":[{"name":"cluster","label":"Cluster","kind":"text","defaultValue":"tokyo-01"},{"name":"mode","label":"Mode","kind":"segmented","defaultValue":"fast","options":[{"label":"Fast","value":"fast"},{"label":"Safe","value":"safe"}]}]})',
      'Stack("live_ops_1", [rf, kv, mat, cmd, sf], "Live Operations", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(dsl, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      policy: TEST_POLICY,
      catalog,
      onParamChange,
    });

    const slider = view.getByTestId('surface-range-input');
    await fireEvent.input(slider, { target: { value: '240' } });
    expect(view.getByTestId('surface-range-value').textContent).toContain('240ms');
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ maxLatency: 240 }),
    );

    expect(view.getByTestId('surface-status-matrix-summary').textContent).toContain('1 OK');
    expect(view.getByTestId('surface-status-matrix-summary').textContent).toContain('1 Warn');
    expect(view.getByTestId('surface-command-warning').textContent).toContain('off-peak');

    await fireEvent.click(view.getByTestId('surface-command-action'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ maxLatency: 240, runCheck: 'vacuum_ready' }),
    );

    const textControl = view.container.querySelector<HTMLInputElement>('[data-surface-form-field="cluster"]');
    expect(textControl?.className).toContain('rounded-[2px]');
    expect(textControl?.className).toContain('bg-[var(--svadmin-fill-2,var(--muted))]');
  });

  it('evaluates zero-eval Statistical & Array/Record Projection stdlib functions (@Median, @Percentile, @Rate, @Range, @Chunk, @Flatten, @Pick, @Omit) (h23-8)', () => {
    expect(BUILTIN_STAT_ARRAY_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(medianOpenUINumbers([10, 50, 20])).toBe(20);
    expect(medianOpenUINumbers([10, 20, 30, 40])).toBe(25);
    expect(percentileOpenUINumbers([10, 20, 30, 40, 50], 50)).toBe(30);
    expect(percentileOpenUINumbers([10, 20, 30, 40, 100], 95)).toBe(88);
    expect(rateOpenUINumbers(450, 60, 2)).toBe(7.5);
    expect(rateOpenUINumbers(100, 0, 2)).toBe(0);
    expect(rangeOpenUINumbers(1, 5)).toEqual([1, 2, 3, 4]);
    expect(rangeOpenUINumbers(0, 10, 3)).toEqual([0, 3, 6, 9]);
    expect(chunkOpenUIArray([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(flattenOpenUIArray([[1, 2], [3], 4])).toEqual([1, 2, 3, 4]);
    expect(pickOpenUIFields({ id: 'n1', host: '10.0.0.1', secret: 'x' }, ['id', 'host'])).toEqual({
      id: 'n1',
      host: '10.0.0.1',
    });
    expect(omitOpenUIFields({ id: 'n1', host: '10.0.0.1', secret: 'x' }, ['secret'])).toEqual({
      id: 'n1',
      host: '10.0.0.1',
    });

    const ctx = {
      data: {
        samples: [
          { id: 's1', latencyMs: 20, tokenSecret: 'redacted-1' },
          { id: 's2', latencyMs: 40, tokenSecret: 'redacted-2' },
          { id: 's3', latencyMs: 60, tokenSecret: 'redacted-3' },
          { id: 's4', latencyMs: 80, tokenSecret: 'redacted-4' },
          { id: 's5', latencyMs: 200, tokenSecret: 'redacted-5' },
        ],
        nestedGroups: [['a', 'b'], ['c'], 'd'],
      },
      params: {},
    };

    expect(evaluateOpenUIComputed('@Median', ['samples', 'latencyMs'], ctx)).toBe(60);
    expect(evaluateOpenUIComputed('@Percentile', ['samples', 95, 'latencyMs'], ctx)).toBe(176);
    expect(evaluateOpenUIComputed('@Rate', [1200, 30, 1], ctx)).toBe(40);
    expect(evaluateOpenUIComputed('@Range', [1, 4], ctx)).toEqual([1, 2, 3]);
    expect(evaluateOpenUIComputed('@Chunk', [[1, 2, 3, 4], 2], ctx)).toEqual([[1, 2], [3, 4]]);
    expect(evaluateOpenUIComputed('@Flatten', ['nestedGroups'], ctx)).toEqual(['a', 'b', 'c', 'd']);
    expect(evaluateOpenUIComputed('@Pick', ['samples', ['id', 'latencyMs']], ctx)).toHaveLength(5);
    expect(
      (evaluateOpenUIComputed('@Omit', ['samples', ['tokenSecret']], ctx) as Array<Record<string, unknown>>)[0],
    ).toEqual({ id: 's1', latencyMs: 20 });

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('@Median');
    expect(guide.markdown).toContain('@Percentile');
    expect(guide.markdown).toContain('@Pick');
    expect(guide.markdown).toContain('RangeFilter');
    expect(guide.markdown).toContain('StatusMatrix');
  });
});
