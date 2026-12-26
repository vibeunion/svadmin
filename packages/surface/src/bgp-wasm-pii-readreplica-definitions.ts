/**
 * Horizon-48: Pure-Tailwind Generative In-Canvas BgpRouteHealthCard, WasmPluginSandboxCard,
 * PiiColumnClassificationCard, and ReadReplicaRoutingCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const bgpPeerPostureSchema = Type.Union([
  Type.Literal('established-stable'),
  Type.Literal('flap-damping'),
  Type.Literal('prefix-limit-critical'),
]);

export const bgpPeerSessionItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    peerAsn: Type.Integer({ minimum: 1 }),
    peerLabel: Type.String({ minLength: 1, maxLength: 120 }),
    acceptedPrefixes: Type.Integer({ minimum: 0 }),
    maxPrefixLimit: Type.Integer({ minimum: 1 }),
    flapCount1h: Type.Integer({ minimum: 0 }),
    sessionEstablished: Type.Boolean(),
    posture: bgpPeerPostureSchema,
  },
  { additionalProperties: false },
);

export const bgpRouteHealthCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    peers: Type.Array(bgpPeerSessionItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const wasmPluginPostureSchema = Type.Union([
  Type.Literal('sandbox-healthy'),
  Type.Literal('fuel-throttled'),
  Type.Literal('trap-quarantined'),
]);

export const wasmPluginInstanceItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    pluginName: Type.String({ minLength: 1, maxLength: 120 }),
    memoryUsedMb: Type.Number({ minimum: 0 }),
    memoryLimitMb: Type.Number({ minimum: 1 }),
    fuelConsumedPct: Type.Number({ minimum: 0, maximum: 100 }),
    hostcallTrapCount: Type.Integer({ minimum: 0 }),
    posture: wasmPluginPostureSchema,
  },
  { additionalProperties: false },
);

export const wasmPluginSandboxCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    plugins: Type.Array(wasmPluginInstanceItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const piiColumnPostureSchema = Type.Union([
  Type.Literal('masked-encrypted'),
  Type.Literal('masking-pending'),
  Type.Literal('unmasked-exposure'),
]);

export const piiColumnAuditItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tableColumn: Type.String({ minLength: 1, maxLength: 160 }),
    sensitivityClass: Type.String({ minLength: 1, maxLength: 48 }),
    dynamicMaskingActive: Type.Boolean(),
    columnEncrypted: Type.Boolean(),
    unmaskedQueryCount24h: Type.Integer({ minimum: 0 }),
    posture: piiColumnPostureSchema,
  },
  { additionalProperties: false },
);

export const piiColumnClassificationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    columns: Type.Array(piiColumnAuditItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const replicaRoutingPostureSchema = Type.Union([
  Type.Literal('serving-fresh'),
  Type.Literal('stale-fenced'),
  Type.Literal('promotion-blocked'),
]);

export const readReplicaNodeItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    replicaName: Type.String({ minLength: 1, maxLength: 120 }),
    region: Type.String({ minLength: 1, maxLength: 64 }),
    replayLagMs: Type.Number({ minimum: 0 }),
    maxStaleReadMs: Type.Number({ minimum: 1 }),
    readTrafficSharePct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: replicaRoutingPostureSchema,
  },
  { additionalProperties: false },
);

export const readReplicaRoutingCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    replicas: Type.Array(readReplicaNodeItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type BgpRouteHealthCardWidgetProps = Static<typeof bgpRouteHealthCardPropsSchema>;
export type WasmPluginSandboxCardWidgetProps = Static<
  typeof wasmPluginSandboxCardPropsSchema
>;
export type PiiColumnClassificationCardWidgetProps = Static<
  typeof piiColumnClassificationCardPropsSchema
>;
export type ReadReplicaRoutingCardWidgetProps = Static<
  typeof readReplicaRoutingCardPropsSchema
>;

export interface BgpRouteHealthSummary {
  readonly peerCount: number;
  readonly establishedCount: number;
  readonly flappingCount: number;
  readonly criticalPrefixCount: number;
  readonly peakPrefixUtilizationPct: number;
}

export function computeBgpRouteHealthSummary(
  peers: BgpRouteHealthCardWidgetProps['peers'],
): BgpRouteHealthSummary {
  let establishedCount = 0;
  let flappingCount = 0;
  let criticalPrefixCount = 0;
  let peakPrefixUtilizationPct = 0;

  for (const p of peers) {
    if (p.sessionEstablished && p.posture === 'established-stable') {
      establishedCount += 1;
    }
    if (p.posture === 'flap-damping' || p.flapCount1h > 0) {
      flappingCount += 1;
    }
    if (p.posture === 'prefix-limit-critical' || !p.sessionEstablished) {
      criticalPrefixCount += 1;
    }
    const util = p.maxPrefixLimit > 0 ? (p.acceptedPrefixes / p.maxPrefixLimit) * 100 : 0;
    if (util > peakPrefixUtilizationPct) peakPrefixUtilizationPct = util;
  }

  return {
    peerCount: peers.length,
    establishedCount,
    flappingCount,
    criticalPrefixCount,
    peakPrefixUtilizationPct: Number(peakPrefixUtilizationPct.toFixed(1)),
  };
}

export interface WasmPluginSandboxSummary {
  readonly pluginCount: number;
  readonly healthyCount: number;
  readonly throttledCount: number;
  readonly quarantinedCount: number;
  readonly totalTrapCount: number;
}

export function computeWasmPluginSandboxSummary(
  plugins: WasmPluginSandboxCardWidgetProps['plugins'],
): WasmPluginSandboxSummary {
  let healthyCount = 0;
  let throttledCount = 0;
  let quarantinedCount = 0;
  let totalTrapCount = 0;

  for (const pl of plugins) {
    if (pl.posture === 'sandbox-healthy') healthyCount += 1;
    else if (pl.posture === 'fuel-throttled') throttledCount += 1;
    else quarantinedCount += 1;
    totalTrapCount += pl.hostcallTrapCount;
  }

  return {
    pluginCount: plugins.length,
    healthyCount,
    throttledCount,
    quarantinedCount,
    totalTrapCount,
  };
}

export interface PiiColumnClassificationSummary {
  readonly columnCount: number;
  readonly compliantCount: number;
  readonly exposedCount: number;
  readonly totalUnmaskedQueries24h: number;
  readonly coveragePct: number;
}

export function computePiiColumnClassificationSummary(
  columns: PiiColumnClassificationCardWidgetProps['columns'],
): PiiColumnClassificationSummary {
  let compliantCount = 0;
  let exposedCount = 0;
  let totalUnmaskedQueries24h = 0;

  for (const col of columns) {
    if (col.posture === 'masked-encrypted') compliantCount += 1;
    if (col.posture === 'unmasked-exposure') exposedCount += 1;
    totalUnmaskedQueries24h += col.unmaskedQueryCount24h;
  }

  const coveragePct =
    columns.length > 0
      ? Number(((compliantCount / columns.length) * 100).toFixed(1))
      : 100;

  return {
    columnCount: columns.length,
    compliantCount,
    exposedCount,
    totalUnmaskedQueries24h,
    coveragePct,
  };
}

export interface ReadReplicaRoutingSummary {
  readonly replicaCount: number;
  readonly servingFreshCount: number;
  readonly fencedCount: number;
  readonly maxReplayLagMs: number;
  readonly activeReadSharePct: number;
}

export function computeReadReplicaRoutingSummary(
  replicas: ReadReplicaRoutingCardWidgetProps['replicas'],
): ReadReplicaRoutingSummary {
  let servingFreshCount = 0;
  let fencedCount = 0;
  let maxReplayLagMs = 0;
  let activeReadSharePct = 0;

  for (const r of replicas) {
    if (r.posture === 'serving-fresh') {
      servingFreshCount += 1;
      activeReadSharePct += r.readTrafficSharePct;
    } else {
      fencedCount += 1;
    }
    if (r.replayLagMs > maxReplayLagMs) maxReplayLagMs = r.replayLagMs;
  }

  return {
    replicaCount: replicas.length,
    servingFreshCount,
    fencedCount,
    maxReplayLagMs: Number(maxReplayLagMs.toFixed(1)),
    activeReadSharePct: Number(activeReadSharePct.toFixed(1)),
  };
}

export const bgpWasmPiiReadreplicaWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'bgp-route-health-card',
      dataKind: 'none',
      propsSchema: bgpRouteHealthCardPropsSchema,
      description:
        'Enterprise hybrid-cloud BGP peering session stability, prefix-limit saturation & route-flap damping governance card displaying peer ASNs, accepted vs max prefixes, 1h flap counts, $param peer selection, and actionParam route-dampening apply trigger.',
      examples: [
        {
          title: 'Hybrid-Cloud BGP Peering & Prefix Limit Health',
          param: '$selectedBgpPeerId',
          actionLabel: 'Apply Flap Damping',
          actionParam: '$applyBgpDampingAction',
          peers: [
            {
              id: 'bgp-transit-1',
              peerAsn: 64512,
              peerLabel: 'dc-sg-direct-connect-01',
              acceptedPrefixes: 840,
              maxPrefixLimit: 2000,
              flapCount1h: 0,
              sessionEstablished: true,
              posture: 'established-stable',
            },
            {
              id: 'bgp-edge-2',
              peerAsn: 65099,
              peerLabel: 'partner-ix-peering-west',
              acceptedPrefixes: 1920,
              maxPrefixLimit: 2000,
              flapCount1h: 9,
              sessionEstablished: true,
              posture: 'prefix-limit-critical',
            },
          ],
        },
      ],
    },
    {
      type: 'wasm-plugin-sandbox-card',
      dataKind: 'none',
      propsSchema: wasmPluginSandboxCardPropsSchema,
      description:
        'API-gateway & edge proxy WebAssembly (Wasm) plugin sandbox linear-memory ceiling, instruction fuel consumption & hostcall trap quarantine card displaying plugin names, memory MB vs limit, fuel %, trap count, $param plugin selection, and actionParam hot-reload quarantine trigger.',
      examples: [
        {
          title: 'Edge Gateway Wasm Extension Sandbox Telemetry',
          param: '$selectedWasmPluginId',
          actionLabel: 'Quarantine Trapped Wasm',
          actionParam: '$quarantineWasmPluginAction',
          plugins: [
            {
              id: 'wasm-jwt',
              pluginName: 'jwt-dpop-verifier.wasm',
              memoryUsedMb: 14.2,
              memoryLimitMb: 64,
              fuelConsumedPct: 22.5,
              hostcallTrapCount: 0,
              posture: 'sandbox-healthy',
            },
            {
              id: 'wasm-dlp',
              pluginName: 'custom-body-scrubber.wasm',
              memoryUsedMb: 61.8,
              memoryLimitMb: 64,
              fuelConsumedPct: 96.4,
              hostcallTrapCount: 4,
              posture: 'trap-quarantined',
            },
          ],
        },
      ],
    },
    {
      type: 'pii-column-classification-card',
      dataKind: 'none',
      propsSchema: piiColumnClassificationCardPropsSchema,
      description:
        'Enterprise data-warehouse PII / GDPR / PCI column classification, dynamic masking & column-level encryption audit card displaying schema.table.column paths, sensitivity tiers, masking/encryption flags, 24h unmasked query counts, $param column selection, and actionParam dynamic masking policy enforcement trigger.',
      examples: [
        {
          title: 'Warehouse PII Column Classification & Masking Coverage',
          param: '$selectedPiiColumnId',
          actionLabel: 'Enforce Dynamic Masking',
          actionParam: '$enforcePiiMaskingAction',
          columns: [
            {
              id: 'col-tax',
              tableColumn: 'billing.customers.national_tax_id',
              sensitivityClass: 'PII-RESTRICTED',
              dynamicMaskingActive: true,
              columnEncrypted: true,
              unmaskedQueryCount24h: 0,
              posture: 'masked-encrypted',
            },
            {
              id: 'col-phone',
              tableColumn: 'crm.leads.mobile_e164',
              sensitivityClass: 'PII-CONFIDENTIAL',
              dynamicMaskingActive: false,
              columnEncrypted: true,
              unmaskedQueryCount24h: 37,
              posture: 'unmasked-exposure',
            },
          ],
        },
      ],
    },
    {
      type: 'read-replica-routing-card',
      dataKind: 'none',
      propsSchema: readReplicaRoutingCardPropsSchema,
      description:
        'Distributed SQL read-replica WAL replay lag, stale-read routing fence & failover promotion readiness card displaying replica names, regions, replay lag ms vs max stale budget, read traffic share %, $param replica selection, and actionParam stale-replica fencing trigger.',
      examples: [
        {
          title: 'Distributed SQL Read-Replica Lag & Routing Fence',
          param: '$selectedReadReplicaId',
          actionLabel: 'Fence Stale Replicas',
          actionParam: '$fenceStaleReplicasAction',
          replicas: [
            {
              id: 'rep-ap1',
              replicaName: 'pg-read-ap-southeast-1a',
              region: 'ap-southeast-1',
              replayLagMs: 18,
              maxStaleReadMs: 150,
              readTrafficSharePct: 55,
              posture: 'serving-fresh',
            },
            {
              id: 'rep-eu2',
              replicaName: 'pg-read-eu-central-1b',
              region: 'eu-central-1',
              replayLagMs: 620,
              maxStaleReadMs: 150,
              readTrafficSharePct: 0,
              posture: 'stale-fenced',
            },
          ],
        },
      ],
    },
  ];
