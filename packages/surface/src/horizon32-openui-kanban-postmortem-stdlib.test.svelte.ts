import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_URI_STAT_STDLIB_FUNCTIONS,
  coalesceEmptyOpenUI,
  computeApiEndpointSummary,
  computeFeatureFlagSummary,
  computeIncidentPostmortemSummary,
  computeKanbanSwimlaneSummary,
  evaluateOpenUIComputed,
  formatBoolOpenUI,
  formatRatioOpenUI,
  generateOpenUIAgentGuide,
  hhiIndexOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  parseUriOpenUI,
  semverSatisfiesOpenUI,
  topNOpenUI,
  truncateMiddleOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import type { SurfacePolicy } from './types.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = resolve(currentDir, '..');
const TEST_POLICY: SurfacePolicy = { resources: {} };
const RAW_PALETTE_RE =
  /\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;
const HARDCODED_COLOR_RE = /#[0-9a-fA-F]{6}\b|\brgba?\s*\(/u;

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

describe('Horizon-32 Lane 2: @svadmin/surface 91 Rich / 103 Total Widgets & 125-Function Zero-Eval Stdlib', () => {
  it('enforces 100% zero-<style>, zero raw palettes, and zero hardcoded #hex/rgb across all 52 src/ + 2 evidence/ Svelte files and editor.css', () => {
    const srcFiles = collectSvelteFiles(currentDir);
    const evidenceFiles = collectSvelteFiles(join(PACKAGE_ROOT, 'evidence'));
    expect(srcFiles.length).toBeGreaterThanOrEqual(52);
    expect(evidenceFiles.length).toBe(2);

    for (const file of [...srcFiles, ...evidenceFiles]) {
      const text = readFileSync(file, 'utf8');
      const withoutVars = text.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(text, `${file} must have zero <style>`).not.toContain('<style');
      expect(text, `${file} must have zero @apply`).not.toContain('@apply');
      expect(withoutVars, `${file} must have zero raw Tailwind palettes`).not.toMatch(RAW_PALETTE_RE);
      expect(withoutVars, `${file} must have zero hardcoded hex/rgb`).not.toMatch(HARDCODED_COLOR_RE);
      expect(text.split('\n').length, `${file} must stay <= 800 lines`).toBeLessThanOrEqual(800);
    }

    const editorCss = readFileSync(join(currentDir, 'styles/editor.css'), 'utf8');
    expect(editorCss).not.toMatch(HARDCODED_COLOR_RE);
  });

  it('reaches >= 91 Rich OpenUI widgets (103 total surface definitions) and >= 125 zero-eval extended stdlib functions', () => {
    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(91);
    expect(BUILTIN_URI_STAT_STDLIB_FUNCTIONS.length).toBe(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(125);

    const richTypes = new Set(richDefs.widgets.map((w) => w.type));
    for (const wt of [
      'kanban-swimlane',
      'incident-postmortem-card',
      'feature-flag-table',
      'api-endpoint-catalog',
    ]) {
      expect(richTypes.has(wt)).toBe(true);
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === wt)).toBe(true);
    }

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('KanbanSwimlane');
    expect(guide.markdown).toContain('IncidentPostmortemCard');
    expect(guide.markdown).toContain('FeatureFlagTable');
    expect(guide.markdown).toContain('ApiEndpointCatalog');
    expect(guide.markdown).toContain('@ParseUri');
    expect(guide.markdown).toContain('@SemverSatisfies');
    expect(guide.markdown).toContain('@HhiIndex');
    expect(guide.markdown).toContain('@TruncateMiddle');
  });

  it('computes deterministic summaries and evaluates all 8 new URI/SemVer/HHI/TopN stdlib functions safely', () => {
    expect(
      computeKanbanSwimlaneSummary([
        {
          id: 'wip',
          label: 'In Progress',
          wipLimit: 1,
          cards: [
            { id: 'c1', title: 'Task A', points: 3 },
            { id: 'c2', title: 'Task B', blocked: true, points: 5 },
          ],
        },
      ]),
    ).toEqual({
      totalCards: 2,
      blockedCards: 1,
      overWipLaneIds: ['wip'],
      totalPoints: 8,
    });

    expect(
      computeIncidentPostmortemSummary([
        { id: 'a1', title: 'Cap retry queue', status: 'done' },
        { id: 'a2', title: 'Add alert', status: 'in-progress' },
      ]),
    ).toEqual({
      totalActions: 2,
      completedActions: 1,
      openActions: 1,
      completionPercent: 50,
    });

    expect(
      computeFeatureFlagSummary([
        { key: 'ff.a', label: 'A', enabled: true, rolloutPercent: 100 },
        { key: 'ff.b', label: 'B', enabled: true, rolloutPercent: 25 },
        { key: 'ff.c', label: 'C', enabled: false, rolloutPercent: 0, stale: true },
      ]),
    ).toEqual({
      totalFlags: 3,
      enabledCount: 2,
      canaryCount: 1,
      staleCount: 1,
    });

    expect(
      computeApiEndpointSummary([
        { id: 'e1', method: 'GET', path: '/api/v2/orders', p95LatencyMs: 24 },
        { id: 'e2', method: 'POST', path: '/api/v2/orders', p95LatencyMs: 72 },
        { id: 'e3', method: 'DELETE', path: '/api/v1/orders', p95LatencyMs: 95, deprecated: true },
      ]),
    ).toEqual({
      totalEndpoints: 3,
      mutationCount: 2,
      deprecatedCount: 1,
      maxP95LatencyMs: 95,
    });

    expect(parseUriOpenUI('svc://gateway.internal:8443/api/v2/orders?limit=20#top')).toEqual({
      scheme: 'svc',
      host: 'gateway.internal:8443',
      path: '/api/v2/orders',
      query: 'limit=20',
      fragment: 'top',
    });
    expect(parseUriOpenUI('/api/v2/health?probe=1')).toEqual({
      scheme: '',
      host: '',
      path: '/api/v2/health',
      query: 'probe=1',
      fragment: '',
    });

    expect(semverSatisfiesOpenUI('v2.4.1', '^2.1.0')).toBe(true);
    expect(semverSatisfiesOpenUI('3.0.0', '^2.1.0')).toBe(false);
    expect(semverSatisfiesOpenUI('1.4.8', '~1.4.2')).toBe(true);
    expect(semverSatisfiesOpenUI('1.5.0', '~1.4.2')).toBe(false);
    expect(semverSatisfiesOpenUI('2.0.0', '>=1.8.0 <2.0.0 || >=2.0.0')).toBe(true);

    expect(formatRatioOpenUI(250, 100, 1)).toBe('2.5x');
    expect(formatRatioOpenUI(100, 0)).toBe('0x');

    expect(hhiIndexOpenUI([{ w: 50 }, { w: 50 }], 'w')).toBe(0.5);
    expect(hhiIndexOpenUI([{ w: 50 }, { w: 50 }], 'w', 10000)).toBe(5000);

    expect(
      topNOpenUI(
        [
          { id: 'a', latency: 40 },
          { id: 'b', latency: 120 },
          { id: 'c', latency: 85 },
        ],
        2,
        'latency',
      ),
    ).toEqual([
      { id: 'b', latency: 120 },
      { id: 'c', latency: 85 },
    ]);

    expect(coalesceEmptyOpenUI(['   ', [], {}, 'fallback-ok'])).toBe('fallback-ok');
    expect(formatBoolOpenUI(true, 'Active', 'Paused')).toBe('Active');
    expect(formatBoolOpenUI(0, 'Active', 'Paused')).toBe('Paused');
    expect(truncateMiddleOpenUI('trace_9f8a7b6c5d4e3f2a1b', 14)).toBe('trace_...f2a1b');

    const ctx = {
      data: {
        shares: [{ rev: 60 }, { rev: 40 }],
        routes: [
          { path: '/v1', ms: 18 },
          { path: '/v2', ms: 92 },
          { path: '/v3', ms: 44 },
        ],
      },
      params: {},
    };
    expect(evaluateOpenUIComputed('@ParseUri', ['/v2/orders?status=open'], ctx)).toEqual({
      scheme: '',
      host: '',
      path: '/v2/orders',
      query: 'status=open',
      fragment: '',
    });
    expect(evaluateOpenUIComputed('@SemverSatisfies', ['2.3.0', '^2.0.0'], ctx)).toBe(true);
    expect(evaluateOpenUIComputed('@FormatRatio', [90, 30], ctx)).toBe('3x');
    expect(evaluateOpenUIComputed('@HhiIndex', ['shares', 'rev', 10000], ctx)).toBe(5200);
    expect(evaluateOpenUIComputed('@TopN', ['routes', 1, 'ms'], ctx)).toEqual([
      { path: '/v2', ms: 92 },
    ]);
    expect(evaluateOpenUIComputed('@CoalesceEmpty', ['', 'ready'], ctx)).toBe('ready');
    expect(evaluateOpenUIComputed('@FormatBool', [true, 'ENABLED', 'OFF'], ctx)).toBe('ENABLED');
    expect(evaluateOpenUIComputed('@TruncateMiddle', ['abcdefghijklmnop', 10], ctx)).toBe(
      'abcd...nop',
    );
  });

  it('parses, renders, dispatches $param interactions, codegens Svelte 5, and compiles 3 consumer channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedCard = ""',
      '$rcaAction = ""',
      '$selectedFlag = ""',
      '$selectedRoute = ""',
      'board = KanbanSwimlane("sprint_board", {"title":"Delivery Swimlanes","param":"$selectedCard","lanes":[{"id":"doing","label":"In Progress","wipLimit":1,"cards":[{"id":"card_1","title":"Migrate LiquidChart","owner":"charts","priority":"p1","points":3},{"id":"card_2","title":"Zero hex audit","owner":"surface","priority":"p0","blocked":true,"points":5}]}]})',
      'rca = IncidentPostmortemCard("inc_rca", {"title":"Webhook Retry Storm","incidentId":"INC-418","severity":"sev2","durationMinutes":34,"rootCause":"Retry jitter collapse","impactSummary":"1.4% delayed deliveries","actionLabel":"Export RCA","actionParam":"$rcaAction","actionItems":[{"id":"act_1","title":"Cap queue concurrency","owner":"sre","status":"done"},{"id":"act_2","title":"Add burn alert","owner":"obs","status":"in-progress"}]})',
      'flags = FeatureFlagTable("ff_tbl", {"title":"Canary Flag Governance","environment":"prod-sg","param":"$selectedFlag","flags":[{"key":"ff.tw4_charts","label":"Pure Tailwind Charts","enabled":true,"rolloutPercent":100},{"key":"ff.llm_hedge","label":"Hedged Router","enabled":true,"rolloutPercent":25,"targetingRule":"tier == enterprise"}]})',
      'apis = ApiEndpointCatalog("api_cat", {"title":"Orders OpenAPI Catalog","serviceVersion":"v2.4.0","param":"$selectedRoute","endpoints":[{"id":"ep_get","method":"GET","path":"/api/v2/orders","summary":"List orders","authScope":"orders:read","p95LatencyMs":28},{"id":"ep_del","method":"DELETE","path":"/api/v1/orders/{id}","summary":"Legacy delete","p95LatencyMs":110,"deprecated":true}]})',
      'Stack("h32_ops_console", [board, rca, flags, apis], "Horizon 32 Delivery & SRE Console", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(view.getByTestId('surface-kanban-card-sprint_board-card_2'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ selectedCard: 'card_2' }));

    await fireEvent.click(view.getByTestId('surface-postmortem-action-inc_rca'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ rcaAction: 'INC-418' }));

    await fireEvent.click(view.getByTestId('surface-flag-row-ff_tbl-ff.llm_hedge'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedFlag: 'ff.llm_hedge' }),
    );

    await fireEvent.click(view.getByTestId('surface-api-endpoint-api_cat-ep_get'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ selectedRoute: 'ep_get' }),
    );

    const codegen = compileSurfaceToSvelte(parsed.spec, { componentName: 'H32DeliveryConsole' });
    expect(codegen.svelteCode).toContain('Delivery Swimlanes');
    expect(codegen.svelteCode).toContain('INC-418: Webhook Retry Storm');
    expect(codegen.svelteCode).toContain('Canary Flag Governance');
    expect(codegen.svelteCode).toContain('Orders OpenAPI Catalog');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    expect(discord.flags).toBe(32768);
    expect(JSON.stringify(discord.components)).toContain('INC-418');

    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    expect(telegram.text).toContain('Canary Flag Governance');
    for (const row of telegram.reply_markup?.inline_keyboard ?? []) {
      for (const btn of row) {
        if (btn.callback_data) {
          expect(new TextEncoder().encode(btn.callback_data).byteLength).toBeLessThanOrEqual(64);
        }
      }
    }

    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(whatsapp.interactive.body.text).toContain('GET /api/v2/orders');
  });
});
