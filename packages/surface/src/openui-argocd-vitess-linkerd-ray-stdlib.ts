/**
 * Horizon-65: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Argo CD GitOps sync drift verdicts, Vitess shard tablet replication verdicts,
 * Linkerd ServiceProfile retry-budget verdicts, Ray Plasma object-store spill
 * verdicts, Kyverno ClusterPolicy admission verdicts, Valkey Cluster failover
 * verdicts, Prometheus remote_write cardinality guard verdicts, and Galton-Bowley
 * robust quartile skewness ((Q75 + Q25 - 2*Q50) / (Q75 - Q25)).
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

export function argoCdSyncDriftVerdictOpenUI(
  outOfSyncResourcesRaw: unknown,
  failedSyncHooksRaw: unknown = 0,
  driftAgeMinutesRaw: unknown = 0,
): 'HOOK-FAILED-OR-STALE-DRIFT-RISK' | 'OUT-OF-SYNC-WATCH' | 'GITOPS-SYNCED-CLEAN' {
  const drift = Math.max(0, Math.trunc(toFiniteNumber(outOfSyncResourcesRaw, 0)));
  const hooks = Math.max(0, Math.trunc(toFiniteNumber(failedSyncHooksRaw, 0)));
  const ageMin = Math.max(0, toFiniteNumber(driftAgeMinutesRaw, 0));
  if (hooks > 0 || ageMin >= 30 || drift >= 15) {
    return 'HOOK-FAILED-OR-STALE-DRIFT-RISK';
  }
  if (drift > 0 || ageMin >= 5) return 'OUT-OF-SYNC-WATCH';
  return 'GITOPS-SYNCED-CLEAN';
}

export function vitessTabletLagVerdictOpenUI(
  replicationLagSecRaw: unknown,
  throttledQueriesPerSecRaw: unknown = 0,
  reparentFailuresRaw: unknown = 0,
): 'SHARD-LAG-OR-PRS-FAILURE-RISK' | 'THROTTLER-OR-LAG-WATCH' | 'VTTABLET-SERVING-HEALTHY' {
  const lagSec = Math.max(0, toFiniteNumber(replicationLagSecRaw, 0));
  const thrQps = Math.max(0, toFiniteNumber(throttledQueriesPerSecRaw, 0));
  const prsFail = Math.max(0, Math.trunc(toFiniteNumber(reparentFailuresRaw, 0)));
  if (prsFail > 0 || lagSec >= 15 || thrQps >= 200) {
    return 'SHARD-LAG-OR-PRS-FAILURE-RISK';
  }
  if (lagSec >= 2 || thrQps >= 10) return 'THROTTLER-OR-LAG-WATCH';
  return 'VTTABLET-SERVING-HEALTHY';
}

export function linkerdRetryBudgetVerdictOpenUI(
  retryBudgetUsedPctRaw: unknown,
  routeLatencyP99MsRaw: unknown = 40,
  trippedEndpointsRaw: unknown = 0,
): 'BUDGET-EXHAUSTED-OR-CIRCUIT-TRIPPED' | 'RETRY-PRESSURE-WATCH' | 'MTLS-BUDGET-HEALTHY' {
  const usedPct = Math.max(0, Math.min(100, toFiniteNumber(retryBudgetUsedPctRaw, 0)));
  const p99Ms = Math.max(0, toFiniteNumber(routeLatencyP99MsRaw, 40));
  const tripped = Math.max(0, Math.trunc(toFiniteNumber(trippedEndpointsRaw, 0)));
  if (tripped > 0 || usedPct >= 85 || p99Ms >= 2_500) {
    return 'BUDGET-EXHAUSTED-OR-CIRCUIT-TRIPPED';
  }
  if (usedPct >= 50 || p99Ms >= 500) return 'RETRY-PRESSURE-WATCH';
  return 'MTLS-BUDGET-HEALTHY';
}

export function rayPlasmaSpillVerdictOpenUI(
  plasmaSpillGibRaw: unknown,
  pendingPlacementGroupsRaw: unknown = 0,
  workerOomKillsRaw: unknown = 0,
): 'OOM-KILL-OR-SPILL-SATURATION-RISK' | 'DISK-SPILL-OR-PG-WATCH' | 'PLASMA-IN-MEMORY-READY' {
  const spillGib = Math.max(0, toFiniteNumber(plasmaSpillGibRaw, 0));
  const pendPg = Math.max(0, Math.trunc(toFiniteNumber(pendingPlacementGroupsRaw, 0)));
  const oom = Math.max(0, Math.trunc(toFiniteNumber(workerOomKillsRaw, 0)));
  if (oom > 0 || spillGib >= 100 || pendPg >= 10) {
    return 'OOM-KILL-OR-SPILL-SATURATION-RISK';
  }
  if (spillGib >= 15 || pendPg > 0) return 'DISK-SPILL-OR-PG-WATCH';
  return 'PLASMA-IN-MEMORY-READY';
}

export function kyvernoAdmissionPolicyVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'FAIL-OPEN-OR-DEADLOCK-RISK' | 'AUDIT-OR-WEBHOOK-WATCH' | 'KYVERNO-ENFORCE-HARDENED' {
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
  const name = kv.get('policyName') ?? '';
  const action = kv.get('validationFailureAction') ?? '';
  const failPol = kv.get('failurePolicy') ?? '';
  const timeoutS = Math.trunc(toFiniteNumber(kv.get('webhookTimeoutSeconds'), -1));
  const excl = kv.get('excludeSystemNamespaces') ?? '';
  if (
    !name ||
    !['Enforce', 'Audit'].includes(action) ||
    !['Fail', 'Ignore'].includes(failPol) ||
    timeoutS < 1 ||
    timeoutS > 30 ||
    !['true', 'false'].includes(excl)
  ) {
    return 'INVALID';
  }
  if (failPol === 'Ignore' || (excl === 'false' && failPol === 'Fail') || timeoutS >= 25) {
    return 'FAIL-OPEN-OR-DEADLOCK-RISK';
  }
  if (action !== 'Enforce' || timeoutS > 15 || excl !== 'true') {
    return 'AUDIT-OR-WEBHOOK-WATCH';
  }
  return 'KYVERNO-ENFORCE-HARDENED';
}

export function valkeyClusterFailoverVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'SPLIT-BRAIN-OR-MIGRATE-RISK' | 'FULL-COVERAGE-OR-BATCH-WATCH' | 'VALKEY-CLUSTER-HARDENED' {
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
  const cluster = kv.get('cluster') ?? '';
  const rep = Math.trunc(toFiniteNumber(kv.get('replicasPerMaster'), -1));
  const minW = Math.trunc(toFiniteNumber(kv.get('minReplicasToWrite'), -1));
  const fullCov = kv.get('clusterRequireFullCoverage') ?? '';
  const batch = Math.trunc(toFiniteNumber(kv.get('migrationBatchKeys'), -1));
  const timeoutMs = Math.trunc(toFiniteNumber(kv.get('nodeTimeoutMs'), -1));
  if (
    !cluster ||
    rep < 0 ||
    minW < 0 ||
    minW > rep ||
    !['yes', 'no'].includes(fullCov) ||
    batch < 1 ||
    timeoutMs < 100
  ) {
    return 'INVALID';
  }
  if (rep === 0 || minW === 0 || batch >= 2_000 || timeoutMs < 1_000) {
    return 'SPLIT-BRAIN-OR-MIGRATE-RISK';
  }
  if (fullCov === 'yes' || rep < 2 || batch > 256 || timeoutMs > 15_000) {
    return 'FULL-COVERAGE-OR-BATCH-WATCH';
  }
  return 'VALKEY-CLUSTER-HARDENED';
}

export function prometheusCardinalityGuardVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'CARDINALITY-EXPLOSION-OR-TLS-RISK' | 'SAMPLE-OR-SHARD-WATCH' | 'PROM-CARDINALITY-HARDENED' {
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
  const ep = kv.get('endpoint') ?? '';
  const lim = Math.trunc(toFiniteNumber(kv.get('sampleLimit'), -1));
  const shards = Math.trunc(toFiniteNumber(kv.get('maxShards'), -1));
  const cap = Math.trunc(toFiniteNumber(kv.get('queueCapacity'), -1));
  const drop = kv.get('dropHighCardinalityLabels') ?? '';
  const churn = toFiniteNumber(kv.get('seriesChurnLimitPct'), -1);
  if (
    !ep ||
    lim < 0 ||
    shards < 1 ||
    cap < 100 ||
    !['true', 'false'].includes(drop) ||
    churn <= 0
  ) {
    return 'INVALID';
  }
  if (!ep.startsWith(TLS_SCHEME) || lim === 0 || lim > 250_000 || drop !== 'true' || churn > 50) {
    return 'CARDINALITY-EXPLOSION-OR-TLS-RISK';
  }
  if (lim > 30_000 || shards > 64 || cap > 25_000 || churn > 15) {
    return 'SAMPLE-OR-SHARD-WATCH';
  }
  return 'PROM-CARDINALITY-HARDENED';
}

export function bowleyQuantileSkewnessValueOpenUI(
  rows: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, fieldRaw);
  if (sorted.length === 0) return 0;
  const q25 = quantileSorted(sorted, 0.25);
  const q50 = quantileSorted(sorted, 0.5);
  const q75 = quantileSorted(sorted, 0.75);
  const iqr = q75 - q25;
  if (iqr === 0) return 0;
  const decimals = Math.max(
    0,
    Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))),
  );
  return Number(((q75 + q25 - 2 * q50) / iqr).toFixed(decimals));
}

export const BUILTIN_ARGOCD_VITESS_LINKERD_RAY_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@ArgoCdSyncDriftVerdict',
      description:
        'Classifies Argo CD GitOps application out-of-sync resource count, failed sync hooks & drift age minutes into HOOK-FAILED-OR-STALE-DRIFT-RISK | OUT-OF-SYNC-WATCH | GITOPS-SYNCED-CLEAN: @ArgoCdSyncDriftVerdict(outOfSyncResources, failedSyncHooks?, driftAgeMinutes?).',
      fn: (args) => argoCdSyncDriftVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@VitessTabletLagVerdict',
      description:
        'Classifies Vitess shard tablet replication lag seconds, throttled QPS & PRS reparent failures into SHARD-LAG-OR-PRS-FAILURE-RISK | THROTTLER-OR-LAG-WATCH | VTTABLET-SERVING-HEALTHY: @VitessTabletLagVerdict(replicationLagSec, throttledQueriesPerSec?, reparentFailures?).',
      fn: (args) => vitessTabletLagVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@LinkerdRetryBudgetVerdict',
      description:
        'Classifies Linkerd ServiceProfile retry-budget utilization %, route P99 latency ms & tripped endpoints into BUDGET-EXHAUSTED-OR-CIRCUIT-TRIPPED | RETRY-PRESSURE-WATCH | MTLS-BUDGET-HEALTHY: @LinkerdRetryBudgetVerdict(retryBudgetUsedPct, routeLatencyP99Ms?, trippedEndpoints?).',
      fn: (args) => linkerdRetryBudgetVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@RayPlasmaSpillVerdict',
      description:
        'Classifies Ray cluster Plasma object-store disk spill GiB, pending placement groups & worker OOM kills into OOM-KILL-OR-SPILL-SATURATION-RISK | DISK-SPILL-OR-PG-WATCH | PLASMA-IN-MEMORY-READY: @RayPlasmaSpillVerdict(plasmaSpillGib, pendingPlacementGroups?, workerOomKills?).',
      fn: (args) => rayPlasmaSpillVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@KyvernoAdmissionPolicyVerdict',
      description:
        'Audits a CNCF Kyverno Kubernetes ClusterPolicy specification for Enforce action, Fail-closed failurePolicy, bounded webhook timeout & kube-system exclusion: @KyvernoAdmissionPolicyVerdict(kyvernoSpec).',
      fn: (args) => kyvernoAdmissionPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@ValkeyClusterFailoverVerdict',
      description:
        'Audits a Valkey / Redis Cluster hash-slot migration & failover specification for >=2 replicas, minReplicasToWrite quorum, partial coverage resilience & non-blocking batch size: @ValkeyClusterFailoverVerdict(valkeySpec).',
      fn: (args) => valkeyClusterFailoverVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@PrometheusCardinalityGuardVerdict',
      description:
        'Audits a Prometheus remote_write & scrape cardinality protection specification for TLS endpoint, bounded sampleLimit, high-cardinality label drop & series churn cap: @PrometheusCardinalityGuardVerdict(prometheusSpec).',
      fn: (args) => prometheusCardinalityGuardVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@BowleyQuantileSkewnessValue',
      description:
        'Computes the prototype-safe Galton-Bowley robust quartile skewness ((Q75 + Q25 - 2*Q50) / (Q75 - Q25)) across a numeric array or object row field: @BowleyQuantileSkewnessValue(rows, valueField?, decimals?).',
      fn: (args) => bowleyQuantileSkewnessValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
