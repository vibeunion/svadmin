/**
 * Horizon-81: Pure-Tailwind Generative In-Canvas K8sDraDeviceClassClaimAllocationCard,
 * NvidiaDynamoDisaggregatedKvTransferCard, ArgoRolloutsCanaryAnalysisRunHealthCard,
 * and ClickhouseKeeperRaftQuorumSnapshotCard Surface Widgets
 * (crossing the 300 Total Surface Widgets milestone: 291 Rich / 282 Chat / 303 Total).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const k8sDraClaimPostureSchema = Type.Union([
  Type.Literal('dra-resourceslice-allocated-isolated-healthy'),
  Type.Literal('mps-shared-slice-or-pending-claim-queue-watch'),
  Type.Literal('device-taint-eviction-or-legacy-plugin-conflict-risk'),
]);

export const k8sDraClaimItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    deviceClassResourceSlicePool: Type.String({ minLength: 1, maxLength: 120 }),
    allocatedDevicesRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    pendingClaimsCount: Type.Number({ minimum: 0, maximum: 10000 }),
    claimAllocationP99Ms: Type.Number({ minimum: 0, maximum: 600000 }),
    posture: k8sDraClaimPostureSchema,
  },
  { additionalProperties: false },
);

export const k8sDraDeviceClassClaimAllocationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    slices: Type.Array(k8sDraClaimItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type K8sDraDeviceClassClaimAllocationCardWidgetProps = Static<
  typeof k8sDraDeviceClassClaimAllocationCardPropsSchema
>;

export interface K8sDraDeviceClassClaimAllocationSummary {
  readonly slicePoolCount: number;
  readonly taintEvictionOrConflictRiskCount: number;
  readonly maxPendingClaimsCount: number;
  readonly maxClaimAllocationP99Ms: number;
}

export function computeK8sDraDeviceClassClaimAllocationSummary(
  slices: readonly Static<typeof k8sDraClaimItemSchema>[],
): K8sDraDeviceClassClaimAllocationSummary {
  let taintEvictionOrConflictRiskCount = 0;
  let maxPendingClaimsCount = 0;
  let maxClaimAllocationP99Ms = 0;
  for (const s of slices) {
    if (
      s.posture === 'device-taint-eviction-or-legacy-plugin-conflict-risk' ||
      s.pendingClaimsCount >= 25 ||
      s.claimAllocationP99Ms >= 30000
    ) {
      taintEvictionOrConflictRiskCount += 1;
    }
    if (s.pendingClaimsCount > maxPendingClaimsCount) {
      maxPendingClaimsCount = s.pendingClaimsCount;
    }
    if (s.claimAllocationP99Ms > maxClaimAllocationP99Ms) {
      maxClaimAllocationP99Ms = s.claimAllocationP99Ms;
    }
  }
  return {
    slicePoolCount: slices.length,
    taintEvictionOrConflictRiskCount,
    maxPendingClaimsCount,
    maxClaimAllocationP99Ms,
  };
}

export const nvidiaDynamoNixlPostureSchema = Type.Union([
  Type.Literal('nixl-rdma-kv-overlap-balanced-slo-healthy'),
  Type.Literal('prefill-queue-climb-or-host-cache-spill-watch'),
  Type.Literal('tcp-fallback-hang-or-kv-recompute-storm-risk'),
]);

export const nvidiaDynamoNixlItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    dynamoGraphPrefillDecodeRoute: Type.String({ minLength: 1, maxLength: 120 }),
    prefixOverlapHitRatePct: Type.Number({ minimum: 0, maximum: 100 }),
    nixlTransferThroughputGbps: Type.Number({ minimum: 0, maximum: 3200 }),
    ttftP99Ms: Type.Number({ minimum: 0, maximum: 120000 }),
    posture: nvidiaDynamoNixlPostureSchema,
  },
  { additionalProperties: false },
);

export const nvidiaDynamoDisaggregatedKvTransferCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    routes: Type.Array(nvidiaDynamoNixlItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type NvidiaDynamoDisaggregatedKvTransferCardWidgetProps = Static<
  typeof nvidiaDynamoDisaggregatedKvTransferCardPropsSchema
>;

export interface NvidiaDynamoDisaggregatedKvTransferSummary {
  readonly routeCount: number;
  readonly tcpFallbackOrRecomputeRiskCount: number;
  readonly minPrefixOverlapHitRatePct: number;
  readonly maxTtftP99Ms: number;
}

export function computeNvidiaDynamoDisaggregatedKvTransferSummary(
  routes: readonly Static<typeof nvidiaDynamoNixlItemSchema>[],
): NvidiaDynamoDisaggregatedKvTransferSummary {
  let tcpFallbackOrRecomputeRiskCount = 0;
  let minPrefixOverlapHitRatePct = routes.length > 0 ? 100 : 0;
  let maxTtftP99Ms = 0;
  for (const r of routes) {
    if (
      r.posture === 'tcp-fallback-hang-or-kv-recompute-storm-risk' ||
      r.nixlTransferThroughputGbps < 15 ||
      r.ttftP99Ms >= 4500
    ) {
      tcpFallbackOrRecomputeRiskCount += 1;
    }
    if (r.prefixOverlapHitRatePct < minPrefixOverlapHitRatePct) {
      minPrefixOverlapHitRatePct = r.prefixOverlapHitRatePct;
    }
    if (r.ttftP99Ms > maxTtftP99Ms) {
      maxTtftP99Ms = r.ttftP99Ms;
    }
  }
  return {
    routeCount: routes.length,
    tcpFallbackOrRecomputeRiskCount,
    minPrefixOverlapHitRatePct,
    maxTtftP99Ms,
  };
}

export const argoRolloutsAnalysisPostureSchema = Type.Union([
  Type.Literal('canary-analysis-consecutive-success-verified'),
  Type.Literal('inconclusive-pause-or-canary-step-hold-watch'),
  Type.Literal('metric-nan-error-or-canary-slo-abort-risk'),
]);

export const argoRolloutsAnalysisItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    rolloutNamespaceCanaryTarget: Type.String({ minLength: 1, maxLength: 120 }),
    canaryTrafficWeightPct: Type.Number({ minimum: 0, maximum: 100 }),
    failedOrInconclusiveCount: Type.Number({ minimum: 0, maximum: 500 }),
    consecutiveSuccessCount: Type.Number({ minimum: 0, maximum: 500 }),
    posture: argoRolloutsAnalysisPostureSchema,
  },
  { additionalProperties: false },
);

export const argoRolloutsCanaryAnalysisRunHealthCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    analysisRuns: Type.Array(argoRolloutsAnalysisItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type ArgoRolloutsCanaryAnalysisRunHealthCardWidgetProps = Static<
  typeof argoRolloutsCanaryAnalysisRunHealthCardPropsSchema
>;

export interface ArgoRolloutsCanaryAnalysisRunHealthSummary {
  readonly analysisRunCount: number;
  readonly abortOrNanErrorRiskCount: number;
  readonly maxCanaryTrafficWeightPct: number;
  readonly totalFailedOrInconclusiveCount: number;
}

export function computeArgoRolloutsCanaryAnalysisRunHealthSummary(
  analysisRuns: readonly Static<typeof argoRolloutsAnalysisItemSchema>[],
): ArgoRolloutsCanaryAnalysisRunHealthSummary {
  let abortOrNanErrorRiskCount = 0;
  let maxCanaryTrafficWeightPct = 0;
  let totalFailedOrInconclusiveCount = 0;
  for (const run of analysisRuns) {
    if (
      run.posture === 'metric-nan-error-or-canary-slo-abort-risk' ||
      run.failedOrInconclusiveCount >= 3
    ) {
      abortOrNanErrorRiskCount += 1;
    }
    if (run.canaryTrafficWeightPct > maxCanaryTrafficWeightPct) {
      maxCanaryTrafficWeightPct = run.canaryTrafficWeightPct;
    }
    totalFailedOrInconclusiveCount += run.failedOrInconclusiveCount;
  }
  return {
    analysisRunCount: analysisRuns.length,
    abortOrNanErrorRiskCount,
    maxCanaryTrafficWeightPct,
    totalFailedOrInconclusiveCount,
  };
}

export const clickhouseKeeperPostureSchema = Type.Union([
  Type.Literal('nuraft-quorum-synced-snapshot-bounded-healthy'),
  Type.Literal('zxid-replication-lag-or-snapshot-io-watch'),
  Type.Literal('quorum-split-session-expiry-or-log-backlog-risk'),
]);

export const clickhouseKeeperItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    keeperEnsembleShardCluster: Type.String({ minLength: 1, maxLength: 120 }),
    outstandingRequestsCount: Type.Number({ minimum: 0, maximum: 100000 }),
    raftLogReplicationLagEntries: Type.Number({ minimum: 0, maximum: 10000000 }),
    snapshotCreateDurationMs: Type.Number({ minimum: 0, maximum: 600000 }),
    posture: clickhouseKeeperPostureSchema,
  },
  { additionalProperties: false },
);

export const clickhouseKeeperRaftQuorumSnapshotCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    ensembles: Type.Array(clickhouseKeeperItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type ClickhouseKeeperRaftQuorumSnapshotCardWidgetProps = Static<
  typeof clickhouseKeeperRaftQuorumSnapshotCardPropsSchema
>;

export interface ClickhouseKeeperRaftQuorumSnapshotSummary {
  readonly ensembleCount: number;
  readonly quorumOrLogBacklogRiskCount: number;
  readonly maxOutstandingRequestsCount: number;
  readonly maxRaftLogReplicationLagEntries: number;
}

export function computeClickhouseKeeperRaftQuorumSnapshotSummary(
  ensembles: readonly Static<typeof clickhouseKeeperItemSchema>[],
): ClickhouseKeeperRaftQuorumSnapshotSummary {
  let quorumOrLogBacklogRiskCount = 0;
  let maxOutstandingRequestsCount = 0;
  let maxRaftLogReplicationLagEntries = 0;
  for (const e of ensembles) {
    if (
      e.posture === 'quorum-split-session-expiry-or-log-backlog-risk' ||
      e.outstandingRequestsCount >= 250 ||
      e.raftLogReplicationLagEntries >= 10000
    ) {
      quorumOrLogBacklogRiskCount += 1;
    }
    if (e.outstandingRequestsCount > maxOutstandingRequestsCount) {
      maxOutstandingRequestsCount = e.outstandingRequestsCount;
    }
    if (e.raftLogReplicationLagEntries > maxRaftLogReplicationLagEntries) {
      maxRaftLogReplicationLagEntries = e.raftLogReplicationLagEntries;
    }
  }
  return {
    ensembleCount: ensembles.length,
    quorumOrLogBacklogRiskCount,
    maxOutstandingRequestsCount,
    maxRaftLogReplicationLagEntries,
  };
}

export const k8sDraDeviceClassClaimAllocationCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'k8s-dra-device-class-claim-allocation-card',
  dataKind: 'none',
  description:
    'Kubernetes DRA ResourceSlice pool allocated GPU ratio %, pending ResourceClaim count, and claim allocation latency P99 ms card.',
  propsSchema: k8sDraDeviceClassClaimAllocationCardPropsSchema,
  examples: [
    {
      title: 'Kubernetes DRA DeviceClass & ResourceClaim Monitor',
      slices: [
        {
          id: 'dra-1',
          deviceClassResourceSlicePool: 'gpu.nvidia.com :: h200-sxm-pool-a',
          allocatedDevicesRatioPct: 75.0,
          pendingClaimsCount: 0,
          claimAllocationP99Ms: 140,
          posture: 'dra-resourceslice-allocated-isolated-healthy',
        },
      ],
    },
  ],
};

export const nvidiaDynamoDisaggregatedKvTransferCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'nvidia-dynamo-disaggregated-kv-transfer-card',
  dataKind: 'none',
  description:
    'NVIDIA Dynamo disaggregated prefill-decode KV prefix overlap hit rate %, NIXL RDMA throughput Gbps, and TTFT P99 ms card.',
  propsSchema: nvidiaDynamoDisaggregatedKvTransferCardPropsSchema,
  examples: [
    {
      title: 'NVIDIA Dynamo Disaggregated P/D & NIXL KV Transfer Monitor',
      routes: [
        {
          id: 'dyn-1',
          dynamoGraphPrefillDecodeRoute: 'dynamo-prod :: deepseek-v3-p4d8',
          prefixOverlapHitRatePct: 84.6,
          nixlTransferThroughputGbps: 312.5,
          ttftP99Ms: 410,
          posture: 'nixl-rdma-kv-overlap-balanced-slo-healthy',
        },
      ],
    },
  ],
};

export const argoRolloutsCanaryAnalysisRunHealthCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'argo-rollouts-canary-analysis-run-health-card',
  dataKind: 'none',
  description:
    'Argo Rollouts canary traffic weight %, failed/inconclusive measurement count, and consecutive successful AnalysisRun steps card.',
  propsSchema: argoRolloutsCanaryAnalysisRunHealthCardPropsSchema,
  examples: [
    {
      title: 'Argo Rollouts Progressive Canary & AnalysisRun Gate',
      analysisRuns: [
        {
          id: 'argo-1',
          rolloutNamespaceCanaryTarget: 'edge-prod :: api-gateway-canary',
          canaryTrafficWeightPct: 25,
          failedOrInconclusiveCount: 0,
          consecutiveSuccessCount: 5,
          posture: 'canary-analysis-consecutive-success-verified',
        },
      ],
    },
  ],
};

export const clickhouseKeeperRaftQuorumSnapshotCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'clickhouse-keeper-raft-quorum-snapshot-card',
  dataKind: 'none',
  description:
    'ClickHouse Keeper NuRaft ensemble outstanding request queue, Raft zxid log lag entries, and snapshot creation duration ms card.',
  propsSchema: clickhouseKeeperRaftQuorumSnapshotCardPropsSchema,
  examples: [
    {
      title: 'ClickHouse Keeper NuRaft Quorum & Snapshot Guard',
      ensembles: [
        {
          id: 'chk-1',
          keeperEnsembleShardCluster: 'chk-analytics-prod :: ensemble-eu-1',
          outstandingRequestsCount: 4,
          raftLogReplicationLagEntries: 12,
          snapshotCreateDurationMs: 680,
          posture: 'nuraft-quorum-synced-snapshot-bounded-healthy',
        },
      ],
    },
  ],
};

export const k8sdraDynamoArgorolloutsClickhousekeeperWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    k8sDraDeviceClassClaimAllocationCardWidgetDefinition,
    nvidiaDynamoDisaggregatedKvTransferCardWidgetDefinition,
    argoRolloutsCanaryAnalysisRunHealthCardWidgetDefinition,
    clickhouseKeeperRaftQuorumSnapshotCardWidgetDefinition,
  ];
