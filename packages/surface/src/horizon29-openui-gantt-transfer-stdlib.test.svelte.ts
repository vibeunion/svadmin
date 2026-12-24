import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_SEMVER_SECURITY_STDLIB_FUNCTIONS,
  computeDiffStatSummary,
  computeGanttMilestoneLayout,
  computePermissionMatrixSummary,
  evaluateOpenUIComputed,
  freqTableOpenUIRows,
  generateOpenUIAgentGuide,
  irrOpenUICashflows,
  keyJoinOpenUIRows,
  minMaxScaleOpenUISeries,
  openuiChatSurfaceCatalog,
  parseCronSummaryOpenUI,
  parseOpenUIArbitraryProgram,
  paybackPeriodOpenUICashflows,
  redactSensitiveOpenUIText,
  semverCompareOpenUI,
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
const TEST_POLICY: SurfacePolicy = { resources: {} };
const RAW_PALETTE_RE =
  /\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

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

describe('Horizon-29 Lane 2: 100% Zero-Palette/Zero-<style> @svadmin/surface Closure, Gantt/Transfer/DiffStat/PermissionMatrix (79 Rich / 91 Total Widgets) & 101-Function Stdlib Milestone', () => {
  it('enforces 100% package-wide zero <style> blocks AND zero raw Tailwind palette leaks across all 45+ @svadmin/surface src Svelte components', () => {
    const allSurfaceSvelte = collectSvelteFiles(currentDir);
    expect(allSurfaceSvelte.length).toBeGreaterThanOrEqual(45);
    for (const filePath of allSurfaceSvelte) {
      const src = readFileSync(filePath, 'utf8');
      expect(src, filePath).not.toContain('<style');
      const withoutVars = src.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(withoutVars, filePath).not.toMatch(RAW_PALETTE_RE);
    }
  });

  it('reaches >= 79 Rich catalog widgets (91 total surface widget definitions) and >= 101 built-in extended zero-eval stdlib functions', () => {
    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(79);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(101);

    const richTypes = new Set(richDefs.widgets.map((d) => d.type));
    for (const widgetType of [
      'gantt-milestone-track',
      'transfer-bucket-card',
      'diff-stat-summary',
      'permission-matrix-card',
    ]) {
      expect(richTypes.has(widgetType)).toBe(true);
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === widgetType)).toBe(true);
    }

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('GanttMilestoneTrack');
    expect(guide.markdown).toContain('TransferBucketCard');
    expect(guide.markdown).toContain('DiffStatSummary');
    expect(guide.markdown).toContain('PermissionMatrixCard');
    expect(guide.markdown).toContain('@SemverCompare');
    expect(guide.markdown).toContain('@Irr');
    expect(guide.markdown).toContain('@KeyJoin');
    expect(guide.markdown).toContain('@RedactSensitive');
    expect(guide.markdown).toContain('@ParseCronSummary');
  });

  it('parses, renders, interacts with GanttMilestoneTrack/TransferBucketCard/DiffStatSummary/PermissionMatrixCard, and compiles to Svelte 5 & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedTask = ""',
      '$assignedRegions = "ap-northeast-1"',
      '$selectedFile = ""',
      '$selectedGrant = ""',
      'gantt = GanttMilestoneTrack("gm_1", {"title":"Q1 Release Schedule","horizonDays":20,"param":"$selectedTask","tasks":[{"id":"db","label":"DB Dual-Write","startDay":0,"durationDays":8,"progressPercent":100,"status":"completed","owner":"DBA"},{"id":"cut","label":"Traffic Cutover","startDay":8,"durationDays":12,"progressPercent":50,"status":"at-risk","owner":"SRE"}]})',
      'xfer = TransferBucketCard("tb_1", {"title":"Canary Regions","param":"$assignedRegions","defaultTargetKeys":["ap-northeast-1"],"items":[{"key":"ap-northeast-1","label":"Tokyo","badge":"Primary"},{"key":"eu-central-1","label":"Frankfurt","badge":"EU"}]})',
      'diff = DiffStatSummary("ds_1", {"title":"Gateway Policy Diff","baseRef":"main","headRef":"feat/v2","param":"$selectedFile","files":[{"path":"policies/rate.yaml","additions":40,"deletions":10,"status":"modified"},{"path":"policies/new.yaml","additions":20,"deletions":0,"status":"added"}]})',
      'perm = PermissionMatrixCard("pm_1", {"title":"Deployment RBAC","scopeLabel":"prod","param":"$selectedGrant","actions":["read","deploy"],"rows":[{"roleId":"sre","roleLabel":"SRE Lead","grants":["allow","allow"]},{"roleId":"dev","roleLabel":"Developer","grants":["allow","conditional"]}]})',
      'Stack("h29_workbench_1", [gantt, xfer, diff, perm], "Release Governance Workbench", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    const ganttLayout = computeGanttMilestoneLayout({
      horizonDays: 20,
      tasks: [
        { id: 'db', label: 'DB Dual-Write', startDay: 0, durationDays: 8, status: 'completed' },
        { id: 'cut', label: 'Traffic Cutover', startDay: 8, durationDays: 12, status: 'at-risk' },
      ],
    });
    expect(ganttLayout.completedCount).toBe(1);
    expect(ganttLayout.atRiskOrDelayedCount).toBe(1);

    const diffSummary = computeDiffStatSummary([
      { path: 'policies/rate.yaml', additions: 40, deletions: 10 },
      { path: 'policies/new.yaml', additions: 20, deletions: 0 },
    ]);
    expect(diffSummary.totalAdditions).toBe(60);
    expect(diffSummary.totalDeletions).toBe(10);
    expect(diffSummary.netDelta).toBe(50);

    const permSummary = computePermissionMatrixSummary({
      actions: ['read', 'deploy'],
      rows: [
        { roleId: 'sre', roleLabel: 'SRE Lead', grants: ['allow', 'allow'] },
        { roleId: 'dev', roleLabel: 'Developer', grants: ['allow', 'conditional'] },
      ],
    });
    expect(permSummary).toEqual({
      allowCount: 3,
      conditionalCount: 1,
      denyCount: 0,
      totalCells: 4,
    });

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(view.getByTestId('surface-gantt-task-gm_1-cut'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ selectedTask: 'cut' }));

    await fireEvent.click(view.getByTestId('surface-transfer-add-tb_1-eu-central-1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ assignedRegions: 'ap-northeast-1,eu-central-1' }),
    );

    await fireEvent.click(view.getByTestId('surface-diff-file-ds_1-0'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedFile: 'policies/rate.yaml' }),
    );

    await fireEvent.click(view.getByTestId('surface-perm-cell-pm_1-dev-deploy'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ selectedGrant: 'dev:deploy' }),
    );

    const codegen = compileSurfaceToSvelte(parsed.spec, { componentName: 'H29ReleaseWorkbench' });
    expect(codegen.svelteCode).toContain('Q1 Release Schedule');
    expect(codegen.svelteCode).toContain('Canary Regions');
    expect(codegen.svelteCode).toContain('Gateway Policy Diff');
    expect(codegen.svelteCode).toContain('Deployment RBAC');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord.components)).toContain('Q1 Release Schedule');
    expect(telegram.text).toContain('Gateway Policy Diff');
    expect(whatsapp.interactive.body.text).toContain('Deployment RBAC');
  });

  it('evaluates all 8 zero-eval SemVer/IRR/Payback/Scale/FreqTable/KeyJoin/Redact/Cron stdlib functions safely', () => {
    expect(BUILTIN_SEMVER_SECURITY_STDLIB_FUNCTIONS.map((f) => f.name)).toEqual([
      '@SemverCompare',
      '@Irr',
      '@PaybackPeriod',
      '@MinMaxScale',
      '@FreqTable',
      '@KeyJoin',
      '@RedactSensitive',
      '@ParseCronSummary',
    ]);

    expect(semverCompareOpenUI('v1.4.0', '1.3.9')).toBe(1);
    expect(semverCompareOpenUI('2.0.0-rc.1', '2.0.0')).toBe(-1);
    expect(irrOpenUICashflows([-100, 110], 1)).toBe(10);
    expect(paybackPeriodOpenUICashflows([-100, 40, 80], 2)).toBe(1.75);
    expect(minMaxScaleOpenUISeries([10, 20, 30])).toEqual([0, 50, 100]);

    const orders = [
      { id: 'o1', uid: 'u1', status: 'paid' },
      { id: 'o2', uid: 'u2', status: 'paid' },
      { id: 'o3', uid: 'u1', status: 'pending' },
    ];
    const users = [
      { id: 'u1', tier: 'ent' },
      { id: 'u2', tier: 'pro' },
    ];
    expect(freqTableOpenUIRows(orders, 'status', 5, 1)).toEqual([
      { value: 'paid', count: 2, ratioPct: 66.7 },
      { value: 'pending', count: 1, ratioPct: 33.3 },
    ]);
    expect(keyJoinOpenUIRows(orders.slice(0, 2), users, 'uid', 'id')).toEqual([
      { id: 'o1', uid: 'u1', status: 'paid', tier: 'ent' },
      { id: 'o2', uid: 'u2', status: 'paid', tier: 'pro' },
    ]);
    expect(keyJoinOpenUIRows(orders, users, '__proto__', 'id')).toEqual([]);

    const scrubbed = redactSensitiveOpenUIText(
      'User alice@example.com from 10.24.8.99 token sk-1234567890abcdef',
    );
    expect(scrubbed).toContain('a***@example.com');
    expect(scrubbed).toContain('10.24.*.*');
    expect(scrubbed).toContain('sk-***[REDACTED]');
    expect(parseCronSummaryOpenUI('*/5 * * * *')).toBe('Every 5m');
    expect(parseCronSummaryOpenUI('0 9 * * 1-5')).toBe('09:00 UTC (Mon-Fri)');

    const ctx = { data: { orders, users }, params: {} };
    expect(evaluateOpenUIComputed('@SemverCompare', ['1.2.0', '1.2.0'], ctx)).toBe(0);
    expect(evaluateOpenUIComputed('@Irr', [[-100, 110], 1], ctx)).toBe(10);
    expect(evaluateOpenUIComputed('@PaybackPeriod', [[-100, 50, 50]], ctx)).toBe(2);
    expect(evaluateOpenUIComputed('@MinMaxScale', [[0, 5, 10]], ctx)).toEqual([0, 50, 100]);
    expect(evaluateOpenUIComputed('@FreqTable', ['orders', 'status'], ctx)).toHaveLength(2);
    expect(evaluateOpenUIComputed('@KeyJoin', ['orders', 'users', 'uid', 'id'], ctx)).toHaveLength(3);
    expect(evaluateOpenUIComputed('@RedactSensitive', ['Bearer secretJwtToken123'], ctx)).toBe(
      'Bearer [REDACTED]',
    );
    expect(evaluateOpenUIComputed('@ParseCronSummary', ['0 0 * * *'], ctx)).toBe(
      'Daily at 00:00 UTC',
    );
  });
});
