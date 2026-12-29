/**
 * Horizon-74: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * VictoriaMetrics vmstorage churn & indexdb verdicts, LiteLLM proxy router cooldown
 * & spend verdicts, SpiceDB dispatch cache & quantization verdicts, Apache Paimon
 * LSM changelog compaction verdicts, VictoriaMetrics retention policy verdicts,
 * LiteLLM fallback budget policy verdicts, SpiceDB caveat quantization policy verdicts,
 * and Maritz & Jarrett (1978, Biometrika, 65(1), 53-58) exact Beta-weighted
 * distribution-free order-statistic standard error of the sample median.
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_MJ_SERIES_LEN = 256;
const LANCZOS_COEFFS = [
  676.5203681218851,
  -1259.1392167224028,
  771.3234287776531,
  -176.6150291621406,
  12.507343278686905,
  -0.13857109526572012,
  9.984369578019572e-6,
  1.5056327351493116e-7,
] as const;

function toFiniteNumber(raw: unknown, fallback = 0): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function extractBoundedNumericSeries(rows: unknown, fieldRaw?: unknown): number[] {
  if (!Array.isArray(rows)) return [];
  const field =
    typeof fieldRaw === 'string' && fieldRaw.trim().length > 0
      ? fieldRaw.trim()
      : null;
  if (field && FORBIDDEN_PROPS.has(field)) return [];

  const out: number[] = [];
  for (const item of rows) {
    if (out.length >= MAX_MJ_SERIES_LEN) break;
    if (field) {
      if (
        item &&
        typeof item === 'object' &&
        Object.prototype.hasOwnProperty.call(item, field)
      ) {
        const val = (item as Record<string, unknown>)[field];
        const num = typeof val === 'number' ? val : Number(val);
        if (Number.isFinite(num)) out.push(num);
      }
    } else {
      const num = typeof item === 'number' ? item : Number(item);
      if (Number.isFinite(num)) out.push(num);
    }
  }
  return out;
}

function parseKvPolicy(raw: unknown): Record<string, string> | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || /[\r\n]/u.test(trimmed) || trimmed.length > 2048) return null;
  const lower = trimmed.toLowerCase();
  for (const bad of FORBIDDEN_PROPS) {
    if (lower.includes(bad)) return null;
  }
  const kv: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const part of trimmed
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return null;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (!key || !val || FORBIDDEN_PROPS.has(key)) return null;
    kv[key] = val;
  }
  return kv;
}

function logGamma(z: number): number {
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const x = z - 1;
  let acc = 0.9999999999998099;
  for (let i = 0; i < LANCZOS_COEFFS.length; i += 1) {
    acc += (LANCZOS_COEFFS[i] ?? 0) / (x + i + 1);
  }
  const t = x + LANCZOS_COEFFS.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(acc);
}

function betaContinuedFraction(x: number, a: number, b: number): number {
  const maxIter = 160;
  const eps = 3e-12;
  const fpMin = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < fpMin) d = fpMin;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= maxIter; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < eps) break;
  }
  return h;
}

function regularizedIncompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const lnBeta = logGamma(a) + logGamma(b) - logGamma(a + b);
  const bt = Math.exp(a * Math.log(x) + b * Math.log(1 - x) - lnBeta);
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betaContinuedFraction(x, a, b)) / a;
  }
  return 1 - (bt * betaContinuedFraction(1 - x, b, a)) / b;
}

export function victoriametricsChurnIndexdbVerdictOpenUI(
  dailySeriesChurnPctRaw: unknown,
  indexdbCacheMissPctRaw: unknown = 0,
  slowInsertsPerMinRaw: unknown = 0,
):
  | 'HIGH-CARDINALITY-OOM-OR-SLOW-INSERT-RISK'
  | 'ELEVATED-CHURN-OR-INDEXDB-MISS-WATCH'
  | 'VICTORIAMETRICS-VMSTORAGE-FAST' {
  const churn = Math.max(0, Math.min(100, toFiniteNumber(dailySeriesChurnPctRaw, 0)));
  const miss = Math.max(0, Math.min(100, toFiniteNumber(indexdbCacheMissPctRaw, 0)));
  const slow = Math.max(0, Math.trunc(toFiniteNumber(slowInsertsPerMinRaw, 0)));
  if (churn >= 45 || miss >= 35 || slow >= 120) {
    return 'HIGH-CARDINALITY-OOM-OR-SLOW-INSERT-RISK';
  }
  if (churn >= 18 || miss >= 12 || slow >= 25) {
    return 'ELEVATED-CHURN-OR-INDEXDB-MISS-WATCH';
  }
  return 'VICTORIAMETRICS-VMSTORAGE-FAST';
}

export function litellmRouterCooldownSpendVerdictOpenUI(
  dailySpendBurnPctRaw: unknown,
  cooldownDeploymentsCountRaw: unknown = 0,
  fallbackLatencyP99MsRaw: unknown = 0,
):
  | 'BUDGET-EXHAUSTION-OR-COOLDOWN-CASCADE-RISK'
  | 'BUDGET-BURN-OR-PARTIAL-COOLDOWN-WATCH'
  | 'LITELLM-ROUTER-SPEND-HEALTHY' {
  const burn = Math.max(0, Math.min(200, toFiniteNumber(dailySpendBurnPctRaw, 0)));
  const cooled = Math.max(0, Math.trunc(toFiniteNumber(cooldownDeploymentsCountRaw, 0)));
  const p99 = Math.max(0, toFiniteNumber(fallbackLatencyP99MsRaw, 0));
  if (burn >= 90 || cooled >= 3 || p99 >= 8000) {
    return 'BUDGET-EXHAUSTION-OR-COOLDOWN-CASCADE-RISK';
  }
  if (burn >= 70 || cooled >= 1 || p99 >= 3000) {
    return 'BUDGET-BURN-OR-PARTIAL-COOLDOWN-WATCH';
  }
  return 'LITELLM-ROUTER-SPEND-HEALTHY';
}

export function spicedbDispatchQuantizationVerdictOpenUI(
  dispatchCacheHitPctRaw: unknown,
  quantizationStalenessMsRaw: unknown = 0,
  caveatEvalLatencyP99MsRaw: unknown = 0,
):
  | 'DISPATCH-STORM-OR-NEW-ENEMY-STALENESS-RISK'
  | 'CACHE-MISS-OR-QUANTIZATION-WINDOW-WATCH'
  | 'SPICEDB-DISPATCH-ZEDTOKEN-FAST' {
  const hit = Math.max(0, Math.min(100, toFiniteNumber(dispatchCacheHitPctRaw, 100)));
  const staleMs = Math.max(0, toFiniteNumber(quantizationStalenessMsRaw, 0));
  const caveatMs = Math.max(0, toFiniteNumber(caveatEvalLatencyP99MsRaw, 0));
  if (hit < 55 || staleMs >= 30000 || caveatMs >= 150) {
    return 'DISPATCH-STORM-OR-NEW-ENEMY-STALENESS-RISK';
  }
  if (hit < 82 || staleMs >= 10000 || caveatMs >= 35) {
    return 'CACHE-MISS-OR-QUANTIZATION-WINDOW-WATCH';
  }
  return 'SPICEDB-DISPATCH-ZEDTOKEN-FAST';
}

export function paimonChangelogCompactionVerdictOpenUI(
  lsmSortedRunsCountRaw: unknown,
  changelogProducerLagSecRaw: unknown = 0,
  smallManifestFilesPctRaw: unknown = 0,
):
  | 'WRITE-STALL-BACKPRESSURE-OR-MANIFEST-BLOAT-RISK'
  | 'SORTED-RUN-GROWTH-OR-CHANGELOG-LAG-WATCH'
  | 'PAIMON-LSM-CHANGELOG-FRESH' {
  const runs = Math.max(0, Math.trunc(toFiniteNumber(lsmSortedRunsCountRaw, 0)));
  const lagSec = Math.max(0, toFiniteNumber(changelogProducerLagSecRaw, 0));
  const smallManifest = Math.max(0, Math.min(100, toFiniteNumber(smallManifestFilesPctRaw, 0)));
  if (runs >= 12 || lagSec >= 180 || smallManifest >= 45) {
    return 'WRITE-STALL-BACKPRESSURE-OR-MANIFEST-BLOAT-RISK';
  }
  if (runs >= 6 || lagSec >= 45 || smallManifest >= 20) {
    return 'SORTED-RUN-GROWTH-OR-CHANGELOG-LAG-WATCH';
  }
  return 'PAIMON-LSM-CHANGELOG-FRESH';
}

export function victoriametricsRetentionPolicyVerdictOpenUI(
  specRaw: unknown,
):
  | 'VICTORIAMETRICS-HARDENED'
  | 'VICTORIAMETRICS-RETENTION-WATCH'
  | 'VICTORIAMETRICS-CARDINALITY-OR-DEDUP-RISK'
  | 'INVALID-VICTORIAMETRICS-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-VICTORIAMETRICS-SPEC';
  const retM = Number(kv['retentionPeriodMonths'] ?? NaN);
  const ds5m = Number(kv['downsample5mAfterDays'] ?? NaN);
  const ds1h = Number(kv['downsample1hAfterDays'] ?? NaN);
  const dedupS = Number(kv['dedupMinScrapeIntervalSec'] ?? NaN);
  const maxSeries = Number(kv['maxUniqueTimeseriesPerTenant'] ?? NaN);
  const drop = kv['denyHighCardinalityLabelDropEnforced'];
  if (
    !Number.isInteger(retM) ||
    retM < 1 ||
    retM > 120 ||
    !Number.isInteger(ds5m) ||
    ds5m < 1 ||
    ds5m > 3650 ||
    !Number.isInteger(ds1h) ||
    ds1h < 1 ||
    ds1h > 3650 ||
    !Number.isInteger(dedupS) ||
    dedupS < 0 ||
    dedupS > 3600 ||
    !Number.isInteger(maxSeries) ||
    maxSeries < 1000 ||
    maxSeries > 100000000 ||
    (drop !== 'true' && drop !== 'false')
  ) {
    return 'INVALID-VICTORIAMETRICS-SPEC';
  }
  if (drop !== 'true' || dedupS === 0 || ds5m > ds1h || maxSeries > 25000000) {
    return 'VICTORIAMETRICS-CARDINALITY-OR-DEDUP-RISK';
  }
  if (ds5m > 30 || maxSeries > 5000000 || retM > 36) {
    return 'VICTORIAMETRICS-RETENTION-WATCH';
  }
  return 'VICTORIAMETRICS-HARDENED';
}

export function litellmFallbackBudgetPolicyVerdictOpenUI(
  specRaw: unknown,
):
  | 'LITELLM-ROUTER-HARDENED'
  | 'LITELLM-SPEND-OR-ROUTING-WATCH'
  | 'LITELLM-SPEND-OR-CACHE-BLEED-RISK'
  | 'INVALID-LITELLM-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-LITELLM-SPEC';
  const strategy = kv['routingStrategy'] ?? '';
  const budget = Number(kv['maxBudgetUsdPerDay'] ?? NaN);
  const rpm = Number(kv['rpmLimitPerKey'] ?? NaN);
  const cooldown = Number(kv['cooldownTimeSec'] ?? NaN);
  const retries = Number(kv['numRetriesCap'] ?? NaN);
  const cacheGuard = kv['blockPromptCachingCrossTenantLeak'];
  if (
    ![
      'latency-based-routing-v2',
      'least-busy',
      'usage-based-routing-v2',
      'simple-shuffle',
    ].includes(strategy) ||
    !Number.isInteger(budget) ||
    budget < 1 ||
    budget > 1000000 ||
    !Number.isInteger(rpm) ||
    rpm < 1 ||
    rpm > 500000 ||
    !Number.isInteger(cooldown) ||
    cooldown < 1 ||
    cooldown > 3600 ||
    !Number.isInteger(retries) ||
    retries < 0 ||
    retries > 10 ||
    (cacheGuard !== 'true' && cacheGuard !== 'false')
  ) {
    return 'INVALID-LITELLM-SPEC';
  }
  if (cacheGuard !== 'true' || budget > 50000 || retries > 5 || cooldown < 5 || rpm > 100000) {
    return 'LITELLM-SPEND-OR-CACHE-BLEED-RISK';
  }
  if (strategy === 'simple-shuffle' || budget > 5000 || retries > 3 || cooldown < 15) {
    return 'LITELLM-SPEND-OR-ROUTING-WATCH';
  }
  return 'LITELLM-ROUTER-HARDENED';
}

export function spicedbCaveatQuantizationPolicyVerdictOpenUI(
  specRaw: unknown,
):
  | 'SPICEDB-ZANZIBAR-HARDENED'
  | 'SPICEDB-QUANTIZATION-WATCH'
  | 'SPICEDB-NEW-ENEMY-OR-CAVEAT-RISK'
  | 'INVALID-SPICEDB-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-SPICEDB-SPEC';
  const engine = kv['datastoreEngine'] ?? '';
  const quantS = Number(kv['quantizationIntervalSec'] ?? NaN);
  const delayS = Number(kv['followerReadDelaySec'] ?? NaN);
  const caveatB = Number(kv['maxCaveatExpressionBytes'] ?? NaN);
  const chunk = Number(kv['dispatchChunkSize'] ?? NaN);
  const zedFence = kv['zedTokenFullConsistencyOnWrite'];
  if (
    !['cockroachdb', 'postgres', 'spanner', 'mysql'].includes(engine) ||
    !Number.isInteger(quantS) ||
    quantS < 1 ||
    quantS > 300 ||
    !Number.isInteger(delayS) ||
    delayS < 0 ||
    delayS > 120 ||
    !Number.isInteger(caveatB) ||
    caveatB < 128 ||
    caveatB > 65536 ||
    !Number.isInteger(chunk) ||
    chunk < 10 ||
    chunk > 1000 ||
    (zedFence !== 'true' && zedFence !== 'false')
  ) {
    return 'INVALID-SPICEDB-SPEC';
  }
  if (zedFence !== 'true' || quantS > 60 || delayS > 30 || caveatB > 16384 || chunk > 500) {
    return 'SPICEDB-NEW-ENEMY-OR-CAVEAT-RISK';
  }
  if (quantS > 10 || delayS > 5 || caveatB > 4096 || chunk > 200) {
    return 'SPICEDB-QUANTIZATION-WATCH';
  }
  return 'SPICEDB-ZANZIBAR-HARDENED';
}

/**
 * Maritz & Jarrett (1978, Biometrika, 65(1), 53-58) exact Beta-weighted order-statistic
 * standard error of the sample median:
 * w_i = I_{i/n}((n+1)/2, (n+1)/2) - I_{(i-1)/n}((n+1)/2, (n+1)/2),
 * C_1 = sum_i w_i X_{(i)}, SE_MJ = sqrt(sum_i w_i (X_{(i)} - C_1)^2).
 */
export function maritzJarrettMedianStdErrorValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const xs = extractBoundedNumericSeries(rowsRaw, fieldRaw);
  const n = xs.length;
  if (n <= 1) return 0;
  const dec = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  const factor = 10 ** dec;

  xs.sort((a, b) => a - b);
  const shape = 0.5 * (n + 1);
  const weights: number[] = [];
  let prevCdf = 0;
  let c1 = 0;
  for (let i = 1; i <= n; i += 1) {
    const nextCdf = i === n ? 1 : regularizedIncompleteBeta(i / n, shape, shape);
    const w = Math.max(0, nextCdf - prevCdf);
    weights.push(w);
    c1 += w * (xs[i - 1] ?? 0);
    prevCdf = nextCdf;
  }

  let centeredVar = 0;
  for (let i = 0; i < n; i += 1) {
    const diff = (xs[i] ?? 0) - c1;
    centeredVar += (weights[i] ?? 0) * diff * diff;
  }
  const se = Math.sqrt(Math.max(0, centeredVar));
  return Math.round(se * factor) / factor;
}

export const BUILTIN_VICTORIAMETRICS_LITELLM_SPICEDB_PAIMON_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@VictoriametricsChurnIndexdbVerdict',
      description:
        'Classify VictoriaMetrics vmstorage daily time-series churn %, indexdb cache miss %, and slow inserts per minute.',
      fn: (args) => victoriametricsChurnIndexdbVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@LitellmRouterCooldownSpendVerdict',
      description:
        'Classify LiteLLM router daily spend burn %, cooled-down deployments count, and fallback p99 latency ms.',
      fn: (args) => litellmRouterCooldownSpendVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@SpicedbDispatchQuantizationVerdict',
      description:
        'Classify SpiceDB dispatch cache hit %, ZedToken quantization staleness ms, and CEL caveat p99 latency ms.',
      fn: (args) => spicedbDispatchQuantizationVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@PaimonChangelogCompactionVerdict',
      description:
        'Classify Apache Paimon LSM sorted-run count, changelog producer lag seconds, and small-manifest files %.',
      fn: (args) => paimonChangelogCompactionVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@VictoriametricsRetentionPolicyVerdict',
      description:
        'Evaluate a VictoriaMetrics cluster retention, 5m/1h downsampling, deduplication, and cardinality cap policy spec.',
      fn: (args) => victoriametricsRetentionPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@LitellmFallbackBudgetPolicyVerdict',
      description:
        'Evaluate a LiteLLM AI Gateway routing strategy, daily spend cap, cooldown window, and cross-tenant prompt-cache isolation spec.',
      fn: (args) => litellmFallbackBudgetPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@SpicedbCaveatQuantizationPolicyVerdict',
      description:
        'Evaluate a SpiceDB Zanzibar datastore quantization interval, CEL caveat byte cap, dispatch chunk size, and ZedToken write-fence spec.',
      fn: (args) => spicedbCaveatQuantizationPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@MaritzJarrettMedianStdErrorValue',
      description:
        'Compute Maritz & Jarrett (1978) Beta-weighted distribution-free order-statistic standard error of the sample median over a bounded numeric series or object field.',
      fn: (args) => maritzJarrettMedianStdErrorValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
