/**
 * Horizon-68: Pure-Tailwind Generative In-Canvas IstioAmbientHboneWaypointDriftCard,
 * TrinoWorkerMemorySpillSkewCard, LonghornVolumeReplicaRebuildCard, and
 * KeycloakRealmTokenSessionStormCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const istioAmbientWaypointPostureSchema = Type.Union([
  Type.Literal('hbone-mtls-waypoint-authz-synced'),
  Type.Literal('ztunnel-xds-lag-or-l4-fallback-watch'),
  Type.Literal('waypoint-authz-deny-or-hbone-handshake-risk'),
]);

export const istioAmbientWaypointItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    namespaceWaypointService: Type.String({ minLength: 1, maxLength: 120 }),
    hboneHandshakeFailuresPerMin: Type.Number({ minimum: 0 }),
    waypointAuthzDeniesPerMin: Type.Number({ minimum: 0 }),
    xdsConfigSyncLagSec: Type.Number({ minimum: 0 }),
    posture: istioAmbientWaypointPostureSchema,
  },
  { additionalProperties: false },
);

export const istioAmbientHboneWaypointDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    waypoints: Type.Array(istioAmbientWaypointItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type IstioAmbientHboneWaypointDriftCardWidgetProps = Static<
  typeof istioAmbientHboneWaypointDriftCardPropsSchema
>;

export interface IstioAmbientHboneWaypointDriftSummary {
  readonly waypointCount: number;
  readonly hboneOrAuthzRiskCount: number;
  readonly totalHandshakeFailuresPerMin: number;
  readonly maxXdsSyncLagSec: number;
}

export function computeIstioAmbientHboneWaypointDriftSummary(
  waypoints: readonly Static<typeof istioAmbientWaypointItemSchema>[],
): IstioAmbientHboneWaypointDriftSummary {
  let hboneOrAuthzRiskCount = 0;
  let totalHandshakeFailuresPerMin = 0;
  let maxXdsSyncLagSec = 0;
  for (const w of waypoints) {
    if (
      w.posture === 'waypoint-authz-deny-or-hbone-handshake-risk' ||
      w.hboneHandshakeFailuresPerMin >= 5 ||
      w.xdsConfigSyncLagSec >= 60
    ) {
      hboneOrAuthzRiskCount += 1;
    }
    totalHandshakeFailuresPerMin += w.hboneHandshakeFailuresPerMin;
    if (w.xdsConfigSyncLagSec > maxXdsSyncLagSec) {
      maxXdsSyncLagSec = w.xdsConfigSyncLagSec;
    }
  }
  return {
    waypointCount: waypoints.length,
    hboneOrAuthzRiskCount,
    totalHandshakeFailuresPerMin: Number(totalHandshakeFailuresPerMin.toFixed(2)),
    maxXdsSyncLagSec,
  };
}

export const trinoWorkerSpillPostureSchema = Type.Union([
  Type.Literal('memory-balanced-zero-oom-healthy'),
  Type.Literal('join-skew-or-disk-spill-watch'),
  Type.Literal('worker-oom-or-queued-starvation-risk'),
]);

export const trinoWorkerSpillItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    resourceGroupCatalogPool: Type.String({ minLength: 1, maxLength: 120 }),
    workerMemoryUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    diskSpillGibPerMin: Type.Number({ minimum: 0 }),
    queuedQueries: Type.Integer({ minimum: 0 }),
    posture: trinoWorkerSpillPostureSchema,
  },
  { additionalProperties: false },
);

export const trinoWorkerMemorySpillSkewCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(trinoWorkerSpillItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type TrinoWorkerMemorySpillSkewCardWidgetProps = Static<
  typeof trinoWorkerMemorySpillSkewCardPropsSchema
>;

export interface TrinoWorkerMemorySpillSkewSummary {
  readonly poolCount: number;
  readonly oomOrQueueRiskCount: number;
  readonly maxWorkerMemoryPct: number;
  readonly totalDiskSpillGibPerMin: number;
}

export function computeTrinoWorkerMemorySpillSkewSummary(
  pools: readonly Static<typeof trinoWorkerSpillItemSchema>[],
): TrinoWorkerMemorySpillSkewSummary {
  let oomOrQueueRiskCount = 0;
  let maxWorkerMemoryPct = 0;
  let totalDiskSpillGibPerMin = 0;
  for (const p of pools) {
    if (
      p.posture === 'worker-oom-or-queued-starvation-risk' ||
      p.workerMemoryUsedPct >= 90 ||
      p.queuedQueries >= 150
    ) {
      oomOrQueueRiskCount += 1;
    }
    if (p.workerMemoryUsedPct > maxWorkerMemoryPct) {
      maxWorkerMemoryPct = p.workerMemoryUsedPct;
    }
    totalDiskSpillGibPerMin += p.diskSpillGibPerMin;
  }
  return {
    poolCount: pools.length,
    oomOrQueueRiskCount,
    maxWorkerMemoryPct,
    totalDiskSpillGibPerMin: Number(totalDiskSpillGibPerMin.toFixed(2)),
  };
}

export const longhornReplicaRebuildPostureSchema = Type.Union([
  Type.Literal('three-replicas-healthy-backup-fresh'),
  Type.Literal('replica-rebuilding-or-snapshot-chain-watch'),
  Type.Literal('volume-degraded-or-faulted-replica-risk'),
]);

export const longhornReplicaRebuildItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    namespacePvcVolume: Type.String({ minLength: 1, maxLength: 120 }),
    healthyReplicas: Type.Integer({ minimum: 0 }),
    rebuildProgressPct: Type.Number({ minimum: 0, maximum: 100 }),
    snapshotChainCount: Type.Integer({ minimum: 0 }),
    posture: longhornReplicaRebuildPostureSchema,
  },
  { additionalProperties: false },
);

export const longhornVolumeReplicaRebuildCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    volumes: Type.Array(longhornReplicaRebuildItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type LonghornVolumeReplicaRebuildCardWidgetProps = Static<
  typeof longhornVolumeReplicaRebuildCardPropsSchema
>;

export interface LonghornVolumeReplicaRebuildSummary {
  readonly volumeCount: number;
  readonly degradedOrFaultedRiskCount: number;
  readonly minHealthyReplicas: number;
  readonly maxSnapshotChainCount: number;
}

export function computeLonghornVolumeReplicaRebuildSummary(
  volumes: readonly Static<typeof longhornReplicaRebuildItemSchema>[],
): LonghornVolumeReplicaRebuildSummary {
  let degradedOrFaultedRiskCount = 0;
  let minHealthyReplicas = volumes.length > 0 ? Number.MAX_SAFE_INTEGER : 0;
  let maxSnapshotChainCount = 0;
  for (const v of volumes) {
    if (
      v.posture === 'volume-degraded-or-faulted-replica-risk' ||
      v.healthyReplicas < 2
    ) {
      degradedOrFaultedRiskCount += 1;
    }
    if (v.healthyReplicas < minHealthyReplicas) {
      minHealthyReplicas = v.healthyReplicas;
    }
    if (v.snapshotChainCount > maxSnapshotChainCount) {
      maxSnapshotChainCount = v.snapshotChainCount;
    }
  }
  return {
    volumeCount: volumes.length,
    degradedOrFaultedRiskCount,
    minHealthyReplicas: minHealthyReplicas === Number.MAX_SAFE_INTEGER ? 0 : minHealthyReplicas,
    maxSnapshotChainCount,
  };
}

export const keycloakSessionStormPostureSchema = Type.Union([
  Type.Literal('infinispan-sessions-balanced-jwks-fresh'),
  Type.Literal('refresh-token-burst-or-cache-eviction-watch'),
  Type.Literal('credential-stuffing-or-token-storm-risk'),
]);

export const keycloakSessionStormItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    realmClientFlow: Type.String({ minLength: 1, maxLength: 120 }),
    tokenRefreshPerSec: Type.Number({ minimum: 0 }),
    failedGrantPerMin: Type.Number({ minimum: 0 }),
    sessionCacheUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: keycloakSessionStormPostureSchema,
  },
  { additionalProperties: false },
);

export const keycloakRealmTokenSessionStormCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    realms: Type.Array(keycloakSessionStormItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type KeycloakRealmTokenSessionStormCardWidgetProps = Static<
  typeof keycloakRealmTokenSessionStormCardPropsSchema
>;

export interface KeycloakRealmTokenSessionStormSummary {
  readonly realmCount: number;
  readonly stormOrStuffingRiskCount: number;
  readonly totalTokenRefreshPerSec: number;
  readonly maxSessionCacheUsedPct: number;
}

export function computeKeycloakRealmTokenSessionStormSummary(
  realms: readonly Static<typeof keycloakSessionStormItemSchema>[],
): KeycloakRealmTokenSessionStormSummary {
  let stormOrStuffingRiskCount = 0;
  let totalTokenRefreshPerSec = 0;
  let maxSessionCacheUsedPct = 0;
  for (const r of realms) {
    if (
      r.posture === 'credential-stuffing-or-token-storm-risk' ||
      r.failedGrantPerMin >= 60 ||
      r.sessionCacheUsedPct >= 90
    ) {
      stormOrStuffingRiskCount += 1;
    }
    totalTokenRefreshPerSec += r.tokenRefreshPerSec;
    if (r.sessionCacheUsedPct > maxSessionCacheUsedPct) {
      maxSessionCacheUsedPct = r.sessionCacheUsedPct;
    }
  }
  return {
    realmCount: realms.length,
    stormOrStuffingRiskCount,
    totalTokenRefreshPerSec: Number(totalTokenRefreshPerSec.toFixed(2)),
    maxSessionCacheUsedPct,
  };
}

export const istioTrinoLonghornKeycloakWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'istio-ambient-hbone-waypoint-drift-card',
      dataKind: 'none',
      description:
        'CNCF Istio Ambient mesh ztunnel HBONE mTLS handshake failures, L7 waypoint AuthorizationPolicy denies, and xDS sync lag card.',
      propsSchema: istioAmbientHboneWaypointDriftCardPropsSchema,
      examples: [
        {
          title: 'Istio Ambient ztunnel & Waypoint Posture',
          waypoints: [
            {
              id: 'ist1',
              namespaceWaypointService: 'checkout/payments-waypoint :: HBONE:15008',
              hboneHandshakeFailuresPerMin: 0,
              waypointAuthzDeniesPerMin: 0.2,
              xdsConfigSyncLagSec: 1.4,
              posture: 'hbone-mtls-waypoint-authz-synced',
            },
          ],
        },
      ],
    },
    {
      type: 'trino-worker-memory-spill-skew-card',
      dataKind: 'none',
      description:
        'Trino distributed SQL engine ResourceGroup worker memory saturation, encrypted disk spill throughput, and queued query skew card.',
      propsSchema: trinoWorkerMemorySpillSkewCardPropsSchema,
      examples: [
        {
          title: 'Trino Worker Memory & Disk Spill Skew',
          pools: [
            {
              id: 'trn1',
              resourceGroupCatalogPool: 'bi-interactive-prod :: iceberg.lakehouse',
              workerMemoryUsedPct: 61.5,
              diskSpillGibPerMin: 0.4,
              queuedQueries: 6,
              posture: 'memory-balanced-zero-oom-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'longhorn-volume-replica-rebuild-card',
      dataKind: 'none',
      description:
        'CNCF Longhorn distributed Kubernetes block volume healthy replica quorum, live replica rebuild progress, and snapshot chain bloat card.',
      propsSchema: longhornVolumeReplicaRebuildCardPropsSchema,
      examples: [
        {
          title: 'Longhorn Distributed Block Replica Health',
          volumes: [
            {
              id: 'lh1',
              namespacePvcVolume: 'stateful-db/pvc-cnpg-primary-0',
              healthyReplicas: 3,
              rebuildProgressPct: 100,
              snapshotChainCount: 8,
              posture: 'three-replicas-healthy-backup-fresh',
            },
          ],
        },
      ],
    },
    {
      type: 'keycloak-realm-token-session-storm-card',
      dataKind: 'none',
      description:
        'CNCF Keycloak OIDC/OAuth2 realm token refresh storm, failed grant credential-stuffing rate, and Infinispan session cache pressure card.',
      propsSchema: keycloakRealmTokenSessionStormCardPropsSchema,
      examples: [
        {
          title: 'Keycloak Realm Token & Session Cache Health',
          realms: [
            {
              id: 'kc1',
              realmClientFlow: 'enterprise-sso :: console-pkce-client',
              tokenRefreshPerSec: 42.5,
              failedGrantPerMin: 1.2,
              sessionCacheUsedPct: 48.0,
              posture: 'infinispan-sessions-balanced-jwks-fresh',
            },
          ],
        },
      ],
    },
  ];
