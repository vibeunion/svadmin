/**
 * Extracted multi-channel Markdown/HTML summary formatters for Horizon-30..36 enterprise Surface widgets,
 * keeping `openui-consumer-channels.ts` modular and comfortably below 750 lines.
 */

import { summarizeLateEnterpriseWidget } from './openui-consumer-late-lines.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import type { SurfaceWidget } from './types.js';

export interface SummarizedWidgetChannelLine {
  readonly markdown: string;
  readonly html: string;
}

export function summarizeExtendedEnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;
  if (w.type === 'breadcrumb-bar') {
    const items = Array.isArray(p['items']) ? p['items'] : [];
    const crumbs = items
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .map((it) => String(it['label'] ?? it['key'] ?? ''))
      .join(' / ');
    return {
      markdown: `**${title || 'Path'}**: ${crumbs}`,
      html: `<b>${escapeNotificationHtml(title || 'Path')}</b>: ${escapeNotificationHtml(crumbs)}`,
    };
  }
  if (w.type === 'schema-field-table') {
    const fields = Array.isArray(p['fields']) ? p['fields'] : [];
    const cols = fields
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 6)
      .map((it) => `${String(it['name'] ?? '')}:${String(it['type'] ?? '')}`)
      .join(', ');
    return {
      markdown: `**${title}** — ${cols}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(cols)}`,
    };
  }
  if (w.type === 'release-rollout-card') {
    const ver = typeof p['version'] === 'string' ? p['version'] : '';
    const waves = Array.isArray(p['waves']) ? p['waves'] : [];
    const waveText = waves
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .map((it) => `${String(it['label'] ?? '')} ${String(it['weightPercent'] ?? 0)}% (${String(it['status'] ?? 'pending')})`)
      .join(' -> ');
    return {
      markdown: `**${title}** (${ver}) — ${waveText}`,
      html: `<b>${escapeNotificationHtml(title)}</b> (${escapeNotificationHtml(ver)}) — ${escapeNotificationHtml(waveText)}`,
    };
  }
  if (w.type === 'cost-breakdown-card') {
    const cur = typeof p['currency'] === 'string' ? p['currency'] : '$';
    const items = Array.isArray(p['items']) ? p['items'] : [];
    const parts = items
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .map((it) => `${String(it['label'] ?? '')}: ${cur}${String(it['amount'] ?? 0)}`)
      .join(' | ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'timeline-feed') {
    const events = Array.isArray(p['events']) ? p['events'] : [];
    const parts = events
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 4)
      .map((it) => `[${String(it['timestamp'] ?? '')}] ${String(it['actor'] ?? 'system')}: ${String(it['title'] ?? it['action'] ?? '')}`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'audit-diff-card') {
    const changes = Array.isArray(p['changes']) ? p['changes'] : [];
    const parts = changes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['field'] ?? '')}: ${String(it['before'] ?? '—')} -> ${String(it['after'] ?? '—')}`)
      .join(' | ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'rate-limit-gauge') {
    const used = typeof p['used'] === 'number' ? p['used'] : 0;
    const limit = typeof p['limit'] === 'number' ? p['limit'] : 100;
    const unit = typeof p['unit'] === 'string' && p['unit'] ? ` ${p['unit']}` : '';
    const reset = typeof p['resetSeconds'] === 'number' ? ` (reset ${p['resetSeconds']}s)` : '';
    return {
      markdown: `**${title}**: ${used}/${limit}${unit}${reset}`,
      html: `<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(`${used}/${limit}${unit}${reset}`)}`,
    };
  }
  if (w.type === 'environment-matrix') {
    const rows = Array.isArray(p['rows']) ? p['rows'] : Array.isArray(p['services']) ? p['services'] : [];
    const parts = rows
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .map((it) => {
        const cells = Array.isArray(it['cells']) ? it['cells'] : [];
        const vers = cells
          .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
          .map((c) => String(c['version'] ?? ''))
          .join('/');
        return `${String(it['serviceLabel'] ?? it['service'] ?? it['serviceId'] ?? '')} [${vers}]`;
      })
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'kanban-swimlane') {
    const lanes = Array.isArray(p['lanes']) ? p['lanes'] : [];
    const parts = lanes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .map((it) => `${String(it['label'] ?? it['id'] ?? '')} (${Array.isArray(it['cards']) ? it['cards'].length : 0})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'incident-postmortem-card') {
    const inc = typeof p['incidentId'] === 'string' ? p['incidentId'] : 'INC';
    const sev = typeof p['severity'] === 'string' ? p['severity'].toUpperCase() : 'SEV';
    const rc = typeof p['rootCause'] === 'string' ? p['rootCause'] : '';
    return {
      markdown: `**[${sev}] ${inc} ${title}** — ${rc}`,
      html: `<b>[${escapeNotificationHtml(sev)}] ${escapeNotificationHtml(inc)} ${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(rc)}`,
    };
  }
  if (w.type === 'feature-flag-table') {
    const flags = Array.isArray(p['flags']) ? p['flags'] : [];
    const parts = flags
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['key'] ?? '')}=${it['enabled'] === true ? `${String(it['rolloutPercent'] ?? 100)}%` : 'OFF'}`)
      .join(' | ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'api-endpoint-catalog') {
    const endpoints = Array.isArray(p['endpoints']) ? p['endpoints'] : [];
    const parts = endpoints
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['method'] ?? 'GET')} ${String(it['path'] ?? '/')}`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'webhook-delivery-table') {
    const deliveries = Array.isArray(p['deliveries']) ? p['deliveries'] : [];
    const parts = deliveries
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['eventType'] ?? '')} [${String(it['statusCode'] ?? 0)}]`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'secret-rotation-card') {
    const secrets = Array.isArray(p['secrets']) ? p['secrets'] : [];
    const parts = secrets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['name'] ?? '')} (${String(it['ageDays'] ?? 0)}d/${String(it['maxAgeDays'] ?? 90)}d ${String(it['status'] ?? 'healthy')})`)
      .join(' | ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'queue-backlog-card') {
    const queues = Array.isArray(p['queues']) ? p['queues'] : [];
    const parts = queues
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['queueName'] ?? '')} (lag ${String(it['lagCount'] ?? 0)})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'compliance-control-table') {
    const controls = Array.isArray(p['controls']) ? p['controls'] : [];
    const parts = controls
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `[${String(it['framework'] ?? '')}] ${String(it['controlId'] ?? '')}: ${String(it['status'] ?? 'passing')}`)
      .join(' | ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'certificate-expiry-table') {
    const certs = Array.isArray(p['certificates']) ? p['certificates'] : [];
    const parts = certs
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['domain'] ?? '')} (${String(it['daysRemaining'] ?? 0)}d ${String(it['status'] ?? 'valid')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'cron-job-schedule-card') {
    const jobs = Array.isArray(p['jobs']) ? p['jobs'] : [];
    const parts = jobs
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['name'] ?? '')} [${String(it['schedule'] ?? '')}] (${String(it['status'] ?? 'succeeded')})`)
      .join(' | ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'migration-history-table') {
    const migrations = Array.isArray(p['migrations']) ? p['migrations'] : [];
    const parts = migrations
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['version'] ?? '')}:${String(it['name'] ?? '')} (${String(it['status'] ?? 'applied')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'risk-matrix-card') {
    const risks = Array.isArray(p['risks']) ? p['risks'] : [];
    const parts = risks
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['title'] ?? '')} [L${String(it['likelihood'] ?? 1)}xI${String(it['impact'] ?? 1)}]`)
      .join(' | ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'tenant-isolation-card') {
    const tenants = Array.isArray(p['tenants']) ? p['tenants'] : [];
    const parts = tenants
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['name'] ?? '')} [${String(it['isolationMode'] ?? 'shared-rls')}/${String(it['kmsMode'] ?? 'shared')}]`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'backup-snapshot-table') {
    const snapshots = Array.isArray(p['snapshots']) ? p['snapshots'] : [];
    const parts = snapshots
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['cluster'] ?? '')} (RPO ${String(it['rpoMinutes'] ?? 0)}m · ${String(it['restoreDrillStatus'] ?? 'verified')})`)
      .join(' | ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'dns-record-table') {
    const records = Array.isArray(p['records']) ? p['records'] : [];
    const parts = records
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['recordType'] ?? 'A')} ${String(it['name'] ?? '')} -> ${String(it['target'] ?? '')}`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'ab-experiment-card') {
    const variants = Array.isArray(p['variants']) ? p['variants'] : [];
    const parts = variants
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['name'] ?? '')}: ${String(it['conversionRatePercent'] ?? 0)}%`)
      .join(' vs ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'sso-federation-card') {
    const conns = Array.isArray(p['connections']) ? p['connections'] : [];
    const parts = conns
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['providerName'] ?? '')} [${String(it['protocol'] ?? 'oidc')}] (${String(it['status'] ?? 'healthy')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'connection-pool-gauge') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['poolName'] ?? '')} ${String(it['activeConnections'] ?? 0)}/${String(it['maxConnections'] ?? 100)}`)
      .join(' | ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'replication-topology-table') {
    const nodes = Array.isArray(p['nodes']) ? p['nodes'] : [];
    const parts = nodes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['nodeName'] ?? '')} (${String(it['replicationLagMs'] ?? 0)}ms ${String(it['status'] ?? 'streaming')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'finops-anomaly-card') {
    const cur = typeof p['currency'] === 'string' && p['currency'] ? p['currency'] : '$';
    const anomalies = Array.isArray(p['anomalies']) ? p['anomalies'] : [];
    const parts = anomalies
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['service'] ?? '')}: ${cur}${String(it['actualSpend'] ?? 0)}/${cur}${String(it['expectedSpend'] ?? 0)}`)
      .join(' | ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'k8s-workload-card') {
    const workloads = Array.isArray(p['workloads']) ? p['workloads'] : [];
    const parts = workloads
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['name'] ?? '')} ${String(it['readyReplicas'] ?? 0)}/${String(it['desiredReplicas'] ?? 0)} (${String(it['status'] ?? 'running')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'cdn-cache-analytics-card') {
    const regions = Array.isArray(p['regions']) ? p['regions'] : [];
    const parts = regions
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['popRegion'] ?? '')} hit ${String(it['hitRatioPercent'] ?? 0)}%`)
      .join(' | ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'data-lineage-card') {
    const nodes = Array.isArray(p['nodes']) ? p['nodes'] : [];
    const parts = nodes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['assetName'] ?? '')} (${String(it['freshnessLagMinutes'] ?? 0)}m/${String(it['slaMinutes'] ?? 0)}m ${String(it['status'] ?? 'fresh')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'row-level-policy-table') {
    const policies = Array.isArray(p['policies']) ? p['policies'] : [];
    const parts = policies
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['tableName'] ?? '')}.${String(it['policyName'] ?? '')} [${String(it['mode'] ?? 'RESTRICTIVE')}] (${String(it['status'] ?? 'enforced')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'design-token-audit-card') {
    const pkgs = Array.isArray(p['packages']) ? p['packages'] : [];
    const parts = pkgs
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['packageName'] ?? '')} ${String(it['zeroStyleComponents'] ?? 0)}/${String(it['totalComponents'] ?? 0)} (${String(it['status'] ?? 'compliant')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'a11y-contrast-matrix-table') {
    const pairs = Array.isArray(p['pairs']) ? p['pairs'] : [];
    const parts = pairs
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['pairName'] ?? '')} ${String(it['contrastRatio'] ?? 0)}:1 [${String(it['status'] ?? 'aa')}]`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'css-bundle-budget-card') {
    const bundles = Array.isArray(p['bundles']) ? p['bundles'] : [];
    const parts = bundles
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['entryName'] ?? '')} ${String(it['brotliKb'] ?? 0)}/${String(it['budgetKb'] ?? 0)}KB (${String(it['status'] ?? 'within-budget')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'agent-handoff-topology-card') {
    const handoffs = Array.isArray(p['handoffs']) ? p['handoffs'] : [];
    const parts = handoffs
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['fromAgent'] ?? '')}→${String(it['toAgent'] ?? '')} (${String(it['transferredTokens'] ?? 0)} tok, ${String(it['status'] ?? 'completed')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'api-gateway-route-card') {
    const routes = Array.isArray(p['routes']) ? p['routes'] : [];
    const parts = routes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['method'] ?? 'ANY')} ${String(it['routePrefix'] ?? '/')} (${String(it['rps'] ?? 0)} rps · 5xx ${String(it['error5xxPercent'] ?? 0)}%)`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'service-mesh-mtls-card') {
    const edges = Array.isArray(p['edges']) ? p['edges'] : [];
    const parts = edges
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['sourceService'] ?? '')}->${String(it['destinationService'] ?? '')} [${String(it['mtlsMode'] ?? 'STRICT')}]`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'vector-index-health-card') {
    const indexes = Array.isArray(p['indexes']) ? p['indexes'] : [];
    const parts = indexes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['collectionName'] ?? '')} [${String(it['indexType'] ?? 'HNSW')}] R@10 ${String(it['recallAt10Percent'] ?? 0)}%`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'audit-retention-policy-table') {
    const streams = Array.isArray(p['streams']) ? p['streams'] : [];
    const parts = streams
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['logStream'] ?? '')} [${String(it['framework'] ?? 'SOC2')}] ${String(it['retentionDays'] ?? 0)}d/${String(it['requiredMinDays'] ?? 0)}d`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'slo-burn-rate-card') {
    const objectives = Array.isArray(p['objectives']) ? p['objectives'] : [];
    const parts = objectives
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['service'] ?? '')} budget ${String(it['budgetRemainingPercent'] ?? 0)}% (1h ${String(it['fastBurn1h'] ?? 0)}x)`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'sbom-vulnerability-table') {
    const pkgs = Array.isArray(p['packages']) ? p['packages'] : [];
    const parts = pkgs
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['packageName'] ?? '')}@${String(it['version'] ?? '')} ${String(it['cveId'] ?? '')} [CVSS ${String(it['cvssScore'] ?? 0)}]`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'chaos-experiment-card') {
    const exps = Array.isArray(p['experiments']) ? p['experiments'] : [];
    const parts = exps
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['title'] ?? '')} [${String(it['faultType'] ?? '')}] MTTR ${String(it['recoverySeconds'] ?? 0)}s`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'quota-entitlement-table') {
    const ents = Array.isArray(p['entitlements']) ? p['entitlements'] : [];
    const parts = ents
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['featureLabel'] ?? '')} ${String(it['usedUnits'] ?? 0)}/${String(it['limitUnits'] ?? 0)} ${String(it['unit'] ?? '')}`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'dora-metrics-scorecard') {
    const teams = Array.isArray(p['teams']) ? p['teams'] : [];
    const parts = teams
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['teamName'] ?? '')} (${String(it['deploymentFrequencyPerDay'] ?? 0)}/d · CFR ${String(it['changeFailureRatePercent'] ?? 0)}% [${String(it['band'] ?? 'high')}])`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'waf-threat-rule-table') {
    const rules = Array.isArray(p['rules']) ? p['rules'] : [];
    const parts = rules
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['ruleId'] ?? '')} ${String(it['ruleName'] ?? '')} (${String(it['blockedRequests'] ?? 0)}/${String(it['matchedRequests'] ?? 0)} [${String(it['action'] ?? 'block')}])`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'gpu-cluster-utilization-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['poolName'] ?? '')} [${String(it['acceleratorType'] ?? '')}] SM ${String(it['smUtilizationPercent'] ?? 0)}% · VRAM ${String(it['vramUsedGb'] ?? 0)}/${String(it['vramTotalGb'] ?? 0)}GB`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'change-freeze-calendar-card') {
    const wins = Array.isArray(p['windows']) ? p['windows'] : [];
    const parts = wins
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['windowTitle'] ?? '')} (${String(it['remainingHours'] ?? 0)}h left · ${String(it['enforcement'] ?? 'strict-lock')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'cost-allocation-matrix') {
    const cur = typeof p['currency'] === 'string' && p['currency'] ? p['currency'] : '$';
    const units = Array.isArray(p['allocations']) ? p['allocations'] : [];
    const parts = units
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => {
        const tot = Number(it['computeUsd'] ?? 0) + Number(it['aiTokensUsd'] ?? 0) + Number(it['storageUsd'] ?? 0);
        return `${String(it['businessUnit'] ?? '')} ${cur}${tot}/${cur}${String(it['budgetUsd'] ?? 0)}`;
      })
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'incident-oncall-schedule-card') {
    const rots = Array.isArray(p['rotations']) ? p['rotations'] : [];
    const parts = rots
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['rotationName'] ?? '')} @${String(it['primaryResponder'] ?? '')} (${String(it['handoffRemainingHours'] ?? 0)}h · ${String(it['coverageState'] ?? 'covered')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'data-quality-rule-table') {
    const rules = Array.isArray(p['rules']) ? p['rules'] : [];
    const parts = rules
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['datasetName'] ?? '')} ${String(it['ruleName'] ?? '')} (fail ${String(it['failedRows'] ?? 0)}/${String(it['evaluatedRows'] ?? 0)})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'model-registry-card') {
    const models = Array.isArray(p['models']) ? p['models'] : [];
    const parts = models
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['modelName'] ?? '')}:${String(it['versionTag'] ?? '')} (${String(it['trafficWeightPercent'] ?? 0)}% · ${String(it['stage'] ?? 'champion')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'database-index-health-table') {
    const idxs = Array.isArray(p['indexes']) ? p['indexes'] : [];
    const parts = idxs
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['indexName'] ?? '')} (${String(it['sizeMb'] ?? 0)}MB · bloat ${String(it['bloatPercent'] ?? 0)}% · ${String(it['recommendedAction'] ?? 'keep')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'shadow-traffic-diff-card') {
    const routes = Array.isArray(p['routes']) ? p['routes'] : [];
    const parts = routes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['routePattern'] ?? '')} (diff ${String(it['mismatchPercent'] ?? 0)}% · ${String(it['parityVerdict'] ?? 'matched')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'prompt-drift-monitor-card') {
    const mons = Array.isArray(p['monitors']) ? p['monitors'] : [];
    const parts = mons
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['templateName'] ?? '')} (PSI ${String(it['psiScore'] ?? 0)} · ${String(it['driftStatus'] ?? 'stable')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'disaster-recovery-drill-card') {
    const drills = Array.isArray(p['drills']) ? p['drills'] : [];
    const parts = drills
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['serviceName'] ?? '')} (RTO ${String(it['measuredRtoMinutes'] ?? 0)}/${String(it['targetRtoMinutes'] ?? 0)}m · ${String(it['drillStatus'] ?? 'verified')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'supply-chain-attestation-card') {
    const arts = Array.isArray(p['artifacts']) ? p['artifacts'] : [];
    const parts = arts
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['artifactName'] ?? '')} (SLSA ${String(it['slsaLevel'] ?? 'L1')} · ${String(it['gateStatus'] ?? 'verified')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'queue-dead-letter-card') {
    const qs = Array.isArray(p['queues']) ? p['queues'] : [];
    const parts = qs
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['queueName'] ?? '')} (${String(it['deadLetterCount'] ?? 0)} msgs · ${String(it['failureClass'] ?? '')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'tenant-quota-anomaly-card') {
    const tens = Array.isArray(p['tenants']) ? p['tenants'] : [];
    const parts = tens
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['tenantName'] ?? '')} (${String(it['burstRps'] ?? 0)}/${String(it['baselineRps'] ?? 0)} RPS · ${String(it['posture'] ?? 'isolated')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  if (w.type === 'search-relevance-bench-card') {
    const cohs = Array.isArray(p['cohorts']) ? p['cohorts'] : [];
    const parts = cohs
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map((it) => `${String(it['cohortName'] ?? '')} (NDCG ${String(it['ndcgAt10'] ?? 0)} · ${String(it['verdict'] ?? 'optimal')})`)
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }
  return summarizeLateEnterpriseWidget(w, title);
}
