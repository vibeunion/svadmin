/**
 * Horizon-54: Pure-Tailwind Generative In-Canvas VllmSpeculativeDecodeCard,
 * EnvoyOutlierCircuitCard, CosignRekorAttestationCard, and OpenfgaRebacTupleLagCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const vllmSpeculativePostureSchema = Type.Union([
  Type.Literal('speedup-optimal'),
  Type.Literal('draft-divergence-watch'),
  Type.Literal('verifier-overhead-degraded'),
]);

export const vllmSpeculativePoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    modelPair: Type.String({ minLength: 1, maxLength: 120 }),
    acceptancePct: Type.Number({ minimum: 0, maximum: 100 }),
    speedupRatio: Type.Number({ minimum: 0 }),
    draftTokensPerStep: Type.Integer({ minimum: 1, maximum: 32 }),
    posture: vllmSpeculativePostureSchema,
  },
  { additionalProperties: false },
);

export const vllmSpeculativeDecodeCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    decoders: Type.Array(vllmSpeculativePoolItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const envoyClusterPostureSchema = Type.Union([
  Type.Literal('circuit-closed-healthy'),
  Type.Literal('outlier-ejection-watch'),
  Type.Literal('panic-threshold-or-overflow'),
]);

export const envoyClusterItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterName: Type.String({ minLength: 1, maxLength: 120 }),
    ejectedPct: Type.Number({ minimum: 0, maximum: 100 }),
    overflowCount: Type.Integer({ minimum: 0 }),
    pendingRequests: Type.Integer({ minimum: 0 }),
    posture: envoyClusterPostureSchema,
  },
  { additionalProperties: false },
);

export const envoyOutlierCircuitCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    clusters: Type.Array(envoyClusterItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const cosignArtifactPostureSchema = Type.Union([
  Type.Literal('rekor-anchored-verified'),
  Type.Literal('keyless-tlog-delayed-watch'),
  Type.Literal('unsigned-or-attestation-missing'),
]);

export const cosignArtifactItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    artifactDigest: Type.String({ minLength: 1, maxLength: 140 }),
    verifiedSignatures: Type.Integer({ minimum: 0 }),
    rekorAnchored: Type.Boolean(),
    slsaProvenancePresent: Type.Boolean(),
    posture: cosignArtifactPostureSchema,
  },
  { additionalProperties: false },
);

export const cosignRekorAttestationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    artifacts: Type.Array(cosignArtifactItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const openfgaStorePostureSchema = Type.Union([
  Type.Literal('rebac-graph-consistent'),
  Type.Literal('changelog-lag-watch'),
  Type.Literal('depth-cutoff-or-cycle-risk'),
]);

export const openfgaStoreItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    storeModel: Type.String({ minLength: 1, maxLength: 120 }),
    maxGraphDepth: Type.Integer({ minimum: 1 }),
    changelogLagMs: Type.Number({ minimum: 0 }),
    cycleCount: Type.Integer({ minimum: 0 }),
    posture: openfgaStorePostureSchema,
  },
  { additionalProperties: false },
);

export const openfgaRebacTupleLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    stores: Type.Array(openfgaStoreItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export type VllmSpeculativeDecodeCardWidgetProps = Static<
  typeof vllmSpeculativeDecodeCardPropsSchema
>;
export type EnvoyOutlierCircuitCardWidgetProps = Static<
  typeof envoyOutlierCircuitCardPropsSchema
>;
export type CosignRekorAttestationCardWidgetProps = Static<
  typeof cosignRekorAttestationCardPropsSchema
>;
export type OpenfgaRebacTupleLagCardWidgetProps = Static<
  typeof openfgaRebacTupleLagCardPropsSchema
>;

export interface VllmSpeculativeDecodeSummary {
  readonly decoderCount: number;
  readonly degradedDecoderCount: number;
  readonly avgAcceptancePct: number;
  readonly peakSpeedupRatio: number;
}

export function computeVllmSpeculativeDecodeSummary(
  decoders: VllmSpeculativeDecodeCardWidgetProps['decoders'],
): VllmSpeculativeDecodeSummary {
  let degradedDecoderCount = 0;
  let sumAcceptance = 0;
  let peakSpeedupRatio = 0;
  for (const d of decoders) {
    if (d.posture === 'verifier-overhead-degraded' || d.speedupRatio < 1.05) {
      degradedDecoderCount += 1;
    }
    sumAcceptance += d.acceptancePct;
    if (d.speedupRatio > peakSpeedupRatio) peakSpeedupRatio = d.speedupRatio;
  }
  const avgAcceptancePct =
    decoders.length > 0 ? Number((sumAcceptance / decoders.length).toFixed(1)) : 0;
  return {
    decoderCount: decoders.length,
    degradedDecoderCount,
    avgAcceptancePct,
    peakSpeedupRatio: Number(peakSpeedupRatio.toFixed(2)),
  };
}

export interface EnvoyOutlierCircuitSummary {
  readonly clusterCount: number;
  readonly trippedClusterCount: number;
  readonly totalOverflows: number;
  readonly maxEjectedPct: number;
}

export function computeEnvoyOutlierCircuitSummary(
  clusters: EnvoyOutlierCircuitCardWidgetProps['clusters'],
): EnvoyOutlierCircuitSummary {
  let trippedClusterCount = 0;
  let totalOverflows = 0;
  let maxEjectedPct = 0;
  for (const c of clusters) {
    if (c.posture === 'panic-threshold-or-overflow' || c.overflowCount > 0) {
      trippedClusterCount += 1;
    }
    totalOverflows += c.overflowCount;
    if (c.ejectedPct > maxEjectedPct) maxEjectedPct = c.ejectedPct;
  }
  return {
    clusterCount: clusters.length,
    trippedClusterCount,
    totalOverflows,
    maxEjectedPct: Number(maxEjectedPct.toFixed(1)),
  };
}

export interface CosignRekorAttestationSummary {
  readonly artifactCount: number;
  readonly unverifiedArtifactCount: number;
  readonly rekorAnchoredCount: number;
  readonly slsaProvenanceCount: number;
}

export function computeCosignRekorAttestationSummary(
  artifacts: CosignRekorAttestationCardWidgetProps['artifacts'],
): CosignRekorAttestationSummary {
  let unverifiedArtifactCount = 0;
  let rekorAnchoredCount = 0;
  let slsaProvenanceCount = 0;
  for (const a of artifacts) {
    if (
      a.posture === 'unsigned-or-attestation-missing' ||
      a.verifiedSignatures === 0
    ) {
      unverifiedArtifactCount += 1;
    }
    if (a.rekorAnchored) rekorAnchoredCount += 1;
    if (a.slsaProvenancePresent) slsaProvenanceCount += 1;
  }
  return {
    artifactCount: artifacts.length,
    unverifiedArtifactCount,
    rekorAnchoredCount,
    slsaProvenanceCount,
  };
}

export interface OpenfgaRebacTupleLagSummary {
  readonly storeCount: number;
  readonly riskyStoreCount: number;
  readonly peakGraphDepth: number;
  readonly totalCycles: number;
}

export function computeOpenfgaRebacTupleLagSummary(
  stores: OpenfgaRebacTupleLagCardWidgetProps['stores'],
): OpenfgaRebacTupleLagSummary {
  let riskyStoreCount = 0;
  let peakGraphDepth = 0;
  let totalCycles = 0;
  for (const s of stores) {
    if (s.posture === 'depth-cutoff-or-cycle-risk' || s.cycleCount > 0) {
      riskyStoreCount += 1;
    }
    if (s.maxGraphDepth > peakGraphDepth) peakGraphDepth = s.maxGraphDepth;
    totalCycles += s.cycleCount;
  }
  return {
    storeCount: stores.length,
    riskyStoreCount,
    peakGraphDepth,
    totalCycles,
  };
}

export const vllmEnvoyCosignOpenfgaWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'vllm-speculative-decode-card',
      dataKind: 'none',
      propsSchema: vllmSpeculativeDecodeCardPropsSchema,
      description:
        'vLLM / Eagle-3 speculative decoding draft-token acceptance rate %, target-verifier wall-clock speedup ratio & lookahead step governance card with $param decoder selection and actionParam draft-disable fallback trigger.',
      examples: [
        {
          title: 'vLLM Speculative Decoding Acceptance & Speedup',
          param: '$selectedSpecDecoderId',
          actionLabel: 'Bypass Degraded Draft',
          actionParam: '$bypassSpecDraftAction',
          decoders: [
            {
              id: 'vs-1',
              modelPair: 'qwen3-72b + eagle3-draft-1.5b',
              acceptancePct: 78.4,
              speedupRatio: 2.35,
              draftTokensPerStep: 5,
              posture: 'speedup-optimal',
            },
            {
              id: 'vs-2',
              modelPair: 'coder-32b + ngram-spec-v1',
              acceptancePct: 21.5,
              speedupRatio: 0.92,
              draftTokensPerStep: 6,
              posture: 'verifier-overhead-degraded',
            },
          ],
        },
      ],
    },
    {
      type: 'envoy-outlier-circuit-card',
      dataKind: 'none',
      propsSchema: envoyOutlierCircuitCardPropsSchema,
      description:
        'Envoy Proxy upstream cluster outlier-detection endpoint ejection %, circuit-breaker pending-request overflow & panic-mode routing card with $param cluster selection and actionParam circuit reset trigger.',
      examples: [
        {
          title: 'Envoy Upstream Outlier Ejection & Circuit Breaker',
          param: '$selectedEnvoyClusterId',
          actionLabel: 'Drain & Reset Breaker',
          actionParam: '$resetEnvoyBreakerAction',
          clusters: [
            {
              id: 'ev-1',
              clusterName: 'cds_payments_grpc_eu1',
              ejectedPct: 54.0,
              overflowCount: 128,
              pendingRequests: 1024,
              posture: 'panic-threshold-or-overflow',
            },
            {
              id: 'ev-2',
              clusterName: 'cds_auth_jwks_global',
              ejectedPct: 0,
              overflowCount: 0,
              pendingRequests: 12,
              posture: 'circuit-closed-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'cosign-rekor-attestation-card',
      dataKind: 'none',
      propsSchema: cosignRekorAttestationCardPropsSchema,
      description:
        'Sigstore Cosign OCI image signature, Rekor transparency-log inclusion proof & SLSA SBOM provenance attestation gate card with $param artifact selection and actionParam quarantine unsigned trigger.',
      examples: [
        {
          title: 'Sigstore Cosign & Rekor Attestation Gate',
          param: '$selectedCosignArtifactId',
          actionLabel: 'Fence Unsigned Digest',
          actionParam: '$fenceCosignDigestAction',
          artifacts: [
            {
              id: 'cs-1',
              artifactDigest: 'registry.corp.internal/ai/router@sha256:4a82f910',
              verifiedSignatures: 2,
              rekorAnchored: true,
              slsaProvenancePresent: true,
              posture: 'rekor-anchored-verified',
            },
            {
              id: 'cs-2',
              artifactDigest: 'registry.corp.internal/tmp/sidecar@sha256:00deadbe',
              verifiedSignatures: 0,
              rekorAnchored: false,
              slsaProvenancePresent: false,
              posture: 'unsigned-or-attestation-missing',
            },
          ],
        },
      ],
    },
    {
      type: 'openfga-rebac-tuple-lag-card',
      dataKind: 'none',
      propsSchema: openfgaRebacTupleLagCardPropsSchema,
      description:
        'OpenFGA / Zanzibar ReBAC authorization graph check-resolution depth, tuple changelog replication lag & cycle detection card with $param store selection and actionParam cache-flush trigger.',
      examples: [
        {
          title: 'OpenFGA ReBAC Graph Depth & Changelog Tuple Lag',
          param: '$selectedOpenfgaStoreId',
          actionLabel: 'Flush Check Cache',
          actionParam: '$flushOpenfgaCacheAction',
          stores: [
            {
              id: 'fg-1',
              storeModel: 'workspace-doc-hierarchy-v14',
              maxGraphDepth: 24,
              changelogLagMs: 1840,
              cycleCount: 2,
              posture: 'depth-cutoff-or-cycle-risk',
            },
            {
              id: 'fg-2',
              storeModel: 'org-billing-roles-v8',
              maxGraphDepth: 4,
              changelogLagMs: 18,
              cycleCount: 0,
              posture: 'rebac-graph-consistent',
            },
          ],
        },
      ],
    },
  ];
