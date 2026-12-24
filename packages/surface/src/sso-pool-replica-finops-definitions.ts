/**
 * Horizon-36: Pure-Tailwind Generative In-Canvas SsoFederationCard, ConnectionPoolGauge,
 * ReplicationTopologyTable, and FinopsAnomalyCard Surface Widgets
 * (reaching 107 Rich / 119 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const ssoFederationProtocolSchema = Type.Union([
  Type.Literal('saml2'),
  Type.Literal('oidc'),
  Type.Literal('scim'),
  Type.Literal('ldap'),
]);

export const ssoFederationStatusSchema = Type.Union([
  Type.Literal('healthy'),
  Type.Literal('sync-delayed'),
  Type.Literal('cert-expiring'),
  Type.Literal('disconnected'),
]);

export const ssoFederationItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    providerName: Type.String({ minLength: 1, maxLength: 120 }),
    protocol: ssoFederationProtocolSchema,
    domain: Type.String({ minLength: 1, maxLength: 160 }),
    scimSyncLagMinutes: Type.Number({ minimum: 0, maximum: 525600 }),
    jitProvisioning: Type.Optional(Type.Boolean()),
    status: ssoFederationStatusSchema,
  },
  { additionalProperties: false },
);

export const ssoFederationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    connections: Type.Array(ssoFederationItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const connectionPoolModeSchema = Type.Union([
  Type.Literal('transaction'),
  Type.Literal('session'),
  Type.Literal('statement'),
]);

export const connectionPoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    poolName: Type.String({ minLength: 1, maxLength: 120 }),
    mode: connectionPoolModeSchema,
    activeConnections: Type.Integer({ minimum: 0 }),
    idleConnections: Type.Integer({ minimum: 0 }),
    waitingClients: Type.Integer({ minimum: 0 }),
    maxConnections: Type.Integer({ minimum: 1 }),
  },
  { additionalProperties: false },
);

export const connectionPoolGaugePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    actionLabel: Type.Optional(Type.String({ maxLength: 32 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(connectionPoolItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const replicationNodeRoleSchema = Type.Union([
  Type.Literal('primary'),
  Type.Literal('sync-replica'),
  Type.Literal('async-replica'),
  Type.Literal('analytics-standby'),
]);

export const replicationNodeStatusSchema = Type.Union([
  Type.Literal('streaming'),
  Type.Literal('catching-up'),
  Type.Literal('lagging'),
  Type.Literal('offline'),
]);

export const replicationNodeItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    nodeName: Type.String({ minLength: 1, maxLength: 120 }),
    region: Type.String({ minLength: 1, maxLength: 64 }),
    role: replicationNodeRoleSchema,
    replicationLagMs: Type.Number({ minimum: 0 }),
    walBytesBehind: Type.Number({ minimum: 0 }),
    status: replicationNodeStatusSchema,
  },
  { additionalProperties: false },
);

export const replicationTopologyTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    nodes: Type.Array(replicationNodeItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const finopsAnomalyStatusSchema = Type.Union([
  Type.Literal('open'),
  Type.Literal('acknowledged'),
  Type.Literal('mitigated'),
]);

export const finopsAnomalyItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    service: Type.String({ minLength: 1, maxLength: 120 }),
    owner: Type.String({ minLength: 1, maxLength: 96 }),
    actualSpend: Type.Number({ minimum: 0 }),
    expectedSpend: Type.Number({ minimum: 0 }),
    rootCause: Type.String({ minLength: 1, maxLength: 200 }),
    status: finopsAnomalyStatusSchema,
  },
  { additionalProperties: false },
);

export const finopsAnomalyCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    currency: Type.Optional(Type.String({ minLength: 1, maxLength: 8 })),
    param: Type.Optional(paramRefSchema),
    anomalies: Type.Array(finopsAnomalyItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export type SsoFederationCardWidgetProps = Static<typeof ssoFederationCardPropsSchema>;
export type ConnectionPoolGaugeWidgetProps = Static<typeof connectionPoolGaugePropsSchema>;
export type ReplicationTopologyTableWidgetProps = Static<typeof replicationTopologyTablePropsSchema>;
export type FinopsAnomalyCardWidgetProps = Static<typeof finopsAnomalyCardPropsSchema>;

export interface ComputedSsoFederationSummary {
  readonly totalConnections: number;
  readonly healthyCount: number;
  readonly degradedCount: number;
  readonly disconnectedCount: number;
  readonly jitEnabledCount: number;
  readonly maxScimLagMinutes: number;
}

export function computeSsoFederationSummary(
  connections: SsoFederationCardWidgetProps['connections'],
): ComputedSsoFederationSummary {
  let healthyCount = 0;
  let degradedCount = 0;
  let disconnectedCount = 0;
  let jitEnabledCount = 0;
  let maxScimLagMinutes = 0;

  for (const conn of connections) {
    if (conn.status === 'healthy') healthyCount += 1;
    else if (conn.status === 'disconnected') disconnectedCount += 1;
    else degradedCount += 1;

    if (conn.jitProvisioning === true) jitEnabledCount += 1;
    if (conn.scimSyncLagMinutes > maxScimLagMinutes) {
      maxScimLagMinutes = conn.scimSyncLagMinutes;
    }
  }

  return {
    totalConnections: connections.length,
    healthyCount,
    degradedCount,
    disconnectedCount,
    jitEnabledCount,
    maxScimLagMinutes,
  };
}

export interface ComputedConnectionPoolSummary {
  readonly totalPools: number;
  readonly totalActive: number;
  readonly totalIdle: number;
  readonly totalWaiting: number;
  readonly totalCapacity: number;
  readonly overallSaturationPercent: number;
  readonly saturatedPoolCount: number;
}

export function computeConnectionPoolSummary(
  pools: ConnectionPoolGaugeWidgetProps['pools'],
): ComputedConnectionPoolSummary {
  let totalActive = 0;
  let totalIdle = 0;
  let totalWaiting = 0;
  let totalCapacity = 0;
  let saturatedPoolCount = 0;

  for (const pool of pools) {
    totalActive += pool.activeConnections;
    totalIdle += pool.idleConnections;
    totalWaiting += pool.waitingClients;
    totalCapacity += pool.maxConnections;
    const pct = pool.maxConnections > 0 ? (pool.activeConnections / pool.maxConnections) * 100 : 0;
    if (pct >= 85 || pool.waitingClients > 0) saturatedPoolCount += 1;
  }

  const overallSaturationPercent =
    totalCapacity > 0 ? Number(((totalActive / totalCapacity) * 100).toFixed(1)) : 0;

  return {
    totalPools: pools.length,
    totalActive,
    totalIdle,
    totalWaiting,
    totalCapacity,
    overallSaturationPercent,
    saturatedPoolCount,
  };
}

export interface ComputedReplicationTopologySummary {
  readonly totalNodes: number;
  readonly streamingCount: number;
  readonly laggingCount: number;
  readonly offlineCount: number;
  readonly maxReplicationLagMs: number;
  readonly totalWalBytesBehind: number;
}

export function computeReplicationTopologySummary(
  nodes: ReplicationTopologyTableWidgetProps['nodes'],
): ComputedReplicationTopologySummary {
  let streamingCount = 0;
  let laggingCount = 0;
  let offlineCount = 0;
  let maxReplicationLagMs = 0;
  let totalWalBytesBehind = 0;

  for (const node of nodes) {
    if (node.status === 'streaming') streamingCount += 1;
    else if (node.status === 'offline') offlineCount += 1;
    else laggingCount += 1;

    if (node.replicationLagMs > maxReplicationLagMs) {
      maxReplicationLagMs = node.replicationLagMs;
    }
    totalWalBytesBehind += node.walBytesBehind;
  }

  return {
    totalNodes: nodes.length,
    streamingCount,
    laggingCount,
    offlineCount,
    maxReplicationLagMs,
    totalWalBytesBehind,
  };
}

export interface ComputedFinopsAnomalySummary {
  readonly totalAnomalies: number;
  readonly openCount: number;
  readonly mitigatedCount: number;
  readonly totalActualSpend: number;
  readonly totalExpectedSpend: number;
  readonly totalExcessSpend: number;
  readonly excessVariancePercent: number;
}

export function computeFinopsAnomalySummary(
  anomalies: FinopsAnomalyCardWidgetProps['anomalies'],
): ComputedFinopsAnomalySummary {
  let openCount = 0;
  let mitigatedCount = 0;
  let totalActualSpend = 0;
  let totalExpectedSpend = 0;

  for (const item of anomalies) {
    if (item.status === 'open') openCount += 1;
    else if (item.status === 'mitigated') mitigatedCount += 1;
    totalActualSpend += item.actualSpend;
    totalExpectedSpend += item.expectedSpend;
  }

  const totalExcessSpend = Number(Math.max(0, totalActualSpend - totalExpectedSpend).toFixed(2));
  const excessVariancePercent =
    totalExpectedSpend > 0
      ? Number((((totalActualSpend - totalExpectedSpend) / totalExpectedSpend) * 100).toFixed(2))
      : 0;

  return {
    totalAnomalies: anomalies.length,
    openCount,
    mitigatedCount,
    totalActualSpend: Number(totalActualSpend.toFixed(2)),
    totalExpectedSpend: Number(totalExpectedSpend.toFixed(2)),
    totalExcessSpend,
    excessVariancePercent,
  };
}

export const ssoPoolReplicaFinOpsWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'sso-federation-card',
    dataKind: 'none',
    propsSchema: ssoFederationCardPropsSchema,
    description:
      'Enterprise SSO & directory federation health card displaying SAML2/OIDC/SCIM/LDAP identity providers, verified domains, SCIM sync lag, JIT provisioning posture, and $param IdP selection.',
    examples: [
      {
        title: 'Enterprise IdP & SCIM Federation Health',
        param: '$selectedIdpId',
        connections: [
          {
            id: 'idp-okta-prod',
            providerName: 'Okta Workforce OIDC',
            protocol: 'oidc',
            domain: 'corp.acme.internal',
            scimSyncLagMinutes: 2,
            jitProvisioning: true,
            status: 'healthy',
          },
          {
            id: 'idp-entra-saml',
            providerName: 'Entra ID SAML Federation',
            protocol: 'saml2',
            domain: 'eu.acme.internal',
            scimSyncLagMinutes: 48,
            jitProvisioning: false,
            status: 'cert-expiring',
          },
        ],
      },
    ],
  },
  {
    type: 'connection-pool-gauge',
    dataKind: 'none',
    propsSchema: connectionPoolGaugePropsSchema,
    description:
      'Database & PgBouncer/Redis connection pool saturation gauge displaying active/idle/waiting client slots, pooling mode, capacity bars, and $param pool drain/recycle action.',
    examples: [
      {
        title: 'PgBouncer & Redis Pool Saturation',
        actionLabel: 'Recycle Idle Pools',
        actionParam: '$poolAction',
        pools: [
          {
            id: 'pool-rw-tx',
            poolName: 'pgbouncer-rw-primary',
            mode: 'transaction',
            activeConnections: 172,
            idleConnections: 18,
            waitingClients: 9,
            maxConnections: 200,
          },
          {
            id: 'pool-ro-analytics',
            poolName: 'pgbouncer-ro-replica',
            mode: 'session',
            activeConnections: 44,
            idleConnections: 36,
            waitingClients: 0,
            maxConnections: 120,
          },
        ],
      },
    ],
  },
  {
    type: 'replication-topology-table',
    dataKind: 'none',
    propsSchema: replicationTopologyTablePropsSchema,
    description:
      'Multi-region primary/replica database replication topology table displaying sync/async standby roles, replication lag in milliseconds, WAL byte backlog, streaming health, and $param node selection.',
    examples: [
      {
        title: 'Global Postgres WAL Replication Topology',
        param: '$selectedReplicaNodeId',
        nodes: [
          {
            id: 'node-apne1-primary',
            nodeName: 'pg-apne1-writer-01',
            region: 'ap-northeast-1',
            role: 'primary',
            replicationLagMs: 0,
            walBytesBehind: 0,
            status: 'streaming',
          },
          {
            id: 'node-aps1-sync',
            nodeName: 'pg-aps1-standby-02',
            region: 'ap-southeast-1',
            role: 'sync-replica',
            replicationLagMs: 18,
            walBytesBehind: 65536,
            status: 'streaming',
          },
          {
            id: 'node-eu1-async',
            nodeName: 'pg-eu1-analytics-03',
            region: 'eu-central-1',
            role: 'analytics-standby',
            replicationLagMs: 1420,
            walBytesBehind: 16777216,
            status: 'lagging',
          },
        ],
      },
    ],
  },
  {
    type: 'finops-anomaly-card',
    dataKind: 'none',
    propsSchema: finopsAnomalyCardPropsSchema,
    description:
      'Cloud & AI inference FinOps cost anomaly triage card displaying actual vs expected spend, variance percentage, root-cause diagnosis, owner attribution, mitigation status tabs, and $param anomaly selection.',
    examples: [
      {
        title: 'Cloud & Inference Spend Anomalies',
        currency: '$',
        param: '$selectedAnomalyId',
        anomalies: [
          {
            id: 'anom-gpu-01',
            service: 'vllm-batch-reranker',
            owner: 'ai-platform',
            actualSpend: 4820,
            expectedSpend: 2100,
            rootCause: 'Unbounded retry loop on 32k context fallback',
            status: 'open',
          },
          {
            id: 'anom-nat-02',
            service: 'cross-az-egress-apne1',
            owner: 'core-infra',
            actualSpend: 1290,
            expectedSpend: 950,
            rootCause: 'Replica snapshot sync routed over public NAT',
            status: 'mitigated',
          },
        ],
      },
    ],
  },
];
