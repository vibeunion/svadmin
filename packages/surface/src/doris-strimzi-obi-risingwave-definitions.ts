/**
 * Horizon-90: Pure-Tailwind Generative In-Canvas DorisComputeVaultFileCacheCard,
 * StrimziKraftNodepoolQuorumCard, OtelEbpfObiCapabilityTraceCard,
 * and RisingwaveHummockL0CompactionStallCard Surface Widgets
 * (327 Rich / 318 Chat / 339 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const dorisComputeVaultFileCachePostureSchema = Type.Union([
  Type.Literal('vault-filecache-fdb-healthy'),
  Type.Literal('pre-evict-hysteresis-or-static-key-watch'),
  Type.Literal('filecache-thrashing-or-cold-storm-risk'),
]);

export const dorisComputeVaultItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    computeGroupVaultName: Type.String({ minLength: 1, maxLength: 160 }),
    cacheDiskUtilPct: Type.Number({ minimum: 0, maximum: 100 }),
    fdbMetaLatencyMs: Type.Number({ minimum: 0, maximum: 60_000 }),
    coldReadMissPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: dorisComputeVaultFileCachePostureSchema,
  },
  { additionalProperties: false },
);

export const dorisComputeVaultFileCacheCardPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    param: Type.Optional(paramRefSchema),
    actionParam: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 64 })),
    vaultClusters: Type.Array(dorisComputeVaultItemSchema, { minItems: 1, maxItems: 32 }),
  },
  { additionalProperties: false },
);

export type DorisComputeVaultItem = Static<typeof dorisComputeVaultItemSchema>;
export type DorisComputeVaultFileCacheCardWidgetProps = Static<
  typeof dorisComputeVaultFileCacheCardPropsSchema
>;

export interface DorisComputeVaultFileCacheSummary {
  readonly clusterCount: number;
  readonly thrashingOrColdStormRiskCount: number;
  readonly maxCacheDiskUtilPct: number;
  readonly maxFdbMetaLatencyMs: number;
}

export function computeDorisComputeVaultFileCacheSummary(
  vaultClusters: readonly DorisComputeVaultItem[],
): DorisComputeVaultFileCacheSummary {
  let thrashingOrColdStormRiskCount = 0;
  let maxCacheDiskUtilPct = 0;
  let maxFdbMetaLatencyMs = 0;
  for (const item of vaultClusters) {
    if (item.posture === 'filecache-thrashing-or-cold-storm-risk') {
      thrashingOrColdStormRiskCount += 1;
    }
    if (item.cacheDiskUtilPct > maxCacheDiskUtilPct) {
      maxCacheDiskUtilPct = item.cacheDiskUtilPct;
    }
    if (item.fdbMetaLatencyMs > maxFdbMetaLatencyMs) {
      maxFdbMetaLatencyMs = item.fdbMetaLatencyMs;
    }
  }
  return {
    clusterCount: vaultClusters.length,
    thrashingOrColdStormRiskCount,
    maxCacheDiskUtilPct: Number(maxCacheDiskUtilPct.toFixed(2)),
    maxFdbMetaLatencyMs: Number(maxFdbMetaLatencyMs.toFixed(2)),
  };
}

export const strimziKraftNodepoolQuorumPostureSchema = Type.Union([
  Type.Literal('kraft-dedicated-quorum-isr-healthy'),
  Type.Literal('rolling-urp-or-rebalance-watch'),
  Type.Literal('combined-quorum-starvation-or-isr-loss-risk'),
]);

export const strimziKraftNodepoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterNodepoolRole: Type.String({ minLength: 1, maxLength: 160 }),
    quorumFetchLagMs: Type.Number({ minimum: 0, maximum: 120_000 }),
    underMinIsrPartitions: Type.Integer({ minimum: 0, maximum: 100_000 }),
    pendingRebalanceMovements: Type.Integer({ minimum: 0, maximum: 100_000 }),
    posture: strimziKraftNodepoolQuorumPostureSchema,
  },
  { additionalProperties: false },
);

export const strimziKraftNodepoolQuorumCardPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    param: Type.Optional(paramRefSchema),
    actionParam: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 64 })),
    nodepools: Type.Array(strimziKraftNodepoolItemSchema, { minItems: 1, maxItems: 32 }),
  },
  { additionalProperties: false },
);

export type StrimziKraftNodepoolItem = Static<typeof strimziKraftNodepoolItemSchema>;
export type StrimziKraftNodepoolQuorumCardWidgetProps = Static<
  typeof strimziKraftNodepoolQuorumCardPropsSchema
>;

export interface StrimziKraftNodepoolQuorumSummary {
  readonly nodepoolCount: number;
  readonly quorumStarvationOrIsrLossRiskCount: number;
  readonly maxQuorumFetchLagMs: number;
  readonly totalUnderMinIsrPartitions: number;
}

export function computeStrimziKraftNodepoolQuorumSummary(
  nodepools: readonly StrimziKraftNodepoolItem[],
): StrimziKraftNodepoolQuorumSummary {
  let quorumStarvationOrIsrLossRiskCount = 0;
  let maxQuorumFetchLagMs = 0;
  let totalUnderMinIsrPartitions = 0;
  for (const item of nodepools) {
    if (item.posture === 'combined-quorum-starvation-or-isr-loss-risk') {
      quorumStarvationOrIsrLossRiskCount += 1;
    }
    if (item.quorumFetchLagMs > maxQuorumFetchLagMs) {
      maxQuorumFetchLagMs = item.quorumFetchLagMs;
    }
    totalUnderMinIsrPartitions += item.underMinIsrPartitions;
  }
  return {
    nodepoolCount: nodepools.length,
    quorumStarvationOrIsrLossRiskCount,
    maxQuorumFetchLagMs: Number(maxQuorumFetchLagMs.toFixed(2)),
    totalUnderMinIsrPartitions,
  };
}

export const otelEbpfObiCapabilityTracePostureSchema = Type.Union([
  Type.Literal('least-priv-bpf-low-cardinality-healthy'),
  Type.Literal('heuristic-route-or-socket-filter-watch'),
  Type.Literal('ringbuf-drop-or-route-cardinality-explosion-risk'),
]);

export const otelEbpfObiCollectorItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    nodeDaemonsetKernel: Type.String({ minLength: 1, maxLength: 160 }),
    ringbufDropPct: Type.Number({ minimum: 0, maximum: 100 }),
    activeRouteCardinality: Type.Integer({ minimum: 0, maximum: 1_000_000 }),
    traceparentCoveragePct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: otelEbpfObiCapabilityTracePostureSchema,
  },
  { additionalProperties: false },
);

export const otelEbpfObiCapabilityTraceCardPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    param: Type.Optional(paramRefSchema),
    actionParam: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 64 })),
    collectors: Type.Array(otelEbpfObiCollectorItemSchema, { minItems: 1, maxItems: 32 }),
  },
  { additionalProperties: false },
);

export type OtelEbpfObiCollectorItem = Static<typeof otelEbpfObiCollectorItemSchema>;
export type OtelEbpfObiCapabilityTraceCardWidgetProps = Static<
  typeof otelEbpfObiCapabilityTraceCardPropsSchema
>;

export interface OtelEbpfObiCapabilityTraceSummary {
  readonly collectorCount: number;
  readonly ringbufDropOrCardinalityRiskCount: number;
  readonly maxRingbufDropPct: number;
  readonly maxActiveRouteCardinality: number;
}

export function computeOtelEbpfObiCapabilityTraceSummary(
  collectors: readonly OtelEbpfObiCollectorItem[],
): OtelEbpfObiCapabilityTraceSummary {
  let ringbufDropOrCardinalityRiskCount = 0;
  let maxRingbufDropPct = 0;
  let maxActiveRouteCardinality = 0;
  for (const item of collectors) {
    if (item.posture === 'ringbuf-drop-or-route-cardinality-explosion-risk') {
      ringbufDropOrCardinalityRiskCount += 1;
    }
    if (item.ringbufDropPct > maxRingbufDropPct) {
      maxRingbufDropPct = item.ringbufDropPct;
    }
    if (item.activeRouteCardinality > maxActiveRouteCardinality) {
      maxActiveRouteCardinality = item.activeRouteCardinality;
    }
  }
  return {
    collectorCount: collectors.length,
    ringbufDropOrCardinalityRiskCount,
    maxRingbufDropPct: Number(maxRingbufDropPct.toFixed(2)),
    maxActiveRouteCardinality,
  };
}

export const risingwaveHummockL0CompactionPostureSchema = Type.Union([
  Type.Literal('chandy-lamport-hummock-l0-healthy'),
  Type.Literal('l0-sublevel-accumulation-or-barrier-watch'),
  Type.Literal('l0-write-stall-128-or-barrier-timeout-risk'),
]);

export const risingwaveHummockDatabaseItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    databaseCompactorGroup: Type.String({ minLength: 1, maxLength: 160 }),
    l0OverlappingSubLevels: Type.Integer({ minimum: 0, maximum: 4096 }),
    barrierLatencyMs: Type.Number({ minimum: 0, maximum: 300_000 }),
    pendingCompactionGb: Type.Number({ minimum: 0, maximum: 100_000 }),
    posture: risingwaveHummockL0CompactionPostureSchema,
  },
  { additionalProperties: false },
);

export const risingwaveHummockL0CompactionStallCardPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    param: Type.Optional(paramRefSchema),
    actionParam: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 64 })),
    databases: Type.Array(risingwaveHummockDatabaseItemSchema, { minItems: 1, maxItems: 32 }),
  },
  { additionalProperties: false },
);

export type RisingwaveHummockDatabaseItem = Static<typeof risingwaveHummockDatabaseItemSchema>;
export type RisingwaveHummockL0CompactionStallCardWidgetProps = Static<
  typeof risingwaveHummockL0CompactionStallCardPropsSchema
>;

export interface RisingwaveHummockL0CompactionStallSummary {
  readonly databaseCount: number;
  readonly writeStallOrBarrierRiskCount: number;
  readonly maxL0OverlappingSubLevels: number;
  readonly maxBarrierLatencyMs: number;
}

export function computeRisingwaveHummockL0CompactionStallSummary(
  databases: readonly RisingwaveHummockDatabaseItem[],
): RisingwaveHummockL0CompactionStallSummary {
  let writeStallOrBarrierRiskCount = 0;
  let maxL0OverlappingSubLevels = 0;
  let maxBarrierLatencyMs = 0;
  for (const item of databases) {
    if (item.posture === 'l0-write-stall-128-or-barrier-timeout-risk') {
      writeStallOrBarrierRiskCount += 1;
    }
    if (item.l0OverlappingSubLevels > maxL0OverlappingSubLevels) {
      maxL0OverlappingSubLevels = item.l0OverlappingSubLevels;
    }
    if (item.barrierLatencyMs > maxBarrierLatencyMs) {
      maxBarrierLatencyMs = item.barrierLatencyMs;
    }
  }
  return {
    databaseCount: databases.length,
    writeStallOrBarrierRiskCount,
    maxL0OverlappingSubLevels,
    maxBarrierLatencyMs: Number(maxBarrierLatencyMs.toFixed(2)),
  };
}

export const dorisComputeVaultFileCacheCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'doris-compute-vault-file-cache-card',
  dataKind: 'none',
  description:
    'Apache Doris 3.0+/4.x Compute-Storage Decoupled S3/HDFS Storage Vault BE local SSD File Cache disk util %, Meta Service FoundationDB latency ms, and cold-read cache miss % card.',
  propsSchema: dorisComputeVaultFileCacheCardPropsSchema,
  examples: [
    {
      title: 'Apache Doris 3.0+ Decoupled Storage Vault & BE File Cache Monitor',
      vaultClusters: [
        {
          id: 'doris-1',
          computeGroupVaultName: 'cg-realtime-mow :: s3-prod-vault (fdb-7.1.37)',
          cacheDiskUtilPct: 72.4,
          fdbMetaLatencyMs: 3.8,
          coldReadMissPct: 2.1,
          posture: 'vault-filecache-fdb-healthy',
        },
      ],
    },
  ],
};

export const strimziKraftNodepoolQuorumCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'strimzi-kraft-nodepool-quorum-card',
  dataKind: 'none',
  description:
    'CNCF Strimzi 0.45+/1.x Kafka KRaft KafkaNodePool controller quorum fetch lag ms, under-min.insync.replicas partitions, and Cruise Control pending rebalance movements card.',
  propsSchema: strimziKraftNodepoolQuorumCardPropsSchema,
  examples: [
    {
      title: 'CNCF Strimzi 0.45+/1.x KafkaNodePool KRaft Quorum & ISR Monitor',
      nodepools: [
        {
          id: 'strimzi-1',
          clusterNodepoolRole: 'payments-kafka :: controller-pool (3v) + broker-pool (6b)',
          quorumFetchLagMs: 14,
          underMinIsrPartitions: 0,
          pendingRebalanceMovements: 0,
          posture: 'kraft-dedicated-quorum-isr-healthy',
        },
      ],
    },
  ],
};

export const otelEbpfObiCapabilityTraceCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'otel-ebpf-obi-capability-trace-card',
  dataKind: 'none',
  description:
    'OpenTelemetry eBPF Instrumentation (OBI / Grafana Beyla 2.0+) ringbuffer drop %, active HTTP route cardinality, and bpf_loop W3C traceparent coverage % card.',
  propsSchema: otelEbpfObiCapabilityTraceCardPropsSchema,
  examples: [
    {
      title: 'OpenTelemetry eBPF OBI / Beyla 2.0+ Capability & Traceparent Monitor',
      collectors: [
        {
          id: 'obi-1',
          nodeDaemonsetKernel: 'obi-daemonset-az1 :: kernel-6.6 (CAP_BPF+CAP_PERFMON)',
          ringbufDropPct: 0.12,
          activeRouteCardinality: 184,
          traceparentCoveragePct: 98.6,
          posture: 'least-priv-bpf-low-cardinality-healthy',
        },
      ],
    },
  ],
};

export const risingwaveHummockL0CompactionStallCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'risingwave-hummock-l0-compaction-stall-card',
  dataKind: 'none',
  description:
    'RisingWave 2.2+/2.5+ per-database Chandy-Lamport barrier latency ms, Hummock S3 L0 overlapping sub-levels vs 128 write-stall threshold, and pending compaction GB card.',
  propsSchema: risingwaveHummockL0CompactionStallCardPropsSchema,
  examples: [
    {
      title: 'RisingWave 2.5+ Chandy-Lamport Barrier & Hummock S3 L0 Compaction Monitor',
      databases: [
        {
          id: 'rw-1',
          databaseCompactorGroup: 'risk_realtime_db :: hummock-s3-cg1 (barrier=1000ms)',
          l0OverlappingSubLevels: 18,
          barrierLatencyMs: 320,
          pendingCompactionGb: 6.4,
          posture: 'chandy-lamport-hummock-l0-healthy',
        },
      ],
    },
  ],
};

export const dorisStrimziObiRisingwaveWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  dorisComputeVaultFileCacheCardWidgetDefinition,
  strimziKraftNodepoolQuorumCardWidgetDefinition,
  otelEbpfObiCapabilityTraceCardWidgetDefinition,
  risingwaveHummockL0CompactionStallCardWidgetDefinition,
];
