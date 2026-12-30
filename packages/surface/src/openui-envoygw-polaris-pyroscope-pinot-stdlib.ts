/**
 * Horizon-82: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * CNCF Envoy Gateway BackendTrafficPolicy circuit-breaker & ext_proc stream verdicts,
 * Apache Polaris Iceberg REST vended STS & 409 OCC commit verdicts,
 * Grafana Pyroscope / OTel eBPF profiler overhead & symbolization verdicts,
 * Apache Pinot Real-Time Upsert primary-key heap & compaction lag verdicts,
 * Envoy Gateway / Apache Polaris / Pyroscope eBPF policy spec verdicts, and
 * F. Mosteller & J. W. Tukey (1977, Data Analysis and Regression, pp. 203-209) /
 * D. A. Lax (1985, JASA 80(391):736-741) / NIST Dataplot BIWSCALE / Astropy
 * 50%-breakdown-point, ~86%-Gaussian-efficiency Tukey Biweight Midvariance
 * (Midscale s_bi, default tuning constant c = 9.0 on raw MAD) robust scale
 * estimator (@TukeyBiweightMidvarianceScaleValue — 533 built-in extended stdlib functions!).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_BIWEIGHT_SERIES_LEN = 256;
const BIWEIGHT_SCALE_EPSILON = 1e-14;

export const TUKEY_BIWEIGHT_MIDVARIANCE_DEFAULT_C = 9.0;
export const TUKEY_BIWEIGHT_MIDVARIANCE_BREAKDOWN_POINT = 0.5;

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
    if (values.length >= MAX_BIWEIGHT_SERIES_LEN) break;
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

export function envoyGatewayCircuitBreakerExtprocVerdictOpenUI(
  pendingOverflowPctRaw: unknown,
  retryBudgetBurnPctRaw: unknown,
  extProcStreamP99MsRaw: unknown,
): string {
  const overflow = toFiniteNumber(pendingOverflowPctRaw, -1);
  const retryBurn = toFiniteNumber(retryBudgetBurnPctRaw, -1);
  const p99Ms = toFiniteNumber(extProcStreamP99MsRaw, -1);
  if (overflow < 0 || retryBurn < 0 || p99Ms < 0) {
    return 'INVALID-ENVOY-GATEWAY-TELEMETRY';
  }
  if (overflow >= 2 || retryBurn >= 5 || p99Ms >= 25) {
    return 'PENDING-OVERFLOW-SURGE-OR-BUFFERED-EXTPROC-STALL-RISK';
  }
  if (overflow >= 0.1 || retryBurn >= 0.5 || p99Ms >= 5) {
    return 'RETRY-BUDGET-CLIMB-OR-DUPLEX-EXTPROC-LATENCY-WATCH';
  }
  return 'CIRCUITBREAKER-BOUNDED-STREAMED-EXTPROC-HEALTHY';
}

export function polarisIcebergVendedCredentialCommitVerdictOpenUI(
  stsRemainingLeasePctRaw: unknown,
  commitConflict409PctRaw: unknown,
  cacheInvalidationQueueRaw: unknown,
): string {
  const lease = toFiniteNumber(stsRemainingLeasePctRaw, -1);
  const conflict = toFiniteNumber(commitConflict409PctRaw, -1);
  const queue = toFiniteNumber(cacheInvalidationQueueRaw, -1);
  if (lease < 0 || lease > 100 || conflict < 0 || queue < 0) {
    return 'INVALID-POLARIS-ICEBERG-TELEMETRY';
  }
  if (lease <= 10 || conflict >= 10 || queue > 50) {
    return 'STS-EXPIRY-IMMINENT-OR-409-COMMIT-STORM-RISK';
  }
  if (lease <= 30 || conflict >= 1 || queue > 0) {
    return 'STS-LEASE-DECAY-OR-MODERATE-409-RETRY-WATCH';
  }
  return 'VENDED-STS-FRESH-OCC-COMMIT-CLEAN-HEALTHY';
}

export function pyroscopeEbpfProfilerOverheadSymbolVerdictOpenUI(
  agentCpuOverheadPctRaw: unknown,
  ringbufDropPctRaw: unknown,
  unsymbolizedRatioPctRaw: unknown,
): string {
  const cpu = toFiniteNumber(agentCpuOverheadPctRaw, -1);
  const drop = toFiniteNumber(ringbufDropPctRaw, -1);
  const unsym = toFiniteNumber(unsymbolizedRatioPctRaw, -1);
  if (cpu < 0 || drop < 0 || unsym < 0) {
    return 'INVALID-PYROSCOPE-EBPF-TELEMETRY';
  }
  if (cpu >= 2.5 || drop >= 5 || unsym >= 15) {
    return 'RINGBUF-DROP-STORM-OR-SYMBOL-CACHE-MISS-RISK';
  }
  if (cpu >= 1.0 || drop >= 1.0 || unsym >= 2.0) {
    return 'ELEVATED-CPU-OR-UNSYMBOLIZED-JIT-MAPPING-WATCH';
  }
  return 'EBPF-PRIME-SAMPLING-LOW-OVERHEAD-SYMBOLIZED-HEALTHY';
}

export function apachePinotRealtimeUpsertCompactionVerdictOpenUI(
  upsertPkHeapPctRaw: unknown,
  realtimeIngestionDelayMsRaw: unknown,
  staleInvalidRecordsPctRaw: unknown,
): string {
  const heap = toFiniteNumber(upsertPkHeapPctRaw, -1);
  const delay = toFiniteNumber(realtimeIngestionDelayMsRaw, -1);
  const stale = toFiniteNumber(staleInvalidRecordsPctRaw, -1);
  if (heap < 0 || heap > 100 || delay < 0 || stale < 0) {
    return 'INVALID-APACHE-PINOT-UPSERT-TELEMETRY';
  }
  if (heap >= 85 || delay >= 300000 || stale >= 50) {
    return 'PK-HEAP-OOM-IMMINENT-OR-INGESTION-STALL-RISK';
  }
  if (heap >= 70 || delay >= 60000 || stale >= 20) {
    return 'PK-HEAP-CLIMB-OR-COMPACTION-BACKLOG-WATCH';
  }
  return 'UPSERT-PK-BOUNDED-LOW-DELAY-COMPACTED-HEALTHY';
}

export function envoyGatewayBackendTrafficSecurityPolicyVerdictOpenUI(
  rawSpec: unknown,
): string {
  const kv = parseSafeDirectives(rawSpec);
  if (!kv) return 'INVALID-POLICY-SPEC';
  const maxParallel = toFiniteNumber(kv['maxParallelRequests'], NaN);
  const retryBudget = toFiniteNumber(kv['retryBudgetPercent'], NaN);
  const jwksTtl = toFiniteNumber(kv['remoteJwksCacheDurationSec'], NaN);
  const bodyMode = kv['extProcBodyMode'] ?? '';
  const reject0Rtt = kv['rejectQuic0RttEarlyDataOnMutations'] ?? '';
  if (
    !Number.isInteger(maxParallel) ||
    !Number.isInteger(retryBudget) ||
    !Number.isInteger(jwksTtl) ||
    !['None', 'Streamed', 'FullDuplexStreamed', 'Buffered'].includes(bodyMode) ||
    (reject0Rtt !== 'true' && reject0Rtt !== 'false')
  ) {
    return 'INVALID-POLICY-SPEC';
  }
  if (
    maxParallel > 32768 ||
    bodyMode === 'Buffered' ||
    reject0Rtt === 'false' ||
    retryBudget > 35
  ) {
    return 'UNBOUNDED-CIRCUITBREAKER-BUFFERED-EXTPROC-OR-QUIC-0RTT-REPLAY-RISK';
  }
  if (
    retryBudget > 20 ||
    jwksTtl < 60 ||
    jwksTtl > 3600 ||
    bodyMode === 'FullDuplexStreamed'
  ) {
    return 'HIGH-RETRY-BUDGET-DUPLEX-EXTPROC-OR-JWKS-TTL-DRIFT-WATCH';
  }
  return 'ENVOY-GATEWAY-CIRCUITBREAKER-JWKS-STREAMED-0RTT-HARDENED';
}

export function polarisIcebergRestVendedCredentialPolicyVerdictOpenUI(
  rawSpec: unknown,
): string {
  const kv = parseSafeDirectives(rawSpec);
  if (!kv) return 'INVALID-POLICY-SPEC';
  const delegation = kv['accessDelegationMode'] ?? '';
  const durationSec = toFiniteNumber(kv['credentialDurationSec'], NaN);
  const unstructured = kv['allowUnstructuredTableLocation'] ?? '';
  const clientLoc = kv['allowClientSpecifiedTableLocation'] ?? '';
  const overlap = kv['allowTableLocationOverlap'] ?? '';
  if (
    !['vended-credentials', 'none', 'remote-signing'].includes(delegation) ||
    !Number.isInteger(durationSec) ||
    durationSec < 900 ||
    (unstructured !== 'true' && unstructured !== 'false') ||
    (clientLoc !== 'true' && clientLoc !== 'false') ||
    (overlap !== 'true' && overlap !== 'false')
  ) {
    return 'INVALID-POLICY-SPEC';
  }
  if (
    unstructured === 'true' ||
    overlap === 'true' ||
    delegation === 'remote-signing' ||
    durationSec > 14400
  ) {
    return 'CVE2026-42812-UNSTRUCTURED-OVERLAP-OR-REMOTE-SIGNING-RISK';
  }
  if (clientLoc === 'true' || durationSec > 1800 || delegation === 'none') {
    return 'CLIENT-LOCATION-LONG-STS-LEASE-OR-NO-DELEGATION-WATCH';
  }
  return 'POLARIS-ICEBERG-VENDED-STS-STRUCTURED-LOCATION-HARDENED';
}

export function pyroscopeEbpfContinuousProfilingPolicyVerdictOpenUI(
  rawSpec: unknown,
): string {
  const kv = parseSafeDirectives(rawSpec);
  if (!kv) return 'INVALID-POLICY-SPEC';
  const hz = toFiniteNumber(kv['sampleRateHz'], NaN);
  const pid = kv['enablePidLabel'] ?? '';
  const maxSeries = toFiniteNumber(kv['maxGlobalSeriesPerTenant'], NaN);
  const retention = toFiniteNumber(kv['retentionDays'], NaN);
  const leastCaps = kv['useLeastPrivilegeBpfCaps'] ?? '';
  if (
    !Number.isInteger(hz) ||
    hz < 7 ||
    hz > 250 ||
    !Number.isInteger(maxSeries) ||
    maxSeries < 0 ||
    !Number.isInteger(retention) ||
    retention < 0 ||
    (pid !== 'true' && pid !== 'false') ||
    (leastCaps !== 'true' && leastCaps !== 'false')
  ) {
    return 'INVALID-POLICY-SPEC';
  }
  if (
    pid === 'true' ||
    leastCaps === 'false' ||
    maxSeries === 0 ||
    maxSeries > 50000 ||
    retention === 0 ||
    hz >= 100
  ) {
    return 'PID-LABEL-BLOWUP-PRIVILEGED-OR-UNBOUNDED-SERIES-RISK';
  }
  if (hz > 49 || hz % 5 === 0 || maxSeries > 20000 || retention > 90) {
    return 'ELEVATED-HZ-TIMER-LOCKSTEP-OR-WIDE-SERIES-RETENTION-WATCH';
  }
  return 'PYROSCOPE-EBPF-PRIME19HZ-BOUNDED-CAPS-HARDENED';
}

/**
 * Tukey Biweight Midvariance / Midscale s_bi (Mosteller & Tukey 1977; Lax 1985 JASA;
 * NIST Dataplot BIWSCALE; Astropy biweight_scale):
 *   M   = median(x)
 *   MAD = median(|x_i - M|)  (raw unscaled MAD)
 *   u_i = (x_i - M) / (c * MAD), default c = 9.0
 *   s_bi = sqrt(n) * sqrt(sum_{|u_i| < 1} (x_i - M)^2 * (1 - u_i^2)^4)
 *          / |sum_{|u_i| < 1} (1 - u_i^2) * (1 - 5 * u_i^2)|
 * Achieves a 50% breakdown point and ~86.2% asymptotic Gaussian efficiency.
 */
export function tukeyBiweightMidvarianceScaleValueOpenUI(
  rowsRaw: unknown,
  fieldOrTuningRaw?: unknown,
  tuningOrPrecisionRaw?: unknown,
  precisionRaw?: unknown,
): number {
  const hasFieldName =
    typeof fieldOrTuningRaw === 'string' &&
    fieldOrTuningRaw.trim().length > 0 &&
    Number.isNaN(Number(fieldOrTuningRaw));

  const values = extractBoundedScalarSeries(
    rowsRaw,
    hasFieldName ? fieldOrTuningRaw : undefined,
  );
  const n = values.length;
  if (n < 2) return 0;

  const cRaw = hasFieldName ? tuningOrPrecisionRaw : fieldOrTuningRaw;
  const precArg = hasFieldName ? precisionRaw : tuningOrPrecisionRaw;

  const cCandidate =
    cRaw === undefined || cRaw === null || cRaw === ''
      ? TUKEY_BIWEIGHT_MIDVARIANCE_DEFAULT_C
      : toFiniteNumber(cRaw, TUKEY_BIWEIGHT_MIDVARIANCE_DEFAULT_C);
  const c = Math.min(36, Math.max(1.5, cCandidate));

  const precCandidate =
    precArg === undefined || precArg === null || precArg === ''
      ? 4
      : Math.trunc(toFiniteNumber(precArg, 4));
  const precInt = Math.min(8, Math.max(0, precCandidate));

  const sorted = [...values].sort((a, b) => a - b);
  const med = computeSortedMedian(sorted);

  const absDevs = values.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
  const mad = computeSortedMedian(absDevs);
  const scaleDenom = c * mad;
  if (mad <= BIWEIGHT_SCALE_EPSILON || scaleDenom <= BIWEIGHT_SCALE_EPSILON) {
    return 0;
  }

  let numSum = 0;
  let denSum = 0;
  for (let i = 0; i < n; i += 1) {
    const diff = (values[i] ?? 0) - med;
    const u = diff / scaleDenom;
    if (Math.abs(u) >= 1) continue;
    const u2 = u * u;
    const oneMinusU2 = 1 - u2;
    const oneMinusU2Pow2 = oneMinusU2 * oneMinusU2;
    numSum += diff * diff * (oneMinusU2Pow2 * oneMinusU2Pow2);
    denSum += oneMinusU2 * (1 - 5 * u2);
  }

  const absDen = Math.abs(denSum);
  if (numSum <= 0 || absDen <= BIWEIGHT_SCALE_EPSILON) {
    return 0;
  }

  const sBi = (Math.sqrt(n) * Math.sqrt(numSum)) / absDen;
  if (!Number.isFinite(sBi)) return 0;
  const factor = 10 ** precInt;
  const rounded = Math.round(sBi * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export const BUILTIN_ENVOYGW_POLARIS_PYROSCOPE_PINOT_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@EnvoyGatewayCircuitBreakerExtprocVerdict',
      description:
        'Classify Envoy Gateway BackendTrafficPolicy pending overflow %, retry budget burn %, and ext_proc stream P99 latency ms.',
      fn: (args) =>
        envoyGatewayCircuitBreakerExtprocVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@PolarisIcebergVendedCredentialCommitVerdict',
      description:
        'Classify Apache Polaris Iceberg REST vended STS remaining lease %, 409 OCC commit conflict rate %, and cache invalidation queue depth.',
      fn: (args) =>
        polarisIcebergVendedCredentialCommitVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@PyroscopeEbpfProfilerOverheadSymbolVerdict',
      description:
        'Classify Grafana Pyroscope / OTel eBPF profiler CPU overhead %, perf ring-buffer drop %, and unsymbolized mapping ratio %.',
      fn: (args) =>
        pyroscopeEbpfProfilerOverheadSymbolVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ApachePinotRealtimeUpsertCompactionVerdict',
      description:
        'Classify Apache Pinot Real-Time Upsert primary-key metadata heap usage %, ingestion delay ms, and stale invalid records ratio %.',
      fn: (args) =>
        apachePinotRealtimeUpsertCompactionVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@EnvoyGatewayBackendTrafficSecurityPolicyVerdict',
      description:
        'Evaluate a CNCF Envoy Gateway BackendTrafficPolicy & SecurityPolicy maxParallelRequests, retry budget, JWKS TTL, ext_proc body mode, and QUIC 0-RTT spec.',
      fn: (args) => envoyGatewayBackendTrafficSecurityPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@PolarisIcebergRestVendedCredentialPolicyVerdict',
      description:
        'Evaluate an Apache Polaris Iceberg REST vended-credential STS duration, CVE-2026-42812 unstructured table location guard, overlap guard, and remote-signing spec.',
      fn: (args) => polarisIcebergRestVendedCredentialPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@PyroscopeEbpfContinuousProfilingPolicyVerdict',
      description:
        'Evaluate a Grafana Pyroscope eBPF continuous profiling prime Hz rate, PID label cardinality guard, tenant series cap, retention, and CAP_BPF spec.',
      fn: (args) => pyroscopeEbpfContinuousProfilingPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@TukeyBiweightMidvarianceScaleValue',
      description:
        'Compute Mosteller & Tukey (1977) / Lax (1985 JASA) / NIST BIWSCALE 50%-breakdown-point, ~86%-Gaussian-efficiency Tukey Biweight Midscale (s_bi, default c = 9.0) over a bounded series.',
      fn: (args) =>
        tukeyBiweightMidvarianceScaleValueOpenUI(
          args[0],
          args[1],
          args[2],
          args[3],
        ),
    }),
  ];
