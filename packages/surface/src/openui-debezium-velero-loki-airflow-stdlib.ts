/**
 * Horizon-69: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Debezium CDC WAL backlog verdicts, Velero CSI backup RPO verdicts, Loki 3.x
 * stream cardinality verdicts, Airflow DAG scheduler zombie verdicts, Debezium
 * outbox policy verdicts, Velero backup schedule policy verdicts, Loki stream
 * cardinality policy verdicts, and Bonett (2006) scale-free Quartile Coefficient
 * of Dispersion ((Q3 - Q1) / (Q3 + Q1)).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);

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
  const lo = sorted[base] ?? 0;
  const hi = sorted[Math.min(sorted.length - 1, base + 1)] ?? lo;
  return lo + rest * (hi - lo);
}

export function debeziumCdcBacklogVerdictOpenUI(
  retainedWalGibRaw: unknown,
  replicationLagSecRaw: unknown = 0,
  dlqEventsPerMinRaw: unknown = 0,
): 'ORPHANED-SLOT-WAL-OR-DLQ-RISK' | 'SNAPSHOT-OR-WAL-LAG-WATCH' | 'DEBEZIUM-CDC-LSN-HEALTHY' {
  const walGib = Math.max(0, toFiniteNumber(retainedWalGibRaw, 0));
  const lagSec = Math.max(0, toFiniteNumber(replicationLagSecRaw, 0));
  const dlqMin = Math.max(0, toFiniteNumber(dlqEventsPerMinRaw, 0));
  if (walGib >= 32 || lagSec >= 120 || dlqMin >= 10) {
    return 'ORPHANED-SLOT-WAL-OR-DLQ-RISK';
  }
  if (walGib >= 8 || lagSec >= 15 || dlqMin > 0) {
    return 'SNAPSHOT-OR-WAL-LAG-WATCH';
  }
  return 'DEBEZIUM-CDC-LSN-HEALTHY';
}

export function veleroBackupRpoVerdictOpenUI(
  lastSuccessAgeMinutesRaw: unknown,
  pendingDataUploadGibRaw: unknown = 0,
  failedVolumesCountRaw: unknown = 0,
): 'RPO-BREACHED-OR-VOLUME-FAILURE-RISK' | 'DATAMOVER-UPLOAD-OR-RPO-WATCH' | 'VELERO-CSI-DR-FRESH' {
  const ageMin = Math.max(0, toFiniteNumber(lastSuccessAgeMinutesRaw, 0));
  const uploadGib = Math.max(0, toFiniteNumber(pendingDataUploadGibRaw, 0));
  const failed = Math.max(0, Math.trunc(toFiniteNumber(failedVolumesCountRaw, 0)));
  if (failed > 0 || ageMin >= 180 || uploadGib >= 250) {
    return 'RPO-BREACHED-OR-VOLUME-FAILURE-RISK';
  }
  if (ageMin >= 75 || uploadGib >= 50) {
    return 'DATAMOVER-UPLOAD-OR-RPO-WATCH';
  }
  return 'VELERO-CSI-DR-FRESH';
}

export function lokiStreamCardinalityVerdictOpenUI(
  activeStreamsCountRaw: unknown,
  droppedLinesPerSecRaw: unknown = 0,
  ingesterMemoryUsedPctRaw: unknown = 0,
): 'CARDINALITY-EXPLOSION-OR-DROP-RISK' | 'STREAM-CHURN-OR-MEMORY-WATCH' | 'LOKI-STREAMS-BOUNDED' {
  const streams = Math.max(0, Math.trunc(toFiniteNumber(activeStreamsCountRaw, 0)));
  const dropped = Math.max(0, toFiniteNumber(droppedLinesPerSecRaw, 0));
  const memPct = Math.max(0, Math.min(100, toFiniteNumber(ingesterMemoryUsedPctRaw, 0)));
  if (streams >= 80_000 || dropped >= 50 || memPct >= 90) {
    return 'CARDINALITY-EXPLOSION-OR-DROP-RISK';
  }
  if (streams >= 25_000 || dropped > 0 || memPct >= 75) {
    return 'STREAM-CHURN-OR-MEMORY-WATCH';
  }
  return 'LOKI-STREAMS-BOUNDED';
}

export function airflowSchedulerZombieVerdictOpenUI(
  zombieTasksCountRaw: unknown,
  schedulerLoopLagSecRaw: unknown = 0,
  poolUtilizationPctRaw: unknown = 0,
): 'ZOMBIE-TASKS-OR-SLA-BREACH-RISK' | 'DAG-PARSE-LAG-OR-POOL-WATCH' | 'AIRFLOW-SCHEDULER-HEALTHY' {
  const zombies = Math.max(0, Math.trunc(toFiniteNumber(zombieTasksCountRaw, 0)));
  const loopLag = Math.max(0, toFiniteNumber(schedulerLoopLagSecRaw, 0));
  const poolPct = Math.max(0, Math.min(100, toFiniteNumber(poolUtilizationPctRaw, 0)));
  if (zombies > 0 || loopLag >= 30 || poolPct >= 96) {
    return 'ZOMBIE-TASKS-OR-SLA-BREACH-RISK';
  }
  if (loopLag >= 8 || poolPct >= 80) {
    return 'DAG-PARSE-LAG-OR-POOL-WATCH';
  }
  return 'AIRFLOW-SCHEDULER-HEALTHY';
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

export function debeziumCdcOutboxPolicyVerdictOpenUI(
  specRaw: unknown,
): 'DEBEZIUM-OUTBOX-HARDENED' | 'DEBEZIUM-SNAPSHOT-OR-TOMBSTONE-WATCH' | 'DEBEZIUM-WAL-OR-FLOAT-RISK' | 'INVALID-DEBEZIUM-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-DEBEZIUM-SPEC';
  const snap = kv['snapshotMode'] ?? '';
  const hb = Number(kv['heartbeatIntervalMs'] ?? NaN);
  const dec = kv['decimalHandlingMode'] ?? '';
  const tomb = kv['tombstonesOnDelete'];
  const queue = Number(kv['maxQueueSize'] ?? NaN);
  if (
    !['no_data', 'initial', 'when_needed', 'never'].includes(snap) ||
    !Number.isInteger(hb) ||
    hb < 500 ||
    hb > 300_000 ||
    !['precise', 'string', 'double'].includes(dec) ||
    (tomb !== 'true' && tomb !== 'false') ||
    !Number.isInteger(queue) ||
    queue < 256 ||
    queue > 65_536
  ) {
    return 'INVALID-DEBEZIUM-SPEC';
  }
  if (dec === 'double' || hb > 60_000 || queue > 32_768) {
    return 'DEBEZIUM-WAL-OR-FLOAT-RISK';
  }
  if (snap === 'initial' || tomb !== 'true' || hb > 15_000 || queue > 16_384) {
    return 'DEBEZIUM-SNAPSHOT-OR-TOMBSTONE-WATCH';
  }
  return 'DEBEZIUM-OUTBOX-HARDENED';
}

export function veleroBackupSchedulePolicyVerdictOpenUI(
  specRaw: unknown,
): 'VELERO-DR-HARDENED' | 'VELERO-FS-OR-RPO-WATCH' | 'VELERO-UNLOCKED-DR-RISK' | 'INVALID-VELERO-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-VELERO-SPEC';
  const mover = kv['csiSnapshotDataMover'] ?? '';
  const ttl = Number(kv['ttlHours'] ?? NaN);
  const rpo = Number(kv['rpoTargetMinutes'] ?? NaN);
  const fs = kv['defaultVolumesToFsBackup'];
  const lock = kv['immutableObjectLockRequired'];
  if (
    !['velero-kopia', 'csi-native', 'disabled'].includes(mover) ||
    !Number.isInteger(ttl) ||
    ttl < 24 ||
    ttl > 8760 ||
    !Number.isInteger(rpo) ||
    rpo < 5 ||
    rpo > 1440 ||
    (fs !== 'true' && fs !== 'false') ||
    (lock !== 'true' && lock !== 'false')
  ) {
    return 'INVALID-VELERO-SPEC';
  }
  if (lock !== 'true' || mover === 'disabled' || ttl < 168) {
    return 'VELERO-UNLOCKED-DR-RISK';
  }
  if (fs === 'true' || mover !== 'velero-kopia' || rpo > 240) {
    return 'VELERO-FS-OR-RPO-WATCH';
  }
  return 'VELERO-DR-HARDENED';
}

export function lokiCardinalityPolicyVerdictOpenUI(
  specRaw: unknown,
): 'LOKI-STREAMS-HARDENED' | 'LOKI-STREAM-RETENTION-WATCH' | 'LOKI-EXPLOSION-OOM-RISK' | 'INVALID-LOKI-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-LOKI-SPEC';
  const streams = Number(kv['maxActiveStreamsPerUser'] ?? NaN);
  const rate = Number(kv['ingestionRateMbPerSec'] ?? NaN);
  const labels = Number(kv['maxLabelNamesPerSeries'] ?? NaN);
  const sm = kv['structuredMetadataEnabled'];
  const ret = Number(kv['retentionPeriodDays'] ?? NaN);
  if (
    !Number.isInteger(streams) ||
    streams < 500 ||
    streams > 500_000 ||
    !Number.isFinite(rate) ||
    rate < 1 ||
    rate > 512 ||
    !Number.isInteger(labels) ||
    labels < 4 ||
    labels > 64 ||
    (sm !== 'true' && sm !== 'false') ||
    !Number.isInteger(ret) ||
    ret < 1 ||
    ret > 730
  ) {
    return 'INVALID-LOKI-SPEC';
  }
  if (streams > 100_000 || labels > 24 || rate > 128 || (sm !== 'true' && streams > 50_000)) {
    return 'LOKI-EXPLOSION-OOM-RISK';
  }
  if (sm !== 'true' || streams > 30_000 || labels > 15 || ret > 180) {
    return 'LOKI-STREAM-RETENTION-WATCH';
  }
  return 'LOKI-STREAMS-HARDENED';
}

export function quartileCoefficientDispersionValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rowsRaw, fieldRaw);
  if (sorted.length < 2) return 0;
  const q1 = quantileSorted(sorted, 0.25);
  const q3 = quantileSorted(sorted, 0.75);
  const denom = q3 + q1;
  if (Math.abs(denom) <= 1e-12) return 0;
  const qcd = (q3 - q1) / denom;
  const dec = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  return Number(qcd.toFixed(dec));
}

export const BUILTIN_DEBEZIUM_VELERO_LOKI_AIRFLOW_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@DebeziumCdcBacklogVerdict',
      description:
        'Classifies Debezium CDC retained WAL GiB, LSN replication lag seconds & DLQ events/min into ORPHANED-SLOT-WAL-OR-DLQ-RISK | SNAPSHOT-OR-WAL-LAG-WATCH | DEBEZIUM-CDC-LSN-HEALTHY.',
      fn: (args) => debeziumCdcBacklogVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@VeleroBackupRpoVerdict',
      description:
        'Classifies Velero CSI backup last-success age minutes, Kopia pending upload GiB & failed volume count into RPO-BREACHED-OR-VOLUME-FAILURE-RISK | DATAMOVER-UPLOAD-OR-RPO-WATCH | VELERO-CSI-DR-FRESH.',
      fn: (args) => veleroBackupRpoVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@LokiStreamCardinalityVerdict',
      description:
        'Classifies Loki 3.x tenant active stream count, rate-limited dropped lines/sec & ingester memory percentage into CARDINALITY-EXPLOSION-OR-DROP-RISK | STREAM-CHURN-OR-MEMORY-WATCH | LOKI-STREAMS-BOUNDED.',
      fn: (args) => lokiStreamCardinalityVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@AirflowSchedulerZombieVerdict',
      description:
        'Classifies Airflow 3.x DAG zombie task count, scheduler heartbeat loop lag seconds & pool utilization percentage into ZOMBIE-TASKS-OR-SLA-BREACH-RISK | DAG-PARSE-LAG-OR-POOL-WATCH | AIRFLOW-SCHEDULER-HEALTHY.',
      fn: (args) => airflowSchedulerZombieVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@DebeziumCdcOutboxPolicyVerdict',
      description:
        'Audits a Debezium CDC outbox slot policy spec for precise decimal handling, bounded <=15s WAL heartbeat interval, tombstone emission & bounded queue capacity.',
      fn: (args) => debeziumCdcOutboxPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@VeleroBackupSchedulePolicyVerdict',
      description:
        'Audits a CNCF Velero backup schedule policy spec for velero-kopia CSI data-mover, >=168h TTL, bounded RPO window & mandatory S3 Object Lock immutability.',
      fn: (args) => veleroBackupSchedulePolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@LokiCardinalityPolicyVerdict',
      description:
        'Audits a Grafana Loki 3.x stream cardinality policy spec for structured metadata offloading, <=15 indexed label names & bounded active stream limits.',
      fn: (args) => lokiCardinalityPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@QuartileCoefficientDispersionValue',
      description:
        'Computes prototype-safe Bonett (2006) scale-free Quartile Coefficient of Dispersion ((Q3 - Q1) / (Q3 + Q1)) over numeric or record arrays.',
      fn: (args) => quartileCoefficientDispersionValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
