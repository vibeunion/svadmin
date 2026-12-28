/**
 * Horizon-66: Pure-Tailwind Generative In-Canvas CertmanagerCertificateRenewalDriftCard,
 * IcebergManifestDeleteAmplificationCard, EnvoyAigatewayTenantTpmThrottleCard, and
 * KedaScaledobjectHpaThrashCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const certmanagerRenewalPostureSchema = Type.Union([
  Type.Literal('certificate-valid-ari-window-healthy'),
  Type.Literal('renewal-window-open-challenge-watch'),
  Type.Literal('expiry-imminent-or-acme-order-failed-risk'),
]);

export const certmanagerRenewalItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    namespaceCertificateIssuer: Type.String({ minLength: 1, maxLength: 120 }),
    hoursUntilExpiry: Type.Number({ minimum: 0 }),
    failedAcmeOrders: Type.Integer({ minimum: 0 }),
    renewalAttemptAgeMin: Type.Number({ minimum: 0 }),
    posture: certmanagerRenewalPostureSchema,
  },
  { additionalProperties: false },
);

export const certmanagerCertificateRenewalDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    certificates: Type.Array(certmanagerRenewalItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type CertmanagerCertificateRenewalDriftCardWidgetProps = Static<
  typeof certmanagerCertificateRenewalDriftCardPropsSchema
>;

export interface CertmanagerRenewalDriftSummary {
  readonly certificateCount: number;
  readonly expiryOrOrderRiskCount: number;
  readonly minHoursUntilExpiry: number;
  readonly totalFailedAcmeOrders: number;
}

export function computeCertmanagerRenewalDriftSummary(
  certificates: readonly Static<typeof certmanagerRenewalItemSchema>[],
): CertmanagerRenewalDriftSummary {
  let expiryOrOrderRiskCount = 0;
  let minHoursUntilExpiry = certificates.length > 0 ? Infinity : 0;
  let totalFailedAcmeOrders = 0;
  for (const c of certificates) {
    if (
      c.posture === 'expiry-imminent-or-acme-order-failed-risk' ||
      c.failedAcmeOrders > 0 ||
      c.hoursUntilExpiry <= 72
    ) {
      expiryOrOrderRiskCount += 1;
    }
    if (c.hoursUntilExpiry < minHoursUntilExpiry) {
      minHoursUntilExpiry = c.hoursUntilExpiry;
    }
    totalFailedAcmeOrders += c.failedAcmeOrders;
  }
  return {
    certificateCount: certificates.length,
    expiryOrOrderRiskCount,
    minHoursUntilExpiry: Number.isFinite(minHoursUntilExpiry)
      ? minHoursUntilExpiry
      : 0,
    totalFailedAcmeOrders,
  };
}

export const icebergDeleteAmplificationPostureSchema = Type.Union([
  Type.Literal('compacted-parquet-manifests-clean'),
  Type.Literal('mor-delete-files-accumulating-watch'),
  Type.Literal('delete-amplification-or-small-file-storm-risk'),
]);

export const icebergDeleteAmplificationItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    catalogNamespaceTable: Type.String({ minLength: 1, maxLength: 120 }),
    equalityDeleteFiles: Type.Integer({ minimum: 0 }),
    smallDataFilesPct: Type.Number({ minimum: 0, maximum: 100 }),
    manifestListSizeMib: Type.Number({ minimum: 0 }),
    posture: icebergDeleteAmplificationPostureSchema,
  },
  { additionalProperties: false },
);

export const icebergManifestDeleteAmplificationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tables: Type.Array(icebergDeleteAmplificationItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type IcebergManifestDeleteAmplificationCardWidgetProps = Static<
  typeof icebergManifestDeleteAmplificationCardPropsSchema
>;

export interface IcebergDeleteAmplificationSummary {
  readonly tableCount: number;
  readonly amplificationRiskCount: number;
  readonly totalEqualityDeleteFiles: number;
  readonly peakSmallDataFilesPct: number;
}

export function computeIcebergDeleteAmplificationSummary(
  tables: readonly Static<typeof icebergDeleteAmplificationItemSchema>[],
): IcebergDeleteAmplificationSummary {
  let amplificationRiskCount = 0;
  let totalEqualityDeleteFiles = 0;
  let peakSmallDataFilesPct = 0;
  for (const t of tables) {
    if (
      t.posture === 'delete-amplification-or-small-file-storm-risk' ||
      t.equalityDeleteFiles >= 50 ||
      t.smallDataFilesPct >= 45
    ) {
      amplificationRiskCount += 1;
    }
    totalEqualityDeleteFiles += t.equalityDeleteFiles;
    if (t.smallDataFilesPct > peakSmallDataFilesPct) {
      peakSmallDataFilesPct = t.smallDataFilesPct;
    }
  }
  return {
    tableCount: tables.length,
    amplificationRiskCount,
    totalEqualityDeleteFiles,
    peakSmallDataFilesPct,
  };
}

export const envoyAiTpmThrottlePostureSchema = Type.Union([
  Type.Literal('token-bucket-headroom-balanced'),
  Type.Literal('burst-credit-depleting-spillover-watch'),
  Type.Literal('tpm-quota-exhausted-429-shedding-risk'),
]);

export const envoyAiTpmThrottleItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tenantModelRoute: Type.String({ minLength: 1, maxLength: 120 }),
    tpmUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    throttled429PerMin: Type.Integer({ minimum: 0 }),
    promptToCompletionRatio: Type.Number({ minimum: 0 }),
    posture: envoyAiTpmThrottlePostureSchema,
  },
  { additionalProperties: false },
);

export const envoyAigatewayTenantTpmThrottleCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tenants: Type.Array(envoyAiTpmThrottleItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type EnvoyAigatewayTenantTpmThrottleCardWidgetProps = Static<
  typeof envoyAigatewayTenantTpmThrottleCardPropsSchema
>;

export interface EnvoyAigatewayTpmSummary {
  readonly tenantCount: number;
  readonly sheddingRiskCount: number;
  readonly peakTpmUsedPct: number;
  readonly totalThrottled429PerMin: number;
}

export function computeEnvoyAigatewayTpmSummary(
  tenants: readonly Static<typeof envoyAiTpmThrottleItemSchema>[],
): EnvoyAigatewayTpmSummary {
  let sheddingRiskCount = 0;
  let peakTpmUsedPct = 0;
  let totalThrottled429PerMin = 0;
  for (const t of tenants) {
    if (
      t.posture === 'tpm-quota-exhausted-429-shedding-risk' ||
      t.throttled429PerMin >= 15 ||
      t.tpmUsedPct >= 90
    ) {
      sheddingRiskCount += 1;
    }
    if (t.tpmUsedPct > peakTpmUsedPct) peakTpmUsedPct = t.tpmUsedPct;
    totalThrottled429PerMin += t.throttled429PerMin;
  }
  return {
    tenantCount: tenants.length,
    sheddingRiskCount,
    peakTpmUsedPct,
    totalThrottled429PerMin,
  };
}

export const kedaHpaThrashPostureSchema = Type.Union([
  Type.Literal('event-driven-hpa-stabilized-ready'),
  Type.Literal('cooldown-window-or-lag-spike-watch'),
  Type.Literal('replica-flapping-or-scaler-fallback-risk'),
]);

export const kedaHpaThrashItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    scaledObjectTrigger: Type.String({ minLength: 1, maxLength: 120 }),
    scaleEventsLastHour: Type.Integer({ minimum: 0 }),
    triggerMetricErrors: Type.Integer({ minimum: 0 }),
    cooldownWindowSec: Type.Integer({ minimum: 0 }),
    posture: kedaHpaThrashPostureSchema,
  },
  { additionalProperties: false },
);

export const kedaScaledobjectHpaThrashCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    scalers: Type.Array(kedaHpaThrashItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type KedaScaledobjectHpaThrashCardWidgetProps = Static<
  typeof kedaScaledobjectHpaThrashCardPropsSchema
>;

export interface KedaHpaThrashSummary {
  readonly scalerCount: number;
  readonly flappingOrFallbackRiskCount: number;
  readonly totalScaleEventsLastHour: number;
  readonly totalTriggerMetricErrors: number;
}

export function computeKedaHpaThrashSummary(
  scalers: readonly Static<typeof kedaHpaThrashItemSchema>[],
): KedaHpaThrashSummary {
  let flappingOrFallbackRiskCount = 0;
  let totalScaleEventsLastHour = 0;
  let totalTriggerMetricErrors = 0;
  for (const s of scalers) {
    if (
      s.posture === 'replica-flapping-or-scaler-fallback-risk' ||
      s.triggerMetricErrors > 0 ||
      s.scaleEventsLastHour >= 20
    ) {
      flappingOrFallbackRiskCount += 1;
    }
    totalScaleEventsLastHour += s.scaleEventsLastHour;
    totalTriggerMetricErrors += s.triggerMetricErrors;
  }
  return {
    scalerCount: scalers.length,
    flappingOrFallbackRiskCount,
    totalScaleEventsLastHour,
    totalTriggerMetricErrors,
  };
}

export const certmanagerIcebergEnvoyKedaWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'certmanager-certificate-renewal-drift-card',
      dataKind: 'none',
      description:
        'CNCF cert-manager X.509 certificate hours-until-expiry, failed ACME challenge orders, and renewal attempt drift card.',
      propsSchema: certmanagerCertificateRenewalDriftCardPropsSchema,
      examples: [
        {
          title: 'cert-manager X.509 Certificate Renewal Drift',
          certificates: [
            {
              id: 'cm1',
              namespaceCertificateIssuer: 'ingress-prod/api-wildcard :: letsencrypt-prod-dns01',
              hoursUntilExpiry: 1480,
              failedAcmeOrders: 0,
              renewalAttemptAgeMin: 0,
              posture: 'certificate-valid-ari-window-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'iceberg-manifest-delete-amplification-card',
      dataKind: 'none',
      description:
        'Apache Iceberg v2 positional/equality delete-file count, small Parquet file %, and manifest list bloat MiB card.',
      propsSchema: icebergManifestDeleteAmplificationCardPropsSchema,
      examples: [
        {
          title: 'Apache Iceberg v2 Delete Amplification & Manifest Health',
          tables: [
            {
              id: 'ic1',
              catalogNamespaceTable: 'glue_prod.lakehouse.billing_events',
              equalityDeleteFiles: 2,
              smallDataFilesPct: 6.4,
              manifestListSizeMib: 14.2,
              posture: 'compacted-parquet-manifests-clean',
            },
          ],
        },
      ],
    },
    {
      type: 'envoy-aigateway-tenant-tpm-throttle-card',
      dataKind: 'none',
      description:
        'Envoy AI Gateway per-tenant LLM TPM bucket utilization %, HTTP 429 throttled calls/min, and prompt/completion skew card.',
      propsSchema: envoyAigatewayTenantTpmThrottleCardPropsSchema,
      examples: [
        {
          title: 'Envoy AI Gateway Tenant TPM Quota & 429 Shedding',
          tenants: [
            {
              id: 'ea1',
              tenantModelRoute: 'tenant-finops :: claude-sonnet-tier1',
              tpmUsedPct: 48.5,
              throttled429PerMin: 0,
              promptToCompletionRatio: 4.2,
              posture: 'token-bucket-headroom-balanced',
            },
          ],
        },
      ],
    },
    {
      type: 'keda-scaledobject-hpa-thrash-card',
      dataKind: 'none',
      description:
        'CNCF KEDA ScaledObject HPA hourly scale-up/down events, external scaler metric errors, and stabilization cooldown window card.',
      propsSchema: kedaScaledobjectHpaThrashCardPropsSchema,
      examples: [
        {
          title: 'KEDA ScaledObject HPA Stabilization & Thrash',
          scalers: [
            {
              id: 'kd1',
              scaledObjectTrigger: 'ocr-worker-so :: kafka-jetstream-lag',
              scaleEventsLastHour: 3,
              triggerMetricErrors: 0,
              cooldownWindowSec: 300,
              posture: 'event-driven-hpa-stabilized-ready',
            },
          ],
        },
      ],
    },
  ];
