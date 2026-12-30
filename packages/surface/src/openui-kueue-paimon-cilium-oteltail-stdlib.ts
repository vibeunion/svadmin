/**
 * Horizon-83: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * CNCF Kueue MultiKueue Incremental dispatcher & TAS failed-node hot-swap verdicts,
 * Apache Paimon Merge-on-Write Deletion Vector LSM runs & lookup cache verdicts,
 * Cilium WireGuard bidirectional strictMode & L7 DNS proxy latency verdicts,
 * OpenTelemetry Collector tail_sampling trace buffer & TraceID routing verdicts,
 * Kueue MultiKueue / Apache Paimon DV / Cilium WireGuard policy spec verdicts, and
 * T. C. Beers, K. Flynn & K. Gebhardt (1990, Astronomical Journal 100:32-46) /
 * NIST Dataplot BIWLOC / Astropy v8.0.3 `astropy.stats.biweight_location`
 * 50%-breakdown-point, ~98%-Gaussian-efficiency Tukey Biweight Location
 * (zeta_biloc, default tuning constant c = 6.0 on raw MAD) robust central-tendency
 * M-estimator (@TukeyBiweightLocationValue — 541 built-in extended stdlib functions!).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_BIWEIGHT_LOCATION_SERIES_LEN = 256;
const BIWEIGHT_LOCATION_EPSILON = 1e-14;

export const TUKEY_BIWEIGHT_LOCATION_DEFAULT_C = 6.0;
export const TUKEY_BIWEIGHT_LOCATION_BREAKDOWN_POINT = 0.5;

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
    if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(k) || !v) return null;
    map[k] = v;
  }
  return map;
}

function computeSortedMedian(sorted: readonly number[]): number {
  const len = sorted.length;
  if (len === 0) return 0;
  const mid = Math.floor(len / 2);
  if (len % 2 === 1) {
    return sorted[mid] ?? 0;
  }
  const left = sorted[mid - 1] ?? 0;
  const right = sorted[mid] ?? 0;
  return (left + right) / 2;
}

function extractBoundedScalarSeries(
  rows: unknown,
  fieldRaw?: unknown,
): number[] {
  if (!Array.isArray(rows)) return [];
  const field =
    typeof fieldRaw === 'string' && fieldRaw.trim().length > 0
      ? fieldRaw.trim()
      : null;
  if (field && FORBIDDEN_PROPS.has(field)) return [];

  const values: number[] = [];
  for (const item of rows) {
    if (values.length >= MAX_BIWEIGHT_LOCATION_SERIES_LEN) break;
    if (field === null) {
      const num = typeof item === 'number' ? item : Number(item);
      if (Number.isFinite(num)) values.push(num);
    } else if (
      item &&
      typeof item === 'object' &&
      Object.prototype.hasOwnProperty.call(item, field)
    ) {
      const rawVal = (item as Record<string, unknown>)[field];
      const num = typeof rawVal === 'number' ? rawVal : Number(rawVal);
      if (Number.isFinite(num)) values.push(num);
    }
  }
  return values;
}

export function kueueMultikueueTasDispatcherVerdictOpenUI(
  dispatchSyncLagMsRaw: unknown,
  quotaOversubscriptionPctRaw: unknown,
  tasPendingReplacementPodsRaw: unknown,
): string {
  const lag = toFiniteNumber(dispatchSyncLagMsRaw, -1);
  const quotaPct = toFiniteNumber(quotaOversubscriptionPctRaw, -1);
  const tasPods = toFiniteNumber(tasPendingReplacementPodsRaw, -1);
  if (lag < 0 || quotaPct < 50 || tasPods < 0) {
    return 'INVALID-KUEUE-MULTIKUEUE-TELEMETRY';
  }
  if (lag >= 15000 || quotaPct >= 150 || tasPods >= 8) {
    return 'WORKER-DISCONNECT-OR-TAS-RECOVERY-DEADLOCK-RISK';
  }
  if (lag >= 3000 || quotaPct > 110 || tasPods >= 2) {
    return 'DISPATCH-STEP-DELAY-OR-QUOTA-SKEW-WATCH';
  }
  return 'MULTIKUEUE-INCREMENTAL-TAS-HOTSWAP-HEALTHY';
}

export function paimonDeletionVectorLookupCacheVerdictOpenUI(
  activeSortedRunCountRaw: unknown,
  dvBitmapRatioPctRaw: unknown,
  lookupDiskUsagePctRaw: unknown,
): string {
  const runs = toFiniteNumber(activeSortedRunCountRaw, -1);
  const dvPct = toFiniteNumber(dvBitmapRatioPctRaw, -1);
  const diskPct = toFiniteNumber(lookupDiskUsagePctRaw, -1);
  if (runs < 1 || dvPct < 0 || diskPct < 0 || diskPct > 100) {
    return 'INVALID-PAIMON-DV-TELEMETRY';
  }
  if (runs >= 10 || dvPct >= 35 || diskPct >= 85) {
    return 'STOP-TRIGGER-STALL-OR-LOOKUP-DISK-EXHAUSTION-RISK';
  }
  if (runs >= 6 || dvPct >= 15 || diskPct >= 65) {
    return 'SORTED-RUN-CLIMB-OR-LOOKUP-DISK-SPILL-WATCH';
  }
  return 'DV-MOW-BOUNDED-LSM-LOOKUP-CACHE-HEALTHY';
}

export function ciliumWireguardStrictModeDnsProxyVerdictOpenUI(
  unencryptedStrictDropCountRaw: unknown,
  dnsProxyP99MsRaw: unknown,
  fqdnZombieCachePctRaw: unknown,
): string {
  const drops = toFiniteNumber(unencryptedStrictDropCountRaw, -1);
  const dnsMs = toFiniteNumber(dnsProxyP99MsRaw, -1);
  const fqdnPct = toFiniteNumber(fqdnZombieCachePctRaw, -1);
  if (drops < 0 || dnsMs < 0 || fqdnPct < 0 || fqdnPct > 100) {
    return 'INVALID-CILIUM-WIREGUARD-TELEMETRY';
  }
  if (drops >= 25 || dnsMs >= 250 || fqdnPct >= 85) {
    return 'UNENCRYPTED-FALLBACK-OR-DNS-PROXY-TIMEOUT-RISK';
  }
  if (drops > 0 || dnsMs >= 80 || fqdnPct >= 60) {
    return 'EGRESS-ONLY-STRICT-OR-DNS-PROXY-DELAY-WATCH';
  }
  return 'WIREGUARD-STRICT-BIDIRECTIONAL-DNS-FAST-HEALTHY';
}

export function otelTailSamplingTraceIdRoutingVerdictOpenUI(
  traceBufferOccupancyPctRaw: unknown,
  orphanSpanRatePctRaw: unknown,
  memoryLimiterHeapPctRaw: unknown,
): string {
  const bufPct = toFiniteNumber(traceBufferOccupancyPctRaw, -1);
  const orphanPct = toFiniteNumber(orphanSpanRatePctRaw, -1);
  const heapPct = toFiniteNumber(memoryLimiterHeapPctRaw, -1);
  if (
    bufPct < 0 ||
    bufPct > 100 ||
    orphanPct < 0 ||
    heapPct < 0 ||
    heapPct > 100
  ) {
    return 'INVALID-OTEL-TAIL-SAMPLING-TELEMETRY';
  }
  if (bufPct >= 90 || orphanPct >= 2.0 || heapPct >= 85) {
    return 'SPLIT-BRAIN-SPAN-EVICTION-OR-OOM-REFUSAL-RISK';
  }
  if (bufPct >= 75 || orphanPct >= 0.3 || heapPct >= 75) {
    return 'TRACE-CACHE-OCCUPANCY-OR-SOFT-LIMIT-WATCH';
  }
  return 'TRACEID-ROUTED-BOUNDED-BUFFER-MEMORY-HEALTHY';
}

export function kueueMultiKueueTopologyAwarePolicyVerdictOpenUI(
  rawSpec: unknown,
): string {
  const kv = parseSafeDirectives(rawSpec);
  if (!kv) return 'INVALID-POLICY-SPEC';
  const dispatcher = kv['dispatcherMode'] ?? '';
  const stepSize = toFiniteNumber(kv['incrementalStepSize'], NaN);
  const locType = kv['kubeConfigLocationType'] ?? '';
  const pathVal = kv['kubeConfigPathValidation'] ?? '';
  const quotaRatio = toFiniteNumber(kv['managerWorkerQuotaParityRatio'], NaN);
  const tasSwap = kv['tasFailedNodeReplacementEnabled'] ?? '';
  const recoverySec = toFiniteNumber(kv['recoveryTimeoutSec'], NaN);
  const rbac = kv['cve202610840RbacHardened'] ?? '';
  if (
    !['Incremental', 'AllAtOnce'].includes(dispatcher) ||
    !Number.isInteger(stepSize) ||
    stepSize < 1 ||
    stepSize > 16 ||
    !['Secret', 'ClusterProfile', 'Path'].includes(locType) ||
    !Number.isFinite(quotaRatio) ||
    quotaRatio < 0.5 ||
    quotaRatio > 3.0 ||
    !Number.isInteger(recoverySec) ||
    recoverySec < 0 ||
    !['true', 'false'].includes(pathVal) ||
    !['true', 'false'].includes(tasSwap) ||
    !['true', 'false'].includes(rbac)
  ) {
    return 'INVALID-POLICY-SPEC';
  }
  if (
    (locType === 'Path' && pathVal === 'false') ||
    (tasSwap === 'true' && recoverySec === 0) ||
    rbac === 'false' ||
    quotaRatio > 1.5
  ) {
    return 'UNVALIDATED-KUBECONFIG-PATH-TAS-DEADLOCK-OR-CVE2026-10840-RISK';
  }
  if (
    dispatcher === 'AllAtOnce' ||
    stepSize > 5 ||
    quotaRatio > 1.1 ||
    recoverySec > 600 ||
    locType === 'Path' ||
    tasSwap === 'false'
  ) {
    return 'ALL-AT-ONCE-QUOTA-OVERSUBSCRIPTION-OR-RECOVERY-TIMEOUT-WATCH';
  }
  return 'MULTIKUEUE-INCREMENTAL-SECRET-TAS-RBAC-HARDENED';
}

export function paimonDeletionVectorLookupChangelogPolicyVerdictOpenUI(
  rawSpec: unknown,
): string {
  const kv = parseSafeDirectives(rawSpec);
  if (!kv) return 'INVALID-POLICY-SPEC';
  const dv = kv['deletionVectorsEnabled'] ?? '';
  const changelog = kv['changelogProducer'] ?? '';
  const fullDelta = toFiniteNumber(kv['fullCompactionDeltaCommits'], NaN);
  const compTrig = toFiniteNumber(kv['numSortedRunCompactionTrigger'], NaN);
  const stopTrig = toFiniteNumber(kv['numSortedRunStopTrigger'], NaN);
  const memMb = toFiniteNumber(kv['lookupCacheMaxMemoryMb'], NaN);
  const diskBounded = kv['lookupCacheDiskBounded'] ?? '';
  if (
    !['true', 'false'].includes(dv) ||
    !['none', 'input', 'lookup', 'full-compaction'].includes(changelog) ||
    !Number.isInteger(fullDelta) ||
    fullDelta < 0 ||
    !Number.isInteger(compTrig) ||
    compTrig < 2 ||
    !Number.isInteger(stopTrig) ||
    !Number.isInteger(memMb) ||
    !['true', 'false'].includes(diskBounded)
  ) {
    return 'INVALID-POLICY-SPEC';
  }
  if (
    stopTrig >= 2147483647 ||
    stopTrig <= compTrig ||
    diskBounded === 'false' ||
    (changelog === 'lookup' && fullDelta > 0)
  ) {
    return 'UNBOUNDED-STOP-TRIGGER-INFINITE-LOOKUP-DISK-OR-CHANGELOG-CONFLICT-RISK';
  }
  if (dv === 'false' || stopTrig > 16 || stopTrig < compTrig + 2 || memMb > 2048) {
    return 'ELEVATED-SORTED-RUN-STOP-TRIGGER-OR-MOR-LATENCY-WATCH';
  }
  return 'PAIMON-DV-LOOKUP-BOUNDED-LSM-COMPACTION-HARDENED';
}

export function ciliumWireguardStrictModeDnsProxyPolicyVerdictOpenUI(
  rawSpec: unknown,
): string {
  const kv = parseSafeDirectives(rawSpec);
  if (!kv) return 'INVALID-POLICY-SPEC';
  const enc = kv['encryptionType'] ?? '';
  const egress = kv['strictModeEgressEnabled'] ?? '';
  const ingress = kv['strictModeIngressEnabled'] ?? '';
  const remoteNode = kv['allowRemoteNodeIdentities'] ?? '';
  const dnsDelay = toFiniteNumber(kv['dnsProxyResponseMaxDelayMs'], NaN);
  const wildcard = kv['wildcardToFqdnsWithoutWorldRule'] ?? '';
  const envoySock = kv['envoyAdminSocket0660Hardened'] ?? '';
  if (
    !['wireguard', 'ipsec', 'none'].includes(enc) ||
    !Number.isInteger(dnsDelay) ||
    dnsDelay < 10 ||
    dnsDelay > 10000 ||
    !['true', 'false'].includes(egress) ||
    !['true', 'false'].includes(ingress) ||
    !['true', 'false'].includes(remoteNode) ||
    !['true', 'false'].includes(wildcard) ||
    !['true', 'false'].includes(envoySock)
  ) {
    return 'INVALID-POLICY-SPEC';
  }
  if (
    enc === 'none' ||
    egress === 'false' ||
    remoteNode === 'false' ||
    dnsDelay > 1500 ||
    wildcard === 'true' ||
    envoySock === 'false'
  ) {
    return 'UNENCRYPTED-LEAK-DNS-PROXY-10S-STALL-OR-CVE2026-49445-RISK';
  }
  if (enc === 'ipsec' || ingress === 'false' || dnsDelay > 250) {
    return 'EGRESS-ONLY-STRICT-MODE-IPSEC-OR-ELEVATED-DNS-DELAY-WATCH';
  }
  return 'WIREGUARD-BIDIRECTIONAL-STRICT-DNS-ENVOY-SOCKET-HARDENED';
}

/**
 * Beers, Flynn & Gebhardt (1990, AJ 100:32) / NIST BIWLOC / Astropy v8.0.3
 * `biweight_location`:
 *   zeta_biloc = M + sum_{|u_i| < 1} (x_i - M)(1 - u_i^2)^2 / sum_{|u_i| < 1} (1 - u_i^2)^2
 * where M = median(x), u_i = (x_i - M) / (c * MAD), default c = 6.0.
 * When MAD <= 1e-14 (zero dispersion / >50% identical values), returns M directly.
 */
export function tukeyBiweightLocationValueOpenUI(
  rowsRaw: unknown,
  fieldOrTuningRaw?: unknown,
  tuningOrPrecisionRaw?: unknown,
  precisionRaw?: unknown,
): number {
  const hasFieldName =
    typeof fieldOrTuningRaw === 'string' &&
    fieldOrTuningRaw.trim().length > 0 &&
    Number.isNaN(Number(fieldOrTuningRaw));

  const values = hasFieldName
    ? extractBoundedScalarSeries(rowsRaw, fieldOrTuningRaw)
    : extractBoundedScalarSeries(rowsRaw);

  const n = values.length;
  if (n === 0) return 0;

  const cRaw = hasFieldName ? tuningOrPrecisionRaw : fieldOrTuningRaw;
  const precArg = hasFieldName ? precisionRaw : tuningOrPrecisionRaw;

  const cCandidate =
    cRaw === undefined || cRaw === null || cRaw === ''
      ? TUKEY_BIWEIGHT_LOCATION_DEFAULT_C
      : toFiniteNumber(cRaw, TUKEY_BIWEIGHT_LOCATION_DEFAULT_C);
  const c = Math.min(24, Math.max(1.5, cCandidate));

  const precCandidate =
    precArg === undefined || precArg === null || precArg === ''
      ? 4
      : Math.trunc(toFiniteNumber(precArg, 4));
  const precInt = Math.min(8, Math.max(0, precCandidate));
  const factor = 10 ** precInt;

  const sorted = [...values].sort((a, b) => a - b);
  const med = computeSortedMedian(sorted);

  if (n === 1) {
    const roundedSingle = Math.round(med * factor) / factor;
    return Object.is(roundedSingle, -0) ? 0 : roundedSingle;
  }

  const absDevs = values.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
  const mad = computeSortedMedian(absDevs);
  const scaleDenom = c * mad;
  if (mad <= BIWEIGHT_LOCATION_EPSILON || scaleDenom <= BIWEIGHT_LOCATION_EPSILON) {
    const roundedMed = Math.round(med * factor) / factor;
    return Object.is(roundedMed, -0) ? 0 : roundedMed;
  }

  let numSum = 0;
  let denSum = 0;
  for (let i = 0; i < n; i += 1) {
    const diff = (values[i] ?? 0) - med;
    const u = diff / scaleDenom;
    if (Math.abs(u) >= 1) continue;
    const oneMinusU2 = 1 - u * u;
    const weight = oneMinusU2 * oneMinusU2;
    numSum += diff * weight;
    denSum += weight;
  }

  const biLoc =
    denSum <= BIWEIGHT_LOCATION_EPSILON ? med : med + numSum / denSum;
  if (!Number.isFinite(biLoc)) return 0;
  const rounded = Math.round(biLoc * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export const BUILTIN_KUEUE_PAIMON_CILIUM_OTELTAIL_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@KueueMultikueueTasDispatcherVerdict',
      description:
        'Classify CNCF Kueue MultiKueue Incremental dispatcher sync lag ms, manager/worker quota oversubscription %, and TAS failed-node pending replacement pods.',
      fn: (args) =>
        kueueMultikueueTasDispatcherVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@PaimonDeletionVectorLookupCacheVerdict',
      description:
        'Classify Apache Paimon Merge-on-Write Deletion Vector active LSM sorted runs, DV bitmap cardinality %, and RocksDB lookup local disk usage %.',
      fn: (args) =>
        paimonDeletionVectorLookupCacheVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CiliumWireguardStrictModeDnsProxyVerdict',
      description:
        'Classify Cilium WireGuard bidirectional strictMode unencrypted drop counter, L7 DNS proxy P99 latency ms, and FQDN zombie cache utilization %.',
      fn: (args) =>
        ciliumWireguardStrictModeDnsProxyVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@OtelTailSamplingTraceIdRoutingVerdict',
      description:
        'Classify OpenTelemetry Collector tail_sampling trace buffer occupancy %, orphan/dropped span rate %, and memory_limiter heap usage %.',
      fn: (args) =>
        otelTailSamplingTraceIdRoutingVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@KueueMultiKueueTopologyAwarePolicyVerdict',
      description:
        'Evaluate a CNCF Kueue MultiKueue Incremental dispatcher, Secret/Path kubeConfig validation, manager/worker quota parity, TAS recovery timeout, and CVE-2026-10840 RBAC spec.',
      fn: (args) => kueueMultiKueueTopologyAwarePolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@PaimonDeletionVectorLookupChangelogPolicyVerdict',
      description:
        'Evaluate an Apache Paimon Deletion Vector MOW, bounded LSM sorted-run stop-trigger, bounded RocksDB lookup disk cache, and lookup/full-compaction compatibility spec.',
      fn: (args) => paimonDeletionVectorLookupChangelogPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@CiliumWireguardStrictModeDnsProxyPolicyVerdict',
      description:
        'Evaluate a Cilium WireGuard bidirectional strictMode, remote-node identity, L7 DNS proxy max response delay, wildcard toFQDNs guard, and CVE-2026-49445 0660 Envoy socket spec.',
      fn: (args) => ciliumWireguardStrictModeDnsProxyPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@TukeyBiweightLocationValue',
      description:
        'Compute Beers, Flynn & Gebhardt (1990 AJ) / NIST BIWLOC / Astropy v8.0.3 50%-breakdown-point, ~98%-Gaussian-efficiency Tukey Biweight Location (zeta_biloc, default c = 6.0) over a bounded series.',
      fn: (args) =>
        tukeyBiweightLocationValueOpenUI(args[0], args[1], args[2], args[3]),
    }),
  ];
