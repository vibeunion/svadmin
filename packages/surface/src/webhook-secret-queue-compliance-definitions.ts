/**
 * Horizon-33: Pure-Tailwind Generative In-Canvas WebhookDeliveryTable, SecretRotationCard,
 * QueueBacklogCard, and ComplianceControlTable Surface Widgets
 * (reaching 95 Rich / 107 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const webhookSignatureStateSchema = Type.Union([
  Type.Literal('verified'),
  Type.Literal('failed'),
  Type.Literal('unsigned'),
]);

export const webhookDeliveryItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    eventType: Type.String({ minLength: 1, maxLength: 96 }),
    endpoint: Type.String({ minLength: 1, maxLength: 160 }),
    statusCode: Type.Number({ minimum: 0, maximum: 599 }),
    attempts: Type.Number({ minimum: 1, maximum: 50 }),
    signatureState: Type.Optional(webhookSignatureStateSchema),
    latencyMs: Type.Optional(Type.Number({ minimum: 0 })),
    timestamp: Type.Optional(Type.String({ maxLength: 40 })),
  },
  { additionalProperties: false },
);

export const webhookDeliveryTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    deliveries: Type.Array(webhookDeliveryItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const secretRotationStatusSchema = Type.Union([
  Type.Literal('healthy'),
  Type.Literal('expiring-soon'),
  Type.Literal('overdue'),
  Type.Literal('revoked'),
]);

export const secretRotationItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    name: Type.String({ minLength: 1, maxLength: 120 }),
    vault: Type.Optional(Type.String({ maxLength: 48 })),
    ageDays: Type.Number({ minimum: 0 }),
    maxAgeDays: Type.Number({ minimum: 1 }),
    status: secretRotationStatusSchema,
    maskedFingerprint: Type.Optional(Type.String({ maxLength: 48 })),
  },
  { additionalProperties: false },
);

export const secretRotationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    actionLabel: Type.Optional(Type.String({ maxLength: 32 })),
    actionParam: Type.Optional(paramRefSchema),
    secrets: Type.Array(secretRotationItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const queueBacklogItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    queueName: Type.String({ minLength: 1, maxLength: 120 }),
    consumerGroup: Type.Optional(Type.String({ maxLength: 80 })),
    lagCount: Type.Number({ minimum: 0 }),
    dlqCount: Type.Optional(Type.Number({ minimum: 0 })),
    publishRatePerSec: Type.Number({ minimum: 0 }),
    consumeRatePerSec: Type.Number({ minimum: 0 }),
  },
  { additionalProperties: false },
);

export const queueBacklogCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    queues: Type.Array(queueBacklogItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const complianceControlStatusSchema = Type.Union([
  Type.Literal('passing'),
  Type.Literal('drifting'),
  Type.Literal('failing'),
  Type.Literal('waived'),
]);

export const complianceControlItemSchema = Type.Object(
  {
    controlId: Type.String({ minLength: 1, maxLength: 64 }),
    title: Type.String({ minLength: 1, maxLength: 160 }),
    framework: Type.String({ minLength: 1, maxLength: 40 }),
    status: complianceControlStatusSchema,
    automatedChecks: Type.Optional(Type.Number({ minimum: 0 })),
    owner: Type.Optional(Type.String({ maxLength: 64 })),
  },
  { additionalProperties: false },
);

export const complianceControlTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    controls: Type.Array(complianceControlItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type WebhookDeliveryTableWidgetProps = Static<typeof webhookDeliveryTablePropsSchema>;
export type SecretRotationCardWidgetProps = Static<typeof secretRotationCardPropsSchema>;
export type QueueBacklogCardWidgetProps = Static<typeof queueBacklogCardPropsSchema>;
export type ComplianceControlTableWidgetProps = Static<typeof complianceControlTablePropsSchema>;

export interface ComputedWebhookDeliverySummary {
  readonly totalDeliveries: number;
  readonly successCount: number;
  readonly failedCount: number;
  readonly retryingCount: number;
  readonly signatureFailureCount: number;
  readonly maxLatencyMs: number;
}

export function computeWebhookDeliverySummary(
  deliveries: WebhookDeliveryTableWidgetProps['deliveries'],
): ComputedWebhookDeliverySummary {
  let successCount = 0;
  let failedCount = 0;
  let retryingCount = 0;
  let signatureFailureCount = 0;
  let maxLatencyMs = 0;

  for (const d of deliveries) {
    if (d.statusCode >= 200 && d.statusCode < 300) {
      successCount += 1;
    } else {
      failedCount += 1;
    }
    if (d.attempts > 1) retryingCount += 1;
    if (d.signatureState === 'failed') signatureFailureCount += 1;
    if (typeof d.latencyMs === 'number' && d.latencyMs > maxLatencyMs) {
      maxLatencyMs = d.latencyMs;
    }
  }

  return {
    totalDeliveries: deliveries.length,
    successCount,
    failedCount,
    retryingCount,
    signatureFailureCount,
    maxLatencyMs,
  };
}

export interface ComputedSecretRotationSummary {
  readonly totalSecrets: number;
  readonly healthyCount: number;
  readonly expiringSoonCount: number;
  readonly overdueCount: number;
  readonly revokedCount: number;
  readonly maxAgeDays: number;
}

export function computeSecretRotationSummary(
  secrets: SecretRotationCardWidgetProps['secrets'],
): ComputedSecretRotationSummary {
  let healthyCount = 0;
  let expiringSoonCount = 0;
  let overdueCount = 0;
  let revokedCount = 0;
  let maxAgeDays = 0;

  for (const s of secrets) {
    if (s.status === 'healthy') healthyCount += 1;
    else if (s.status === 'expiring-soon') expiringSoonCount += 1;
    else if (s.status === 'overdue') overdueCount += 1;
    else if (s.status === 'revoked') revokedCount += 1;
    if (s.ageDays > maxAgeDays) maxAgeDays = s.ageDays;
  }

  return {
    totalSecrets: secrets.length,
    healthyCount,
    expiringSoonCount,
    overdueCount,
    revokedCount,
    maxAgeDays,
  };
}

export interface ComputedQueueBacklogSummary {
  readonly totalQueues: number;
  readonly totalLag: number;
  readonly totalDlq: number;
  readonly growingQueueIds: readonly string[];
  readonly maxDrainEtaMinutes: number;
}

export function computeQueueBacklogSummary(
  queues: QueueBacklogCardWidgetProps['queues'],
): ComputedQueueBacklogSummary {
  let totalLag = 0;
  let totalDlq = 0;
  let maxDrainEtaMinutes = 0;
  const growingQueueIds: string[] = [];

  for (const q of queues) {
    totalLag += q.lagCount;
    if (typeof q.dlqCount === 'number' && Number.isFinite(q.dlqCount)) {
      totalDlq += q.dlqCount;
    }
    const netDrainPerSec = q.consumeRatePerSec - q.publishRatePerSec;
    if (q.lagCount > 0 && netDrainPerSec <= 0) {
      growingQueueIds.push(q.id);
    } else if (q.lagCount > 0 && netDrainPerSec > 0) {
      const etaMins = Number((q.lagCount / (netDrainPerSec * 60)).toFixed(1));
      if (etaMins > maxDrainEtaMinutes) maxDrainEtaMinutes = etaMins;
    }
  }

  return {
    totalQueues: queues.length,
    totalLag,
    totalDlq,
    growingQueueIds,
    maxDrainEtaMinutes,
  };
}

export interface ComputedComplianceControlSummary {
  readonly totalControls: number;
  readonly passingCount: number;
  readonly driftingCount: number;
  readonly failingCount: number;
  readonly waivedCount: number;
  readonly compliancePercent: number;
}

export function computeComplianceControlSummary(
  controls: ComplianceControlTableWidgetProps['controls'],
): ComputedComplianceControlSummary {
  let passingCount = 0;
  let driftingCount = 0;
  let failingCount = 0;
  let waivedCount = 0;

  for (const c of controls) {
    if (c.status === 'passing') passingCount += 1;
    else if (c.status === 'drifting') driftingCount += 1;
    else if (c.status === 'failing') failingCount += 1;
    else if (c.status === 'waived') waivedCount += 1;
  }

  const activeDenominator = controls.length - waivedCount;
  const compliancePercent =
    activeDenominator <= 0
      ? controls.length > 0
        ? 100
        : 0
      : Math.round((passingCount / activeDenominator) * 100);

  return {
    totalControls: controls.length,
    passingCount,
    driftingCount,
    failingCount,
    waivedCount,
    compliancePercent,
  };
}

export const webhookSecretQueueComplianceWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'webhook-delivery-table',
    dataKind: 'none',
    propsSchema: webhookDeliveryTablePropsSchema,
    description:
      'Outbound/inbound webhook delivery telemetry table displaying event types, endpoints, HTTP status codes, retry attempts, HMAC signature verification, latency, and $param row drilldown.',
    examples: [
      {
        title: 'Tenant Webhook Delivery Telemetry',
        param: '$selectedDeliveryId',
        deliveries: [
          {
            id: 'wh-901',
            eventType: 'invoice.paid',
            endpoint: '/hooks/v2/billing-sync',
            statusCode: 200,
            attempts: 1,
            signatureState: 'verified',
            latencyMs: 42,
          },
          {
            id: 'wh-902',
            eventType: 'order.dispatched',
            endpoint: '/hooks/v2/erp-connector',
            statusCode: 503,
            attempts: 4,
            signatureState: 'verified',
            latencyMs: 1840,
          },
        ],
      },
    ],
  },
  {
    type: 'secret-rotation-card',
    dataKind: 'none',
    propsSchema: secretRotationCardPropsSchema,
    description:
      'KMS, API key & TLS credential rotation governance card highlighting secret age vs policy window, expiring/overdue secrets, masked fingerprints, and $param rotation trigger.',
    examples: [
      {
        title: 'Production Credential Rotation',
        actionLabel: 'Rotate Overdue',
        actionParam: '$rotateTrigger',
        secrets: [
          {
            id: 'sec-kms-1',
            name: 'JWT Signing Key Primary',
            vault: 'aws-kms',
            ageDays: 28,
            maxAgeDays: 90,
            status: 'healthy',
            maskedFingerprint: 'kms_9f3a••••',
          },
          {
            id: 'sec-api-2',
            name: 'Partner Settlement HMAC',
            vault: 'vault-prod',
            ageDays: 96,
            maxAgeDays: 90,
            status: 'overdue',
            maskedFingerprint: 'whsec_41c0••••',
          },
        ],
      },
    ],
  },
  {
    type: 'queue-backlog-card',
    dataKind: 'none',
    propsSchema: queueBacklogCardPropsSchema,
    description:
      'Streaming broker & worker queue backlog diagnostic card tracking consumer lag, DLQ depth, publish vs consume throughput, net drain ETA or growing-lag warnings, and $param queue selection.',
    examples: [
      {
        title: 'Event Broker Consumer Lag',
        param: '$selectedQueueId',
        queues: [
          {
            id: 'q-billing',
            queueName: 'billing.settlement.v2',
            consumerGroup: 'cg-ledger',
            lagCount: 3600,
            dlqCount: 0,
            publishRatePerSec: 120,
            consumeRatePerSec: 180,
          },
          {
            id: 'q-ocr',
            queueName: 'document.ocr.jobs',
            consumerGroup: 'cg-vision',
            lagCount: 1420,
            dlqCount: 14,
            publishRatePerSec: 45,
            consumeRatePerSec: 30,
          },
        ],
      },
    ],
  },
  {
    type: 'compliance-control-table',
    dataKind: 'none',
    propsSchema: complianceControlTablePropsSchema,
    description:
      'Continuous SOC2, ISO27001 & PCI-DSS compliance posture matrix displaying control pass/drift/fail/waived status, automated evidence counts, compliance %, and $param control selection.',
    examples: [
      {
        title: 'Continuous Compliance Posture',
        param: '$selectedControlId',
        controls: [
          {
            controlId: 'CC6.1',
            title: 'Enforce MFA & RBAC on production data planes',
            framework: 'SOC2',
            status: 'passing',
            automatedChecks: 18,
            owner: 'sec-ops',
          },
          {
            controlId: 'A.8.24',
            title: 'Rotate symmetric encryption keys within 90 days',
            framework: 'ISO27001',
            status: 'drifting',
            automatedChecks: 6,
            owner: 'platform-sec',
          },
        ],
      },
    ],
  },
];
