/**
 * Horizon-81: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Kubernetes DRA DeviceClass & ResourceClaim allocation verdicts,
 * NVIDIA Dynamo disaggregated Prefill-Decode & NIXL RDMA KV-transfer verdicts,
 * Argo Rollouts progressive canary & AnalysisRun verdicts, ClickHouse Keeper
 * NuRaft quorum & snapshot verdicts, K8s DRA / NVIDIA Dynamo / Argo Rollouts
 * policy verdicts, and G. Brys, M. Hubert & A. Struyf (2004, Journal of
 * Computational and Graphical Statistics 13(4), 996-1017, doi:10.1198/106186004X12632)
 * 25%-breakdown-point, bounded [-1, 1] Medcouple (MC) nonparametric kernel
 * tail-skewness estimator (@BrysHubertStruyfMedcoupleSkewnessValue — 525 built-in extended stdlib functions!).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_MEDCOUPLE_SERIES_LEN = 256;
const MEDCOUPLE_TIE_EPSILON = 1e-14;

export const BRYS_HUBERT_STRUYF_MEDCOUPLE_BREAKDOWN_POINT = 0.25;

function toFiniteNumber(raw: unknown, fallback = 0): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function parseSafeDirectives(raw: unknown): Record<string, string> | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\r\n]/u.test(trimmed)) return null;
  const lower = trimmed.toLowerCase();
  for (const bad of FORBIDDEN_PROPS) {
    if (lower.includes(bad)) return null;
  }
  const map: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const part of trimmed
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return null;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(k) || !v) return null;
    map[k] = v;
  }
  return map;
}

function computeSortedMedian(sorted: readonly number[]): number {
  const len = sorted.length;
  if (len === 0) return 0;
  const mid = Math.floor(len / 2);
  if (len % 2 === 1) {
    return sorted[mid] ?? 0;
  }
  const left = sorted[mid - 1] ?? 0;
  const right = sorted[mid] ?? 0;
  return (left + right) / 2;
}

function extractBoundedScalarSeries(
  rows: unknown,
  fieldRaw?: unknown,
): number[] {
  if (!Array.isArray(rows)) return [];
  const field =
    typeof fieldRaw === 'string' && fieldRaw.trim().length > 0
      ? fieldRaw.trim()
      : null;
  if (field && FORBIDDEN_PROPS.has(field)) {
    return [];
  }

  const out: number[] = [];
  for (let idx = 0; idx < rows.length; idx += 1) {
    if (out.length >= MAX_MEDCOUPLE_SERIES_LEN) break;
    const item = rows[idx];
    if (field) {
      if (
        !item ||
        typeof item !== 'object' ||
        !Object.prototype.hasOwnProperty.call(item, field)
      ) {
        continue;
      }
      const rawVal = (item as Record<string, unknown>)[field];
      const num = typeof rawVal === 'number' ? rawVal : Number(rawVal);
      if (Number.isFinite(num)) out.push(num);
    } else {
      const num = typeof item === 'number' ? item : Number(item);
      if (Number.isFinite(num)) out.push(num);
    }
  }
  return out;
}

export function k8sDraDeviceClaimAllocationVerdictOpenUI(
  allocatedPctRaw: unknown,
  pendingClaimsRaw: unknown,
  allocP99MsRaw: unknown,
): string {
  const allocatedPct = toFiniteNumber(allocatedPctRaw, 0);
  const pendingClaims = toFiniteNumber(pendingClaimsRaw, 0);
  const allocP99Ms = toFiniteNumber(allocP99MsRaw, 0);
  if (pendingClaims >= 25 || allocP99Ms >= 30000 || allocatedPct >= 98) {
    return 'DEVICE-TAINT-EVICTION-OR-CLAIM-STARVATION-RISK';
  }
  if (pendingClaims >= 4 || allocP99Ms >= 3000 || allocatedPct >= 88) {
    return 'MPS-SHARED-SLICE-OR-PENDING-CLAIM-QUEUE-WATCH';
  }
  return 'DRA-RESOURCESLICE-ALLOCATED-ISOLATED-HEALTHY';
}

export function nvidiaDynamoNixlKvTransferVerdictOpenUI(
  prefixOverlapPctRaw: unknown,
  nixlGbpsRaw: unknown,
  ttftP99MsRaw: unknown,
): string {
  const overlapPct = Math.min(100, Math.max(0, toFiniteNumber(prefixOverlapPctRaw, 0)));
  const nixlGbps = toFiniteNumber(nixlGbpsRaw, 0);
  const ttftP99Ms = toFiniteNumber(ttftP99MsRaw, 0);
  if (nixlGbps < 15 || ttftP99Ms >= 4500 || overlapPct < 20) {
    return 'TCP-FALLBACK-HANG-OR-KV-RECOMPUTE-STORM-RISK';
  }
  if (nixlGbps < 80 || ttftP99Ms >= 1500 || overlapPct < 55) {
    return 'PREFILL-QUEUE-CLIMB-OR-HOST-CACHE-SPILL-WATCH';
  }
  return 'NIXL-RDMA-KV-OVERLAP-BALANCED-SLO-HEALTHY';
}

export function argoRolloutsCanaryAnalysisVerdictOpenUI(
  canaryWeightPctRaw: unknown,
  failedOrInconclusiveRaw: unknown,
  consecutiveSuccessRaw: unknown,
): string {
  const weightPct = toFiniteNumber(canaryWeightPctRaw, 0);
  const failedInc = toFiniteNumber(failedOrInconclusiveRaw, 0);
  const streak = toFiniteNumber(consecutiveSuccessRaw, 0);
  if (failedInc >= 3 || (weightPct >= 50 && streak === 0 && failedInc >= 1)) {
    return 'METRIC-NAN-ERROR-OR-CANARY-SLO-ABORT-RISK';
  }
  if (failedInc >= 1 || streak < 2) {
    return 'INCONCLUSIVE-PAUSE-OR-CANARY-STEP-HOLD-WATCH';
  }
  return 'CANARY-ANALYSIS-CONSECUTIVE-SUCCESS-VERIFIED';
}

export function clickhouseKeeperRaftQuorumVerdictOpenUI(
  outstandingReqsRaw: unknown,
  raftLogLagRaw: unknown,
  snapshotMsRaw: unknown,
): string {
  const outstanding = toFiniteNumber(outstandingReqsRaw, 0);
  const logLag = toFiniteNumber(raftLogLagRaw, 0);
  const snapMs = toFiniteNumber(snapshotMsRaw, 0);
  if (outstanding >= 250 || logLag >= 10000 || snapMs >= 30000) {
    return 'QUORUM-SPLIT-SESSION-EXPIRY-OR-LOG-BACKLOG-RISK';
  }
  if (outstanding >= 40 || logLag >= 1000 || snapMs >= 5000) {
    return 'ZXID-REPLICATION-LAG-OR-SNAPSHOT-IO-WATCH';
  }
  return 'NURAFT-QUORUM-SYNCED-SNAPSHOT-BOUNDED-HEALTHY';
}

export function k8sDraGpuPartitionPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-K8S-DRA-POLICY';
  const alloc = kv['allocationMode'] ?? '';
  const share = kv['sharingStrategy'] ?? '';
  const mpsPct = Number(kv['mpsActiveThreadPct'] ?? NaN);
  const bindSec = Number(kv['bindingTimeoutSec'] ?? NaN);
  const admin = kv['adminAccess'] ?? '';
  const noPlugin = kv['disableLegacyDevicePluginCoexistence'] ?? '';
  if (
    !['ExactCount', 'All'].includes(alloc) ||
    !['None', 'TimeSlicing', 'MPS'].includes(share) ||
    !Number.isInteger(mpsPct) ||
    mpsPct < 10 ||
    mpsPct > 100 ||
    !Number.isInteger(bindSec) ||
    bindSec < 15 ||
    bindSec > 600 ||
    (admin !== 'true' && admin !== 'false') ||
    (noPlugin !== 'true' && noPlugin !== 'false')
  ) {
    return 'INVALID-K8S-DRA-POLICY';
  }
  if (noPlugin !== 'true' || admin === 'true' || (alloc === 'All' && share !== 'None')) {
    return 'LEGACY-DEVICEPLUGIN-CONFLICT-OR-ADMINACCESS-RISK';
  }
  if (share !== 'None' || alloc === 'All' || bindSec > 180) {
    return 'MPS-TIMESLICING-OR-LONG-BIND-WATCH';
  }
  return 'K8S-DRA-DEVICECLASS-ISOLATED-HARDENED';
}

export function nvidiaDynamoKvRouterPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-DYNAMO-POLICY';
  const backend = kv['nixlTransportBackend'] ?? '';
  const credit = Number(kv['kvOverlapScoreCredit'] ?? NaN);
  const queue = Number(kv['routerQueueThreshold'] ?? NaN);
  const timeoutMs = Number(kv['kvTransferTimeoutMs'] ?? NaN);
  const predTtl = Number(kv['predictedTtlSec'] ?? NaN);
  const noReuse = kv['disableAssumeKvReuseOnDecode'] ?? '';
  if (
    !['ucx_rdma', 'ucx_nvlink', 'libfabric_efa', 'tcp_fallback'].includes(backend) ||
    !Number.isFinite(credit) ||
    credit < 0 ||
    credit > 1 ||
    !Number.isFinite(queue) ||
    queue < 0.5 ||
    queue > 64 ||
    !Number.isInteger(timeoutMs) ||
    timeoutMs < 1000 ||
    timeoutMs > 120000 ||
    !Number.isInteger(predTtl) ||
    predTtl < 0 ||
    predTtl > 120 ||
    (noReuse !== 'true' && noReuse !== 'false')
  ) {
    return 'INVALID-DYNAMO-POLICY';
  }
  if (backend === 'tcp_fallback' || noReuse !== 'true' || timeoutMs >= 95000) {
    return 'TCP-FALLBACK-OR-DECODE-KV-REUSE-RISK';
  }
  if (predTtl === 0 || credit < 0.5 || queue > 24) {
    return 'PREDICTED-TTL-OR-ROUTER-QUEUE-WATCH';
  }
  return 'DYNAMO-NIXL-RDMA-KV-ROUTER-HARDENED';
}

export function argoRolloutsAnalysisGatePolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-ARGO-ROLLOUTS-POLICY';
  const provider = kv['metricProvider'] ?? '';
  const failLim = Number(kv['failureLimit'] ?? NaN);
  const incLim = Number(kv['inconclusiveLimit'] ?? NaN);
  const consecSucc = Number(kv['consecutiveSuccessLimit'] ?? NaN);
  const secretMode = kv['sharedSecretMode'] ?? '';
  const guardNan = kv['guardNanInfEmptyResult'] ?? '';
  if (
    !['prometheus', 'datadog', 'web', 'otel_job'].includes(provider) ||
    !Number.isInteger(failLim) ||
    failLim < -1 ||
    failLim > 10 ||
    !Number.isInteger(incLim) ||
    incLim < 0 ||
    incLim > 10 ||
    !Number.isInteger(consecSucc) ||
    consecSucc < 0 ||
    consecSucc > 20 ||
    !['LabelFilter', 'AllSecrets'].includes(secretMode) ||
    (guardNan !== 'true' && guardNan !== 'false')
  ) {
    return 'INVALID-ARGO-ROLLOUTS-POLICY';
  }
  if (secretMode === 'AllSecrets' || guardNan !== 'true' || (failLim === -1 && consecSucc === 0)) {
    return 'ALLSECRETS-EXFILTRATION-OR-UNGUARDED-NAN-RISK';
  }
  if (incLim === 0 || failLim === -1 || failLim > 2 || consecSucc === 0) {
    return 'INCONCLUSIVE-DEADLOCK-OR-RELAXED-LIMIT-WATCH';
  }
  return 'ARGO-ROLLOUTS-CANARY-GATE-HARDENED';
}

export function brysHubertStruyfMedcoupleSkewnessValueOpenUI(
  rows: unknown,
  fieldRaw?: unknown,
  precisionRaw?: unknown,
): number {
  const values = extractBoundedScalarSeries(rows, fieldRaw);
  const n = values.length;
  if (n < 2) return 0;

  const precInt = Math.min(8, Math.max(0, Math.trunc(toFiniteNumber(precisionRaw, 4))));
  const asc = [...values].sort((a, b) => a - b);
  const med = computeSortedMedian(asc);

  const centeredDesc = [...asc].reverse().map((v) => v - med);
  let maxAbs = 0;
  for (const c of centeredDesc) {
    const absC = Math.abs(c);
    if (absC > maxAbs) maxAbs = absC;
  }
  if (maxAbs <= MEDCOUPLE_TIE_EPSILON) return 0;

  const scale = 2 * maxAbs;
  const zPlus: number[] = [];
  const zMinus: number[] = [];
  for (const c of centeredDesc) {
    const z = c / scale;
    if (z >= -MEDCOUPLE_TIE_EPSILON) {
      zPlus.push(z < 0 ? 0 : z);
    }
    if (z <= MEDCOUPLE_TIE_EPSILON) {
      zMinus.push(z > 0 ? 0 : z);
    }
  }

  const p = zPlus.length;
  const q = zMinus.length;
  if (p === 0 || q === 0) return 0;

  const kernels: number[] = [];
  for (let i = 0; i < p; i += 1) {
    const a = zPlus[i] ?? 0;
    for (let j = 0; j < q; j += 1) {
      const b = zMinus[j] ?? 0;
      if (Math.abs(a) <= MEDCOUPLE_TIE_EPSILON && Math.abs(b) <= MEDCOUPLE_TIE_EPSILON) {
        const diff = p - 1 - i - j;
        kernels.push(diff > 0 ? 1 : diff < 0 ? -1 : 0);
      } else {
        const denom = a - b;
        kernels.push(denom === 0 ? 0 : (a + b) / denom);
      }
    }
  }

  if (kernels.length === 0) return 0;
  kernels.sort((x, y) => x - y);
  const rawMc = Math.min(1, Math.max(-1, computeSortedMedian(kernels)));
  const factor = 10 ** precInt;
  const rounded = Math.round(rawMc * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export const BUILTIN_K8SDRA_DYNAMO_ARGOROLLOUTS_CLICKHOUSEKEEPER_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@K8sDraDeviceClaimAllocationVerdict',
      description:
        'Classify Kubernetes DRA ResourceSlice allocated GPU %, pending ResourceClaim count, and claim allocation P99 ms.',
      fn: (args) => k8sDraDeviceClaimAllocationVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@NvidiaDynamoNixlKvTransferVerdict',
      description:
        'Classify NVIDIA Dynamo disaggregated prefill-decode prefix overlap hit rate %, NIXL RDMA throughput Gbps, and TTFT P99 ms.',
      fn: (args) => nvidiaDynamoNixlKvTransferVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ArgoRolloutsCanaryAnalysisVerdict',
      description:
        'Classify Argo Rollouts canary traffic weight %, failed/inconclusive measurement count, and consecutive successful AnalysisRun steps.',
      fn: (args) => argoRolloutsCanaryAnalysisVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ClickhouseKeeperRaftQuorumVerdict',
      description:
        'Classify ClickHouse Keeper NuRaft ensemble outstanding requests, Raft zxid replication lag entries, and snapshot duration ms.',
      fn: (args) => clickhouseKeeperRaftQuorumVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@K8sDraGpuPartitionPolicyVerdict',
      description:
        'Evaluate a Kubernetes DRA DeviceClass & ResourceClaimTemplate ExactCount/All allocation mode, MPS/TimeSlicing strategy, adminAccess, and legacy devicePlugin coexistence spec.',
      fn: (args) => k8sDraGpuPartitionPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@NvidiaDynamoKvRouterPolicyVerdict',
      description:
        'Evaluate an NVIDIA Dynamo disaggregated P/D NIXL transport backend, KV overlap credit, router queue threshold, predicted TTL, and no-decode-KV-reuse policy spec.',
      fn: (args) => nvidiaDynamoKvRouterPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@ArgoRolloutsAnalysisGatePolicyVerdict',
      description:
        'Evaluate an Argo Rollouts canary AnalysisTemplate metric provider, failure/inconclusive/consecutive-success limits, LabelFilter secret isolation, and NaN/Inf guard spec.',
      fn: (args) => argoRolloutsAnalysisGatePolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@BrysHubertStruyfMedcoupleSkewnessValue',
      description:
        'Compute Brys, Hubert & Struyf (2004) 25%-breakdown-point, bounded [-1, 1] Medcouple (MC) nonparametric kernel tail-skewness estimator over a bounded series.',
      fn: (args) =>
        brysHubertStruyfMedcoupleSkewnessValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
