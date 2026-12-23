import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_COLLECTION_DATE_STDLIB_FUNCTIONS,
  computeRankedListMetrics,
  containsOpenUIValue,
  evaluateOpenUIComputed,
  evaluateOpenUIValue,
  formatOpenUIDate,
  formatOpenUIRelativeTime,
  generateOpenUIAgentGuide,
  parseOpenUIArbitraryProgram,
  sliceOpenUICollection,
  uniqueOpenUICollection,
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

describe('Horizon-19 Lane 2: OpenUI In-Canvas $param Filter Controls, RankedList, StatusTimeline & Date/Collection Stdlib', () => {
  it('enforces zero <style> block in InteractiveSurfaceWidget and registers all 4 widgets in Rich definitions and catalog', () => {
    const src = readFileSync(
      join(currentDir, './components/InteractiveSurfaceWidget.svelte'),
      'utf8',
    );
    expect(src).not.toContain('<style');

    const richDefs = createRichSurfaceDefinitions();
    const types = new Set(richDefs.widgets.map((w) => w.type));
    expect(types.has('segmented-filter')).toBe(true);
    expect(types.has('filter-pills')).toBe(true);
    expect(types.has('ranked-list')).toBe(true);
    expect(types.has('status-timeline')).toBe(true);

    const richCatalog = createRichSurfaceCatalog();
    expect(richCatalog.widgets.some((w) => w.type === 'segmented-filter')).toBe(true);
    expect(richCatalog.widgets.some((w) => w.type === 'status-timeline')).toBe(true);
  });

  it('parses OpenUI Lang programs for SegmentedFilter, FilterPills, RankedList, and StatusTimeline and compiles to Svelte 5 & IM channels (h19-6 & h19-7)', () => {
    const catalog = createRichSurfaceDefinitions();
    const dsl = [
      'seg = SegmentedFilter("sf1", {"title":"Window","param":"$window","defaultValue":"30d","options":[{"label":"7D","value":"7d"},{"label":"30D","value":"30d","badge":"Live"}]})',
      'pills = FilterPills("fp1", {"title":"Region","param":"$region","defaultValue":"APAC","options":[{"label":"APAC","value":"APAC","count":18},{"label":"EMEA","value":"EMEA","count":11}]})',
      'leaders = RankedList("rl1", {"title":"Top Regions","param":"$region","items":[{"key":"APAC","label":"Asia Pacific","value":420,"formattedValue":"$420k","delta":"+16%","tone":"success"},{"key":"EMEA","label":"Europe","value":280,"formattedValue":"$280k","delta":"+7%","tone":"info"}]})',
      'events = StatusTimeline("st1", {"title":"Rollout Milestones","dotType":"hollow","items":[{"title":"Canary Ready","time":"10:00","badge":"OK","tone":"success"},{"title":"Traffic Shift","time":"10:20","description":"Zero errors","tone":"info","active":true}]})',
      'Stack("interactive_root", [seg, pills, leaders, events], "Operations Console", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(dsl, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const svelteArtifact = compileSurfaceToSvelte(parsed.spec, {
      componentName: 'InteractiveOpsSurface',
    });
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="segmented-filter"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="filter-pills"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="ranked-list"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="status-timeline"');

    const discord = JSON.stringify(compileSurfaceToDiscordComponentsV2(parsed.spec).components);
    expect(discord).toContain('Asia Pacific');
    expect(discord).toContain('Canary Ready');

    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    expect(telegram.text).toContain('Top Regions');
    expect(telegram.text).toContain('Rollout Milestones');

    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(whatsapp.interactive.body.text).toContain('Asia Pacific');
  });

  it('updates reactive $param in-canvas with zero round-trip when clicking SegmentedFilter, FilterPills, and RankedList (h19-6 & h19-7)', async () => {
    const metrics = computeRankedListMetrics([
      { key: 'a', label: 'Alpha', value: 200 },
      { key: 'b', label: 'Beta', value: 50 },
    ]);
    expect(metrics[0]?.rank).toBe(1);
    expect(metrics[0]?.widthPercent).toBe(100);
    expect(metrics[1]?.rank).toBe(2);
    expect(metrics[1]?.widthPercent).toBe(25);

    const onParamChange = vi.fn();
    const catalog = createRichSurfaceCatalog();
    const dsl = [
      '$period = "7d"',
      '$region = "ALL"',
      '$account = "none"',
      'seg = SegmentedFilter("sf-live", {"title":"Period","param":"$period","defaultValue":"7d","options":[{"label":"7 Days","value":"7d"},{"label":"30 Days","value":"30d"}]})',
      'pills = FilterPills("fp-live", {"title":"Region","param":"$region","defaultValue":"ALL","options":[{"label":"APAC","value":"APAC","count":12},{"label":"EMEA","value":"EMEA","count":8}]})',
      'rank = RankedList("rl-live", {"title":"Account Leaders","param":"$account","items":[{"key":"acme","label":"Acme Corp","value":500,"formattedValue":"$500k"},{"key":"nova","label":"Nova Labs","value":250,"formattedValue":"$250k"}]})',
      'tl = StatusTimeline("st-live", {"title":"Audit Stream","dotType":"hollow","items":[{"title":"Policy Verified","time":"11:05","badge":"Pass","tone":"success"}]})',
      'Stack("live-canvas", [seg, pills, rank, tl], "Interactive Canvas", "column")',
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

    await fireEvent.click(view.getByTestId('surface-segmented-option-30d'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ period: '30d' }),
    );

    await fireEvent.click(view.getByTestId('surface-filter-pill-APAC'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ period: '30d', region: 'APAC' }),
    );

    await fireEvent.click(view.getByTestId('surface-ranked-select-nova'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ period: '30d', region: 'APAC', account: 'nova' }),
    );

    expect(view.getByTestId('surface-status-timeline').textContent).toContain('Policy Verified');
  });

  it('evaluates zero-eval Date, String, and Collection stdlib functions (@FormatDate, @RelativeTime, @Upper, @Lower, @Join, @Slice, @Unique, @Contains) (h19-8)', () => {
    expect(BUILTIN_COLLECTION_DATE_STDLIB_FUNCTIONS).toHaveLength(8);

    const anchorMs = Date.UTC(2026, 11, 23, 12, 0, 0);
    expect(formatOpenUIDate('2026-12-23T08:30:00Z', 'YYYY-MM-DD HH:mm')).toBe('2026-12-23 08:30');
    expect(formatOpenUIRelativeTime(anchorMs - 2 * 3600 * 1000, anchorMs, 'en-US')).toContain('2 hours ago');

    expect(sliceOpenUICollection(['a', 'b', 'c', 'd'], 1, 3)).toEqual(['b', 'c']);
    expect(uniqueOpenUICollection(['APAC', 'EMEA', 'APAC'])).toEqual(['APAC', 'EMEA']);
    expect(
      uniqueOpenUICollection(
        [
          { region: 'APAC', score: 1 },
          { region: 'APAC', score: 2 },
          { region: 'AMER', score: 3 },
        ],
        'region',
      ),
    ).toHaveLength(2);
    expect(containsOpenUIValue(['admin', 'ops'], 'OPS', true)).toBe(true);
    expect(containsOpenUIValue('Cluster Healthy', 'healthy', true)).toBe(true);

    const ctx = {
      data: {
        deployedAt: '2026-12-23T09:45:00Z',
        tags: ['core', 'edge', 'core', 'gpu'],
        env: 'production',
      },
      params: {
        needle: 'GPU',
      },
    };

    expect(evaluateOpenUIComputed('@FormatDate', ['deployedAt', 'YYYY-MM-DD'], ctx)).toBe('2026-12-23');
    expect(evaluateOpenUIComputed('@Upper', ['env'], ctx)).toBe('PRODUCTION');
    expect(evaluateOpenUIValue('@Lower("CANARY-EAST")', ctx)).toBe('canary-east');
    expect(evaluateOpenUIComputed('@Unique', ['tags'], ctx)).toEqual(['core', 'edge', 'gpu']);
    expect(evaluateOpenUIComputed('@Slice', ['tags', 0, 2], ctx)).toEqual(['core', 'edge']);
    expect(evaluateOpenUIComputed('@Join', ['tags', ' | '], ctx)).toBe('core | edge | core | gpu');
    expect(evaluateOpenUIComputed('@Contains', ['tags', '$needle', true], ctx)).toBe(true);

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('@FormatDate');
    expect(guide.markdown).toContain('@RelativeTime');
    expect(guide.markdown).toContain('@Unique');
    expect(guide.markdown).toContain('SegmentedFilter');
    expect(guide.markdown).toContain('FilterPills');
    expect(guide.markdown).toContain('RankedList');
    expect(guide.markdown).toContain('StatusTimeline');
  });
});
