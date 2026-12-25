import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_GATEWAY_VECTOR_STDLIB_FUNCTIONS,
  compressionRatioOpenUI,
  computeApiGatewayRouteSummary,
  computeAuditRetentionSummary,
  computeServiceMeshMtlsSummary,
  computeVectorIndexSummary,
  errorRatePctOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  groupMinMaxOpenUI,
  movingDeltaPctOpenUI,
  mtlsStrictPctOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  recallGapPctOpenUI,
  retentionCompliantOpenUI,
  throughputRpsOpenUI,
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

describe('Horizon-38 Wave 2: OpenUI API Gateway, Service Mesh, Vector Index & Audit Retention Widgets + Zero-Eval Stdlib', () => {
  it('enforces <= 800L, zero-<style>, zero raw palettes, and zero hardcoded #hex/rgb on GatewayMeshVectorRetentionSurfaceWidget and modularized Surface barrels', () => {
    for (const rel of [
      'components/GatewayMeshVectorRetentionSurfaceWidget.svelte',
      'gateway-mesh-vector-retention-definitions.ts',
      'codegen-gateway-mesh-widgets.ts',
      'codegen-extra-widgets.ts',
      'codegen-widgets.ts',
      'openui-streaming.ts',
      'openui.ts',
      'components/SurfaceRenderer.svelte',
    ]) {
      const content = readFileSync(resolve(SRC_DIR, rel), 'utf8');
      expect(content.split('\n').length).toBeLessThanOrEqual(800);
    }

    const widgetSrc = readFileSync(
      resolve(SRC_DIR, 'components/GatewayMeshVectorRetentionSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSrc).not.toContain('<style');
    expect(widgetSrc).not.toMatch(RAW_PALETTE_RE);
    expect(widgetSrc).not.toMatch(HEX_OR_RGB_RE);

    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(115);

    const compiled = compileSurfaceToSvelte(
      {
        schemaVersion: 'surface/v1',
        catalogVersion: richDefs.version,
        surfaceId: 'h38_gateway_mesh_vector_retention',
        title: 'API Gateway, Mesh, Vector & Audit Retention Cockpit',
        layout: { type: 'grid', columns: 12, gap: 'md' },
        dataSources: [],
        widgets: [
          {
            id: 'gw_card',
            type: 'api-gateway-route-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Edge Routes',
              routes: [
                {
                  id: 'r1',
                  routePrefix: '/v1/ai/chat',
                  upstreamService: 'llm-router',
                  method: 'POST',
                  rps: 1200,
                  error5xxPercent: 0.15,
                  p99LatencyMs: 280,
                  authMode: 'jwt-oidc',
                  rateLimitRps: 2000,
                  status: 'healthy',
                },
              ],
            },
          },
          {
            id: 'mesh_card',
            type: 'service-mesh-mtls-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Service Mesh mTLS',
              edges: [
                {
                  id: 'e1',
                  sourceService: 'gateway',
                  destinationService: 'auth-pdp',
                  namespace: 'prod',
                  mtlsMode: 'STRICT',
                  certTtlHours: 16,
                  successRatePercent: 99.95,
                  retryBudgetPercent: 3.2,
                  status: 'secured',
                },
              ],
            },
          },
          {
            id: 'vec_card',
            type: 'vector-index-health-card',
            placement: { columnSpan: 6 },
            props: {
              title: 'Vector Indexes',
              indexes: [
                {
                  id: 'v1',
                  collectionName: 'kb_chunks_v4',
                  indexType: 'HNSW',
                  dimensions: 1536,
                  vectorCount: 2500000,
                  recallAt10Percent: 98.1,
                  targetRecallPercent: 96.0,
                  memoryGb: 12.4,
                  quantization: 'fp16',
                  status: 'optimal',
                },
              ],
            },
          },
          {
            id: 'aud_tbl',
            type: 'audit-retention-policy-table',
            placement: { columnSpan: 6 },
            props: {
              title: 'WORM Audit Retention',
              streams: [
                {
                  id: 'a1',
                  logStream: 'iam.auth_events',
                  framework: 'SOC2',
                  storageTier: 'glacier-worm',
                  retentionDays: 2555,
                  requiredMinDays: 365,
                  dailyIngestGb: 11.5,
                  wormLocked: true,
                  status: 'compliant',
                },
              ],
            },
          },
        ],
      },
      { componentName: 'GatewayMeshVectorCockpit' },
    );

    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('data-surface-widget="api-gateway-route-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="service-mesh-mtls-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="vector-index-health-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="audit-retention-policy-table"');
  });

  it('computes deterministic summaries and renders all 4 interactive OpenUI widgets with $param / actionParam events and IM channels', async () => {
    expect(
      computeApiGatewayRouteSummary([
        {
          id: 'r1',
          routePrefix: '/v1/chat',
          upstreamService: 'llm',
          method: 'POST',
          rps: 800,
          error5xxPercent: 0.5,
          p99LatencyMs: 320,
          authMode: 'jwt-oidc',
          rateLimitRps: 1500,
          status: 'healthy',
        },
        {
          id: 'r2',
          routePrefix: '/v1/pay',
          upstreamService: 'ledger',
          method: 'POST',
          rps: 200,
          error5xxPercent: 3.0,
          p99LatencyMs: 980,
          authMode: 'mtls',
          rateLimitRps: 300,
          status: 'circuit-open',
        },
      ]),
    ).toEqual({
      totalRoutes: 2,
      healthyCount: 1,
      throttledCount: 0,
      circuitOpenOrDegradedCount: 1,
      totalRps: 1000,
      weightedError5xxPercent: 1,
      maxP99LatencyMs: 980,
    });

    expect(
      computeServiceMeshMtlsSummary([
        {
          id: 'e1',
          sourceService: 'gw',
          destinationService: 'pdp',
          namespace: 'prod',
          mtlsMode: 'STRICT',
          certTtlHours: 20,
          successRatePercent: 99.9,
          retryBudgetPercent: 2,
          status: 'secured',
        },
        {
          id: 'e2',
          sourceService: 'worker',
          destinationService: 'erp',
          namespace: 'prod',
          mtlsMode: 'PERMISSIVE',
          certTtlHours: 3,
          successRatePercent: 98.1,
          retryBudgetPercent: 15,
          status: 'permissive-drift',
        },
      ]),
    ).toEqual({
      totalEdges: 2,
      strictCount: 1,
      driftOrPlaintextCount: 1,
      expiringCertCount: 0,
      strictCoveragePercent: 50,
      minCertTtlHours: 3,
      avgSuccessRatePercent: 99,
    });

    expect(
      computeVectorIndexSummary([
        {
          id: 'v1',
          collectionName: 'kb_v4',
          indexType: 'HNSW',
          dimensions: 1536,
          vectorCount: 1000000,
          recallAt10Percent: 98,
          targetRecallPercent: 96,
          memoryGb: 6.5,
          quantization: 'fp16',
          status: 'optimal',
        },
        {
          id: 'v2',
          collectionName: 'tickets',
          indexType: 'IVF-PQ',
          dimensions: 768,
          vectorCount: 3000000,
          recallAt10Percent: 92,
          targetRecallPercent: 95,
          memoryGb: 3.5,
          quantization: 'int8',
          status: 'fragmented',
        },
      ]),
    ).toEqual({
      totalIndexes: 2,
      optimalCount: 1,
      degradedCount: 1,
      totalVectors: 4000000,
      totalMemoryGb: 10,
      avgRecallAt10Percent: 95,
      recallBreachCount: 1,
    });

    expect(
      computeAuditRetentionSummary([
        {
          id: 'a1',
          logStream: 'iam.auth',
          framework: 'SOC2',
          storageTier: 'glacier-worm',
          retentionDays: 2555,
          requiredMinDays: 365,
          dailyIngestGb: 10,
          wormLocked: true,
          status: 'compliant',
        },
        {
          id: 'a2',
          logStream: 'pay.vault',
          framework: 'PCI-DSS',
          storageTier: 'warm-ssd',
          retentionDays: 180,
          requiredMinDays: 365,
          dailyIngestGb: 5,
          wormLocked: false,
          status: 'retention-shortfall',
        },
      ]),
    ).toEqual({
      totalStreams: 2,
      compliantCount: 1,
      nonCompliantCount: 1,
      wormLockedCount: 1,
      wormCoveragePercent: 50,
      totalDailyIngestGb: 15,
    });

    for (const wt of [
      'api-gateway-route-card',
      'service-mesh-mtls-card',
      'vector-index-health-card',
      'audit-retention-policy-table',
    ]) {
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === wt)).toBe(true);
    }

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedRoute = ""',
      '$meshAction = ""',
      '$selectedIndex = ""',
      '$selectedStream = ""',
      'gw = ApiGatewayRouteCard("gw1", {"title":"API Gateway","param":"$selectedRoute","routes":[{"id":"rt-chat","routePrefix":"/v1/chat","upstreamService":"llm-router","method":"POST","rps":1200,"error5xxPercent":0.1,"p99LatencyMs":240,"authMode":"jwt-oidc","rateLimitRps":2000,"status":"healthy"}]})',
      'ms = ServiceMeshMtlsCard("ms1", {"title":"Mesh mTLS","actionLabel":"Rotate SVIDs","actionParam":"$meshAction","edges":[{"id":"ed-1","sourceService":"gateway","destinationService":"auth","namespace":"prod","mtlsMode":"STRICT","certTtlHours":18,"successRatePercent":99.98,"retryBudgetPercent":2.5,"status":"secured"}]})',
      'vx = VectorIndexHealthCard("vx1", {"title":"Vector Index","param":"$selectedIndex","indexes":[{"id":"ix-kb","collectionName":"kb_chunks_v4","indexType":"HNSW","dimensions":1536,"vectorCount":2500000,"recallAt10Percent":98.4,"targetRecallPercent":96,"memoryGb":14.2,"quantization":"fp16","status":"optimal"}]})',
      'ar = AuditRetentionPolicyTable("ar1", {"title":"Audit Retention","param":"$selectedStream","streams":[{"id":"st-iam","logStream":"security.iam_events","framework":"SOC2","storageTier":"glacier-worm","retentionDays":2555,"requiredMinDays":365,"dailyIngestGb":12.4,"wormLocked":true,"status":"compliant"}]})',
      'Stack("h38_infra_live", [gw, ms, vx, ar], "Horizon 38 Infra Surface", "column")',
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

    await fireEvent.click(view.getByTestId('surface-gateway-row-gw1-rt-chat'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ selectedRoute: 'rt-chat' }));

    await fireEvent.click(view.getByTestId('surface-mesh-action-ms1'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ meshAction: 'rotate_mesh_svid' }));

    await fireEvent.click(view.getByTestId('surface-vector-row-vx1-ix-kb'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ selectedIndex: 'ix-kb' }));

    await fireEvent.click(view.getByTestId('surface-retention-row-ar1-st-iam'));
    expect(onParamChange).toHaveBeenLastCalledWith(expect.objectContaining({ selectedStream: 'st-iam' }));

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord)).toContain('/v1/chat');
    expect(telegram.text).toContain('kb_chunks_v4');
    expect(whatsapp.interactive.body.text).toContain('security.iam_events');
  });

  it('registers all 8 zero-eval gateway/vector/retention stdlib functions with prototype-pollution protection', () => {
    expect(BUILTIN_GATEWAY_VECTOR_STDLIB_FUNCTIONS.length).toBe(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(173);

    const guide = generateOpenUIAgentGuide();
    for (const token of [
      'ApiGatewayRouteCard',
      'ServiceMeshMtlsCard',
      'VectorIndexHealthCard',
      'AuditRetentionPolicyTable',
      '@ErrorRatePct',
      '@RecallGapPct',
      '@RetentionCompliant',
      '@CompressionRatio',
      '@ThroughputRps',
      '@MtlsStrictPct',
      '@GroupMinMax',
      '@MovingDeltaPct',
    ]) {
      expect(guide.markdown).toContain(token);
    }

    expect(errorRatePctOpenUI(15, 3000)).toBe(0.5);
    expect(recallGapPctOpenUI(91.4, 96)).toBe(4.6);
    expect(recallGapPctOpenUI(98.2, 96)).toBe(0);
    expect(retentionCompliantOpenUI(2555, 365, true)).toBe('compliant');
    expect(retentionCompliantOpenUI(400, 365, false)).toBe('worm-unlocked');
    expect(retentionCompliantOpenUI(180, 365, true)).toBe('shortfall');
    expect(compressionRatioOpenUI(64, 16)).toBe(4);
    expect(throughputRpsOpenUI(18000, 60)).toBe(300);
    expect(mtlsStrictPctOpenUI(9, 12)).toBe(75);
    expect(movingDeltaPctOpenUI([100, 125, 100])).toEqual([25, -20]);

    const rows = [
      { tier: 'edge', latency: 12 },
      { tier: 'edge', latency: 42 },
      { tier: 'core', latency: 8 },
      { tier: '__proto__', latency: 999 },
    ];
    expect(groupMinMaxOpenUI(rows, 'tier', 'latency')).toEqual({
      edge: { min: 12, max: 42, spread: 30 },
      core: { min: 8, max: 8, spread: 0 },
    });
    expect(groupMinMaxOpenUI(rows, '__proto__', 'latency')).toEqual({});

    const ctx = { data: { rows, series: [100, 150, 120] }, params: {} };
    expect(evaluateOpenUIComputed('@ErrorRatePct', [12, 1200], ctx)).toBe(1);
    expect(evaluateOpenUIComputed('@RecallGapPct', [92, 95], ctx)).toBe(3);
    expect(evaluateOpenUIComputed('@RetentionCompliant', [730, 365, true], ctx)).toBe('compliant');
    expect(evaluateOpenUIComputed('@CompressionRatio', [32, 8], ctx)).toBe(4);
    expect(evaluateOpenUIComputed('@ThroughputRps', [6000, 30], ctx)).toBe(200);
    expect(evaluateOpenUIComputed('@MtlsStrictPct', [3, 4], ctx)).toBe(75);
    expect(evaluateOpenUIComputed('@GroupMinMax', ['rows', 'tier', 'latency'], ctx)).toEqual({
      edge: { min: 12, max: 42, spread: 30 },
      core: { min: 8, max: 8, spread: 0 },
    });
    expect(evaluateOpenUIComputed('@MovingDeltaPct', ['series'], ctx)).toEqual([50, -20]);
  });
});
