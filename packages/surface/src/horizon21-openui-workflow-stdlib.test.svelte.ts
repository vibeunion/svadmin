import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_STRING_PREDICATE_STDLIB_FUNCTIONS,
  computeStepTrackerSummary,
  endsWithOpenUIString,
  evaluateOpenUIComputed,
  evaluateOpenUIValue,
  generateOpenUIAgentGuide,
  isEmptyOpenUIValue,
  lengthOpenUIValue,
  padStartOpenUIString,
  parseOpenUIArbitraryProgram,
  replaceOpenUIString,
  splitOpenUIString,
  startsWithOpenUIString,
  trimOpenUIString,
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

describe('Horizon-21 Lane 2: OpenUI Workflow/Comparison Widgets & Zero-Eval String/Predicate Stdlib', () => {
  it('enforces zero <style> block in WorkflowComparisonSurfaceWidget and registers all 4 widgets in Rich definitions and catalog', () => {
    const src = readFileSync(
      join(currentDir, './components/WorkflowComparisonSurfaceWidget.svelte'),
      'utf8',
    );
    expect(src).not.toContain('<style');

    const richDefs = createRichSurfaceDefinitions();
    const types = new Set(richDefs.widgets.map((w) => w.type));
    expect(types.has('action-bar')).toBe(true);
    expect(types.has('metric-diff')).toBe(true);
    expect(types.has('step-tracker')).toBe(true);
    expect(types.has('quote-callout')).toBe(true);

    const richCatalog = createRichSurfaceCatalog();
    expect(richCatalog.widgets.some((w) => w.type === 'action-bar')).toBe(true);
    expect(richCatalog.widgets.some((w) => w.type === 'step-tracker')).toBe(true);
  });

  it('parses OpenUI Lang programs for ActionBar, MetricDiff, StepTracker, and QuoteCallout and compiles to Svelte 5 & IM channels (h21-6 & h21-7)', () => {
    const catalog = createRichSurfaceDefinitions();
    const dsl = [
      'controls = ActionBar("ab_1", {"title":"Traffic Switch","actions":[{"id":"canary","label":"Canary 10%","param":"$stage","value":"canary","variant":"primary","badge":"Safe"},{"id":"drain","label":"Drain Node","param":"$stage","value":"drain","variant":"danger"}]})',
      'diffs = MetricDiff("md_1", {"title":"Canary Telemetry","items":[{"label":"P99 Latency","before":"240ms","after":"168ms","delta":"-30.0%","tone":"success"},{"label":"Error Budget","before":"0.12%","after":"0.09%","delta":"-0.03%","tone":"success"}]})',
      'tracker = StepTracker("st_1", {"title":"Rollout Stages","currentStep":1,"param":"$stage","steps":[{"key":"build","label":"Build Artifact","status":"completed"},{"key":"canary","label":"Canary Verify","description":"10% traffic","status":"active"},{"key":"ga","label":"Global Traffic","status":"pending"}]})',
      'excerpt = QuoteCallout("qc_1", {"quote":"Zero packet loss observed during ap-southeast-1 failover drill.","author":"SRE Lead","source":"Drill Audit #408","timestamp":"08:15 UTC","tone":"info","badge":"Verified"})',
      'Stack("workflow_root_1", [controls, diffs, tracker, excerpt], "Release Desk", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(dsl, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const svelteArtifact = compileSurfaceToSvelte(parsed.spec, {
      componentName: 'ReleaseDeskSurface',
    });
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="action-bar"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="metric-diff"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="step-tracker"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="quote-callout"');

    const discord = JSON.stringify(compileSurfaceToDiscordComponentsV2(parsed.spec).components);
    expect(discord).toContain('Canary 10%');
    expect(discord).toContain('P99 Latency');

    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    expect(telegram.text).toContain('Rollout Stages');
    expect(telegram.text).toContain('Zero packet loss');

    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(whatsapp.interactive.body.text).toContain('Canary Telemetry');
  });

  it('updates reactive $param in-canvas with zero round-trip across ActionBar and StepTracker (h21-6 & h21-7)', async () => {
    const stepSummary = computeStepTrackerSummary(
      [
        { key: 'build', label: 'Build', status: 'completed' },
        { key: 'canary', label: 'Canary', status: 'active' },
        { key: 'ga', label: 'GA', status: 'pending' },
      ],
      1,
    );
    expect(stepSummary).toEqual({
      total: 3,
      activeIndex: 1,
      completedCount: 1,
      hasError: false,
      percent: 33,
    });

    const onParamChange = vi.fn();
    const catalog = createRichSurfaceCatalog();
    const dsl = [
      '$stage = "build"',
      '$mode = "idle"',
      'controls = ActionBar("ab_live", {"title":"Traffic Controls","actions":[{"id":"promote","label":"Promote GA","param":"$mode","value":"promoted","variant":"primary"},{"id":"abort","label":"Abort Rollout","param":"$mode","value":"aborted","variant":"danger"}]})',
      'tracker = StepTracker("st_live", {"title":"Pipeline","currentStep":0,"param":"$stage","steps":[{"key":"build","label":"Build"},{"key":"canary","label":"Canary"},{"key":"ga","label":"GA"}]})',
      'diffs = MetricDiff("md_live", {"title":"Latency Delta","items":[{"label":"P95","before":"190ms","after":"140ms","delta":"-26%","tone":"success"}]})',
      'quote = QuoteCallout("qc_live", {"quote":"All health checks green.","author":"Canary Bot","tone":"success"})',
      'Stack("live_workflow_1", [controls, tracker, diffs, quote], "Live Workflow", "column")',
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

    await fireEvent.click(view.getByTestId('surface-action-btn-promote'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ mode: 'promoted' }),
    );

    expect(view.getByTestId('surface-step-summary').textContent).toContain('Step 1 / 3');
    await fireEvent.click(view.getByTestId('surface-step-item-ga'));
    expect(view.getByTestId('surface-step-summary').textContent).toContain('Step 3 / 3');
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ mode: 'promoted', stage: 'ga' }),
    );

    expect(view.getByTestId('surface-metric-diff').textContent).toContain('140ms');
    expect(view.getByTestId('surface-quote-callout').textContent).toContain('All health checks green.');
  });

  it('evaluates zero-eval String & Predicate stdlib functions (@Trim, @Replace, @Split, @StartsWith, @EndsWith, @PadStart, @IsEmpty, @Length) (h21-8)', () => {
    expect(BUILTIN_STRING_PREDICATE_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(trimOpenUIString('  ap-east-1  ')).toBe('ap-east-1');
    expect(replaceOpenUIString('shard_01_east', '_', '-')).toBe('shard-01-east');
    expect(splitOpenUIString('db, cache, queue', ',')).toEqual(['db', 'cache', 'queue']);
    expect(startsWithOpenUIString('prod-cluster-01', 'prod-')).toBe(true);
    expect(endsWithOpenUIString('snapshot.sql', '.sql')).toBe(true);
    expect(padStartOpenUIString(42, 5, '0')).toBe('00042');
    expect(isEmptyOpenUIValue('   ')).toBe(true);
    expect(isEmptyOpenUIValue([])).toBe(true);
    expect(isEmptyOpenUIValue(['ok'])).toBe(false);
    expect(lengthOpenUIValue(['a', 'b', 'c'])).toBe(3);

    const ctx = {
      data: {
        rawRegion: '  ap_southeast_1  ',
        csvTags: 'zero-eval, tailwind, svelte5',
        nodeId: '7',
        emptyNotes: '   ',
        services: ['gateway', 'auth', 'worker'],
      },
      params: {},
    };

    expect(evaluateOpenUIComputed('@Trim', ['rawRegion'], ctx)).toBe('ap_southeast_1');
    expect(evaluateOpenUIComputed('@Replace', ['ap_southeast_1', '_', '-'], ctx)).toBe(
      'ap-southeast-1',
    );
    expect(evaluateOpenUIComputed('@Split', ['csvTags', ','], ctx)).toEqual([
      'zero-eval',
      'tailwind',
      'svelte5',
    ]);
    expect(evaluateOpenUIValue('@StartsWith("prod-tokyo", "prod-")', ctx)).toBe(true);
    expect(evaluateOpenUIValue('@EndsWith("backup.tar.gz", ".gz")', ctx)).toBe(true);
    expect(evaluateOpenUIComputed('@PadStart', ['nodeId', 4, '0'], ctx)).toBe('0007');
    expect(evaluateOpenUIComputed('@IsEmpty', ['emptyNotes'], ctx)).toBe(true);
    expect(evaluateOpenUIComputed('@Length', ['services'], ctx)).toBe(3);

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('@Replace');
    expect(guide.markdown).toContain('@PadStart');
    expect(guide.markdown).toContain('@IsEmpty');
    expect(guide.markdown).toContain('StepTracker');
  });
});
