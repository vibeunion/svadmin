/**
 * Horizon-78: Pure-Tailwind Generative In-Canvas KserveInferenceGraphCanaryGpuCard,
 * RisingwaveStreamingBarrierStateLagCard, NeonPageserverWalSafekeeperLagCard, and
 * JuicefsMetadataTikvBlockCacheCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const kserveCanaryGpuPostureSchema = Type.Union([
  Type.Literal('canary-slo-within-budget-healthy'),
  Type.Literal('canary-queue-saturation-or-latency-watch'),
  Type.Literal('canary-error-spike-or-cold-start-stall-risk'),
]);

export const kserveCanaryGpuItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    namespaceIsvcCanaryRoute: Type.String({ minLength: 1, maxLength: 120 }),
    canaryTrafficWeightPct: Type.Number({ minimum: 0, maximum: 100 }),
    gpuKvQueueSaturationPct: Type.Number({ minimum: 0, maximum: 100 }),
    fallbackErrorRatePct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: kserveCanaryGpuPostureSchema,
  },
  { additionalProperties: false },
);

export const kserveInferenceGraphCanaryGpuCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    services: Type.Array(kserveCanaryGpuItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type KserveInferenceGraphCanaryGpuCardWidgetProps = Static<
  typeof kserveInferenceGraphCanaryGpuCardPropsSchema
>;

export interface KserveInferenceGraphCanaryGpuSummary {
  readonly serviceCount: number;
  readonly rollbackOrColdStartRiskCount: number;
  readonly maxGpuKvQueueSaturationPct: number;
  readonly maxFallbackErrorRatePct: number;
}

export function computeKserveInferenceGraphCanaryGpuSummary(
  services: readonly Static<typeof kserveCanaryGpuItemSchema>[],
): KserveInferenceGraphCanaryGpuSummary {
  let rollbackOrColdStartRiskCount = 0;
  let maxGpuKvQueueSaturationPct = 0;
  let maxFallbackErrorRatePct = 0;
  for (const s of services) {
    if (
      s.posture === 'canary-error-spike-or-cold-start-stall-risk' ||
      s.fallbackErrorRatePct >= 2.5 ||
      s.gpuKvQueueSaturationPct >= 92
    ) {
      rollbackOrColdStartRiskCount += 1;
    }
    if (s.gpuKvQueueSaturationPct > maxGpuKvQueueSaturationPct) {
      maxGpuKvQueueSaturationPct = s.gpuKvQueueSaturationPct;
    }
    if (s.fallbackErrorRatePct > maxFallbackErrorRatePct) {
      maxFallbackErrorRatePct = s.fallbackErrorRatePct;
    }
  }
  return {
    serviceCount: services.length,
    rollbackOrColdStartRiskCount,
    maxGpuKvQueueSaturationPct,
    maxFallbackErrorRatePct,
  };
}

export const risingwaveBarrierLagPostureSchema = Type.Union([
  Type.Literal('barrier-aligned-hummock-compacted-healthy'),
  Type.Literal('backpressure-barrier-stretch-or-cache-miss-watch'),
  Type.Literal('barrier-checkpoint-stall-or-l0-write-stop-risk'),
]);

export const risingwaveBarrierLagItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterMvFragmentGroup: Type.String({ minLength: 1, maxLength: 120 }),
    barrierIntervalLagMs: Type.Number({ minimum: 0 }),
    hummockL0SublevelCount: Type.Integer({ minimum: 0 }),
    stateCacheMissPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: risingwaveBarrierLagPostureSchema,
  },
  { additionalProperties: false },
);

export const risingwaveStreamingBarrierStateLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pipelines: Type.Array(risingwaveBarrierLagItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type RisingwaveStreamingBarrierStateLagCardWidgetProps = Static<
  typeof risingwaveStreamingBarrierStateLagCardPropsSchema
>;

export interface RisingwaveStreamingBarrierStateLagSummary {
  readonly pipelineCount: number;
  readonly barrierStallOrWriteStopCount: number;
  readonly maxBarrierIntervalLagMs: number;
  readonly maxHummockL0SublevelCount: number;
}

export function computeRisingwaveStreamingBarrierStateLagSummary(
  pipelines: readonly Static<typeof risingwaveBarrierLagItemSchema>[],
): RisingwaveStreamingBarrierStateLagSummary {
  let barrierStallOrWriteStopCount = 0;
  let maxBarrierIntervalLagMs = 0;
  let maxHummockL0SublevelCount = 0;
  for (const p of pipelines) {
    if (
      p.posture === 'barrier-checkpoint-stall-or-l0-write-stop-risk' ||
      p.barrierIntervalLagMs >= 10000 ||
      p.hummockL0SublevelCount >= 24
    ) {
      barrierStallOrWriteStopCount += 1;
    }
    if (p.barrierIntervalLagMs > maxBarrierIntervalLagMs) {
      maxBarrierIntervalLagMs = p.barrierIntervalLagMs;
    }
    if (p.hummockL0SublevelCount > maxHummockL0SublevelCount) {
      maxHummockL0SublevelCount = p.hummockL0SublevelCount;
    }
  }
  return {
    pipelineCount: pipelines.length,
    barrierStallOrWriteStopCount,
    maxBarrierIntervalLagMs,
    maxHummockL0SublevelCount,
  };
}

export const neonPageserverWalPostureSchema = Type.Union([
  Type.Literal('quorum-wal-replayed-l0-compacted-fast'),
  Type.Literal('wal-ingest-backlog-or-cold-layer-fetch-watch'),
  Type.Literal('getpage-timeout-or-safekeeper-quorum-lag-risk'),
]);

export const neonPageserverWalItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    projectBranchTimelineShard: Type.String({ minLength: 1, maxLength: 120 }),
    safekeeperWalReplayLagMb: Type.Number({ minimum: 0 }),
    l0ImageLayerPendingCount: Type.Integer({ minimum: 0 }),
    getpageP99LatencyMs: Type.Number({ minimum: 0 }),
    posture: neonPageserverWalPostureSchema,
  },
  { additionalProperties: false },
);

export const neonPageserverWalSafekeeperLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    timelines: Type.Array(neonPageserverWalItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type NeonPageserverWalSafekeeperLagCardWidgetProps = Static<
  typeof neonPageserverWalSafekeeperLagCardPropsSchema
>;

export interface NeonPageserverWalSafekeeperLagSummary {
  readonly timelineCount: number;
  readonly getpageTimeoutOrQuorumRiskCount: number;
  readonly maxSafekeeperWalReplayLagMb: number;
  readonly maxGetpageP99LatencyMs: number;
}

export function computeNeonPageserverWalSafekeeperLagSummary(
  timelines: readonly Static<typeof neonPageserverWalItemSchema>[],
): NeonPageserverWalSafekeeperLagSummary {
  let getpageTimeoutOrQuorumRiskCount = 0;
  let maxSafekeeperWalReplayLagMb = 0;
  let maxGetpageP99LatencyMs = 0;
  for (const t of timelines) {
    if (
      t.posture === 'getpage-timeout-or-safekeeper-quorum-lag-risk' ||
      t.safekeeperWalReplayLagMb >= 512 ||
      t.getpageP99LatencyMs >= 120
    ) {
      getpageTimeoutOrQuorumRiskCount += 1;
    }
    if (t.safekeeperWalReplayLagMb > maxSafekeeperWalReplayLagMb) {
      maxSafekeeperWalReplayLagMb = t.safekeeperWalReplayLagMb;
    }
    if (t.getpageP99LatencyMs > maxGetpageP99LatencyMs) {
      maxGetpageP99LatencyMs = t.getpageP99LatencyMs;
    }
  }
  return {
    timelineCount: timelines.length,
    getpageTimeoutOrQuorumRiskCount,
    maxSafekeeperWalReplayLagMb,
    maxGetpageP99LatencyMs,
  };
}

export const juicefsMetaCachePostureSchema = Type.Union([
  Type.Literal('tikv-meta-fast-nvme-cache-warm'),
  Type.Literal('staging-flush-backlog-or-cache-churn-watch'),
  Type.Literal('meta-txn-stall-or-unflushed-writeback-risk'),
]);

export const juicefsMetaCacheItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    volumeMetaEngineMountGroup: Type.String({ minLength: 1, maxLength: 120 }),
    metaTxnP99LatencyMs: Type.Number({ minimum: 0 }),
    stagingDirtyCachePct: Type.Number({ minimum: 0, maximum: 100 }),
    blockCacheHitPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: juicefsMetaCachePostureSchema,
  },
  { additionalProperties: false },
);

export const juicefsMetadataTikvBlockCacheCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    volumes: Type.Array(juicefsMetaCacheItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type JuicefsMetadataTikvBlockCacheCardWidgetProps = Static<
  typeof juicefsMetadataTikvBlockCacheCardPropsSchema
>;

export interface JuicefsMetadataTikvBlockCacheSummary {
  readonly volumeCount: number;
  readonly metaStallOrDirtyWritebackRiskCount: number;
  readonly maxMetaTxnP99LatencyMs: number;
  readonly minBlockCacheHitPct: number;
}

export function computeJuicefsMetadataTikvBlockCacheSummary(
  volumes: readonly Static<typeof juicefsMetaCacheItemSchema>[],
): JuicefsMetadataTikvBlockCacheSummary {
  let metaStallOrDirtyWritebackRiskCount = 0;
  let maxMetaTxnP99LatencyMs = 0;
  let minBlockCacheHitPct = volumes.length > 0 ? 100 : 0;
  for (const v of volumes) {
    if (
      v.posture === 'meta-txn-stall-or-unflushed-writeback-risk' ||
      v.metaTxnP99LatencyMs >= 45 ||
      v.stagingDirtyCachePct >= 85
    ) {
      metaStallOrDirtyWritebackRiskCount += 1;
    }
    if (v.metaTxnP99LatencyMs > maxMetaTxnP99LatencyMs) {
      maxMetaTxnP99LatencyMs = v.metaTxnP99LatencyMs;
    }
    if (v.blockCacheHitPct < minBlockCacheHitPct) {
      minBlockCacheHitPct = v.blockCacheHitPct;
    }
  }
  return {
    volumeCount: volumes.length,
    metaStallOrDirtyWritebackRiskCount,
    maxMetaTxnP99LatencyMs,
    minBlockCacheHitPct,
  };
}

export const kserveInferenceGraphCanaryGpuCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'kserve-inference-graph-canary-gpu-card',
  dataKind: 'none',
  description:
    'KServe InferenceService & InferenceGraph canary traffic weight, GPU KV queue saturation, and fallback error rate card.',
  propsSchema: kserveInferenceGraphCanaryGpuCardPropsSchema,
  examples: [
    {
      title: 'KServe InferenceGraph Canary & GPU KV Guard',
      services: [
        {
          id: 'ks-1',
          namespaceIsvcCanaryRoute: 'ai-prod :: deepseek-r1-v2',
          canaryTrafficWeightPct: 20,
          gpuKvQueueSaturationPct: 62.5,
          fallbackErrorRatePct: 0.1,
          posture: 'canary-slo-within-budget-healthy',
        },
      ],
    },
  ],
};

export const risingwaveStreamingBarrierStateLagCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'risingwave-streaming-barrier-state-lag-card',
  dataKind: 'none',
  description:
    'RisingWave streaming SQL Chandy-Lamport barrier interval lag, Hummock LSM L0 sublevel pressure, and state cache miss card.',
  propsSchema: risingwaveStreamingBarrierStateLagCardPropsSchema,
  examples: [
    {
      title: 'RisingWave Streaming Barrier & Hummock L0 Guard',
      pipelines: [
        {
          id: 'rw-1',
          clusterMvFragmentGroup: 'rw-prod :: mv_realtime_risk',
          barrierIntervalLagMs: 850,
          hummockL0SublevelCount: 5,
          stateCacheMissPct: 6.2,
          posture: 'barrier-aligned-hummock-compacted-healthy',
        },
      ],
    },
  ],
};

export const neonPageserverWalSafekeeperLagCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'neon-pageserver-wal-safekeeper-lag-card',
  dataKind: 'none',
  description:
    'Neon serverless Postgres Pageserver Paxos Safekeeper WAL replay lag, L0 image layer compaction backlog, and GetPage@LSN P99 latency card.',
  propsSchema: neonPageserverWalSafekeeperLagCardPropsSchema,
  examples: [
    {
      title: 'Neon Pageserver Safekeeper WAL & GetPage Guard',
      timelines: [
        {
          id: 'neon-1',
          projectBranchTimelineShard: 'neon-prod :: main/0000',
          safekeeperWalReplayLagMb: 32,
          l0ImageLayerPendingCount: 4,
          getpageP99LatencyMs: 9.5,
          posture: 'quorum-wal-replayed-l0-compacted-fast',
        },
      ],
    },
  ],
};

export const juicefsMetadataTikvBlockCacheCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'juicefs-metadata-tikv-block-cache-card',
  dataKind: 'none',
  description:
    'JuiceFS distributed POSIX filesystem TiKV metadata transaction P99 latency, writeback staging dirty cache, and NVMe block cache hit rate card.',
  propsSchema: juicefsMetadataTikvBlockCacheCardPropsSchema,
  examples: [
    {
      title: 'JuiceFS TiKV Metadata & NVMe Block Cache Guard',
      volumes: [
        {
          id: 'jfs-1',
          volumeMetaEngineMountGroup: 'jfs-lake :: tikv-nvme-01',
          metaTxnP99LatencyMs: 4.2,
          stagingDirtyCachePct: 18,
          blockCacheHitPct: 96.4,
          posture: 'tikv-meta-fast-nvme-cache-warm',
        },
      ],
    },
  ],
};

export const kserveRisingwaveNeonJuicefsWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  kserveInferenceGraphCanaryGpuCardWidgetDefinition,
  risingwaveStreamingBarrierStateLagCardWidgetDefinition,
  neonPageserverWalSafekeeperLagCardWidgetDefinition,
  juicefsMetadataTikvBlockCacheCardWidgetDefinition,
];
