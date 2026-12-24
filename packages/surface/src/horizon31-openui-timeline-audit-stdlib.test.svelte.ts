import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_HASH_POINTER_STDLIB_FUNCTIONS,
  computeAuditDiffSummary,
  computeEnvironmentMatrixSummary,
  computeRateLimitSummary,
  computeTimelineFeedSummary,
  estimateTokensOpenUI,
  evaluateOpenUIComputed,
  fnv1aHashOpenUI,
  formatRateOpenUI,
  generateOpenUIAgentGuide,
  groupSumOpenUI,
  humanizeBytesDeltaOpenUI,
  jsonPointerOpenUI,
  maskEmailOpenUI,
  movingAvgOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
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

describe('Horizon-31 Lane 2: @svadmin/surface 100% pure-Tailwind closure (51 src + 2 evidence), 87 Rich / 99 Total Widgets & 117-Function Stdlib', () => {
  it('enforces 100% zero-<style> and zero raw Tailwind palettes across all 51 src/ and 2 evidence/ Svelte files', () => {
    const srcFiles = collectSvelteFiles(currentDir);
    const evidenceFiles = collectSvelteFiles(join(PACKAGE_ROOT, 'evidence'));
    expect(srcFiles.length).toBeGreaterThanOrEqual(51);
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
  });

  it('reaches >= 87 Rich OpenUI widgets (99 total surface definitions) and >= 117 zero-eval extended stdlib functions', () => {
    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(87);
    expect(BUILTIN_HASH_POINTER_STDLIB_FUNCTIONS.length).toBe(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(117);

    const richTypes = new Set(richDefs.widgets.map((w) => w.type));
    for (const wt of ['timeline-feed', 'audit-diff-card', 'rate-limit-gauge', 'environment-matrix']) {
      expect(richTypes.has(wt)).toBe(true);
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === wt)).toBe(true);
    }

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('TimelineFeed');
    expect(guide.markdown).toContain('AuditDiffCard');
    expect(guide.markdown).toContain('RateLimitGauge');
    expect(guide.markdown).toContain('EnvironmentMatrix');
    expect(guide.markdown).toContain('@Fnv1aHash');
    expect(guide.markdown).toContain('@JsonPointer');
    expect(guide.markdown).toContain('@EstimateTokens');
    expect(guide.markdown).toContain('@MaskEmail');
  });

  it('computes deterministic summaries and evaluates all 8 new hash/pointer/token/rate stdlib functions safely', () => {
    expect(
      computeTimelineFeedSummary([
        { id: '1', title: 'Deploy', timestamp: '10:00', tone: 'success' },
        { id: '2', title: 'Spike', timestamp: '10:05', tone: 'warning' },
        { id: '3', title: 'Throttle', timestamp: '10:07', tone: 'danger' },
      ]),
    ).toEqual({
      totalEvents: 3,
      infoCount: 0,
      successCount: 1,
      warningCount: 1,
      dangerCount: 1,
    });

    expect(
      computeAuditDiffSummary([
        { field: 'rpm', kind: 'modified', before: '100', after: '200' },
        { field: 'secret', kind: 'modified', before: '***1', after: '***2', sensitive: true },
        { field: 'cidr', kind: 'added', after: '10.0.0.0/16' },
      ]),
    ).toEqual({
      addedCount: 1,
      modifiedCount: 2,
      removedCount: 0,
      unchangedCount: 0,
      sensitiveChangedCount: 1,
    });

    expect(
      computeRateLimitSummary({ used: 170, limit: 200, burstLimit: 250, throttledCount: 0 }),
    ).toEqual({
      utilizationPercent: 85,
      remaining: 30,
      burstHeadroom: 80,
      state: 'near-limit',
    });

    expect(
      computeEnvironmentMatrixSummary([
        {
          serviceId: 'gw',
          serviceLabel: 'Gateway',
          goldenVersion: 'v2.4.0',
          cells: [
            { env: 'staging', version: 'v2.4.0', status: 'healthy' },
            { env: 'prod', version: 'v2.3.9', status: 'drifted' },
          ],
        },
      ]),
    ).toEqual({
      totalCells: 2,
      healthyCells: 1,
      driftedCells: 1,
      degradedCells: 0,
    });

    expect(fnv1aHashOpenUI('svadmin-openui')).toMatch(/^[0-9a-f]{8}$/u);
    const doc = { spec: { replicas: 3, routes: ['/api/v1'] }, 'a/b': 'escaped' };
    expect(jsonPointerOpenUI(doc, '/spec/replicas', 0)).toBe(3);
    expect(jsonPointerOpenUI(doc, '/spec/routes/0', '')).toBe('/api/v1');
    expect(jsonPointerOpenUI(doc, '/a~1b', '')).toBe('escaped');
    expect(jsonPointerOpenUI(doc, '/__proto__/polluted', 'blocked')).toBe('blocked');

    expect(estimateTokensOpenUI('Hello world 企业级控制台')).toBeGreaterThan(6);
    expect(formatRateOpenUI(24500, 'req/s', 1)).toBe('24.5K req/s');
    expect(humanizeBytesDeltaOpenUI(3 * 1024 * 1024, 512 * 1024)).toBe('+2.5 MB');
    expect(
      groupSumOpenUI(
        [
          { team: 'core', cost: 120 },
          { team: 'ai', cost: 80 },
          { team: 'core', cost: 30 },
        ],
        'team',
        'cost',
      ),
    ).toEqual({ core: 150, ai: 80 });
    expect(movingAvgOpenUI([10, 20, 30, 40], 2)).toEqual([10, 15, 25, 35]);
    expect(maskEmailOpenUI('ops-lead@svadmin.local')).toBe('o***d@svadmin.local');

    const ctx = {
      data: {
        payload: { owner: { email: 'alice@example.org' } },
        costs: [
          { team: 'core', spend: 90 },
          { team: 'core', spend: 60 },
        ],
      },
      params: {},
    };
    expect(evaluateOpenUIComputed('@Fnv1aHash', ['svadmin'], ctx)).toMatch(/^[0-9a-f]{8}$/u);
    expect(evaluateOpenUIComputed('@JsonPointer', ['payload', '/owner/email', ''], ctx)).toBe(
      'alice@example.org',
    );
    expect(evaluateOpenUIComputed('@EstimateTokens', ['SVAdmin Tailwind v4'], ctx)).toBeGreaterThan(3);
    expect(evaluateOpenUIComputed('@FormatRate', [1200, 'TPM', 1], ctx)).toBe('1.2K TPM');
    expect(evaluateOpenUIComputed('@HumanizeBytesDelta', [2048, 1024], ctx)).toBe('+1 KB');
    expect(evaluateOpenUIComputed('@GroupSum', ['costs', 'team', 'spend'], ctx)).toEqual({
      core: 150,
    });
    expect(evaluateOpenUIComputed('@MovingAvg', [[10, 20, 30], 2], ctx)).toEqual([10, 15, 25]);
    expect(evaluateOpenUIComputed('@MaskEmail', ['alice@example.org'], ctx)).toBe(
      'a***e@example.org',
    );
  });

  it('parses, renders, dispatches $param interactions, codegens Svelte 5, and compiles 3 consumer channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedEvent = ""',
      '$selectedField = ""',
      '$burstAction = ""',
      '$selectedEnv = ""',
      'feed = TimelineFeed("sre_feed", {"title":"Cluster Audit Feed","param":"$selectedEvent","events":[{"id":"ev_1","title":"Rotated KMS key","timestamp":"10:42 UTC","actor":"sec-bot","tone":"success","tag":"KMS"},{"id":"ev_2","title":"API burst warning","timestamp":"10:46 UTC","actor":"gateway","tone":"warning","tag":"RPM"}]})',
      'diff = AuditDiffCard("cfg_diff", {"title":"Policy Mutation Diff","actor":"ops-lead","revision":"rev-98","param":"$selectedField","changes":[{"field":"rpm_limit","kind":"modified","before":"1200","after":"2400"},{"field":"signing_key","kind":"modified","before":"***a1","after":"***b2","sensitive":true}]})',
      'gauge = RateLimitGauge("tpm_gauge", {"title":"Token Rate Governor","metricLabel":"Tokens / min","used":172000,"limit":200000,"burstLimit":240000,"unit":"TPM","windowLabel":"1m sliding","resetSeconds":18,"throttledCount":0,"actionLabel":"Request Burst","actionParam":"$burstAction"})',
      'matrix = EnvironmentMatrix("env_mat", {"title":"Fleet Drift Matrix","environments":["staging","prod"],"param":"$selectedEnv","rows":[{"serviceId":"edge","serviceLabel":"Edge Gateway","goldenVersion":"v3.8.0","cells":[{"env":"staging","version":"v3.8.0","status":"healthy"},{"env":"prod","version":"v3.7.4","status":"drifted"}]}]})',
      'Stack("h31_ops_workbench", [feed, diff, gauge, matrix], "Horizon 31 Ops Console", "column")',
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

    await fireEvent.click(view.getByTestId('surface-timeline-event-sre_feed-ev_2'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ selectedEvent: 'ev_2' }));

    await fireEvent.click(view.getByTestId('surface-audit-field-cfg_diff-signing_key'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedField: 'signing_key' }),
    );

    await fireEvent.click(view.getByTestId('surface-rate-limit-action-tpm_gauge'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ burstAction: 'Request Burst' }),
    );

    await fireEvent.click(view.getByTestId('surface-env-cell-env_mat-edge-prod'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ selectedEnv: 'edge:prod' }),
    );

    const codegen = compileSurfaceToSvelte(parsed.spec, { componentName: 'H31OpsConsole' });
    expect(codegen.svelteCode).toContain('Cluster Audit Feed');
    expect(codegen.svelteCode).toContain('Policy Mutation Diff');
    expect(codegen.svelteCode).toContain('Token Rate Governor');
    expect(codegen.svelteCode).toContain('Fleet Drift Matrix');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    expect(discord.flags).toBe(32768);
    expect(JSON.stringify(discord.components)).toContain('Edge Gateway [v3.8.0/v3.7.4]');

    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    expect(telegram.text).toContain('Token Rate Governor');
    for (const row of telegram.reply_markup?.inline_keyboard ?? []) {
      for (const btn of row) {
        if (btn.callback_data) {
          expect(new TextEncoder().encode(btn.callback_data).byteLength).toBeLessThanOrEqual(64);
        }
      }
    }

    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(whatsapp.interactive.body.text).toContain('Rotated KMS key');
  });
});
