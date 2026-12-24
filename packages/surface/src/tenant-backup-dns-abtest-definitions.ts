/**
 * Horizon-35: Pure-Tailwind Generative In-Canvas TenantIsolationCard, BackupSnapshotTable,
 * DnsRecordTable, and AbExperimentCard Surface Widgets
 * (crossing the 100+ milestone: 103 Rich / 115 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const tenantIsolationModeSchema = Type.Union([
  Type.Literal('shared-rls'),
  Type.Literal('dedicated-schema'),
  Type.Literal('dedicated-cluster'),
]);

export const tenantKmsModeSchema = Type.Union([
  Type.Literal('shared'),
  Type.Literal('dedicated-kms'),
  Type.Literal('byok'),
]);

export const tenantIsolationItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    name: Type.String({ minLength: 1, maxLength: 120 }),
    tier: Type.String({ minLength: 1, maxLength: 48 }),
    isolationMode: tenantIsolationModeSchema,
    kmsMode: tenantKmsModeSchema,
    cpuPercent: Type.Number({ minimum: 0, maximum: 100 }),
    noisyNeighborAlert: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const tenantIsolationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    tenants: Type.Array(tenantIsolationItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const backupRestoreDrillStatusSchema = Type.Union([
  Type.Literal('verified'),
  Type.Literal('untested'),
  Type.Literal('failed'),
]);

export const backupSnapshotStatusSchema = Type.Union([
  Type.Literal('ready'),
  Type.Literal('in-progress'),
  Type.Literal('corrupted'),
  Type.Literal('expired'),
]);

export const backupSnapshotItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    cluster: Type.String({ minLength: 1, maxLength: 120 }),
    rpoMinutes: Type.Number({ minimum: 0, maximum: 525600 }),
    sizeGb: Type.Number({ minimum: 0 }),
    encrypted: Type.Boolean(),
    restoreDrillStatus: backupRestoreDrillStatusSchema,
    status: backupSnapshotStatusSchema,
  },
  { additionalProperties: false },
);

export const backupSnapshotTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    actionLabel: Type.Optional(Type.String({ maxLength: 32 })),
    actionParam: Type.Optional(paramRefSchema),
    snapshots: Type.Array(backupSnapshotItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const dnsRecordTypeSchema = Type.Union([
  Type.Literal('A'),
  Type.Literal('AAAA'),
  Type.Literal('CNAME'),
  Type.Literal('TXT'),
  Type.Literal('MX'),
  Type.Literal('CAA'),
]);

export const dnsPropagationStatusSchema = Type.Union([
  Type.Literal('propagated'),
  Type.Literal('pending'),
  Type.Literal('mismatch'),
]);

export const dnsRecordItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    recordType: dnsRecordTypeSchema,
    name: Type.String({ minLength: 1, maxLength: 160 }),
    target: Type.String({ minLength: 1, maxLength: 240 }),
    ttlSeconds: Type.Integer({ minimum: 1, maximum: 604800 }),
    proxied: Type.Optional(Type.Boolean()),
    propagationStatus: dnsPropagationStatusSchema,
  },
  { additionalProperties: false },
);

export const dnsRecordTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    records: Type.Array(dnsRecordItemSchema, { minItems: 1, maxItems: 50 }),
  },
  { additionalProperties: false },
);

export const abExperimentVerdictSchema = Type.Union([
  Type.Literal('winning'),
  Type.Literal('neutral'),
  Type.Literal('regressing'),
  Type.Literal('insufficient-data'),
]);

export const abExperimentVariantItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    name: Type.String({ minLength: 1, maxLength: 96 }),
    isControl: Type.Optional(Type.Boolean()),
    trafficPercent: Type.Number({ minimum: 0, maximum: 100 }),
    sampleSize: Type.Integer({ minimum: 0 }),
    conversionRatePercent: Type.Number({ minimum: 0, maximum: 100 }),
  },
  { additionalProperties: false },
);

export const abExperimentCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    experimentId: Type.String({ minLength: 1, maxLength: 64 }),
    metricLabel: Type.String({ minLength: 1, maxLength: 96 }),
    pValue: Type.Number({ minimum: 0, maximum: 1 }),
    verdict: abExperimentVerdictSchema,
    param: Type.Optional(paramRefSchema),
    variants: Type.Array(abExperimentVariantItemSchema, { minItems: 2, maxItems: 10 }),
  },
  { additionalProperties: false },
);

export type TenantIsolationCardWidgetProps = Static<typeof tenantIsolationCardPropsSchema>;
export type BackupSnapshotTableWidgetProps = Static<typeof backupSnapshotTablePropsSchema>;
export type DnsRecordTableWidgetProps = Static<typeof dnsRecordTablePropsSchema>;
export type AbExperimentCardWidgetProps = Static<typeof abExperimentCardPropsSchema>;

export interface ComputedTenantIsolationSummary {
  readonly totalTenants: number;
  readonly dedicatedClusterCount: number;
  readonly dedicatedSchemaCount: number;
  readonly sharedRlsCount: number;
  readonly byokCount: number;
  readonly noisyNeighborCount: number;
  readonly maxCpuPercent: number;
}

export function computeTenantIsolationSummary(
  tenants: TenantIsolationCardWidgetProps['tenants'],
): ComputedTenantIsolationSummary {
  let dedicatedClusterCount = 0;
  let dedicatedSchemaCount = 0;
  let sharedRlsCount = 0;
  let byokCount = 0;
  let noisyNeighborCount = 0;
  let maxCpuPercent = 0;

  for (const t of tenants) {
    if (t.isolationMode === 'dedicated-cluster') dedicatedClusterCount += 1;
    else if (t.isolationMode === 'dedicated-schema') dedicatedSchemaCount += 1;
    else sharedRlsCount += 1;

    if (t.kmsMode === 'byok') byokCount += 1;
    if (t.noisyNeighborAlert === true || t.cpuPercent >= 85) noisyNeighborCount += 1;
    if (t.cpuPercent > maxCpuPercent) maxCpuPercent = t.cpuPercent;
  }

  return {
    totalTenants: tenants.length,
    dedicatedClusterCount,
    dedicatedSchemaCount,
    sharedRlsCount,
    byokCount,
    noisyNeighborCount,
    maxCpuPercent,
  };
}

export interface ComputedBackupSnapshotSummary {
  readonly totalSnapshots: number;
  readonly readyCount: number;
  readonly drillVerifiedCount: number;
  readonly drillFailedOrCorruptedCount: number;
  readonly unencryptedCount: number;
  readonly totalSizeGb: number;
  readonly maxRpoMinutes: number;
}

export function computeBackupSnapshotSummary(
  snapshots: BackupSnapshotTableWidgetProps['snapshots'],
): ComputedBackupSnapshotSummary {
  let readyCount = 0;
  let drillVerifiedCount = 0;
  let drillFailedOrCorruptedCount = 0;
  let unencryptedCount = 0;
  let totalSizeGb = 0;
  let maxRpoMinutes = 0;

  for (const snap of snapshots) {
    if (snap.status === 'ready') readyCount += 1;
    if (snap.restoreDrillStatus === 'verified') drillVerifiedCount += 1;
    if (snap.restoreDrillStatus === 'failed' || snap.status === 'corrupted') {
      drillFailedOrCorruptedCount += 1;
    }
    if (!snap.encrypted) unencryptedCount += 1;
    totalSizeGb += snap.sizeGb;
    if (snap.rpoMinutes > maxRpoMinutes) maxRpoMinutes = snap.rpoMinutes;
  }

  return {
    totalSnapshots: snapshots.length,
    readyCount,
    drillVerifiedCount,
    drillFailedOrCorruptedCount,
    unencryptedCount,
    totalSizeGb: Number(totalSizeGb.toFixed(2)),
    maxRpoMinutes,
  };
}

export interface ComputedDnsRecordSummary {
  readonly totalRecords: number;
  readonly propagatedCount: number;
  readonly pendingCount: number;
  readonly mismatchCount: number;
  readonly proxiedCount: number;
}

export function computeDnsRecordSummary(
  records: DnsRecordTableWidgetProps['records'],
): ComputedDnsRecordSummary {
  let propagatedCount = 0;
  let pendingCount = 0;
  let mismatchCount = 0;
  let proxiedCount = 0;

  for (const r of records) {
    if (r.propagationStatus === 'propagated') propagatedCount += 1;
    else if (r.propagationStatus === 'pending') pendingCount += 1;
    else mismatchCount += 1;

    if (r.proxied === true) proxiedCount += 1;
  }

  return {
    totalRecords: records.length,
    propagatedCount,
    pendingCount,
    mismatchCount,
    proxiedCount,
  };
}

export interface ComputedAbExperimentSummary {
  readonly variantCount: number;
  readonly totalSampleSize: number;
  readonly controlRatePercent: number;
  readonly bestVariantId: string;
  readonly bestRatePercent: number;
  readonly relativeLiftPercent: number;
  readonly statisticallySignificant: boolean;
}

export function computeAbExperimentSummary(
  variants: AbExperimentCardWidgetProps['variants'],
  pValue: number,
): ComputedAbExperimentSummary {
  let totalSampleSize = 0;
  const control = variants.find((v) => v.isControl === true) ?? variants[0];
  const controlRatePercent = control ? control.conversionRatePercent : 0;
  let bestVariantId = control?.id ?? '';
  let bestRatePercent = controlRatePercent;

  for (const v of variants) {
    totalSampleSize += v.sampleSize;
    if (v.conversionRatePercent > bestRatePercent) {
      bestRatePercent = v.conversionRatePercent;
      bestVariantId = v.id;
    }
  }

  const relativeLiftPercent =
    controlRatePercent > 0
      ? Number((((bestRatePercent - controlRatePercent) / controlRatePercent) * 100).toFixed(2))
      : 0;

  return {
    variantCount: variants.length,
    totalSampleSize,
    controlRatePercent,
    bestVariantId,
    bestRatePercent,
    relativeLiftPercent,
    statisticallySignificant: pValue < 0.05,
  };
}

export const tenantBackupDnsAbTestWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'tenant-isolation-card',
    dataKind: 'none',
    propsSchema: tenantIsolationCardPropsSchema,
    description:
      'Multi-tenant database & KMS isolation posture card displaying RLS/schema/cluster isolation tiers, BYOK encryption status, CPU utilization, noisy-neighbor alerts, and $param tenant drilldown.',
    examples: [
      {
        title: 'Enterprise Tenant Isolation & KMS Posture',
        param: '$selectedTenantId',
        tenants: [
          {
            id: 'ten-fin-01',
            name: 'Apex Clearing Corp',
            tier: 'enterprise-regulated',
            isolationMode: 'dedicated-cluster',
            kmsMode: 'byok',
            cpuPercent: 42,
            noisyNeighborAlert: false,
          },
          {
            id: 'ten-saas-02',
            name: 'Northwind Logistics',
            tier: 'growth',
            isolationMode: 'shared-rls',
            kmsMode: 'shared',
            cpuPercent: 89,
            noisyNeighborAlert: true,
          },
        ],
      },
    ],
  },
  {
    type: 'backup-snapshot-table',
    dataKind: 'none',
    propsSchema: backupSnapshotTablePropsSchema,
    description:
      'Disaster-recovery backup snapshot & PITR verification table displaying cluster RPO lag, storage footprint, encryption posture, restore drill outcomes, and $param drill trigger.',
    examples: [
      {
        title: 'PITR & Disaster Recovery Snapshots',
        actionLabel: 'Run Restore Drill',
        actionParam: '$backupAction',
        snapshots: [
          {
            id: 'snap-pg-01',
            cluster: 'pg-primary-ap-northeast',
            rpoMinutes: 4,
            sizeGb: 184.5,
            encrypted: true,
            restoreDrillStatus: 'verified',
            status: 'ready',
          },
          {
            id: 'snap-ch-02',
            cluster: 'analytics-warehouse-eu',
            rpoMinutes: 45,
            sizeGb: 920.0,
            encrypted: true,
            restoreDrillStatus: 'failed',
            status: 'ready',
          },
        ],
      },
    ],
  },
  {
    type: 'dns-record-table',
    dataKind: 'none',
    propsSchema: dnsRecordTablePropsSchema,
    description:
      'Authoritative & edge DNS record inventory table displaying A/AAAA/CNAME/TXT/MX/CAA records, TTL windows, edge proxy shields, propagation status, and $param record selection.',
    examples: [
      {
        title: 'Edge & Federation DNS Zone Inventory',
        param: '$selectedDnsRecordId',
        records: [
          {
            id: 'dns-1',
            recordType: 'A',
            name: 'gateway.console.internal',
            target: '10.42.0.18',
            ttlSeconds: 300,
            proxied: true,
            propagationStatus: 'propagated',
          },
          {
            id: 'dns-2',
            recordType: 'TXT',
            name: '_dmarc.console.internal',
            target: 'v=DMARC1; p=reject; pct=100',
            ttlSeconds: 3600,
            proxied: false,
            propagationStatus: 'mismatch',
          },
        ],
      },
    ],
  },
  {
    type: 'ab-experiment-card',
    dataKind: 'none',
    propsSchema: abExperimentCardPropsSchema,
    description:
      'Controlled A/B & multivariate experiment readout card displaying control vs treatment conversion rates, traffic splits, sample sizes, relative lift, p-value significance, and $param variant selection.',
    examples: [
      {
        title: 'Checkout One-Click Passkey Experiment',
        experimentId: 'exp-passkey-2026q4',
        metricLabel: 'Checkout Completion',
        pValue: 0.012,
        verdict: 'winning',
        param: '$selectedVariantId',
        variants: [
          {
            id: 'var-control',
            name: 'Control (OTP)',
            isControl: true,
            trafficPercent: 50,
            sampleSize: 14200,
            conversionRatePercent: 61.4,
          },
          {
            id: 'var-passkey',
            name: 'Treatment (Passkey)',
            isControl: false,
            trafficPercent: 50,
            sampleSize: 14180,
            conversionRatePercent: 68.9,
          },
        ],
      },
    ],
  },
];
