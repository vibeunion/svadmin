/**
 * Horizon-67: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * External Secrets Operator sync verdicts, Apache Flink checkpoint backpressure
 * verdicts, CloudNativePG WAL quorum verdicts, Crossplane composition drift
 * verdicts, ESO ClusterSecretStore policy verdicts, Flink checkpoint policy
 * verdicts, CloudNativePG quorum policy verdicts, and Moors (1988) robust octile
 * excess kurtosis ((E7 - E5 + E3 - E1) / (E6 - E2) - 1.233).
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

export function externalSecretsSyncVerdictOpenUI(
  staleSecretAgeMinRaw: unknown,
  failedSyncAttemptsRaw: unknown = 0,
  provider429PerMinRaw: unknown = 0,
): 'SECRET-SYNC-FAILURE-OR-STALE-RISK' | 'PROVIDER-429-OR-LAG-WATCH' | 'ESO-SECRET-SYNC-FRESH' {
  const ageMin = Math.max(0, toFiniteNumber(staleSecretAgeMinRaw, 0));
  const fails = Math.max(0, Math.trunc(toFiniteNumber(failedSyncAttemptsRaw, 0)));
  const r429 = Math.max(0, toFiniteNumber(provider429PerMinRaw, 0));
  if (fails > 0 || ageMin >= 120 || r429 >= 20) {
    return 'SECRET-SYNC-FAILURE-OR-STALE-RISK';
  }
  if (ageMin >= 30 || r429 >= 3) return 'PROVIDER-429-OR-LAG-WATCH';
  return 'ESO-SECRET-SYNC-FRESH';
}

export function flinkCheckpointBackpressureVerdictOpenUI(
  backpressureRatioPctRaw: unknown,
  failedCheckpointsRaw: unknown = 0,
  stateSizeGibRaw: unknown = 10,
): 'CHECKPOINT-TIMEOUT-OR-BACKPRESSURE-RISK' | 'BARRIER-SKEW-WATCH' | 'FLINK-CHECKPOINTS-ALIGNED' {
  const bp = Math.max(0, Math.min(100, toFiniteNumber(backpressureRatioPctRaw, 0)));
  const fails = Math.max(0, Math.trunc(toFiniteNumber(failedCheckpointsRaw, 0)));
  const stateGib = Math.max(0, toFiniteNumber(stateSizeGibRaw, 10));
  if (fails > 0 || bp >= 80 || stateGib >= 512) {
    return 'CHECKPOINT-TIMEOUT-OR-BACKPRESSURE-RISK';
  }
  if (bp >= 35 || stateGib >= 128) return 'BARRIER-SKEW-WATCH';
  return 'FLINK-CHECKPOINTS-ALIGNED';
}

export function cnpgWalQuorumVerdictOpenUI(
  syncStandbysReadyRaw: unknown,
  walArchiveBacklogFilesRaw: unknown = 0,
  replayLagMbRaw: unknown = 0,
): 'QUORUM-LOST-OR-WAL-STALLED-RISK' | 'WAL-QUEUE-OR-LAG-WATCH' | 'CNPG-QUORUM-ARCHIVED-HEALTHY' {
  const syncReady = Math.max(0, Math.trunc(toFiniteNumber(syncStandbysReadyRaw, 0)));
  const walBacklog = Math.max(0, Math.trunc(toFiniteNumber(walArchiveBacklogFilesRaw, 0)));
  const lagMb = Math.max(0, toFiniteNumber(replayLagMbRaw, 0));
  if (syncReady < 1 || walBacklog >= 64 || lagMb >= 256) {
    return 'QUORUM-LOST-OR-WAL-STALLED-RISK';
  }
  if (walBacklog >= 12 || lagMb >= 32) return 'WAL-QUEUE-OR-LAG-WATCH';
  return 'CNPG-QUORUM-ARCHIVED-HEALTHY';
}

export function crossplaneCompositionDriftVerdictOpenUI(
  driftedManagedResourcesRaw: unknown,
  providerApiErrorsRaw: unknown = 0,
  reconcileAgeMinRaw: unknown = 0,
): 'MANAGED-RESOURCE-DRIFT-OR-API-RISK' | 'RECONCILE-BACKOFF-WATCH' | 'CROSSPLANE-COMPOSITION-SYNCED' {
  const drifted = Math.max(0, Math.trunc(toFiniteNumber(driftedManagedResourcesRaw, 0)));
  const errs = Math.max(0, Math.trunc(toFiniteNumber(providerApiErrorsRaw, 0)));
  const ageMin = Math.max(0, toFiniteNumber(reconcileAgeMinRaw, 0));
  if (drifted > 0 || errs > 0 || ageMin >= 90) {
    return 'MANAGED-RESOURCE-DRIFT-OR-API-RISK';
  }
  if (ageMin >= 20) return 'RECONCILE-BACKOFF-WATCH';
  return 'CROSSPLANE-COMPOSITION-SYNCED';
}

function parseKvPolicy(raw: unknown): Map<string, string> | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || /[\r\n]/u.test(trimmed) || trimmed.length > 2048) return null;
  const lower = trimmed.toLowerCase();
  for (const bad of FORBIDDEN_PROPS) {
    if (lower.includes(bad)) return null;
  }
  const kv = new Map<string, string>();
  for (const part of trimmed
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return null;
    kv.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim());
  }
  return kv;
}

export function externalSecretsStorePolicyVerdictOpenUI(
  specRaw: unknown,
): 'ESO-STORE-HARDENED' | 'ESO-REFRESH-CA-WATCH' | 'ESO-WILDCARD-OR-STATIC-RISK' | 'INVALID-ESO-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-ESO-SPEC';
  const url = kv.get('providerUrl') ?? '';
  const auth = kv.get('authMode') ?? '';
  const refresh = Number(kv.get('refreshIntervalSec') ?? NaN);
  const nsAllow = kv.get('enforceNamespaceAllowlist');
  const ca = kv.get('caVerification') ?? '';
  if (!url || !Number.isFinite(refresh) || (nsAllow !== 'true' && nsAllow !== 'false')) {
    return 'INVALID-ESO-SPEC';
  }
  if (
    !url.startsWith(TLS_SCHEME) ||
    auth === 'static-secret-ref' ||
    nsAllow !== 'true' ||
    ca === 'insecure-skip-verify' ||
    refresh < 15
  ) {
    return 'ESO-WILDCARD-OR-STATIC-RISK';
  }
  if (refresh < 60 || refresh > 3600 || ca === 'system-trust') {
    return 'ESO-REFRESH-CA-WATCH';
  }
  return 'ESO-STORE-HARDENED';
}

export function flinkCheckpointPolicyVerdictOpenUI(
  specRaw: unknown,
): 'FLINK-STATE-HARDENED' | 'FLINK-BARRIER-PAUSE-WATCH' | 'FLINK-STORM-OR-LOSS-RISK' | 'INVALID-FLINK-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-FLINK-SPEC';
  const mode = kv.get('mode') ?? '';
  const interval = Number(kv.get('checkpointIntervalSec') ?? NaN);
  const pause = Number(kv.get('minPauseSec') ?? NaN);
  const rocks = kv.get('incrementalRocksDb');
  const unaligned = kv.get('unalignedCheckpoints');
  const retain = kv.get('retainOnCancel');
  if (
    (mode !== 'EXACTLY_ONCE' && mode !== 'AT_LEAST_ONCE') ||
    !Number.isFinite(interval) ||
    !Number.isFinite(pause)
  ) {
    return 'INVALID-FLINK-SPEC';
  }
  if (
    mode === 'AT_LEAST_ONCE' ||
    retain !== 'true' ||
    rocks !== 'true' ||
    pause < 5 ||
    interval < 10
  ) {
    return 'FLINK-STORM-OR-LOSS-RISK';
  }
  if (unaligned !== 'true' || pause < interval * 0.5 || interval > 300) {
    return 'FLINK-BARRIER-PAUSE-WATCH';
  }
  return 'FLINK-STATE-HARDENED';
}

export function cnpgClusterPolicyVerdictOpenUI(
  specRaw: unknown,
): 'CNPG-QUORUM-HARDENED' | 'CNPG-WRITE-HALT-WATCH' | 'CNPG-RPO-LOSS-RISK' | 'INVALID-CNPG-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-CNPG-SPEC';
  const instances = Number(kv.get('instances') ?? NaN);
  const minSync = Number(kv.get('minSyncReplicas') ?? NaN);
  const maxSync = Number(kv.get('maxSyncReplicas') ?? NaN);
  const walTls = kv.get('walArchiveTls');
  const slots = kv.get('failFastReplicationSlots');
  if (
    !Number.isInteger(instances) ||
    !Number.isInteger(minSync) ||
    !Number.isInteger(maxSync) ||
    maxSync < minSync ||
    maxSync >= instances
  ) {
    return 'INVALID-CNPG-SPEC';
  }
  if (instances < 3 || minSync < 1 || walTls !== 'true' || slots !== 'true') {
    return 'CNPG-RPO-LOSS-RISK';
  }
  if (minSync >= instances - 1) return 'CNPG-WRITE-HALT-WATCH';
  return 'CNPG-QUORUM-HARDENED';
}

export function moorsOctileKurtosisExcessValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rowsRaw, fieldRaw);
  if (sorted.length < 4) return 0;
  const e1 = quantileSorted(sorted, 0.125);
  const e2 = quantileSorted(sorted, 0.25);
  const e3 = quantileSorted(sorted, 0.375);
  const e5 = quantileSorted(sorted, 0.625);
  const e6 = quantileSorted(sorted, 0.75);
  const e7 = quantileSorted(sorted, 0.875);
  const denom = e6 - e2;
  if (Math.abs(denom) < 1e-12) return 0;
  const rawExcess = (e7 - e5 + e3 - e1) / denom - 1.233;
  const dec = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  return Number(rawExcess.toFixed(dec));
}

export const BUILTIN_ESO_FLINK_CNPG_CROSSPLANE_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@ExternalSecretsSyncVerdict',
      description:
        'Classifies External Secrets Operator secret staleness minutes, failed sync attempts & vault 429s/min into SECRET-SYNC-FAILURE-OR-STALE-RISK | PROVIDER-429-OR-LAG-WATCH | ESO-SECRET-SYNC-FRESH.',
      fn: (args) => externalSecretsSyncVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@FlinkCheckpointBackpressureVerdict',
      description:
        'Classifies Apache Flink operator backpressure percentage, failed checkpoints & RocksDB state GiB into CHECKPOINT-TIMEOUT-OR-BACKPRESSURE-RISK | BARRIER-SKEW-WATCH | FLINK-CHECKPOINTS-ALIGNED.',
      fn: (args) => flinkCheckpointBackpressureVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CnpgWalQuorumVerdict',
      description:
        'Classifies CloudNativePG ready sync standbys, WAL archive backlog files & replay lag MB into QUORUM-LOST-OR-WAL-STALLED-RISK | WAL-QUEUE-OR-LAG-WATCH | CNPG-QUORUM-ARCHIVED-HEALTHY.',
      fn: (args) => cnpgWalQuorumVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CrossplaneCompositionDriftVerdict',
      description:
        'Classifies Crossplane drifted managed resources, cloud provider API errors & reconcile age minutes into MANAGED-RESOURCE-DRIFT-OR-API-RISK | RECONCILE-BACKOFF-WATCH | CROSSPLANE-COMPOSITION-SYNCED.',
      fn: (args) => crossplaneCompositionDriftVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ExternalSecretsStorePolicyVerdict',
      description:
        'Audits an External Secrets Operator ClusterSecretStore policy spec for TLS provider, ambient workload identity, pinned CA bundle & namespace allowlist.',
      fn: (args) => externalSecretsStorePolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@FlinkCheckpointPolicyVerdict',
      description:
        'Audits an Apache Flink checkpointing & RocksDB state policy spec for EXACTLY_ONCE, incremental RocksDB, unaligned barriers & min-pause storm protection.',
      fn: (args) => flinkCheckpointPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@CnpgClusterPolicyVerdict',
      description:
        'Audits a CloudNativePG HA PostgreSQL cluster policy spec for >=3 nodes, 1..N-2 sync quorum & TLS Barman WAL archiving.',
      fn: (args) => cnpgClusterPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@MoorsOctileKurtosisExcessValue',
      description:
        'Computes prototype-safe Moors (1988) robust octile excess kurtosis ((E7 - E5 + E3 - E1) / (E6 - E2) - 1.233) over numeric or record arrays.',
      fn: (args) => moorsOctileKurtosisExcessValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
