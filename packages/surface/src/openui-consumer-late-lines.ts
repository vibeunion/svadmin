/**
 * Extracted multi-channel Markdown/HTML summary formatters for Horizon-44+ enterprise Surface widgets,
 * keeping `openui-consumer-extra-lines.ts` comfortably below 800 lines.
 */

import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { summarizeH54EnterpriseWidget } from './openui-consumer-h54-lines.js';
import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeLateEnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'cost-anomaly-attribution-card') {
    const cur = typeof p['currency'] === 'string' && p['currency'] ? p['currency'] : '$';
    const drivers = Array.isArray(p['drivers']) ? p['drivers'] : [];
    const parts = drivers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['dimensionLabel'] ?? '')}: ${cur}${String(it['observedDailyUsd'] ?? 0)}/${cur}${String(it['baselineDailyUsd'] ?? 0)} (${String(it['sigmaZScore'] ?? 0)}σ · ${String(it['severity'] ?? 'normal')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'zero-trust-device-posture-card') {
    const cohorts = Array.isArray(p['cohorts']) ? p['cohorts'] : [];
    const parts = cohorts
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['cohortLabel'] ?? '')} (mTLS ${String(it['mtlsBoundCount'] ?? 0)}/${String(it['totalEndpoints'] ?? 0)} · ${String(it['verdict'] ?? 'trusted')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'api-deprecation-sunset-card') {
    const endpoints = Array.isArray(p['endpoints']) ? p['endpoints'] : [];
    const parts = endpoints
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['endpointRoute'] ?? '')} -> ${String(it['replacementRoute'] ?? '')} (${String(it['daysUntilSunset'] ?? 0)}d · ${String(it['urgency'] ?? 'planned')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'cdc-replication-slot-card') {
    const slots = Array.isArray(p['slots']) ? p['slots'] : [];
    const parts = slots
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['slotName'] ?? '')} (WAL ${String(it['retainedWalMb'] ?? 0)}/${String(it['maxSafeWalMb'] ?? 0)}MB · ${String(it['health'] ?? 'healthy')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'egress-allowlist-audit-card') {
    const rules = Array.isArray(p['rules']) ? p['rules'] : [];
    const parts = rules
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['destinationPattern'] ?? '')} [${String(it['protocolPort'] ?? 'HTTPS:443')}] (SSRF blocked ${String(it['deniedSsrfAttempts'] ?? 0)} · ${String(it['verdict'] ?? 'enforced')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'feature-flag-blast-radius-card') {
    const flags = Array.isArray(p['flags']) ? p['flags'] : [];
    const parts = flags
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['flagKey'] ?? '')} (${String(it['exposedTenants'] ?? 0)}/${String(it['totalTenants'] ?? 1)} tenants · ${String(it['errorDeltaBps'] ?? 0)}bps · ${String(it['posture'] ?? 'contained')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'db-lock-contention-card') {
    const blockers = Array.isArray(p['blockers']) ? p['blockers'] : [];
    const parts = blockers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `PID ${String(it['blockerPid'] ?? 0)} ${String(it['relationName'] ?? '')} [${String(it['lockMode'] ?? 'RowExclusive')}] (${String(it['blockedWaitersCount'] ?? 0)} waiters · ${String(it['maxWaitDurationMs'] ?? 0)}ms · ${String(it['severity'] ?? 'nominal')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'greenops-carbon-intensity-card') {
    const regions = Array.isArray(p['regions']) ? p['regions'] : [];
    const parts = regions
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['regionLabel'] ?? '')} (${String(it['gramsCo2PerKwh'] ?? 0)}gCO2/kWh · ${String(it['renewablePercent'] ?? 0)}% renewable · ${String(it['band'] ?? 'low-carbon')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'kafka-partition-skew-card') {
    const topics = Array.isArray(p['topics']) ? p['topics'] : [];
    const parts = topics
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['topicName'] ?? '')} (lag ${String(it['maxPartitionLag'] ?? 0)}/${String(it['medianPartitionLag'] ?? 0)} · URP ${String(it['underReplicatedPartitions'] ?? 0)} · ${String(it['posture'] ?? 'balanced')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'k8s-pdb-eviction-readiness-card') {
    const budgets = Array.isArray(p['budgets']) ? p['budgets'] : [];
    const parts = budgets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['workloadName'] ?? '')} [ns/${String(it['namespace'] ?? '')}] (allow ${String(it['disruptionsAllowed'] ?? 0)} · ${String(it['status'] ?? 'drain-safe')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'oauth-token-scope-audit-card') {
    const clients = Array.isArray(p['clients']) ? p['clients'] : [];
    const parts = clients
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clientName'] ?? '')} (TTL ${String(it['ttlHours'] ?? 0)}h · wildcard ${String(it['wildcardScopeCount'] ?? 0)} · ${String(it['risk'] ?? 'scoped-short-lived')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'finops-commitment-coverage-card') {
    const cur = typeof p['currency'] === 'string' && p['currency'] ? p['currency'] : '$';
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['poolLabel'] ?? '')} (${cur}${String(it['committedSpendUsd'] ?? 0)}/${cur}${String(it['totalEligibleSpendUsd'] ?? 0)} · waste ${cur}${String(it['unusedWasteUsd'] ?? 0)} · ${String(it['grade'] ?? 'optimal')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'mtls-spiffe-trust-card') {
    const workloads = Array.isArray(p['workloads']) ? p['workloads'] : [];
    const parts = workloads
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['spiffeId'] ?? '')} (TTL ${String(it['svidTtlMinutes'] ?? 0)}m · bundle ${String(it['bundleAgeHours'] ?? 0)}h · ${String(it['posture'] ?? 'verified-strict')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'graphql-query-complexity-card') {
    const operations = Array.isArray(p['operations']) ? p['operations'] : [];
    const parts = operations
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['operationName'] ?? '')} (depth ${String(it['queryDepth'] ?? 1)}/${String(it['maxAllowedDepth'] ?? 8)} · cost ${String(it['costPoints'] ?? 0)}/${String(it['costBudget'] ?? 1000)} · ${String(it['posture'] ?? 'within-budget')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'object-storage-lifecycle-card') {
    const cur = typeof p['currency'] === 'string' && p['currency'] ? p['currency'] : '$';
    const buckets = Array.isArray(p['buckets']) ? p['buckets'] : [];
    const parts = buckets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['bucketName'] ?? '')} (cold ${String(it['coldEligibleTb'] ?? 0)}/${String(it['hotStorageTb'] ?? 0)}TB · save ${cur}${String(it['estimatedMonthlySavingsUsd'] ?? 0)} · ${String(it['posture'] ?? 'optimized')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'tenant-noisy-neighbor-card') {
    const tenants = Array.isArray(p['tenants']) ? p['tenants'] : [];
    const parts = tenants
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tenantKey'] ?? '')} (RPS ${String(it['burstRps'] ?? 0)}/${String(it['quotaRps'] ?? 1)} · CPU ${String(it['cpuSharePct'] ?? 0)}% · ${String(it['posture'] ?? 'fair-share')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'bgp-route-health-card') {
    const peers = Array.isArray(p['peers']) ? p['peers'] : [];
    const parts = peers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `AS${String(it['peerAsn'] ?? 0)} ${String(it['peerLabel'] ?? '')} (pfx ${String(it['acceptedPrefixes'] ?? 0)}/${String(it['maxPrefixLimit'] ?? 1)} · flaps ${String(it['flapCount1h'] ?? 0)} · ${String(it['posture'] ?? 'established-stable')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'wasm-plugin-sandbox-card') {
    const plugins = Array.isArray(p['plugins']) ? p['plugins'] : [];
    const parts = plugins
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['pluginName'] ?? '')} (mem ${String(it['memoryUsedMb'] ?? 0)}/${String(it['memoryLimitMb'] ?? 1)}MB · traps ${String(it['hostcallTrapCount'] ?? 0)} · ${String(it['posture'] ?? 'sandbox-healthy')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'pii-column-classification-card') {
    const columns = Array.isArray(p['columns']) ? p['columns'] : [];
    const parts = columns
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tableColumn'] ?? '')} (${String(it['sensitivityClass'] ?? 'PII')} · ${String(it['posture'] ?? 'masked-encrypted')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'read-replica-routing-card') {
    const replicas = Array.isArray(p['replicas']) ? p['replicas'] : [];
    const parts = replicas
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['replicaName'] ?? '')} (lag ${String(it['replayLagMs'] ?? 0)}ms/${String(it['maxStaleReadMs'] ?? 100)}ms · ${String(it['posture'] ?? 'serving-fresh')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'etcd-raft-quorum-card') {
    const members = Array.isArray(p['members']) ? p['members'] : [];
    const parts = members
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['memberName'] ?? '')} [${String(it['role'] ?? 'follower')}] (fsync ${String(it['walFsyncP99Ms'] ?? 0)}ms · ${String(it['posture'] ?? 'voter-healthy')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'supply-chain-cve-vex-card') {
    const findings = Array.isArray(p['findings']) ? p['findings'] : [];
    const parts = findings
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['cveId'] ?? '')} ${String(it['packageName'] ?? '')} (CVSS ${String(it['cvssScore'] ?? 0)} · VEX=${String(it['vexStatus'] ?? 'affected')} · ${String(it['posture'] ?? 'patch-scheduled')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'kafka-consumer-rebalance-card') {
    const groups = Array.isArray(p['groups']) ? p['groups'] : [];
    const parts = groups
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['groupId'] ?? '')} (lag ${String(it['totalLagRecords'] ?? 0)} · reb ${String(it['rebalances1h'] ?? 0)} · ${String(it['posture'] ?? 'cooperative-stable')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'gpu-kv-cache-eviction-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['poolName'] ?? '')} (KV ${String(it['kvBlocksUsedPct'] ?? 0)}% · hit ${String(it['prefixHitPct'] ?? 0)}% · ${String(it['posture'] ?? 'paged-optimal')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'ebpf-probe-overhead-card') {
    const probes = Array.isArray(p['probes']) ? p['probes'] : [];
    const parts = probes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['probeName'] ?? '')} (${String(it['hookPoint'] ?? '')} · CPU ${String(it['cpuOverheadPct'] ?? 0)}% · ${String(it['posture'] ?? 'jit-nominal')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'oidc-jwk-keyset-rotation-card') {
    const keys = Array.isArray(p['keys']) ? p['keys'] : [];
    const parts = keys
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['kid'] ?? '')} [${String(it['alg'] ?? 'ES256')} · age ${String(it['ageDays'] ?? 0)}d/${String(it['maxAgeDays'] ?? 90)}d · ${String(it['posture'] ?? 'dual-key-healthy')}]`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'clickhouse-merge-part-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const parts = tables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tableName'] ?? '')} (parts ${String(it['activeParts'] ?? 0)}/${String(it['throttleThresholdParts'] ?? 300)} · ${String(it['posture'] ?? 'compaction-optimal')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'temporal-workflow-dlq-card') {
    const queues = Array.isArray(p['queues']) ? p['queues'] : [];
    const parts = queues
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['taskQueue'] ?? '')} (stuck ${String(it['stuckWorkflows'] ?? 0)} · nonDet ${String(it['nonDetErrors'] ?? 0)} · ${String(it['posture'] ?? 'deterministic-clean')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'cilium-network-policy-drop-card') {
    const policies = Array.isArray(p['policies']) ? p['policies'] : [];
    const parts = policies
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['policyName'] ?? '')} (${String(it['direction'] ?? 'egress')} · drop ${String(it['droppedPps'] ?? 0)} pps · ${String(it['posture'] ?? 'enforcing-zero-drop')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'pgbouncer-transaction-pool-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['databasePool'] ?? '')} (sv ${String(it['svActive'] ?? 0)}/${String(it['maxPoolSize'] ?? 100)} · waiting ${String(it['clWaiting'] ?? 0)} · ${String(it['posture'] ?? 'pool-balanced')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'otel-collector-backpressure-card') {
    const pipelines = Array.isArray(p['pipelines']) ? p['pipelines'] : [];
    const parts = pipelines
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['pipelineName'] ?? '')} (queue ${String(it['queueFillPct'] ?? 0)}% · refused ${String(it['refusedSpansPct'] ?? 0)}% · ${String(it['posture'] ?? 'pipeline-healthy')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'argocd-gitops-drift-card') {
    const apps = Array.isArray(p['apps']) ? p['apps'] : [];
    const parts = apps
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['appName'] ?? '')} (drifted ${String(it['driftedResources'] ?? 0)} · ${String(it['posture'] ?? 'synced-healthy')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'vault-lease-renewal-card') {
    const engines = Array.isArray(p['engines']) ? p['engines'] : [];
    const parts = engines
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['mountPath'] ?? '')} (exp15m ${String(it['expiringUnder15m'] ?? 0)} · failed ${String(it['failedRenewals'] ?? 0)} · ${String(it['posture'] ?? 'renewing-healthy')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'valkey-slot-migration-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const parts = shards
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['shardGroup'] ?? '')} (slots ${String(it['ownedSlots'] ?? 0)} · mig ${String(it['migratingSlots'] ?? 0)} · ${String(it['posture'] ?? 'slots-balanced')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'ceph-osd-scrub-health-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['poolName'] ?? '')} (degraded ${String(it['degradedPgs'] ?? 0)} · osd ${String(it['maxOsdFillPct'] ?? 0)}% · ${String(it['posture'] ?? 'active-clean')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'kyverno-admission-policy-card') {
    const policies = Array.isArray(p['policies']) ? p['policies'] : [];
    const parts = policies
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['policyName'] ?? '')} (${String(it['mode'] ?? 'Enforce')} · blocked ${String(it['blockedCount'] ?? 0)} · p99 ${String(it['webhookP99Ms'] ?? 0)} ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'nats-jetstream-consumer-lag-card') {
    const consumers = Array.isArray(p['consumers']) ? p['consumers'] : [];
    const parts = consumers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['streamConsumer'] ?? '')} (ack ${String(it['ackPending'] ?? 0)}/${String(it['maxAckPending'] ?? 0)} · redeliv ${String(it['redeliveredCount'] ?? 0)})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'iceberg-compaction-health-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const parts = tables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['tableName'] ?? '')} (small ${String(it['smallFileRatioPct'] ?? 0)}% · deletes ${String(it['deleteFileCount'] ?? 0)})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'ray-cluster-actor-quota-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['actorPool'] ?? '')} (plasma ${String(it['plasmaFillPct'] ?? 0)}% · spill ${String(it['spilledMbPerSec'] ?? 0)} MB/s)`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'trivy-image-vuln-gate-card') {
    const images = Array.isArray(p['images']) ? p['images'] : [];
    const parts = images
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['imageRef'] ?? '')} (crit ${String(it['criticalFixable'] ?? 0)} · kev ${String(it['kevMatchedCount'] ?? 0)})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH54EnterpriseWidget(w, title);
}
