/**
 * Horizon-71: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Rook-Ceph BlueStore CRUSH quorum verdicts, Apache Pulsar BookKeeper ack quorum
 * verdicts, Harbor OCI Cosign vulnerability gate verdicts, Apache Superset Celery
 * SQL timeout verdicts, Rook-Ceph pool policy verdicts, Pulsar BookKeeper policy
 * verdicts, Harbor OCI immutability policy verdicts, and Rousseeuw & Croux (1993)
 * Sn non-parametric 50%-breakdown scale estimator.
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_SN_SERIES_LEN = 256;
const ROUSSEEUW_CROUX_SN_CONSISTENCY = 1.1926;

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
    if (out.length >= MAX_SN_SERIES_LEN) break;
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

export function rookcephBluestoreCrushVerdictOpenUI(
  undersizedOrDegradedPgsRaw: unknown,
  maxOsdNearfullUsedPctRaw: unknown = 0,
  scrubInconsistentObjectsRaw: unknown = 0,
): 'UNDERSIZED-PG-OR-SCRUB-INCONSISTENT-RISK' | 'NEARFULL-OSD-OR-BACKFILL-WATCH' | 'ROOKCEPH-CRUSH-QUORUM-CLEAN' {
  const pgs = Math.max(0, Math.trunc(toFiniteNumber(undersizedOrDegradedPgsRaw, 0)));
  const osdPct = Math.max(0, Math.min(100, toFiniteNumber(maxOsdNearfullUsedPctRaw, 0)));
  const incon = Math.max(0, Math.trunc(toFiniteNumber(scrubInconsistentObjectsRaw, 0)));
  if (incon > 0 || pgs >= 8 || osdPct >= 88) {
    return 'UNDERSIZED-PG-OR-SCRUB-INCONSISTENT-RISK';
  }
  if (pgs > 0 || osdPct >= 75) {
    return 'NEARFULL-OSD-OR-BACKFILL-WATCH';
  }
  return 'ROOKCEPH-CRUSH-QUORUM-CLEAN';
}

export function pulsarBookkeeperAckVerdictOpenUI(
  underReplicatedLedgersRaw: unknown,
  bookieJournalSyncP99MsRaw: unknown = 0,
  backlogQuotaUsedPctRaw: unknown = 0,
): 'UNDERREPLICATED-LEDGER-OR-QUOTA-BLOCK-RISK' | 'JOURNAL-FSYNC-OR-BACKLOG-WATCH' | 'PULSAR-BOOKIE-QUORUM-HEALTHY' {
  const ledgers = Math.max(0, Math.trunc(toFiniteNumber(underReplicatedLedgersRaw, 0)));
  const syncMs = Math.max(0, toFiniteNumber(bookieJournalSyncP99MsRaw, 0));
  const quotaPct = Math.max(0, Math.min(100, toFiniteNumber(backlogQuotaUsedPctRaw, 0)));
  if (ledgers >= 5 || syncMs >= 80 || quotaPct >= 92) {
    return 'UNDERREPLICATED-LEDGER-OR-QUOTA-BLOCK-RISK';
  }
  if (ledgers > 0 || syncMs >= 20 || quotaPct >= 75) {
    return 'JOURNAL-FSYNC-OR-BACKLOG-WATCH';
  }
  return 'PULSAR-BOOKIE-QUORUM-HEALTHY';
}

export function harborOciCosignGateVerdictOpenUI(
  criticalHighCvesCountRaw: unknown,
  unsignedPullAttemptsCountRaw: unknown = 0,
  untaggedBlobsGibRaw: unknown = 0,
): 'UNSIGNED-DIGEST-OR-CRITICAL-CVE-RISK' | 'HIGH-CVE-OR-GC-BACKLOG-WATCH' | 'HARBOR-OCI-COSIGN-VERIFIED' {
  const cves = Math.max(0, Math.trunc(toFiniteNumber(criticalHighCvesCountRaw, 0)));
  const unsigned = Math.max(0, Math.trunc(toFiniteNumber(unsignedPullAttemptsCountRaw, 0)));
  const blobsGib = Math.max(0, toFiniteNumber(untaggedBlobsGibRaw, 0));
  if (unsigned > 0 || cves >= 3 || blobsGib >= 250) {
    return 'UNSIGNED-DIGEST-OR-CRITICAL-CVE-RISK';
  }
  if (cves > 0 || blobsGib >= 80) {
    return 'HIGH-CVE-OR-GC-BACKLOG-WATCH';
  }
  return 'HARBOR-OCI-COSIGN-VERIFIED';
}

export function supersetCelerySqlTimeoutVerdictOpenUI(
  queuedAsyncQueriesCountRaw: unknown,
  queryExecutionP95SecRaw: unknown = 0,
  timedOutQueriesPerHourRaw: unknown = 0,
): 'SQL-TIMEOUT-SPIKE-OR-WORKER-STARVATION-RISK' | 'CELERY-QUEUE-OR-SLOW-QUERY-WATCH' | 'SUPERSET-CELERY-SQL-HEALTHY' {
  const queued = Math.max(0, Math.trunc(toFiniteNumber(queuedAsyncQueriesCountRaw, 0)));
  const p95Sec = Math.max(0, toFiniteNumber(queryExecutionP95SecRaw, 0));
  const timeouts = Math.max(0, Math.trunc(toFiniteNumber(timedOutQueriesPerHourRaw, 0)));
  if (timeouts >= 5 || p95Sec >= 120 || queued >= 64) {
    return 'SQL-TIMEOUT-SPIKE-OR-WORKER-STARVATION-RISK';
  }
  if (timeouts > 0 || p95Sec >= 30 || queued >= 16) {
    return 'CELERY-QUEUE-OR-SLOW-QUERY-WATCH';
  }
  return 'SUPERSET-CELERY-SQL-HEALTHY';
}

export function rookcephCrushPolicyVerdictOpenUI(
  specRaw: unknown,
): 'ROOKCEPH-CRUSH-HARDENED' | 'ROOKCEPH-HOST-DOMAIN-OR-WARN-WATCH' | 'ROOKCEPH-MINSIZE1-OR-NOSCRUB-RISK' | 'INVALID-ROOKCEPH-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-ROOKCEPH-SPEC';
  const size = Number(kv['replicaSize'] ?? NaN);
  const minSize = Number(kv['minSize'] ?? NaN);
  const domain = kv['failureDomain'] ?? '';
  const autoscale = kv['pgAutoscaleMode'] ?? '';
  const scrubH = Number(kv['deepScrubIntervalHours'] ?? NaN);
  if (
    !Number.isInteger(size) ||
    size < 1 ||
    size > 7 ||
    !Number.isInteger(minSize) ||
    minSize < 1 ||
    minSize > size ||
    !['zone', 'rack', 'host', 'osd'].includes(domain) ||
    !['on', 'warn', 'off'].includes(autoscale) ||
    !Number.isInteger(scrubH) ||
    scrubH < 24 ||
    scrubH > 2160
  ) {
    return 'INVALID-ROOKCEPH-SPEC';
  }
  if (size < 3 || minSize < 2 || domain === 'osd' || autoscale === 'off' || scrubH > 720) {
    return 'ROOKCEPH-MINSIZE1-OR-NOSCRUB-RISK';
  }
  if (domain === 'host' || autoscale === 'warn' || scrubH > 336) {
    return 'ROOKCEPH-HOST-DOMAIN-OR-WARN-WATCH';
  }
  return 'ROOKCEPH-CRUSH-HARDENED';
}

export function pulsarBookkeeperPolicyVerdictOpenUI(
  specRaw: unknown,
): 'PULSAR-BOOKIE-HARDENED' | 'PULSAR-STRIPED-OR-NODEDUP-WATCH' | 'PULSAR-ACK1-OR-EVICT-RISK' | 'INVALID-PULSAR-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-PULSAR-SPEC';
  const ens = Number(kv['ensembleSize'] ?? NaN);
  const qw = Number(kv['writeQuorum'] ?? NaN);
  const qa = Number(kv['ackQuorum'] ?? NaN);
  const dedup = kv['deduplicationEnabled'];
  const quota = kv['backlogQuotaRetentionPolicy'] ?? '';
  if (
    !Number.isInteger(ens) ||
    ens < 1 ||
    ens > 9 ||
    !Number.isInteger(qw) ||
    qw < 1 ||
    qw > ens ||
    !Number.isInteger(qa) ||
    qa < 1 ||
    qa > qw ||
    (dedup !== 'true' && dedup !== 'false') ||
    !['producer_request_hold', 'producer_exception', 'consumer_backlog_eviction'].includes(quota)
  ) {
    return 'INVALID-PULSAR-SPEC';
  }
  if (ens < 3 || qw < 2 || qa < 2 || quota === 'consumer_backlog_eviction') {
    return 'PULSAR-ACK1-OR-EVICT-RISK';
  }
  if (dedup !== 'true' || ens > qw || qa < Math.ceil((qw + 1) / 2)) {
    return 'PULSAR-STRIPED-OR-NODEDUP-WATCH';
  }
  return 'PULSAR-BOOKIE-HARDENED';
}

export function harborImmutabilityPolicyVerdictOpenUI(
  specRaw: unknown,
): 'HARBOR-OCI-COSIGN-HARDENED' | 'HARBOR-CRITICAL-ONLY-OR-GC-WATCH' | 'HARBOR-UNSIGNED-OR-MUTABLE-RISK' | 'INVALID-HARBOR-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-HARBOR-SPEC';
  const sev = kv['severityGate'] ?? '';
  const cosign = kv['requireCosignSignature'];
  const imm = kv['immutableReleaseTags'];
  const prev = kv['preventUnsignedPull'];
  const gcH = Number(kv['untaggedGcWindowHours'] ?? NaN);
  const isB = (v: string | undefined): boolean => v === 'true' || v === 'false';
  if (
    !['medium', 'high', 'critical', 'none'].includes(sev) ||
    !isB(cosign) ||
    !isB(imm) ||
    !isB(prev) ||
    !Number.isInteger(gcH) ||
    gcH < 6 ||
    gcH > 2160
  ) {
    return 'INVALID-HARBOR-SPEC';
  }
  if (sev === 'none' || cosign !== 'true' || imm !== 'true' || prev !== 'true') {
    return 'HARBOR-UNSIGNED-OR-MUTABLE-RISK';
  }
  if (sev === 'critical' || gcH > 336) {
    return 'HARBOR-CRITICAL-ONLY-OR-GC-WATCH';
  }
  return 'HARBOR-OCI-COSIGN-HARDENED';
}

/**
 * Rousseeuw & Croux (1993, JASA) Sn = 1.1926 * lomed_i { himed_j |x_i - x_j| },
 * a 50%-breakdown non-parametric scale estimator requiring no symmetry assumption.
 */
export function rousseeuwCrouxSnScaleValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const xs = extractBoundedNumericSeries(rowsRaw, fieldRaw);
  const n = xs.length;
  if (n <= 1) return 0;
  const innerHimeds: number[] = [];
  const himedIdx = Math.floor(n / 2);
  for (let i = 0; i < n; i += 1) {
    const xi = xs[i] ?? 0;
    const diffs: number[] = [];
    for (let j = 0; j < n; j += 1) {
      diffs.push(Math.abs(xi - (xs[j] ?? 0)));
    }
    diffs.sort((a, b) => a - b);
    innerHimeds.push(diffs[himedIdx] ?? 0);
  }
  innerHimeds.sort((a, b) => a - b);
  const lomedIdx = Math.floor((n - 1) / 2);
  const sn = ROUSSEEUW_CROUX_SN_CONSISTENCY * (innerHimeds[lomedIdx] ?? 0);
  const dec = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  return Number(sn.toFixed(dec));
}

export const BUILTIN_ROOKCEPH_PULSAR_HARBOR_SUPERSET_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@RookcephBluestoreCrushVerdict',
      description:
        'Classifies Rook-Ceph BlueStore undersized/degraded PGs, max OSD nearfull usage % & scrub inconsistent object count into UNDERSIZED-PG-OR-SCRUB-INCONSISTENT-RISK | NEARFULL-OSD-OR-BACKFILL-WATCH | ROOKCEPH-CRUSH-QUORUM-CLEAN.',
      fn: (args) => rookcephBluestoreCrushVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@PulsarBookkeeperAckVerdict',
      description:
        'Classifies Apache Pulsar BookKeeper under-replicated ledgers, Bookie journal fsync p99 latency ms & backlog quota usage % into UNDERREPLICATED-LEDGER-OR-QUOTA-BLOCK-RISK | JOURNAL-FSYNC-OR-BACKLOG-WATCH | PULSAR-BOOKIE-QUORUM-HEALTHY.',
      fn: (args) => pulsarBookkeeperAckVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@HarborOciCosignGateVerdict',
      description:
        'Classifies Harbor OCI artifact critical/high CVE count, intercepted unsigned pull attempts & untagged blob GiB into UNSIGNED-DIGEST-OR-CRITICAL-CVE-RISK | HIGH-CVE-OR-GC-BACKLOG-WATCH | HARBOR-OCI-COSIGN-VERIFIED.',
      fn: (args) => harborOciCosignGateVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@SupersetCelerySqlTimeoutVerdict',
      description:
        'Classifies Apache Superset SQL Lab queued async Celery queries, query execution p95 seconds & hourly SQL timeouts into SQL-TIMEOUT-SPIKE-OR-WORKER-STARVATION-RISK | CELERY-QUEUE-OR-SLOW-QUERY-WATCH | SUPERSET-CELERY-SQL-HEALTHY.',
      fn: (args) => supersetCelerySqlTimeoutVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@RookcephCrushPolicyVerdict',
      description:
        'Audits a Rook-Ceph CRUSH & BlueStore scrub policy spec for replicaSize>=3, minSize>=2 split-brain write guard, zone/rack failureDomain & bounded deep-scrub hours.',
      fn: (args) => rookcephCrushPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@PulsarBookkeeperPolicyVerdict',
      description:
        'Audits an Apache Pulsar BookKeeper quorum policy spec for ensembleSize>=writeQuorum>=ackQuorum>=2, broker deduplication & non-evicting backlog quota hold.',
      fn: (args) => pulsarBookkeeperPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@HarborImmutabilityPolicyVerdict',
      description:
        'Audits a Harbor OCI artifact immutability policy spec for high/medium Trivy CVE gate, Cosign signature enforcement, immutable release tags & GC window.',
      fn: (args) => harborImmutabilityPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@RousseeuwCrouxSnScaleValue',
      description:
        'Computes prototype-safe Rousseeuw & Croux (1993) Sn = 1.1926 * lomed_i(himed_j |x_i - x_j|) 50%-breakdown scale estimator over bounded (n <= 256) numeric or record arrays.',
      fn: (args) => rousseeuwCrouxSnScaleValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
