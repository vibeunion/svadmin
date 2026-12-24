import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Type } from 'typebox';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createChartsSurfaceCatalog } from './charts.js';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_CERT_CRON_RISK_STDLIB_FUNCTIONS,
  certStatusOpenUI,
  checksumShortOpenUI,
  clampRangeOpenUI,
  classifyRiskSeverityBand,
  computeCertificateExpirySummary,
  computeCronJobScheduleSummary,
  computeMigrationHistorySummary,
  computeRiskMatrixSummary,
  evaluateOpenUIComputed,
  formatCronOpenUI,
  generateOpenUIAgentGuide,
  groupAvgOpenUI,
  normalizedEntropyOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  riskBandOpenUI,
  streakCountOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import { createSvarSurfaceCatalog } from './svar-catalog.js';
import type { SurfacePolicy } from './types.js';
import { createInteractiveSurfaceDefinitions } from './workflows/catalog.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-34 Lane 2: 99 Rich / 111 Total OpenUI Enterprise Widgets & 141-Function Zero-Eval Stdlib', () => {
  it('enforces zero-<style>, zero raw palettes, and zero hardcoded #hex/rgb on CertCronMigrationRiskSurfaceWidget and compileSurfaceToSvelte output', () => {
    const widgetSrc = readFileSync(
      resolve(SRC_DIR, 'components/CertCronMigrationRiskSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSrc.split('\n').length).toBeLessThanOrEqual(800);
    expect(widgetSrc).not.toContain('<style');
    expect(widgetSrc).not.toMatch(RAW_PALETTE_RE);
    expect(widgetSrc).not.toMatch(HEX_OR_RGB_RE);

    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(99);
    const svarChartsCatalog = createSvarSurfaceCatalog(
      createChartsSurfaceCatalog(createRichSurfaceCatalog()),
    );
    expect(svarChartsCatalog.widgets.length).toBeGreaterThanOrEqual(110);
    const fullInteractiveDefs = createInteractiveSurfaceDefinitions(
      [
        {
          id: 'cron.replay',
          version: 'v1',
          label: 'Replay Cron Worker',
          approval: 'confirm',
          inputSchema: Type.Object(
            {
              jobId: Type.String({ minLength: 1, maxLength: 64 }),
            },
            { additionalProperties: false },
          ),
        },
      ],
      svarChartsCatalog,
    );
    expect(fullInteractiveDefs.widgets.length).toBeGreaterThanOrEqual(111);

    const compiled = compileSurfaceToSvelte(
      {
        schemaVersion: 'surface/v1',
        catalogVersion: richDefs.version,
        surfaceId: 'h34_governance_cockpit',
        title: 'PKI, Cron, Migration & Risk Cockpit',
        layout: { type: 'grid', columns: 12, gap: 'md' },
        dataSources: [],
        widgets: [
          {
            id: 'cert_tbl',
            type: 'certificate-expiry-table',
            placement: { columnSpan: 6 },
            props: {
              title: 'TLS Certificates',
              certificates: [
                {
                  id: 'c1',
                  domain: 'api.console.internal',
                  issuer: 'LetsEncrypt',
                  protocol: 'tls',
                  daysRemaining: 45,
                  autoRenew: true,
                  status: 'valid',
                },
              ],
            },
          },
          {
            id: 'cron_card',
            type: 'cron-job-schedule-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Scheduled Jobs',
              jobs: [
                {
                  id: 'j1',
                  name: 'Ledger Sync',
                  schedule: '0 * * * *',
                  status: 'succeeded',
                },
              ],
            },
          },
          {
            id: 'mig_tbl',
            type: 'migration-history-table',
            placement: { columnSpan: 6 },
            props: {
              title: 'DDL Migrations',
              migrations: [
                {
                  version: '20261224_01',
                  name: 'add_rls_guard',
                  checksum: 'sha256:9f84c2e1',
                  status: 'applied',
                },
              ],
            },
          },
          {
            id: 'risk_card',
            type: 'risk-matrix-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Risk Matrix',
              risks: [
                {
                  id: 'r1',
                  title: 'KMS Failover Spike',
                  likelihood: 4,
                  impact: 5,
                  mitigationStatus: 'active',
                },
              ],
            },
          },
        ],
      },
      {
        componentName: 'GovernanceRiskCockpit',
      },
    );

    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('data-surface-widget="certificate-expiry-table"');
    expect(compiled.svelteCode).toContain('data-surface-widget="cron-job-schedule-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="migration-history-table"');
    expect(compiled.svelteCode).toContain('data-surface-widget="risk-matrix-card"');
  });

  it('computes accurate pure summaries and renders all 4 interactive Horizon-34 OpenUI widgets with $param / actionParam events and consumer channels', async () => {
    expect(
      computeCertificateExpirySummary([
        {
          id: 'c1',
          domain: 'a.internal',
          issuer: 'CA1',
          protocol: 'tls',
          daysRemaining: 60,
          autoRenew: true,
          status: 'valid',
        },
        {
          id: 'c2',
          domain: 'b.internal',
          issuer: 'CA2',
          protocol: 'saml',
          daysRemaining: 8,
          autoRenew: false,
          status: 'expiring-soon',
        },
        {
          id: 'c3',
          domain: 'c.internal',
          issuer: 'CA2',
          protocol: 'mtls',
          daysRemaining: -2,
          autoRenew: false,
          status: 'expired',
        },
      ]),
    ).toEqual({
      totalCertificates: 3,
      validCount: 1,
      expiringSoonCount: 1,
      expiredOrRevokedCount: 1,
      manualRenewRiskCount: 2,
      minDaysRemaining: -2,
    });

    expect(
      computeCronJobScheduleSummary([
        { id: 'j1', name: 'A', schedule: '0 * * * *', status: 'succeeded', consecutiveFailures: 0 },
        { id: 'j2', name: 'B', schedule: '*/5 * * * *', status: 'failed', consecutiveFailures: 4 },
        { id: 'j3', name: 'C', schedule: '0 2 * * *', status: 'running' },
      ]),
    ).toEqual({
      totalJobs: 3,
      succeededCount: 1,
      runningCount: 1,
      failedOrMissedCount: 1,
      pausedCount: 0,
      maxConsecutiveFailures: 4,
    });

    expect(
      computeMigrationHistorySummary([
        {
          version: 'v1',
          name: 'init',
          checksum: 'sha256:1111',
          status: 'applied',
          reversible: true,
        },
        {
          version: 'v2',
          name: 'drop_legacy',
          checksum: 'sha256:2222',
          status: 'drifted',
          reversible: false,
        },
      ]),
    ).toEqual({
      totalMigrations: 2,
      appliedCount: 1,
      pendingOrRunningCount: 0,
      failedCount: 0,
      driftedCount: 1,
      irreversibleCount: 1,
    });

    expect(classifyRiskSeverityBand(4, 4)).toBe('critical');
    expect(classifyRiskSeverityBand(3, 4)).toBe('high');
    expect(classifyRiskSeverityBand(2, 3)).toBe('medium');
    expect(classifyRiskSeverityBand(1, 2)).toBe('low');

    expect(
      computeRiskMatrixSummary([
        { id: 'r1', title: 'R1', likelihood: 4, impact: 5, mitigationStatus: 'active' },
        { id: 'r2', title: 'R2', likelihood: 3, impact: 4, mitigationStatus: 'mitigated' },
        { id: 'r3', title: 'R3', likelihood: 1, impact: 2, mitigationStatus: 'accepted' },
      ]),
    ).toEqual({
      totalRisks: 3,
      criticalCount: 1,
      highCount: 1,
      mediumCount: 0,
      lowCount: 1,
      unmitigatedHighOrCriticalCount: 1,
      maxScore: 20,
    });

    for (const wt of [
      'certificate-expiry-table',
      'cron-job-schedule-card',
      'migration-history-table',
      'risk-matrix-card',
    ]) {
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === wt)).toBe(true);
    }

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedCert = ""',
      '$cronAction = ""',
      '$selectedMigration = ""',
      '$selectedRisk = ""',
      'certs = CertificateExpiryTable("cert1", {"title":"Certificates","param":"$selectedCert","certificates":[{"id":"cert-1","domain":"api.internal","issuer":"R11","protocol":"tls","daysRemaining":12,"autoRenew":false,"status":"expiring-soon"}]})',
      'crons = CronJobScheduleCard("cron1", {"title":"Cron Jobs","actionLabel":"Replay Failed","actionParam":"$cronAction","jobs":[{"id":"cron-1","name":"Billing Settlement","schedule":"0 * * * *","status":"failed","consecutiveFailures":2}]})',
      'migs = MigrationHistoryTable("mig1", {"title":"Migrations","param":"$selectedMigration","migrations":[{"version":"20261224_01","name":"enforce_rls","checksum":"sha256:9f84c2e1b0a7","status":"applied","durationMs":210,"reversible":true}]})',
      'risks = RiskMatrixCard("risk1", {"title":"Risks","param":"$selectedRisk","risks":[{"id":"risk-1","title":"Single-AZ Redis","category":"HA","likelihood":4,"impact":4,"mitigationStatus":"active"}]})',
      'Stack("h34_live", [certs, crons, migs, risks], "Horizon 34 Surface", "column")',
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

    await fireEvent.click(view.getByTestId('surface-cert-row-cert1-cert-1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedCert: 'cert-1' }),
    );

    await fireEvent.click(view.getByTestId('surface-cron-replay-action-cron1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ cronAction: 'replay_failed' }),
    );

    await fireEvent.click(view.getByTestId('surface-migration-row-mig1-20261224_01'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedMigration: '20261224_01' }),
    );

    await fireEvent.click(view.getByTestId('surface-risk-row-risk1-risk-1'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ selectedRisk: 'risk-1' }),
    );

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord)).toContain('api.internal');
    expect(telegram.text).toContain('Billing Settlement');
    expect(whatsapp.interactive.body.text).toContain('20261224_01');
  });

  it('registers all 141 built-in extended zero-eval stdlib functions and evaluates Horizon-34 @RiskBand..@ClampRange safely', () => {
    expect(BUILTIN_CERT_CRON_RISK_STDLIB_FUNCTIONS.length).toBe(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(141);

    const guide = generateOpenUIAgentGuide();
    for (const fnName of [
      'CertificateExpiryTable',
      'CronJobScheduleCard',
      'MigrationHistoryTable',
      'RiskMatrixCard',
      '@RiskBand',
      '@FormatCron',
      '@CertStatus',
      '@ChecksumShort',
      '@StreakCount',
      '@GroupAvg',
      '@NormalizedEntropy',
      '@ClampRange',
    ]) {
      expect(guide.markdown).toContain(fnName);
    }

    expect(riskBandOpenUI(4, 5)).toBe('critical');
    expect(riskBandOpenUI(3, 4)).toBe('high');
    expect(formatCronOpenUI('*/15 * * * *')).toBe('every-15m');
    expect(formatCronOpenUI('30 2 * * *')).toBe('daily-02:30');
    expect(certStatusOpenUI(40, 14)).toBe('valid');
    expect(certStatusOpenUI(10, 14)).toBe('expiring-soon');
    expect(certStatusOpenUI(0, 14)).toBe('expired');
    expect(checksumShortOpenUI('sha256:9f84c2e1b0a71234', 8)).toBe('sha256:9f84c2e1');

    const runs = [
      { status: 'ok', latency: 30, region: 'apac', share: 50 },
      { status: 'failed', latency: 90, region: 'apac', share: 50 },
      { status: 'failed', latency: 100, region: 'eu', share: 50 },
      { status: 'failed', latency: 140, region: 'eu', share: 50 },
    ];
    expect(streakCountOpenUI(runs, 'failed', 'status')).toBe(3);
    expect(groupAvgOpenUI(runs, 'region', 'latency')).toEqual({ apac: 60, eu: 120 });
    expect(groupAvgOpenUI(runs, '__proto__', 'latency')).toEqual({});
    expect(normalizedEntropyOpenUI(runs, 'share', 3)).toBe(1);
    expect(clampRangeOpenUI(runs, 40, 110, 'latency')).toEqual([40, 90, 100, 110]);

    const ctx = { data: { runs }, params: {} };
    expect(evaluateOpenUIComputed('@RiskBand', [4, 5], ctx)).toBe('critical');
    expect(evaluateOpenUIComputed('@FormatCron', ['0 * * * *'], ctx)).toBe('hourly');
    expect(evaluateOpenUIComputed('@CertStatus', [7, 14], ctx)).toBe('expiring-soon');
    expect(
      evaluateOpenUIComputed('@ChecksumShort', ['sha256:9f84c2e1b0a71234', 6], ctx),
    ).toBe('sha256:9f84c2');
    expect(evaluateOpenUIComputed('@StreakCount', ['runs', 'failed', 'status'], ctx)).toBe(3);
    expect(evaluateOpenUIComputed('@GroupAvg', ['runs', 'region', 'latency'], ctx)).toEqual({
      apac: 60,
      eu: 120,
    });
    expect(evaluateOpenUIComputed('@NormalizedEntropy', ['runs', 'share', 3], ctx)).toBe(1);
    expect(evaluateOpenUIComputed('@ClampRange', ['runs', 40, 110, 'latency'], ctx)).toEqual([
      40, 90, 100, 110,
    ]);
  });
});
