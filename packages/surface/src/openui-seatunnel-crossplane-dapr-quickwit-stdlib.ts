/**
 * Horizon-89: Zero-eval OpenUI 1.x extended standard library functions for
 * Apache SeaTunnel 2.3.9+ Zeta Engine, CNCF Crossplane v1.20/v2.0+, CNCF Dapr v1.15+,
 * Quickwit v0.9+ Tantivy object-storage search, and Maronna & Zamar (2002, Technometrics
 * 44(4):307-317) / Yohai & Zamar (1988, JASA 83(402):406-413) 50%-breakdown, ~80%-Gaussian-efficiency
 * single-pass Univariate Tau-Estimator of Scale (`@MaronnaZamarTauScaleValue`, CRAN `robustbase::scaleTau2`)
 * — reaching 589 built-in extended stdlib functions.
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_SERIES_LENGTH = 10_000;

export const MARONNA_ZAMAR_TAU_BREAKDOWN_POINT = 0.5 as const;
export const MARONNA_ZAMAR_TAU_DEFAULT_C1 = 4.5 as const;
export const MARONNA_ZAMAR_TAU_DEFAULT_C2 = 3.0 as const;
/** Exact Gaussian quantile Phi^-1(0.75) = 0.6744897501960817 */
export const GAUSSIAN_QUARTILE_Z075 = 0.6744897501960817 as const;
/** Exact Gaussian asymptotic limit sqrt(E[min(Z^2, (3 * z_0.75)^2)]) for c2 = 3.0 */
export const MARONNA_ZAMAR_TAU_GAUSSIAN_CONSISTENCY_C2_3 = 0.9247182570290992 as const;

export interface MaronnaZamarTauLocationScaleEstimate {
  readonly count: number;
  readonly initialMedian: number;
  readonly rawMad: number;
  readonly biweightLocation: number;
  readonly rawTauScale: number;
  readonly gaussianConsistentTauScale: number;
}

function toFiniteNumber(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function parseSafeKvSpec(raw: unknown): Record<string, string> | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  for (const bad of FORBIDDEN_KEYS) {
    if (lower.includes(bad)) return null;
  }
  const kv: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const seg of trimmed.split(';')) {
    const part = seg.trim();
    if (!part) continue;
    const eq = part.indexOf('=');
    if (eq <= 0) return null;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (!k || !v || FORBIDDEN_KEYS.has(k)) return null;
    kv[k] = v;
  }
  return kv;
}

export function seatunnelZetaCheckpointSplitBackpressureVerdictOpenUI(
  checkpointDurationRatioPctRaw: unknown,
  pendingCdcSplitsRaw: unknown,
  cdcBinlogLagSecRaw: unknown,
): string {
  const ratio = toFiniteNumber(checkpointDurationRatioPctRaw, 100);
  const splits = toFiniteNumber(pendingCdcSplitsRaw, 0);
  const lagSec = toFiniteNumber(cdcBinlogLagSecRaw, 0);
  if (ratio > 85 || splits > 250 || lagSec > 300) {
    return 'CHECKPOINT-BARRIER-STALL-OR-LOCALFILE-SPLITBRAIN-RISK';
  }
  if (ratio > 70 || splits > 40 || lagSec > 60) {
    return 'CHECKPOINT-TIMEOUT-RATIO-OR-SPLIT-QUEUE-WATCH';
  }
  return 'ZETA-CHECKPOINT-CDC-SPLIT-HEALTHY';
}

export function crossplaneCompositionFunctionPipelineDriftVerdictOpenUI(
  functionPipelineP99MsRaw: unknown,
  pendingDriftManagedResourcesRaw: unknown,
  kubeApiThrottlePctRaw: unknown,
): string {
  const p99Ms = toFiniteNumber(functionPipelineP99MsRaw, 0);
  const driftCount = toFiniteNumber(pendingDriftManagedResourcesRaw, 0);
  const throttlePct = toFiniteNumber(kubeApiThrottlePctRaw, 0);
  if (p99Ms > 5000 || driftCount > 25 || throttlePct > 25) {
    return 'ORPHAN-DELETE-OVERRIDE-OR-FINALIZER-STALL-RISK';
  }
  if (p99Ms > 1200 || driftCount > 3 || throttlePct > 8) {
    return 'MANUAL-REVISION-DRIFT-OR-QPS-WATCH';
  }
  return 'PIPELINE-RECONCILE-ORPHAN-SAFE-HEALTHY';
}

export function daprActorPlacementWorkflowOutboxVerdictOpenUI(
  rebalanceDrainDurationSecRaw: unknown,
  pendingOutboxEventsRaw: unknown,
  halfOpenCircuitBreakersRaw: unknown,
): string {
  const drainSec = toFiniteNumber(rebalanceDrainDurationSecRaw, 0);
  const outboxPending = toFiniteNumber(pendingOutboxEventsRaw, 0);
  const halfOpen = toFiniteNumber(halfOpenCircuitBreakersRaw, 0);
  if (drainSec >= 8 || outboxPending > 5000 || halfOpen > 10) {
    return 'PLACEMENT-STREAM-RESET-OR-OUTBOX-BACKLOG-RISK';
  }
  if (drainSec > 5 || outboxPending > 500 || halfOpen > 1) {
    return 'REENTRANCY-DEPTH-OR-HALFOPEN-PROBE-WATCH';
  }
  return 'PLACEMENT-DRAIN-OUTBOX-CIRCUIT-HEALTHY';
}

export function quickwitTantivySplitIndexerMergeVerdictOpenUI(
  immatureSplitsCountRaw: unknown,
  ingestDiskQueueUsagePctRaw: unknown,
  footerFastFieldCacheMissPctRaw: unknown,
): string {
  const splits = toFiniteNumber(immatureSplitsCountRaw, 0);
  const walDiskPct = toFiniteNumber(ingestDiskQueueUsagePctRaw, 0);
  const cacheMissPct = toFiniteNumber(footerFastFieldCacheMissPctRaw, 0);
  if (splits > 500 || walDiskPct > 85 || cacheMissPct > 45) {
    return 'WAL-SIGKILL-TRUNCATION-OR-MERGE-BACKLOG-RISK';
  }
  if (splits > 120 || walDiskPct > 65 || cacheMissPct > 18) {
    return 'SPLIT-MATURATION-OR-CACHE-MISS-WATCH';
  }
  return 'TANTIVY-SPLIT-MERGE-WAL-GRACE-HEALTHY';
}

export function seatunnelZetaCheckpointCdcPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeKvSpec(specRaw);
  if (!kv) return 'INVALID-SEATUNNEL-POLICY-SPEC';
  const intervalMs = Number(kv['checkpointIntervalMs']);
  const timeoutMs = Number(kv['checkpointTimeoutMs']);
  const plugin = kv['checkpointStoragePlugin'] ?? '';
  const ns = kv['storageNamespace'] ?? '';
  const maxRetained = Number(kv['maxRetainedCheckpoints'] ?? '20');
  const dynamicSlot = kv['dynamicSlotEnabled'];
  const strategy = kv['jobScheduleStrategy'];
  const parallelism = Number(kv['cdcParallelism'] ?? '1');
  const span = Number(kv['serverIdSpanWidth'] ?? '1');
  if (
    !Number.isInteger(intervalMs) ||
    !Number.isInteger(timeoutMs) ||
    timeoutMs <= 0 ||
    timeoutMs >= intervalMs ||
    !ns.endsWith('/') ||
    (dynamicSlot === 'true' && strategy === 'WAIT') ||
    span < parallelism
  ) {
    return 'INVALID-SEATUNNEL-POLICY-SPEC';
  }
  if (plugin === 'localfile' || maxRetained < 3 || timeoutMs > intervalMs * 0.85) {
    return 'SEATUNNEL-LOCALFILE-OR-BACKPRESSURE-RISK';
  }
  if (dynamicSlot === 'false' || strategy === 'WAIT' || timeoutMs > intervalMs * 0.7) {
    return 'SEATUNNEL-TIMEOUT-OR-STATIC-WAIT-WATCH';
  }
  return 'SEATUNNEL-ZETA-CDC-HARDENED';
}

export function crossplaneCompositionDriftPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeKvSpec(specRaw);
  if (!kv) return 'INVALID-CROSSPLANE-POLICY-SPEC';
  if (kv['compositionMode'] !== 'Pipeline' || Number(kv['legacyPatchResourcesCount'] ?? '0') > 0) {
    return 'INVALID-CROSSPLANE-POLICY-SPEC';
  }
  const mgmt = kv['managementPolicies'] ?? '';
  const deletion = kv['deletionPolicy'] ?? 'Orphan';
  const r = Number(kv['maxReconcileRate'] ?? '10');
  const qps = Number(kv['kubeClientQps'] ?? '50');
  if (!Number.isInteger(r) || r < 1 || !Number.isInteger(qps) || qps < r) {
    return 'INVALID-CROSSPLANE-POLICY-SPEC';
  }
  if (
    mgmt === 'NONE' ||
    (deletion === 'Orphan' && (mgmt === '*' || mgmt.split(',').includes('Delete'))) ||
    qps < 5 * r
  ) {
    return 'CROSSPLANE-ORPHAN-OVERRIDE-OR-FINALIZER-RISK';
  }
  if (kv['revisionActivationPolicy'] === 'Manual' || r > 30) {
    return 'CROSSPLANE-MANUAL-REVISION-WATCH';
  }
  return 'CROSSPLANE-PIPELINE-ORPHAN-HARDENED';
}

export function daprActorPlacementOutboxPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeKvSpec(specRaw);
  if (!kv) return 'INVALID-DAPR-POLICY-SPEC';
  const actor = kv['actorTypeProfile'] ?? '';
  if (!actor || actor.toLowerCase().startsWith('dapr.internal.')) {
    return 'INVALID-DAPR-POLICY-SPEC';
  }
  const drainSec = Number(kv['drainOngoingCallTimeoutSec'] ?? '4');
  const placeSec = Number(kv['placementDisseminateTimeoutSec'] ?? '8');
  const actorsSec = Number(kv['actorsDisseminateTimeoutSec'] ?? '30');
  const outbox = kv['outboxEnabled'] === 'true';
  const txStore = kv['stateStoreTransactional'] !== 'false';
  const keyAligned = kv['outboxProjectionKeyAligned'] !== 'false';
  if (drainSec <= 0 || drainSec >= actorsSec || (outbox && !txStore)) {
    return 'INVALID-DAPR-POLICY-SPEC';
  }
  if (drainSec >= placeSec || (outbox && !keyAligned)) {
    return 'DAPR-PLACEMENT-RESET-OR-OUTBOX-KEY-RISK';
  }
  return 'DAPR-PLACEMENT-OUTBOX-HARDENED';
}

function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
    Math.exp(-ax * ax);
  return sign * (1 - poly);
}

export function gaussianTauConsistencyFactor(c2: number): number {
  if (c2 === MARONNA_ZAMAR_TAU_DEFAULT_C2) {
    return MARONNA_ZAMAR_TAU_GAUSSIAN_CONSISTENCY_C2_3;
  }
  if (!(c2 > 0)) return 1;
  const a = c2 * GAUSSIAN_QUARTILE_Z075;
  const phiUpper = 0.5 * (1 + erfApprox(a / Math.SQRT2));
  const pdf = Math.exp(-0.5 * a * a) / Math.sqrt(2 * Math.PI);
  const expectedRho = 2 * phiUpper - 1 - 2 * a * pdf + 2 * a * a * (1 - phiUpper);
  return expectedRho > 0 ? Math.sqrt(expectedRho) : 1;
}

function midpointMedianSorted(sortedAsc: readonly number[]): number {
  const n = sortedAsc.length;
  if (n === 0) return 0;
  const mid = n >> 1;
  if ((n & 1) === 1) return sortedAsc[mid] ?? 0;
  return ((sortedAsc[mid - 1] ?? 0) + (sortedAsc[mid] ?? 0)) * 0.5;
}

function extractBoundedScalarSeries(rowsRaw: unknown, fieldRaw?: unknown): number[] {
  if (!Array.isArray(rowsRaw) || rowsRaw.length === 0) return [];
  const field = typeof fieldRaw === 'string' && fieldRaw.trim().length > 0 ? fieldRaw.trim() : null;
  if (field && FORBIDDEN_KEYS.has(field)) return [];

  const out: number[] = [];
  const limit = Math.min(rowsRaw.length, MAX_SERIES_LENGTH);
  for (let i = 0; i < limit; i += 1) {
    const item = rowsRaw[i];
    let candidate: unknown = item;
    if (field !== null) {
      if (!item || typeof item !== 'object' || !Object.prototype.hasOwnProperty.call(item, field)) {
        continue;
      }
      candidate = (item as Record<string, unknown>)[field];
    }
    const num = typeof candidate === 'number' ? candidate : Number(candidate);
    if (Number.isFinite(num)) {
      out.push(num);
    }
  }
  return out;
}

export function computeMaronnaZamarTauLocationAndScale(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
  c1Raw: unknown = MARONNA_ZAMAR_TAU_DEFAULT_C1,
  c2Raw: unknown = MARONNA_ZAMAR_TAU_DEFAULT_C2,
): MaronnaZamarTauLocationScaleEstimate {
  const values = extractBoundedScalarSeries(rowsRaw, fieldRaw);
  const n = values.length;
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  const factor = 10 ** decimals;
  const round = (v: number): number => {
    const r = Math.round(v * factor) / factor;
    return Object.is(r, -0) ? 0 : r;
  };

  if (n === 0) {
    return {
      count: 0,
      initialMedian: 0,
      rawMad: 0,
      biweightLocation: 0,
      rawTauScale: 0,
      gaussianConsistentTauScale: 0,
    };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const m0 = midpointMedianSorted(sorted);
  if (n < 2) {
    return {
      count: 1,
      initialMedian: round(m0),
      rawMad: 0,
      biweightLocation: round(m0),
      rawTauScale: 0,
      gaussianConsistentTauScale: 0,
    };
  }

  const absDevs = values.map((x) => Math.abs(x - m0)).sort((a, b) => a - b);
  const s0 = midpointMedianSorted(absDevs);
  if (s0 <= 0) {
    return {
      count: n,
      initialMedian: round(m0),
      rawMad: 0,
      biweightLocation: round(m0),
      rawTauScale: 0,
      gaussianConsistentTauScale: 0,
    };
  }

  const c1 = Math.max(1, toFiniteNumber(c1Raw, MARONNA_ZAMAR_TAU_DEFAULT_C1));
  const c2 = Math.max(0.5, toFiniteNumber(c2Raw, MARONNA_ZAMAR_TAU_DEFAULT_C2));

  let weightedSum = 0;
  let weightTotal = 0;
  for (let i = 0; i < n; i += 1) {
    const xi = values[i] ?? 0;
    const u = Math.abs(xi - m0) / s0;
    if (u < c1) {
      const ratio = u / c1;
      const t = 1 - ratio * ratio;
      const w = t * t;
      weightedSum += w * xi;
      weightTotal += w;
    }
  }
  const mu = weightTotal > 0 ? weightedSum / weightTotal : m0;

  const c2Sq = c2 * c2;
  let rhoSum = 0;
  for (let i = 0; i < n; i += 1) {
    const xi = values[i] ?? 0;
    const v = (xi - mu) / s0;
    const vSq = v * v;
    rhoSum += vSq < c2Sq ? vSq : c2Sq;
  }

  const rawTau = s0 * Math.sqrt(rhoSum / n);
  const esf = gaussianTauConsistencyFactor(c2);
  const consistentTau = rawTau / esf;

  return {
    count: n,
    initialMedian: round(m0),
    rawMad: round(s0),
    biweightLocation: round(mu),
    rawTauScale: round(rawTau),
    gaussianConsistentTauScale: round(consistentTau),
  };
}

export function maronnaZamarTauScaleValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  let field: unknown = fieldRaw;
  let decimals: unknown = decimalsRaw;
  if (typeof fieldRaw === 'number') {
    field = undefined;
    decimals = fieldRaw;
  }
  return computeMaronnaZamarTauLocationAndScale(rowsRaw, field, decimals)
    .gaussianConsistentTauScale;
}

export const BUILTIN_SEATUNNEL_CROSSPLANE_DAPR_QUICKWIT_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@SeatunnelZetaCheckpointBackpressureVerdict',
      description:
        'Evaluates Apache SeaTunnel 2.3.9+ Zeta checkpoint duration/timeout ratio %, pending MySQL CDC splits, and binlog lag backpressure posture.',
      validateArgs: (args) => args.length === 3,
      fn: (args) =>
        seatunnelZetaCheckpointSplitBackpressureVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CrossplaneCompositionPipelineDriftVerdict',
      description:
        'Evaluates CNCF Crossplane v1.20/v2.0+ Function Pipeline P99 latency ms, pending drift Managed Resources, and Kubernetes API throttle % posture.',
      validateArgs: (args) => args.length === 3,
      fn: (args) =>
        crossplaneCompositionFunctionPipelineDriftVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@DaprActorPlacementWorkflowOutboxVerdict',
      description:
        'Evaluates CNCF Dapr v1.15+ Actor Placement rebalance drain duration seconds, Transactional Outbox backlog, and half-open Circuit Breakers posture.',
      validateArgs: (args) => args.length === 3,
      fn: (args) =>
        daprActorPlacementWorkflowOutboxVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@QuickwitTantivySplitIndexerMergeVerdict',
      description:
        'Evaluates Quickwit v0.9+ Tantivy object-storage immature splits count, ingest WAL disk queue %, and split-footer/fast-field cache miss % posture.',
      validateArgs: (args) => args.length === 3,
      fn: (args) =>
        quickwitTantivySplitIndexerMergeVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@SeatunnelZetaCheckpointCdcPolicyVerdict',
      description:
        'Audits Apache SeaTunnel 2.3.9+ Zeta checkpoint timeout < interval, trailing-slash namespace, dynamic-slot REJECT, and CDC server-id span directives.',
      validateArgs: (args) => args.length === 1,
      fn: (args) => seatunnelZetaCheckpointCdcPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@CrossplaneCompositionDriftPolicyVerdict',
      description:
        'Audits CNCF Crossplane v1.20/v2.0+ Pipeline mode, managementPolicies vs deletionPolicy=Orphan precedence, and QPS=5R reconcile token directives.',
      validateArgs: (args) => args.length === 1,
      fn: (args) => crossplaneCompositionDriftPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@DaprActorPlacementOutboxPolicyVerdict',
      description:
        'Audits CNCF Dapr v1.15+ reserved dapr.internal.* prefix exclusion, drain < 8s Placement dissemination timeout, and transactional Outbox key alignment.',
      validateArgs: (args) => args.length === 1,
      fn: (args) => daprActorPlacementOutboxPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@MaronnaZamarTauScaleValue',
      description:
        'Computes Maronna & Zamar (2002, Technometrics 44(4):307-317) / Yohai & Zamar (1988, JASA) 50%-breakdown, ~80%-Gaussian-efficiency single-pass univariate tau-scale estimator (CRAN robustbase::scaleTau2, c1=4.5, c2=3.0).',
      validateArgs: (args) => args.length >= 1 && args.length <= 3,
      fn: (args) => maronnaZamarTauScaleValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
