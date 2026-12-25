import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_SLO_SBOM_CHAOS_STDLIB_FUNCTIONS,
  burnRateMultiplierOpenUI,
  computeChaosExperimentSummary,
  computeQuotaEntitlementSummary,
  computeSbomVulnerabilitySummary,
  computeSloBurnRateSummary,
  cvssSeverityBandOpenUI,
  emaSeriesOpenUI,
  epssRiskTierOpenUI,
  errorBudgetRemainingPctOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  groupWeightedMeanOpenUI,
  mttrComplianceOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  quotaUtilizationPctOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import type { SurfacePolicy } from './types.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-39 Wave 2: OpenUI SRE SLO, SBOM Supply-Chain, Chaos Fault-Injection & SaaS Quota Entitlement Widgets + Zero-Eval Stdlib', () => {
  it('enforces <= 800L, zero-<style>, zero raw palettes, and zero hardcoded #hex/rgb on SloSbomChaosEntitlementSurfaceWidget and Surface barrels', () => {
    for (const rel of [
      'components/SloSbomChaosEntitlementSurfaceWidget.svelte',
      'slo-sbom-chaos-entitlement-definitions.ts',
      'codegen-slo-sbom-widgets.ts',
      'openui-slo-sbom-stdlib.ts',
      'codegen-extra-widgets.ts',
      'openui-consumer-extra-lines.ts',
      'openui-horizon-reexports.ts',
      'openui-param-widget-registry.ts',
      'openui-stdlib-barrel.ts',
      'openui-agent-guide.ts',
      'rich-definitions.ts',
      'rich.ts',
    ]) {
      const content = readFileSync(resolve(SRC_DIR, rel), 'utf8');
      expect(content.split('\n').length).toBeLessThanOrEqual(800);
    }

    const widgetSrc = readFileSync(
      resolve(SRC_DIR, 'components/SloSbomChaosEntitlementSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSrc).not.toContain('<style');
    expect(widgetSrc).not.toMatch(RAW_PALETTE_RE);
    expect(widgetSrc).not.toMatch(HEX_OR_RGB_RE);

    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(119);

    const compiled = compileSurfaceToSvelte(
      {
        schemaVersion: 'surface/v1',
        catalogVersion: richDefs.version,
        surfaceId: 'h39_slo_sbom_chaos_entitlement',
        title: 'SRE, Supply-Chain, Chaos & SaaS Entitlement Cockpit',
        layout: { type: 'grid', columns: 12, gap: 'md' },
        dataSources: [],
        widgets: [
          {
            id: 'slo_card',
            type: 'slo-burn-rate-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Service SLO Burn',
              objectives: [
                {
                  id: 's1',
                  service: 'checkout-api',
                  sloName: '99.95% Availability',
                  targetPercent: 99.95,
                  currentPercent: 99.89,
                  budgetRemainingPercent: 14.2,
                  fastBurn1h: 14.8,
                  slowBurn6h: 6.4,
                  windowDays: 30,
                  alertState: 'page-critical',
                },
              ],
            },
          },
          {
            id: 'sbom_tbl',
            type: 'sbom-vulnerability-table',
            placement: { columnSpan: 6 },
            props: {
              title: 'SBOM CVE & OpenVEX',
              packages: [
                {
                  id: 'p1',
                  packageName: 'openssl-libcrypto',
                  version: '3.2.0',
                  ecosystem: 'oci',
                  cveId: 'CVE-2026-4102',
                  cvssScore: 9.4,
                  epssPercent: 34.5,
                  vexStatus: 'affected',
                  fixVersion: '3.2.2',
                  licenseSpdx: 'Apache-2.0',
                },
              ],
            },
          },
          {
            id: 'chaos_card',
            type: 'chaos-experiment-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'GameDay Chaos Verification',
              experiments: [
                {
                  id: 'c1',
                  title: 'AZ Blackhole Failover',
                  targetService: 'pg-primary',
                  faultType: 'az-blackhole',
                  blastRadiusPercent: 33.3,
                  steadyStatePassed: true,
                  recoverySeconds: 18.4,
                  mttrTargetSeconds: 30,
                  autoAborted: false,
                  status: 'passed',
                },
              ],
            },
          },
          {
            id: 'ent_tbl',
            type: 'quota-entitlement-table',
            placement: { columnSpan: 6 },
            props: {
              title: 'Tenant SaaS Quotas',
              entitlements: [
                {
                  id: 'q1',
                  featureKey: 'ai.monthly_tokens_m',
                  featureLabel: 'Monthly AI Tokens',
                  planTier: 'enterprise',
                  usedUnits: 520,
                  limitUnits: 500,
                  unit: 'M tok',
                  enforcement: 'soft-overage',
                  resetCadence: 'monthly',
                },
              ],
            },
          },
        ],
      },
      { componentName: 'SloSbomChaosCockpit' },
    );

    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('data-surface-widget="slo-burn-rate-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="sbom-vulnerability-table"');
    expect(compiled.svelteCode).toContain('data-surface-widget="chaos-experiment-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="quota-entitlement-table"');
  });

  it('computes deterministic summaries and renders all 4 interactive OpenUI widgets with $param / actionParam events and IM channels', async () => {
    expect(
      computeSloBurnRateSummary([
        {
          id: 's1',
          service: 'checkout',
          sloName: '99.95% Avail',
          targetPercent: 99.95,
          currentPercent: 99.89,
          budgetRemainingPercent: 14.2,
          fastBurn1h: 14.8,
          slowBurn6h: 6.4,
          windowDays: 30,
          alertState: 'page-critical',
        },
        {
          id: 's2',
          service: 'search',
          sloName: '99.9% P99',
          targetPercent: 99.9,
          currentPercent: 99.96,
          budgetRemainingPercent: 60.0,
          fastBurn1h: 0.7,
          slowBurn6h: 0.8,
          windowDays: 30,
          alertState: 'healthy',
        },
      ]),
    ).toEqual({
      totalObjectives: 2,
      healthyCount: 1,
      warningCount: 0,
      pagingOrExhaustedCount: 1,
      minBudgetRemainingPercent: 14.2,
      maxFastBurn1h: 14.8,
    });

    expect(
      computeSbomVulnerabilitySummary([
        {
          id: 'p1',
          packageName: 'openssl',
          version: '3.2.0',
          ecosystem: 'oci',
          cveId: 'CVE-2026-4102',
          cvssScore: 9.4,
          epssPercent: 34.5,
          vexStatus: 'affected',
          fixVersion: '3.2.2',
          licenseSpdx: 'Apache-2.0',
        },
        {
          id: 'p2',
          packageName: 'tokio',
          version: '1.55.0',
          ecosystem: 'cargo',
          cveId: 'CVE-2026-1988',
          cvssScore: 7.5,
          epssPercent: 0.4,
          vexStatus: 'not-affected',
          licenseSpdx: 'MIT',
        },
      ]),
    ).toEqual({
      totalFindings: 2,
      criticalAffectedCount: 1,
      actionableAffectedCount: 1,
      fixedOrNotAffectedCount: 1,
      maxCvssScore: 9.4,
      maxEpssPercent: 34.5,
    });

    expect(
      computeChaosExperimentSummary([
        {
          id: 'c1',
          title: 'AZ Blackhole',
          targetService: 'pg-primary',
          faultType: 'az-blackhole',
          blastRadiusPercent: 33.3,
          steadyStatePassed: true,
          recoverySeconds: 18,
          mttrTargetSeconds: 30,
          autoAborted: false,
          status: 'passed',
        },
        {
          id: 'c2',
          title: 'Redis Latency',
          targetService: 'session-edge',
          faultType: 'network-latency',
          blastRadiusPercent: 25,
          steadyStatePassed: false,
          recoverySeconds: 42,
          mttrTargetSeconds: 20,
          autoAborted: true,
          status: 'halted',
        },
      ]),
    ).toEqual({
      totalExperiments: 2,
      passedCount: 1,
      haltedOrAbortedCount: 1,
      activeCount: 0,
      mttrBreachCount: 1,
      avgRecoverySeconds: 30,
    });

    expect(
      computeQuotaEntitlementSummary([
        {
          id: 'q1',
          featureKey: 'ai.tokens',
          featureLabel: 'AI Tokens',
          planTier: 'enterprise',
          usedUnits: 450,
          limitUnits: 500,
          unit: 'M tok',
          enforcement: 'soft-overage',
          resetCadence: 'monthly',
        },
        {
          id: 'q2',
          featureKey: 'iam.seats',
          featureLabel: 'Admin Seats',
          planTier: 'enterprise',
          usedUnits: 55,
          limitUnits: 50,
          unit: 'seats',
          enforcement: 'hard-block',
          resetCadence: 'annual',
        },
      ]),
    ).toEqual({
      totalEntitlements: 2,
      overLimitCount: 1,
      nearLimitCount: 1,
      healthyCount: 0,
      maxUtilizationPercent: 110,
    });

    for (const wt of [
      'slo-burn-rate-card',
      'sbom-vulnerability-table',
      'chaos-experiment-card',
      'quota-entitlement-table',
    ]) {
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === wt)).toBe(true);
    }

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedSlo = ""',
      '$sloFreeze = ""',
      '$selectedCve = ""',
      '$chaosHalt = ""',
      '$selectedQuota = ""',
      'sl = SloBurnRateCard("sl1", {"title":"SRE SLO Burn","param":"$selectedSlo","actionLabel":"Freeze Releases","actionParam":"$sloFreeze","objectives":[{"id":"slo-pay","service":"checkout-api","sloName":"99.95% Payment Avail","targetPercent":99.95,"currentPercent":99.89,"budgetRemainingPercent":14.2,"fastBurn1h":14.8,"slowBurn6h":6.4,"windowDays":30,"alertState":"page-critical"}]})',
      'sb = SbomVulnerabilityTable("sb1", {"title":"SBOM VEX","param":"$selectedCve","packages":[{"id":"cve-openssl","packageName":"openssl-libcrypto","version":"3.2.0","ecosystem":"oci","cveId":"CVE-2026-4102","cvssScore":9.4,"epssPercent":34.5,"vexStatus":"affected","fixVersion":"3.2.2","licenseSpdx":"Apache-2.0"}]})',
      'ch = ChaosExperimentCard("ch1", {"title":"GameDay Chaos","actionLabel":"Halt Faults","actionParam":"$chaosHalt","experiments":[{"id":"exp-az","title":"AZ Blackhole Failover","targetService":"pg-primary","faultType":"az-blackhole","blastRadiusPercent":33.3,"steadyStatePassed":true,"recoverySeconds":18.4,"mttrTargetSeconds":30,"autoAborted":false,"status":"passed"}]})',
      'qt = QuotaEntitlementTable("qt1", {"title":"SaaS Quotas","param":"$selectedQuota","entitlements":[{"id":"ent-tok","featureKey":"ai.monthly_tokens_m","featureLabel":"Monthly AI Tokens","planTier":"enterprise","usedUnits":520,"limitUnits":500,"unit":"M tok","enforcement":"soft-overage","resetCadence":"monthly"}]})',
      'Stack("h39_sre_live", [sl, sb, ch, qt], "Horizon 39 SRE & Supply-Chain Surface", "column")',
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

    await fireEvent.click(view.getByTestId('surface-slo-row-sl1-slo-pay'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ selectedSlo: 'slo-pay' }));

    await fireEvent.click(view.getByTestId('surface-slo-action-sl1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ sloFreeze: 'enforce_release_freeze' }),
    );

    await fireEvent.click(view.getByTestId('surface-sbom-row-sb1-cve-openssl'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedCve: 'cve-openssl' }),
    );

    await fireEvent.click(view.getByTestId('surface-chaos-action-ch1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ chaosHalt: 'halt_active_chaos' }),
    );

    await fireEvent.click(view.getByTestId('surface-entitlement-row-qt1-ent-tok'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ selectedQuota: 'ent-tok' }),
    );

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord)).toContain('checkout-api');
    expect(telegram.text).toContain('CVE-2026-4102');
    expect(whatsapp.interactive.body.text).toContain('Monthly AI Tokens');
  });

  it('registers all 8 zero-eval SLO/SBOM/Chaos/Quota stdlib functions with prototype-pollution protection', () => {
    expect(BUILTIN_SLO_SBOM_CHAOS_STDLIB_FUNCTIONS.length).toBe(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(181);

    const guide = generateOpenUIAgentGuide();
    for (const token of [
      'SloBurnRateCard',
      'SbomVulnerabilityTable',
      'ChaosExperimentCard',
      'QuotaEntitlementTable',
      '@ErrorBudgetRemainingPct',
      '@BurnRateMultiplier',
      '@CvssSeverityBand',
      '@QuotaUtilizationPct',
      '@MttrCompliance',
      '@EpssRiskTier',
      '@GroupWeightedMean',
      '@EmaSeries',
    ]) {
      expect(guide.markdown).toContain(token);
    }

    expect(errorBudgetRemainingPctOpenUI(99.95, 99.9)).toBe(50);
    expect(errorBudgetRemainingPctOpenUI(99.85, 99.9)).toBe(0);
    expect(burnRateMultiplierOpenUI(72, 10_000, 99.9)).toBe(7.2);
    expect(cvssSeverityBandOpenUI(0)).toBe('NONE');
    expect(cvssSeverityBandOpenUI(3.4)).toBe('LOW');
    expect(cvssSeverityBandOpenUI(6.5)).toBe('MEDIUM');
    expect(cvssSeverityBandOpenUI(8.2)).toBe('HIGH');
    expect(cvssSeverityBandOpenUI(9.8)).toBe('CRITICAL');
    expect(quotaUtilizationPctOpenUI(525, 500)).toBe(105);
    expect(mttrComplianceOpenUI(18, 30, true)).toBe('PASS');
    expect(mttrComplianceOpenUI(45, 30, true)).toBe('BREACH');
    expect(mttrComplianceOpenUI(12, 30, false)).toBe('HALTED');
    expect(epssRiskTierOpenUI(14.2, 7.5)).toBe('IMMEDIATE');
    expect(epssRiskTierOpenUI(6.0, 9.4)).toBe('IMMEDIATE');
    expect(epssRiskTierOpenUI(3.5, 7.8)).toBe('ELEVATED');
    expect(epssRiskTierOpenUI(0.3, 5.0)).toBe('ROUTINE');
    expect(emaSeriesOpenUI([100, 200, 200], 0.5)).toEqual([100, 150, 175]);

    const rows = [
      { region: 'apne1', latency: 20, rps: 300 },
      { region: 'apne1', latency: 40, rps: 100 },
      { region: 'use1', latency: 50, rps: 200 },
      { region: '__proto__', latency: 999, rps: 100 },
    ];
    expect(groupWeightedMeanOpenUI(rows, 'region', 'latency', 'rps')).toEqual({
      apne1: 25,
      use1: 50,
    });
    expect(groupWeightedMeanOpenUI(rows, '__proto__', 'latency', 'rps')).toEqual({});
    expect(emaSeriesOpenUI(rows, 0.5, '__proto__')).toEqual([]);

    const ctx = { data: { rows, series: [10, 30, 30] }, params: {} };
    expect(evaluateOpenUIComputed('@ErrorBudgetRemainingPct', [99.95, 99.9], ctx)).toBe(50);
    expect(evaluateOpenUIComputed('@BurnRateMultiplier', [15, 10_000, 99.9], ctx)).toBe(1.5);
    expect(evaluateOpenUIComputed('@CvssSeverityBand', [9.4], ctx)).toBe('CRITICAL');
    expect(evaluateOpenUIComputed('@QuotaUtilizationPct', [480, 500], ctx)).toBe(96);
    expect(evaluateOpenUIComputed('@MttrCompliance', [18, 30, true], ctx)).toBe('PASS');
    expect(evaluateOpenUIComputed('@EpssRiskTier', [22.5, 9.1], ctx)).toBe('IMMEDIATE');
    expect(
      evaluateOpenUIComputed('@GroupWeightedMean', ['rows', 'region', 'latency', 'rps'], ctx),
    ).toEqual({ apne1: 25, use1: 50 });
    expect(evaluateOpenUIComputed('@EmaSeries', ['series', 0.5], ctx)).toEqual([10, 20, 25]);
  });
});
