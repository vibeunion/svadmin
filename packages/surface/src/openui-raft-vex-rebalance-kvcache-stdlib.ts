/**
 * Horizon-49: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Raft quorum, OpenVEX CVE triage, Kafka consumer rebalance, GPU KV-cache eviction,
 * RFC 1123 hostname & POSIX env-var risk classification, GeometricMean, and WinsorizedMean.
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const STD_DNS_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u;
const POSIX_ENV_RE = /^[A-Z_][A-Z0-9_]{0,127}$/u;

const RUNTIME_OVERRIDE_ENVS = new Set([
  'LD_PRELOAD',
  'LD_LIBRARY_PATH',
  'LD_AUDIT',
  'DYLD_INSERT_LIBRARIES',
  'DYLD_LIBRARY_PATH',
  'NODE_OPTIONS',
  'PYTHONPATH',
  'JAVA_TOOL_OPTIONS',
  'BASH_ENV',
  'ENV',
  'IFS',
  'PATH',
]);

function toFiniteNumber(raw: unknown, fallback = 0): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function extractNumericSeries(rows: unknown, fieldRaw?: unknown): number[] {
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
  return out;
}

export function raftQuorumVerdictOpenUI(
  totalVotersRaw: unknown,
  healthyVotersRaw: unknown,
  walFsyncP99MsRaw: unknown = 0,
  dbQuotaPctRaw: unknown = 0,
): 'QUORUM_LOST' | 'QUORUM_AT_RISK' | 'WAL_DEGRADED' | 'QUORUM_HEALTHY' {
  const total = Math.max(0, Math.trunc(toFiniteNumber(totalVotersRaw, 0)));
  const healthy = Math.max(0, Math.trunc(toFiniteNumber(healthyVotersRaw, 0)));
  const fsyncMs = Math.max(0, toFiniteNumber(walFsyncP99MsRaw, 0));
  const quotaPct = Math.max(0, toFiniteNumber(dbQuotaPctRaw, 0));

  const majority = Math.floor(total / 2) + 1;
  if (total === 0 || healthy < majority) return 'QUORUM_LOST';
  if (healthy === majority && total >= 3 && quotaPct >= 85) return 'QUORUM_AT_RISK';
  if (fsyncMs >= 25 || quotaPct >= 85) return 'WAL_DEGRADED';
  if (healthy === majority && total >= 3) return 'QUORUM_AT_RISK';
  return 'QUORUM_HEALTHY';
}

export function vexExploitPriorityOpenUI(
  cvssRaw: unknown,
  epssPctRaw: unknown,
  inKevRaw: unknown = false,
  vexStatusRaw: unknown = 'affected',
): 'SUPPRESSED_VEX' | 'P0_IMMEDIATE' | 'P1_SCHEDULED' | 'P2_MONITOR' {
  const vex = typeof vexStatusRaw === 'string' ? vexStatusRaw.trim().toLowerCase() : 'affected';
  if (vex === 'not_affected' || vex === 'fixed') return 'SUPPRESSED_VEX';

  const cvss = Math.max(0, Math.min(10, toFiniteNumber(cvssRaw, 0)));
  const epss = Math.max(0, Math.min(100, toFiniteNumber(epssPctRaw, 0)));
  const inKev = inKevRaw === true || inKevRaw === 'true';

  if (inKev || (cvss >= 8.5 && epss >= 50)) return 'P0_IMMEDIATE';
  if (cvss >= 7.0 || epss >= 20) return 'P1_SCHEDULED';
  return 'P2_MONITOR';
}

export function consumerRebalanceHealthOpenUI(
  totalLagRaw: unknown,
  rebalances1hRaw: unknown,
  pollUtilPctRaw: unknown = 0,
): 'REBALANCE_STORM' | 'LAG_DRAINING' | 'COOPERATIVE_STABLE' {
  const lag = Math.max(0, toFiniteNumber(totalLagRaw, 0));
  const rebalances = Math.max(0, toFiniteNumber(rebalances1hRaw, 0));
  const pollPct = Math.max(0, toFiniteNumber(pollUtilPctRaw, 0));

  if (rebalances >= 6 || pollPct >= 90) return 'REBALANCE_STORM';
  if (lag >= 10000 || rebalances >= 2 || pollPct >= 70) return 'LAG_DRAINING';
  return 'COOPERATIVE_STABLE';
}

export function kvCachePressureVerdictOpenUI(
  kvBlocksUsedPctRaw: unknown,
  preemptionsPerMinRaw: unknown,
  prefixHitPctRaw: unknown = 75,
): 'PREEMPTION_THRASHING' | 'PREFIX_EVICTING' | 'PAGED_OPTIMAL' {
  const kvPct = Math.max(0, toFiniteNumber(kvBlocksUsedPctRaw, 0));
  const preemptions = Math.max(0, toFiniteNumber(preemptionsPerMinRaw, 0));
  const prefixHit = Math.max(0, toFiniteNumber(prefixHitPctRaw, 75));

  if (kvPct >= 95 || preemptions >= 10) return 'PREEMPTION_THRASHING';
  if (kvPct >= 82 || preemptions >= 2 || prefixHit < 40) return 'PREFIX_EVICTING';
  return 'PAGED_OPTIMAL';
}

export function hostnameSecurityRiskOpenUI(
  rawHost: unknown,
): 'FQDN_SAFE' | 'WILDCARD_SCOPE' | 'PUNYCODE_IDN_RISK' | 'INVALID_HOSTNAME' {
  if (typeof rawHost !== 'string') return 'INVALID_HOSTNAME';
  const trimmed = rawHost.trim().toLowerCase().replace(/\.$/u, '');
  if (!trimmed || trimmed.length > 253 || /[:/\s?#]/u.test(trimmed)) {
    return 'INVALID_HOSTNAME';
  }
  let wildcard = false;
  let body = trimmed;
  if (trimmed.startsWith('*.')) {
    wildcard = true;
    body = trimmed.slice(2);
  } else if (trimmed.includes('*')) {
    return 'INVALID_HOSTNAME';
  }
  const labels = body.split('.');
  if (
    labels.length < (wildcard ? 2 : 1) ||
    labels.some((l) => !STD_DNS_LABEL_RE.test(l)) ||
    /^\d+$/u.test(labels[labels.length - 1] ?? '')
  ) {
    return 'INVALID_HOSTNAME';
  }
  if (labels.some((l) => l.startsWith('xn--'))) return 'PUNYCODE_IDN_RISK';
  if (wildcard) return 'WILDCARD_SCOPE';
  return 'FQDN_SAFE';
}

export function envVarInjectionRiskOpenUI(
  rawName: unknown,
): 'STANDARD_CONFIG' | 'SECRET_STORE_REF' | 'DANGEROUS_RUNTIME_OVERRIDE' | 'INVALID_ENV_KEY' {
  if (typeof rawName !== 'string') return 'INVALID_ENV_KEY';
  const key = rawName.trim();
  if (!POSIX_ENV_RE.test(key)) return 'INVALID_ENV_KEY';
  if (
    RUNTIME_OVERRIDE_ENVS.has(key) ||
    key.startsWith('LD_') ||
    key.startsWith('DYLD_')
  ) {
    return 'DANGEROUS_RUNTIME_OVERRIDE';
  }
  if (
    key === 'DATABASE_URL' ||
    ['_SECRET', '_TOKEN', '_PASSWORD', '_PASSWD', '_API_KEY', '_PRIVATE_KEY'].some((s) =>
      key.endsWith(s),
    )
  ) {
    return 'SECRET_STORE_REF';
  }
  return 'STANDARD_CONFIG';
}

export function geometricMeanOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 2,
): number {
  const nums = extractNumericSeries(rows, valueField).filter((n) => n > 0);
  if (nums.length === 0) return 0;
  let logSum = 0;
  for (const n of nums) logSum += Math.log(n);
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 2))));
  return Number(Math.exp(logSum / nums.length).toFixed(decimals));
}

export function winsorizedMeanOpenUI(
  rows: unknown,
  trimRatioRaw: unknown = 0.1,
  valueField?: unknown,
  decimalsRaw: unknown = 2,
): number {
  const nums = extractNumericSeries(rows, valueField);
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const ratio = Math.max(0, Math.min(0.45, toFiniteNumber(trimRatioRaw, 0.1)));
  const k = Math.floor(sorted.length * ratio);
  const lowVal = sorted[k] ?? sorted[0] ?? 0;
  const highVal = sorted[sorted.length - 1 - k] ?? sorted[sorted.length - 1] ?? 0;

  let sum = 0;
  for (let i = 0; i < sorted.length; i += 1) {
    const v = sorted[i] ?? 0;
    sum += i < k ? lowVal : i > sorted.length - 1 - k ? highVal : v;
  }
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 2))));
  return Number((sum / sorted.length).toFixed(decimals));
}

export const BUILTIN_RAFT_VEX_REBALANCE_KVCACHE_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@RaftQuorumVerdict',
      description:
        'Classifies control-plane etcd/Raft consensus health into QUORUM_LOST | QUORUM_AT_RISK | WAL_DEGRADED | QUORUM_HEALTHY: @RaftQuorumVerdict(totalVoters, healthyVoters, walFsyncP99Ms?, dbQuotaPct?).',
      fn: (args) => raftQuorumVerdictOpenUI(args[0], args[1], args[2], args[3]),
    }),
    defineOpenUIFunction({
      name: '@VexExploitPriority',
      description:
        'Classifies SBOM CVE + EPSS + KEV + OpenVEX reachability into SUPPRESSED_VEX | P0_IMMEDIATE | P1_SCHEDULED | P2_MONITOR: @VexExploitPriority(cvss, epssPct, inKev?, vexStatus?).',
      fn: (args) => vexExploitPriorityOpenUI(args[0], args[1], args[2], args[3]),
    }),
    defineOpenUIFunction({
      name: '@ConsumerRebalanceHealth',
      description:
        'Classifies Kafka consumer group rebalance & poll saturation into REBALANCE_STORM | LAG_DRAINING | COOPERATIVE_STABLE: @ConsumerRebalanceHealth(totalLag, rebalances1h, pollUtilPct?).',
      fn: (args) => consumerRebalanceHealthOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@KvCachePressureVerdict',
      description:
        'Classifies LLM paged-attention GPU KV-cache occupancy & sequence preemptions into PREEMPTION_THRASHING | PREFIX_EVICTING | PAGED_OPTIMAL: @KvCachePressureVerdict(kvBlocksUsedPct, preemptionsPerMin, prefixHitPct?).',
      fn: (args) => kvCachePressureVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@HostnameSecurityRisk',
      description:
        'Classifies an RFC 1123 DNS hostname into FQDN_SAFE | WILDCARD_SCOPE | PUNYCODE_IDN_RISK | INVALID_HOSTNAME: @HostnameSecurityRisk(hostname).',
      fn: (args) => hostnameSecurityRiskOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@EnvVarInjectionRisk',
      description:
        'Classifies a POSIX environment variable key into STANDARD_CONFIG | SECRET_STORE_REF | DANGEROUS_RUNTIME_OVERRIDE | INVALID_ENV_KEY: @EnvVarInjectionRisk(envName).',
      fn: (args) => envVarInjectionRiskOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@GeometricMean',
      description:
        'Computes prototype-safe ungrouped geometric mean across positive numbers or row fields: @GeometricMean(rows, valueField?, decimals?).',
      fn: (args) => geometricMeanOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@WinsorizedMean',
      description:
        'Computes prototype-safe tail-clamped Winsorized mean across numbers or row fields: @WinsorizedMean(rows, trimRatio?, valueField?, decimals?).',
      fn: (args) => winsorizedMeanOpenUI(args[0], args[1], args[2], args[3]),
    }),
  ];
