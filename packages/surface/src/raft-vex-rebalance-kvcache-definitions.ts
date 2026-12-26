/**
 * Horizon-49: Pure-Tailwind Generative In-Canvas EtcdRaftQuorumCard, SupplyChainCveVexCard,
 * KafkaConsumerRebalanceCard, and GpuKvCacheEvictionCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const raftMemberPostureSchema = Type.Union([
  Type.Literal('voter-healthy'),
  Type.Literal('wal-fsync-slow'),
  Type.Literal('quorum-degraded'),
]);

export const raftMemberItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    memberName: Type.String({ minLength: 1, maxLength: 120 }),
    role: Type.Union([Type.Literal('leader'), Type.Literal('follower'), Type.Literal('learner')]),
    walFsyncP99Ms: Type.Number({ minimum: 0 }),
    dbSizeUsedMb: Type.Number({ minimum: 0 }),
    dbQuotaMb: Type.Number({ minimum: 1 }),
    isHealthy: Type.Boolean(),
    posture: raftMemberPostureSchema,
  },
  { additionalProperties: false },
);

export const etcdRaftQuorumCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    members: Type.Array(raftMemberItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const vexFindingPostureSchema = Type.Union([
  Type.Literal('not-affected-vex'),
  Type.Literal('patch-scheduled'),
  Type.Literal('exploitable-critical'),
]);

export const vexFindingItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    cveId: Type.String({ minLength: 1, maxLength: 40 }),
    packageName: Type.String({ minLength: 1, maxLength: 120 }),
    cvssScore: Type.Number({ minimum: 0, maximum: 10 }),
    epssPct: Type.Number({ minimum: 0, maximum: 100 }),
    inKevCatalog: Type.Boolean(),
    vexStatus: Type.Union([
      Type.Literal('not_affected'),
      Type.Literal('under_investigation'),
      Type.Literal('affected'),
      Type.Literal('fixed'),
    ]),
    posture: vexFindingPostureSchema,
  },
  { additionalProperties: false },
);

export const supplyChainCveVexCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    findings: Type.Array(vexFindingItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const consumerRebalancePostureSchema = Type.Union([
  Type.Literal('cooperative-stable'),
  Type.Literal('lag-draining'),
  Type.Literal('rebalance-storm'),
]);

export const consumerGroupItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    groupId: Type.String({ minLength: 1, maxLength: 120 }),
    assignedPartitions: Type.Integer({ minimum: 0 }),
    totalLagRecords: Type.Integer({ minimum: 0 }),
    rebalances1h: Type.Integer({ minimum: 0 }),
    pollUtilizationPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: consumerRebalancePostureSchema,
  },
  { additionalProperties: false },
);

export const kafkaConsumerRebalanceCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    groups: Type.Array(consumerGroupItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const kvCachePoolPostureSchema = Type.Union([
  Type.Literal('paged-optimal'),
  Type.Literal('prefix-evicting'),
  Type.Literal('preemption-thrashing'),
]);

export const kvCachePoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    poolName: Type.String({ minLength: 1, maxLength: 120 }),
    kvBlocksUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    prefixHitPct: Type.Number({ minimum: 0, maximum: 100 }),
    preemptionsPerMin: Type.Number({ minimum: 0 }),
    ttftP95Ms: Type.Number({ minimum: 0 }),
    posture: kvCachePoolPostureSchema,
  },
  { additionalProperties: false },
);

export const gpuKvCacheEvictionCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(kvCachePoolItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type EtcdRaftQuorumCardWidgetProps = Static<typeof etcdRaftQuorumCardPropsSchema>;
export type SupplyChainCveVexCardWidgetProps = Static<typeof supplyChainCveVexCardPropsSchema>;
export type KafkaConsumerRebalanceCardWidgetProps = Static<typeof kafkaConsumerRebalanceCardPropsSchema>;
export type GpuKvCacheEvictionCardWidgetProps = Static<typeof gpuKvCacheEvictionCardPropsSchema>;

export interface EtcdRaftQuorumSummary {
  readonly voterCount: number;
  readonly healthyVoterCount: number;
  readonly quorumRequired: number;
  readonly hasQuorum: boolean;
  readonly maxWalFsyncP99Ms: number;
  readonly peakQuotaPct: number;
}

export function computeEtcdRaftQuorumSummary(
  members: EtcdRaftQuorumCardWidgetProps['members'],
): EtcdRaftQuorumSummary {
  let voterCount = 0;
  let healthyVoterCount = 0;
  let maxWalFsyncP99Ms = 0;
  let peakQuotaPct = 0;

  for (const m of members) {
    if (m.role !== 'learner') {
      voterCount += 1;
      if (m.isHealthy) healthyVoterCount += 1;
    }
    if (m.walFsyncP99Ms > maxWalFsyncP99Ms) maxWalFsyncP99Ms = m.walFsyncP99Ms;
    const q = m.dbQuotaMb > 0 ? (m.dbSizeUsedMb / m.dbQuotaMb) * 100 : 0;
    if (q > peakQuotaPct) peakQuotaPct = q;
  }

  const quorumRequired = Math.floor(voterCount / 2) + 1;
  return {
    voterCount,
    healthyVoterCount,
    quorumRequired,
    hasQuorum: voterCount > 0 && healthyVoterCount >= quorumRequired,
    maxWalFsyncP99Ms: Number(maxWalFsyncP99Ms.toFixed(1)),
    peakQuotaPct: Number(peakQuotaPct.toFixed(1)),
  };
}

export interface SupplyChainCveVexSummary {
  readonly findingCount: number;
  readonly exploitableCount: number;
  readonly suppressedVexCount: number;
  readonly kevCount: number;
  readonly maxEpssPct: number;
}

export function computeSupplyChainCveVexSummary(
  findings: SupplyChainCveVexCardWidgetProps['findings'],
): SupplyChainCveVexSummary {
  let exploitableCount = 0;
  let suppressedVexCount = 0;
  let kevCount = 0;
  let maxEpssPct = 0;

  for (const f of findings) {
    if (f.posture === 'exploitable-critical') exploitableCount += 1;
    if (f.vexStatus === 'not_affected' || f.posture === 'not-affected-vex') {
      suppressedVexCount += 1;
    }
    if (f.inKevCatalog) kevCount += 1;
    if (f.epssPct > maxEpssPct) maxEpssPct = f.epssPct;
  }

  return {
    findingCount: findings.length,
    exploitableCount,
    suppressedVexCount,
    kevCount,
    maxEpssPct: Number(maxEpssPct.toFixed(1)),
  };
}

export interface KafkaConsumerRebalanceSummary {
  readonly groupCount: number;
  readonly stableCount: number;
  readonly stormCount: number;
  readonly totalLagRecords: number;
  readonly totalRebalances1h: number;
}

export function computeKafkaConsumerRebalanceSummary(
  groups: KafkaConsumerRebalanceCardWidgetProps['groups'],
): KafkaConsumerRebalanceSummary {
  let stableCount = 0;
  let stormCount = 0;
  let totalLagRecords = 0;
  let totalRebalances1h = 0;

  for (const g of groups) {
    if (g.posture === 'cooperative-stable') stableCount += 1;
    if (g.posture === 'rebalance-storm') stormCount += 1;
    totalLagRecords += g.totalLagRecords;
    totalRebalances1h += g.rebalances1h;
  }

  return {
    groupCount: groups.length,
    stableCount,
    stormCount,
    totalLagRecords,
    totalRebalances1h,
  };
}

export interface GpuKvCacheEvictionSummary {
  readonly poolCount: number;
  readonly optimalCount: number;
  readonly thrashingCount: number;
  readonly avgPrefixHitPct: number;
  readonly totalPreemptionsPerMin: number;
}

export function computeGpuKvCacheEvictionSummary(
  pools: GpuKvCacheEvictionCardWidgetProps['pools'],
): GpuKvCacheEvictionSummary {
  let optimalCount = 0;
  let thrashingCount = 0;
  let hitSum = 0;
  let totalPreemptionsPerMin = 0;

  for (const pl of pools) {
    if (pl.posture === 'paged-optimal') optimalCount += 1;
    if (pl.posture === 'preemption-thrashing') thrashingCount += 1;
    hitSum += pl.prefixHitPct;
    totalPreemptionsPerMin += pl.preemptionsPerMin;
  }

  return {
    poolCount: pools.length,
    optimalCount,
    thrashingCount,
    avgPrefixHitPct:
      pools.length > 0 ? Number((hitSum / pools.length).toFixed(1)) : 0,
    totalPreemptionsPerMin: Number(totalPreemptionsPerMin.toFixed(1)),
  };
}

export const raftVexRebalanceKvcacheWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'etcd-raft-quorum-card',
    dataKind: 'none',
    propsSchema: etcdRaftQuorumCardPropsSchema,
    description:
      'Control-plane etcd/Raft consensus quorum voter health, WAL fsync p99 latency & MVCC DB space quota card with $param member selection and actionParam compaction/defrag trigger.',
    examples: [
      {
        title: 'Control-Plane etcd Raft Quorum & WAL Telemetry',
        param: '$selectedRaftMemberId',
        actionLabel: 'Defrag MVCC Store',
        actionParam: '$defragRaftMemberAction',
        members: [
          {
            id: 'etcd-1',
            memberName: 'etcd-cp-ap-1a',
            role: 'leader',
            walFsyncP99Ms: 4.2,
            dbSizeUsedMb: 1840,
            dbQuotaMb: 8192,
            isHealthy: true,
            posture: 'voter-healthy',
          },
          {
            id: 'etcd-2',
            memberName: 'etcd-cp-ap-1b',
            role: 'follower',
            walFsyncP99Ms: 28.5,
            dbSizeUsedMb: 6950,
            dbQuotaMb: 8192,
            isHealthy: true,
            posture: 'wal-fsync-slow',
          },
        ],
      },
    ],
  },
  {
    type: 'supply-chain-cve-vex-card',
    dataKind: 'none',
    propsSchema: supplyChainCveVexCardPropsSchema,
    description:
      'Container & SBOM CVE + EPSS exploit probability + OpenVEX reachability triage card displaying CVSS, EPSS %, CISA KEV status, VEX justification, $param CVE selection, and actionParam hotfix ticket trigger.',
    examples: [
      {
        title: 'OCI Artifact CVE & OpenVEX Exploitability Triage',
        param: '$selectedVexFindingId',
        actionLabel: 'Dispatch KEV Hotfix',
        actionParam: '$dispatchVexHotfixAction',
        findings: [
          {
            id: 'vex-1',
            cveId: 'CVE-2026-21480',
            packageName: 'libcrypto-tls',
            cvssScore: 9.1,
            epssPct: 84.5,
            inKevCatalog: true,
            vexStatus: 'affected',
            posture: 'exploitable-critical',
          },
          {
            id: 'vex-2',
            cveId: 'CVE-2026-18012',
            packageName: 'zlib-compat',
            cvssScore: 7.5,
            epssPct: 3.2,
            inKevCatalog: false,
            vexStatus: 'not_affected',
            posture: 'not-affected-vex',
          },
        ],
      },
    ],
  },
  {
    type: 'kafka-consumer-rebalance-card',
    dataKind: 'none',
    propsSchema: kafkaConsumerRebalanceCardPropsSchema,
    description:
      'Event-streaming Kafka consumer group cooperative-sticky rebalance storm, partition lag & max.poll.interval saturation card with $param group selection and actionParam static-membership stabilize trigger.',
    examples: [
      {
        title: 'Streaming Consumer Group Rebalance & Lag Posture',
        param: '$selectedConsumerGroupId',
        actionLabel: 'Pin Static Membership',
        actionParam: '$stabilizeConsumerGroupAction',
        groups: [
          {
            id: 'cg-billing',
            groupId: 'cg-ledger-settlement-v2',
            assignedPartitions: 24,
            totalLagRecords: 180,
            rebalances1h: 0,
            pollUtilizationPct: 26,
            posture: 'cooperative-stable',
          },
          {
            id: 'cg-audit',
            groupId: 'cg-siem-enrichment-workers',
            assignedPartitions: 48,
            totalLagRecords: 94200,
            rebalances1h: 14,
            pollUtilizationPct: 93,
            posture: 'rebalance-storm',
          },
        ],
      },
    ],
  },
  {
    type: 'gpu-kv-cache-eviction-card',
    dataKind: 'none',
    propsSchema: gpuKvCacheEvictionCardPropsSchema,
    description:
      'LLM inference cluster paged-attention GPU KV-cache block occupancy, prefix-cache hit rate & sequence preemption swap-out card with $param pool selection and actionParam chunked-prefill rebalance trigger.',
    examples: [
      {
        title: 'LLM Paged-Attention GPU KV-Cache & Preemption Telemetry',
        param: '$selectedKvPoolId',
        actionLabel: 'Rebalance Prefix Blocks',
        actionParam: '$rebalanceKvCacheAction',
        pools: [
          {
            id: 'kv-pool-a',
            poolName: 'vllm-decode-h200-east',
            kvBlocksUsedPct: 68.4,
            prefixHitPct: 81.2,
            preemptionsPerMin: 0.4,
            ttftP95Ms: 145,
            posture: 'paged-optimal',
          },
          {
            id: 'kv-pool-b',
            poolName: 'vllm-longctx-a100-west',
            kvBlocksUsedPct: 97.6,
            prefixHitPct: 29.5,
            preemptionsPerMin: 18.2,
            ttftP95Ms: 920,
            posture: 'preemption-thrashing',
          },
        ],
      },
    ],
  },
];
