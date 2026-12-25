/**
 * Horizon-38: Pure-Tailwind Generative In-Canvas ApiGatewayRouteCard, ServiceMeshMtlsCard,
 * VectorIndexHealthCard, and AuditRetentionPolicyTable Surface Widgets
 * (reaching 115 Rich / 127 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const gatewayHttpMethodSchema = Type.Union([
  Type.Literal('GET'),
  Type.Literal('POST'),
  Type.Literal('PUT'),
  Type.Literal('DELETE'),
  Type.Literal('ANY'),
]);

export const gatewayAuthModeSchema = Type.Union([
  Type.Literal('jwt-oidc'),
  Type.Literal('api-key'),
  Type.Literal('mtls'),
  Type.Literal('public-waf'),
]);

export const gatewayRouteStatusSchema = Type.Union([
  Type.Literal('healthy'),
  Type.Literal('throttled'),
  Type.Literal('circuit-open'),
  Type.Literal('degraded'),
]);

export const apiGatewayRouteItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    routePrefix: Type.String({ minLength: 1, maxLength: 140 }),
    upstreamService: Type.String({ minLength: 1, maxLength: 120 }),
    method: gatewayHttpMethodSchema,
    rps: Type.Number({ minimum: 0 }),
    error5xxPercent: Type.Number({ minimum: 0, maximum: 100 }),
    p99LatencyMs: Type.Number({ minimum: 0 }),
    authMode: gatewayAuthModeSchema,
    rateLimitRps: Type.Number({ minimum: 1 }),
    status: gatewayRouteStatusSchema,
  },
  { additionalProperties: false },
);

export const apiGatewayRouteCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    routes: Type.Array(apiGatewayRouteItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const meshMtlsModeSchema = Type.Union([
  Type.Literal('STRICT'),
  Type.Literal('PERMISSIVE'),
  Type.Literal('DISABLED'),
]);

export const meshEdgeStatusSchema = Type.Union([
  Type.Literal('secured'),
  Type.Literal('expiring-cert'),
  Type.Literal('permissive-drift'),
  Type.Literal('plaintext-alert'),
]);

export const serviceMeshEdgeItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    sourceService: Type.String({ minLength: 1, maxLength: 100 }),
    destinationService: Type.String({ minLength: 1, maxLength: 100 }),
    namespace: Type.String({ minLength: 1, maxLength: 80 }),
    mtlsMode: meshMtlsModeSchema,
    certTtlHours: Type.Number({ minimum: 0 }),
    successRatePercent: Type.Number({ minimum: 0, maximum: 100 }),
    retryBudgetPercent: Type.Number({ minimum: 0, maximum: 100 }),
    status: meshEdgeStatusSchema,
  },
  { additionalProperties: false },
);

export const serviceMeshMtlsCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    edges: Type.Array(serviceMeshEdgeItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const vectorIndexAlgorithmSchema = Type.Union([
  Type.Literal('HNSW'),
  Type.Literal('IVF-PQ'),
  Type.Literal('DiskANN'),
  Type.Literal('Sparse-BM25'),
]);

export const vectorQuantizationSchema = Type.Union([
  Type.Literal('fp32'),
  Type.Literal('fp16'),
  Type.Literal('int8'),
  Type.Literal('binary'),
]);

export const vectorIndexStatusSchema = Type.Union([
  Type.Literal('optimal'),
  Type.Literal('fragmented'),
  Type.Literal('rebuilding'),
  Type.Literal('stale'),
]);

export const vectorIndexItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    collectionName: Type.String({ minLength: 1, maxLength: 120 }),
    indexType: vectorIndexAlgorithmSchema,
    dimensions: Type.Integer({ minimum: 1, maximum: 16384 }),
    vectorCount: Type.Integer({ minimum: 0 }),
    recallAt10Percent: Type.Number({ minimum: 0, maximum: 100 }),
    targetRecallPercent: Type.Number({ minimum: 0, maximum: 100 }),
    memoryGb: Type.Number({ minimum: 0 }),
    quantization: vectorQuantizationSchema,
    status: vectorIndexStatusSchema,
  },
  { additionalProperties: false },
);

export const vectorIndexHealthCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    indexes: Type.Array(vectorIndexItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const complianceFrameworkNameSchema = Type.Union([
  Type.Literal('SOC2'),
  Type.Literal('ISO27001'),
  Type.Literal('HIPAA'),
  Type.Literal('GDPR'),
  Type.Literal('PCI-DSS'),
]);

export const auditStorageTierSchema = Type.Union([
  Type.Literal('hot-nvme'),
  Type.Literal('warm-ssd'),
  Type.Literal('cold-object'),
  Type.Literal('glacier-worm'),
]);

export const auditRetentionStatusSchema = Type.Union([
  Type.Literal('compliant'),
  Type.Literal('retention-shortfall'),
  Type.Literal('worm-unlocked'),
  Type.Literal('tiering-lag'),
]);

export const auditRetentionStreamItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    logStream: Type.String({ minLength: 1, maxLength: 120 }),
    framework: complianceFrameworkNameSchema,
    storageTier: auditStorageTierSchema,
    retentionDays: Type.Integer({ minimum: 1 }),
    requiredMinDays: Type.Integer({ minimum: 1 }),
    dailyIngestGb: Type.Number({ minimum: 0 }),
    wormLocked: Type.Boolean(),
    status: auditRetentionStatusSchema,
  },
  { additionalProperties: false },
);

export const auditRetentionPolicyTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    streams: Type.Array(auditRetentionStreamItemSchema, { minItems: 1, maxItems: 50 }),
  },
  { additionalProperties: false },
);

export type ApiGatewayRouteCardWidgetProps = Static<typeof apiGatewayRouteCardPropsSchema>;
export type ServiceMeshMtlsCardWidgetProps = Static<typeof serviceMeshMtlsCardPropsSchema>;
export type VectorIndexHealthCardWidgetProps = Static<typeof vectorIndexHealthCardPropsSchema>;
export type AuditRetentionPolicyTableWidgetProps = Static<typeof auditRetentionPolicyTablePropsSchema>;

export interface ComputedApiGatewayRouteSummary {
  readonly totalRoutes: number;
  readonly healthyCount: number;
  readonly throttledCount: number;
  readonly circuitOpenOrDegradedCount: number;
  readonly totalRps: number;
  readonly weightedError5xxPercent: number;
  readonly maxP99LatencyMs: number;
}

export function computeApiGatewayRouteSummary(
  routes: ApiGatewayRouteCardWidgetProps['routes'],
): ComputedApiGatewayRouteSummary {
  let healthyCount = 0;
  let throttledCount = 0;
  let circuitOpenOrDegradedCount = 0;
  let totalRps = 0;
  let weightedErrRps = 0;
  let maxP99LatencyMs = 0;

  for (const r of routes) {
    if (r.status === 'healthy') healthyCount += 1;
    else if (r.status === 'throttled') throttledCount += 1;
    else circuitOpenOrDegradedCount += 1;

    totalRps += r.rps;
    weightedErrRps += r.rps * (r.error5xxPercent / 100);
    if (r.p99LatencyMs > maxP99LatencyMs) maxP99LatencyMs = r.p99LatencyMs;
  }

  const weightedError5xxPercent =
    totalRps > 0
      ? Number(((weightedErrRps / totalRps) * 100).toFixed(2))
      : routes.length > 0
        ? Number((routes.reduce((s, r) => s + r.error5xxPercent, 0) / routes.length).toFixed(2))
        : 0;

  return {
    totalRoutes: routes.length,
    healthyCount,
    throttledCount,
    circuitOpenOrDegradedCount,
    totalRps: Number(totalRps.toFixed(1)),
    weightedError5xxPercent,
    maxP99LatencyMs,
  };
}

export interface ComputedServiceMeshMtlsSummary {
  readonly totalEdges: number;
  readonly strictCount: number;
  readonly driftOrPlaintextCount: number;
  readonly expiringCertCount: number;
  readonly strictCoveragePercent: number;
  readonly minCertTtlHours: number;
  readonly avgSuccessRatePercent: number;
}

export function computeServiceMeshMtlsSummary(
  edges: ServiceMeshMtlsCardWidgetProps['edges'],
): ComputedServiceMeshMtlsSummary {
  let strictCount = 0;
  let driftOrPlaintextCount = 0;
  let expiringCertCount = 0;
  let minCertTtlHours = edges.length > 0 ? Number.POSITIVE_INFINITY : 0;
  let sumSuccess = 0;

  for (const e of edges) {
    if (e.mtlsMode === 'STRICT') strictCount += 1;
    if (e.status === 'permissive-drift' || e.status === 'plaintext-alert') {
      driftOrPlaintextCount += 1;
    }
    if (e.status === 'expiring-cert') expiringCertCount += 1;
    if (e.certTtlHours < minCertTtlHours) minCertTtlHours = e.certTtlHours;
    sumSuccess += e.successRatePercent;
  }

  return {
    totalEdges: edges.length,
    strictCount,
    driftOrPlaintextCount,
    expiringCertCount,
    strictCoveragePercent:
      edges.length > 0 ? Number(((strictCount / edges.length) * 100).toFixed(1)) : 0,
    minCertTtlHours: Number.isFinite(minCertTtlHours) ? minCertTtlHours : 0,
    avgSuccessRatePercent:
      edges.length > 0 ? Number((sumSuccess / edges.length).toFixed(2)) : 100,
  };
}

export interface ComputedVectorIndexSummary {
  readonly totalIndexes: number;
  readonly optimalCount: number;
  readonly degradedCount: number;
  readonly totalVectors: number;
  readonly totalMemoryGb: number;
  readonly avgRecallAt10Percent: number;
  readonly recallBreachCount: number;
}

export function computeVectorIndexSummary(
  indexes: VectorIndexHealthCardWidgetProps['indexes'],
): ComputedVectorIndexSummary {
  let optimalCount = 0;
  let degradedCount = 0;
  let totalVectors = 0;
  let totalMemoryGb = 0;
  let sumRecall = 0;
  let recallBreachCount = 0;

  for (const idx of indexes) {
    if (idx.status === 'optimal') optimalCount += 1;
    else degradedCount += 1;

    totalVectors += idx.vectorCount;
    totalMemoryGb += idx.memoryGb;
    sumRecall += idx.recallAt10Percent;
    if (idx.recallAt10Percent < idx.targetRecallPercent) recallBreachCount += 1;
  }

  return {
    totalIndexes: indexes.length,
    optimalCount,
    degradedCount,
    totalVectors,
    totalMemoryGb: Number(totalMemoryGb.toFixed(2)),
    avgRecallAt10Percent:
      indexes.length > 0 ? Number((sumRecall / indexes.length).toFixed(2)) : 0,
    recallBreachCount,
  };
}

export interface ComputedAuditRetentionSummary {
  readonly totalStreams: number;
  readonly compliantCount: number;
  readonly nonCompliantCount: number;
  readonly wormLockedCount: number;
  readonly wormCoveragePercent: number;
  readonly totalDailyIngestGb: number;
}

export function computeAuditRetentionSummary(
  streams: AuditRetentionPolicyTableWidgetProps['streams'],
): ComputedAuditRetentionSummary {
  let compliantCount = 0;
  let nonCompliantCount = 0;
  let wormLockedCount = 0;
  let totalDailyIngestGb = 0;

  for (const st of streams) {
    if (st.status === 'compliant') compliantCount += 1;
    else nonCompliantCount += 1;

    if (st.wormLocked) wormLockedCount += 1;
    totalDailyIngestGb += st.dailyIngestGb;
  }

  return {
    totalStreams: streams.length,
    compliantCount,
    nonCompliantCount,
    wormLockedCount,
    wormCoveragePercent:
      streams.length > 0 ? Number(((wormLockedCount / streams.length) * 100).toFixed(1)) : 0,
    totalDailyIngestGb: Number(totalDailyIngestGb.toFixed(2)),
  };
}

export const gatewayMeshVectorRetentionWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'api-gateway-route-card',
    dataKind: 'none',
    propsSchema: apiGatewayRouteCardPropsSchema,
    description:
      'Enterprise API Gateway upstream route health card displaying route prefixes, HTTP methods, live RPS vs rate-limit ceiling, 5xx error percentage, P99 latency ms, WAF/OIDC auth mode, circuit-breaker status, and $param route selection.',
    examples: [
      {
        title: 'Edge API Gateway Upstream Routes',
        param: '$selectedRouteId',
        routes: [
          {
            id: 'rt-v1-chat',
            routePrefix: '/v1/ai/completions',
            upstreamService: 'llm-orchestrator.prod',
            method: 'POST',
            rps: 1420,
            error5xxPercent: 0.12,
            p99LatencyMs: 310,
            authMode: 'jwt-oidc',
            rateLimitRps: 2500,
            status: 'healthy',
          },
          {
            id: 'rt-v1-billing',
            routePrefix: '/v1/billing/invoices',
            upstreamService: 'ledger-core.prod',
            method: 'ANY',
            rps: 490,
            error5xxPercent: 4.8,
            p99LatencyMs: 1240,
            authMode: 'mtls',
            rateLimitRps: 500,
            status: 'circuit-open',
          },
        ],
      },
    ],
  },
  {
    type: 'service-mesh-mtls-card',
    dataKind: 'none',
    propsSchema: serviceMeshMtlsCardPropsSchema,
    description:
      'Zero-trust service mesh mTLS & SPIFFE identity telemetry card displaying peer-to-peer service edges, STRICT/PERMISSIVE/DISABLED mTLS enforcement, certificate rotation TTL hours, success rate %, retry budget %, and $param certificate rotation trigger.',
    examples: [
      {
        title: 'Zero-Trust Service Mesh mTLS Posture',
        actionLabel: 'Rotate Expiring SVIDs',
        actionParam: '$meshCertAction',
        edges: [
          {
            id: 'edge-gw-auth',
            sourceService: 'api-gateway',
            destinationService: 'identity-pdp',
            namespace: 'prod-security',
            mtlsMode: 'STRICT',
            certTtlHours: 18,
            successRatePercent: 99.98,
            retryBudgetPercent: 4.5,
            status: 'secured',
          },
          {
            id: 'edge-worker-legacy',
            sourceService: 'billing-worker',
            destinationService: 'legacy-erp-adapter',
            namespace: 'prod-fin',
            mtlsMode: 'PERMISSIVE',
            certTtlHours: 2,
            successRatePercent: 97.4,
            retryBudgetPercent: 18.0,
            status: 'permissive-drift',
          },
        ],
      },
    ],
  },
  {
    type: 'vector-index-health-card',
    dataKind: 'none',
    propsSchema: vectorIndexHealthCardPropsSchema,
    description:
      'AI/RAG vector database index health & recall card displaying HNSW/IVF-PQ/DiskANN/Sparse-BM25 collections, dimensions, vector counts, recall@10 % vs target SLA, RAM footprint GB, quantization tier, compaction status, and $param collection selection.',
    examples: [
      {
        title: 'RAG Vector Index Recall & Memory Footprint',
        param: '$selectedVectorIndexId',
        indexes: [
          {
            id: 'idx-kb-docs',
            collectionName: 'enterprise_kb_chunks_v4',
            indexType: 'HNSW',
            dimensions: 1536,
            vectorCount: 4850000,
            recallAt10Percent: 98.4,
            targetRecallPercent: 96.0,
            memoryGb: 18.6,
            quantization: 'fp16',
            status: 'optimal',
          },
          {
            id: 'idx-tickets',
            collectionName: 'support_ticket_archive',
            indexType: 'IVF-PQ',
            dimensions: 1024,
            vectorCount: 12400000,
            recallAt10Percent: 91.2,
            targetRecallPercent: 95.0,
            memoryGb: 9.4,
            quantization: 'int8',
            status: 'fragmented',
          },
        ],
      },
    ],
  },
  {
    type: 'audit-retention-policy-table',
    dataKind: 'none',
    propsSchema: auditRetentionPolicyTablePropsSchema,
    description:
      'Immutable compliance audit log retention & WORM lock matrix displaying log streams, regulatory frameworks (SOC2/ISO27001/HIPAA/GDPR/PCI-DSS), storage tiers, configured vs required retention days, daily ingest GB, WORM lock status, and $param stream inspection.',
    examples: [
      {
        title: 'Immutable Audit Log Retention & WORM Governance',
        param: '$selectedAuditStreamId',
        streams: [
          {
            id: 'aud-auth-events',
            logStream: 'security.iam_auth_events',
            framework: 'SOC2',
            storageTier: 'glacier-worm',
            retentionDays: 2555,
            requiredMinDays: 365,
            dailyIngestGb: 14.2,
            wormLocked: true,
            status: 'compliant',
          },
          {
            id: 'aud-card-vault',
            logStream: 'payments.token_vault_access',
            framework: 'PCI-DSS',
            storageTier: 'warm-ssd',
            retentionDays: 180,
            requiredMinDays: 365,
            dailyIngestGb: 6.8,
            wormLocked: false,
            status: 'retention-shortfall',
          },
        ],
      },
    ],
  },
];
