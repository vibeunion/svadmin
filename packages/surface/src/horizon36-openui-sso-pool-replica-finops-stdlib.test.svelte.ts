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
  BUILTIN_POOL_REPLICA_FINOPS_STDLIB_FUNCTIONS,
  apdexScoreOpenUI,
  computeConnectionPoolSummary,
  computeFinopsAnomalySummary,
  computeReplicationTopologySummary,
  computeSsoFederationSummary,
  evaluateOpenUIComputed,
  formatWalLagOpenUI,
  generateOpenUIAgentGuide,
  groupCountOpenUI,
  lagSeverityOpenUI,
  minMaxNormalizeOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  poolSaturationOpenUI,
  ratePerMinuteOpenUI,
  spendVariancePctOpenUI,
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

describe('Horizon-36 Lane 2: 107 Rich / 119 Total OpenUI Enterprise Widgets & 157-Function Zero-Eval Stdlib', () => {
  it('enforces zero-<style>, zero raw palettes, and zero hardcoded #hex/rgb on SsoPoolReplicaFinOpsSurfaceWidget and compileSurfaceToSvelte output', () => {
    const widgetSrc = readFileSync(
      resolve(SRC_DIR, 'components/SsoPoolReplicaFinOpsSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSrc.split('\n').length).toBeLessThanOrEqual(800);
    expect(widgetSrc).not.toContain('<style');
    expect(widgetSrc).not.toMatch(RAW_PALETTE_RE);
    expect(widgetSrc).not.toMatch(HEX_OR_RGB_RE);

    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(107);
    const svarChartsCatalog = createSvarSurfaceCatalog(
      createChartsSurfaceCatalog(createRichSurfaceCatalog()),
    );
    expect(svarChartsCatalog.widgets.length).toBeGreaterThanOrEqual(118);
    const fullInteractiveDefs = createInteractiveSurfaceDefinitions(
      [
        {
          id: 'pool.recycle',
          version: 'v1',
          label: 'Recycle Idle Pools',
          approval: 'confirm',
          inputSchema: Type.Object(
            {
              poolId: Type.String({ minLength: 1, maxLength: 64 }),
            },
            { additionalProperties: false },
          ),
        },
      ],
      svarChartsCatalog,
    );
    expect(fullInteractiveDefs.widgets.length).toBeGreaterThanOrEqual(119);

    const compiled = compileSurfaceToSvelte(
      {
        schemaVersion: 'surface/v1',
        catalogVersion: richDefs.version,
        surfaceId: 'h36_infra_finops_cockpit',
        title: 'SSO, Connection Pool, Replication & FinOps Cockpit',
        layout: { type: 'grid', columns: 12, gap: 'md' },
        dataSources: [],
        widgets: [
          {
            id: 'sso_card',
            type: 'sso-federation-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'SSO Federation',
              connections: [
                {
                  id: 'idp-1',
                  providerName: 'Okta Workforce',
                  protocol: 'oidc',
                  domain: 'corp.acme.internal',
                  scimSyncLagMinutes: 2,
                  jitProvisioning: true,
                  status: 'healthy',
                },
              ],
            },
          },
          {
            id: 'pool_gauge',
            type: 'connection-pool-gauge',
            placement: { columnSpan: 6 },
            props: {
              title: 'PgBouncer Pools',
              pools: [
                {
                  id: 'pl-1',
                  poolName: 'pgbouncer-rw',
                  mode: 'transaction',
                  activeConnections: 160,
                  idleConnections: 20,
                  waitingClients: 4,
                  maxConnections: 200,
                },
              ],
            },
          },
          {
            id: 'rep_tbl',
            type: 'replication-topology-table',
            placement: { columnSpan: 6 },
            props: {
              title: 'Replication Topology',
              nodes: [
                {
                  id: 'nd-1',
                  nodeName: 'pg-apne1-standby',
                  region: 'ap-northeast-1',
                  role: 'sync-replica',
                  replicationLagMs: 12,
                  walBytesBehind: 32768,
                  status: 'streaming',
                },
              ],
            },
          },
          {
            id: 'fin_card',
            type: 'finops-anomaly-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Spend Anomalies',
              currency: '$',
              anomalies: [
                {
                  id: 'an-1',
                  service: 'vllm-reranker',
                  owner: 'ai-platform',
                  actualSpend: 4200,
                  expectedSpend: 2000,
                  rootCause: 'Retry amplification',
                  status: 'open',
                },
              ],
            },
          },
        ],
      },
      {
        componentName: 'SsoPoolReplicaFinOpsCockpit',
      },
    );

    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('data-surface-widget="sso-federation-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="connection-pool-gauge"');
    expect(compiled.svelteCode).toContain('data-surface-widget="replication-topology-table"');
    expect(compiled.svelteCode).toContain('data-surface-widget="finops-anomaly-card"');
  });

  it('computes accurate pure summaries and renders all 4 interactive Horizon-36 OpenUI widgets with $param / actionParam events and consumer channels', async () => {
    expect(
      computeSsoFederationSummary([
        {
          id: 'c1',
          providerName: 'Okta',
          protocol: 'oidc',
          domain: 'acme.internal',
          scimSyncLagMinutes: 3,
          jitProvisioning: true,
          status: 'healthy',
        },
        {
          id: 'c2',
          providerName: 'Entra',
          protocol: 'saml2',
          domain: 'eu.acme.internal',
          scimSyncLagMinutes: 45,
          status: 'cert-expiring',
        },
      ]),
    ).toEqual({
      totalConnections: 2,
      healthyCount: 1,
      degradedCount: 1,
      disconnectedCount: 0,
      jitEnabledCount: 1,
      maxScimLagMinutes: 45,
    });

    expect(
      computeConnectionPoolSummary([
        {
          id: 'p1',
          poolName: 'rw',
          mode: 'transaction',
          activeConnections: 90,
          idleConnections: 10,
          waitingClients: 2,
          maxConnections: 100,
        },
        {
          id: 'p2',
          poolName: 'ro',
          mode: 'session',
          activeConnections: 30,
          idleConnections: 50,
          waitingClients: 0,
          maxConnections: 100,
        },
      ]),
    ).toEqual({
      totalPools: 2,
      totalActive: 120,
      totalIdle: 60,
      totalWaiting: 2,
      totalCapacity: 200,
      overallSaturationPercent: 60,
      saturatedPoolCount: 1,
    });

    expect(
      computeReplicationTopologySummary([
        {
          id: 'n1',
          nodeName: 'pg-primary',
          region: 'apne1',
          role: 'primary',
          replicationLagMs: 0,
          walBytesBehind: 0,
          status: 'streaming',
        },
        {
          id: 'n2',
          nodeName: 'pg-eu-standby',
          region: 'euc1',
          role: 'async-replica',
          replicationLagMs: 840,
          walBytesBehind: 1048576,
          status: 'lagging',
        },
      ]),
    ).toEqual({
      totalNodes: 2,
      streamingCount: 1,
      laggingCount: 1,
      offlineCount: 0,
      maxReplicationLagMs: 840,
      totalWalBytesBehind: 1048576,
    });

    expect(
      computeFinopsAnomalySummary([
        {
          id: 'a1',
          service: 'vllm-gateway',
          owner: 'ai-infra',
          actualSpend: 3000,
          expectedSpend: 2000,
          rootCause: 'Context spike',
          status: 'open',
        },
        {
          id: 'a2',
          service: 's3-egress',
          owner: 'data-eng',
          actualSpend: 1500,
          expectedSpend: 1000,
          rootCause: 'Backfill',
          status: 'mitigated',
        },
      ]),
    ).toEqual({
      totalAnomalies: 2,
      openCount: 1,
      mitigatedCount: 1,
      totalActualSpend: 4500,
      totalExpectedSpend: 3000,
      totalExcessSpend: 1500,
      excessVariancePercent: 50,
    });

    for (const wt of [
      'sso-federation-card',
      'connection-pool-gauge',
      'replication-topology-table',
      'finops-anomaly-card',
    ]) {
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === wt)).toBe(true);
    }

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedIdp = ""',
      '$poolAction = ""',
      '$selectedNode = ""',
      '$selectedAnomaly = ""',
      'sso = SsoFederationCard("sso1", {"title":"SSO Federation","param":"$selectedIdp","connections":[{"id":"idp-okta","providerName":"Okta OIDC","protocol":"oidc","domain":"corp.acme.internal","scimSyncLagMinutes":2,"jitProvisioning":true,"status":"healthy"}]})',
      'pools = ConnectionPoolGauge("pool1", {"title":"PgBouncer Pools","actionLabel":"Recycle Idle Pools","actionParam":"$poolAction","pools":[{"id":"pool-rw","poolName":"pgbouncer-rw","mode":"transaction","activeConnections":170,"idleConnections":20,"waitingClients":5,"maxConnections":200}]})',
      'rep = ReplicationTopologyTable("rep1", {"title":"Replication Topology","param":"$selectedNode","nodes":[{"id":"node-apne1","nodeName":"pg-apne1-standby","region":"ap-northeast-1","role":"sync-replica","replicationLagMs":14,"walBytesBehind":65536,"status":"streaming"}]})',
      'fin = FinopsAnomalyCard("fin1", {"title":"FinOps Anomalies","currency":"$","param":"$selectedAnomaly","anomalies":[{"id":"anom-1","service":"vllm-batch-reranker","owner":"ai-platform","actualSpend":4800,"expectedSpend":2400,"rootCause":"Retry amplification","status":"open"}]})',
      'Stack("h36_live", [sso, pools, rep, fin], "Horizon 36 Surface", "column")',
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

    await fireEvent.click(view.getByTestId('surface-sso-row-sso1-idp-okta'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedIdp: 'idp-okta' }),
    );

    await fireEvent.click(view.getByTestId('surface-pool-action-pool1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ poolAction: 'recycle_idle_pools' }),
    );

    await fireEvent.click(view.getByTestId('surface-replica-row-rep1-node-apne1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedNode: 'node-apne1' }),
    );

    await fireEvent.click(view.getByTestId('surface-finops-row-fin1-anom-1'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ selectedAnomaly: 'anom-1' }),
    );

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord)).toContain('Okta OIDC');
    expect(telegram.text).toContain('pgbouncer-rw');
    expect(whatsapp.interactive.body.text).toContain('pg-apne1-standby');
  });

  it('registers all 157 built-in extended zero-eval stdlib functions and evaluates Horizon-36 @PoolSaturation..@MinMaxNormalize safely', () => {
    expect(BUILTIN_POOL_REPLICA_FINOPS_STDLIB_FUNCTIONS.length).toBe(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(157);

    const guide = generateOpenUIAgentGuide();
    for (const fnName of [
      'SsoFederationCard',
      'ConnectionPoolGauge',
      'ReplicationTopologyTable',
      'FinopsAnomalyCard',
      '@PoolSaturation',
      '@LagSeverity',
      '@SpendVariancePct',
      '@FormatWalLag',
      '@ApdexScore',
      '@GroupCount',
      '@RatePerMinute',
      '@MinMaxNormalize',
    ]) {
      expect(guide.markdown).toContain(fnName);
    }

    expect(poolSaturationOpenUI(50, 100, 0)).toBe('nominal');
    expect(poolSaturationOpenUI(75, 100, 0)).toBe('elevated');
    expect(poolSaturationOpenUI(88, 100, 0)).toBe('saturated');
    expect(poolSaturationOpenUI(96, 100, 8)).toBe('exhausted');
    expect(lagSeverityOpenUI(40, 250, 1000)).toBe('healthy');
    expect(lagSeverityOpenUI(400, 250, 1000)).toBe('warning');
    expect(lagSeverityOpenUI(1500, 250, 1000)).toBe('critical');
    expect(spendVariancePctOpenUI(4800, 2400)).toBe(100);
    expect(formatWalLagOpenUI(5242880, 1)).toBe('5.0 MB');
    expect(apdexScoreOpenUI(800, 150, 1000, 3)).toBe(0.875);
    expect(ratePerMinuteOpenUI(300, 30)).toBe(600);
    expect(minMaxNormalizeOpenUI([10, 20, 50], undefined, 2)).toEqual([0, 0.25, 1]);

    const rows = [
      { status: 'streaming', lag: 10 },
      { status: 'streaming', lag: 20 },
      { status: 'lagging', lag: 110 },
    ];
    expect(groupCountOpenUI(rows, 'status')).toEqual({ streaming: 2, lagging: 1 });
    expect(groupCountOpenUI(rows, '__proto__')).toEqual({});

    const ctx = { data: { rows, series: [10, 30, 50] }, params: {} };
    expect(evaluateOpenUIComputed('@PoolSaturation', [90, 100, 1], ctx)).toBe('saturated');
    expect(evaluateOpenUIComputed('@LagSeverity', [1200], ctx)).toBe('critical');
    expect(evaluateOpenUIComputed('@SpendVariancePct', [300, 200], ctx)).toBe(50);
    expect(evaluateOpenUIComputed('@FormatWalLag', [2048, 1], ctx)).toBe('2.0 KB');
    expect(evaluateOpenUIComputed('@ApdexScore', [90, 10, 100, 2], ctx)).toBe(0.95);
    expect(evaluateOpenUIComputed('@GroupCount', ['rows', 'status'], ctx)).toEqual({
      streaming: 2,
      lagging: 1,
    });
    expect(evaluateOpenUIComputed('@RatePerMinute', [120, 60], ctx)).toBe(120);
    expect(evaluateOpenUIComputed('@MinMaxNormalize', ['series', undefined, 2], ctx)).toEqual([
      0, 0.5, 1,
    ]);
  });
});
