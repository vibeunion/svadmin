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
  BUILTIN_TENANT_EXPERIMENT_STDLIB_FUNCTIONS,
  computeAbExperimentSummary,
  computeBackupSnapshotSummary,
  computeDnsRecordSummary,
  computeTenantIsolationSummary,
  confidenceBandOpenUI,
  evaluateOpenUIComputed,
  formatStorageGbOpenUI,
  generateOpenUIAgentGuide,
  groupMedianOpenUI,
  liftPercentOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  rollingDeltaOpenUI,
  rpoStatusOpenUI,
  ttlHumanizeOpenUI,
  winsorizeOpenUI,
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

describe('Horizon-35 Lane 2: 103 Rich / 115 Total OpenUI Enterprise Widgets (100+ Rich Milestone) & 149-Function Zero-Eval Stdlib', () => {
  it('enforces zero-<style>, zero raw palettes, and zero hardcoded #hex/rgb on TenantBackupDnsAbTestSurfaceWidget and compileSurfaceToSvelte output', () => {
    const widgetSrc = readFileSync(
      resolve(SRC_DIR, 'components/TenantBackupDnsAbTestSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSrc.split('\n').length).toBeLessThanOrEqual(800);
    expect(widgetSrc).not.toContain('<style');
    expect(widgetSrc).not.toMatch(RAW_PALETTE_RE);
    expect(widgetSrc).not.toMatch(HEX_OR_RGB_RE);

    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(103);
    const svarChartsCatalog = createSvarSurfaceCatalog(
      createChartsSurfaceCatalog(createRichSurfaceCatalog()),
    );
    expect(svarChartsCatalog.widgets.length).toBeGreaterThanOrEqual(114);
    const fullInteractiveDefs = createInteractiveSurfaceDefinitions(
      [
        {
          id: 'backup.drill',
          version: 'v1',
          label: 'Run Restore Drill',
          approval: 'confirm',
          inputSchema: Type.Object(
            {
              snapshotId: Type.String({ minLength: 1, maxLength: 64 }),
            },
            { additionalProperties: false },
          ),
        },
      ],
      svarChartsCatalog,
    );
    expect(fullInteractiveDefs.widgets.length).toBeGreaterThanOrEqual(115);

    const compiled = compileSurfaceToSvelte(
      {
        schemaVersion: 'surface/v1',
        catalogVersion: richDefs.version,
        surfaceId: 'h35_platform_experiment_cockpit',
        title: 'Tenant, DR Backup, DNS & Experiment Cockpit',
        layout: { type: 'grid', columns: 12, gap: 'md' },
        dataSources: [],
        widgets: [
          {
            id: 'ten_card',
            type: 'tenant-isolation-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Tenant Isolation',
              tenants: [
                {
                  id: 't1',
                  name: 'Apex Fin',
                  tier: 'enterprise',
                  isolationMode: 'dedicated-cluster',
                  kmsMode: 'byok',
                  cpuPercent: 38,
                },
              ],
            },
          },
          {
            id: 'bak_tbl',
            type: 'backup-snapshot-table',
            placement: { columnSpan: 6 },
            props: {
              title: 'DR Snapshots',
              snapshots: [
                {
                  id: 's1',
                  cluster: 'pg-primary',
                  rpoMinutes: 3,
                  sizeGb: 120,
                  encrypted: true,
                  restoreDrillStatus: 'verified',
                  status: 'ready',
                },
              ],
            },
          },
          {
            id: 'dns_tbl',
            type: 'dns-record-table',
            placement: { columnSpan: 6 },
            props: {
              title: 'DNS Zone',
              records: [
                {
                  id: 'd1',
                  recordType: 'A',
                  name: 'gateway.console.internal',
                  target: '10.42.0.18',
                  ttlSeconds: 300,
                  propagationStatus: 'propagated',
                },
              ],
            },
          },
          {
            id: 'exp_card',
            type: 'ab-experiment-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Passkey Checkout',
              experimentId: 'exp-1',
              metricLabel: 'Conversion',
              pValue: 0.01,
              verdict: 'winning',
              variants: [
                {
                  id: 'v1',
                  name: 'Control',
                  isControl: true,
                  trafficPercent: 50,
                  sampleSize: 5000,
                  conversionRatePercent: 50,
                },
                {
                  id: 'v2',
                  name: 'Passkey',
                  trafficPercent: 50,
                  sampleSize: 5000,
                  conversionRatePercent: 58,
                },
              ],
            },
          },
        ],
      },
      {
        componentName: 'TenantBackupExperimentCockpit',
      },
    );

    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('data-surface-widget="tenant-isolation-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="backup-snapshot-table"');
    expect(compiled.svelteCode).toContain('data-surface-widget="dns-record-table"');
    expect(compiled.svelteCode).toContain('data-surface-widget="ab-experiment-card"');
  });

  it('computes accurate pure summaries and renders all 4 interactive Horizon-35 OpenUI widgets with $param / actionParam events and consumer channels', async () => {
    expect(
      computeTenantIsolationSummary([
        {
          id: 't1',
          name: 'T1',
          tier: 'ent',
          isolationMode: 'dedicated-cluster',
          kmsMode: 'byok',
          cpuPercent: 40,
        },
        {
          id: 't2',
          name: 'T2',
          tier: 'pro',
          isolationMode: 'shared-rls',
          kmsMode: 'shared',
          cpuPercent: 90,
          noisyNeighborAlert: true,
        },
      ]),
    ).toEqual({
      totalTenants: 2,
      dedicatedClusterCount: 1,
      dedicatedSchemaCount: 0,
      sharedRlsCount: 1,
      byokCount: 1,
      noisyNeighborCount: 1,
      maxCpuPercent: 90,
    });

    expect(
      computeBackupSnapshotSummary([
        {
          id: 's1',
          cluster: 'pg1',
          rpoMinutes: 4,
          sizeGb: 100.25,
          encrypted: true,
          restoreDrillStatus: 'verified',
          status: 'ready',
        },
        {
          id: 's2',
          cluster: 'pg2',
          rpoMinutes: 35,
          sizeGb: 49.75,
          encrypted: false,
          restoreDrillStatus: 'failed',
          status: 'ready',
        },
      ]),
    ).toEqual({
      totalSnapshots: 2,
      readyCount: 2,
      drillVerifiedCount: 1,
      drillFailedOrCorruptedCount: 1,
      unencryptedCount: 1,
      totalSizeGb: 150,
      maxRpoMinutes: 35,
    });

    expect(
      computeDnsRecordSummary([
        {
          id: 'd1',
          recordType: 'A',
          name: 'a.internal',
          target: '10.0.0.1',
          ttlSeconds: 300,
          proxied: true,
          propagationStatus: 'propagated',
        },
        {
          id: 'd2',
          recordType: 'TXT',
          name: '_dmarc.internal',
          target: 'v=DMARC1',
          ttlSeconds: 3600,
          propagationStatus: 'mismatch',
        },
      ]),
    ).toEqual({
      totalRecords: 2,
      propagatedCount: 1,
      pendingCount: 0,
      mismatchCount: 1,
      proxiedCount: 1,
    });

    expect(
      computeAbExperimentSummary(
        [
          {
            id: 'ctrl',
            name: 'Control',
            isControl: true,
            trafficPercent: 50,
            sampleSize: 10_000,
            conversionRatePercent: 50,
          },
          {
            id: 'treat',
            name: 'Treatment',
            trafficPercent: 50,
            sampleSize: 10_000,
            conversionRatePercent: 60,
          },
        ],
        0.02,
      ),
    ).toEqual({
      variantCount: 2,
      totalSampleSize: 20_000,
      controlRatePercent: 50,
      bestVariantId: 'treat',
      bestRatePercent: 60,
      relativeLiftPercent: 20,
      statisticallySignificant: true,
    });

    for (const wt of [
      'tenant-isolation-card',
      'backup-snapshot-table',
      'dns-record-table',
      'ab-experiment-card',
    ]) {
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === wt)).toBe(true);
    }

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedTenant = ""',
      '$backupAction = ""',
      '$selectedDns = ""',
      '$selectedVariant = ""',
      'tenants = TenantIsolationCard("ten1", {"title":"Tenants","param":"$selectedTenant","tenants":[{"id":"ten-1","name":"Apex Clearing","tier":"regulated","isolationMode":"dedicated-cluster","kmsMode":"byok","cpuPercent":41}]})',
      'backups = BackupSnapshotTable("bak1", {"title":"Backups","actionLabel":"Run Restore Drill","actionParam":"$backupAction","snapshots":[{"id":"snap-1","cluster":"pg-ap-northeast","rpoMinutes":3,"sizeGb":184.5,"encrypted":true,"restoreDrillStatus":"verified","status":"ready"}]})',
      'dns = DnsRecordTable("dns1", {"title":"DNS Records","param":"$selectedDns","records":[{"id":"dns-1","recordType":"A","name":"gateway.console.internal","target":"10.42.0.18","ttlSeconds":300,"proxied":true,"propagationStatus":"propagated"}]})',
      'ab = AbExperimentCard("ab1", {"title":"Passkey Experiment","experimentId":"exp-passkey","metricLabel":"Checkout","pValue":0.012,"verdict":"winning","param":"$selectedVariant","variants":[{"id":"v-ctrl","name":"Control","isControl":true,"trafficPercent":50,"sampleSize":8000,"conversionRatePercent":60},{"id":"v-passkey","name":"Passkey","trafficPercent":50,"sampleSize":8000,"conversionRatePercent":69}]})',
      'Stack("h35_live", [tenants, backups, dns, ab], "Horizon 35 Surface", "column")',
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

    await fireEvent.click(view.getByTestId('surface-tenant-row-ten1-ten-1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedTenant: 'ten-1' }),
    );

    await fireEvent.click(view.getByTestId('surface-backup-drill-action-bak1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ backupAction: 'run_restore_drill' }),
    );

    await fireEvent.click(view.getByTestId('surface-dns-row-dns1-dns-1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedDns: 'dns-1' }),
    );

    await fireEvent.click(view.getByTestId('surface-ab-variant-ab1-v-passkey'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ selectedVariant: 'v-passkey' }),
    );

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord)).toContain('Apex Clearing');
    expect(telegram.text).toContain('pg-ap-northeast');
    expect(whatsapp.interactive.body.text).toContain('gateway.console.internal');
  });

  it('registers all 149 built-in extended zero-eval stdlib functions and evaluates Horizon-35 @LiftPercent..@Winsorize safely', () => {
    expect(BUILTIN_TENANT_EXPERIMENT_STDLIB_FUNCTIONS.length).toBe(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(149);

    const guide = generateOpenUIAgentGuide();
    for (const fnName of [
      'TenantIsolationCard',
      'BackupSnapshotTable',
      'DnsRecordTable',
      'AbExperimentCard',
      '@LiftPercent',
      '@ConfidenceBand',
      '@RpoStatus',
      '@TtlHumanize',
      '@FormatStorageGb',
      '@GroupMedian',
      '@RollingDelta',
      '@Winsorize',
    ]) {
      expect(guide.markdown).toContain(fnName);
    }

    expect(liftPercentOpenUI(69, 60)).toBe(15);
    expect(confidenceBandOpenUI(0.004)).toBe('p99-strong');
    expect(confidenceBandOpenUI(0.03)).toBe('p95-significant');
    expect(confidenceBandOpenUI(0.25)).toBe('inconclusive');
    expect(rpoStatusOpenUI(5, 15)).toBe('within-sla');
    expect(rpoStatusOpenUI(24, 15)).toBe('at-risk');
    expect(rpoStatusOpenUI(45, 15)).toBe('breached');
    expect(ttlHumanizeOpenUI(300)).toBe('5m');
    expect(ttlHumanizeOpenUI(86400)).toBe('1d');
    expect(formatStorageGbOpenUI(0.5)).toBe('512 MB');
    expect(formatStorageGbOpenUI(2048, 1)).toBe('2.0 TB');

    const rows = [
      { tier: 'ent', latency: 10 },
      { tier: 'ent', latency: 20 },
      { tier: 'ent', latency: 90 },
      { tier: 'pro', latency: 40 },
      { tier: 'pro', latency: 60 },
    ];
    expect(groupMedianOpenUI(rows, 'tier', 'latency')).toEqual({ ent: 20, pro: 50 });
    expect(groupMedianOpenUI(rows, '__proto__', 'latency')).toEqual({});
    expect(rollingDeltaOpenUI([10, 25, 22, 40])).toEqual([15, -3, 18]);
    expect(winsorizeOpenUI([1, 10, 20, 30, 500], 0.2, 0.8)).toEqual([10, 10, 20, 30, 30]);

    const ctx = { data: { rows, series: [10, 25, 22, 40] }, params: {} };
    expect(evaluateOpenUIComputed('@LiftPercent', [69, 60], ctx)).toBe(15);
    expect(evaluateOpenUIComputed('@ConfidenceBand', [0.02], ctx)).toBe('p95-significant');
    expect(evaluateOpenUIComputed('@RpoStatus', [8, 15], ctx)).toBe('within-sla');
    expect(evaluateOpenUIComputed('@TtlHumanize', [3600], ctx)).toBe('1h');
    expect(evaluateOpenUIComputed('@FormatStorageGb', [128, 1], ctx)).toBe('128.0 GB');
    expect(evaluateOpenUIComputed('@GroupMedian', ['rows', 'tier', 'latency'], ctx)).toEqual({
      ent: 20,
      pro: 50,
    });
    expect(evaluateOpenUIComputed('@RollingDelta', ['series'], ctx)).toEqual([15, -3, 18]);
    expect(
      evaluateOpenUIComputed('@Winsorize', [[1, 10, 20, 30, 500], 0.2, 0.8], ctx),
    ).toEqual([10, 10, 20, 30, 30]);
  });
});
