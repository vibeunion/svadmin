import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_SET_WINDOW_STDLIB_FUNCTIONS,
  computeSloBurnSummary,
  differenceOpenUIValues,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  intersectOpenUIValues,
  openuiChatSurfaceCatalog,
  padEndOpenUIText,
  parseOpenUIArbitraryProgram,
  partitionOpenUIRows,
  slugifyOpenUIText,
  stdDevOpenUISeries,
  windowDeltaOpenUISeries,
  zScoreOpenUIValue,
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
const RAW_PALETTE_RE = /\b(?:emerald|amber|orange|slate|zinc|gray|red|green|blue|yellow)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-25 Lane 2: Surface Zero-Palette Closure, OpenUI Governance/HITL Widgets & Set/Window Stdlib', () => {
  it('enforces zero <style> blocks, zero hardcoded colors, and zero raw Tailwind color palettes across InteractiveSurfaceWidget and IncidentGovernanceSurfaceWidget', () => {
    for (const rel of [
      './components/InteractiveSurfaceWidget.svelte',
      './components/IncidentGovernanceSurfaceWidget.svelte',
    ]) {
      const src = readFileSync(join(currentDir, rel), 'utf8');
      expect(src, rel).not.toContain('<style');
      expect(src, rel).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(src, rel).not.toMatch(/\brgba?\(/iu);
      expect(src, rel).not.toMatch(RAW_PALETTE_RE);
    }
  });

  it('registers multi-select-filter, approval-gate, slo-burn-card, and runbook-step-list across Rich & Chat catalogs and Agent Guide', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richTypes = new Set(richDefs.widgets.map((d) => d.type));
    expect(richTypes.has('multi-select-filter')).toBe(true);
    expect(richTypes.has('approval-gate')).toBe(true);
    expect(richTypes.has('slo-burn-card')).toBe(true);
    expect(richTypes.has('runbook-step-list')).toBe(true);

    for (const widgetType of [
      'multi-select-filter',
      'approval-gate',
      'slo-burn-card',
      'runbook-step-list',
    ]) {
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === widgetType)).toBe(true);
    }

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('MultiSelectFilter');
    expect(guide.markdown).toContain('ApprovalGate');
    expect(guide.markdown).toContain('SloBurnCard');
    expect(guide.markdown).toContain('RunbookStepList');
    expect(guide.markdown).toContain('@Partition');
    expect(guide.markdown).toContain('@ZScore');
    expect(guide.markdown).toContain('@Slugify');
  });

  it('parses, renders, interacts with MultiSelectFilter/ApprovalGate/SloBurnCard/RunbookStepList in-canvas, and compiles to Svelte 5 & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$regions = "ap-east"',
      '$decision = "pending"',
      '$sloInspect = ""',
      '$activeStep = ""',
      'regionChips = MultiSelectFilter("ms_1", {"label":"Target Regions","param":"$regions","defaultValues":["ap-east"],"badge":"Multi","options":[{"label":"AP East","value":"ap-east","count":12},{"label":"EU West","value":"eu-west","count":8}]})',
      'gate = ApprovalGate("ag_1", {"title":"Promote Standby Replica","summary":"Switch primary write traffic to ap-east-1b","riskLevel":"high","requester":"sre-bot","scope":"orders-db","param":"$decision","impacts":[{"label":"Downtime","value":"< 5s","mono":true}]})',
      'slo = SloBurnCard("slo_1", {"title":"Checkout Availability","service":"checkout-gw","sloTargetPercent":99.95,"budgetRemainingPercent":12.5,"burnRate1h":11.4,"burnRate6h":3.2,"windowLabel":"30d","actionLabel":"Open Burn Trace","actionParam":"$sloInspect","actionValue":"checkout-gw"})',
      'runbook = RunbookStepList("rb_1", {"title":"Failover Runbook","subtitle":"Execute sequentially","param":"$activeStep","steps":[{"id":"step_drain","title":"Drain connection pool","status":"done","owner":"sre"},{"id":"step_promote","title":"Promote replica","status":"active","command":"pg_ctl promote","eta":"1m"}]})',
      'Stack("incident_1", [regionChips, gate, slo, runbook], "Incident War Room", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    expect(
      computeSloBurnSummary({
        budgetRemainingPercent: 12.5,
        burnRate1h: 11.4,
        burnRate6h: 3.2,
      }),
    ).toEqual({
      clampedBudgetPercent: 12.5,
      maxBurnRate: 11.4,
      status: 'exhausting',
      tone: 'danger',
    });

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(view.getByTestId('surface-multi-select-option-ms_1-eu-west'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ regions: 'ap-east,eu-west' }),
    );

    await fireEvent.click(view.getByTestId('surface-approval-approve-ag_1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ regions: 'ap-east,eu-west', decision: 'approved' }),
    );
    expect(view.getByTestId('surface-approval-verdict-ag_1').textContent).toContain('Approved');

    expect(view.getByTestId('surface-slo-budget-slo_1').textContent).toContain('12.5%');
    await fireEvent.click(view.getByTestId('surface-slo-action-slo_1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ sloInspect: 'checkout-gw' }),
    );

    await fireEvent.click(view.getByTestId('surface-runbook-step-rb_1-step_drain'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ activeStep: 'step_drain' }),
    );

    const codegen = compileSurfaceToSvelte(parsed.spec, { componentName: 'IncidentWarRoomSurface' });
    expect(codegen.svelteCode).toContain('Promote Standby Replica');
    expect(codegen.svelteCode).toContain('Checkout Availability');
    expect(codegen.svelteCode).toContain('Failover Runbook');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord.components)).toContain('Promote Standby Replica');
    expect(telegram.text).toContain('Checkout Availability');
    expect(whatsapp.interactive.body.text).toContain('Failover Runbook');
  });

  it('evaluates all 8 zero-eval Set/Window/Slug stdlib functions and blocks prototype-pollution keys', () => {
    expect(BUILTIN_SET_WINDOW_STDLIB_FUNCTIONS.map((f) => f.name)).toEqual([
      '@Partition',
      '@Difference',
      '@Intersect',
      '@StdDev',
      '@ZScore',
      '@WindowDelta',
      '@Slugify',
      '@PadEnd',
    ]);

    const rows = [
      { id: 's1', status: 'error', latency: 10 },
      { id: 's2', status: 'ok', latency: 20 },
      { id: 's3', status: 'error', latency: 30 },
    ];

    const part = partitionOpenUIRows(rows, 'status', 'error');
    expect(part.matched.length).toBe(2);
    expect(part.rest.length).toBe(1);
    expect(partitionOpenUIRows(rows, '__proto__', 'error').matched).toEqual([]);

    expect(differenceOpenUIValues(['ap', 'eu', 'us', 'ap'], ['eu'])).toEqual(['ap', 'us']);
    expect(intersectOpenUIValues(['ap', 'eu', 'us'], ['us', 'ap'])).toEqual(['ap', 'us']);
    expect(stdDevOpenUISeries([10, 20, 30])).toBeCloseTo(8.165, 3);
    expect(zScoreOpenUIValue(30, 20, 5)).toBe(2);
    expect(zScoreOpenUIValue(30, 20, 0)).toBe(0);
    expect(windowDeltaOpenUISeries(rows, 'latency')).toEqual([0, 10, 10]);
    expect(slugifyOpenUIText('Prod / East Cluster #2')).toBe('prod-east-cluster-2');
    expect(padEndOpenUIText('ap', 5, '.')).toBe('ap...');

    const ctx = { data: { rows }, params: {} };
    expect(evaluateOpenUIComputed('@Partition', ['rows', 'status', 'ok'], ctx)).toEqual({
      matched: [{ id: 's2', status: 'ok', latency: 20 }],
      rest: [
        { id: 's1', status: 'error', latency: 10 },
        { id: 's3', status: 'error', latency: 30 },
      ],
    });
    expect(evaluateOpenUIComputed('@Difference', [['a', 'b', 'c'], ['b']], ctx)).toEqual(['a', 'c']);
    expect(evaluateOpenUIComputed('@Intersect', [['a', 'b', 'c'], ['c', 'a']], ctx)).toEqual(['a', 'c']);
    expect(evaluateOpenUIComputed('@StdDev', ['rows', 'latency'], ctx)).toBeCloseTo(8.165, 3);
    expect(evaluateOpenUIComputed('@ZScore', [45, 30, 5], ctx)).toBe(3);
    expect(evaluateOpenUIComputed('@WindowDelta', ['rows', 'latency'], ctx)).toEqual([0, 10, 10]);
    expect(evaluateOpenUIComputed('@Slugify', ['Canary Gate V2!'], ctx)).toBe('canary-gate-v2');
    expect(evaluateOpenUIComputed('@PadEnd', ['ID', 4, '0'], ctx)).toBe('ID00');
  });
});
