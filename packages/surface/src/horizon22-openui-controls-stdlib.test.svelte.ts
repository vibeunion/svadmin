import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_OBJECT_SET_STDLIB_FUNCTIONS,
  compactOpenUIArray,
  computeUnifiedDiffLines,
  defaultOpenUIValue,
  entriesOpenUIObject,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  hasOpenUIEntry,
  keysOpenUIObject,
  parseOpenUIArbitraryProgram,
  percentOfOpenUINumbers,
  reverseOpenUIArray,
  valuesOpenUIObject,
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

describe('Horizon-22 Lane 2: Surface Custom CSS Cleanup, OpenUI Control/Inspection Widgets & Object/Set Stdlib', () => {
  it('enforces zero <style> blocks across all 8 cleaned Surface components and ControlInspectionSurfaceWidget', () => {
    for (const rel of [
      './components/CalloutWidget.svelte',
      './components/MetricWidget.svelte',
      './components/SplitContainerWidget.svelte',
      './components/CollapseContainerWidget.svelte',
      './components/TabsContainerWidget.svelte',
      './components/ChatMediaSurfaceWidget.svelte',
      './components/ResourceDetailWidget.svelte',
      './components/ResourceFormBody.svelte',
      './components/ControlInspectionSurfaceWidget.svelte',
    ]) {
      const src = readFileSync(join(currentDir, rel), 'utf8');
      expect(src).not.toContain('<style');
    }

    const richDefs = createRichSurfaceDefinitions();
    const types = new Set(richDefs.widgets.map((w) => w.type));
    expect(types.has('search-box')).toBe(true);
    expect(types.has('toggle-card')).toBe(true);
    expect(types.has('code-diff')).toBe(true);
    expect(types.has('tree-outline')).toBe(true);

    const richCatalog = createRichSurfaceCatalog();
    expect(richCatalog.widgets.some((w) => w.type === 'search-box')).toBe(true);
    expect(richCatalog.widgets.some((w) => w.type === 'tree-outline')).toBe(true);
  });

  it('parses OpenUI Lang programs for SearchBox, ToggleCard, CodeDiff, and TreeOutline and compiles to Svelte 5 & IM channels (h22-7)', () => {
    const catalog = createRichSurfaceDefinitions();
    const dsl = [
      'search = SearchBox("sb_1", {"param":"$keyword","label":"Filter Clusters","placeholder":"Type region…","badge":"Live"})',
      'toggle = ToggleCard("sw_1", {"label":"Only Degraded","param":"$onlyDegraded","description":"Lag above 100ms","defaultChecked":true})',
      'diff = CodeDiff("cd_1", {"title":"Pool Config","language":"ini","before":"pool_size = 20","after":"pool_size = 40"})',
      'tree = TreeOutline("tr_1", {"title":"Topology","param":"$node","nodes":[{"key":"ap-east","label":"East Region","badge":"Primary","tone":"info","children":[{"key":"ro-01","label":"Replica 01","meta":"12ms","tone":"success"}]}]})',
      'Stack("inspect_root_1", [search, toggle, diff, tree], "Inspection Desk", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(dsl, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const svelteArtifact = compileSurfaceToSvelte(parsed.spec, {
      componentName: 'InspectionDeskSurface',
    });
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="search-box"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="toggle-card"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="code-diff"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="tree-outline"');

    const discord = JSON.stringify(compileSurfaceToDiscordComponentsV2(parsed.spec).components);
    expect(discord).toContain('Filter Clusters');
    expect(discord).toContain('Topology');

    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    expect(telegram.text).toContain('Only Degraded');
    expect(telegram.text).toContain('Pool Config');

    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(whatsapp.interactive.body.text).toContain('East Region');
  });

  it('updates reactive $param in-canvas with zero round-trip across SearchBox, ToggleCard, TreeOutline, and renders CodeDiff stats (h22-7)', async () => {
    const diffSummary = computeUnifiedDiffLines('max_conn = 100\ntimeout = 30', 'max_conn = 250\ntimeout = 30');
    expect(diffSummary.additions).toBe(1);
    expect(diffSummary.deletions).toBe(1);

    const onParamChange = vi.fn();
    const catalog = createRichSurfaceCatalog();
    const dsl = [
      '$keyword = ""',
      '$onlyDegraded = false',
      '$node = "root"',
      'search = SearchBox("sb_live", {"param":"$keyword","label":"Search","placeholder":"Find shard…"})',
      'toggle = ToggleCard("sw_live", {"label":"Degraded Only","param":"$onlyDegraded","defaultChecked":false})',
      'diff = CodeDiff("cd_live", {"title":"Config Diff","before":"workers = 2","after":"workers = 8"})',
      'tree = TreeOutline("tr_live", {"title":"Nodes","param":"$node","nodes":[{"key":"tokyo","label":"Tokyo","defaultExpanded":true,"children":[{"key":"pg-01","label":"pg-01","meta":"4ms"}]}]})',
      'Stack("live_inspect_1", [search, toggle, diff, tree], "Live Inspect", "column")',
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

    const searchInput = view.getByTestId('surface-search-input');
    await fireEvent.input(searchInput, { target: { value: 'tokyo' } });
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ keyword: 'tokyo' }),
    );
    await fireEvent.click(view.getByTestId('surface-search-clear'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ keyword: '' }),
    );

    await fireEvent.click(view.getByTestId('surface-switch-toggle'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ onlyDegraded: true }),
    );

    await fireEvent.click(view.getByTestId('surface-tree-node-pg-01'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ onlyDegraded: true, node: 'pg-01' }),
    );

    await fireEvent.click(view.getByTestId('surface-tree-toggle-tokyo'));
    expect(view.queryByTestId('surface-tree-node-pg-01')).toBeNull();

    expect(view.getByTestId('surface-code-diff-stats').textContent).toContain('+1');
    expect(view.getByTestId('surface-code-diff-stats').textContent).toContain('-1');
  });

  it('evaluates zero-eval Object, Set & Ratio stdlib functions (@Keys, @Values, @Entries, @Has, @Compact, @Reverse, @PercentOf, @Default) (h22-8)', () => {
    expect(BUILTIN_OBJECT_SET_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(keysOpenUIObject({ a: 1, b: 2 })).toEqual(['a', 'b']);
    expect(valuesOpenUIObject({ a: 10, b: 20 })).toEqual([10, 20]);
    expect(entriesOpenUIObject({ east: 'ok' })).toEqual([{ key: 'east', value: 'ok' }]);
    expect(hasOpenUIEntry({ east: 1 }, 'east')).toBe(true);
    expect(hasOpenUIEntry({ east: 1 }, '__proto__')).toBe(false);
    expect(hasOpenUIEntry(['db', 'cache'], 'cache')).toBe(true);
    expect(compactOpenUIArray(['a', '', null, '  ', 'b'])).toEqual(['a', 'b']);
    expect(reverseOpenUIArray([1, 2, 3])).toEqual([3, 2, 1]);
    expect(percentOfOpenUINumbers(3, 8, 1)).toBe('37.5%');
    expect(percentOfOpenUINumbers(5, 0, 1)).toBe('0.0%');
    expect(defaultOpenUIValue('   ', 'fallback')).toBe('fallback');
    expect(defaultOpenUIValue('active', 'fallback')).toBe('active');

    const ctx = {
      data: {
        quotas: { cpu: 72, mem: 64 },
        rawTags: ['edge', '', null, 'core'],
        stages: ['first', 'second', 'third'],
        completed: 18,
        total: 24,
        blankNote: '   ',
      },
      params: {},
    };

    expect(evaluateOpenUIComputed('@Keys', ['quotas'], ctx)).toEqual(['cpu', 'mem']);
    expect(evaluateOpenUIComputed('@Values', ['quotas'], ctx)).toEqual([72, 64]);
    expect(evaluateOpenUIComputed('@Entries', ['quotas'], ctx)).toEqual([
      { key: 'cpu', value: 72 },
      { key: 'mem', value: 64 },
    ]);
    expect(evaluateOpenUIComputed('@Has', ['quotas', 'cpu'], ctx)).toBe(true);
    expect(evaluateOpenUIComputed('@Compact', ['rawTags'], ctx)).toEqual(['edge', 'core']);
    expect(evaluateOpenUIComputed('@Reverse', ['stages'], ctx)).toEqual(['third', 'second', 'first']);
    expect(evaluateOpenUIComputed('@PercentOf', ['completed', 'total', 1], ctx)).toBe('75.0%');
    expect(evaluateOpenUIComputed('@Default', ['blankNote', 'No notes'], ctx)).toBe('No notes');

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('@Entries');
    expect(guide.markdown).toContain('@PercentOf');
    expect(guide.markdown).toContain('@Default');
    expect(guide.markdown).toContain('SearchBox');
    expect(guide.markdown).toContain('CodeDiff');
  });
});
