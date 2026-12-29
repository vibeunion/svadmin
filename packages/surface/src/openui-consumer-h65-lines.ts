/**
 * Multi-channel Markdown/HTML summary formatters for Horizon-65+ enterprise Surface widgets,
 * keeping `openui-consumer-h54-lines.ts` untouched below 800 lines.
 */

import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { summarizeH76EnterpriseWidget } from './openui-consumer-h76-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH65EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'argocd-application-sync-drift-card') {
    const apps = Array.isArray(p['applications']) ? p['applications'] : [];
    const parts = apps
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['appTargetRevision'] ?? '')} (drift ${String(it['outOfSyncResources'] ?? 0)} · hooks ${String(it['failedSyncHooks'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'vitess-shard-tablet-replication-card') {
    const tablets = Array.isArray(p['tablets']) ? p['tablets'] : [];
    const parts = tablets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['keyspaceShardTablet'] ?? '')} (lag ${String(it['replicationLagSec'] ?? 0)}s · prsFail ${String(it['reparentFailures'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'linkerd-service-profile-budget-card') {
    const routes = Array.isArray(p['routes']) ? p['routes'] : [];
    const parts = routes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['routeServiceProfile'] ?? '')} (budget ${String(it['retryBudgetUsedPct'] ?? 0)}% · p99 ${String(it['routeLatencyP99Ms'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'ray-cluster-autoscaler-spill-card') {
    const groups = Array.isArray(p['workerGroups']) ? p['workerGroups'] : [];
    const parts = groups
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterWorkerGroup'] ?? '')} (spill ${String(it['plasmaSpillGib'] ?? 0)}GiB · oom ${String(it['workerOomKills'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'certmanager-certificate-renewal-drift-card') {
    const certs = Array.isArray(p['certificates']) ? p['certificates'] : [];
    const parts = certs
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['namespaceCertificateIssuer'] ?? '')} (ttl ${String(it['hoursUntilExpiry'] ?? 0)}h · fail ${String(it['failedAcmeOrders'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'iceberg-manifest-delete-amplification-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const parts = tables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['catalogNamespaceTable'] ?? '')} (eqDel ${String(it['equalityDeleteFiles'] ?? 0)} · small ${String(it['smallDataFilesPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'envoy-aigateway-tenant-tpm-throttle-card') {
    const tenants = Array.isArray(p['tenants']) ? p['tenants'] : [];
    const parts = tenants
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tenantModelRoute'] ?? '')} (tpm ${String(it['tpmUsedPct'] ?? 0)}% · 429s ${String(it['throttled429PerMin'] ?? 0)}/m)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'keda-scaledobject-hpa-thrash-card') {
    const scalers = Array.isArray(p['scalers']) ? p['scalers'] : [];
    const parts = scalers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['scaledObjectTrigger'] ?? '')} (ev ${String(it['scaleEventsLastHour'] ?? 0)}/h · err ${String(it['triggerMetricErrors'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'external-secrets-sync-drift-card') {
    const secrets = Array.isArray(p['secrets']) ? p['secrets'] : [];
    const parts = secrets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['namespaceSecretStore'] ?? '')} (age ${String(it['staleSecretAgeMin'] ?? 0)}m · fail ${String(it['failedSyncAttempts'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'flink-rocksdb-savepoint-barrier-card') {
    const pipelines = Array.isArray(p['pipelines']) ? p['pipelines'] : [];
    const parts = pipelines
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['jobOperatorPipeline'] ?? '')} (bp ${String(it['backpressureRatioPct'] ?? 0)}% · ckptFail ${String(it['failedCheckpoints'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'cnpg-wal-archive-quorum-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const parts = clusters
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterPrimaryStandby'] ?? '')} (sync ${String(it['syncStandbysReady'] ?? 0)} · wal ${String(it['walArchiveBacklogFiles'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'crossplane-composition-drift-card') {
    const comps = Array.isArray(p['compositions']) ? p['compositions'] : [];
    const parts = comps
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['claimCompositionTarget'] ?? '')} (mrDrift ${String(it['driftedManagedResources'] ?? 0)} · apiErr ${String(it['providerApiErrors'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'istio-ambient-hbone-waypoint-drift-card') {
    const waypoints = Array.isArray(p['waypoints']) ? p['waypoints'] : [];
    const parts = waypoints
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['namespaceWaypointService'] ?? '')} (hboneFail ${String(it['hboneHandshakeFailuresPerMin'] ?? 0)}/m · xds ${String(it['xdsConfigSyncLagSec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'trino-worker-memory-spill-skew-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['resourceGroupCatalogPool'] ?? '')} (mem ${String(it['workerMemoryUsedPct'] ?? 0)}% · spill ${String(it['diskSpillGibPerMin'] ?? 0)}GiB/m)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'longhorn-volume-replica-rebuild-card') {
    const volumes = Array.isArray(p['volumes']) ? p['volumes'] : [];
    const parts = volumes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['namespacePvcVolume'] ?? '')} (replicas ${String(it['healthyReplicas'] ?? 0)} · rebuild ${String(it['rebuildProgressPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'keycloak-realm-token-session-storm-card') {
    const realms = Array.isArray(p['realms']) ? p['realms'] : [];
    const parts = realms
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['realmClientFlow'] ?? '')} (refresh ${String(it['tokenRefreshPerSec'] ?? 0)}/s · cache ${String(it['sessionCacheUsedPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'debezium-cdc-wal-backlog-drift-card') {
    const connectors = Array.isArray(p['connectors']) ? p['connectors'] : [];
    const parts = connectors
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['connectorSlotTopic'] ?? '')} (wal ${String(it['retainedWalGib'] ?? 0)}GiB · lag ${String(it['replicationLagSec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'velero-csi-backup-restore-rpo-card') {
    const schedules = Array.isArray(p['schedules']) ? p['schedules'] : [];
    const parts = schedules
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterScheduleBsl'] ?? '')} (age ${String(it['lastSuccessAgeMinutes'] ?? 0)}m · upload ${String(it['pendingDataUploadGib'] ?? 0)}GiB)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'loki-ingester-stream-cardinality-card') {
    const tenants = Array.isArray(p['tenants']) ? p['tenants'] : [];
    const parts = tenants
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tenantNamespaceStream'] ?? '')} (streams ${String(it['activeStreamsCount'] ?? 0)} · mem ${String(it['ingesterMemoryUsedPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'airflow-dag-scheduler-sla-zombie-card') {
    const dags = Array.isArray(p['dags']) ? p['dags'] : [];
    const parts = dags
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['dagBundlePoolQueue'] ?? '')} (zombies ${String(it['zombieTasksCount'] ?? 0)} · loop ${String(it['schedulerLoopLagSec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'rabbitmq-quorum-queue-raft-dlx-card') {
    const queues = Array.isArray(p['queues']) ? p['queues'] : [];
    const parts = queues
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['vhostQueueLeader'] ?? '')} (unacked ${String(it['unackedMessagesCount'] ?? 0)} · raft ${String(it['raftCommitLatencyMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'scylladb-shard-compaction-tombstone-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const parts = shards
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['nodeShardKeyspaceTable'] ?? '')} (tombP99 ${String(it['tombstonesPerReadP99'] ?? 0)} · reactor ${String(it['reactorUtilizationPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'fluentbit-buffer-backpressure-drop-card') {
    const pipelines = Array.isArray(p['pipelines']) ? p['pipelines'] : [];
    const parts = pipelines
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['daemonsetInputOutputRoute'] ?? '')} (chunks ${String(it['fsChunksBacklogCount'] ?? 0)} · memBuf ${String(it['memBufUsedPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'dagster-asset-materialization-sensor-card') {
    const assets = Array.isArray(p['assets']) ? p['assets'] : [];
    const parts = assets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['codeLocationAssetSensor'] ?? '')} (lag ${String(it['freshnessLagMinutes'] ?? 0)}m · tick ${String(it['sensorTickDurationSec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'rookceph-bluestore-crush-quorum-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterPoolCrushDomain'] ?? '')} (pgDeg ${String(it['undersizedOrDegradedPgs'] ?? 0)} · osd ${String(it['maxOsdNearfullUsedPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'pulsar-bookkeeper-ensemble-ack-card') {
    const topics = Array.isArray(p['topics']) ? p['topics'] : [];
    const parts = topics
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tenantNamespaceTopicQuorum'] ?? '')} (underRep ${String(it['underReplicatedLedgers'] ?? 0)} · fsyncP99 ${String(it['bookieJournalSyncP99Ms'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'harbor-oci-cosign-immutability-card') {
    const artifacts = Array.isArray(p['artifacts']) ? p['artifacts'] : [];
    const parts = artifacts
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['projectRepositoryDigestTag'] ?? '')} (cve ${String(it['criticalHighCvesCount'] ?? 0)} · unsigned ${String(it['unsignedPullAttemptsCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'superset-celery-sql-query-timeout-card') {
    const queues = Array.isArray(p['queues']) ? p['queues'] : [];
    const parts = queues
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['databaseEngineCeleryQueue'] ?? '')} (queued ${String(it['queuedAsyncQueriesCount'] ?? 0)} · p95 ${String(it['queryExecutionP95Sec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'tikv-raftstore-coprocessor-split-card') {
    const stores = Array.isArray(p['stores']) ? p['stores'] : [];
    const parts = stores
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterStoreKeyspace'] ?? '')} (compact ${String(it['pendingCompactionGib'] ?? 0)}GiB · copP99 ${String(it['coprocessorReadP99Ms'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'temporal-history-shard-sticky-card') {
    const namespaces = Array.isArray(p['namespaces']) ? p['namespaces'] : [];
    const parts = namespaces
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['namespaceTaskQueueShardPool'] ?? '')} (events ${String(it['maxEventHistoryLen'] ?? 0)} · lock ${String(it['shardLockContentionPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'openbao-kms-autounseal-lease-card') {
    const realms = Array.isArray(p['realms']) ? p['realms'] : [];
    const parts = realms
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterMountTransitRealm'] ?? '')} (kekAge ${String(it['kekRotationAgeDays'] ?? 0)}d · auditDrop ${String(it['auditSinkDropsCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'duckdb-motherduck-spill-memory-card') {
    const engines = Array.isArray(p['engines']) ? p['engines'] : [];
    const parts = engines
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['ducklingCatalogDatabaseAttach'] ?? '')} (buf ${String(it['bufferPoolUsedPct'] ?? 0)}% · spill ${String(it['tempSpillGib'] ?? 0)}GiB)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'karpenter-nodepool-disruption-budget-card') {
    const nodepools = Array.isArray(p['nodepools']) ? p['nodepools'] : [];
    const parts = nodepools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterNodepoolInstanceFamily'] ?? '')} (underutil ${String(it['underutilizedNodesPct'] ?? 0)}% · pdbBlock ${String(it['pdbBlockedEvictionsCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'thanos-compactor-block-downsample-card') {
    const buckets = Array.isArray(p['buckets']) ? p['buckets'] : [];
    const parts = buckets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['bucketTenantCompactorShard'] ?? '')} (rawBlocks ${String(it['pendingRawBlocksCount'] ?? 0)} · lag ${String(it['downsampleLagHours'] ?? 0)}h)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'openfga-zanzibar-tuple-check-latency-card') {
    const stores = Array.isArray(p['stores']) ? p['stores'] : [];
    const parts = stores
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['storeAuthorizationModelRelation'] ?? '')} (checkP99 ${String(it['checkLatencyP99Ms'] ?? 0)}ms · hops ${String(it['maxGraphResolutionHops'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'deltalake-liquid-clustering-vacuum-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const parts = tables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['catalogSchemaDeltaTable'] ?? '')} (unclustered ${String(it['unclusteredDataPct'] ?? 0)}% · dvBloat ${String(it['deletionVectorBloatPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'victoriametrics-vmstorage-churn-indexdb-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const parts = clusters
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterVmstorageTenantShard'] ?? '')} (churn ${String(it['dailySeriesChurnPct'] ?? 0)}% · indexMiss ${String(it['indexdbCacheMissPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'litellm-proxy-router-cooldown-spend-card') {
    const routers = Array.isArray(p['routers']) ? p['routers'] : [];
    const parts = routers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['routerModelGroupTenant'] ?? '')} (burn ${String(it['dailySpendBurnPct'] ?? 0)}% · cooled ${String(it['cooldownDeploymentsCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'spicedb-dispatch-cache-quantization-card') {
    const namespaces = Array.isArray(p['namespaces']) ? p['namespaces'] : [];
    const parts = namespaces
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['namespaceRelationCaveatRoute'] ?? '')} (hit ${String(it['dispatchCacheHitPct'] ?? 0)}% · caveatP99 ${String(it['caveatEvalLatencyP99Ms'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'apache-paimon-changelog-compaction-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const parts = tables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['catalogDatabasePaimonTable'] ?? '')} (sortedRuns ${String(it['lsmSortedRunsCount'] ?? 0)} · lag ${String(it['changelogProducerLagSec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'vllm-pagedattention-kvcache-preemption-card') {
    const engines = Array.isArray(p['engines']) ? p['engines'] : [];
    const parts = engines
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['engineModelReplicaGroup'] ?? '')} (kv ${String(it['kvCacheUsagePct'] ?? 0)}% · hit ${String(it['prefixCacheHitPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'cockroachdb-multiregion-survival-closedts-card') {
    const databases = Array.isArray(p['databases']) ? p['databases'] : [];
    const parts = databases
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['databaseSurvivalRegionTopology'] ?? '')} (closedTs ${String(it['closedTimestampLagMs'] ?? 0)}ms · nonDom ${String(it['nonDomiciledRangesCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'tetragon-ringbuf-sigkill-ratelimit-card') {
    const policies = Array.isArray(p['policies']) ? p['policies'] : [];
    const parts = policies
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterNodeTracingPolicy'] ?? '')} (lost ${String(it['ringbufLostEventsPerMin'] ?? 0)}/m · kill ${String(it['sigkillEnforcementsPerMin'] ?? 0)}/m)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'apache-doris-be-compaction-memtable-card') {
    const tablets = Array.isArray(p['tablets']) ? p['tablets'] : [];
    const parts = tablets
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterDatabaseTabletGroup'] ?? '')} (score ${String(it['maxTabletCompactionScore'] ?? 0)} · e235 ${String(it['tooManyVersionErrorsPerMin'] ?? 0)}/m)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH76EnterpriseWidget(w, title);
}
