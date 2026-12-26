/**
 * Horizon-51: Pure-Tailwind Generative In-Canvas CiliumNetworkPolicyDropCard,
 * PgbouncerTransactionPoolCard, OtelCollectorBackpressureCard, and ArgocdGitopsDriftCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const ciliumPolicyPostureSchema = Type.Union([
  Type.Literal('enforcing-zero-drop'),
  Type.Literal('l7-dns-throttled'),
  Type.Literal('policy-deny-spike'),
]);

export const ciliumPolicyFlowItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    policyName: Type.String({ minLength: 1, maxLength: 120 }),
    direction: Type.Union([Type.Literal('ingress'), Type.Literal('egress')]),
    droppedPps: Type.Number({ minimum: 0 }),
    auditDeniedCount: Type.Integer({ minimum: 0 }),
    posture: ciliumPolicyPostureSchema,
  },
  { additionalProperties: false },
);

export const ciliumNetworkPolicyDropCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    policies: Type.Array(ciliumPolicyFlowItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const pgbouncerPoolPostureSchema = Type.Union([
  Type.Literal('pool-balanced'),
  Type.Literal('client-wait-queuing'),
  Type.Literal('server-pool-exhausted'),
]);

export const pgbouncerPoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    databasePool: Type.String({ minLength: 1, maxLength: 120 }),
    clWaiting: Type.Integer({ minimum: 0 }),
    svActive: Type.Integer({ minimum: 0 }),
    maxPoolSize: Type.Integer({ minimum: 1 }),
    maxWaitMs: Type.Number({ minimum: 0 }),
    posture: pgbouncerPoolPostureSchema,
  },
  { additionalProperties: false },
);

export const pgbouncerTransactionPoolCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(pgbouncerPoolItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const otelBackpressurePostureSchema = Type.Union([
  Type.Literal('pipeline-healthy'),
  Type.Literal('memory-limiter-soft'),
  Type.Literal('exporter-dropping-spans'),
]);

export const otelPipelineItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    pipelineName: Type.String({ minLength: 1, maxLength: 120 }),
    spansPerSec: Type.Number({ minimum: 0 }),
    queueFillPct: Type.Number({ minimum: 0, maximum: 100 }),
    refusedSpansPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: otelBackpressurePostureSchema,
  },
  { additionalProperties: false },
);

export const otelCollectorBackpressureCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pipelines: Type.Array(otelPipelineItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const argocdDriftPostureSchema = Type.Union([
  Type.Literal('synced-healthy'),
  Type.Literal('out-of-sync-drifted'),
  Type.Literal('degraded-prune-blocked'),
]);

export const argocdAppItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    appName: Type.String({ minLength: 1, maxLength: 120 }),
    targetRevision: Type.String({ minLength: 1, maxLength: 64 }),
    driftedResources: Type.Integer({ minimum: 0 }),
    selfHealEnabled: Type.Boolean(),
    posture: argocdDriftPostureSchema,
  },
  { additionalProperties: false },
);

export const argocdGitopsDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    apps: Type.Array(argocdAppItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export type CiliumNetworkPolicyDropCardWidgetProps = Static<
  typeof ciliumNetworkPolicyDropCardPropsSchema
>;
export type PgbouncerTransactionPoolCardWidgetProps = Static<
  typeof pgbouncerTransactionPoolCardPropsSchema
>;
export type OtelCollectorBackpressureCardWidgetProps = Static<
  typeof otelCollectorBackpressureCardPropsSchema
>;
export type ArgocdGitopsDriftCardWidgetProps = Static<
  typeof argocdGitopsDriftCardPropsSchema
>;

export interface CiliumNetworkPolicyDropSummary {
  readonly policyCount: number;
  readonly spikeCount: number;
  readonly totalDroppedPps: number;
  readonly totalAuditDenied: number;
}

export function computeCiliumNetworkPolicyDropSummary(
  policies: CiliumNetworkPolicyDropCardWidgetProps['policies'],
): CiliumNetworkPolicyDropSummary {
  let spikeCount = 0;
  let totalDroppedPps = 0;
  let totalAuditDenied = 0;
  for (const p of policies) {
    if (p.posture === 'policy-deny-spike') spikeCount += 1;
    totalDroppedPps += p.droppedPps;
    totalAuditDenied += p.auditDeniedCount;
  }
  return {
    policyCount: policies.length,
    spikeCount,
    totalDroppedPps: Number(totalDroppedPps.toFixed(1)),
    totalAuditDenied,
  };
}

export interface PgbouncerTransactionPoolSummary {
  readonly poolCount: number;
  readonly exhaustedCount: number;
  readonly totalWaitingClients: number;
  readonly peakWaitMs: number;
}

export function computePgbouncerTransactionPoolSummary(
  pools: PgbouncerTransactionPoolCardWidgetProps['pools'],
): PgbouncerTransactionPoolSummary {
  let exhaustedCount = 0;
  let totalWaitingClients = 0;
  let peakWaitMs = 0;
  for (const pl of pools) {
    if (pl.posture === 'server-pool-exhausted' || pl.svActive >= pl.maxPoolSize) {
      exhaustedCount += 1;
    }
    totalWaitingClients += pl.clWaiting;
    if (pl.maxWaitMs > peakWaitMs) peakWaitMs = pl.maxWaitMs;
  }
  return {
    poolCount: pools.length,
    exhaustedCount,
    totalWaitingClients,
    peakWaitMs: Number(peakWaitMs.toFixed(1)),
  };
}

export interface OtelCollectorBackpressureSummary {
  readonly pipelineCount: number;
  readonly droppingCount: number;
  readonly maxQueueFillPct: number;
  readonly maxRefusedPct: number;
}

export function computeOtelCollectorBackpressureSummary(
  pipelines: OtelCollectorBackpressureCardWidgetProps['pipelines'],
): OtelCollectorBackpressureSummary {
  let droppingCount = 0;
  let maxQueueFillPct = 0;
  let maxRefusedPct = 0;
  for (const pp of pipelines) {
    if (pp.posture === 'exporter-dropping-spans' || pp.refusedSpansPct > 0) {
      droppingCount += 1;
    }
    if (pp.queueFillPct > maxQueueFillPct) maxQueueFillPct = pp.queueFillPct;
    if (pp.refusedSpansPct > maxRefusedPct) maxRefusedPct = pp.refusedSpansPct;
  }
  return {
    pipelineCount: pipelines.length,
    droppingCount,
    maxQueueFillPct: Number(maxQueueFillPct.toFixed(1)),
    maxRefusedPct: Number(maxRefusedPct.toFixed(2)),
  };
}

export interface ArgocdGitopsDriftSummary {
  readonly appCount: number;
  readonly driftedAppCount: number;
  readonly totalDriftedResources: number;
  readonly autoHealCount: number;
}

export function computeArgocdGitopsDriftSummary(
  apps: ArgocdGitopsDriftCardWidgetProps['apps'],
): ArgocdGitopsDriftSummary {
  let driftedAppCount = 0;
  let totalDriftedResources = 0;
  let autoHealCount = 0;
  for (const a of apps) {
    if (a.posture !== 'synced-healthy' || a.driftedResources > 0) {
      driftedAppCount += 1;
    }
    totalDriftedResources += a.driftedResources;
    if (a.selfHealEnabled) autoHealCount += 1;
  }
  return {
    appCount: apps.length,
    driftedAppCount,
    totalDriftedResources,
    autoHealCount,
  };
}

export const ciliumPgbouncerOtelArgocdWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'cilium-network-policy-drop-card',
      dataKind: 'none',
      propsSchema: ciliumNetworkPolicyDropCardPropsSchema,
      description:
        'eBPF CNI L3/L4/L7 network policy packet-drop & DNS egress verdict card with $param policy selection and actionParam Hubble flow-audit trigger.',
      examples: [
        {
          title: 'eBPF CNI NetworkPolicy Verdict & Drop Telemetry',
          param: '$selectedCniPolicyId',
          actionLabel: 'Export Hubble Flows',
          actionParam: '$exportHubbleFlowsAction',
          policies: [
            {
              id: 'cni-1',
              policyName: 'payments-default-deny-egress',
              direction: 'egress',
              droppedPps: 142.5,
              auditDeniedCount: 840,
              posture: 'policy-deny-spike',
            },
            {
              id: 'cni-2',
              policyName: 'ledger-internal-grpc-ingress',
              direction: 'ingress',
              droppedPps: 0,
              auditDeniedCount: 0,
              posture: 'enforcing-zero-drop',
            },
          ],
        },
      ],
    },
    {
      type: 'pgbouncer-transaction-pool-card',
      dataKind: 'none',
      propsSchema: pgbouncerTransactionPoolCardPropsSchema,
      description:
        'PostgreSQL transaction connection-pooler client wait queue, active server backend saturation & max-wait latency card with $param pool selection and actionParam reserve-pool burst trigger.',
      examples: [
        {
          title: 'PostgreSQL Transaction Pool Saturation & Wait Queue',
          param: '$selectedPgPoolId',
          actionLabel: 'Expand Reserve Pool',
          actionParam: '$expandPgPoolAction',
          pools: [
            {
              id: 'pg-1',
              databasePool: 'orders_rw_txn',
              clWaiting: 48,
              svActive: 100,
              maxPoolSize: 100,
              maxWaitMs: 620,
              posture: 'server-pool-exhausted',
            },
            {
              id: 'pg-2',
              databasePool: 'catalog_ro_txn',
              clWaiting: 0,
              svActive: 22,
              maxPoolSize: 80,
              maxWaitMs: 1.4,
              posture: 'pool-balanced',
            },
          ],
        },
      ],
    },
    {
      type: 'otel-collector-backpressure-card',
      dataKind: 'none',
      propsSchema: otelCollectorBackpressureCardPropsSchema,
      description:
        'OpenTelemetry Collector pipeline memory-limiter refusal, exporter bounded-queue fill % & span throughput card with $param pipeline selection and actionParam tail-sampling shed trigger.',
      examples: [
        {
          title: 'OpenTelemetry Collector Backpressure & Queue Health',
          param: '$selectedOtelPipelineId',
          actionLabel: 'Enable Tail-Sample Shed',
          actionParam: '$shedOtelPipelineAction',
          pipelines: [
            {
              id: 'ot-1',
              pipelineName: 'traces/otlp-clickhouse',
              spansPerSec: 84500,
              queueFillPct: 96.4,
              refusedSpansPct: 4.8,
              posture: 'exporter-dropping-spans',
            },
            {
              id: 'ot-2',
              pipelineName: 'metrics/prometheus-remote',
              spansPerSec: 19200,
              queueFillPct: 24.0,
              refusedSpansPct: 0,
              posture: 'pipeline-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'argocd-gitops-drift-card',
      dataKind: 'none',
      propsSchema: argocdGitopsDriftCardPropsSchema,
      description:
        'Declarative GitOps application revision sync, out-of-band live-manifest drift & self-heal posture card with $param app selection and actionParam hard-reconcile trigger.',
      examples: [
        {
          title: 'GitOps Declarative Sync & Live-Manifest Drift',
          param: '$selectedGitopsAppId',
          actionLabel: 'Hard Reconcile Drift',
          actionParam: '$reconcileGitopsAction',
          apps: [
            {
              id: 'ag-1',
              appName: 'prod-sg-payment-mesh',
              targetRevision: 'main@3abd53d',
              driftedResources: 4,
              selfHealEnabled: false,
              posture: 'out-of-sync-drifted',
            },
            {
              id: 'ag-2',
              appName: 'prod-sg-core-ingress',
              targetRevision: 'main@3abd53d',
              driftedResources: 0,
              selfHealEnabled: true,
              posture: 'synced-healthy',
            },
          ],
        },
      ],
    },
  ];
