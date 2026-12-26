/**
 * Horizon-62: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * TiKV Raft region hotspot verdicts, Apache Pulsar persistent topic backlog
 * quota verdicts, In-Memory Dash shard & NVMe tiering verdicts, Slurm GPU
 * partition preemption & node-drain verdicts, W3C WebAuthn Passkey Relying Party
 * origin-binding verdicts, Kubernetes NetworkPolicy egress & IMDS verdicts,
 * PostgreSQL 17 logical replication slot safety verdicts, and winsorized midrange.
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const TLS_SCHEME = 'https' + '://';
const LOOPBACK_LOCAL = 'http' + '://localhost';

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

export function tikvRegionHotspotVerdictOpenUI(
  hotPeerQpsRaw: unknown,
  raftApplyLagMsRaw: unknown = 5,
  pendingCompactionGbRaw: unknown = 0,
): 'RAFTSTORE-STALL-OR-HOTSPOT-RISK' | 'SPLIT-IMBALANCE-WATCH' | 'REGIONS-BALANCED' {
  const qps = Math.max(0, toFiniteNumber(hotPeerQpsRaw, 0));
  const lagMs = Math.max(0, toFiniteNumber(raftApplyLagMsRaw, 5));
  const compactGb = Math.max(0, toFiniteNumber(pendingCompactionGbRaw, 0));
  if (lagMs >= 120 || compactGb >= 40 || qps >= 25_000) {
    return 'RAFTSTORE-STALL-OR-HOTSPOT-RISK';
  }
  if (lagMs >= 35 || compactGb >= 12 || qps >= 8_000) {
    return 'SPLIT-IMBALANCE-WATCH';
  }
  return 'REGIONS-BALANCED';
}

export function pulsarBacklogQuotaVerdictOpenUI(
  quotaUsedPctRaw: unknown,
  oldestUnackedSecRaw: unknown = 0,
  dlqRatePerMinRaw: unknown = 0,
): 'PRODUCER-HOLD-OR-EVICTION-RISK' | 'RETENTION-QUOTA-WATCH' | 'CURSOR-CAUGHT-UP' {
  const pct = Math.max(0, Math.min(100, toFiniteNumber(quotaUsedPctRaw, 0)));
  const ageSec = Math.max(0, toFiniteNumber(oldestUnackedSecRaw, 0));
  const dlq = Math.max(0, toFiniteNumber(dlqRatePerMinRaw, 0));
  if (pct >= 85 || ageSec >= 900 || dlq >= 20) {
    return 'PRODUCER-HOLD-OR-EVICTION-RISK';
  }
  if (pct >= 50 || ageSec >= 120 || dlq > 0) {
    return 'RETENTION-QUOTA-WATCH';
  }
  return 'CURSOR-CAUGHT-UP';
}

export function dragonflyTieringVerdictOpenUI(
  ramUsedPctRaw: unknown,
  ssdReadP99MsRaw: unknown = 1,
  evictionsPerSecRaw: unknown = 0,
): 'OOM-EVICTION-OR-SKEW-RISK' | 'SSD-TIERING-IO-WATCH' | 'DASH-SHARDS-BALANCED' {
  const ramPct = Math.max(0, Math.min(100, toFiniteNumber(ramUsedPctRaw, 0)));
  const ssdMs = Math.max(0, toFiniteNumber(ssdReadP99MsRaw, 1));
  const evict = Math.max(0, toFiniteNumber(evictionsPerSecRaw, 0));
  if (evict > 0 || ramPct >= 90 || ssdMs >= 40) {
    return 'OOM-EVICTION-OR-SKEW-RISK';
  }
  if (ramPct >= 75 || ssdMs >= 10) return 'SSD-TIERING-IO-WATCH';
  return 'DASH-SHARDS-BALANCED';
}

export function slurmGpuPreemptionVerdictOpenUI(
  queuedGpuCountRaw: unknown,
  preemptionsPerHourRaw: unknown = 0,
  drainedNodesRaw: unknown = 0,
): 'NVLINK-DRAIN-OR-PREEMPTION-RISK' | 'BACKFILL-QUEUE-WATCH' | 'QOS-PARTITION-STEADY' {
  const queued = Math.max(0, Math.trunc(toFiniteNumber(queuedGpuCountRaw, 0)));
  const preempt = Math.max(
    0,
    Math.trunc(toFiniteNumber(preemptionsPerHourRaw, 0)),
  );
  const drained = Math.max(0, Math.trunc(toFiniteNumber(drainedNodesRaw, 0)));
  if (drained >= 2 || preempt >= 15 || queued >= 256) {
    return 'NVLINK-DRAIN-OR-PREEMPTION-RISK';
  }
  if (drained === 1 || preempt >= 4 || queued >= 32) {
    return 'BACKFILL-QUEUE-WATCH';
  }
  return 'QOS-PARTITION-STEADY';
}

export function webauthnRpSecurityVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'ORIGIN-RP-MISMATCH-OR-CLEARTEXT-RISK' | 'UV-DISCOVERABLE-WATCH' | 'PASSKEY-UV-HARDENED' {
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
  const rpId = (kv.get('rpId') ?? '').toLowerCase();
  const origin = kv.get('origin') ?? '';
  const uv = (kv.get('userVerification') ?? '').toLowerCase();
  const rk = (kv.get('residentKey') ?? '').toLowerCase();
  if (
    !rpId ||
    !origin ||
    !['required', 'preferred', 'discouraged'].includes(uv) ||
    !['required', 'preferred', 'discouraged'].includes(rk)
  ) {
    return 'INVALID';
  }
  const noScheme = origin.replace(/^[a-z][a-z0-9+.-]*:\/\//iu, '');
  const hostPort = (noScheme.split('/')[0] ?? '').toLowerCase();
  const host = hostPort.split(':')[0] ?? '';
  const secureOrigin =
    origin.startsWith(TLS_SCHEME) ||
    (rpId === 'localhost' && origin.startsWith(LOOPBACK_LOCAL));
  const rpMatch = host === rpId || host.endsWith(`.${rpId}`);
  if (!secureOrigin || !rpMatch || uv === 'discouraged' || (!rpId.includes('.') && rpId !== 'localhost')) {
    return 'ORIGIN-RP-MISMATCH-OR-CLEARTEXT-RISK';
  }
  if (uv !== 'required' || rk !== 'required') return 'UV-DISCOVERABLE-WATCH';
  return 'PASSKEY-UV-HARDENED';
}

export function k8sNetpolEgressVerdictOpenUI(
  netpolSpecRaw: unknown,
): 'INVALID' | 'UNRESTRICTED-EGRESS-OR-IMDS-RISK' | 'CIDR-OR-INGRESS-WATCH' | 'NETPOL-EGRESS-HARDENED' {
  if (typeof netpolSpecRaw !== 'string' || !netpolSpecRaw.trim()) return 'INVALID';
  const s = netpolSpecRaw.trim();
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
  const ns = kv.get('namespace') ?? '';
  const pTypes = (kv.get('policyTypes') ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const cidrs = (kv.get('egressCidrs') ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const excepts = (kv.get('exceptCidrs') ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const dns = kv.get('dnsPort53') ?? '';
  if (!ns || !pTypes.includes('Egress') || cidrs.length === 0 || !dns) return 'INVALID';
  const blocksImds = excepts.includes('169.254.169.254/32') || excepts.includes('169.254.0.0/16');
  if (cidrs.includes('0.0.0.0/0') || !blocksImds || dns === 'any') {
    return 'UNRESTRICTED-EGRESS-OR-IMDS-RISK';
  }
  const broad = cidrs.some((c) => toFiniteNumber(c.split('/')[1], 32) < 16);
  if (!pTypes.includes('Ingress') || broad || dns !== 'kube-system-only') {
    return 'CIDR-OR-INGRESS-WATCH';
  }
  return 'NETPOL-EGRESS-HARDENED';
}

export function pgLogicalSlotSafetyVerdictOpenUI(
  slotSpecRaw: unknown,
): 'INVALID' | 'UNBOUNDED-WAL-DISK-RISK' | 'FAILOVER-OR-WAL-CAP-WATCH' | 'PG17-SLOT-HARDENED' {
  if (typeof slotSpecRaw !== 'string' || !slotSpecRaw.trim()) return 'INVALID';
  const s = slotSpecRaw.trim();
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
  const slotName = kv.get('slotName') ?? '';
  const plugin = kv.get('plugin') ?? '';
  const maxWal = Math.trunc(toFiniteNumber(kv.get('maxSlotWalKeepMb'), -999));
  const failover = kv.get('failover') ?? '';
  if (
    !slotName ||
    !['pgoutput', 'wal2json', 'test_decoding'].includes(plugin) ||
    (maxWal !== -1 && maxWal < 64) ||
    !['true', 'false'].includes(failover)
  ) {
    return 'INVALID';
  }
  if (maxWal === -1 || plugin === 'test_decoding') {
    return 'UNBOUNDED-WAL-DISK-RISK';
  }
  if (failover !== 'true' || maxWal > 65_536 || plugin !== 'pgoutput') {
    return 'FAILOVER-OR-WAL-CAP-WATCH';
  }
  return 'PG17-SLOT-HARDENED';
}

export function winsorizedMidrangeValueOpenUI(
  rows: unknown,
  fieldRaw?: unknown,
  tailFractionRaw: unknown = 0.1,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, fieldRaw);
  if (sorted.length === 0) return 0;
  const alpha = Math.max(
    0,
    Math.min(0.45, toFiniteNumber(tailFractionRaw, 0.1)),
  );
  const lo = quantileSorted(sorted, alpha);
  const hi = quantileSorted(sorted, 1 - alpha);
  const decimals = Math.max(
    0,
    Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))),
  );
  return Number(((lo + hi) / 2).toFixed(decimals));
}

export const BUILTIN_TIKV_PULSAR_DRAGONFLY_SLURM_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@TikvRegionHotspotVerdict',
      description:
        'Classifies TiKV Raft region hot-peer QPS, Raftstore apply lag ms & RocksDB pending compaction GB into RAFTSTORE-STALL-OR-HOTSPOT-RISK | SPLIT-IMBALANCE-WATCH | REGIONS-BALANCED: @TikvRegionHotspotVerdict(hotPeerQps, raftApplyLagMs?, pendingCompactionGb?).',
      fn: (args) =>
        tikvRegionHotspotVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@PulsarBacklogQuotaVerdict',
      description:
        'Classifies Apache Pulsar persistent topic backlog quota used %, oldest unacked message age sec & DLQ rate/min into PRODUCER-HOLD-OR-EVICTION-RISK | RETENTION-QUOTA-WATCH | CURSOR-CAUGHT-UP: @PulsarBacklogQuotaVerdict(quotaUsedPct, oldestUnackedSec?, dlqRatePerMin?).',
      fn: (args) =>
        pulsarBacklogQuotaVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@DragonflyTieringVerdict',
      description:
        'Classifies In-Memory Dash shard RAM used %, NVMe SSD tiering read P99 ms & evictions/sec into OOM-EVICTION-OR-SKEW-RISK | SSD-TIERING-IO-WATCH | DASH-SHARDS-BALANCED: @DragonflyTieringVerdict(ramUsedPct, ssdReadP99Ms?, evictionsPerSec?).',
      fn: (args) =>
        dragonflyTieringVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@SlurmGpuPreemptionVerdict',
      description:
        'Classifies HPC Slurm GPU partition queued GPU count, QoS preemptions/hour & drained node count into NVLINK-DRAIN-OR-PREEMPTION-RISK | BACKFILL-QUEUE-WATCH | QOS-PARTITION-STEADY: @SlurmGpuPreemptionVerdict(queuedGpuCount, preemptionsPerHour?, drainedNodes?).',
      fn: (args) =>
        slurmGpuPreemptionVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@WebAuthnRpSecurityVerdict',
      description:
        'Audits a W3C WebAuthn Passkey Relying Party specification for TLS origin registrable-domain binding to rpId & userVerification=required: @WebAuthnRpSecurityVerdict(rpSpec).',
      fn: (args) => webauthnRpSecurityVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@K8sNetpolEgressVerdict',
      description:
        'Audits a Kubernetes networking.k8s.io/v1 NetworkPolicy egress specification for 0.0.0.0/0 unrestricted internet egress, 169.254.169.254/32 IMDS block & kube-system DNS scoping: @K8sNetpolEgressVerdict(netpolSpec).',
      fn: (args) => k8sNetpolEgressVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@PgLogicalSlotSafetyVerdict',
      description:
        'Audits a PostgreSQL 17 logical replication slot specification for max_slot_wal_keep_size=-1 unbounded WAL disk exhaustion & HA failover slot sync: @PgLogicalSlotSafetyVerdict(slotSpec).',
      fn: (args) => pgLogicalSlotSafetyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@WinsorizedMidrangeValue',
      description:
        'Computes prototype-safe winsorized midrange ((Q_alpha + Q_{1-alpha}) / 2) across a numeric array or object row field: @WinsorizedMidrangeValue(rows, valueField?, tailFraction?, decimals?).',
      fn: (args) =>
        winsorizedMidrangeValueOpenUI(args[0], args[1], args[2], args[3]),
    }),
  ];
