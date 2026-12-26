/**
 * Horizon-58: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Typesense in-memory shard RAM watermark verdicts, BentoML adaptive batching
 * runner verdicts, Argo Rollouts canary AnalysisRun verdicts, Vault / OpenBao
 * dynamic secret lease renewal verdicts, AsyncAPI v3.0 channel governance verdicts,
 * CNCF Kyverno ClusterPolicy posture verdicts, PostgreSQL PgBouncer connection
 * pool sizing verdicts, and Tukey Midhinge robust location estimator.
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const ALLOWED_ASYNCAPI_BINDINGS = new Set([
  'kafka',
  'amqp',
  'mqtt',
  'nats',
  'ws',
  'pulsar',
  'redis',
  'googlepubsub',
]);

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
  const lower = sorted[base] ?? 0;
  const upper = sorted[base + 1] ?? lower;
  return lower + rest * (upper - lower);
}

export function typesenseShardMemoryVerdictOpenUI(
  ramUsedPctRaw: unknown,
  queuedBatchesRaw: unknown = 0,
  raftLagDocsRaw: unknown = 0,
):
  | 'WRITE_PAUSE_OOM_BACKPRESSURE_RISK'
  | 'OUT_OF_MEMORY_THRESHOLD_WATCH'
  | 'RAM_INDEX_HEADROOM_HEALTHY' {
  const ramPct = Math.max(0, Math.min(100, toFiniteNumber(ramUsedPctRaw, 0)));
  const batches = Math.max(0, toFiniteNumber(queuedBatchesRaw, 0));
  const lagDocs = Math.max(0, toFiniteNumber(raftLagDocsRaw, 0));
  if (ramPct >= 88 || batches >= 25 || lagDocs >= 1000) {
    return 'WRITE_PAUSE_OOM_BACKPRESSURE_RISK';
  }
  if (ramPct >= 75 || batches >= 8 || lagDocs >= 200) {
    return 'OUT_OF_MEMORY_THRESHOLD_WATCH';
  }
  return 'RAM_INDEX_HEADROOM_HEALTHY';
}

export function bentoAdaptiveBatchVerdictOpenUI(
  p99WaitMsRaw: unknown,
  effectiveBatchRaw: unknown = 16,
  shedPerMinRaw: unknown = 0,
):
  | 'CORK_TIMEOUT_SHEDDING_RISK'
  | 'MAX_LATENCY_PADDING_WATCH'
  | 'ADAPTIVE_WINDOW_OPTIMAL' {
  const waitMs = Math.max(0, toFiniteNumber(p99WaitMsRaw, 0));
  const effBatch = Math.max(0, toFiniteNumber(effectiveBatchRaw, 16));
  const shed = Math.max(0, toFiniteNumber(shedPerMinRaw, 0));
  if (shed > 0 || waitMs >= 110) return 'CORK_TIMEOUT_SHEDDING_RISK';
  if (waitMs >= 35 || effBatch < 4) return 'MAX_LATENCY_PADDING_WATCH';
  return 'ADAPTIVE_WINDOW_OPTIMAL';
}

export function argoCanaryAnalysisVerdictOpenUI(
  failedRunsRaw: unknown,
  errorDeltaPctRaw: unknown = 0,
  canaryWeightPctRaw: unknown = 20,
):
  | 'ERROR_BUDGET_ABORT_ROLLBACK_RISK'
  | 'INCONCLUSIVE_METRIC_PAUSE_WATCH'
  | 'CANARY_ANALYSIS_SLO_VERIFIED' {
  const failed = Math.max(0, toFiniteNumber(failedRunsRaw, 0));
  const errDelta = Math.max(0, toFiniteNumber(errorDeltaPctRaw, 0));
  const weight = Math.max(
    0,
    Math.min(100, toFiniteNumber(canaryWeightPctRaw, 20)),
  );
  if (failed >= 2 || errDelta >= 1.0) {
    return 'ERROR_BUDGET_ABORT_ROLLBACK_RISK';
  }
  if (failed >= 1 || errDelta >= 0.3 || (weight >= 50 && errDelta >= 0.15)) {
    return 'INCONCLUSIVE_METRIC_PAUSE_WATCH';
  }
  return 'CANARY_ANALYSIS_SLO_VERIFIED';
}

export function vaultLeaseRenewalVerdictOpenUI(
  remainingTtlSecRaw: unknown,
  pendingRevocationsRaw: unknown = 0,
  jitterOkRaw: unknown = true,
):
  | 'REVOCATION_QUEUE_OR_EXPIRED_LEASE_RISK'
  | 'MAX_TTL_HORIZON_APPROACHING_WATCH'
  | 'DYNAMIC_LEASE_AUTO_RENEWED' {
  const ttlSec = Math.max(0, toFiniteNumber(remainingTtlSecRaw, 0));
  const revocations = Math.max(0, toFiniteNumber(pendingRevocationsRaw, 0));
  const jitterOk = jitterOkRaw === true || jitterOkRaw === 'true';
  if (ttlSec <= 60 || revocations >= 50) {
    return 'REVOCATION_QUEUE_OR_EXPIRED_LEASE_RISK';
  }
  if (ttlSec <= 300 || revocations >= 5 || !jitterOk) {
    return 'MAX_TTL_HORIZON_APPROACHING_WATCH';
  }
  return 'DYNAMIC_LEASE_AUTO_RENEWED';
}

export function asyncApiChannelVerdictOpenUI(
  rawSpec: unknown,
):
  | 'ASYNCAPI_V3_SCHEMA_PINNED_HARDENED'
  | 'UNVERSIONED_PAYLOAD_OR_AMQP_DEFAULT_WATCH'
  | 'WILDCARD_ADDRESS_OR_LEGACY_V2_RISK'
  | 'INVALID_ASYNCAPI' {
  if (typeof rawSpec !== 'string') return 'INVALID_ASYNCAPI';
  const trimmed = rawSpec.trim();
  if (!trimmed || trimmed.length > 2048 || /[\r\n]/u.test(rawSpec)) {
    return 'INVALID_ASYNCAPI';
  }
  for (const bad of FORBIDDEN_PROPS) {
    if (trimmed.toLowerCase().includes(bad)) return 'INVALID_ASYNCAPI';
  }
  const attrs = new Map<string, string>();
  for (const part of trimmed
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID_ASYNCAPI';
    const k = part.slice(0, eq).trim().toLowerCase();
    const v = part.slice(eq + 1).trim();
    if (!/^[a-z0-9_]{1,32}$/u.test(k) || !v) return 'INVALID_ASYNCAPI';
    attrs.set(k, v);
  }
  const ver = attrs.get('asyncapi') ?? '';
  const addr = attrs.get('address') ?? '';
  const act = (attrs.get('action') ?? '').toLowerCase();
  const bind = (attrs.get('binding') ?? '').toLowerCase();
  const schema = attrs.get('schema') ?? '';
  if (
    !/^(?:3\.0\.[0-9]+|2\.[0-6]\.[0-9]+)$/u.test(ver) ||
    (act !== 'send' && act !== 'receive') ||
    !ALLOWED_ASYNCAPI_BINDINGS.has(bind) ||
    !/^[A-Za-z0-9._/#+*{}:-]{2,160}$/u.test(addr)
  ) {
    return 'INVALID_ASYNCAPI';
  }
  if (
    !ver.startsWith('3.') ||
    addr.includes('*') ||
    addr.includes('#') ||
    addr.includes('+')
  ) {
    return 'WILDCARD_ADDRESS_OR_LEGACY_V2_RISK';
  }
  if (!/(?::v[0-9]+|\.v[0-9]+)$/iu.test(schema) || !/\.v[0-9]+$/iu.test(addr)) {
    return 'UNVERSIONED_PAYLOAD_OR_AMQP_DEFAULT_WATCH';
  }
  return 'ASYNCAPI_V3_SCHEMA_PINNED_HARDENED';
}

export function kyvernoPolicyPostureVerdictOpenUI(
  rawPolicy: unknown,
):
  | 'ENFORCE_FAIL_CLOSED_BACKGROUND_HARDENED'
  | 'AUDIT_MODE_OR_BACKGROUND_OFF_WATCH'
  | 'FAIL_OPEN_OR_WILDCARD_EXCLUDE_RISK'
  | 'INVALID_KYVERNO_POLICY' {
  if (typeof rawPolicy !== 'string') return 'INVALID_KYVERNO_POLICY';
  const trimmed = rawPolicy.trim();
  if (!trimmed || trimmed.length > 2048 || /[\r\n]/u.test(rawPolicy)) {
    return 'INVALID_KYVERNO_POLICY';
  }
  for (const bad of FORBIDDEN_PROPS) {
    if (trimmed.toLowerCase().includes(bad)) return 'INVALID_KYVERNO_POLICY';
  }
  const kv = new Map<string, string>();
  for (const part of trimmed
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID_KYVERNO_POLICY';
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim().replace(/\s+/gu, '');
    if (!/^[A-Za-z][A-Za-z0-9]{1,40}$/u.test(k) || !v) {
      return 'INVALID_KYVERNO_POLICY';
    }
    kv.set(k, v);
  }
  const name = kv.get('policy') ?? '';
  const vfa = (kv.get('validationFailureAction') ?? '').toLowerCase();
  const fp = (kv.get('failurePolicy') ?? '').toLowerCase();
  const bg = (kv.get('background') ?? 'true').toLowerCase();
  if (
    !/^[a-z0-9][a-z0-9.-]{1,120}$/u.test(name) ||
    (vfa !== 'enforce' && vfa !== 'audit') ||
    (fp !== 'fail' && fp !== 'ignore') ||
    (bg !== 'true' && bg !== 'false')
  ) {
    return 'INVALID_KYVERNO_POLICY';
  }
  const excl = (kv.get('excludeNamespaces') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (
    fp === 'ignore' ||
    excl.some((ns) => ns.includes('*') || ns === 'default' || ns === 'production')
  ) {
    return 'FAIL_OPEN_OR_WILDCARD_EXCLUDE_RISK';
  }
  if (vfa === 'audit' || bg !== 'true') {
    return 'AUDIT_MODE_OR_BACKGROUND_OFF_WATCH';
  }
  return 'ENFORCE_FAIL_CLOSED_BACKGROUND_HARDENED';
}

export function pgBouncerPoolSizingVerdictOpenUI(
  rawConfig: unknown,
):
  | 'TRANSACTION_POOL_PREPARED_STMT_HARDENED'
  | 'SESSION_MODE_OR_MISSING_PREPARED_CACHE_WATCH'
  | 'STATEMENT_MODE_OR_BACKEND_EXHAUSTION_RISK'
  | 'INVALID_PGBOUNCER' {
  if (typeof rawConfig !== 'string') return 'INVALID_PGBOUNCER';
  const trimmed = rawConfig.trim();
  if (!trimmed || trimmed.length > 2048) return 'INVALID_PGBOUNCER';
  for (const bad of FORBIDDEN_PROPS) {
    if (trimmed.toLowerCase().includes(bad)) return 'INVALID_PGBOUNCER';
  }
  const kv = new Map<string, string>();
  for (const part of trimmed
    .split(/[;\n]+/u)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('#'))) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID_PGBOUNCER';
    const k = part.slice(0, eq).trim().toLowerCase();
    const v = part.slice(eq + 1).trim().toLowerCase();
    if (!/^[a-z][a-z0-9_]{1,48}$/u.test(k) || !v) return 'INVALID_PGBOUNCER';
    kv.set(k, v);
  }
  const mode = kv.get('pool_mode') ?? '';
  const maxClients = Number(kv.get('max_client_conn'));
  const poolSize = Number(kv.get('default_pool_size'));
  const prepCache = Number(kv.get('max_prepared_statements') ?? '0');
  const sslMode = kv.get('server_tls_sslmode') ?? 'prefer';
  if (
    (mode !== 'transaction' && mode !== 'session' && mode !== 'statement') ||
    !Number.isInteger(maxClients) ||
    maxClients < 1 ||
    !Number.isInteger(poolSize) ||
    poolSize < 1 ||
    !Number.isInteger(prepCache) ||
    prepCache < 0
  ) {
    return 'INVALID_PGBOUNCER';
  }
  if (
    mode === 'statement' ||
    poolSize >= 250 ||
    sslMode === 'disable' ||
    maxClients < poolSize
  ) {
    return 'STATEMENT_MODE_OR_BACKEND_EXHAUSTION_RISK';
  }
  if (
    mode === 'session' ||
    prepCache === 0 ||
    (sslMode !== 'verify-full' && sslMode !== 'verify-ca')
  ) {
    return 'SESSION_MODE_OR_MISSING_PREPARED_CACHE_WATCH';
  }
  return 'TRANSACTION_POOL_PREPARED_STMT_HARDENED';
}

export function midhingeLocationValueOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, valueField);
  if (sorted.length === 0) return 0;
  const q25 = quantileSorted(sorted, 0.25);
  const q75 = quantileSorted(sorted, 0.75);
  const mh = 0.5 * (q25 + q75);
  const decimals = Math.max(
    0,
    Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))),
  );
  return Number(mh.toFixed(decimals));
}

export const BUILTIN_TYPESENSE_BENTOML_ARGO_VAULT_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@TypesenseShardMemoryVerdict',
      description:
        'Classifies Typesense in-memory shard RAM watermark %, queued write batches & Raft peer lag docs into WRITE_PAUSE_OOM_BACKPRESSURE_RISK | OUT_OF_MEMORY_THRESHOLD_WATCH | RAM_INDEX_HEADROOM_HEALTHY: @TypesenseShardMemoryVerdict(ramUsedPct, queuedBatches?, raftLagDocs?).',
      fn: (args) =>
        typesenseShardMemoryVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@BentoAdaptiveBatchVerdict',
      description:
        'Classifies BentoML adaptive batching runner P99 wait ms, effective batch size & shed requests/min into CORK_TIMEOUT_SHEDDING_RISK | MAX_LATENCY_PADDING_WATCH | ADAPTIVE_WINDOW_OPTIMAL: @BentoAdaptiveBatchVerdict(p99WaitMs, effectiveBatchSize?, shedPerMin?).',
      fn: (args) => bentoAdaptiveBatchVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ArgoCanaryAnalysisVerdict',
      description:
        'Classifies Argo Rollouts canary failed AnalysisRun count, error-rate delta % & canary weight % into ERROR_BUDGET_ABORT_ROLLBACK_RISK | INCONCLUSIVE_METRIC_PAUSE_WATCH | CANARY_ANALYSIS_SLO_VERIFIED: @ArgoCanaryAnalysisVerdict(failedRuns, errorDeltaPct?, canaryWeightPct?).',
      fn: (args) => argoCanaryAnalysisVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@VaultLeaseRenewalVerdict',
      description:
        'Classifies Vault / OpenBao dynamic secret remaining lease TTL sec, pending revocations & renewal jitter compliance into REVOCATION_QUEUE_OR_EXPIRED_LEASE_RISK | MAX_TTL_HORIZON_APPROACHING_WATCH | DYNAMIC_LEASE_AUTO_RENEWED: @VaultLeaseRenewalVerdict(remainingTtlSec, pendingRevocations?, jitterOk?).',
      fn: (args) => vaultLeaseRenewalVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@AsyncApiChannelVerdict',
      description:
        'Validates an AsyncAPI v3.0 channel specification for protocol binding, send/receive operation action, pinned schema revision & wildcard/v2 risk: @AsyncApiChannelVerdict(channelSpec).',
      fn: (args) => asyncApiChannelVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@KyvernoPolicyPostureVerdict',
      description:
        'Audits a CNCF Kyverno ClusterPolicy directive spec for Enforce vs Audit action, Fail vs Ignore webhook failurePolicy, background scanning & wildcard namespace exclusions: @KyvernoPolicyPostureVerdict(policySpec).',
      fn: (args) => kyvernoPolicyPostureVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@PgBouncerPoolSizingVerdict',
      description:
        'Evaluates PostgreSQL PgBouncer pool_mode, max_client_conn, default_pool_size, max_prepared_statements & server TLS mode for statement-mode/exhaustion risk: @PgBouncerPoolSizingVerdict(configSpec).',
      fn: (args) => pgBouncerPoolSizingVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@MidhingeLocationValue',
      description:
        'Computes prototype-safe Tukey Midhinge robust location estimator (0.5 * (Q0.25 + Q0.75)) across a numeric array or object row field: @MidhingeLocationValue(rows, valueField?, decimals?).',
      fn: (args) => midhingeLocationValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
