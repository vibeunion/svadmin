import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_RECORD_METRIC_STDLIB_FUNCTIONS,
  clampOpenUINumber,
  computeChecklistProgress,
  evaluateOpenUIComputed,
  evaluateOpenUIValue,
  formatOpenUIBytes,
  formatOpenUIDeltaPercent,
  formatOpenUIDuration,
  generateOpenUIAgentGuide,
  getOpenUIPathValue,
  parseOpenUIArbitraryProgram,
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

describe('Horizon-20 Lane 2: OpenUI Structured Feedback Widgets & Zero-Eval Record/Metric Stdlib', () => {
  it('enforces zero <style> block in StructuredFeedbackSurfaceWidget and registers all 4 widgets in Rich definitions and catalog', () => {
    const src = readFileSync(
      join(currentDir, './components/StructuredFeedbackSurfaceWidget.svelte'),
      'utf8',
    );
    expect(src).not.toContain('<style');

    const richDefs = createRichSurfaceDefinitions();
    const types = new Set(richDefs.widgets.map((w) => w.type));
    expect(types.has('alert-banner')).toBe(true);
    expect(types.has('tag-group')).toBe(true);
    expect(types.has('checklist-card')).toBe(true);
    expect(types.has('empty-placeholder')).toBe(true);

    const richCatalog = createRichSurfaceCatalog();
    expect(richCatalog.widgets.some((w) => w.type === 'checklist-card')).toBe(true);
    expect(richCatalog.widgets.some((w) => w.type === 'empty-placeholder')).toBe(true);
  });

  it('parses OpenUI Lang programs for AlertBanner, TagGroup, ChecklistCard, and EmptyPlaceholder and compiles to Svelte 5 & IM channels (h20-6 & h20-7)', () => {
    const catalog = createRichSurfaceDefinitions();
    const dsl = [
      'banner = AlertBanner("ab1", {"title":"Replica Lag","description":"East replica at 410ms","tone":"warning","badge":"SLA","actionLabel":"Focus East","actionParam":"$region","actionValue":"east"})',
      'tags = TagGroup("tg1", {"title":"Capabilities","param":"$cap","items":[{"label":"Zero-Eval","value":"ast","meta":"v2","tone":"success"},{"label":"SWR","value":"swr","tone":"info"}]})',
      'checks = ChecklistCard("cl1", {"title":"Release Runbook","param":"$steps","items":[{"key":"db","label":"Migration dry-run","checked":true,"required":true,"badge":"DB"},{"key":"canary","label":"Canary 10% verify","checked":false,"required":true}]})',
      'empty = EmptyPlaceholder("ep1", {"title":"No Incidents","description":"All nodes nominal","variant":"simple","resetLabel":"Reset Filter","resetParam":"$region","resetValue":"ALL"})',
      'Stack("feedback_root", [banner, tags, checks, empty], "Ops Runbook", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(dsl, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const svelteArtifact = compileSurfaceToSvelte(parsed.spec, {
      componentName: 'OpsRunbookSurface',
    });
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="alert-banner"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="tag-group"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="checklist-card"');
    expect(svelteArtifact.svelteCode).toContain('data-surface-widget="empty-placeholder"');

    const discord = JSON.stringify(compileSurfaceToDiscordComponentsV2(parsed.spec).components);
    expect(discord).toContain('Replica Lag');
    expect(discord).toContain('Migration dry-run');

    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    expect(telegram.text).toContain('Capabilities');
    expect(telegram.text).toContain('Release Runbook');

    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(whatsapp.interactive.body.text).toContain('No Incidents');
  });

  it('updates reactive $param in-canvas with zero round-trip across AlertBanner, TagGroup, ChecklistCard, and EmptyPlaceholder (h20-6 & h20-7)', async () => {
    const prog = computeChecklistProgress([
      { key: 'a', label: 'Step A', checked: true, required: true },
      { key: 'b', label: 'Step B', checked: false, required: true },
    ]);
    expect(prog).toEqual({ total: 2, completed: 1, percent: 50, requiredPending: 1 });

    const onParamChange = vi.fn();
    const catalog = createRichSurfaceCatalog();
    const dsl = [
      '$region = "ALL"',
      '$cap = "none"',
      '$steps = "db"',
      'banner = AlertBanner("ab-live", {"title":"East Alert","tone":"warning","dismissible":true,"actionLabel":"Switch East","actionParam":"$region","actionValue":"EAST"})',
      'tags = TagGroup("tg-live", {"title":"Tags","param":"$cap","items":[{"label":"AST","value":"ast","tone":"success"},{"label":"MCP","value":"mcp","tone":"info"}]})',
      'checks = ChecklistCard("cl-live", {"title":"Pre-Flight","param":"$steps","items":[{"key":"db","label":"Schema Check","checked":true},{"key":"smoke","label":"Smoke Verify","checked":false}]})',
      'empty = EmptyPlaceholder("ep-live", {"title":"Empty View","variant":"simple","resetLabel":"Show All","resetParam":"$region","resetValue":"ALL"})',
      'Stack("live_feedback", [banner, tags, checks, empty], "Feedback Canvas", "column")',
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

    await fireEvent.click(view.getByTestId('surface-alert-action'));
    expect(onParamChange).toHaveBeenLastCalledWith(expect.objectContaining({ region: 'EAST' }));

    await fireEvent.click(view.getByTestId('surface-alert-dismiss'));
    expect(view.queryByTestId('surface-alert-banner')).toBeNull();

    await fireEvent.click(view.getByTestId('surface-tag-chip-mcp'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ region: 'EAST', cap: 'mcp' }),
    );

    expect(view.getByTestId('surface-checklist-summary').textContent).toContain('1 / 2 (50%)');
    await fireEvent.click(view.getByTestId('surface-checklist-item-smoke'));
    expect(view.getByTestId('surface-checklist-summary').textContent).toContain('2 / 2 (100%)');
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ region: 'EAST', cap: 'mcp', steps: 'db,smoke' }),
    );

    await fireEvent.click(view.getByTestId('surface-empty-reset'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ region: 'ALL', cap: 'mcp', steps: 'db,smoke' }),
    );
  });

  it('evaluates zero-eval Record & Metric stdlib functions (@Clamp, @DeltaPercent, @FormatBytes, @FormatDuration, @Get, @First, @Last, @Switch) (h20-8)', () => {
    expect(BUILTIN_RECORD_METRIC_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(clampOpenUINumber(142, 0, 100)).toBe(100);
    expect(clampOpenUINumber(-12, 0, 100)).toBe(0);
    expect(formatOpenUIDeltaPercent(125, 100, 1)).toBe('+25.0%');
    expect(formatOpenUIDeltaPercent(80, 100, 1)).toBe('-20.0%');
    expect(formatOpenUIBytes(1536, 1)).toBe('1.5 KB');
    expect(formatOpenUIDuration(420, 'ms')).toBe('420ms');
    expect(formatOpenUIDuration(135, 's')).toBe('2m 15s');
    expect(getOpenUIPathValue({ a: { b: [10, 20] } }, 'a.b.1', 0)).toBe(20);
    expect(getOpenUIPathValue({ a: 1 }, '__proto__.polluted', 'safe')).toBe('safe');

    const ctx = {
      data: {
        curRev: 150,
        prevRev: 120,
        bytes: 1048576,
        latencyMs: 2400,
        cluster: { primary: { zone: 'ap-northeast-1' } },
        checkpoints: ['init', 'canary', 'stable'],
        healthCode: 'warn',
      },
      params: {},
    };

    expect(evaluateOpenUIValue('@Clamp(135, 0, 100)', ctx)).toBe(100);
    expect(evaluateOpenUIComputed('@DeltaPercent', ['curRev', 'prevRev', 1], ctx)).toBe('+25.0%');
    expect(evaluateOpenUIComputed('@FormatBytes', ['bytes', 1], ctx)).toBe('1.0 MB');
    expect(evaluateOpenUIComputed('@FormatDuration', ['latencyMs'], ctx)).toBe('2.4s');
    expect(evaluateOpenUIComputed('@Get', ['cluster', 'primary.zone', 'unknown'], ctx)).toBe(
      'ap-northeast-1',
    );
    expect(evaluateOpenUIComputed('@First', ['checkpoints'], ctx)).toBe('init');
    expect(evaluateOpenUIComputed('@Last', ['checkpoints'], ctx)).toBe('stable');
    expect(
      evaluateOpenUIComputed(
        '@Switch',
        ['healthCode', 'ok', 'Healthy', 'warn', 'Degraded', 'Critical'],
        ctx,
      ),
    ).toBe('Degraded');

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('@DeltaPercent');
    expect(guide.markdown).toContain('@FormatBytes');
    expect(guide.markdown).toContain('@Switch');
    expect(guide.markdown).toContain('ChecklistCard');
  });
});
