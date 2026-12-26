/**
 * Horizon-61: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * ClickHouse MergeTree active parts backlog verdicts, CNCF Vitess VReplication
 * lag & vdiff verdicts, Distributed SQL range leaseholder & HLC clock offset
 * verdicts, Ray cluster placement-group & object-store spill verdicts, OAuth 2.1
 * PKCE S256 grant verdicts, Kubernetes PDB node-drain deadlock verdicts,
 * ClickHouse MergeTree ORDER BY key verdicts, and Tukey midhinge estimator.
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const TLS_SCHEME = 'https' + '://';
const LOOPBACK_V4 = 'http' + '://127.0.0.1:';
const LOOPBACK_LOCAL = 'http' + '://localhost:';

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

export function clickhousePartsBacklogVerdictOpenUI(
  activePartsRaw: unknown,
  mergeThroughputMbsRaw: unknown = 200,
  pendingMutationsRaw: unknown = 0,
): 'TOO-MANY-PARTS-RISK' | 'MUTATION-BACKLOG-WATCH' | 'MERGE-POOL-HEALTHY' {
  const parts = Math.max(0, Math.trunc(toFiniteNumber(activePartsRaw, 0)));
  const mbs = Math.max(0, toFiniteNumber(mergeThroughputMbsRaw, 200));
  const muts = Math.max(0, Math.trunc(toFiniteNumber(pendingMutationsRaw, 0)));
  if (parts >= 250 || muts >= 30 || (parts >= 120 && mbs < 20)) {
    return 'TOO-MANY-PARTS-RISK';
  }
  if (parts >= 80 || muts >= 5 || mbs < 50) {
    return 'MUTATION-BACKLOG-WATCH';
  }
  return 'MERGE-POOL-HEALTHY';
}

export function vitessVreplicationLagVerdictOpenUI(
  lagSecRaw: unknown,
  vdiffMismatchesRaw: unknown = 0,
  copyPctRaw: unknown = 100,
): 'VDIFF-OR-STALL-RISK' | 'COPY-CATCHUP-WATCH' | 'VREPLICATION-CAUGHT-UP' {
  const lag = Math.max(0, toFiniteNumber(lagSecRaw, 0));
  const mismatches = Math.max(
    0,
    Math.trunc(toFiniteNumber(vdiffMismatchesRaw, 0)),
  );
  const copyPct = Math.max(0, Math.min(100, toFiniteNumber(copyPctRaw, 100)));
  if (mismatches > 0 || lag >= 60) return 'VDIFF-OR-STALL-RISK';
  if (lag >= 10 || copyPct < 100) return 'COPY-CATCHUP-WATCH';
  return 'VREPLICATION-CAUGHT-UP';
}

export function cockroachRangeLeaseVerdictOpenUI(
  leaseSkewPctRaw: unknown,
  underReplicatedRaw: unknown = 0,
  clockOffsetMsRaw: unknown = 10,
): 'UNDER-REPLICATED-OR-HLC-RISK' | 'CLOCK-OR-LEASE-SKEW-WATCH' | 'LEASE-QUORUM-BALANCED' {
  const skew = Math.max(0, toFiniteNumber(leaseSkewPctRaw, 0));
  const underRep = Math.max(
    0,
    Math.trunc(toFiniteNumber(underReplicatedRaw, 0)),
  );
  const hlcMs = Math.max(0, toFiniteNumber(clockOffsetMsRaw, 10));
  if (underRep > 0 || hlcMs >= 150 || skew >= 30) {
    return 'UNDER-REPLICATED-OR-HLC-RISK';
  }
  if (hlcMs >= 60 || skew >= 12) return 'CLOCK-OR-LEASE-SKEW-WATCH';
  return 'LEASE-QUORUM-BALANCED';
}

export function rayPlacementPendingVerdictOpenUI(
  pendingBundlesRaw: unknown,
  objectStoreSpillPctRaw: unknown = 0,
  gcsScheduleMsRaw: unknown = 10,
): 'UNSCHEDULABLE-OR-SPILL-RISK' | 'SCALEUP-OR-PLASMA-WATCH' | 'PLACEMENT-SCHEDULED' {
  const pending = Math.max(0, Math.trunc(toFiniteNumber(pendingBundlesRaw, 0)));
  const spill = Math.max(
    0,
    Math.min(100, toFiniteNumber(objectStoreSpillPctRaw, 0)),
  );
  const gcsMs = Math.max(0, toFiniteNumber(gcsScheduleMsRaw, 10));
  if (pending >= 16 || spill >= 80 || gcsMs >= 500) {
    return 'UNSCHEDULABLE-OR-SPILL-RISK';
  }
  if (pending >= 2 || spill >= 40 || gcsMs >= 100) {
    return 'SCALEUP-OR-PLASMA-WATCH';
  }
  return 'PLACEMENT-SCHEDULED';
}

export function oauth2PkceGrantVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'PKCE-DOWNGRADE-OR-REDIRECT-RISK' | 'TTL-ROTATION-WATCH' | 'OAUTH21-S256-HARDENED' {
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
  const clientType = (kv.get('clientType') ?? '').toLowerCase();
  const pkce = kv.get('pkce') ?? '';
  const redirect = kv.get('redirectUri') ?? '';
  const rot = (kv.get('refreshRotation') ?? '').toLowerCase();
  const ttl = toFiniteNumber(kv.get('accessTtlSec'), -1);
  if (
    !['public', 'confidential'].includes(clientType) ||
    !['S256', 'plain', 'none'].includes(pkce) ||
    !redirect ||
    !['reuse_detect', 'rotating', 'static'].includes(rot) ||
    ttl < 60
  ) {
    return 'INVALID';
  }
  const safeRedirect =
    (redirect.startsWith(TLS_SCHEME) ||
      redirect.startsWith(LOOPBACK_V4) ||
      redirect.startsWith(LOOPBACK_LOCAL)) &&
    !redirect.includes('*') &&
    !redirect.includes('#');
  if (pkce !== 'S256' || !safeRedirect || (clientType === 'public' && rot === 'static')) {
    return 'PKCE-DOWNGRADE-OR-REDIRECT-RISK';
  }
  if (ttl > 1800 || rot !== 'reuse_detect') return 'TTL-ROTATION-WATCH';
  return 'OAUTH21-S256-HARDENED';
}

export function k8sPdbDrainSafetyVerdictOpenUI(
  pdbSpecRaw: unknown,
): 'INVALID' | 'DRAIN-DEADLOCK-ZERO-DISRUPTION' | 'EVICTION-GATE-WATCH' | 'PDB-DRAIN-SAFE' {
  if (typeof pdbSpecRaw !== 'string' || !pdbSpecRaw.trim()) return 'INVALID';
  const s = pdbSpecRaw.trim();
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
  const replicas = Math.trunc(toFiniteNumber(kv.get('replicas'), -1));
  const budget = kv.get('budget') ?? '';
  const eviction = kv.get('unhealthyEviction') ?? 'IfHealthyBudget';
  const colon = budget.indexOf(':');
  if (replicas < 1 || colon <= 0) return 'INVALID';
  const mode = budget.slice(0, colon).trim();
  const rawVal = budget.slice(colon + 1).trim();
  let disruptions: number;
  if (rawVal.endsWith('%')) {
    const pct = toFiniteNumber(rawVal.slice(0, -1), -1);
    if (pct < 0 || pct > 100) return 'INVALID';
    disruptions =
      mode === 'minAvailable'
        ? Math.max(0, replicas - Math.ceil((replicas * pct) / 100))
        : Math.floor((replicas * pct) / 100);
  } else {
    const cnt = Math.trunc(toFiniteNumber(rawVal, -1));
    if (cnt < 0 || cnt > replicas) return 'INVALID';
    disruptions = mode === 'minAvailable' ? Math.max(0, replicas - cnt) : cnt;
  }
  if (disruptions <= 0 || replicas <= 1) return 'DRAIN-DEADLOCK-ZERO-DISRUPTION';
  if (disruptions === 1 || eviction === 'IfHealthyBudget') {
    return 'EVICTION-GATE-WATCH';
  }
  return 'PDB-DRAIN-SAFE';
}

export function clickhouseOrderKeyVerdictOpenUI(
  ddlSpecRaw: unknown,
): 'INVALID' | 'PART-EXPLOSION-OR-UUID-PREFIX-RISK' | 'PARTITION-GRANULARITY-WATCH' | 'MERGETREE-HARDENED' {
  if (typeof ddlSpecRaw !== 'string' || !ddlSpecRaw.trim()) return 'INVALID';
  const s = ddlSpecRaw.trim();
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
  const engine = kv.get('engine') ?? '';
  const partBy = kv.get('partitionBy') ?? '';
  const cols = (kv.get('orderBy') ?? '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);
  const gran = Math.trunc(toFiniteNumber(kv.get('indexGranularity'), -1));
  const ttl = Math.trunc(toFiniteNumber(kv.get('ttlDays'), -1));
  if (!engine.endsWith('MergeTree') || !partBy || cols.length === 0 || gran < 64 || ttl < 0) {
    return 'INVALID';
  }
  const firstCol = cols[0] ?? '';
  if (
    /(?:^|_)(?:uuid|guid|trace_id|span_id|request_id|event_id|hash|nonce)$/iu.test(firstCol) ||
    /toStartOf(?:Hour|Minute|Second)|toUnixTimestamp/iu.test(partBy) ||
    gran < 1024
  ) {
    return 'PART-EXPLOSION-OR-UUID-PREFIX-RISK';
  }
  if (!/toYYYYMM\(/u.test(partBy) || gran !== 8192 || ttl === 0 || cols.length < 2) {
    return 'PARTITION-GRANULARITY-WATCH';
  }
  return 'MERGETREE-HARDENED';
}

export function trimmedMidhingeValueOpenUI(
  rows: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, fieldRaw);
  if (sorted.length === 0) return 0;
  const q25 = quantileSorted(sorted, 0.25);
  const q75 = quantileSorted(sorted, 0.75);
  const decimals = Math.max(
    0,
    Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))),
  );
  return Number(((q25 + q75) / 2).toFixed(decimals));
}

export const BUILTIN_CLICKHOUSE_VITESS_COCKROACH_RAY_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@ClickhousePartsBacklogVerdict',
      description:
        'Classifies ClickHouse MergeTree active parts per partition, background merge throughput MB/s & pending mutations into TOO-MANY-PARTS-RISK | MUTATION-BACKLOG-WATCH | MERGE-POOL-HEALTHY: @ClickhousePartsBacklogVerdict(activeParts, mergeThroughputMbs?, pendingMutations?).',
      fn: (args) =>
        clickhousePartsBacklogVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@VitessVreplicationLagVerdict',
      description:
        'Classifies CNCF Vitess VReplication lag sec, vdiff mismatched rows & copy progress % into VDIFF-OR-STALL-RISK | COPY-CATCHUP-WATCH | VREPLICATION-CAUGHT-UP: @VitessVreplicationLagVerdict(lagSec, vdiffMismatches?, copyPct?).',
      fn: (args) =>
        vitessVreplicationLagVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CockroachRangeLeaseVerdict',
      description:
        'Classifies Distributed SQL range leaseholder skew %, under-replicated ranges & HLC clock offset ms into UNDER-REPLICATED-OR-HLC-RISK | CLOCK-OR-LEASE-SKEW-WATCH | LEASE-QUORUM-BALANCED: @CockroachRangeLeaseVerdict(leaseSkewPct, underReplicated?, clockOffsetMs?).',
      fn: (args) =>
        cockroachRangeLeaseVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@RayPlacementPendingVerdict',
      description:
        'Classifies Ray cluster pending placement-group bundles, Plasma object-store spill % & GCS schedule latency ms into UNSCHEDULABLE-OR-SPILL-RISK | SCALEUP-OR-PLASMA-WATCH | PLACEMENT-SCHEDULED: @RayPlacementPendingVerdict(pendingBundles, objectStoreSpillPct?, gcsScheduleMs?).',
      fn: (args) =>
        rayPlacementPendingVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@OAuth2PkceGrantVerdict',
      description:
        'Audits an OAuth 2.1 client grant specification for S256 PKCE enforcement, TLS/loopback redirect URI safety & refresh token rotation: @OAuth2PkceGrantVerdict(grantSpec).',
      fn: (args) => oauth2PkceGrantVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@K8sPdbDrainSafetyVerdict',
      description:
        'Audits a Kubernetes policy/v1 PodDisruptionBudget specification for allowedDisruptions === 0 node-drain deadlock risk & AlwaysAllow eviction policy: @K8sPdbDrainSafetyVerdict(pdbSpec).',
      fn: (args) => k8sPdbDrainSafetyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@ClickhouseOrderKeyVerdict',
      description:
        'Evaluates a ClickHouse MergeTree DDL specification for leading UUID key anti-pattern, sub-day partition explosion & index_granularity: @ClickhouseOrderKeyVerdict(ddlSpec).',
      fn: (args) => clickhouseOrderKeyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@TrimmedMidhingeValue',
      description:
        'Computes prototype-safe Tukey midhinge ((Q0.25 + Q0.75) / 2) across a numeric array or object row field: @TrimmedMidhingeValue(rows, valueField?, decimals?).',
      fn: (args) => trimmedMidhingeValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
