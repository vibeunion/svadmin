/**
 * Horizon-52: Pure-Tailwind Generative In-Canvas VaultLeaseRenewalCard,
 * ValkeySlotMigrationCard, CephOsdScrubHealthCard, and KyvernoAdmissionPolicyCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const vaultLeasePostureSchema = Type.Union([
  Type.Literal('renewing-healthy'),
  Type.Literal('ttl-expiring-watch'),
  Type.Literal('renewal-failed-orphan-risk'),
]);

export const vaultLeaseEngineItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    mountPath: Type.String({ minLength: 1, maxLength: 120 }),
    activeLeases: Type.Integer({ minimum: 0 }),
    expiringUnder15m: Type.Integer({ minimum: 0 }),
    failedRenewals: Type.Integer({ minimum: 0 }),
    posture: vaultLeasePostureSchema,
  },
  { additionalProperties: false },
);

export const vaultLeaseRenewalCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    engines: Type.Array(vaultLeaseEngineItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const valkeySlotPostureSchema = Type.Union([
  Type.Literal('slots-balanced'),
  Type.Literal('resharding-active'),
  Type.Literal('eviction-or-slot-skew'),
]);

export const valkeyShardItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    shardGroup: Type.String({ minLength: 1, maxLength: 120 }),
    ownedSlots: Type.Integer({ minimum: 0, maximum: 16384 }),
    migratingSlots: Type.Integer({ minimum: 0, maximum: 16384 }),
    evictedKeysPerSec: Type.Number({ minimum: 0 }),
    memoryFillPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: valkeySlotPostureSchema,
  },
  { additionalProperties: false },
);

export const valkeySlotMigrationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    shards: Type.Array(valkeyShardItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const cephPgPostureSchema = Type.Union([
  Type.Literal('active-clean'),
  Type.Literal('scrub-lag-or-nearfull'),
  Type.Literal('degraded-slow-ops'),
]);

export const cephPoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    poolName: Type.String({ minLength: 1, maxLength: 120 }),
    degradedPgs: Type.Integer({ minimum: 0 }),
    slowOpsCount: Type.Integer({ minimum: 0 }),
    maxOsdFillPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: cephPgPostureSchema,
  },
  { additionalProperties: false },
);

export const cephOsdScrubHealthCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(cephPoolItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const kyvernoAdmissionPostureSchema = Type.Union([
  Type.Literal('enforcing-compliant'),
  Type.Literal('audit-violations-watch'),
  Type.Literal('fail-open-or-timeout-risk'),
]);

export const kyvernoPolicyItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    policyName: Type.String({ minLength: 1, maxLength: 120 }),
    mode: Type.Union([Type.Literal('Enforce'), Type.Literal('Audit')]),
    blockedCount: Type.Integer({ minimum: 0 }),
    webhookP99Ms: Type.Number({ minimum: 0 }),
    failOpen: Type.Boolean(),
    posture: kyvernoAdmissionPostureSchema,
  },
  { additionalProperties: false },
);

export const kyvernoAdmissionPolicyCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    policies: Type.Array(kyvernoPolicyItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export type VaultLeaseRenewalCardWidgetProps = Static<
  typeof vaultLeaseRenewalCardPropsSchema
>;
export type ValkeySlotMigrationCardWidgetProps = Static<
  typeof valkeySlotMigrationCardPropsSchema
>;
export type CephOsdScrubHealthCardWidgetProps = Static<
  typeof cephOsdScrubHealthCardPropsSchema
>;
export type KyvernoAdmissionPolicyCardWidgetProps = Static<
  typeof kyvernoAdmissionPolicyCardPropsSchema
>;

export interface VaultLeaseRenewalSummary {
  readonly engineCount: number;
  readonly riskEngineCount: number;
  readonly totalExpiringUnder15m: number;
  readonly totalFailedRenewals: number;
}

export function computeVaultLeaseRenewalSummary(
  engines: VaultLeaseRenewalCardWidgetProps['engines'],
): VaultLeaseRenewalSummary {
  let riskEngineCount = 0;
  let totalExpiringUnder15m = 0;
  let totalFailedRenewals = 0;
  for (const e of engines) {
    if (e.posture === 'renewal-failed-orphan-risk' || e.failedRenewals > 0) {
      riskEngineCount += 1;
    }
    totalExpiringUnder15m += e.expiringUnder15m;
    totalFailedRenewals += e.failedRenewals;
  }
  return {
    engineCount: engines.length,
    riskEngineCount,
    totalExpiringUnder15m,
    totalFailedRenewals,
  };
}

export interface ValkeySlotMigrationSummary {
  readonly shardCount: number;
  readonly skewedShardCount: number;
  readonly totalMigratingSlots: number;
  readonly maxMemoryFillPct: number;
}

export function computeValkeySlotMigrationSummary(
  shards: ValkeySlotMigrationCardWidgetProps['shards'],
): ValkeySlotMigrationSummary {
  let skewedShardCount = 0;
  let totalMigratingSlots = 0;
  let maxMemoryFillPct = 0;
  for (const s of shards) {
    if (s.posture === 'eviction-or-slot-skew' || s.evictedKeysPerSec > 0) {
      skewedShardCount += 1;
    }
    totalMigratingSlots += s.migratingSlots;
    if (s.memoryFillPct > maxMemoryFillPct) maxMemoryFillPct = s.memoryFillPct;
  }
  return {
    shardCount: shards.length,
    skewedShardCount,
    totalMigratingSlots,
    maxMemoryFillPct: Number(maxMemoryFillPct.toFixed(1)),
  };
}

export interface CephOsdScrubHealthSummary {
  readonly poolCount: number;
  readonly degradedPoolCount: number;
  readonly totalDegradedPgs: number;
  readonly peakOsdFillPct: number;
}

export function computeCephOsdScrubHealthSummary(
  pools: CephOsdScrubHealthCardWidgetProps['pools'],
): CephOsdScrubHealthSummary {
  let degradedPoolCount = 0;
  let totalDegradedPgs = 0;
  let peakOsdFillPct = 0;
  for (const p of pools) {
    if (p.posture === 'degraded-slow-ops' || p.degradedPgs > 0) {
      degradedPoolCount += 1;
    }
    totalDegradedPgs += p.degradedPgs;
    if (p.maxOsdFillPct > peakOsdFillPct) peakOsdFillPct = p.maxOsdFillPct;
  }
  return {
    poolCount: pools.length,
    degradedPoolCount,
    totalDegradedPgs,
    peakOsdFillPct: Number(peakOsdFillPct.toFixed(1)),
  };
}

export interface KyvernoAdmissionPolicySummary {
  readonly policyCount: number;
  readonly failOpenRiskCount: number;
  readonly totalBlockedCount: number;
  readonly maxWebhookP99Ms: number;
}

export function computeKyvernoAdmissionPolicySummary(
  policies: KyvernoAdmissionPolicyCardWidgetProps['policies'],
): KyvernoAdmissionPolicySummary {
  let failOpenRiskCount = 0;
  let totalBlockedCount = 0;
  let maxWebhookP99Ms = 0;
  for (const pol of policies) {
    if (pol.posture === 'fail-open-or-timeout-risk' || pol.failOpen) {
      failOpenRiskCount += 1;
    }
    totalBlockedCount += pol.blockedCount;
    if (pol.webhookP99Ms > maxWebhookP99Ms) maxWebhookP99Ms = pol.webhookP99Ms;
  }
  return {
    policyCount: policies.length,
    failOpenRiskCount,
    totalBlockedCount,
    maxWebhookP99Ms: Number(maxWebhookP99Ms.toFixed(1)),
  };
}

export const vaultRedisCephKyvernoWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'vault-lease-renewal-card',
      dataKind: 'none',
      propsSchema: vaultLeaseRenewalCardPropsSchema,
      description:
        'Dynamic secrets engine lease TTL expiration, renewal failure queue & orphan-lease risk card with $param mount selection and actionParam emergency lease-rotation trigger.',
      examples: [
        {
          title: 'Dynamic Secrets Lease TTL & Renewal Health',
          param: '$selectedVaultMountId',
          actionLabel: 'Rotate Expiring Leases',
          actionParam: '$rotateVaultLeasesAction',
          engines: [
            {
              id: 'vl-1',
              mountPath: 'database/creds/orders-rw',
              activeLeases: 420,
              expiringUnder15m: 38,
              failedRenewals: 6,
              posture: 'renewal-failed-orphan-risk',
            },
            {
              id: 'vl-2',
              mountPath: 'pki_int/issue/mesh-svid',
              activeLeases: 1280,
              expiringUnder15m: 4,
              failedRenewals: 0,
              posture: 'renewing-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'valkey-slot-migration-card',
      dataKind: 'none',
      propsSchema: valkeySlotMigrationCardPropsSchema,
      description:
        'Valkey / Redis Cluster 16,384 hash-slot resharding migration, key eviction rate & shard memory saturation card with $param shard selection and actionParam rebalance trigger.',
      examples: [
        {
          title: 'Valkey Cluster 16384-Slot Migration & Eviction Skew',
          param: '$selectedValkeyShardId',
          actionLabel: 'Rebalance Hash Slots',
          actionParam: '$rebalanceValkeyAction',
          shards: [
            {
              id: 'vk-1',
              shardGroup: 'valkey-session-shard-01',
              ownedSlots: 6140,
              migratingSlots: 420,
              evictedKeysPerSec: 185.4,
              memoryFillPct: 93.8,
              posture: 'eviction-or-slot-skew',
            },
            {
              id: 'vk-2',
              shardGroup: 'valkey-session-shard-02',
              ownedSlots: 5122,
              migratingSlots: 0,
              evictedKeysPerSec: 0,
              memoryFillPct: 61.2,
              posture: 'slots-balanced',
            },
          ],
        },
      ],
    },
    {
      type: 'ceph-osd-scrub-health-card',
      dataKind: 'none',
      propsSchema: cephOsdScrubHealthCardPropsSchema,
      description:
        'Distributed storage placement-group active+clean health, OSD slow ops & nearfull capacity card with $param pool selection and actionParam deep-scrub throttle trigger.',
      examples: [
        {
          title: 'Ceph Placement-Group Scrub & OSD Nearfull Posture',
          param: '$selectedCephPoolId',
          actionLabel: 'Throttle Deep Scrub',
          actionParam: '$throttleCephScrubAction',
          pools: [
            {
              id: 'cp-1',
              poolName: 'rbd-nvme-postgres-wal',
              degradedPgs: 14,
              slowOpsCount: 27,
              maxOsdFillPct: 87.5,
              posture: 'degraded-slow-ops',
            },
            {
              id: 'cp-2',
              poolName: 'rgw-archive-ec42',
              degradedPgs: 0,
              slowOpsCount: 0,
              maxOsdFillPct: 64.0,
              posture: 'active-clean',
            },
          ],
        },
      ],
    },
    {
      type: 'kyverno-admission-policy-card',
      dataKind: 'none',
      propsSchema: kyvernoAdmissionPolicyCardPropsSchema,
      description:
        'Kubernetes admission webhook Enforce/Audit policy blocks, P99 webhook latency & fail-open posture card with $param policy selection and actionParam fail-closed lock trigger.',
      examples: [
        {
          title: 'Kubernetes Admission Policy & Webhook Latency Posture',
          param: '$selectedAdmissionPolicyId',
          actionLabel: 'Enforce Fail-Closed',
          actionParam: '$enforceAdmissionFailClosedAction',
          policies: [
            {
              id: 'ky-1',
              policyName: 'require-ro-rootfs-and-digest',
              mode: 'Enforce',
              blockedCount: 19,
              webhookP99Ms: 410,
              failOpen: true,
              posture: 'fail-open-or-timeout-risk',
            },
            {
              id: 'ky-2',
              policyName: 'disallow-host-network-ns',
              mode: 'Enforce',
              blockedCount: 0,
              webhookP99Ms: 28,
              failOpen: false,
              posture: 'enforcing-compliant',
            },
          ],
        },
      ],
    },
  ];
