/**
 * Horizon-60: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * CNCF Dapr virtual actor placement skew verdicts, LanceDB IVF-PQ recall drift
 * verdicts, Redpanda rack partition skew verdicts, Kubernetes CoreDNS SERVFAIL
 * storm verdicts, Gateway API GEP-1742 HTTPRoute timeout verdicts, WireGuard
 * peer tunnel verdicts, OpenAPI 3.1 webhook callback security verdicts, and
 * P90/P50 decile tail amplification ratio estimator.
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

export function daprActorSkewVerdictOpenUI(
  vnodeSkewPctRaw: unknown,
  rebalanceLockMsRaw: unknown,
  turnQueueDepthRaw?: unknown,
): 'TURN-QUEUE-HOTSPOT' | 'REBALANCE-LOCK-WATCH' | 'VNODE-BALANCED' {
  const skew = Math.max(0, toFiniteNumber(vnodeSkewPctRaw, 0));
  const lockMs = Math.max(0, toFiniteNumber(rebalanceLockMsRaw, 0));
  const qDepth = Math.max(0, Math.trunc(toFiniteNumber(turnQueueDepthRaw, 0)));
  if (skew >= 25 || qDepth >= 200 || lockMs >= 3000) {
    return 'TURN-QUEUE-HOTSPOT';
  }
  if (skew >= 10 || qDepth >= 50 || lockMs >= 800) {
    return 'REBALANCE-LOCK-WATCH';
  }
  return 'VNODE-BALANCED';
}

export function lancedbRecallDriftVerdictOpenUI(
  recallAt10PctRaw: unknown,
  unindexedFragmentsRaw: unknown,
  p99QueryMsRaw?: unknown,
): 'ANN-RECALL-DEGRADED' | 'FRAGMENT-COMPACTION-WATCH' | 'IVFPQ-RECALL-LOCKED' {
  const recall = toFiniteNumber(recallAt10PctRaw, 0);
  const frags = Math.max(0, Math.trunc(toFiniteNumber(unindexedFragmentsRaw, 0)));
  const p99 = Math.max(0, toFiniteNumber(p99QueryMsRaw, 0));
  if (recall < 90 || frags >= 64 || p99 >= 80) {
    return 'ANN-RECALL-DEGRADED';
  }
  if (recall < 95 || frags >= 16 || p99 >= 30) {
    return 'FRAGMENT-COMPACTION-WATCH';
  }
  return 'IVFPQ-RECALL-LOCKED';
}

export function redpandaRackSkewVerdictOpenUI(
  leaderSkewPctRaw: unknown,
  rackViolationsRaw: unknown,
  tieredUploadLagMbRaw?: unknown,
): 'RACK-QUORUM-VIOLATION' | 'TIERED-UPLOAD-LAG' | 'RACK-QUORUM-BALANCED' {
  const skew = Math.max(0, toFiniteNumber(leaderSkewPctRaw, 0));
  const violations = Math.max(0, Math.trunc(toFiniteNumber(rackViolationsRaw, 0)));
  const lagMb = Math.max(0, toFiniteNumber(tieredUploadLagMbRaw, 0));
  if (violations > 0 || skew >= 30 || lagMb >= 512) {
    return 'RACK-QUORUM-VIOLATION';
  }
  if (skew >= 12 || lagMb >= 100) {
    return 'TIERED-UPLOAD-LAG';
  }
  return 'RACK-QUORUM-BALANCED';
}

export function corednsServfailVerdictOpenUI(
  servfailRatePctRaw: unknown,
  ndotsAmpRatioRaw: unknown,
  cacheHitPctRaw?: unknown,
): 'SERVFAIL-STORM-RISK' | 'NDOTS-AMPLIFICATION-WATCH' | 'RESOLVER-HEALTHY' {
  const servfail = Math.max(0, toFiniteNumber(servfailRatePctRaw, 0));
  const ndots = Math.max(1, toFiniteNumber(ndotsAmpRatioRaw, 1));
  const hitPct = toFiniteNumber(cacheHitPctRaw, 95);
  if (servfail >= 2 || ndots >= 4 || hitPct < 60) {
    return 'SERVFAIL-STORM-RISK';
  }
  if (servfail >= 0.5 || ndots >= 2.2 || hitPct < 85) {
    return 'NDOTS-AMPLIFICATION-WATCH';
  }
  return 'RESOLVER-HEALTHY';
}

export function gatewayHttpRouteTimeoutVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'BACKEND-EXCEEDS-REQUEST' | 'CANARY-TIMEOUT-WATCH' | 'GEP1742-HARDENED' {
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
  const reqMs = toFiniteNumber(kv.get('requestTimeoutMs'), -1);
  const backMs = toFiniteNumber(kv.get('backendTimeoutMs'), -1);
  const path = kv.get('path') ?? '';
  if (reqMs < 50 || backMs < 0 || !path.startsWith('/')) return 'INVALID';
  if (backMs > reqMs || path === '/') return 'BACKEND-EXCEEDS-REQUEST';
  if (backMs === 0 || backMs > reqMs * 0.85) return 'CANARY-TIMEOUT-WATCH';
  return 'GEP1742-HARDENED';
}

export function wireGuardPeerTunnelVerdictOpenUI(
  peerSpecRaw: unknown,
): 'INVALID' | 'FULL-TUNNEL-WILDCARD-RISK' | 'PSK-KEEPALIVE-WATCH' | 'WG-MESH-HARDENED' {
  if (typeof peerSpecRaw !== 'string' || !peerSpecRaw.trim()) return 'INVALID';
  const s = peerSpecRaw.trim();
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
  const pubKey = kv.get('publicKey') ?? '';
  const allowed = kv.get('allowedIPs') ?? '';
  const psk = (kv.get('psk') ?? 'none').toLowerCase();
  const keepalive = toFiniteNumber(kv.get('keepaliveSec'), -1);
  if (!/^[A-Za-z0-9+/]{43}=$/u.test(pubKey) || !allowed || keepalive < 0) {
    return 'INVALID';
  }
  if (allowed.includes('/0')) return 'FULL-TUNNEL-WILDCARD-RISK';
  if (!['enabled', 'required'].includes(psk) || keepalive < 15 || keepalive > 60) {
    return 'PSK-KEEPALIVE-WATCH';
  }
  return 'WG-MESH-HARDENED';
}

export function openApiWebhookSecurityVerdictOpenUI(
  webhookSpecRaw: unknown,
): 'INVALID' | 'UNSIGNED-OR-CLEARTEXT-RISK' | 'IDEMPOTENCY-RETRY-WATCH' | 'OAS31-WEBHOOK-HARDENED' {
  if (typeof webhookSpecRaw !== 'string' || !webhookSpecRaw.trim()) {
    return 'INVALID';
  }
  const s = webhookSpecRaw.trim();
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
  const expr = kv.get('expr') ?? '';
  const scheme = (kv.get('scheme') ?? '').toLowerCase();
  const sig = (kv.get('sigHeader') ?? '').toLowerCase();
  const idemp = (kv.get('idempotencyHeader') ?? '').toLowerCase();
  const retries = toFiniteNumber(kv.get('maxRetries'), -1);
  if (!expr.startsWith('{$') || !['tls', 'cleartext'].includes(scheme) || retries < 0) {
    return 'INVALID';
  }
  if (scheme === 'cleartext' || !sig || sig === 'none' || expr.startsWith('{$request.query.')) {
    return 'UNSIGNED-OR-CLEARTEXT-RISK';
  }
  if (!idemp || idemp === 'none' || retries === 0 || retries > 8) {
    return 'IDEMPOTENCY-RETRY-WATCH';
  }
  return 'OAS31-WEBHOOK-HARDENED';
}

export function decileTailRatioValueOpenUI(
  rows: unknown,
  fieldRaw?: unknown,
): number {
  const sorted = extractSortedSeries(rows, fieldRaw);
  if (sorted.length < 2) return 0;
  const p50 = quantileSorted(sorted, 0.5);
  const p90 = quantileSorted(sorted, 0.9);
  if (p50 <= 0) return 0;
  return Number((p90 / p50).toFixed(4));
}

export const BUILTIN_DAPR_LANCEDB_REDPANDA_COREDNS_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@DaprActorSkewVerdict',
      description:
        'Classifies CNCF Dapr virtual actor placement ring VNode skew %, rebalance lock ms & turn queue depth into TURN-QUEUE-HOTSPOT | REBALANCE-LOCK-WATCH | VNODE-BALANCED: @DaprActorSkewVerdict(vnodeSkewPct, rebalanceLockMs, turnQueueDepth?).',
      fn: (args) =>
        daprActorSkewVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@LancedbRecallDriftVerdict',
      description:
        'Classifies LanceDB IVF-PQ Recall@10 %, unindexed delta fragments & P99 query latency ms into ANN-RECALL-DEGRADED | FRAGMENT-COMPACTION-WATCH | IVFPQ-RECALL-LOCKED: @LancedbRecallDriftVerdict(recallAt10Pct, unindexedFragments, p99QueryMs?).',
      fn: (args) =>
        lancedbRecallDriftVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@RedpandaRackSkewVerdict',
      description:
        'Classifies Redpanda Raft leader skew %, cross-AZ rack constraint violations & tiered object-storage upload lag MB into RACK-QUORUM-VIOLATION | TIERED-UPLOAD-LAG | RACK-QUORUM-BALANCED: @RedpandaRackSkewVerdict(leaderSkewPct, rackViolations, tieredUploadLagMb?).',
      fn: (args) =>
        redpandaRackSkewVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CorednsServfailVerdict',
      description:
        'Classifies Kubernetes CoreDNS SERVFAIL rate %, ndots:5 search-path amplification ratio & DNS cache hit % into SERVFAIL-STORM-RISK | NDOTS-AMPLIFICATION-WATCH | RESOLVER-HEALTHY: @CorednsServfailVerdict(servfailRatePct, ndotsAmpRatio, cacheHitPct?).',
      fn: (args) =>
        corednsServfailVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@GatewayHttpRouteTimeoutVerdict',
      description:
        'Validates a Kubernetes Gateway API HTTPRoute GEP-1742 specification for backendRequest <= request timeout bounds: @GatewayHttpRouteTimeoutVerdict(routeSpec).',
      fn: (args) => gatewayHttpRouteTimeoutVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@WireGuardPeerTunnelVerdict',
      description:
        'Audits a WireGuard peer specification for Curve25519 key validity, PSK posture, NAT keepalive & 0.0.0.0/0 full-tunnel route risk: @WireGuardPeerTunnelVerdict(peerSpec).',
      fn: (args) => wireGuardPeerTunnelVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@OpenApiWebhookSecurityVerdict',
      description:
        'Evaluates an OpenAPI 3.1 webhook callback runtime expression for TLS, HMAC signature header, idempotency key & query-param SSRF risk: @OpenApiWebhookSecurityVerdict(webhookSpec).',
      fn: (args) => openApiWebhookSecurityVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@DecileTailRatioValue',
      description:
        'Computes prototype-safe P90/P50 decile tail amplification ratio across a numeric array or object row field: @DecileTailRatioValue(rows, valueField?).',
      fn: (args) => decileTailRatioValueOpenUI(args[0], args[1]),
    }),
  ];
