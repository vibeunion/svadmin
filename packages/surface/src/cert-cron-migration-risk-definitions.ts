/**
 * Horizon-34: Pure-Tailwind Generative In-Canvas CertificateExpiryTable, CronJobScheduleCard,
 * MigrationHistoryTable, and RiskMatrixCard Surface Widgets
 * (reaching 99 Rich / 111 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const certificateProtocolSchema = Type.Union([
  Type.Literal('tls'),
  Type.Literal('mtls'),
  Type.Literal('saml'),
  Type.Literal('codesign'),
]);

export const certificateExpiryStatusSchema = Type.Union([
  Type.Literal('valid'),
  Type.Literal('expiring-soon'),
  Type.Literal('expired'),
  Type.Literal('revoked'),
]);

export const certificateExpiryItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    domain: Type.String({ minLength: 1, maxLength: 160 }),
    issuer: Type.String({ minLength: 1, maxLength: 96 }),
    protocol: certificateProtocolSchema,
    daysRemaining: Type.Number({ minimum: -3650, maximum: 3650 }),
    autoRenew: Type.Optional(Type.Boolean()),
    status: certificateExpiryStatusSchema,
  },
  { additionalProperties: false },
);

export const certificateExpiryTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    certificates: Type.Array(certificateExpiryItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const cronJobExecutionStatusSchema = Type.Union([
  Type.Literal('succeeded'),
  Type.Literal('running'),
  Type.Literal('failed'),
  Type.Literal('missed'),
  Type.Literal('paused'),
]);

export const cronJobScheduleItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    name: Type.String({ minLength: 1, maxLength: 120 }),
    schedule: Type.String({ minLength: 1, maxLength: 64 }),
    status: cronJobExecutionStatusSchema,
    lastDurationMs: Type.Optional(Type.Number({ minimum: 0 })),
    nextRun: Type.Optional(Type.String({ maxLength: 48 })),
    consecutiveFailures: Type.Optional(Type.Number({ minimum: 0 })),
  },
  { additionalProperties: false },
);

export const cronJobScheduleCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    actionLabel: Type.Optional(Type.String({ maxLength: 32 })),
    actionParam: Type.Optional(paramRefSchema),
    jobs: Type.Array(cronJobScheduleItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const migrationEntryStatusSchema = Type.Union([
  Type.Literal('applied'),
  Type.Literal('pending'),
  Type.Literal('running'),
  Type.Literal('failed'),
  Type.Literal('drifted'),
]);

export const migrationHistoryItemSchema = Type.Object(
  {
    version: Type.String({ minLength: 1, maxLength: 64 }),
    name: Type.String({ minLength: 1, maxLength: 140 }),
    checksum: Type.String({ minLength: 1, maxLength: 96 }),
    status: migrationEntryStatusSchema,
    durationMs: Type.Optional(Type.Number({ minimum: 0 })),
    reversible: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const migrationHistoryTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    migrations: Type.Array(migrationHistoryItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const riskMitigationStatusSchema = Type.Union([
  Type.Literal('mitigated'),
  Type.Literal('active'),
  Type.Literal('accepted'),
]);

export const riskMatrixItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    title: Type.String({ minLength: 1, maxLength: 160 }),
    category: Type.Optional(Type.String({ maxLength: 48 })),
    likelihood: Type.Integer({ minimum: 1, maximum: 5 }),
    impact: Type.Integer({ minimum: 1, maximum: 5 }),
    mitigationStatus: riskMitigationStatusSchema,
    owner: Type.Optional(Type.String({ maxLength: 64 })),
  },
  { additionalProperties: false },
);

export const riskMatrixCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    risks: Type.Array(riskMatrixItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type CertificateExpiryTableWidgetProps = Static<typeof certificateExpiryTablePropsSchema>;
export type CronJobScheduleCardWidgetProps = Static<typeof cronJobScheduleCardPropsSchema>;
export type MigrationHistoryTableWidgetProps = Static<typeof migrationHistoryTablePropsSchema>;
export type RiskMatrixCardWidgetProps = Static<typeof riskMatrixCardPropsSchema>;

export interface ComputedCertificateExpirySummary {
  readonly totalCertificates: number;
  readonly validCount: number;
  readonly expiringSoonCount: number;
  readonly expiredOrRevokedCount: number;
  readonly manualRenewRiskCount: number;
  readonly minDaysRemaining: number;
}

export function computeCertificateExpirySummary(
  certificates: CertificateExpiryTableWidgetProps['certificates'],
): ComputedCertificateExpirySummary {
  let validCount = 0;
  let expiringSoonCount = 0;
  let expiredOrRevokedCount = 0;
  let manualRenewRiskCount = 0;
  let minDaysRemaining = certificates.length > 0 ? Number.POSITIVE_INFINITY : 0;

  for (const cert of certificates) {
    if (cert.status === 'valid') validCount += 1;
    else if (cert.status === 'expiring-soon') expiringSoonCount += 1;
    else expiredOrRevokedCount += 1;

    if (cert.autoRenew === false && cert.daysRemaining <= 30) {
      manualRenewRiskCount += 1;
    }
    if (cert.daysRemaining < minDaysRemaining) {
      minDaysRemaining = cert.daysRemaining;
    }
  }

  return {
    totalCertificates: certificates.length,
    validCount,
    expiringSoonCount,
    expiredOrRevokedCount,
    manualRenewRiskCount,
    minDaysRemaining: Number.isFinite(minDaysRemaining) ? minDaysRemaining : 0,
  };
}

export interface ComputedCronJobScheduleSummary {
  readonly totalJobs: number;
  readonly succeededCount: number;
  readonly runningCount: number;
  readonly failedOrMissedCount: number;
  readonly pausedCount: number;
  readonly maxConsecutiveFailures: number;
}

export function computeCronJobScheduleSummary(
  jobs: CronJobScheduleCardWidgetProps['jobs'],
): ComputedCronJobScheduleSummary {
  let succeededCount = 0;
  let runningCount = 0;
  let failedOrMissedCount = 0;
  let pausedCount = 0;
  let maxConsecutiveFailures = 0;

  for (const job of jobs) {
    if (job.status === 'succeeded') succeededCount += 1;
    else if (job.status === 'running') runningCount += 1;
    else if (job.status === 'failed' || job.status === 'missed') failedOrMissedCount += 1;
    else if (job.status === 'paused') pausedCount += 1;

    if (
      typeof job.consecutiveFailures === 'number' &&
      job.consecutiveFailures > maxConsecutiveFailures
    ) {
      maxConsecutiveFailures = job.consecutiveFailures;
    }
  }

  return {
    totalJobs: jobs.length,
    succeededCount,
    runningCount,
    failedOrMissedCount,
    pausedCount,
    maxConsecutiveFailures,
  };
}

export interface ComputedMigrationHistorySummary {
  readonly totalMigrations: number;
  readonly appliedCount: number;
  readonly pendingOrRunningCount: number;
  readonly failedCount: number;
  readonly driftedCount: number;
  readonly irreversibleCount: number;
}

export function computeMigrationHistorySummary(
  migrations: MigrationHistoryTableWidgetProps['migrations'],
): ComputedMigrationHistorySummary {
  let appliedCount = 0;
  let pendingOrRunningCount = 0;
  let failedCount = 0;
  let driftedCount = 0;
  let irreversibleCount = 0;

  for (const m of migrations) {
    if (m.status === 'applied') appliedCount += 1;
    else if (m.status === 'pending' || m.status === 'running') pendingOrRunningCount += 1;
    else if (m.status === 'failed') failedCount += 1;
    else if (m.status === 'drifted') driftedCount += 1;

    if (m.reversible === false) irreversibleCount += 1;
  }

  return {
    totalMigrations: migrations.length,
    appliedCount,
    pendingOrRunningCount,
    failedCount,
    driftedCount,
    irreversibleCount,
  };
}

export type RiskSeverityBand = 'low' | 'medium' | 'high' | 'critical';

export function classifyRiskSeverityBand(likelihood: number, impact: number): RiskSeverityBand {
  const score = Math.max(1, Math.min(5, Math.trunc(likelihood))) *
    Math.max(1, Math.min(5, Math.trunc(impact)));
  if (score >= 16) return 'critical';
  if (score >= 10) return 'high';
  if (score >= 5) return 'medium';
  return 'low';
}

export interface ComputedRiskMatrixSummary {
  readonly totalRisks: number;
  readonly criticalCount: number;
  readonly highCount: number;
  readonly mediumCount: number;
  readonly lowCount: number;
  readonly unmitigatedHighOrCriticalCount: number;
  readonly maxScore: number;
}

export function computeRiskMatrixSummary(
  risks: RiskMatrixCardWidgetProps['risks'],
): ComputedRiskMatrixSummary {
  let criticalCount = 0;
  let highCount = 0;
  let mediumCount = 0;
  let lowCount = 0;
  let unmitigatedHighOrCriticalCount = 0;
  let maxScore = 0;

  for (const r of risks) {
    const score = r.likelihood * r.impact;
    if (score > maxScore) maxScore = score;
    const band = classifyRiskSeverityBand(r.likelihood, r.impact);
    if (band === 'critical') criticalCount += 1;
    else if (band === 'high') highCount += 1;
    else if (band === 'medium') mediumCount += 1;
    else lowCount += 1;

    if ((band === 'critical' || band === 'high') && r.mitigationStatus === 'active') {
      unmitigatedHighOrCriticalCount += 1;
    }
  }

  return {
    totalRisks: risks.length,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    unmitigatedHighOrCriticalCount,
    maxScore,
  };
}

export const certCronMigrationRiskWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'certificate-expiry-table',
    dataKind: 'none',
    propsSchema: certificateExpiryTablePropsSchema,
    description:
      'TLS, mTLS, SAML & code-signing certificate expiry governance table displaying domains, CA issuers, remaining days, ACME auto-renew state, and $param certificate drilldown.',
    examples: [
      {
        title: 'Edge & mTLS Certificate Inventory',
        param: '$selectedCertId',
        certificates: [
          {
            id: 'cert-edge-1',
            domain: 'api.console.internal',
            issuer: 'LetsEncrypt R11',
            protocol: 'tls',
            daysRemaining: 62,
            autoRenew: true,
            status: 'valid',
          },
          {
            id: 'cert-saml-2',
            domain: 'sso.idp-federation.internal',
            issuer: 'Enterprise Root CA',
            protocol: 'saml',
            daysRemaining: 9,
            autoRenew: false,
            status: 'expiring-soon',
          },
        ],
      },
    ],
  },
  {
    type: 'cron-job-schedule-card',
    dataKind: 'none',
    propsSchema: cronJobScheduleCardPropsSchema,
    description:
      'Scheduled batch & cron worker observability card showing cron expressions, execution status, duration, next run window, consecutive failure streaks, and $param replay trigger.',
    examples: [
      {
        title: 'Scheduled Data & Billing Workers',
        actionLabel: 'Replay Failed',
        actionParam: '$cronAction',
        jobs: [
          {
            id: 'cron-1',
            name: 'Hourly Ledger Settlement',
            schedule: '0 * * * *',
            status: 'succeeded',
            lastDurationMs: 1420,
            nextRun: '15:00 UTC',
            consecutiveFailures: 0,
          },
          {
            id: 'cron-2',
            name: 'Nightly Compliance Snapshot',
            schedule: '30 2 * * *',
            status: 'failed',
            lastDurationMs: 8910,
            nextRun: '02:30 UTC',
            consecutiveFailures: 3,
          },
        ],
      },
    ],
  },
  {
    type: 'migration-history-table',
    dataKind: 'none',
    propsSchema: migrationHistoryTablePropsSchema,
    description:
      'Database schema & policy migration ledger displaying migration versions, SHA checksums, applied/pending/failed/drifted status, execution latency, reversibility, and $param row selection.',
    examples: [
      {
        title: 'Production Schema Migration Ledger',
        param: '$selectedMigration',
        migrations: [
          {
            version: '20261220_01',
            name: 'add_tenant_force_rls_policies',
            checksum: 'sha256:9f84c2e1b0a7',
            status: 'applied',
            durationMs: 310,
            reversible: true,
          },
          {
            version: '20261224_02',
            name: 'partition_audit_events_monthly',
            checksum: 'sha256:4a17d9c38e52',
            status: 'drifted',
            durationMs: 1240,
            reversible: false,
          },
        ],
      },
    ],
  },
  {
    type: 'risk-matrix-card',
    dataKind: 'none',
    propsSchema: riskMatrixCardPropsSchema,
    description:
      'Enterprise 5x5 likelihood-by-impact risk register card computing low/medium/high/critical severity bands, mitigation posture, owners, and $param risk selection.',
    examples: [
      {
        title: 'Q4 Operational Risk Register',
        param: '$selectedRiskId',
        risks: [
          {
            id: 'risk-101',
            title: 'Single-region KMS HSM failover latency spike',
            category: 'Availability',
            likelihood: 3,
            impact: 5,
            mitigationStatus: 'active',
            owner: 'sre-core',
          },
          {
            id: 'risk-102',
            title: 'Third-party webhook burst exceeding queue quota',
            category: 'Capacity',
            likelihood: 4,
            impact: 4,
            mitigationStatus: 'mitigated',
            owner: 'platform-eng',
          },
        ],
      },
    ],
  },
];
