/**
 * Horizon-70: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * RabbitMQ Raft quorum queue DLX verdicts, ScyllaDB per-shard compaction &
 * tombstone verdicts, Fluent Bit buffer backpressure verdicts, Dagster asset
 * materialization sensor verdicts, RabbitMQ quorum queue policy verdicts,
 * ScyllaDB compaction policy verdicts, Fluent Bit buffer policy verdicts, and
 * Hodges & Lehmann (1963) pairwise Walsh-average pseudomedian location estimator.
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_WALSH_SERIES_LEN = 256;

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
    if (out.length >= MAX_WALSH_SERIES_LEN) break;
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

export function rabbitmqQuorumQueueVerdictOpenUI(
  unackedMessagesCountRaw: unknown,
  raftCommitLatencyMsRaw: unknown = 0,
  deadLetteredPerMinRaw: unknown = 0,
): 'QUORUM-MINORITY-OR-DLX-STORM-RISK' | 'FOLLOWER-LAG-OR-REDELIVERY-WATCH' | 'RABBITMQ-QUORUM-DLX-CLEAN' {
  const unacked = Math.max(0, Math.trunc(toFiniteNumber(unackedMessagesCountRaw, 0)));
  const raftMs = Math.max(0, toFiniteNumber(raftCommitLatencyMsRaw, 0));
  const dlxMin = Math.max(0, toFiniteNumber(deadLetteredPerMinRaw, 0));
  if (raftMs >= 150 || dlxMin >= 25 || unacked >= 50_000) {
    return 'QUORUM-MINORITY-OR-DLX-STORM-RISK';
  }
  if (raftMs >= 35 || dlxMin > 0 || unacked >= 10_000) {
    return 'FOLLOWER-LAG-OR-REDELIVERY-WATCH';
  }
  return 'RABBITMQ-QUORUM-DLX-CLEAN';
}

export function scylladbShardTombstoneVerdictOpenUI(
  pendingCompactionsPerShardRaw: unknown,
  tombstonesPerReadP99Raw: unknown = 0,
  reactorUtilizationPctRaw: unknown = 0,
): 'TOMBSTONE-STALL-OR-SHARD-SKEW-RISK' | 'SSTABLE-BACKLOG-OR-REACTOR-WATCH' | 'SCYLLADB-SHARD-ICS-HEALTHY' {
  const pending = Math.max(0, Math.trunc(toFiniteNumber(pendingCompactionsPerShardRaw, 0)));
  const tombP99 = Math.max(0, Math.trunc(toFiniteNumber(tombstonesPerReadP99Raw, 0)));
  const reactorPct = Math.max(0, Math.min(100, toFiniteNumber(reactorUtilizationPctRaw, 0)));
  if (tombP99 >= 25_000 || pending >= 32 || reactorPct >= 92) {
    return 'TOMBSTONE-STALL-OR-SHARD-SKEW-RISK';
  }
  if (tombP99 >= 2_500 || pending >= 10 || reactorPct >= 78) {
    return 'SSTABLE-BACKLOG-OR-REACTOR-WATCH';
  }
  return 'SCYLLADB-SHARD-ICS-HEALTHY';
}

export function fluentbitBufferBackpressureVerdictOpenUI(
  fsChunksBacklogCountRaw: unknown,
  memBufUsedPctRaw: unknown = 0,
  droppedRecordsPerSecRaw: unknown = 0,
): 'BACKPRESSURE-STALL-OR-RECORD-DROP-RISK' | 'CHUNK-BACKLOG-OR-RETRY-WATCH' | 'FLUENTBIT-FS-BUFFER-CLEAN' {
  const chunks = Math.max(0, Math.trunc(toFiniteNumber(fsChunksBacklogCountRaw, 0)));
  const memPct = Math.max(0, Math.min(100, toFiniteNumber(memBufUsedPctRaw, 0)));
  const dropped = Math.max(0, toFiniteNumber(droppedRecordsPerSecRaw, 0));
  if (dropped > 0 || memPct >= 92 || chunks >= 512) {
    return 'BACKPRESSURE-STALL-OR-RECORD-DROP-RISK';
  }
  if (memPct >= 72 || chunks >= 96) {
    return 'CHUNK-BACKLOG-OR-RETRY-WATCH';
  }
  return 'FLUENTBIT-FS-BUFFER-CLEAN';
}

export function dagsterAssetSensorVerdictOpenUI(
  freshnessLagMinutesRaw: unknown,
  sensorTickDurationSecRaw: unknown = 0,
  failedPartitionsCountRaw: unknown = 0,
): 'FRESHNESS-SLA-BREACH-OR-SENSOR-STALL-RISK' | 'UPSTREAM-STALE-OR-TICK-WATCH' | 'DAGSTER-ASSET-SENSOR-FRESH' {
  const lagMin = Math.max(0, toFiniteNumber(freshnessLagMinutesRaw, 0));
  const tickSec = Math.max(0, toFiniteNumber(sensorTickDurationSecRaw, 0));
  const failed = Math.max(0, Math.trunc(toFiniteNumber(failedPartitionsCountRaw, 0)));
  if (failed > 0 || lagMin >= 120 || tickSec >= 45) {
    return 'FRESHNESS-SLA-BREACH-OR-SENSOR-STALL-RISK';
  }
  if (lagMin >= 30 || tickSec >= 12) {
    return 'UPSTREAM-STALE-OR-TICK-WATCH';
  }
  return 'DAGSTER-ASSET-SENSOR-FRESH';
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

export function rabbitmqQuorumPolicyVerdictOpenUI(
  specRaw: unknown,
): 'RABBITMQ-QUORUM-HARDENED' | 'RABBITMQ-AT-MOST-ONCE-OR-RETRY-WATCH' | 'RABBITMQ-DROP-HEAD-OR-EVEN-QUORUM-RISK' | 'INVALID-RABBITMQ-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-RABBITMQ-SPEC';
  const group = Number(kv['initialGroupSize'] ?? NaN);
  const limit = Number(kv['deliveryLimit'] ?? NaN);
  const dlx = kv['deadLetterStrategy'] ?? '';
  const overflow = kv['overflowBehavior'] ?? '';
  const timeout = Number(kv['consumerTimeoutMs'] ?? NaN);
  if (
    !Number.isInteger(group) ||
    group < 2 ||
    group > 9 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    !['at_least_once', 'at_most_once'].includes(dlx) ||
    !['reject_publish', 'drop_head'].includes(overflow) ||
    !Number.isInteger(timeout) ||
    timeout < 30_000 ||
    timeout > 7_200_000
  ) {
    return 'INVALID-RABBITMQ-SPEC';
  }
  if (group % 2 === 0 || overflow === 'drop_head' || timeout < 60_000) {
    return 'RABBITMQ-DROP-HEAD-OR-EVEN-QUORUM-RISK';
  }
  if (dlx === 'at_most_once' || limit > 20 || timeout > 3_600_000) {
    return 'RABBITMQ-AT-MOST-ONCE-OR-RETRY-WATCH';
  }
  return 'RABBITMQ-QUORUM-HARDENED';
}

export function scylladbCompactionPolicyVerdictOpenUI(
  specRaw: unknown,
): 'SCYLLADB-ICS-HARDENED' | 'SCYLLADB-STCS-OR-CACHE-WATCH' | 'SCYLLADB-TOMBSTONE-OOM-RISK' | 'INVALID-SCYLLADB-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-SCYLLADB-SPEC';
  const strat = kv['compactionStrategy'] ?? '';
  const grace = Number(kv['gcGraceSeconds'] ?? NaN);
  const tomb = Number(kv['tombstoneWarnThreshold'] ?? NaN);
  const bypass = kv['bypassCacheForRepair'];
  const sstables = Number(kv['perShardMaxSstables'] ?? NaN);
  if (
    !['ics', 'twcs', 'stcs', 'lcs'].includes(strat) ||
    !Number.isInteger(grace) ||
    grace < 3_600 ||
    grace > 2_592_000 ||
    !Number.isInteger(tomb) ||
    tomb < 100 ||
    tomb > 500_000 ||
    (bypass !== 'true' && bypass !== 'false') ||
    !Number.isInteger(sstables) ||
    sstables < 4 ||
    sstables > 256
  ) {
    return 'INVALID-SCYLLADB-SPEC';
  }
  if (tomb > 100_000 || sstables > 64 || grace < 86_400) {
    return 'SCYLLADB-TOMBSTONE-OOM-RISK';
  }
  if (strat === 'stcs' || bypass !== 'true' || tomb > 25_000 || sstables > 32 || grace > 864_000) {
    return 'SCYLLADB-STCS-OR-CACHE-WATCH';
  }
  return 'SCYLLADB-ICS-HARDENED';
}

export function fluentbitBufferPolicyVerdictOpenUI(
  specRaw: unknown,
): 'FLUENTBIT-FS-HARDENED' | 'FLUENTBIT-MEMBUF-OR-RETRY-WATCH' | 'FLUENTBIT-MEMORY-DROP-OOM-RISK' | 'INVALID-FLUENTBIT-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-FLUENTBIT-SPEC';
  const store = kv['storageType'] ?? '';
  const memBuf = Number(kv['memBufLimitMb'] ?? NaN);
  const chunks = Number(kv['storageMaxChunksUp'] ?? NaN);
  const backlog = Number(kv['storageBacklogMemLimitMb'] ?? NaN);
  const retry = Number(kv['retryLimit'] ?? NaN);
  if (
    !['filesystem', 'memory'].includes(store) ||
    !Number.isInteger(memBuf) ||
    memBuf < 8 ||
    memBuf > 4096 ||
    !Number.isInteger(chunks) ||
    chunks < 16 ||
    chunks > 2048 ||
    !Number.isInteger(backlog) ||
    backlog < 4 ||
    backlog > 1024 ||
    !Number.isInteger(retry) ||
    retry < 1 ||
    retry > 32
  ) {
    return 'INVALID-FLUENTBIT-SPEC';
  }
  if (store === 'memory' || memBuf > 1024 || chunks > 512) {
    return 'FLUENTBIT-MEMORY-DROP-OOM-RISK';
  }
  if (memBuf > 256 || chunks > 128 || backlog > 128 || retry > 10) {
    return 'FLUENTBIT-MEMBUF-OR-RETRY-WATCH';
  }
  return 'FLUENTBIT-FS-HARDENED';
}

export function hodgesLehmannPseudomedianValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const xs = extractBoundedNumericSeries(rowsRaw, fieldRaw);
  const n = xs.length;
  if (n === 0) return 0;
  if (n === 1) {
    const dec1 = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
    return Number((xs[0] ?? 0).toFixed(dec1));
  }
  const walsh: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const xi = xs[i] ?? 0;
    for (let j = i; j < n; j += 1) {
      walsh.push((xi + (xs[j] ?? 0)) / 2);
    }
  }
  walsh.sort((a, b) => a - b);
  const m = walsh.length;
  const mid = Math.floor(m / 2);
  const med =
    m % 2 === 1
      ? (walsh[mid] ?? 0)
      : ((walsh[mid - 1] ?? 0) + (walsh[mid] ?? 0)) / 2;
  const dec = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  return Number(med.toFixed(dec));
}

export const BUILTIN_RABBITMQ_SCYLLADB_FLUENTBIT_DAGSTER_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@RabbitmqQuorumQueueVerdict',
      description:
        'Classifies RabbitMQ Raft quorum queue unacked messages, Raft WAL commit latency ms & dead-lettered events/min into QUORUM-MINORITY-OR-DLX-STORM-RISK | FOLLOWER-LAG-OR-REDELIVERY-WATCH | RABBITMQ-QUORUM-DLX-CLEAN.',
      fn: (args) => rabbitmqQuorumQueueVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ScylladbShardTombstoneVerdict',
      description:
        'Classifies ScyllaDB per-shard pending compactions, p99 tombstones scanned per read & Seastar reactor utilization percentage into TOMBSTONE-STALL-OR-SHARD-SKEW-RISK | SSTABLE-BACKLOG-OR-REACTOR-WATCH | SCYLLADB-SHARD-ICS-HEALTHY.',
      fn: (args) => scylladbShardTombstoneVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@FluentbitBufferBackpressureVerdict',
      description:
        'Classifies Fluent Bit filesystem backlog chunk count, Mem_Buf_Limit usage percentage & dropped records/sec into BACKPRESSURE-STALL-OR-RECORD-DROP-RISK | CHUNK-BACKLOG-OR-RETRY-WATCH | FLUENTBIT-FS-BUFFER-CLEAN.',
      fn: (args) => fluentbitBufferBackpressureVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@DagsterAssetSensorVerdict',
      description:
        'Classifies Dagster software-defined asset freshness lag minutes, daemon sensor evaluation tick duration seconds & failed partition count into FRESHNESS-SLA-BREACH-OR-SENSOR-STALL-RISK | UPSTREAM-STALE-OR-TICK-WATCH | DAGSTER-ASSET-SENSOR-FRESH.',
      fn: (args) => dagsterAssetSensorVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@RabbitmqQuorumPolicyVerdict',
      description:
        'Audits a RabbitMQ quorum queue delivery policy spec for odd Raft quorum group size, at-least-once DLX, reject-publish backpressure & bounded delivery limits.',
      fn: (args) => rabbitmqQuorumPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@ScylladbCompactionPolicyVerdict',
      description:
        'Audits a ScyllaDB shard compaction & tombstone policy spec for ICS/TWCS/LCS strategy, repair cache bypass, >=24h gc_grace_seconds & bounded SSTable counts.',
      fn: (args) => scylladbCompactionPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@FluentbitBufferPolicyVerdict',
      description:
        'Audits a Fluent Bit buffer backpressure policy spec for filesystem chunk persistence, bounded Mem_Buf_Limit MB, storage.max_chunks_up & retry limits.',
      fn: (args) => fluentbitBufferPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@HodgesLehmannPseudomedianValue',
      description:
        'Computes prototype-safe Hodges & Lehmann (1963) pairwise Walsh-average pseudomedian location estimator median_{i<=j}((x_i + x_j)/2) over bounded (n <= 256) numeric or record arrays.',
      fn: (args) => hodgesLehmannPseudomedianValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
