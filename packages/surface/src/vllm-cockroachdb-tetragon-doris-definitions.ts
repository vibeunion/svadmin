/**
 * Horizon-75: Pure-Tailwind Generative In-Canvas VllmPagedattentionKvcachePreemptionCard,
 * CockroachdbMultiregionSurvivalClosedtsCard, TetragonRingbufSigkillRatelimitCard, and
 * ApacheDorisBeCompactionMemtableCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const vllmPagedattentionKvcachePreemptionPostureSchema = Type.Union([
  Type.Literal('high-prefix-hit-zero-preemption-fast'),
  Type.Literal('elevated-kvcache-or-prefix-miss-watch'),
  Type.Literal('preemption-recompute-thrash-or-oom-risk'),
]);

export const vllmPagedattentionKvcachePreemptionItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    engineModelReplicaGroup: Type.String({ minLength: 1, maxLength: 120 }),
    kvCacheUsagePct: Type.Number({ minimum: 0, maximum: 100 }),
    preemptionRecomputePerMin: Type.Integer({ minimum: 0 }),
    prefixCacheHitPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: vllmPagedattentionKvcachePreemptionPostureSchema,
  },
  { additionalProperties: false },
);

export const vllmPagedattentionKvcachePreemptionCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    engines: Type.Array(vllmPagedattentionKvcachePreemptionItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type VllmPagedattentionKvcachePreemptionCardWidgetProps = Static<
  typeof vllmPagedattentionKvcachePreemptionCardPropsSchema
>;

export interface VllmPagedattentionKvcachePreemptionSummary {
  readonly engineCount: number;
  readonly preemptionRiskCount: number;
  readonly maxKvCacheUsagePct: number;
  readonly minPrefixCacheHitPct: number;
}

export function computeVllmPagedattentionKvcachePreemptionSummary(
  engines: readonly Static<typeof vllmPagedattentionKvcachePreemptionItemSchema>[],
): VllmPagedattentionKvcachePreemptionSummary {
  let preemptionRiskCount = 0;
  let maxKvCacheUsagePct = 0;
  let minPrefixCacheHitPct = engines.length > 0 ? 100 : 0;
  for (const e of engines) {
    if (
      e.posture === 'preemption-recompute-thrash-or-oom-risk' ||
      e.kvCacheUsagePct >= 95 ||
      e.preemptionRecomputePerMin >= 15
    ) {
      preemptionRiskCount += 1;
    }
    if (e.kvCacheUsagePct > maxKvCacheUsagePct) maxKvCacheUsagePct = e.kvCacheUsagePct;
    if (e.prefixCacheHitPct < minPrefixCacheHitPct) minPrefixCacheHitPct = e.prefixCacheHitPct;
  }
  return {
    engineCount: engines.length,
    preemptionRiskCount,
    maxKvCacheUsagePct,
    minPrefixCacheHitPct,
  };
}

export const cockroachdbMultiregionSurvivalClosedtsPostureSchema = Type.Union([
  Type.Literal('region-survival-closedts-domiciled-fast'),
  Type.Literal('elevated-closedts-or-lease-skew-watch'),
  Type.Literal('region-quorum-fragile-or-domicile-drift-risk'),
]);

export const cockroachdbMultiregionSurvivalClosedtsItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    databaseSurvivalRegionTopology: Type.String({ minLength: 1, maxLength: 120 }),
    closedTimestampLagMs: Type.Integer({ minimum: 0 }),
    crossRegionLeaseholderSkewPct: Type.Number({ minimum: 0, maximum: 100 }),
    nonDomiciledRangesCount: Type.Integer({ minimum: 0 }),
    posture: cockroachdbMultiregionSurvivalClosedtsPostureSchema,
  },
  { additionalProperties: false },
);

export const cockroachdbMultiregionSurvivalClosedtsCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    databases: Type.Array(cockroachdbMultiregionSurvivalClosedtsItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type CockroachdbMultiregionSurvivalClosedtsCardWidgetProps = Static<
  typeof cockroachdbMultiregionSurvivalClosedtsCardPropsSchema
>;

export interface CockroachdbMultiregionSurvivalClosedtsSummary {
  readonly databaseCount: number;
  readonly quorumOrDomicileRiskCount: number;
  readonly maxClosedTimestampLagMs: number;
  readonly totalNonDomiciledRanges: number;
}

export function computeCockroachdbMultiregionSurvivalClosedtsSummary(
  databases: readonly Static<typeof cockroachdbMultiregionSurvivalClosedtsItemSchema>[],
): CockroachdbMultiregionSurvivalClosedtsSummary {
  let quorumOrDomicileRiskCount = 0;
  let maxClosedTimestampLagMs = 0;
  let totalNonDomiciledRanges = 0;
  for (const d of databases) {
    if (
      d.posture === 'region-quorum-fragile-or-domicile-drift-risk' ||
      d.closedTimestampLagMs >= 15000 ||
      d.nonDomiciledRangesCount > 0 ||
      d.crossRegionLeaseholderSkewPct >= 35
    ) {
      quorumOrDomicileRiskCount += 1;
    }
    if (d.closedTimestampLagMs > maxClosedTimestampLagMs) {
      maxClosedTimestampLagMs = d.closedTimestampLagMs;
    }
    totalNonDomiciledRanges += d.nonDomiciledRangesCount;
  }
  return {
    databaseCount: databases.length,
    quorumOrDomicileRiskCount,
    maxClosedTimestampLagMs,
    totalNonDomiciledRanges,
  };
}

export const tetragonRingbufSigkillRatelimitPostureSchema = Type.Union([
  Type.Literal('zero-ringbuf-drop-scoped-sigkill-clean'),
  Type.Literal('minor-ringbuf-pressure-or-burst-watch'),
  Type.Literal('ringbuf-event-drop-or-sigkill-storm-risk'),
]);

export const tetragonRingbufSigkillRatelimitItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterNodeTracingPolicy: Type.String({ minLength: 1, maxLength: 120 }),
    ringbufLostEventsPerMin: Type.Integer({ minimum: 0 }),
    sigkillEnforcementsPerMin: Type.Integer({ minimum: 0 }),
    unratelimitedOverridesCount: Type.Integer({ minimum: 0 }),
    posture: tetragonRingbufSigkillRatelimitPostureSchema,
  },
  { additionalProperties: false },
);

export const tetragonRingbufSigkillRatelimitCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    policies: Type.Array(tetragonRingbufSigkillRatelimitItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type TetragonRingbufSigkillRatelimitCardWidgetProps = Static<
  typeof tetragonRingbufSigkillRatelimitCardPropsSchema
>;

export interface TetragonRingbufSigkillRatelimitSummary {
  readonly policyCount: number;
  readonly ringbufOrSigkillRiskCount: number;
  readonly totalRingbufLostEventsPerMin: number;
  readonly maxSigkillEnforcementsPerMin: number;
}

export function computeTetragonRingbufSigkillRatelimitSummary(
  policies: readonly Static<typeof tetragonRingbufSigkillRatelimitItemSchema>[],
): TetragonRingbufSigkillRatelimitSummary {
  let ringbufOrSigkillRiskCount = 0;
  let totalRingbufLostEventsPerMin = 0;
  let maxSigkillEnforcementsPerMin = 0;
  for (const p of policies) {
    if (
      p.posture === 'ringbuf-event-drop-or-sigkill-storm-risk' ||
      p.ringbufLostEventsPerMin >= 20 ||
      p.sigkillEnforcementsPerMin >= 120 ||
      p.unratelimitedOverridesCount > 0
    ) {
      ringbufOrSigkillRiskCount += 1;
    }
    totalRingbufLostEventsPerMin += p.ringbufLostEventsPerMin;
    if (p.sigkillEnforcementsPerMin > maxSigkillEnforcementsPerMin) {
      maxSigkillEnforcementsPerMin = p.sigkillEnforcementsPerMin;
    }
  }
  return {
    policyCount: policies.length,
    ringbufOrSigkillRiskCount,
    totalRingbufLostEventsPerMin,
    maxSigkillEnforcementsPerMin,
  };
}

export const apacheDorisBeCompactionMemtablePostureSchema = Type.Union([
  Type.Literal('compaction-balanced-memtable-clean'),
  Type.Literal('compaction-backlog-or-flush-queue-watch'),
  Type.Literal('status-e-235-version-stall-or-oom-risk'),
]);

export const apacheDorisBeCompactionMemtableItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterDatabaseTabletGroup: Type.String({ minLength: 1, maxLength: 120 }),
    maxTabletCompactionScore: Type.Integer({ minimum: 0 }),
    memtableFlushQueueDepth: Type.Integer({ minimum: 0 }),
    tooManyVersionErrorsPerMin: Type.Integer({ minimum: 0 }),
    posture: apacheDorisBeCompactionMemtablePostureSchema,
  },
  { additionalProperties: false },
);

export const apacheDorisBeCompactionMemtableCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tablets: Type.Array(apacheDorisBeCompactionMemtableItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type ApacheDorisBeCompactionMemtableCardWidgetProps = Static<
  typeof apacheDorisBeCompactionMemtableCardPropsSchema
>;

export interface ApacheDorisBeCompactionMemtableSummary {
  readonly tabletGroupCount: number;
  readonly versionStallRiskCount: number;
  readonly peakCompactionScore: number;
  readonly totalTooManyVersionErrorsPerMin: number;
}

export function computeApacheDorisBeCompactionMemtableSummary(
  tablets: readonly Static<typeof apacheDorisBeCompactionMemtableItemSchema>[],
): ApacheDorisBeCompactionMemtableSummary {
  let versionStallRiskCount = 0;
  let peakCompactionScore = 0;
  let totalTooManyVersionErrorsPerMin = 0;
  for (const t of tablets) {
    if (
      t.posture === 'status-e-235-version-stall-or-oom-risk' ||
      t.maxTabletCompactionScore >= 1000 ||
      t.tooManyVersionErrorsPerMin > 0 ||
      t.memtableFlushQueueDepth >= 64
    ) {
      versionStallRiskCount += 1;
    }
    if (t.maxTabletCompactionScore > peakCompactionScore) {
      peakCompactionScore = t.maxTabletCompactionScore;
    }
    totalTooManyVersionErrorsPerMin += t.tooManyVersionErrorsPerMin;
  }
  return {
    tabletGroupCount: tablets.length,
    versionStallRiskCount,
    peakCompactionScore,
    totalTooManyVersionErrorsPerMin,
  };
}

export const vllmCockroachdbTetragonDorisWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'vllm-pagedattention-kvcache-preemption-card',
      dataKind: 'none',
      description:
        'vLLM PagedAttention KV-cache block utilization percentage, sequence preemption recompute rate per minute, and SHA-256 automatic prefix-cache hit rate card.',
      propsSchema: vllmPagedattentionKvcachePreemptionCardPropsSchema,
      examples: [
        {
          title: 'vLLM PagedAttention KV-Cache & Prefix Hit',
          engines: [
            {
              id: 'vl1',
              engineModelReplicaGroup: 'vllm-deepseek-r1-prod :: h200-tp8',
              kvCacheUsagePct: 74.2,
              preemptionRecomputePerMin: 0,
              prefixCacheHitPct: 86.5,
              posture: 'high-prefix-hit-zero-preemption-fast',
            },
          ],
        },
      ],
    },
    {
      type: 'cockroachdb-multiregion-survival-closedts-card',
      dataKind: 'none',
      description:
        'CockroachDB multi-region REGION/ZONE survival goal closed-timestamp follower-read lag ms, cross-region leaseholder skew %, and non-domiciled super-region range drift card.',
      propsSchema: cockroachdbMultiregionSurvivalClosedtsCardPropsSchema,
      examples: [
        {
          title: 'CockroachDB Multi-Region Survival & Closed-TS',
          databases: [
            {
              id: 'cr1',
              databaseSurvivalRegionTopology: 'ledger_global_prod :: Survival=REGION (3r/RF5)',
              closedTimestampLagMs: 2400,
              crossRegionLeaseholderSkewPct: 4.5,
              nonDomiciledRangesCount: 0,
              posture: 'region-survival-closedts-domiciled-fast',
            },
          ],
        },
      ],
    },
    {
      type: 'tetragon-ringbuf-sigkill-ratelimit-card',
      dataKind: 'none',
      description:
        'Cilium Tetragon eBPF kernel ring-buffer lost events per minute, rate-limited Sigkill kprobe enforcements per minute, and unratelimited override policy count card.',
      propsSchema: tetragonRingbufSigkillRatelimitCardPropsSchema,
      examples: [
        {
          title: 'Cilium Tetragon RingBuf & Sigkill Guard',
          policies: [
            {
              id: 'tg1',
              clusterNodeTracingPolicy: 'prod-k8s-eu :: tp-priv-esc-kprobe-prod',
              ringbufLostEventsPerMin: 0,
              sigkillEnforcementsPerMin: 2,
              unratelimitedOverridesCount: 0,
              posture: 'zero-ringbuf-drop-scoped-sigkill-clean',
            },
          ],
        },
      ],
    },
    {
      type: 'apache-doris-be-compaction-memtable-card',
      dataKind: 'none',
      description:
        'Apache Doris BE tablet cumulative/base compaction score ceiling, MemTable flush queue depth, and E-235 TOO_MANY_VERSION write-stall rate card.',
      propsSchema: apacheDorisBeCompactionMemtableCardPropsSchema,
      examples: [
        {
          title: 'Apache Doris BE Compaction & MemTable Flush',
          tablets: [
            {
              id: 'dr1',
              clusterDatabaseTabletGroup: 'doris-olap-prod :: realtime_dwd.events',
              maxTabletCompactionScore: 118,
              memtableFlushQueueDepth: 4,
              tooManyVersionErrorsPerMin: 0,
              posture: 'compaction-balanced-memtable-clean',
            },
          ],
        },
      ],
    },
  ];
