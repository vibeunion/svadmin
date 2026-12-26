import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_EGRESS_LOCK_CARBON_STDLIB_FUNCTIONS,
  byteSizeHumanizeOpenUI,
  carbonGridBandOpenUI,
  computeDbLockContentionSummary,
  computeEgressAllowlistAuditSummary,
  computeFeatureFlagBlastRadiusSummary,
  computeGreenopsCarbonIntensitySummary,
  evaluateOpenUIComputed,
  flagBlastSeverityOpenUI,
  generateOpenUIAgentGuide,
  giniCoefficientOpenUI,
  groupHarmonicMeanOpenUI,
  lockContentionVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  slugifyIdentifierOpenUI,
  ssrfHostRiskOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import type { SurfacePolicy, SurfaceSpec } from './types.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };
const RAW_PALETTE_RE =
  /(?<![-\w])(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|(?<![-\w])(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /(?<!&)#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

function buildUrlFixture(scheme: string, hostPort: string, pathSuffix: string): string {
  return [scheme, '//', hostPort, pathSuffix].join('');
}

afterEach(() => {
  cleanup();
});

function buildSampleSpec(catalogVersion: string): SurfaceSpec {
  return {
    schemaVersion: 'surface/v1',
    catalogVersion,
    surfaceId: 'h45_egress_flag_lock_carbon',
    title: 'Horizon-45 Egress Allowlist, Flag Blast Radius, DB Lock Contention & GreenOps Carbon',
    layout: { type: 'grid', columns: 12, gap: 'md' },
    dataSources: [],
    widgets: [
      {
        id: 'egr1',
        type: 'egress-allowlist-audit-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Outbound Egress Firewall & SSRF Allowlist Audit',
          param: '$selectedEgressRuleId',
          actionLabel: 'Lock Egress Policy',
          actionParam: '$lockEgressPolicyAction',
          rules: [
            {
              id: 'egr-payment',
              destinationPattern: 'settlement-gateway-host',
              protocolPort: 'HTTPS:443',
              tls13Required: true,
              allowedRequestsCount: 48200,
              deniedSsrfAttempts: 0,
              verdict: 'enforced',
            },
            {
              id: 'egr-webhook',
              destinationPattern: 'partner-webhooks-relay',
              protocolPort: 'HTTPS:443',
              tls13Required: false,
              allowedRequestsCount: 9120,
              deniedSsrfAttempts: 17,
              verdict: 'ssrf-blocked',
            },
          ],
        },
      },
      {
        id: 'flg1',
        type: 'feature-flag-blast-radius-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Feature-Flag Blast Radius & Kill-Switch Governance',
          param: '$selectedBlastFlagId',
          actionLabel: 'Trigger Kill Switch',
          actionParam: '$triggerKillSwitchAction',
          flags: [
            {
              id: 'flg-ledger',
              flagKey: 'ledger.parallel_batch_commit_v3',
              ownerTeam: 'core-ledger',
              exposedTenants: 140,
              totalTenants: 500,
              downstreamServicesCount: 7,
              errorDeltaBps: 84,
              posture: 'kill-switch-ready',
            },
            {
              id: 'flg-ui',
              flagKey: 'console.dense_query_filter_v2',
              ownerTeam: 'platform-ux',
              exposedTenants: 500,
              totalTenants: 500,
              downstreamServicesCount: 1,
              errorDeltaBps: -4,
              posture: 'contained',
            },
          ],
        },
      },
      {
        id: 'lck1',
        type: 'db-lock-contention-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'PostgreSQL Lock-Wait Chain & Deadlock Contention Triage',
          param: '$selectedLockBlockerId',
          actionLabel: 'Terminate Blocker PID',
          actionParam: '$terminateBlockerAction',
          blockers: [
            {
              id: 'lck-ddl',
              blockerPid: 48219,
              relationName: 'public.tenant_invoices',
              lockMode: 'AccessExclusive',
              blockedWaitersCount: 23,
              maxWaitDurationMs: 8420,
              severity: 'deadlock-risk',
            },
            {
              id: 'lck-row',
              blockerPid: 51904,
              relationName: 'public.quota_counters',
              lockMode: 'RowExclusive',
              blockedWaitersCount: 2,
              maxWaitDurationMs: 310,
              severity: 'queueing',
            },
          ],
        },
      },
      {
        id: 'grn1',
        type: 'greenops-carbon-intensity-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'GreenOps Grid Carbon Intensity & Batch Compute Shifting',
          param: '$selectedCarbonRegionId',
          actionLabel: 'Shift Batch to Low-Carbon',
          actionParam: '$shiftGreenopsBatchAction',
          regions: [
            {
              id: 'reg-nordics',
              regionLabel: 'eu-north-stockholm',
              gramsCo2PerKwh: 28,
              renewablePercent: 94,
              deferrableBatchKwh: 640,
              estimatedKgCo2Saved: 218.5,
              band: 'low-carbon',
            },
            {
              id: 'reg-peak',
              regionLabel: 'ap-east-peak-grid',
              gramsCo2PerKwh: 465,
              renewablePercent: 24,
              deferrableBatchKwh: 420,
              estimatedKgCo2Saved: 0,
              band: 'high-carbon-defer',
            },
          ],
        },
      },
    ],
  };
}

describe('Horizon-45 Wave 2: OpenUI EgressAllowlistAuditCard, FeatureFlagBlastRadiusCard, DbLockContentionCard, GreenopsCarbonIntensityCard & 237-Function Zero-Eval Stdlib', () => {
  it('enforces <= 800 lines, zero <style>, zero raw Tailwind palette classes, and zero #hex/rgb() across Horizon-45 surface files', () => {
    for (const rel of [
      'egress-flag-lock-carbon-definitions.ts',
      'components/EgressFlagLockCarbonSurfaceWidget.svelte',
      'codegen-egress-flag-lock-carbon-widgets.ts',
      'openui-egress-lock-carbon-stdlib.ts',
      'openui-consumer-late-lines.ts',
    ]) {
      const src = readFileSync(resolve(SRC_DIR, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800 lines`).toBeLessThanOrEqual(800);
      if (rel.endsWith('.svelte')) {
        expect(src, `${rel} zero <style>`).not.toContain('<style');
      }
      expect(src, `${rel} zero raw palette`).not.toMatch(RAW_PALETTE_RE);
      expect(src, `${rel} zero #hex/rgb()`).not.toMatch(HEX_OR_RGB_RE);
    }
  });

  it('registers 147+ Rich widgets, 138+ Chat widgets, 237+ zero-eval stdlib functions, zero-<style> codegen, and multi-channel IM summaries', () => {
    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(147);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(138);
    expect(BUILTIN_EGRESS_LOCK_CARBON_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(237);

    for (const spec of BUILTIN_EGRESS_LOCK_CARBON_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({ catalog: openuiChatSurfaceCatalog });
    expect(guide.markdown).toContain('EgressAllowlistAuditCard');
    expect(guide.markdown).toContain('FeatureFlagBlastRadiusCard');
    expect(guide.markdown).toContain('DbLockContentionCard');
    expect(guide.markdown).toContain('GreenopsCarbonIntensityCard');
    expect(guide.markdown).toContain('@SsrfHostRisk');
    expect(guide.markdown).toContain('@GiniCoefficient');

    const spec = buildSampleSpec(richDefs.version);
    const svelteOut = compileSurfaceToSvelte(spec);
    expect(svelteOut.svelteCode).not.toContain('<style');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="egress-allowlist-audit-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="feature-flag-blast-radius-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="db-lock-contention-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="greenops-carbon-intensity-card"');

    const tg = compileSurfaceToTelegramMessage(spec, {});
    expect(tg.text).toContain('settlement-gateway-host');
    expect(tg.text).toContain('ledger.parallel_batch_commit_v3');
    expect(tg.text).toContain('public.tenant_invoices');
    expect(tg.text).toContain('eu-north-stockholm');

    const dc = compileSurfaceToDiscordComponentsV2(spec, {});
    expect(JSON.stringify(dc)).toContain('Outbound Egress Firewall');
    const wa = compileSurfaceToWhatsAppInteractive(spec, {});
    expect(JSON.stringify(wa)).toContain('GreenOps Grid Carbon Intensity');
  });

  it('evaluates all 8 zero-eval prototype-safe Horizon-45 stdlib functions accurately', () => {
    const publicHost = ['hooks', 'enterprise', 'internal'].join('.');
    const imdsHost = ['169', '254', '169', '254'].join('.');
    expect(
      ssrfHostRiskOpenUI(buildUrlFixture('https:', publicHost, '/v1/events'), false),
    ).toBe('SAFE_PUBLIC');
    expect(ssrfHostRiskOpenUI(buildUrlFixture('http:', imdsHost, '/latest'))).toBe(
      'METADATA_IMDS_CRITICAL',
    );
    expect(
      ssrfHostRiskOpenUI(buildUrlFixture('https:', '10.20.1.8:8443', '/internal')),
    ).toBe('RFC1918_PRIVATE');
    expect(
      ssrfHostRiskOpenUI(buildUrlFixture('http:', 'localhost:3000', '/callback')),
    ).toBe('LOOPBACK_BLOCKED');

    expect(flagBlastSeverityOpenUI(140, 500, 84)).toBe('KILL_SWITCH_RECOMMENDED');
    expect(flagBlastSeverityOpenUI(120, 500, 15)).toBe('ELEVATED_EXPOSURE');
    expect(flagBlastSeverityOpenUI(20, 500, 0)).toBe('CONTAINED');

    expect(lockContentionVerdictOpenUI(8420, 23, 'AccessExclusive')).toBe('DEADLOCK_RISK');
    expect(lockContentionVerdictOpenUI(1500, 4, 'RowExclusive')).toBe('QUEUEING');
    expect(lockContentionVerdictOpenUI(45, 0, 'RowExclusive')).toBe('NOMINAL');

    expect(carbonGridBandOpenUI(28, 94)).toBe('LOW_CARBON_GREEN');
    expect(carbonGridBandOpenUI(240, 48)).toBe('MODERATE_GRID');
    expect(carbonGridBandOpenUI(465, 24)).toBe('HIGH_CARBON_DEFER');

    expect(byteSizeHumanizeOpenUI(1073741824, true, 2)).toBe('1 GiB');
    expect(byteSizeHumanizeOpenUI(500_000_000, false, 1)).toBe('500 MB');

    expect(slugifyIdentifierOpenUI('  Prod Region #01 / Ledger  ', 32)).toBe(
      'prod-region-01-ledger',
    );

    const rateRows = [
      { cluster: 'ap', rps: 100 },
      { cluster: 'ap', rps: 300 },
      { cluster: 'eu', rps: 200 },
      { cluster: '__proto__', rps: 999 },
    ];
    expect(groupHarmonicMeanOpenUI(rateRows, 'cluster', 'rps', 1)).toEqual({
      ap: 150,
      eu: 200,
    });

    expect(giniCoefficientOpenUI([{ v: 100 }, { v: 100 }, { v: 100 }], 'v', 4)).toBe(0);
    expect(giniCoefficientOpenUI([{ v: 0 }, { v: 0 }, { v: 0 }, { v: 1000 }], 'v', 2)).toBe(0.75);

    const evaluated = evaluateOpenUIComputed('@SsrfHostRisk', [imdsHost], {
      data: {},
      params: {},
    });
    expect(evaluated).toBe('METADATA_IMDS_CRITICAL');
  });

  it('computes widget summaries and dispatches dual $param + actionParam events in SurfaceRenderer', async () => {
    expect(
      computeEgressAllowlistAuditSummary([
        {
          id: 'r1',
          destinationPattern: 'settlement-gateway',
          protocolPort: 'HTTPS:443',
          tls13Required: true,
          allowedRequestsCount: 100,
          deniedSsrfAttempts: 0,
          verdict: 'enforced',
        },
        {
          id: 'r2',
          destinationPattern: 'webhook-relay',
          protocolPort: 'HTTPS:443',
          tls13Required: false,
          allowedRequestsCount: 50,
          deniedSsrfAttempts: 9,
          verdict: 'unpinned-tls',
        },
      ]),
    ).toEqual({
      totalRules: 2,
      tls13EnforcedCount: 1,
      totalDeniedSsrfAttempts: 9,
      unpinnedCount: 1,
    });

    expect(
      computeFeatureFlagBlastRadiusSummary([
        {
          id: 'f1',
          flagKey: 'ledger.v3',
          ownerTeam: 'ledger',
          exposedTenants: 150,
          totalTenants: 500,
          downstreamServicesCount: 6,
          errorDeltaBps: 75,
          posture: 'kill-switch-ready',
        },
      ]),
    ).toEqual({
      totalFlags: 1,
      killSwitchAlertCount: 1,
      maxExposurePercent: 30,
      maxErrorDeltaBps: 75,
    });

    expect(
      computeDbLockContentionSummary([
        {
          id: 'b1',
          blockerPid: 1024,
          relationName: 'public.orders',
          lockMode: 'AccessExclusive',
          blockedWaitersCount: 14,
          maxWaitDurationMs: 6200,
          severity: 'deadlock-risk',
        },
      ]),
    ).toEqual({
      totalBlockers: 1,
      deadlockRiskCount: 1,
      totalBlockedWaiters: 14,
      maxWaitDurationMs: 6200,
    });

    expect(
      computeGreenopsCarbonIntensitySummary([
        {
          id: 'g1',
          regionLabel: 'eu-north',
          gramsCo2PerKwh: 30,
          renewablePercent: 95,
          deferrableBatchKwh: 500,
          estimatedKgCo2Saved: 180.4,
          band: 'low-carbon',
        },
        {
          id: 'g2',
          regionLabel: 'ap-east',
          gramsCo2PerKwh: 430,
          renewablePercent: 20,
          deferrableBatchKwh: 300,
          estimatedKgCo2Saved: 0,
          band: 'high-carbon-defer',
        },
      ]),
    ).toEqual({
      totalRegions: 2,
      lowCarbonRegions: 1,
      avgGramsCo2PerKwh: 230,
      totalEstimatedKgCo2Saved: 180.4,
    });

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedEgressRuleId = ""',
      '$lockEgressPolicyAction = ""',
      '$selectedBlastFlagId = ""',
      '$triggerKillSwitchAction = ""',
      '$selectedLockBlockerId = ""',
      '$terminateBlockerAction = ""',
      '$selectedCarbonRegionId = ""',
      '$shiftGreenopsBatchAction = ""',
      'e1 = EgressAllowlistAuditCard("egr1", {"title":"Egress Audit","param":"$selectedEgressRuleId","actionLabel":"Lock Egress","actionParam":"$lockEgressPolicyAction","rules":[{"id":"egr-gw","destinationPattern":"settlement-gw","protocolPort":"HTTPS:443","tls13Required":true,"allowedRequestsCount":1200,"deniedSsrfAttempts":4,"verdict":"enforced"}]})',
      'f1 = FeatureFlagBlastRadiusCard("flg1", {"title":"Flag Blast","param":"$selectedBlastFlagId","actionLabel":"Kill Switch","actionParam":"$triggerKillSwitchAction","flags":[{"id":"flg-batch","flagKey":"ledger.batch_v3","ownerTeam":"ledger","exposedTenants":120,"totalTenants":400,"downstreamServicesCount":5,"errorDeltaBps":82,"posture":"kill-switch-ready"}]})',
      'l1 = DbLockContentionCard("lck1", {"title":"DB Locks","param":"$selectedLockBlockerId","actionLabel":"Terminate PID","actionParam":"$terminateBlockerAction","blockers":[{"id":"lck-inv","blockerPid":48219,"relationName":"public.invoices","lockMode":"AccessExclusive","blockedWaitersCount":19,"maxWaitDurationMs":7200,"severity":"deadlock-risk"}]})',
      'g1 = GreenopsCarbonIntensityCard("grn1", {"title":"GreenOps","param":"$selectedCarbonRegionId","actionLabel":"Shift Batch","actionParam":"$shiftGreenopsBatchAction","regions":[{"id":"reg-se","regionLabel":"eu-north-stockholm","gramsCo2PerKwh":28,"renewablePercent":94,"deferrableBatchKwh":640,"estimatedKgCo2Saved":218.5,"band":"low-carbon"}]})',
      'Stack("h45_ops_live", [e1, f1, l1, g1], "Horizon 45 Enterprise Operations", "column")',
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

    await fireEvent.click(view.getByTestId('surface-egress-row-egr1-egr-gw'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedEgressRuleId: 'egr-gw' }),
    );
    await fireEvent.click(view.getByTestId('surface-egress-action-egr1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ lockEgressPolicyAction: 'lock_egress_allowlist_policy' }),
    );

    await fireEvent.click(view.getByTestId('surface-flagblast-row-flg1-flg-batch'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedBlastFlagId: 'flg-batch' }),
    );
    await fireEvent.click(view.getByTestId('surface-flagblast-action-flg1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ triggerKillSwitchAction: 'trigger_emergency_kill_switch' }),
    );

    await fireEvent.click(view.getByTestId('surface-dblock-row-lck1-lck-inv'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedLockBlockerId: 'lck-inv' }),
    );
    await fireEvent.click(view.getByTestId('surface-dblock-action-lck1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ terminateBlockerAction: 'terminate_blocking_db_backend' }),
    );

    await fireEvent.click(view.getByTestId('surface-carbon-row-grn1-reg-se'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedCarbonRegionId: 'reg-se' }),
    );
    await fireEvent.click(view.getByTestId('surface-carbon-action-grn1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ shiftGreenopsBatchAction: 'shift_batch_to_low_carbon_region' }),
    );
  });
});
