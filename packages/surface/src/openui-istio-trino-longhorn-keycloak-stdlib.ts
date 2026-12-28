/**
 * Horizon-68: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Istio Ambient HBONE waypoint verdicts, Trino worker memory/spill skew verdicts,
 * Longhorn block replica rebuild verdicts, Keycloak realm token/session storm
 * verdicts, Istio waypoint authz policy verdicts, Trino ResourceGroup policy
 * verdicts, Longhorn volume locality policy verdicts, and Gastwirth (1966)
 * robust three-quantile weighted location estimator (0.3 * Q_{1/3} + 0.4 * Q_{1/2} + 0.3 * Q_{2/3}).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const SPIFFE_SCHEME = 'spiffe' + '://';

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

export function istioAmbientWaypointVerdictOpenUI(
  hboneHandshakeFailuresPerMinRaw: unknown,
  waypointAuthzDeniesPerMinRaw: unknown = 0,
  xdsConfigSyncLagSecRaw: unknown = 0,
): 'HBONE-HANDSHAKE-OR-WAYPOINT-DRIFT-RISK' | 'ZTUNNEL-XDS-OR-AUTHZ-WATCH' | 'ISTIO-AMBIENT-HBONE-SYNCED' {
  const hboneFail = Math.max(0, toFiniteNumber(hboneHandshakeFailuresPerMinRaw, 0));
  const denies = Math.max(0, toFiniteNumber(waypointAuthzDeniesPerMinRaw, 0));
  const lagSec = Math.max(0, toFiniteNumber(xdsConfigSyncLagSecRaw, 0));
  if (hboneFail >= 5 || denies >= 50 || lagSec >= 60) {
    return 'HBONE-HANDSHAKE-OR-WAYPOINT-DRIFT-RISK';
  }
  if (hboneFail > 0 || denies >= 10 || lagSec >= 15) {
    return 'ZTUNNEL-XDS-OR-AUTHZ-WATCH';
  }
  return 'ISTIO-AMBIENT-HBONE-SYNCED';
}

export function trinoWorkerSpillSkewVerdictOpenUI(
  workerMemoryUsedPctRaw: unknown,
  diskSpillGibPerMinRaw: unknown = 0,
  queuedQueriesRaw: unknown = 0,
): 'WORKER-OOM-OR-QUEUE-STARVATION-RISK' | 'JOIN-SKEW-OR-SPILL-WATCH' | 'TRINO-WORKERS-BALANCED' {
  const memPct = Math.max(0, Math.min(100, toFiniteNumber(workerMemoryUsedPctRaw, 0)));
  const spillGib = Math.max(0, toFiniteNumber(diskSpillGibPerMinRaw, 0));
  const queued = Math.max(0, Math.trunc(toFiniteNumber(queuedQueriesRaw, 0)));
  if (memPct >= 90 || spillGib >= 25 || queued >= 150) {
    return 'WORKER-OOM-OR-QUEUE-STARVATION-RISK';
  }
  if (memPct >= 75 || spillGib >= 4 || queued >= 40) {
    return 'JOIN-SKEW-OR-SPILL-WATCH';
  }
  return 'TRINO-WORKERS-BALANCED';
}

export function longhornReplicaRebuildVerdictOpenUI(
  healthyReplicasRaw: unknown,
  rebuildProgressPctRaw: unknown = 100,
  snapshotChainCountRaw: unknown = 1,
): 'VOLUME-DEGRADED-OR-SINGLE-REPLICA-RISK' | 'REPLICA-REBUILD-OR-SNAP-WATCH' | 'LONGHORN-REPLICAS-HEALTHY' {
  const healthy = Math.max(0, Math.trunc(toFiniteNumber(healthyReplicasRaw, 0)));
  const rebuildPct = Math.max(0, Math.min(100, toFiniteNumber(rebuildProgressPctRaw, 100)));
  const snaps = Math.max(0, Math.trunc(toFiniteNumber(snapshotChainCountRaw, 1)));
  if (healthy < 2) {
    return 'VOLUME-DEGRADED-OR-SINGLE-REPLICA-RISK';
  }
  if (healthy < 3 || rebuildPct < 100 || snaps > 64) {
    return 'REPLICA-REBUILD-OR-SNAP-WATCH';
  }
  return 'LONGHORN-REPLICAS-HEALTHY';
}

export function keycloakSessionStormVerdictOpenUI(
  tokenRefreshPerSecRaw: unknown,
  failedGrantPerMinRaw: unknown = 0,
  sessionCacheUsedPctRaw: unknown = 0,
): 'CREDENTIAL-STUFFING-OR-CACHE-OOM-RISK' | 'REFRESH-BURST-OR-CACHE-WATCH' | 'KEYCLOAK-REALM-BALANCED' {
  const refreshRps = Math.max(0, toFiniteNumber(tokenRefreshPerSecRaw, 0));
  const failedMin = Math.max(0, toFiniteNumber(failedGrantPerMinRaw, 0));
  const cachePct = Math.max(0, Math.min(100, toFiniteNumber(sessionCacheUsedPctRaw, 0)));
  if (failedMin >= 60 || cachePct >= 90 || refreshRps >= 1200) {
    return 'CREDENTIAL-STUFFING-OR-CACHE-OOM-RISK';
  }
  if (failedMin >= 15 || cachePct >= 75 || refreshRps >= 400) {
    return 'REFRESH-BURST-OR-CACHE-WATCH';
  }
  return 'KEYCLOAK-REALM-BALANCED';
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

export function istioWaypointAuthzPolicyVerdictOpenUI(
  specRaw: unknown,
): 'ISTIO-AMBIENT-HARDENED' | 'ISTIO-L4-OR-VERB-WATCH' | 'ISTIO-WILDCARD-OR-PLAINTEXT-RISK' | 'INVALID-ISTIO-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-ISTIO-SPEC';
  const target = kv['targetRefKind'] ?? '';
  const mode = kv['hboneMtlsMode'] ?? '';
  const principal = kv['principalSpiffePrefix'] ?? '';
  const methodsRaw = kv['allowedMethods'] ?? '';
  const denyFirst = kv['explicitDenyPrecedence'];
  if (
    (target !== 'Gateway' && target !== 'Service') ||
    (mode !== 'STRICT' && mode !== 'PERMISSIVE' && mode !== 'DISABLE') ||
    !principal ||
    !methodsRaw ||
    (denyFirst !== 'true' && denyFirst !== 'false')
  ) {
    return 'INVALID-ISTIO-SPEC';
  }
  const methods = methodsRaw
    .split(',')
    .map((m) => m.trim().toUpperCase())
    .filter(Boolean);
  const hasSaScope =
    principal.startsWith(SPIFFE_SCHEME) &&
    principal.includes('/ns/') &&
    principal.includes('/sa/');
  if (mode !== 'STRICT' || principal === '*' || !hasSaScope || methods.includes('*')) {
    return 'ISTIO-WILDCARD-OR-PLAINTEXT-RISK';
  }
  if (target === 'Service' || denyFirst !== 'true' || methods.length > 3 || methods.includes('DELETE')) {
    return 'ISTIO-L4-OR-VERB-WATCH';
  }
  return 'ISTIO-AMBIENT-HARDENED';
}

export function trinoResourceGroupPolicyVerdictOpenUI(
  specRaw: unknown,
): 'TRINO-GROUP-HARDENED' | 'TRINO-SPILL-QUEUE-WATCH' | 'TRINO-OOM-OR-FLOOD-RISK' | 'INVALID-TRINO-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-TRINO-SPEC';
  const softMem = Number(kv['softMemoryLimitPct'] ?? NaN);
  const conc = Number(kv['hardConcurrencyLimit'] ?? NaN);
  const maxQueue = Number(kv['maxQueuedQueries'] ?? NaN);
  const nodeMem = Number(kv['queryMaxMemoryPerNodeGb'] ?? NaN);
  const encSpill = kv['encryptedDiskSpill'];
  if (
    !Number.isFinite(softMem) ||
    softMem < 5 ||
    softMem > 100 ||
    !Number.isInteger(conc) ||
    conc < 1 ||
    !Number.isInteger(maxQueue) ||
    maxQueue < 1 ||
    !Number.isFinite(nodeMem) ||
    nodeMem < 1 ||
    (encSpill !== 'true' && encSpill !== 'false')
  ) {
    return 'INVALID-TRINO-SPEC';
  }
  if (softMem > 92 || nodeMem > 64 || maxQueue > 1000 || conc > 128) {
    return 'TRINO-OOM-OR-FLOOD-RISK';
  }
  if (encSpill !== 'true' || softMem > 85 || nodeMem > 24 || maxQueue > 250 || conc > 48) {
    return 'TRINO-SPILL-QUEUE-WATCH';
  }
  return 'TRINO-GROUP-HARDENED';
}

export function longhornVolumePolicyVerdictOpenUI(
  specRaw: unknown,
): 'LONGHORN-HA-HARDENED' | 'LONGHORN-TWO-REPLICA-WATCH' | 'LONGHORN-SINGLE-REPLICA-RISK' | 'INVALID-LONGHORN-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-LONGHORN-SPEC';
  const replicas = Number(kv['numberOfReplicas'] ?? NaN);
  const locality = kv['dataLocality'] ?? '';
  const zoneAnti = kv['replicaZoneAntiAffinity'];
  const maxSnap = Number(kv['snapshotMaxCount'] ?? NaN);
  const backup = kv['recurringBackupEnabled'];
  if (
    !Number.isInteger(replicas) ||
    replicas < 1 ||
    replicas > 5 ||
    (locality !== 'disabled' && locality !== 'best-effort' && locality !== 'strict-local') ||
    (zoneAnti !== 'true' && zoneAnti !== 'false') ||
    !Number.isInteger(maxSnap) ||
    maxSnap < 2 ||
    (backup !== 'true' && backup !== 'false') ||
    (locality === 'strict-local' && replicas > 1)
  ) {
    return 'INVALID-LONGHORN-SPEC';
  }
  if (replicas < 2 || locality === 'strict-local' || zoneAnti !== 'true' || backup !== 'true') {
    return 'LONGHORN-SINGLE-REPLICA-RISK';
  }
  if (replicas < 3 || maxSnap > 64) {
    return 'LONGHORN-TWO-REPLICA-WATCH';
  }
  return 'LONGHORN-HA-HARDENED';
}

export function gastwirthWeightedLocationValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rowsRaw, fieldRaw);
  if (sorted.length === 0) return 0;
  const q13 = quantileSorted(sorted, 1 / 3);
  const q12 = quantileSorted(sorted, 0.5);
  const q23 = quantileSorted(sorted, 2 / 3);
  const estimate = 0.3 * q13 + 0.4 * q12 + 0.3 * q23;
  const dec = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  return Number(estimate.toFixed(dec));
}

export const BUILTIN_ISTIO_TRINO_LONGHORN_KEYCLOAK_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@IstioAmbientWaypointVerdict',
      description:
        'Classifies Istio Ambient ztunnel HBONE handshake failures/min, waypoint L7 authz denies/min & xDS sync lag seconds into HBONE-HANDSHAKE-OR-WAYPOINT-DRIFT-RISK | ZTUNNEL-XDS-OR-AUTHZ-WATCH | ISTIO-AMBIENT-HBONE-SYNCED.',
      fn: (args) => istioAmbientWaypointVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@TrinoWorkerSpillSkewVerdict',
      description:
        'Classifies Trino ResourceGroup worker memory percentage, disk spill GiB/min & queued queries into WORKER-OOM-OR-QUEUE-STARVATION-RISK | JOIN-SKEW-OR-SPILL-WATCH | TRINO-WORKERS-BALANCED.',
      fn: (args) => trinoWorkerSpillSkewVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@LonghornReplicaRebuildVerdict',
      description:
        'Classifies Longhorn block volume healthy replica count, rebuild progress percentage & snapshot chain depth into VOLUME-DEGRADED-OR-SINGLE-REPLICA-RISK | REPLICA-REBUILD-OR-SNAP-WATCH | LONGHORN-REPLICAS-HEALTHY.',
      fn: (args) => longhornReplicaRebuildVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@KeycloakSessionStormVerdict',
      description:
        'Classifies Keycloak realm token refresh/sec, failed grant/min & Infinispan session cache percentage into CREDENTIAL-STUFFING-OR-CACHE-OOM-RISK | REFRESH-BURST-OR-CACHE-WATCH | KEYCLOAK-REALM-BALANCED.',
      fn: (args) => keycloakSessionStormVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@IstioWaypointAuthzPolicyVerdict',
      description:
        'Audits an Istio Ambient waypoint AuthorizationPolicy spec for STRICT HBONE mTLS, Gateway L7 waypoint target, `/ns/.../sa/` SPIFFE prefix & explicit DENY precedence.',
      fn: (args) => istioWaypointAuthzPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@TrinoResourceGroupPolicyVerdict',
      description:
        'Audits a Trino distributed SQL ResourceGroup query policy spec for bounded soft memory percentage, per-node query memory cap, queue ceiling & encrypted disk spill.',
      fn: (args) => trinoResourceGroupPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@LonghornVolumePolicyVerdict',
      description:
        'Audits a CNCF Longhorn Kubernetes StorageClass policy spec for >=3 replicas, non-strict-local HA locality, zone anti-affinity & recurring backup protection.',
      fn: (args) => longhornVolumePolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@GastwirthWeightedLocationValue',
      description:
        'Computes prototype-safe Gastwirth (1966) robust three-quantile location estimator (0.3 * Q_{1/3} + 0.4 * Q_{1/2} + 0.3 * Q_{2/3}) over numeric or record arrays.',
      fn: (args) => gastwirthWeightedLocationValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
