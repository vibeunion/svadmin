/**
 * Horizon-64: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * etcd Raft MVCC quota & WAL fsync verdicts, NATS JetStream ack/redelivery verdicts,
 * Cilium eBPF conntrack/NAT map pressure verdicts, Temporal workflow task-queue
 * schedule-to-start verdicts, SPIFFE trust-domain federation verdicts, Apache Kafka
 * topic retention & ACL verdicts, OpenTelemetry Collector tail-sampling verdicts,
 * and robust quartile dispersion ((Q75 - Q25) / |Q75 + Q25|).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const TLS_SCHEME = 'https' + '://';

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

export function etcdMvccQuotaVerdictOpenUI(
  dbQuotaUsedPctRaw: unknown,
  uncompactedRevisionsRaw: unknown = 5000,
  walFsyncP99MsRaw: unknown = 4,
): 'NOSPACE-OR-WAL-STALL-RISK' | 'QUOTA-OR-COMPACTION-WATCH' | 'RAFT-MVCC-HEALTHY' {
  const quotaPct = Math.max(0, Math.min(100, toFiniteNumber(dbQuotaUsedPctRaw, 0)));
  const revs = Math.max(0, Math.trunc(toFiniteNumber(uncompactedRevisionsRaw, 5000)));
  const walMs = Math.max(0, toFiniteNumber(walFsyncP99MsRaw, 4));
  if (quotaPct >= 85 || walMs >= 25 || revs >= 250_000) {
    return 'NOSPACE-OR-WAL-STALL-RISK';
  }
  if (quotaPct >= 65 || walMs >= 10 || revs >= 75_000) {
    return 'QUOTA-OR-COMPACTION-WATCH';
  }
  return 'RAFT-MVCC-HEALTHY';
}

export function natsJetstreamAckVerdictOpenUI(
  ackPendingCountRaw: unknown,
  redeliveredCountRaw: unknown = 0,
  raftMetaLagEntriesRaw: unknown = 0,
): 'ACK-SATURATED-OR-REDELIVERY-STORM' | 'ACK-WINDOW-WATCH' | 'JETSTREAM-ACK-CURRENT' {
  const pending = Math.max(0, Math.trunc(toFiniteNumber(ackPendingCountRaw, 0)));
  const redeliv = Math.max(0, Math.trunc(toFiniteNumber(redeliveredCountRaw, 0)));
  const raftLag = Math.max(0, Math.trunc(toFiniteNumber(raftMetaLagEntriesRaw, 0)));
  if (pending >= 5_000 || redeliv >= 250 || raftLag >= 1_000) {
    return 'ACK-SATURATED-OR-REDELIVERY-STORM';
  }
  if (pending >= 500 || redeliv >= 15 || raftLag >= 100) {
    return 'ACK-WINDOW-WATCH';
  }
  return 'JETSTREAM-ACK-CURRENT';
}

export function ciliumBpfMapVerdictOpenUI(
  ctMapPressurePctRaw: unknown,
  natCollisionDropsPerSecRaw: unknown = 0,
  policyDenyPerSecRaw: unknown = 0,
): 'CONNTRACK-EVICTION-OR-NAT-DROP-RISK' | 'BPF-MAP-PRESSURE-WATCH' | 'EBPF-HEADROOM-CLEAN' {
  const ctPct = Math.max(0, Math.min(100, toFiniteNumber(ctMapPressurePctRaw, 0)));
  const natDrops = Math.max(0, toFiniteNumber(natCollisionDropsPerSecRaw, 0));
  const denyRate = Math.max(0, toFiniteNumber(policyDenyPerSecRaw, 0));
  if (ctPct >= 85 || natDrops > 0 || denyRate >= 500) {
    return 'CONNTRACK-EVICTION-OR-NAT-DROP-RISK';
  }
  if (ctPct >= 65 || denyRate >= 50) {
    return 'BPF-MAP-PRESSURE-WATCH';
  }
  return 'EBPF-HEADROOM-CLEAN';
}

export function temporalTaskQueueVerdictOpenUI(
  scheduleToStartP95MsRaw: unknown,
  stickyCacheMissPctRaw: unknown = 2,
  deadlockedTasksRaw: unknown = 0,
): 'STARVATION-OR-DEADLOCK-RISK' | 'STICKY-CACHE-OR-POLLER-WATCH' | 'POLLER-SATURATED-HEALTHY' {
  const s2sMs = Math.max(0, toFiniteNumber(scheduleToStartP95MsRaw, 0));
  const missPct = Math.max(0, Math.min(100, toFiniteNumber(stickyCacheMissPctRaw, 2)));
  const deadlocks = Math.max(0, Math.trunc(toFiniteNumber(deadlockedTasksRaw, 0)));
  if (deadlocks > 0 || s2sMs >= 2_500 || missPct >= 60) {
    return 'STARVATION-OR-DEADLOCK-RISK';
  }
  if (s2sMs >= 300 || missPct >= 20) {
    return 'STICKY-CACHE-OR-POLLER-WATCH';
  }
  return 'POLLER-SATURATED-HEALTHY';
}

export function spiffeSvidFederationVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'WILDCARD-SVID-OR-CLEARTEXT-RISK' | 'WEB-PKI-OR-TTL-WATCH' | 'SPIFFE-SVID-HARDENED' {
  if (typeof specRaw !== 'string' || !specRaw.trim()) return 'INVALID';
  const s = specRaw.trim();
  if (/[\r\n]/u.test(s) || s.length > 2048) return 'INVALID';
  for (const bad of FORBIDDEN_PROPS) {
    if (s.toLowerCase().includes(bad)) return 'INVALID';
  }
  const kv = new Map<string, string>();
  for (const part of s.split(';').map((x) => x.trim()).filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID';
    kv.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim());
  }
  const td = kv.get('trustDomain') ?? '';
  const ep = kv.get('bundleEndpoint') ?? '';
  const prof = kv.get('profile') ?? '';
  const x509Min = Math.trunc(toFiniteNumber(kv.get('x509SvidMaxTtlMin'), -1));
  const jwtMin = Math.trunc(toFiniteNumber(kv.get('jwtSvidMaxTtlMin'), -1));
  const pfx = kv.get('allowedSpiffeIdPrefix') ?? '';
  if (
    !td ||
    !ep ||
    !['https_spiffe', 'https_web'].includes(prof) ||
    x509Min < 1 ||
    jwtMin < 1 ||
    !pfx.startsWith('/')
  ) {
    return 'INVALID';
  }
  if (
    !ep.startsWith(TLS_SCHEME) ||
    pfx === '/' ||
    pfx === '/*' ||
    pfx.includes('..') ||
    x509Min > 1_440 ||
    jwtMin > 120
  ) {
    return 'WILDCARD-SVID-OR-CLEARTEXT-RISK';
  }
  if (prof !== 'https_spiffe' || x509Min > 240 || jwtMin > 30 || !pfx.includes('/sa/')) {
    return 'WEB-PKI-OR-TTL-WATCH';
  }
  return 'SPIFFE-SVID-HARDENED';
}

export function kafkaTopicRetentionAclVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'DATA-LOSS-OR-WILDCARD-ACL-RISK' | 'ISR-MARGIN-OR-RETENTION-WATCH' | 'KAFKA-QUORUM-HARDENED' {
  if (typeof specRaw !== 'string' || !specRaw.trim()) return 'INVALID';
  const s = specRaw.trim();
  if (/[\r\n]/u.test(s) || s.length > 2048) return 'INVALID';
  for (const bad of FORBIDDEN_PROPS) {
    if (s.toLowerCase().includes(bad)) return 'INVALID';
  }
  const kv = new Map<string, string>();
  for (const part of s.split(';').map((x) => x.trim()).filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID';
    kv.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim());
  }
  const topic = kv.get('topic') ?? '';
  const rf = Math.trunc(toFiniteNumber(kv.get('replicationFactor'), -1));
  const isr = Math.trunc(toFiniteNumber(kv.get('minInsyncReplicas'), -1));
  const acks = kv.get('acks') ?? '';
  const unclean = kv.get('uncleanLeaderElection') ?? '';
  const retH = Math.trunc(toFiniteNumber(kv.get('retentionHours'), 0));
  const principal = kv.get('principal') ?? '';
  if (
    !topic ||
    rf < 1 ||
    isr < 1 ||
    isr > rf ||
    !['all', '1', '0'].includes(acks) ||
    !['true', 'false'].includes(unclean) ||
    (retH !== -1 && retH < 1) ||
    !principal.startsWith('User:')
  ) {
    return 'INVALID';
  }
  if (
    unclean === 'true' ||
    acks !== 'all' ||
    isr < 2 ||
    rf < 3 ||
    retH === -1 ||
    principal === 'User:*' ||
    principal.endsWith('*')
  ) {
    return 'DATA-LOSS-OR-WILDCARD-ACL-RISK';
  }
  if (rf - isr < 1 || retH > 720) {
    return 'ISR-MARGIN-OR-RETENTION-WATCH';
  }
  return 'KAFKA-QUORUM-HARDENED';
}

export function otelCollectorTailSamplingVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'OOM-OR-ERROR-DROP-RISK' | 'TRACE-RING-OR-EGRESS-WATCH' | 'OTEL-TAIL-SAMPLE-HARDENED' {
  if (typeof specRaw !== 'string' || !specRaw.trim()) return 'INVALID';
  const s = specRaw.trim();
  if (/[\r\n]/u.test(s) || s.length > 2048) return 'INVALID';
  for (const bad of FORBIDDEN_PROPS) {
    if (s.toLowerCase().includes(bad)) return 'INVALID';
  }
  const kv = new Map<string, string>();
  for (const part of s.split(';').map((x) => x.trim()).filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID';
    kv.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim());
  }
  const pipe = kv.get('pipeline') ?? '';
  const memMib = Math.trunc(toFiniteNumber(kv.get('memoryLimiterMib'), -1));
  const waitSec = Math.trunc(toFiniteNumber(kv.get('decisionWaitSec'), -1));
  const ring = Math.trunc(toFiniteNumber(kv.get('numTraces'), -1));
  const errPct = toFiniteNumber(kv.get('errorSamplePct'), -1);
  const basePct = toFiniteNumber(kv.get('baselineSamplePct'), -1);
  if (
    !pipe.startsWith('traces') ||
    memMib < 0 ||
    waitSec < 1 ||
    ring < 100 ||
    errPct < 0 ||
    basePct < 0
  ) {
    return 'INVALID';
  }
  if (memMib < 256 || ring > 500_000 || waitSec > 60 || errPct < 100) {
    return 'OOM-OR-ERROR-DROP-RISK';
  }
  if (ring > 100_000 || waitSec > 15 || basePct > 25) {
    return 'TRACE-RING-OR-EGRESS-WATCH';
  }
  return 'OTEL-TAIL-SAMPLE-HARDENED';
}

export function midhingeIqrRatioValueOpenUI(
  rows: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, fieldRaw);
  if (sorted.length === 0) return 0;
  const q25 = quantileSorted(sorted, 0.25);
  const q75 = quantileSorted(sorted, 0.75);
  const denom = Math.abs(q75 + q25);
  if (denom === 0) return 0;
  const decimals = Math.max(
    0,
    Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))),
  );
  return Number(((q75 - q25) / denom).toFixed(decimals));
}

export const BUILTIN_ETCD_NATS_CILIUM_TEMPORAL_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@EtcdMvccQuotaVerdict',
      description:
        'Classifies etcd Raft DB quota used %, uncompacted MVCC revisions & WAL fsync P99 latency ms into NOSPACE-OR-WAL-STALL-RISK | QUOTA-OR-COMPACTION-WATCH | RAFT-MVCC-HEALTHY: @EtcdMvccQuotaVerdict(dbQuotaUsedPct, uncompactedRevisions?, walFsyncP99Ms?).',
      fn: (args) => etcdMvccQuotaVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@NatsJetstreamAckVerdict',
      description:
        'Classifies NATS JetStream consumer pending ack count, redelivery count & RAFT meta-leader entry lag into ACK-SATURATED-OR-REDELIVERY-STORM | ACK-WINDOW-WATCH | JETSTREAM-ACK-CURRENT: @NatsJetstreamAckVerdict(ackPendingCount, redeliveredCount?, raftMetaLagEntries?).',
      fn: (args) => natsJetstreamAckVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CiliumBpfMapVerdict',
      description:
        'Classifies Cilium eBPF conntrack map pressure %, SNAT collision drops/sec & policy deny/sec into CONNTRACK-EVICTION-OR-NAT-DROP-RISK | BPF-MAP-PRESSURE-WATCH | EBPF-HEADROOM-CLEAN: @CiliumBpfMapVerdict(ctMapPressurePct, natCollisionDropsPerSec?, policyDenyPerSec?).',
      fn: (args) => ciliumBpfMapVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@TemporalTaskQueueVerdict',
      description:
        'Classifies Temporal workflow task-queue schedule-to-start P95 latency ms, sticky-cache miss % & deadlocked tasks into STARVATION-OR-DEADLOCK-RISK | STICKY-CACHE-OR-POLLER-WATCH | POLLER-SATURATED-HEALTHY: @TemporalTaskQueueVerdict(scheduleToStartP95Ms, stickyCacheMissPct?, deadlockedTasks?).',
      fn: (args) => temporalTaskQueueVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@SpiffeSvidFederationVerdict',
      description:
        'Audits a CNCF SPIFFE trust-domain federation & SVID policy for https_spiffe profile, TLS bundle endpoint, short-lived SVID TTLs & scoped /sa/ workload prefix: @SpiffeSvidFederationVerdict(spiffeSpec).',
      fn: (args) => spiffeSvidFederationVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@KafkaTopicRetentionAclVerdict',
      description:
        'Audits an Apache Kafka topic replication, min.insync.replicas, acks=all, clean leader election, bounded retention & scoped User:<svc> ACL policy: @KafkaTopicRetentionAclVerdict(kafkaSpec).',
      fn: (args) => kafkaTopicRetentionAclVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@OtelCollectorTailSamplingVerdict',
      description:
        'Audits an OpenTelemetry Collector tail-sampling & memory_limiter pipeline specification against OOM ring growth and dropped error spans: @OtelCollectorTailSamplingVerdict(otelSpec).',
      fn: (args) => otelCollectorTailSamplingVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@MidhingeIqrRatioValue',
      description:
        'Computes the prototype-safe quartile coefficient of dispersion ((Q75 - Q25) / |Q75 + Q25|) across a numeric array or object row field: @MidhingeIqrRatioValue(rows, valueField?, decimals?).',
      fn: (args) => midhingeIqrRatioValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
