/**
 * Horizon-88: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * CNCF Fluid v1.0.8 dataset tieredstore /dev/shm headroom & FUSE CSI self-healing verdicts,
 * Apache Fluss 1.0 Arrow Log / RocksDB KV Tablet ISR quorum & lakehouse tiering verdicts,
 * CNCF OpenCost v1.114+ / FOCUS 1.x short-pod scrape resolution & GPU node idle split verdicts,
 * VictoriaLogs v1.55+ LogsQL _stream_fields cardinality & bloom filter cache verdicts,
 * Fluid / Fluss / OpenCost policy spec verdicts, and
 * Guy Brys, Mia Hubert & Anja Struyf (2006, CSDA 50(1):73-99, DOI 10.1016/j.csda.2004.07.007)
 * 12.5%-global / 25%-upper-tail breakdown-point, location- and scale-invariant Right Medcouple (RMC)
 * & Left Medcouple (LMC) Robust Kernel Tail-Weight Estimators + Hubert-Vandervieren (2008) fences
 * (@BrysHubertStruyfRightMedcoupleTailWeightValue — 581 unique built-in extended stdlib functions!).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_RMC_SERIES_LEN = 256;

export const BRYS_HUBERT_STRUYF_RMC_GLOBAL_BREAKDOWN_POINT = 0.125;
export const BRYS_HUBERT_STRUYF_RMC_TAIL_BREAKDOWN_POINT = 0.25;
export const BRYS_HUBERT_STRUYF_RMC_GAUSSIAN_REFERENCE = 0.1986;

function toFiniteNumber(raw: unknown, fallback = 0): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function parseSafeDirectives(raw: unknown): Record<string, string> | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\r\n]/u.test(trimmed)) return null;
  const lower = trimmed.toLowerCase();
  for (const bad of FORBIDDEN_PROPS) {
    if (lower.includes(bad)) return null;
  }
  const map: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const part of trimmed
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return null;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (!k || !v || FORBIDDEN_PROPS.has(k)) return null;
    map[k] = v;
  }
  return map;
}

function extractBoundedScalarSeries(
  rowsRaw: unknown,
  fieldRaw?: string,
): number[] {
  if (!Array.isArray(rowsRaw) || rowsRaw.length === 0) return [];
  const field = typeof fieldRaw === 'string' ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_PROPS.has(field)) return [];

  const values: number[] = [];
  const limit = Math.min(rowsRaw.length, MAX_RMC_SERIES_LEN);
  for (let i = 0; i < limit; i += 1) {
    const item = rowsRaw[i];
    let candidate: unknown = item;
    if (field) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      if (!Object.prototype.hasOwnProperty.call(item, field)) continue;
      candidate = (item as Record<string, unknown>)[field];
    }
    const num = typeof candidate === 'number' ? candidate : Number(candidate);
    if (Number.isFinite(num)) {
      values.push(num);
    }
  }
  return values;
}

function midpointMedianSorted(sortedAsc: readonly number[]): number {
  const n = sortedAsc.length;
  if (n === 0) return 0;
  const mid = Math.floor(n / 2);
  if (n % 2 === 1) {
    return sortedAsc[mid] ?? 0;
  }
  return ((sortedAsc[mid - 1] ?? 0) + (sortedAsc[mid] ?? 0)) / 2;
}

function evaluateExactMedcoupleSorted(sortedAsc: readonly number[]): number {
  const n = sortedAsc.length;
  if (n < 3) return 0;
  const first = sortedAsc[0] ?? 0;
  const last = sortedAsc[n - 1] ?? 0;
  if (last - first === 0) return 0;

  const med = midpointMedianSorted(sortedAsc);
  const eps = 1e-14 * Math.max(1, Math.abs(med), last - first);

  const posDesc: number[] = [];
  const negDesc: number[] = [];
  let zeroCount = 0;

  for (let idx = n - 1; idx >= 0; idx -= 1) {
    const diff = (sortedAsc[idx] ?? 0) - med;
    if (Math.abs(diff) <= eps) {
      zeroCount += 1;
    } else if (diff > 0) {
      posDesc.push(diff);
    } else {
      negDesc.push(diff);
    }
  }

  const zPlus: number[] = [...posDesc];
  for (let z = 0; z < zeroCount; z += 1) {
    zPlus.push(0);
  }
  const zMinus: number[] = [];
  for (let z = 0; z < zeroCount; z += 1) {
    zMinus.push(0);
  }
  for (const negVal of negDesc) {
    zMinus.push(negVal);
  }

  const p = zPlus.length;
  const q = zMinus.length;
  if (p === 0 || q === 0) return 0;

  const kernels: number[] = [];
  for (let i = 0; i < p; i += 1) {
    const zi = zPlus[i] ?? 0;
    for (let j = 0; j < q; j += 1) {
      const zj = zMinus[j] ?? 0;
      if (zi === 0 && zj === 0) {
        const tieDiff = p - 1 - i - j;
        kernels.push(tieDiff > 0 ? 1 : tieDiff < 0 ? -1 : 0);
      } else {
        kernels.push((zi + zj) / (zi - zj));
      }
    }
  }

  kernels.sort((a, b) => a - b);
  return Math.max(-1, Math.min(1, midpointMedianSorted(kernels)));
}

export function fluidTieredCacheFuseHealthVerdictOpenUI(
  memQuotaRatioPctRaw: unknown,
  cacheHitRatioPctRaw: unknown,
  fuseMountErrorCountRaw: unknown,
): string {
  const shmPct = Math.max(0, toFiniteNumber(memQuotaRatioPctRaw, 0));
  const hitPct = Math.max(0, Math.min(100, toFiniteNumber(cacheHitRatioPctRaw, 100)));
  const fuseErrs = Math.max(0, toFiniteNumber(fuseMountErrorCountRaw, 0));
  if (shmPct > 85 || fuseErrs > 0 || hitPct < 50) {
    return 'SHM-OOM-OR-FUSE-ENOTCONN-MOUNT-RISK';
  }
  if (shmPct > 72 || hitPct < 82) {
    return 'WATERMARK-EVICTION-OR-CACHE-MISS-WATCH';
  }
  return 'TIEREDSTORE-SHM-SAFE-FUSE-HEALTHY';
}

export function flussArrowTabletIsrTieringLagVerdictOpenUI(
  underMinIsrTabletsRaw: unknown,
  remoteTieringLagSecRaw: unknown,
  lakehouseFreshnessLagSecRaw: unknown,
): string {
  const underIsr = Math.max(0, toFiniteNumber(underMinIsrTabletsRaw, 0));
  const remoteLag = Math.max(0, toFiniteNumber(remoteTieringLagSecRaw, 0));
  const lakeLag = Math.max(0, toFiniteNumber(lakehouseFreshnessLagSecRaw, 0));
  if (underIsr > 0 || remoteLag >= 300 || lakeLag >= 900) {
    return 'UNDER-MIN-ISR-WRITE-HALT-OR-TIER-STALL-RISK';
  }
  if (remoteLag >= 90 || lakeLag >= 300) {
    return 'REMOTE-LOG-TIERING-OR-FRESHNESS-WATCH';
  }
  return 'ARROW-ISR-QUORUM-LAKEHOUSE-TIERING-HEALTHY';
}

export function opencostFocusIdleReconciliationVerdictOpenUI(
  shortPodSkewPctRaw: unknown,
  unisolatedGpuIdleBleedPctRaw: unknown,
  focusInvoiceDriftPctRaw: unknown,
): string {
  const absSkew = Math.abs(toFiniteNumber(shortPodSkewPctRaw, 0));
  const gpuBleed = Math.max(0, toFiniteNumber(unisolatedGpuIdleBleedPctRaw, 0));
  const drift = Math.max(0, toFiniteNumber(focusInvoiceDriftPctRaw, 0));
  if (absSkew >= 25 || gpuBleed >= 10 || drift >= 12) {
    return 'SHORT-POD-SKEW-OR-GPU-IDLE-BLEED-RISK';
  }
  if (absSkew >= 8 || gpuBleed > 0 || drift >= 5) {
    return '5M-SCRAPE-VARIANCE-OR-CUR-LAG-WATCH';
  }
  return '1M-NODE-IDLE-FOCUS-RECONCILED-HEALTHY';
}

export function victorialogsStreamCardinalityBloomCacheVerdictOpenUI(
  activeStreamsPerTenantRaw: unknown,
  bloomFilterMissPctRaw: unknown,
  retentionDiskUsagePctRaw: unknown,
): string {
  const streams = Math.max(0, toFiniteNumber(activeStreamsPerTenantRaw, 0));
  const bloomMiss = Math.max(0, toFiniteNumber(bloomFilterMissPctRaw, 0));
  const diskPct = Math.max(0, toFiniteNumber(retentionDiskUsagePctRaw, 0));
  if (streams >= 100000 || bloomMiss >= 45 || diskPct >= 90) {
    return 'HIGH-CARDINALITY-STREAM-EXPLOSION-OR-DISK-CAP-RISK';
  }
  if (streams >= 25000 || bloomMiss >= 18 || diskPct >= 75) {
    return 'BLOOM-MISS-OR-STREAM-GROWTH-WATCH';
  }
  return 'LOW-CARDINALITY-STREAM-BLOOM-CACHE-HEALTHY';
}

export function fluidDatasetTieredStorePolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-FLUID-POLICY-SPEC';
  const hierarchy = kv['tieredStoreHierarchy'] ?? '';
  if (
    hierarchy !== 'MEM>SSD' &&
    hierarchy !== 'MEM>SSD>HDD' &&
    hierarchy !== 'SSD>HDD' &&
    hierarchy !== 'SSD'
  ) {
    return 'INVALID-FLUID-POLICY-SPEC';
  }
  const memQuota = toFiniteNumber(kv['memQuotaGiB'], -1);
  const podLimit = toFiniteNumber(kv['podMemoryLimitGiB'], 0);
  const low = toFiniteNumber(kv['watermarkLow'], 0);
  const high = toFiniteNumber(kv['watermarkHigh'], 0);
  const fuseRecovery = kv['csiFuseRecoveryEnabled'] === 'true';
  const serverfulInject = kv['serverfulFuseInjectEnabled'] === 'true';
  const propagation = kv['mountPropagationMode'] ?? '';
  if (
    podLimit < 1 ||
    (hierarchy.startsWith('MEM') && (memQuota < 1 || memQuota >= podLimit)) ||
    low <= 0 ||
    low >= high ||
    high > 1 ||
    (fuseRecovery && (!serverfulInject || propagation !== 'HostToContainer'))
  ) {
    return 'INVALID-FLUID-POLICY-SPEC';
  }
  if (!fuseRecovery || (hierarchy.startsWith('MEM') && memQuota > podLimit * 0.85) || high > 0.97) {
    return 'FLUID-SHM-OOM-OR-FUSE-MOUNT-RISK';
  }
  if (kv['fuseCleanPolicy'] === 'OnDemand' || high - low < 0.12) {
    return 'FLUID-WATERMARK-EVICTION-WATCH';
  }
  return 'FLUID-TIEREDSTORE-FUSE-HARDENED';
}

export function flussLakehouseIsrTieringPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-FLUSS-POLICY-SPEC';
  const rf = toFiniteNumber(kv['replicationFactor'], 0);
  const isr = toFiniteNumber(kv['minInSyncReplicas'], 0);
  const acks = kv['writerAcks'] ?? '';
  const localSegs = toFiniteNumber(kv['tieredLocalSegments'], 0);
  const remoteSec = toFiniteNumber(kv['remoteLogTaskIntervalSec'], -1);
  const maxOpen = toFiniteNumber(kv['rocksdbMaxOpenFiles'], 0);
  if (
    !Number.isInteger(rf) ||
    rf < 1 ||
    rf > 7 ||
    !Number.isInteger(isr) ||
    isr < 1 ||
    isr > rf ||
    (acks !== 'all' && acks !== '1' && acks !== '0') ||
    localSegs < 1 ||
    remoteSec < 0 ||
    (maxOpen !== -1 && maxOpen < 64)
  ) {
    return 'INVALID-FLUSS-POLICY-SPEC';
  }
  if (rf < 2 || acks === '0' || remoteSec === 0 || maxOpen === -1) {
    return 'FLUSS-SINGLE-REPLICA-OR-ROCKSDB-FD-RISK';
  }
  if (acks === '1' || isr < 2 || toFiniteNumber(kv['datalakeFreshnessSec'], 180) > 600) {
    return 'FLUSS-ACKS-OR-FRESHNESS-WATCH';
  }
  return 'FLUSS-ARROW-KV-ISR-HARDENED';
}

export function opencostFocusIdleAllocationPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-OPENCOST-POLICY-SPEC';
  const res = kv['scrapeResolution'] ?? '';
  if (res !== '1m' && res !== '5m' && res !== '15m' && res !== '30m') {
    return 'INVALID-OPENCOST-POLICY-SPEC';
  }
  const incIdle = kv['includeIdle'] === 'true';
  const shIdle = kv['shareIdle'] === 'true';
  const byNode = kv['idleByNode'] === 'true';
  const gpuNodes = kv['gpuHeterogeneousNodes'] === 'true';
  const focusRecon = kv['cloudCostFocusReconciliation'] === 'true';
  const maxLabels = toFiniteNumber(kv['maxLabelAggregationKeys'], -1);
  if ((shIdle && !incIdle) || (byNode && !incIdle) || maxLabels < 0 || maxLabels > 32) {
    return 'INVALID-OPENCOST-POLICY-SPEC';
  }
  if (res === '15m' || res === '30m' || (gpuNodes && shIdle && !byNode) || maxLabels > 10) {
    return 'OPENCOST-SHORT-POD-SKEW-OR-GPU-BLEED-RISK';
  }
  if (res === '5m' || !focusRecon || maxLabels > 5) {
    return 'OPENCOST-5M-SCRAPE-OR-PRICING-WATCH';
  }
  return 'OPENCOST-1M-FOCUS-IDLE-HARDENED';
}

/**
 * Brys, Hubert & Struyf (2006, CSDA 50(1):73-99, DOI 10.1016/j.csda.2004.07.007)
 * Right Medcouple Tail-Weight Estimator: RMC(X_n) = MC({ x_i in X_n : x_i >= med(X_n) }) in [-1, 1],
 * possessing 12.5% global breakdown (25% within upper tail) and location/scale invariance.
 */
export function brysHubertStruyfRightMedcoupleTailWeightValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const field = typeof fieldRaw === 'string' ? fieldRaw : undefined;
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  const values = extractBoundedScalarSeries(rowsRaw, field);
  if (values.length < 5) return 0;

  const sortedAsc = [...values].sort((a, b) => a - b);
  const first = sortedAsc[0] ?? 0;
  const last = sortedAsc[sortedAsc.length - 1] ?? 0;
  if (last - first === 0) return 0;

  const med = midpointMedianSorted(sortedAsc);
  const eps = 1e-14 * Math.max(1, Math.abs(med), last - first);
  const upperHalf = sortedAsc.filter((v) => v >= med - eps);
  if (upperHalf.length < 3) return 0;

  const rmc = evaluateExactMedcoupleSorted(upperHalf);
  const factor = 10 ** decimals;
  const rounded = Math.round(rmc * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Brys, Hubert & Struyf (2006, CSDA 50(1):73-99) Left Medcouple Tail-Weight Estimator:
 * LMC(X_n) = -MC({ x_i in X_n : x_i <= med(X_n) }) in [-1, 1], satisfying LMC(-X) = RMC(X).
 */
export function brysHubertStruyfLeftMedcoupleTailWeightValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const field = typeof fieldRaw === 'string' ? fieldRaw : undefined;
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  const values = extractBoundedScalarSeries(rowsRaw, field);
  if (values.length < 5) return 0;

  const sortedAsc = [...values].sort((a, b) => a - b);
  const first = sortedAsc[0] ?? 0;
  const last = sortedAsc[sortedAsc.length - 1] ?? 0;
  if (last - first === 0) return 0;

  const med = midpointMedianSorted(sortedAsc);
  const eps = 1e-14 * Math.max(1, Math.abs(med), last - first);
  const lowerHalf = sortedAsc.filter((v) => v <= med + eps);
  if (lowerHalf.length < 3) return 0;

  const lmc = -evaluateExactMedcoupleSorted(lowerHalf);
  const factor = 10 ** decimals;
  const rounded = Math.round(lmc * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export interface HubertVandervierenAdjustedBoxplotFences {
  readonly q1: number;
  readonly median: number;
  readonly q3: number;
  readonly iqr: number;
  readonly medcouple: number;
  readonly rightMedcoupleTailWeight: number;
  readonly lowerFence: number;
  readonly upperFence: number;
}

function linearQuantileSorted(sortedAsc: readonly number[], prob: number): number {
  const n = sortedAsc.length;
  if (n === 0) return 0;
  if (n === 1) return sortedAsc[0] ?? 0;
  const pos = (n - 1) * prob;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const frac = pos - lo;
  return (sortedAsc[lo] ?? 0) * (1 - frac) + (sortedAsc[hi] ?? 0) * frac;
}

export function computeHubertVandervierenAdjustedBoxplotFences(
  rowsRaw: unknown,
  fieldRaw?: string,
  decimals = 4,
): HubertVandervierenAdjustedBoxplotFences {
  const values = extractBoundedScalarSeries(rowsRaw, fieldRaw);
  if (values.length === 0) {
    return {
      q1: 0,
      median: 0,
      q3: 0,
      iqr: 0,
      medcouple: 0,
      rightMedcoupleTailWeight: 0,
      lowerFence: 0,
      upperFence: 0,
    };
  }
  const sortedAsc = [...values].sort((a, b) => a - b);
  const q1 = linearQuantileSorted(sortedAsc, 0.25);
  const median = midpointMedianSorted(sortedAsc);
  const q3 = linearQuantileSorted(sortedAsc, 0.75);
  const iqr = Math.max(0, q3 - q1);
  const mc = evaluateExactMedcoupleSorted(sortedAsc);
  const rmc = brysHubertStruyfRightMedcoupleTailWeightValueOpenUI(sortedAsc, undefined, decimals);
  const lowerScale = mc >= 0 ? Math.exp(-4 * mc) : Math.exp(-3 * mc);
  const upperScale = mc >= 0 ? Math.exp(3 * mc) : Math.exp(4 * mc);
  const factor = 10 ** Math.max(0, Math.min(8, decimals));
  const round = (v: number) => {
    const r = Math.round(v * factor) / factor;
    return Object.is(r, -0) ? 0 : r;
  };
  return {
    q1: round(q1),
    median: round(median),
    q3: round(q3),
    iqr: round(iqr),
    medcouple: round(mc),
    rightMedcoupleTailWeight: rmc,
    lowerFence: round(q1 - 1.5 * lowerScale * iqr),
    upperFence: round(q3 + 1.5 * upperScale * iqr),
  };
}

export const BUILTIN_FLUID_FLUSS_OPENCOST_VICTORIALOGS_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@FluidTieredCacheFuseHealthVerdict',
      description:
        'Evaluates CNCF Fluid v1.0.8 dataset /dev/shm MEM quota %, cache hit ratio %, and FUSE CSI mount error posture.',
      validateArgs: (args) => args.length === 3,
      fn: (args) =>
        fluidTieredCacheFuseHealthVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@FlussArrowTabletIsrTieringLagVerdict',
      description:
        'Evaluates Apache Fluss 1.0 Arrow Log / RocksDB KV Tablet under-min-ISR count, remote log tiering lag, and lakehouse freshness lag posture.',
      validateArgs: (args) => args.length === 3,
      fn: (args) =>
        flussArrowTabletIsrTieringLagVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@OpencostFocusIdleReconciliationVerdict',
      description:
        'Evaluates CNCF OpenCost v1.114+ / FOCUS 1.x short-pod scrape resolution skew %, unisolated GPU idle bleed %, and cloud invoice drift % posture.',
      validateArgs: (args) => args.length === 3,
      fn: (args) =>
        opencostFocusIdleReconciliationVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@VictorialogsStreamCardinalityBloomCacheVerdict',
      description:
        'Evaluates VictoriaLogs v1.55+ LogsQL per-tenant _stream cardinality, bloom filter miss %, and disk retention cap utilization posture.',
      validateArgs: (args) => args.length === 3,
      fn: (args) =>
        victorialogsStreamCardinalityBloomCacheVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@FluidDatasetTieredStorePolicyVerdict',
      description:
        'Audits CNCF Fluid v1.0+ tieredstore hierarchy, /dev/shm OOM headroom, watermark bounds, and CSI FuseRecovery HostToContainer policy directives.',
      validateArgs: (args) => args.length === 1,
      fn: (args) => fluidDatasetTieredStorePolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@FlussLakehouseIsrTieringPolicyVerdict',
      description:
        'Audits Apache Fluss 1.0 min-in-sync-replicas quorum, writer acks, remote log tiering task interval, and RocksDB open-files cap directives.',
      validateArgs: (args) => args.length === 1,
      fn: (args) => flussLakehouseIsrTieringPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@OpencostFocusIdleAllocationPolicyVerdict',
      description:
        'Audits CNCF OpenCost v1.114+ scrape resolution, node-level GPU idle cost isolation (idleByNode), FOCUS reconciliation, and label cardinality directives.',
      validateArgs: (args) => args.length === 1,
      fn: (args) => opencostFocusIdleAllocationPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@BrysHubertStruyfRightMedcoupleTailWeightValue',
      description:
        'Computes Brys, Hubert & Struyf (2006, CSDA 50(1):73-99) 12.5%-global / 25%-upper-tail breakdown Right Medcouple (RMC in [-1, 1]) robust tail-weight estimator.',
      validateArgs: (args) => args.length >= 1 && args.length <= 3,
      fn: (args) =>
        brysHubertStruyfRightMedcoupleTailWeightValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
