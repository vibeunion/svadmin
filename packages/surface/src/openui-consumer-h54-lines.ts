/**
 * Multi-channel Markdown/HTML summary formatters for Horizon-54+ enterprise Surface widgets,
 * keeping `openui-consumer-late-lines.ts` comfortably below 800 lines.
 */

import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH54EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'vllm-speculative-decode-card') {
    const decoders = Array.isArray(p['decoders']) ? p['decoders'] : [];
    const parts = decoders
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['modelPair'] ?? '')} (accept ${String(it['acceptancePct'] ?? 0)}% · ${String(it['speedupRatio'] ?? 1)}x)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'envoy-outlier-circuit-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const parts = clusters
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterName'] ?? '')} (ejected ${String(it['ejectedPct'] ?? 0)}% · overflow ${String(it['overflowCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'cosign-rekor-attestation-card') {
    const artifacts = Array.isArray(p['artifacts']) ? p['artifacts'] : [];
    const parts = artifacts
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['artifactDigest'] ?? '')} (sigs ${String(it['verifiedSignatures'] ?? 0)} · rekor ${String(Boolean(it['rekorAnchored']))})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'openfga-rebac-tuple-lag-card') {
    const stores = Array.isArray(p['stores']) ? p['stores'] : [];
    const parts = stores
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['storeModel'] ?? '')} (depth ${String(it['maxGraphDepth'] ?? 1)} · lag ${String(it['changelogLagMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'milvus-hnsw-segment-health-card') {
    const collections = Array.isArray(p['collections']) ? p['collections'] : [];
    const parts = collections
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['collectionName'] ?? '')} (unindexed ${String(it['unindexedSegments'] ?? 0)} · recall ${String(it['recallAt10Pct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'flink-checkpoint-backpressure-card') {
    const operators = Array.isArray(p['operators']) ? p['operators'] : [];
    const parts = operators
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['operatorJob'] ?? '')} (bp ${String(it['backpressurePct'] ?? 0)}% · align ${String(it['checkpointAlignMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'litellm-router-tpm-quota-card') {
    const routes = Array.isArray(p['routes']) ? p['routes'] : [];
    const parts = routes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['routeGroup'] ?? '')} (tpm ${String(it['tpmUtilizationPct'] ?? 0)}% · 429s ${String(it['rateLimit429Count'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'falco-runtime-syscall-drift-card') {
    const workloads = Array.isArray(p['workloads']) ? p['workloads'] : [];
    const parts = workloads
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['workloadPod'] ?? '')} (crit ${String(it['criticalAlerts'] ?? 0)} · ringdrop ${String(it['ringdropPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'qdrant-payload-index-drift-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const parts = shards
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['collectionShard'] ?? '')} (scan ${String(it['unindexedFilterScanMs'] ?? 0)}ms · tomb ${String(it['tombstoneRatioPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'sglang-radix-cache-hit-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['workerPool'] ?? '')} (hit ${String(it['hitRatioPct'] ?? 0)}% · wait ${String(it['prefillWaitMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'linkerd-success-rate-budget-card') {
    const profiles = Array.isArray(p['profiles']) ? p['profiles'] : [];
    const parts = profiles
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['serviceProfile'] ?? '')} (sr ${String(it['successRatePct'] ?? 0)}% · retry ${String(it['retryAmplificationPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'tetragon-kprobe-enforcement-card') {
    const policies = Array.isArray(p['policies']) ? p['policies'] : [];
    const parts = policies
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tracingPolicy'] ?? '')} (sigkill ${String(it['sigkillBlocks'] ?? 0)} · unpinned ${String(it['unpinnedExecCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'weaviate-shard-replication-lag-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const parts = shards
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tenantShard'] ?? '')} (lag ${String(it['replicationLagMs'] ?? 0)}ms · async ${String(it['pendingAsyncObjects'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'triton-dynamic-batch-queue-card') {
    const instances = Array.isArray(p['instances']) ? p['instances'] : [];
    const parts = instances
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['modelInstance'] ?? '')} (q99 ${String(it['p99QueueDelayMs'] ?? 0)}ms · fill ${String(it['avgBatchFillPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'karpenter-consolidation-drift-card') {
    const pools = Array.isArray(p['nodePools']) ? p['nodePools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['nodePoolName'] ?? '')} (drift ${String(it['driftedNodeCount'] ?? 0)} · pdb ${String(it['pdbBlockedEvictions'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'opa-bundle-decision-latency-card') {
    const bundles = Array.isArray(p['bundles']) ? p['bundles'] : [];
    const parts = bundles
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['bundleRealm'] ?? '')} (p99 ${String(it['p99EvalMs'] ?? 0)}ms · age ${String(it['bundleAgeSec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'typesense-shard-memory-drift-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const parts = shards
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['collectionShard'] ?? '')} (ram ${String(it['ramUsedPct'] ?? 0)}% · queue ${String(it['queuedWriteBatches'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'bentoml-adaptive-batch-latency-card') {
    const runners = Array.isArray(p['runners']) ? p['runners'] : [];
    const parts = runners
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['runnerService'] ?? '')} (wait ${String(it['p99BatchWaitMs'] ?? 0)}ms · batch ${String(it['effectiveBatchSize'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'argo-rollouts-canary-analysis-card') {
    const rollouts = Array.isArray(p['rollouts']) ? p['rollouts'] : [];
    const parts = rollouts
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['rolloutName'] ?? '')} (weight ${String(it['canaryWeightPct'] ?? 0)}% · failed ${String(it['failedAnalysisRuns'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'vault-lease-renewal-drift-card') {
    const mounts = Array.isArray(p['mounts']) ? p['mounts'] : [];
    const parts = mounts
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['secretEngineMount'] ?? '')} (ttl ${String(it['remainingTtlSec'] ?? 0)}s · rev ${String(it['pendingRevocations'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'meilisearch-indexer-task-lag-card') {
    const indexes = Array.isArray(p['indexes']) ? p['indexes'] : [];
    const parts = indexes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['indexUid'] ?? '')} (tasks ${String(it['enqueuedTasks'] ?? 0)} · age ${String(it['oldestTaskAgeSec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'modal-container-cold-start-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['functionPool'] ?? '')} (cold ${String(it['p95ColdStartMs'] ?? 0)}ms · warm ${String(it['warmBufferContainers'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'keda-scaled-object-lag-card') {
    const scalers = Array.isArray(p['scalers']) ? p['scalers'] : [];
    const parts = scalers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['scaledObjectName'] ?? '')} (lag ${String(it['triggerLagMetric'] ?? 0)} · ${String(it['activeReplicas'] ?? 0)}/${String(it['maxReplicaCount'] ?? 1)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'stepca-acme-renewal-drift-card') {
    const provs = Array.isArray(p['provisioners']) ? p['provisioners'] : [];
    const parts = provs
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['provisionerName'] ?? '')} (rem ${String(it['minCertRemainingHours'] ?? 0)}h · fail ${String(it['failedAcmeOrders1h'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'dapr-actor-placement-skew-card') {
    const actors = Array.isArray(p['actors']) ? p['actors'] : [];
    const parts = actors
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['actorType'] ?? '')} (skew ${String(it['vnodeSkewPct'] ?? 0)}% · q ${String(it['turnQueueDepth'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'lancedb-ivf-pq-recall-drift-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const parts = tables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['datasetTable'] ?? '')} (recall ${String(it['recallAt10Pct'] ?? 0)}% · frags ${String(it['unindexedFragments'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'redpanda-rack-partition-skew-card') {
    const topics = Array.isArray(p['topics']) ? p['topics'] : [];
    const parts = topics
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterTopic'] ?? '')} (skew ${String(it['leaderSkewPct'] ?? 0)}% · rack ${String(it['rackViolations'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'coredns-upstream-servfail-card') {
    const zones = Array.isArray(p['zones']) ? p['zones'] : [];
    const parts = zones
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['zoneForwarder'] ?? '')} (servfail ${String(it['servfailRatePct'] ?? 0)}% · hit ${String(it['cacheHitPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'clickhouse-merge-parts-backlog-card') {
    const partitions = Array.isArray(p['partitions']) ? p['partitions'] : [];
    const parts = partitions
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tablePartition'] ?? '')} (parts ${String(it['activeParts'] ?? 0)} · mut ${String(it['pendingMutations'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'vitess-vreplication-lag-card') {
    const workflows = Array.isArray(p['workflows']) ? p['workflows'] : [];
    const parts = workflows
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['workflowShard'] ?? '')} (lag ${String(it['lagSec'] ?? 0)}s · vdiff ${String(it['vdiffMismatches'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'cockroachdb-range-lease-skew-card') {
    const stores = Array.isArray(p['stores']) ? p['stores'] : [];
    const parts = stores
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['localityStore'] ?? '')} (skew ${String(it['leaseSkewPct'] ?? 0)}% · underRep ${String(it['underReplicatedRanges'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'ray-cluster-autoscaler-pending-card') {
    const workerGroups = Array.isArray(p['workerGroups']) ? p['workerGroups'] : [];
    const parts = workerGroups
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['workerGroup'] ?? '')} (bundles ${String(it['pendingBundles'] ?? 0)} · spill ${String(it['objectStoreSpillPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'tikv-region-split-hotspot-card') {
    const regions = Array.isArray(p['regions']) ? p['regions'] : [];
    const parts = regions
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['storeRegionRange'] ?? '')} (${String(it['hotPeerQps'] ?? 0)}qps · apply ${String(it['raftApplyLagMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'pulsar-topic-backlog-quota-card') {
    const topics = Array.isArray(p['topics']) ? p['topics'] : [];
    const parts = topics
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['topicSubscription'] ?? '')} (quota ${String(it['backlogQuotaUsedPct'] ?? 0)}% · unacked ${String(it['oldestUnackedSec'] ?? 0)}s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'dragonfly-memory-tiering-drift-card') {
    const shards = Array.isArray(p['shards']) ? p['shards'] : [];
    const parts = shards
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['shardThread'] ?? '')} (ram ${String(it['ramUsedPct'] ?? 0)}% · ssd ${String(it['ssdTierReadP99Ms'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'slurm-gpu-partition-preemption-card') {
    const partitions = Array.isArray(p['partitions']) ? p['partitions'] : [];
    const parts = partitions
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['partitionQos'] ?? '')} (queued ${String(it['queuedGpuCount'] ?? 0)} · drain ${String(it['drainedNodes'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }


  if (w.type === 'ceph-placement-group-scrub-card') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const parts = pools
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['poolPlacementGroup'] ?? '')} (deg ${String(it['degradedObjects'] ?? 0)} · osd ${String(it['osdNearfullPct'] ?? 0)}%)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'pinot-realtime-ingestion-lag-card') {
    const tables = Array.isArray(p['tables']) ? p['tables'] : [];
    const parts = tables
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['tablePartitionGroup'] ?? '')} (lag ${String(it['offsetLagRecords'] ?? 0)} · commit ${String(it['segmentCommitMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'harbor-artifact-vulnerability-gate-card') {
    const artifacts = Array.isArray(p['artifacts']) ? p['artifacts'] : [];
    const parts = artifacts
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['repositoryDigest'] ?? '')} (crit ${String(it['criticalCveCount'] ?? 0)} · signed ${String(it['cosignSigned'] ?? false)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'openbao-pki-cert-rotation-card') {
    const issuers = Array.isArray(p['issuers']) ? p['issuers'] : [];
    const parts = issuers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['pkiMountIssuer'] ?? '')} (rem ${String(it['issuerDaysRemaining'] ?? 0)}d · crl ${String(it['crlAgeMinutes'] ?? 0)}m)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'etcd-raft-mvcc-compaction-card') {
    const members = Array.isArray(p['members']) ? p['members'] : [];
    const parts = members
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterMember'] ?? '')} (quota ${String(it['dbQuotaUsedPct'] ?? 0)}% · wal ${String(it['walFsyncP99Ms'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'nats-jetstream-consumer-ack-card') {
    const consumers = Array.isArray(p['consumers']) ? p['consumers'] : [];
    const parts = consumers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['streamConsumer'] ?? '')} (pending ${String(it['ackPendingCount'] ?? 0)} · redeliv ${String(it['redeliveredCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'cilium-bpf-conntrack-pressure-card') {
    const nodes = Array.isArray(p['nodes']) ? p['nodes'] : [];
    const parts = nodes
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['nodeDatapath'] ?? '')} (ct ${String(it['ctMapPressurePct'] ?? 0)}% · natDrop ${String(it['natCollisionDropsPerSec'] ?? 0)}/s)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'temporal-workflow-task-backlog-card') {
    const queues = Array.isArray(p['queues']) ? p['queues'] : [];
    const parts = queues
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['namespaceTaskQueue'] ?? '')} (s2s ${String(it['scheduleToStartP95Ms'] ?? 0)}ms · deadlock ${String(it['deadlockedWorkflowTasks'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return summarizeH65EnterpriseWidget(w, title);
}
