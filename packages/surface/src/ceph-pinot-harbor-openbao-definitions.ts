/**
 * Horizon-63: Pure-Tailwind Generative In-Canvas CephPlacementGroupScrubCard,
 * PinotRealtimeIngestionLagCard, HarborArtifactVulnerabilityGateCard, and
 * OpenbaoPkiCertRotationCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const cephPgScrubPostureSchema = Type.Union([
  Type.Literal('active-clean-scrub-current'),
  Type.Literal('deep-scrub-lag-or-remap-watch'),
  Type.Literal('undersized-degraded-or-inconsistent-risk'),
]);

export const cephPgScrubItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    poolPlacementGroup: Type.String({ minLength: 1, maxLength: 120 }),
    degradedObjects: Type.Integer({ minimum: 0 }),
    deepScrubAgeHours: Type.Number({ minimum: 0 }),
    osdNearfullPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: cephPgScrubPostureSchema,
  },
  { additionalProperties: false },
);

export const cephPlacementGroupScrubCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(cephPgScrubItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type CephPlacementGroupScrubCardWidgetProps = Static<
  typeof cephPlacementGroupScrubCardPropsSchema
>;

export interface CephPgScrubSummary {
  readonly poolCount: number;
  readonly degradedOrNearfullRiskCount: number;
  readonly totalDegradedObjects: number;
  readonly peakOsdNearfullPct: number;
}

export function computeCephPgScrubSummary(
  pools: readonly Static<typeof cephPgScrubItemSchema>[],
): CephPgScrubSummary {
  let degradedOrNearfullRiskCount = 0;
  let totalDegradedObjects = 0;
  let peakOsdNearfullPct = 0;
  for (const p of pools) {
    if (
      p.posture === 'undersized-degraded-or-inconsistent-risk' ||
      p.degradedObjects > 0 ||
      p.osdNearfullPct >= 85
    ) {
      degradedOrNearfullRiskCount += 1;
    }
    totalDegradedObjects += p.degradedObjects;
    if (p.osdNearfullPct > peakOsdNearfullPct) {
      peakOsdNearfullPct = p.osdNearfullPct;
    }
  }
  return {
    poolCount: pools.length,
    degradedOrNearfullRiskCount,
    totalDegradedObjects,
    peakOsdNearfullPct,
  };
}

export const pinotRealtimeLagPostureSchema = Type.Union([
  Type.Literal('llc-consuming-segments-caught-up'),
  Type.Literal('segment-commit-queue-watch'),
  Type.Literal('offset-lag-or-paused-consumption-risk'),
]);

export const pinotRealtimeLagItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tablePartitionGroup: Type.String({ minLength: 1, maxLength: 120 }),
    offsetLagRecords: Type.Integer({ minimum: 0 }),
    segmentCommitMs: Type.Number({ minimum: 0 }),
    pausedPartitions: Type.Integer({ minimum: 0 }),
    posture: pinotRealtimeLagPostureSchema,
  },
  { additionalProperties: false },
);

export const pinotRealtimeIngestionLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tables: Type.Array(pinotRealtimeLagItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type PinotRealtimeIngestionLagCardWidgetProps = Static<
  typeof pinotRealtimeIngestionLagCardPropsSchema
>;

export interface PinotRealtimeLagSummary {
  readonly tableCount: number;
  readonly lagOrPausedRiskCount: number;
  readonly peakOffsetLagRecords: number;
  readonly totalPausedPartitions: number;
}

export function computePinotRealtimeLagSummary(
  tables: readonly Static<typeof pinotRealtimeLagItemSchema>[],
): PinotRealtimeLagSummary {
  let lagOrPausedRiskCount = 0;
  let peakOffsetLagRecords = 0;
  let totalPausedPartitions = 0;
  for (const tb of tables) {
    if (
      tb.posture === 'offset-lag-or-paused-consumption-risk' ||
      tb.pausedPartitions > 0 ||
      tb.offsetLagRecords >= 100_000
    ) {
      lagOrPausedRiskCount += 1;
    }
    if (tb.offsetLagRecords > peakOffsetLagRecords) {
      peakOffsetLagRecords = tb.offsetLagRecords;
    }
    totalPausedPartitions += tb.pausedPartitions;
  }
  return {
    tableCount: tables.length,
    lagOrPausedRiskCount,
    peakOffsetLagRecords,
    totalPausedPartitions,
  };
}

export const harborVulnGatePostureSchema = Type.Union([
  Type.Literal('signed-sbom-zero-critical-verified'),
  Type.Literal('medium-cve-or-stale-scan-watch'),
  Type.Literal('critical-cve-or-unsigned-pull-blocked'),
]);

export const harborVulnGateItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    repositoryDigest: Type.String({ minLength: 1, maxLength: 120 }),
    criticalCveCount: Type.Integer({ minimum: 0 }),
    highFixableCveCount: Type.Integer({ minimum: 0 }),
    cosignSigned: Type.Boolean(),
    posture: harborVulnGatePostureSchema,
  },
  { additionalProperties: false },
);

export const harborArtifactVulnerabilityGateCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    artifacts: Type.Array(harborVulnGateItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type HarborArtifactVulnerabilityGateCardWidgetProps = Static<
  typeof harborArtifactVulnerabilityGateCardPropsSchema
>;

export interface HarborVulnGateSummary {
  readonly artifactCount: number;
  readonly pullBlockedCount: number;
  readonly totalCriticalCves: number;
  readonly unsignedCount: number;
}

export function computeHarborVulnGateSummary(
  artifacts: readonly Static<typeof harborVulnGateItemSchema>[],
): HarborVulnGateSummary {
  let pullBlockedCount = 0;
  let totalCriticalCves = 0;
  let unsignedCount = 0;
  for (const a of artifacts) {
    if (!a.cosignSigned) unsignedCount += 1;
    if (
      a.posture === 'critical-cve-or-unsigned-pull-blocked' ||
      a.criticalCveCount > 0 ||
      !a.cosignSigned
    ) {
      pullBlockedCount += 1;
    }
    totalCriticalCves += a.criticalCveCount;
  }
  return {
    artifactCount: artifacts.length,
    pullBlockedCount,
    totalCriticalCves,
    unsignedCount,
  };
}

export const openbaoPkiRotationPostureSchema = Type.Union([
  Type.Literal('ca-chain-and-crl-fresh'),
  Type.Literal('leaf-expiry-wave-or-crl-watch'),
  Type.Literal('ca-expiry-imminent-or-acme-failure-risk'),
]);

export const openbaoPkiRotationItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    pkiMountIssuer: Type.String({ minLength: 1, maxLength: 120 }),
    issuerDaysRemaining: Type.Integer({ minimum: 0 }),
    crlAgeMinutes: Type.Number({ minimum: 0 }),
    failedAcmeRenewals: Type.Integer({ minimum: 0 }),
    posture: openbaoPkiRotationPostureSchema,
  },
  { additionalProperties: false },
);

export const openbaoPkiCertRotationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    issuers: Type.Array(openbaoPkiRotationItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type OpenbaoPkiCertRotationCardWidgetProps = Static<
  typeof openbaoPkiCertRotationCardPropsSchema
>;

export interface OpenbaoPkiRotationSummary {
  readonly issuerCount: number;
  readonly expiryOrRenewalRiskCount: number;
  readonly minIssuerDaysRemaining: number;
  readonly totalFailedAcmeRenewals: number;
}

export function computeOpenbaoPkiRotationSummary(
  issuers: readonly Static<typeof openbaoPkiRotationItemSchema>[],
): OpenbaoPkiRotationSummary {
  let expiryOrRenewalRiskCount = 0;
  let minIssuerDaysRemaining = issuers.length > 0 ? Number.MAX_SAFE_INTEGER : 0;
  let totalFailedAcmeRenewals = 0;
  for (const iss of issuers) {
    if (
      iss.posture === 'ca-expiry-imminent-or-acme-failure-risk' ||
      iss.issuerDaysRemaining <= 14 ||
      iss.failedAcmeRenewals > 0
    ) {
      expiryOrRenewalRiskCount += 1;
    }
    if (iss.issuerDaysRemaining < minIssuerDaysRemaining) {
      minIssuerDaysRemaining = iss.issuerDaysRemaining;
    }
    totalFailedAcmeRenewals += iss.failedAcmeRenewals;
  }
  return {
    issuerCount: issuers.length,
    expiryOrRenewalRiskCount,
    minIssuerDaysRemaining,
    totalFailedAcmeRenewals,
  };
}

export const cephPinotHarborOpenbaoWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'ceph-placement-group-scrub-card',
      dataKind: 'none',
      description:
        'Ceph RADOS Placement Group degraded object count, deep-scrub lag hours, and OSD nearfull capacity % monitor card.',
      propsSchema: cephPlacementGroupScrubCardPropsSchema,
      examples: [
        {
          title: 'Ceph Placement Group Deep-Scrub & OSD Nearfull',
          pools: [
            {
              id: 'cp1',
              poolPlacementGroup: 'rbd-nvme-prod :: pg 14.3a',
              degradedObjects: 0,
              deepScrubAgeHours: 18.5,
              osdNearfullPct: 61.2,
              posture: 'active-clean-scrub-current',
            },
          ],
        },
      ],
    },
    {
      type: 'pinot-realtime-ingestion-lag-card',
      dataKind: 'none',
      description:
        'Apache Pinot real-time OLAP table LLC partition offset lag, segment commit latency ms, and paused partition monitor card.',
      propsSchema: pinotRealtimeIngestionLagCardPropsSchema,
      examples: [
        {
          title: 'Apache Pinot Real-Time LLC Segment Ingestion',
          tables: [
            {
              id: 'pn1',
              tablePartitionGroup: 'clickstream_REALTIME :: llc-group-02',
              offsetLagRecords: 420,
              segmentCommitMs: 185,
              pausedPartitions: 0,
              posture: 'llc-consuming-segments-caught-up',
            },
          ],
        },
      ],
    },
    {
      type: 'harbor-artifact-vulnerability-gate-card',
      dataKind: 'none',
      description:
        'CNCF Harbor OCI artifact Trivy critical/fixable-high CVE count, Cosign signature status, and pull-admission gate card.',
      propsSchema: harborArtifactVulnerabilityGateCardPropsSchema,
      examples: [
        {
          title: 'Harbor OCI Artifact Vulnerability & Cosign Gate',
          artifacts: [
            {
              id: 'hb1',
              repositoryDigest: 'prod/api-gateway@sha256:7f83b165',
              criticalCveCount: 0,
              highFixableCveCount: 0,
              cosignSigned: true,
              posture: 'signed-sbom-zero-critical-verified',
            },
          ],
        },
      ],
    },
    {
      type: 'openbao-pki-cert-rotation-card',
      dataKind: 'none',
      description:
        'CNCF OpenBao PKI intermediate CA days remaining, CRL rebuild lag minutes, and ACME leaf renewal failure monitor card.',
      propsSchema: openbaoPkiCertRotationCardPropsSchema,
      examples: [
        {
          title: 'OpenBao PKI Intermediate CA & ACME Rotation',
          issuers: [
            {
              id: 'ob1',
              pkiMountIssuer: 'pki-mesh-int :: mesh-ca-2026-q4',
              issuerDaysRemaining: 180,
              crlAgeMinutes: 4.5,
              failedAcmeRenewals: 0,
              posture: 'ca-chain-and-crl-fresh',
            },
          ],
        },
      ],
    },
  ];
