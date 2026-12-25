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
  BUILTIN_K8S_CDN_LINEAGE_STDLIB_FUNCTIONS,
  bandwidthSavedGbOpenUI,
  cacheHitRatioOpenUI,
  computeCdnCacheSummary,
  computeDataLineageSummary,
  computeK8sWorkloadSummary,
  computeRowLevelPolicySummary,
  distinctCountOpenUI,
  evaluateOpenUIComputed,
  freshnessStatusOpenUI,
  generateOpenUIAgentGuide,
  hpaHeadroomPctOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  policyCoveragePctOpenUI,
  replicaHealthPctOpenUI,
  weightedScoreOpenUI,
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

describe('Horizon-37 Lane 2: 111 Rich / 123 Total OpenUI Cloud-Native & Data-Governance Widgets & 165-Function Zero-Eval Stdlib', () => {
  it('enforces zero-<style>, zero raw palettes, and zero hardcoded #hex/rgb on K8sCdnLineageRlsSurfaceWidget and compileSurfaceToSvelte output', () => {
    const widgetSrc = readFileSync(
      resolve(SRC_DIR, 'components/K8sCdnLineageRlsSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSrc.split('\n').length).toBeLessThanOrEqual(800);
    expect(widgetSrc).not.toContain('<style');
    expect(widgetSrc).not.toMatch(RAW_PALETTE_RE);
    expect(widgetSrc).not.toMatch(HEX_OR_RGB_RE);

    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(111);
    const svarChartsCatalog = createSvarSurfaceCatalog(
      createChartsSurfaceCatalog(createRichSurfaceCatalog()),
    );
    expect(svarChartsCatalog.widgets.length).toBeGreaterThanOrEqual(122);
    const fullInteractiveDefs = createInteractiveSurfaceDefinitions(
      [
        {
          id: 'cdn.purge',
          version: 'v1',
          label: 'Purge Edge Cache',
          approval: 'confirm',
          inputSchema: Type.Object(
            {
              popRegion: Type.String({ minLength: 1, maxLength: 64 }),
            },
            { additionalProperties: false },
          ),
        },
      ],
      svarChartsCatalog,
    );
    expect(fullInteractiveDefs.widgets.length).toBeGreaterThanOrEqual(123);

    const compiled = compileSurfaceToSvelte(
      {
        schemaVersion: 'surface/v1',
        catalogVersion: richDefs.version,
        surfaceId: 'h37_cloud_data_governance_cockpit',
        title: 'Kubernetes, Edge CDN, Data Lineage & FORCE RLS Cockpit',
        layout: { type: 'grid', columns: 12, gap: 'md' },
        dataSources: [],
        widgets: [
          {
            id: 'k8s_card',
            type: 'k8s-workload-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Cluster Workloads',
              workloads: [
                {
                  id: 'wk-1',
                  name: 'api-gateway-envoy',
                  namespace: 'prod-edge',
                  kind: 'deployment',
                  readyReplicas: 12,
                  desiredReplicas: 12,
                  maxReplicas: 24,
                  cpuPercent: 54,
                  memoryPercent: 61,
                  status: 'running',
                },
              ],
            },
          },
          {
            id: 'cdn_card',
            type: 'cdn-cache-analytics-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Edge PoP Analytics',
              regions: [
                {
                  id: 'pop-1',
                  popRegion: 'Tokyo (NRT)',
                  hitRatioPercent: 95,
                  shieldHitPercent: 99,
                  p95LatencyMs: 12,
                  totalTrafficGb: 1200,
                  status: 'optimal',
                },
              ],
            },
          },
          {
            id: 'lin_card',
            type: 'data-lineage-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Lakehouse Lineage',
              nodes: [
                {
                  id: 'lin-1',
                  assetName: 'mart.fct_daily_mrr',
                  stage: 'mart',
                  owner: 'revops',
                  freshnessLagMinutes: 8,
                  slaMinutes: 30,
                  upstreamCount: 3,
                  downstreamCount: 7,
                  status: 'fresh',
                },
              ],
            },
          },
          {
            id: 'rls_tbl',
            type: 'row-level-policy-table',
            placement: { columnSpan: 6 },
            props: {
              title: 'FORCE RLS Audit',
              policies: [
                {
                  id: 'pol-1',
                  tableName: 'public.tenant_orders',
                  policyName: 'tenant_scope_restrictive',
                  command: 'ALL',
                  mode: 'RESTRICTIVE',
                  role: 'authenticated',
                  predicateExcerpt: "tenant_id = current_setting('app.tenant_id')::uuid",
                  status: 'enforced',
                },
              ],
            },
          },
        ],
      },
      {
        componentName: 'CloudDataGovernanceCockpit',
      },
    );

    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('data-surface-widget="k8s-workload-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="cdn-cache-analytics-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="data-lineage-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="row-level-policy-table"');
  });

  it('computes deterministic summaries and renders all 4 interactive Horizon-37 OpenUI widgets with $param / actionParam events and consumer channels', async () => {
    expect(
      computeK8sWorkloadSummary([
        {
          id: 'w1',
          name: 'api-gw',
          namespace: 'prod',
          kind: 'deployment',
          readyReplicas: 6,
          desiredReplicas: 6,
          maxReplicas: 12,
          cpuPercent: 52,
          memoryPercent: 48,
          status: 'running',
        },
        {
          id: 'w2',
          name: 'reranker',
          namespace: 'prod-ai',
          kind: 'statefulset',
          readyReplicas: 2,
          desiredReplicas: 4,
          maxReplicas: 8,
          cpuPercent: 94,
          memoryPercent: 96,
          status: 'oom-killed',
        },
      ]),
    ).toEqual({
      totalWorkloads: 2,
      healthyCount: 1,
      scalingCount: 0,
      unhealthyCount: 1,
      totalReadyReplicas: 8,
      totalDesiredReplicas: 10,
      overallReadinessPercent: 80,
      maxCpuPercent: 94,
    });

    expect(
      computeCdnCacheSummary([
        {
          id: 'r1',
          popRegion: 'Tokyo',
          hitRatioPercent: 90,
          shieldHitPercent: 98,
          p95LatencyMs: 14,
          totalTrafficGb: 1000,
          status: 'optimal',
        },
        {
          id: 'r2',
          popRegion: 'Frankfurt',
          hitRatioPercent: 70,
          shieldHitPercent: 85,
          p95LatencyMs: 65,
          totalTrafficGb: 1000,
          status: 'cold-cache',
        },
      ]),
    ).toEqual({
      totalRegions: 2,
      optimalCount: 1,
      degradedCount: 1,
      weightedHitRatioPercent: 80,
      totalTrafficGb: 2000,
      totalSavedBandwidthGb: 1600,
      maxP95LatencyMs: 65,
    });

    expect(
      computeDataLineageSummary([
        {
          id: 'l1',
          assetName: 'raw.orders',
          stage: 'source',
          owner: 'data-eng',
          freshnessLagMinutes: 4,
          slaMinutes: 15,
          upstreamCount: 1,
          downstreamCount: 4,
          status: 'fresh',
        },
        {
          id: 'l2',
          assetName: 'mart.mrr',
          stage: 'mart',
          owner: 'revops',
          freshnessLagMinutes: 60,
          slaMinutes: 30,
          upstreamCount: 3,
          downstreamCount: 8,
          status: 'schema-drift',
        },
      ]),
    ).toEqual({
      totalNodes: 2,
      freshCount: 1,
      delayedCount: 0,
      brokenOrDriftCount: 1,
      breachedSlaCount: 1,
      maxFreshnessLagMinutes: 60,
    });

    expect(
      computeRowLevelPolicySummary([
        {
          id: 'p1',
          tableName: 'public.orders',
          policyName: 'tenant_rls',
          command: 'ALL',
          mode: 'RESTRICTIVE',
          role: 'authenticated',
          predicateExcerpt: 'tenant_id = auth.uid()',
          status: 'enforced',
        },
        {
          id: 'p2',
          tableName: 'public.staging_dump',
          policyName: 'legacy_open',
          command: 'SELECT',
          mode: 'PERMISSIVE',
          role: 'authenticated',
          predicateExcerpt: 'true',
          status: 'bypassed',
        },
      ]),
    ).toEqual({
      totalPolicies: 2,
      enforcedCount: 1,
      warnCount: 0,
      criticalGapCount: 1,
      restrictiveCount: 1,
      enforcementCoveragePercent: 50,
    });

    for (const wt of [
      'k8s-workload-card',
      'cdn-cache-analytics-card',
      'data-lineage-card',
      'row-level-policy-table',
    ]) {
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === wt)).toBe(true);
    }

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedWorkload = ""',
      '$cdnAction = ""',
      '$selectedLineage = ""',
      '$selectedPolicy = ""',
      'k8s = K8sWorkloadCard("k8s1", {"title":"Cluster Workloads","param":"$selectedWorkload","workloads":[{"id":"wk-api","name":"api-gateway","namespace":"prod-edge","kind":"deployment","readyReplicas":8,"desiredReplicas":8,"maxReplicas":16,"cpuPercent":62,"memoryPercent":55,"status":"running"}]})',
      'cdn = CdnCacheAnalyticsCard("cdn1", {"title":"Edge PoP Cache","actionLabel":"Purge Stale Keys","actionParam":"$cdnAction","regions":[{"id":"pop-nrt","popRegion":"Tokyo (NRT)","hitRatioPercent":94.5,"shieldHitPercent":99,"p95LatencyMs":13,"totalTrafficGb":1500,"status":"optimal"}]})',
      'lin = DataLineageCard("lin1", {"title":"Lakehouse Lineage","param":"$selectedLineage","nodes":[{"id":"node-mrr","assetName":"mart.fct_daily_mrr","stage":"mart","owner":"revops","freshnessLagMinutes":9,"slaMinutes":30,"upstreamCount":3,"downstreamCount":6,"status":"fresh"}]})',
      'rls = RowLevelPolicyTable("rls1", {"title":"FORCE RLS Policies","param":"$selectedPolicy","policies":[{"id":"pol-orders","tableName":"public.tenant_orders","policyName":"tenant_isolation","command":"ALL","mode":"RESTRICTIVE","role":"authenticated","predicateExcerpt":"tenant_id = auth_tenant_id()","status":"enforced"}]})',
      'Stack("h37_live", [k8s, cdn, lin, rls], "Horizon 37 Surface", "column")',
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

    await fireEvent.click(view.getByTestId('surface-k8s-row-k8s1-wk-api'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedWorkload: 'wk-api' }),
    );

    await fireEvent.click(view.getByTestId('surface-cdn-action-cdn1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ cdnAction: 'purge_stale_cache' }),
    );

    await fireEvent.click(view.getByTestId('surface-lineage-row-lin1-node-mrr'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedLineage: 'node-mrr' }),
    );

    await fireEvent.click(view.getByTestId('surface-rls-row-rls1-pol-orders'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ selectedPolicy: 'pol-orders' }),
    );

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord)).toContain('api-gateway');
    expect(telegram.text).toContain('Tokyo (NRT)');
    expect(whatsapp.interactive.body.text).toContain('mart.fct_daily_mrr');
  });

  it('registers all 165 built-in extended zero-eval stdlib functions and evaluates Horizon-37 @CacheHitRatio..@WeightedScore safely', () => {
    expect(BUILTIN_K8S_CDN_LINEAGE_STDLIB_FUNCTIONS.length).toBe(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(165);

    const guide = generateOpenUIAgentGuide();
    for (const fnName of [
      'K8sWorkloadCard',
      'CdnCacheAnalyticsCard',
      'DataLineageCard',
      'RowLevelPolicyTable',
      '@CacheHitRatio',
      '@ReplicaHealthPct',
      '@FreshnessStatus',
      '@BandwidthSavedGb',
      '@HpaHeadroomPct',
      '@PolicyCoveragePct',
      '@DistinctCount',
      '@WeightedScore',
    ]) {
      expect(guide.markdown).toContain(fnName);
    }

    expect(cacheHitRatioOpenUI(945, 1000)).toBe(94.5);
    expect(replicaHealthPctOpenUI(6, 8)).toBe(75);
    expect(replicaHealthPctOpenUI(0, 0)).toBe(100);
    expect(freshnessStatusOpenUI(10, 30)).toBe('healthy');
    expect(freshnessStatusOpenUI(26, 30)).toBe('warning');
    expect(freshnessStatusOpenUI(42, 30)).toBe('breached');
    expect(bandwidthSavedGbOpenUI(2000, 87.5)).toBe(1750);
    expect(hpaHeadroomPctOpenUI(6, 24)).toBe(75);
    expect(policyCoveragePctOpenUI(15, 16, 2)).toBe(93.75);

    const rows = [
      { tenantId: 't1', value: 90, weight: 3 },
      { tenantId: 't2', value: 70, weight: 1 },
      { tenantId: 't1', value: 80, weight: 0 },
    ];
    expect(distinctCountOpenUI(rows, 'tenantId')).toBe(2);
    expect(distinctCountOpenUI(rows, '__proto__')).toBe(0);
    expect(weightedScoreOpenUI(rows, 'value', 'weight')).toBe(85);
    expect(weightedScoreOpenUI(rows, '__proto__', 'weight')).toBe(0);

    const ctx = { data: { rows }, params: {} };
    expect(evaluateOpenUIComputed('@CacheHitRatio', [850, 1000], ctx)).toBe(85);
    expect(evaluateOpenUIComputed('@ReplicaHealthPct', [9, 12], ctx)).toBe(75);
    expect(evaluateOpenUIComputed('@FreshnessStatus', [45, 30], ctx)).toBe('breached');
    expect(evaluateOpenUIComputed('@BandwidthSavedGb', [500, 90], ctx)).toBe(450);
    expect(evaluateOpenUIComputed('@HpaHeadroomPct', [8, 16], ctx)).toBe(50);
    expect(evaluateOpenUIComputed('@PolicyCoveragePct', [9, 10], ctx)).toBe(90);
    expect(evaluateOpenUIComputed('@DistinctCount', ['rows', 'tenantId'], ctx)).toBe(2);
    expect(
      evaluateOpenUIComputed('@WeightedScore', ['rows', 'value', 'weight'], ctx),
    ).toBe(85);
  });
});
