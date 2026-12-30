/**
 * Horizon-82: Pure-Tailwind Generative In-Canvas EnvoyGatewayCircuitBreakerExtprocCard,
 * PolarisIcebergVendedCredentialCommitCard, PyroscopeEbpfProfilerOverheadSymbolCard,
 * and ApachePinotRealtimeUpsertCompactionLagCard Surface Widgets
 * (295 Rich / 286 Chat / 307 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const envoyGatewayExtprocPostureSchema = Type.Union([
  Type.Literal('circuitbreaker-bounded-streamed-extproc-healthy'),
  Type.Literal('retry-budget-climb-or-duplex-extproc-latency-watch'),
  Type.Literal('pending-overflow-surge-or-buffered-extproc-stall-risk'),
]);

export const envoyGatewayExtprocItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    gatewayRouteBackendTarget: Type.String({ minLength: 1, maxLength: 120 }),
    pendingOverflowRatePct: Type.Number({ minimum: 0, maximum: 100 }),
    retryBudgetBurnPct: Type.Number({ minimum: 0, maximum: 100 }),
    extProcStreamP99Ms: Type.Number({ minimum: 0, maximum: 60000 }),
    posture: envoyGatewayExtprocPostureSchema,
  },
  { additionalProperties: false },
);

export const envoyGatewayCircuitBreakerExtprocCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    routes: Type.Array(envoyGatewayExtprocItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type EnvoyGatewayCircuitBreakerExtprocCardWidgetProps = Static<
  typeof envoyGatewayCircuitBreakerExtprocCardPropsSchema
>;

export interface EnvoyGatewayCircuitBreakerExtprocSummary {
  readonly routeCount: number;
  readonly overflowOrExtprocStallRiskCount: number;
  readonly maxPendingOverflowRatePct: number;
  readonly maxExtProcStreamP99Ms: number;
}

export function computeEnvoyGatewayCircuitBreakerExtprocSummary(
  routes: readonly Static<typeof envoyGatewayExtprocItemSchema>[],
): EnvoyGatewayCircuitBreakerExtprocSummary {
  let overflowOrExtprocStallRiskCount = 0;
  let maxPendingOverflowRatePct = 0;
  let maxExtProcStreamP99Ms = 0;
  for (const r of routes) {
    if (
      r.posture === 'pending-overflow-surge-or-buffered-extproc-stall-risk' ||
      r.pendingOverflowRatePct >= 2 ||
      r.retryBudgetBurnPct >= 5 ||
      r.extProcStreamP99Ms >= 25
    ) {
      overflowOrExtprocStallRiskCount += 1;
    }
    if (r.pendingOverflowRatePct > maxPendingOverflowRatePct) {
      maxPendingOverflowRatePct = r.pendingOverflowRatePct;
    }
    if (r.extProcStreamP99Ms > maxExtProcStreamP99Ms) {
      maxExtProcStreamP99Ms = r.extProcStreamP99Ms;
    }
  }
  return {
    routeCount: routes.length,
    overflowOrExtprocStallRiskCount,
    maxPendingOverflowRatePct,
    maxExtProcStreamP99Ms,
  };
}

export const polarisVendedCommitPostureSchema = Type.Union([
  Type.Literal('vended-sts-fresh-occ-commit-clean-healthy'),
  Type.Literal('sts-lease-decay-or-moderate-409-retry-watch'),
  Type.Literal('sts-expiry-imminent-or-409-commit-storm-risk'),
]);

export const polarisVendedCommitItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    catalogRealmNamespaceTable: Type.String({ minLength: 1, maxLength: 120 }),
    stsRemainingLeaseRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    commitConflict409RatePct: Type.Number({ minimum: 0, maximum: 100 }),
    cacheInvalidationQueueDepth: Type.Number({ minimum: 0, maximum: 100000 }),
    posture: polarisVendedCommitPostureSchema,
  },
  { additionalProperties: false },
);

export const polarisIcebergVendedCredentialCommitCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tables: Type.Array(polarisVendedCommitItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type PolarisIcebergVendedCredentialCommitCardWidgetProps = Static<
  typeof polarisIcebergVendedCredentialCommitCardPropsSchema
>;

export interface PolarisIcebergVendedCredentialCommitSummary {
  readonly tableCount: number;
  readonly stsExpiryOrCommitStormRiskCount: number;
  readonly minStsRemainingLeaseRatioPct: number;
  readonly maxCommitConflict409RatePct: number;
}

export function computePolarisIcebergVendedCredentialCommitSummary(
  tables: readonly Static<typeof polarisVendedCommitItemSchema>[],
): PolarisIcebergVendedCredentialCommitSummary {
  let stsExpiryOrCommitStormRiskCount = 0;
  let minStsRemainingLeaseRatioPct = tables.length > 0 ? 100 : 0;
  let maxCommitConflict409RatePct = 0;
  for (const t of tables) {
    if (
      t.posture === 'sts-expiry-imminent-or-409-commit-storm-risk' ||
      t.stsRemainingLeaseRatioPct <= 10 ||
      t.commitConflict409RatePct >= 10 ||
      t.cacheInvalidationQueueDepth > 50
    ) {
      stsExpiryOrCommitStormRiskCount += 1;
    }
    if (t.stsRemainingLeaseRatioPct < minStsRemainingLeaseRatioPct) {
      minStsRemainingLeaseRatioPct = t.stsRemainingLeaseRatioPct;
    }
    if (t.commitConflict409RatePct > maxCommitConflict409RatePct) {
      maxCommitConflict409RatePct = t.commitConflict409RatePct;
    }
  }
  return {
    tableCount: tables.length,
    stsExpiryOrCommitStormRiskCount,
    minStsRemainingLeaseRatioPct,
    maxCommitConflict409RatePct,
  };
}

export const pyroscopeEbpfOverheadPostureSchema = Type.Union([
  Type.Literal('ebpf-prime-sampling-low-overhead-symbolized-healthy'),
  Type.Literal('elevated-cpu-or-unsymbolized-jit-mapping-watch'),
  Type.Literal('ringbuf-drop-storm-or-symbol-cache-miss-risk'),
]);

export const pyroscopeEbpfOverheadItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    profilerNodePoolService: Type.String({ minLength: 1, maxLength: 120 }),
    agentCpuOverheadPct: Type.Number({ minimum: 0, maximum: 100 }),
    ringbufOrShallowStackDropPct: Type.Number({ minimum: 0, maximum: 100 }),
    unsymbolizedMappingRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: pyroscopeEbpfOverheadPostureSchema,
  },
  { additionalProperties: false },
);

export const pyroscopeEbpfProfilerOverheadSymbolCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    profilers: Type.Array(pyroscopeEbpfOverheadItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type PyroscopeEbpfProfilerOverheadSymbolCardWidgetProps = Static<
  typeof pyroscopeEbpfProfilerOverheadSymbolCardPropsSchema
>;

export interface PyroscopeEbpfProfilerOverheadSymbolSummary {
  readonly profilerCount: number;
  readonly ringbufDropOrSymbolMissRiskCount: number;
  readonly maxAgentCpuOverheadPct: number;
  readonly maxUnsymbolizedMappingRatioPct: number;
}

export function computePyroscopeEbpfProfilerOverheadSymbolSummary(
  profilers: readonly Static<typeof pyroscopeEbpfOverheadItemSchema>[],
): PyroscopeEbpfProfilerOverheadSymbolSummary {
  let ringbufDropOrSymbolMissRiskCount = 0;
  let maxAgentCpuOverheadPct = 0;
  let maxUnsymbolizedMappingRatioPct = 0;
  for (const p of profilers) {
    if (
      p.posture === 'ringbuf-drop-storm-or-symbol-cache-miss-risk' ||
      p.agentCpuOverheadPct >= 2.5 ||
      p.ringbufOrShallowStackDropPct >= 5 ||
      p.unsymbolizedMappingRatioPct >= 15
    ) {
      ringbufDropOrSymbolMissRiskCount += 1;
    }
    if (p.agentCpuOverheadPct > maxAgentCpuOverheadPct) {
      maxAgentCpuOverheadPct = p.agentCpuOverheadPct;
    }
    if (p.unsymbolizedMappingRatioPct > maxUnsymbolizedMappingRatioPct) {
      maxUnsymbolizedMappingRatioPct = p.unsymbolizedMappingRatioPct;
    }
  }
  return {
    profilerCount: profilers.length,
    ringbufDropOrSymbolMissRiskCount,
    maxAgentCpuOverheadPct,
    maxUnsymbolizedMappingRatioPct,
  };
}

export const pinotRealtimeUpsertPostureSchema = Type.Union([
  Type.Literal('upsert-pk-bounded-low-delay-compacted-healthy'),
  Type.Literal('pk-heap-climb-or-compaction-backlog-watch'),
  Type.Literal('pk-heap-oom-imminent-or-ingestion-stall-risk'),
]);

export const pinotRealtimeUpsertItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    realtimeTablePartitionGroup: Type.String({ minLength: 1, maxLength: 120 }),
    upsertPkHeapUsagePct: Type.Number({ minimum: 0, maximum: 100 }),
    realtimeIngestionDelayMs: Type.Number({ minimum: 0, maximum: 86400000 }),
    staleInvalidRecordsRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: pinotRealtimeUpsertPostureSchema,
  },
  { additionalProperties: false },
);

export const apachePinotRealtimeUpsertCompactionLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    partitions: Type.Array(pinotRealtimeUpsertItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type ApachePinotRealtimeUpsertCompactionLagCardWidgetProps = Static<
  typeof apachePinotRealtimeUpsertCompactionLagCardPropsSchema
>;

export interface ApachePinotRealtimeUpsertCompactionLagSummary {
  readonly partitionCount: number;
  readonly pkHeapOomOrLagRiskCount: number;
  readonly maxUpsertPkHeapUsagePct: number;
  readonly maxRealtimeIngestionDelayMs: number;
}

export function computeApachePinotRealtimeUpsertCompactionLagSummary(
  partitions: readonly Static<typeof pinotRealtimeUpsertItemSchema>[],
): ApachePinotRealtimeUpsertCompactionLagSummary {
  let pkHeapOomOrLagRiskCount = 0;
  let maxUpsertPkHeapUsagePct = 0;
  let maxRealtimeIngestionDelayMs = 0;
  for (const pt of partitions) {
    if (
      pt.posture === 'pk-heap-oom-imminent-or-ingestion-stall-risk' ||
      pt.upsertPkHeapUsagePct >= 85 ||
      pt.realtimeIngestionDelayMs >= 300000 ||
      pt.staleInvalidRecordsRatioPct >= 50
    ) {
      pkHeapOomOrLagRiskCount += 1;
    }
    if (pt.upsertPkHeapUsagePct > maxUpsertPkHeapUsagePct) {
      maxUpsertPkHeapUsagePct = pt.upsertPkHeapUsagePct;
    }
    if (pt.realtimeIngestionDelayMs > maxRealtimeIngestionDelayMs) {
      maxRealtimeIngestionDelayMs = pt.realtimeIngestionDelayMs;
    }
  }
  return {
    partitionCount: partitions.length,
    pkHeapOomOrLagRiskCount,
    maxUpsertPkHeapUsagePct,
    maxRealtimeIngestionDelayMs,
  };
}

export const envoyGatewayCircuitBreakerExtprocCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'envoy-gateway-circuit-breaker-extproc-card',
    dataKind: 'none',
    description:
      'CNCF Envoy Gateway BackendTrafficPolicy circuit-breaker pending overflow %, retry budget burn %, and ext_proc stream P99 latency ms card.',
    propsSchema: envoyGatewayCircuitBreakerExtprocCardPropsSchema,
    examples: [
      {
        title: 'Envoy Gateway CircuitBreaker & ext_proc Stream Monitor',
        routes: [
          {
            id: 'eg-1',
            gatewayRouteBackendTarget: 'eg-prod :: ai-chat-httproute-v2',
            pendingOverflowRatePct: 0.02,
            retryBudgetBurnPct: 0.15,
            extProcStreamP99Ms: 3.4,
            posture: 'circuitbreaker-bounded-streamed-extproc-healthy',
          },
        ],
      },
    ],
  };

export const polarisIcebergVendedCredentialCommitCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'polaris-iceberg-vended-credential-commit-card',
    dataKind: 'none',
    description:
      'Apache Polaris Iceberg REST vended STS remaining lease %, 409 OCC commit conflict rate %, and cache invalidation queue depth card.',
    propsSchema: polarisIcebergVendedCredentialCommitCardPropsSchema,
    examples: [
      {
        title: 'Apache Polaris Vended STS & Iceberg OCC Commit Monitor',
        tables: [
          {
            id: 'pol-1',
            catalogRealmNamespaceTable: 'lake-prod :: billing.ledger_events',
            stsRemainingLeaseRatioPct: 72.5,
            commitConflict409RatePct: 0.3,
            cacheInvalidationQueueDepth: 0,
            posture: 'vended-sts-fresh-occ-commit-clean-healthy',
          },
        ],
      },
    ],
  };

export const pyroscopeEbpfProfilerOverheadSymbolCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'pyroscope-ebpf-profiler-overhead-symbol-card',
    dataKind: 'none',
    description:
      'Grafana Pyroscope / OTel eBPF profiler DaemonSet CPU overhead %, perf ring-buffer stack drop %, and unsymbolized mapping ratio % card.',
    propsSchema: pyroscopeEbpfProfilerOverheadSymbolCardPropsSchema,
    examples: [
      {
        title: 'Grafana Pyroscope eBPF Overhead & Symbolization Guard',
        profilers: [
          {
            id: 'pyro-1',
            profilerNodePoolService: 'gpu-pool-eu1 :: alloy-pyroscope-ebpf',
            agentCpuOverheadPct: 0.62,
            ringbufOrShallowStackDropPct: 0.15,
            unsymbolizedMappingRatioPct: 0.8,
            posture: 'ebpf-prime-sampling-low-overhead-symbolized-healthy',
          },
        ],
      },
    ],
  };

export const apachePinotRealtimeUpsertCompactionLagCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'apache-pinot-realtime-upsert-compaction-lag-card',
    dataKind: 'none',
    description:
      'Apache Pinot Real-Time Upsert primary-key metadata heap usage %, Kafka/Kinesis ingestion delay ms, and uncompacted invalid record ratio % card.',
    propsSchema: apachePinotRealtimeUpsertCompactionLagCardPropsSchema,
    examples: [
      {
        title: 'Apache Pinot Real-Time Upsert & Compaction Lag Monitor',
        partitions: [
          {
            id: 'pinot-1',
            realtimeTablePartitionGroup: 'orders_REALTIME :: partition-group-04',
            upsertPkHeapUsagePct: 48.2,
            realtimeIngestionDelayMs: 4200,
            staleInvalidRecordsRatioPct: 11.4,
            posture: 'upsert-pk-bounded-low-delay-compacted-healthy',
          },
        ],
      },
    ],
  };

export const envoygwPolarisPyroscopePinotWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    envoyGatewayCircuitBreakerExtprocCardWidgetDefinition,
    polarisIcebergVendedCredentialCommitCardWidgetDefinition,
    pyroscopeEbpfProfilerOverheadSymbolCardWidgetDefinition,
    apachePinotRealtimeUpsertCompactionLagCardWidgetDefinition,
  ];
