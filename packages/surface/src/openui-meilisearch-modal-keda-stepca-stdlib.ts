/**
 * Horizon-59: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Meilisearch auto-batching indexer task lag verdicts, serverless GPU container
 * cold-start snapshot verdicts, CNCF KEDA ScaledObject lag ceiling verdicts,
 * step-ca ACME mTLS renewal drift verdicts, CNCF OpenFeature fractional rollout
 * verdicts, Linux systemd.timer calendar jitter verdicts, NGINX upstream keepalive
 * pool verdicts, and Hinkley octile skewness robust shape estimator.
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const SHORTHAND_CALENDARS = new Set([
  'minutely',
  'hourly',
  'daily',
  'monthly',
  'weekly',
  'yearly',
  'quarterly',
  'semiannually',
]);

function toFiniteNumber(raw: unknown, fallback = 0): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function extractSortedSeries(rows: unknown, fieldRaw?: unknown): number[] {
  if (!Array.isArray(rows)) return [];
  const field =
    typeof fieldRaw === 'string' && fieldRaw.trim().length > 0
      ? fieldRaw.trim()
      : null;
  if (field && FORBIDDEN_PROPS.has(field)) return [];

  const out: number[] = [];
  for (const item of rows) {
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
  out.sort((a, b) => a - b);
  return out;
}

function quantileSorted(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0] ?? 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const lower = sorted[base] ?? 0;
  const upper = sorted[base + 1] ?? lower;
  return lower + rest * (upper - lower);
}

export function meilisearchTaskLagVerdictOpenUI(
  enqueuedTasksRaw: unknown,
  oldestAgeSecRaw: unknown = 0,
  lmdbUsedPctRaw: unknown = 50,
):
  | 'ENQUEUED_BACKLOG_STALL_RISK'
  | 'LMDB_MMAP_COMPACTION_WATCH'
  | 'AUTOBATCH_QUEUE_DRAINED' {
  const tasks = Math.max(0, toFiniteNumber(enqueuedTasksRaw, 0));
  const ageSec = Math.max(0, toFiniteNumber(oldestAgeSecRaw, 0));
  const lmdbPct = Math.max(
    0,
    Math.min(100, toFiniteNumber(lmdbUsedPctRaw, 50)),
  );
  if (tasks >= 1000 || ageSec >= 120 || lmdbPct >= 88) {
    return 'ENQUEUED_BACKLOG_STALL_RISK';
  }
  if (tasks >= 150 || ageSec >= 25 || lmdbPct >= 75) {
    return 'LMDB_MMAP_COMPACTION_WATCH';
  }
  return 'AUTOBATCH_QUEUE_DRAINED';
}

export function modalColdStartVerdictOpenUI(
  p95ColdStartMsRaw: unknown,
  warmContainersRaw: unknown = 2,
  snapshotHitPctRaw: unknown = 95,
):
  | 'GPU_QUOTA_COLD_BOOT_SPIKE_RISK'
  | 'IMAGE_LAYER_HYDRATE_WATCH'
  | 'MEMORY_SNAPSHOT_WARM_POOL' {
  const coldMs = Math.max(0, toFiniteNumber(p95ColdStartMsRaw, 0));
  const warm = Math.max(0, toFiniteNumber(warmContainersRaw, 2));
  const hitPct = Math.max(
    0,
    Math.min(100, toFiniteNumber(snapshotHitPctRaw, 95)),
  );
  if (coldMs >= 5000 || (warm === 0 && hitPct < 60)) {
    return 'GPU_QUOTA_COLD_BOOT_SPIKE_RISK';
  }
  if (coldMs >= 1500 || warm === 0 || hitPct < 85) {
    return 'IMAGE_LAYER_HYDRATE_WATCH';
  }
  return 'MEMORY_SNAPSHOT_WARM_POOL';
}

export function kedaScalerLagVerdictOpenUI(
  triggerLagRaw: unknown,
  activeReplicasRaw: unknown = 2,
  maxReplicasRaw: unknown = 16,
):
  | 'MAX_REPLICA_CEILING_BACKLOG_RISK'
  | 'COOLDOWN_THRASH_OR_FALLBACK_WATCH'
  | 'EVENT_SCALER_PROPORTIONAL' {
  const lag = Math.max(0, toFiniteNumber(triggerLagRaw, 0));
  const active = Math.max(0, toFiniteNumber(activeReplicasRaw, 2));
  const maxRep = Math.max(1, toFiniteNumber(maxReplicasRaw, 16));
  const satRatio = active / maxRep;
  if ((satRatio >= 1 && lag >= 1000) || lag >= 10000) {
    return 'MAX_REPLICA_CEILING_BACKLOG_RISK';
  }
  if (satRatio >= 0.85 || lag >= 1500 || (active === 0 && lag > 0)) {
    return 'COOLDOWN_THRASH_OR_FALLBACK_WATCH';
  }
  return 'EVENT_SCALER_PROPORTIONAL';
}

export function stepcaRenewalDriftVerdictOpenUI(
  remainingHoursRaw: unknown,
  failedOrders1hRaw: unknown = 0,
  ocspHealthyRaw: unknown = true,
):
  | 'ACME_ORDER_FAIL_OR_EXPIRY_IMMINENT_RISK'
  | 'ARI_WINDOW_CHALLENGE_WATCH'
  | 'SHORT_LIVED_MTLS_AUTO_ROTATED' {
  const hrs = Math.max(0, toFiniteNumber(remainingHoursRaw, 0));
  const failed = Math.max(0, toFiniteNumber(failedOrders1hRaw, 0));
  const ocspOk = ocspHealthyRaw === true || ocspHealthyRaw === 'true';
  if (hrs <= 2 || failed >= 5) {
    return 'ACME_ORDER_FAIL_OR_EXPIRY_IMMINENT_RISK';
  }
  if (hrs <= 8 || failed >= 1 || !ocspOk) {
    return 'ARI_WINDOW_CHALLENGE_WATCH';
  }
  return 'SHORT_LIVED_MTLS_AUTO_ROTATED';
}

export function openFeatureRolloutVerdictOpenUI(
  rawRule: unknown,
):
  | 'FRACTIONAL_BUCKETED_CANARY_HARDENED'
  | 'UNBUCKETED_OR_SKEWED_SPLIT_WATCH'
  | 'FULL_BLAST_NO_CONTEXT_OR_WEIGHT_MISMATCH_RISK'
  | 'INVALID_OPENFEATURE' {
  if (typeof rawRule !== 'string') return 'INVALID_OPENFEATURE';
  const trimmed = rawRule.trim();
  if (!trimmed || trimmed.length > 2048 || /[\r\n]/u.test(rawRule)) {
    return 'INVALID_OPENFEATURE';
  }
  for (const bad of FORBIDDEN_PROPS) {
    if (trimmed.toLowerCase().includes(bad)) return 'INVALID_OPENFEATURE';
  }
  const kv = new Map<string, string>();
  for (const part of trimmed
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID_OPENFEATURE';
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(k) || !v) {
      return 'INVALID_OPENFEATURE';
    }
    kv.set(k, v);
  }
  const flag = kv.get('flag') ?? '';
  const ctxKey = kv.get('contextKey') ?? '';
  const defVar = kv.get('defaultVariant') ?? '';
  const weightsRaw = kv.get('weights') ?? '';
  if (
    !/^[a-z0-9][a-z0-9._-]{2,120}$/iu.test(flag) ||
    !/^[A-Za-z][A-Za-z0-9_.-]{1,64}$/u.test(ctxKey) ||
    !/^[A-Za-z0-9_-]{1,48}$/u.test(defVar) ||
    !weightsRaw
  ) {
    return 'INVALID_OPENFEATURE';
  }
  const variants = new Map<string, number>();
  let sum = 0;
  for (const pair of weightsRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const colon = pair.indexOf(':');
    if (colon <= 0) return 'INVALID_OPENFEATURE';
    const vn = pair.slice(0, colon).trim();
    const wn = Number(pair.slice(colon + 1).trim());
    if (
      !/^[A-Za-z0-9_-]{1,48}$/u.test(vn) ||
      !Number.isFinite(wn) ||
      wn < 0 ||
      wn > 100
    ) {
      return 'INVALID_OPENFEATURE';
    }
    variants.set(vn, wn);
    sum += wn;
  }
  if (Math.abs(sum - 100) > 0.01 || !variants.has(defVar)) {
    return 'INVALID_OPENFEATURE';
  }
  const nonDefault = 100 - (variants.get(defVar) ?? 0);
  if (
    ctxKey.toLowerCase() === 'none' ||
    variants.size < 2 ||
    nonDefault >= 100
  ) {
    return 'FULL_BLAST_NO_CONTEXT_OR_WEIGHT_MISMATCH_RISK';
  }
  if (nonDefault > 50 || ctxKey !== 'targetingKey') {
    return 'UNBUCKETED_OR_SKEWED_SPLIT_WATCH';
  }
  return 'FRACTIONAL_BUCKETED_CANARY_HARDENED';
}

function parseTimerSec(raw: string): number | null {
  const m = /^([0-9]+(?:\.[0-9]+)?)(ms|s|m|min|h)?$/iu.exec(raw.trim());
  if (!m) return null;
  const val = Number(m[1]);
  const unit = (m[2] ?? 's').toLowerCase();
  if (!Number.isFinite(val) || val < 0) return null;
  if (unit === 'ms') return val / 1000;
  if (unit === 'm' || unit === 'min') return val * 60;
  if (unit === 'h') return val * 3600;
  return val;
}

export function systemdTimerJitterVerdictOpenUI(
  rawSpec: unknown,
):
  | 'JITTERED_PERSISTENT_CALENDAR_HARDENED'
  | 'ZERO_JITTER_OR_NONPERSISTENT_WATCH'
  | 'SUBMINUTE_STORM_OR_TIGHT_ACCURACY_RISK'
  | 'INVALID_SYSTEMD_TIMER' {
  if (typeof rawSpec !== 'string') return 'INVALID_SYSTEMD_TIMER';
  const trimmed = rawSpec.trim();
  if (!trimmed || trimmed.length > 2048) return 'INVALID_SYSTEMD_TIMER';
  for (const bad of FORBIDDEN_PROPS) {
    if (trimmed.toLowerCase().includes(bad)) return 'INVALID_SYSTEMD_TIMER';
  }
  const kv = new Map<string, string>();
  for (const part of trimmed
    .split(/[;\n]+/u)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('#'))) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID_SYSTEMD_TIMER';
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(k) || !v) {
      return 'INVALID_SYSTEMD_TIMER';
    }
    kv.set(k, v);
  }
  const cal = kv.get('OnCalendar') ?? '';
  if (
    !cal ||
    (!SHORTHAND_CALENDARS.has(cal.toLowerCase()) &&
      !/^[A-Za-z0-9*.,:/~ -]{4,96}$/u.test(cal))
  ) {
    return 'INVALID_SYSTEMD_TIMER';
  }
  const delaySec = parseTimerSec(kv.get('RandomizedDelaySec') ?? '0s');
  const accSec = parseTimerSec(kv.get('AccuracySec') ?? '60s');
  const persRaw = (kv.get('Persistent') ?? 'false').toLowerCase();
  if (
    delaySec === null ||
    accSec === null ||
    !/^(?:true|false|yes|no)$/u.test(persRaw)
  ) {
    return 'INVALID_SYSTEMD_TIMER';
  }
  const subMin =
    /\*:\*:(?:\*|00\/[0-9]+)/u.test(cal) || cal.toLowerCase() === 'minutely';
  if ((subMin && delaySec < 5) || accSec < 1) {
    return 'SUBMINUTE_STORM_OR_TIGHT_ACCURACY_RISK';
  }
  if (delaySec < 15 || (persRaw !== 'true' && persRaw !== 'yes')) {
    return 'ZERO_JITTER_OR_NONPERSISTENT_WATCH';
  }
  return 'JITTERED_PERSISTENT_CALENDAR_HARDENED';
}

export function nginxKeepaliveVerdictOpenUI(
  rawConfig: unknown,
):
  | 'HTTP11_POOLED_PASSIVE_HEALTH_HARDENED'
  | 'LOW_POOL_OR_SHORT_REUSE_WATCH'
  | 'HTTP10_OR_ZERO_KEEPALIVE_PORT_EXHAUSTION_RISK'
  | 'INVALID_NGINX_UPSTREAM' {
  if (typeof rawConfig !== 'string') return 'INVALID_NGINX_UPSTREAM';
  const trimmed = rawConfig.trim();
  if (!trimmed || trimmed.length > 2048) return 'INVALID_NGINX_UPSTREAM';
  for (const bad of FORBIDDEN_PROPS) {
    if (trimmed.toLowerCase().includes(bad)) return 'INVALID_NGINX_UPSTREAM';
  }
  const kv = new Map<string, string>();
  for (const part of trimmed
    .split(/[;\n]+/u)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('#'))) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID_NGINX_UPSTREAM';
    const k = part.slice(0, eq).trim().toLowerCase();
    const v = part.slice(eq + 1).trim();
    if (!/^[a-z][a-z0-9_]{1,48}$/u.test(k) || !v) {
      return 'INVALID_NGINX_UPSTREAM';
    }
    kv.set(k, v);
  }
  const upstream = kv.get('upstream') ?? '';
  const ka = Number(kv.get('keepalive'));
  const kaReq = Number(kv.get('keepalive_requests') ?? '100');
  const fails = Number(kv.get('max_fails') ?? '1');
  const ver = kv.get('proxy_http_version') ?? '1.0';
  if (
    !/^[a-zA-Z0-9_.-]{2,96}$/u.test(upstream) ||
    !Number.isInteger(ka) ||
    ka < 0 ||
    !Number.isInteger(kaReq) ||
    kaReq < 1 ||
    !Number.isInteger(fails) ||
    fails < 0 ||
    (ver !== '1.1' && ver !== '1.0')
  ) {
    return 'INVALID_NGINX_UPSTREAM';
  }
  if (ver !== '1.1' || ka === 0 || fails === 0) {
    return 'HTTP10_OR_ZERO_KEEPALIVE_PORT_EXHAUSTION_RISK';
  }
  if (ka < 16 || kaReq < 200) return 'LOW_POOL_OR_SHORT_REUSE_WATCH';
  return 'HTTP11_POOLED_PASSIVE_HEALTH_HARDENED';
}

export function octileSkewnessValueOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, valueField);
  if (sorted.length < 3) return 0;
  const q125 = quantileSorted(sorted, 0.125);
  const q50 = quantileSorted(sorted, 0.5);
  const q875 = quantileSorted(sorted, 0.875);
  const denom = q875 - q125;
  if (Math.abs(denom) < 1e-12) return 0;
  const skew = (q875 + q125 - 2 * q50) / denom;
  const decimals = Math.max(
    0,
    Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))),
  );
  return Number(skew.toFixed(decimals));
}

export const BUILTIN_MEILISEARCH_MODAL_KEDA_STEPCA_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@MeilisearchTaskLagVerdict',
      description:
        'Classifies Meilisearch auto-batching indexer enqueued tasks, oldest task age sec & LMDB mmap used % into ENQUEUED_BACKLOG_STALL_RISK | LMDB_MMAP_COMPACTION_WATCH | AUTOBATCH_QUEUE_DRAINED: @MeilisearchTaskLagVerdict(enqueuedTasks, oldestAgeSec?, lmdbUsedPct?).',
      fn: (args) =>
        meilisearchTaskLagVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ModalColdStartVerdict',
      description:
        'Classifies serverless GPU container pool P95 cold-start ms, warm buffer count & memory-snapshot restore hit % into GPU_QUOTA_COLD_BOOT_SPIKE_RISK | IMAGE_LAYER_HYDRATE_WATCH | MEMORY_SNAPSHOT_WARM_POOL: @ModalColdStartVerdict(p95ColdStartMs, warmContainers?, snapshotHitPct?).',
      fn: (args) => modalColdStartVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@KedaScalerLagVerdict',
      description:
        'Classifies CNCF KEDA ScaledObject event lag metric, active replicas & max replica ceiling into MAX_REPLICA_CEILING_BACKLOG_RISK | COOLDOWN_THRASH_OR_FALLBACK_WATCH | EVENT_SCALER_PROPORTIONAL: @KedaScalerLagVerdict(triggerLag, activeReplicas?, maxReplicas?).',
      fn: (args) => kedaScalerLagVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@StepcaRenewalDriftVerdict',
      description:
        'Classifies step-ca ACME / mTLS authority remaining cert hours, failed ACME orders (1h) & OCSP stapling health into ACME_ORDER_FAIL_OR_EXPIRY_IMMINENT_RISK | ARI_WINDOW_CHALLENGE_WATCH | SHORT_LIVED_MTLS_AUTO_ROTATED: @StepcaRenewalDriftVerdict(remainingHours, failedOrders1h?, ocspHealthy?).',
      fn: (args) =>
        stepcaRenewalDriftVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@OpenFeatureRolloutVerdict',
      description:
        'Validates a CNCF OpenFeature fractional targeting rule for 100% weight conservation, bucketing contextKey & full-blast unbucketed risk: @OpenFeatureRolloutVerdict(ruleSpec).',
      fn: (args) => openFeatureRolloutVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@SystemdTimerJitterVerdict',
      description:
        'Audits a Linux systemd.timer OnCalendar / RandomizedDelaySec / AccuracySec / Persistent specification for sub-minute storm & thundering-herd risk: @SystemdTimerJitterVerdict(timerSpec).',
      fn: (args) => systemdTimerJitterVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@NginxKeepaliveVerdict',
      description:
        'Evaluates NGINX upstream keepalive, keepalive_requests, max_fails & proxy_http_version for HTTP/1.0 ephemeral-port exhaustion risk: @NginxKeepaliveVerdict(upstreamSpec).',
      fn: (args) => nginxKeepaliveVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@OctileSkewnessValue',
      description:
        'Computes prototype-safe Hinkley octile skewness ((Q0.875 + Q0.125 - 2*Q0.5) / (Q0.875 - Q0.125)) across a numeric array or object row field: @OctileSkewnessValue(rows, valueField?, decimals?).',
      fn: (args) => octileSkewnessValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
