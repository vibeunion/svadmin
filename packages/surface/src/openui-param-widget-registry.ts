/**
 * Shared single-source-of-truth registry of in-canvas `$param` and `actionParam` bound
 * OpenUI Surface widget types used by `openui-streaming.ts` and `SurfaceRenderer.svelte`.
 */

import type { SurfaceParamActionBinding } from './reactive-params.js';
import type { SurfaceWidget } from './types.js';

export const ACTION_PARAM_WIDGET_TYPES: ReadonlySet<string> = new Set<string>([
  'alert-banner',
  'command-snippet',
  'property-card',
  'slo-burn-card',
  'quota-usage-card',
  'anomaly-alert-card',
  'sla-countdown-card',
  'rate-limit-gauge',
  'incident-postmortem-card',
  'secret-rotation-card',
  'cron-job-schedule-card',
  'backup-snapshot-table',
  'connection-pool-gauge',
  'cdn-cache-analytics-card',
  'css-bundle-budget-card',
  'service-mesh-mtls-card',
  'chaos-experiment-card',
]);

export const DUAL_ACTION_AND_PARAM_WIDGET_TYPES: ReadonlySet<string> = new Set<string>([
  'release-rollout-card',
  'design-token-audit-card',
  'slo-burn-rate-card',
  'dora-metrics-scorecard',
  'gpu-cluster-utilization-card',
  'cost-allocation-matrix',
  'incident-oncall-schedule-card',
  'model-registry-card',
  'database-index-health-table',
  'shadow-traffic-diff-card',
  'prompt-drift-monitor-card',
  'disaster-recovery-drill-card',
  'supply-chain-attestation-card',
  'queue-dead-letter-card',
  'tenant-quota-anomaly-card',
  'search-relevance-bench-card',
  'cost-anomaly-attribution-card',
  'zero-trust-device-posture-card',
  'api-deprecation-sunset-card',
  'cdc-replication-slot-card',
  'egress-allowlist-audit-card',
  'feature-flag-blast-radius-card',
  'db-lock-contention-card',
  'greenops-carbon-intensity-card',
  'kafka-partition-skew-card',
  'k8s-pdb-eviction-readiness-card',
  'oauth-token-scope-audit-card',
  'finops-commitment-coverage-card',
  'mtls-spiffe-trust-card',
  'graphql-query-complexity-card',
  'object-storage-lifecycle-card',
  'tenant-noisy-neighbor-card',
  'bgp-route-health-card',
  'wasm-plugin-sandbox-card',
  'pii-column-classification-card',
  'read-replica-routing-card',
  'etcd-raft-quorum-card',
  'supply-chain-cve-vex-card',
  'kafka-consumer-rebalance-card',
  'gpu-kv-cache-eviction-card',
  'ebpf-probe-overhead-card',
  'oidc-jwk-keyset-rotation-card',
  'clickhouse-merge-part-card',
  'temporal-workflow-dlq-card',
  'cilium-network-policy-drop-card',
  'pgbouncer-transaction-pool-card',
  'otel-collector-backpressure-card',
  'argocd-gitops-drift-card',
  'vault-lease-renewal-card',
  'valkey-slot-migration-card',
  'ceph-osd-scrub-health-card',
  'kyverno-admission-policy-card',
  'nats-jetstream-consumer-lag-card',
  'iceberg-compaction-health-card',
  'ray-cluster-actor-quota-card',
  'trivy-image-vuln-gate-card',
  'vllm-speculative-decode-card',
  'envoy-outlier-circuit-card',
  'cosign-rekor-attestation-card',
  'openfga-rebac-tuple-lag-card',
  'milvus-hnsw-segment-health-card',
  'flink-checkpoint-backpressure-card',
  'litellm-router-tpm-quota-card',
  'falco-runtime-syscall-drift-card',
  'qdrant-payload-index-drift-card',
  'sglang-radix-cache-hit-card',
  'linkerd-success-rate-budget-card',
  'tetragon-kprobe-enforcement-card',
  'weaviate-shard-replication-lag-card',
  'triton-dynamic-batch-queue-card',
  'karpenter-consolidation-drift-card',
  'opa-bundle-decision-latency-card',
  'typesense-shard-memory-drift-card',
  'bentoml-adaptive-batch-latency-card',
  'argo-rollouts-canary-analysis-card',
  'vault-lease-renewal-drift-card',
  'meilisearch-indexer-task-lag-card',
  'modal-container-cold-start-card',
  'keda-scaled-object-lag-card',
  'stepca-acme-renewal-drift-card',
  'dapr-actor-placement-skew-card',
  'lancedb-ivf-pq-recall-drift-card',
  'redpanda-rack-partition-skew-card',
  'coredns-upstream-servfail-card',
  'clickhouse-merge-parts-backlog-card',
  'vitess-vreplication-lag-card',
  'cockroachdb-range-lease-skew-card',
  'ray-cluster-autoscaler-pending-card',
  'tikv-region-split-hotspot-card',
  'pulsar-topic-backlog-quota-card',
  'dragonfly-memory-tiering-drift-card',
  'slurm-gpu-partition-preemption-card',
  'ceph-placement-group-scrub-card',
  'pinot-realtime-ingestion-lag-card',
  'harbor-artifact-vulnerability-gate-card',
  'openbao-pki-cert-rotation-card',
  'etcd-raft-mvcc-compaction-card',
  'nats-jetstream-consumer-ack-card',
  'cilium-bpf-conntrack-pressure-card',
  'temporal-workflow-task-backlog-card',
  'argocd-application-sync-drift-card',
  'vitess-shard-tablet-replication-card',
  'linkerd-service-profile-budget-card',
  'ray-cluster-autoscaler-spill-card',
  'certmanager-certificate-renewal-drift-card',
  'iceberg-manifest-delete-amplification-card',
  'envoy-aigateway-tenant-tpm-throttle-card',
  'keda-scaledobject-hpa-thrash-card',
  'external-secrets-sync-drift-card',
  'flink-rocksdb-savepoint-barrier-card',
  'cnpg-wal-archive-quorum-card',
  'crossplane-composition-drift-card',
  'istio-ambient-hbone-waypoint-drift-card',
  'trino-worker-memory-spill-skew-card',
  'longhorn-volume-replica-rebuild-card',
  'keycloak-realm-token-session-storm-card',
  'debezium-cdc-wal-backlog-drift-card',
  'velero-csi-backup-restore-rpo-card',
  'loki-ingester-stream-cardinality-card',
  'airflow-dag-scheduler-sla-zombie-card',
  'rabbitmq-quorum-queue-raft-dlx-card',
  'scylladb-shard-compaction-tombstone-card',
  'fluentbit-buffer-backpressure-drop-card',
  'dagster-asset-materialization-sensor-card',
  'rookceph-bluestore-crush-quorum-card',
  'pulsar-bookkeeper-ensemble-ack-card',
  'harbor-oci-cosign-immutability-card',
  'superset-celery-sql-query-timeout-card',
  'tikv-raftstore-coprocessor-split-card',
  'temporal-history-shard-sticky-card',
  'openbao-kms-autounseal-lease-card',
  'duckdb-motherduck-spill-memory-card',
  'karpenter-nodepool-disruption-budget-card',
  'thanos-compactor-block-downsample-card',
  'openfga-zanzibar-tuple-check-latency-card',
  'deltalake-liquid-clustering-vacuum-card',
]);

export const PARAM_BOUND_WIDGET_TYPES: ReadonlySet<string> = new Set<string>([
  'segmented-filter',
  'filter-pills',
  'ranked-list',
  'tag-group',
  'checklist-card',
  'step-tracker',
  'search-box',
  'toggle-card',
  'tree-outline',
  'range-filter',
  'select-filter',
  'log-stream',
  'multi-select-filter',
  'approval-gate',
  'runbook-step-list',
  'trace-span-waterfall',
  'decision-matrix-card',
  'date-preset-bar',
  'filter-chip-bar',
  'cohort-heatmap-card',
  'dependency-graph-card',
  'check-card-group',
  'pivot-cross-tab',
  'cascader-path-bar',
  'gantt-milestone-track',
  'transfer-bucket-card',
  'diff-stat-summary',
  'permission-matrix-card',
  'breadcrumb-bar',
  'schema-field-table',
  'release-rollout-card',
  'cost-breakdown-card',
  'timeline-feed',
  'audit-diff-card',
  'environment-matrix',
  'kanban-swimlane',
  'feature-flag-table',
  'api-endpoint-catalog',
  'webhook-delivery-table',
  'queue-backlog-card',
  'compliance-control-table',
  'certificate-expiry-table',
  'migration-history-table',
  'risk-matrix-card',
  'tenant-isolation-card',
  'dns-record-table',
  'ab-experiment-card',
  'sso-federation-card',
  'replication-topology-table',
  'finops-anomaly-card',
  'k8s-workload-card',
  'data-lineage-card',
  'row-level-policy-table',
  'design-token-audit-card',
  'a11y-contrast-matrix-table',
  'agent-handoff-topology-card',
  'api-gateway-route-card',
  'vector-index-health-card',
  'audit-retention-policy-table',
  'slo-burn-rate-card',
  'sbom-vulnerability-table',
  'quota-entitlement-table',
  'dora-metrics-scorecard',
  'waf-threat-rule-table',
  'gpu-cluster-utilization-card',
  'change-freeze-calendar-card',
  'cost-allocation-matrix',
  'incident-oncall-schedule-card',
  'data-quality-rule-table',
  'model-registry-card',
  'database-index-health-table',
  'shadow-traffic-diff-card',
  'prompt-drift-monitor-card',
  'disaster-recovery-drill-card',
  'supply-chain-attestation-card',
  'queue-dead-letter-card',
  'tenant-quota-anomaly-card',
  'search-relevance-bench-card',
  'cost-anomaly-attribution-card',
  'zero-trust-device-posture-card',
  'api-deprecation-sunset-card',
  'cdc-replication-slot-card',
  'egress-allowlist-audit-card',
  'feature-flag-blast-radius-card',
  'db-lock-contention-card',
  'greenops-carbon-intensity-card',
  'kafka-partition-skew-card',
  'k8s-pdb-eviction-readiness-card',
  'oauth-token-scope-audit-card',
  'finops-commitment-coverage-card',
  'mtls-spiffe-trust-card',
  'graphql-query-complexity-card',
  'object-storage-lifecycle-card',
  'tenant-noisy-neighbor-card',
  'bgp-route-health-card',
  'wasm-plugin-sandbox-card',
  'pii-column-classification-card',
  'read-replica-routing-card',
  'etcd-raft-quorum-card',
  'supply-chain-cve-vex-card',
  'kafka-consumer-rebalance-card',
  'gpu-kv-cache-eviction-card',
  'ebpf-probe-overhead-card',
  'oidc-jwk-keyset-rotation-card',
  'clickhouse-merge-part-card',
  'temporal-workflow-dlq-card',
  'cilium-network-policy-drop-card',
  'pgbouncer-transaction-pool-card',
  'otel-collector-backpressure-card',
  'argocd-gitops-drift-card',
  'vault-lease-renewal-card',
  'valkey-slot-migration-card',
  'ceph-osd-scrub-health-card',
  'kyverno-admission-policy-card',
  'nats-jetstream-consumer-lag-card',
  'iceberg-compaction-health-card',
  'ray-cluster-actor-quota-card',
  'trivy-image-vuln-gate-card',
  'vllm-speculative-decode-card',
  'envoy-outlier-circuit-card',
  'cosign-rekor-attestation-card',
  'openfga-rebac-tuple-lag-card',
  'milvus-hnsw-segment-health-card',
  'flink-checkpoint-backpressure-card',
  'litellm-router-tpm-quota-card',
  'falco-runtime-syscall-drift-card',
  'qdrant-payload-index-drift-card',
  'sglang-radix-cache-hit-card',
  'linkerd-success-rate-budget-card',
  'tetragon-kprobe-enforcement-card',
  'weaviate-shard-replication-lag-card',
  'triton-dynamic-batch-queue-card',
  'karpenter-consolidation-drift-card',
  'opa-bundle-decision-latency-card',
  'typesense-shard-memory-drift-card',
  'bentoml-adaptive-batch-latency-card',
  'argo-rollouts-canary-analysis-card',
  'vault-lease-renewal-drift-card',
  'meilisearch-indexer-task-lag-card',
  'modal-container-cold-start-card',
  'keda-scaled-object-lag-card',
  'stepca-acme-renewal-drift-card',
  'dapr-actor-placement-skew-card',
  'lancedb-ivf-pq-recall-drift-card',
  'redpanda-rack-partition-skew-card',
  'coredns-upstream-servfail-card',
  'clickhouse-merge-parts-backlog-card',
  'vitess-vreplication-lag-card',
  'cockroachdb-range-lease-skew-card',
  'ray-cluster-autoscaler-pending-card',
  'tikv-region-split-hotspot-card',
  'pulsar-topic-backlog-quota-card',
  'dragonfly-memory-tiering-drift-card',
  'slurm-gpu-partition-preemption-card',
  'ceph-placement-group-scrub-card',
  'pinot-realtime-ingestion-lag-card',
  'harbor-artifact-vulnerability-gate-card',
  'openbao-pki-cert-rotation-card',
  'etcd-raft-mvcc-compaction-card',
  'nats-jetstream-consumer-ack-card',
  'cilium-bpf-conntrack-pressure-card',
  'temporal-workflow-task-backlog-card',
  'argocd-application-sync-drift-card',
  'vitess-shard-tablet-replication-card',
  'linkerd-service-profile-budget-card',
  'ray-cluster-autoscaler-spill-card',
  'certmanager-certificate-renewal-drift-card',
  'iceberg-manifest-delete-amplification-card',
  'envoy-aigateway-tenant-tpm-throttle-card',
  'keda-scaledobject-hpa-thrash-card',
  'external-secrets-sync-drift-card',
  'flink-rocksdb-savepoint-barrier-card',
  'cnpg-wal-archive-quorum-card',
  'crossplane-composition-drift-card',
  'istio-ambient-hbone-waypoint-drift-card',
  'trino-worker-memory-spill-skew-card',
  'longhorn-volume-replica-rebuild-card',
  'keycloak-realm-token-session-storm-card',
  'debezium-cdc-wal-backlog-drift-card',
  'velero-csi-backup-restore-rpo-card',
  'loki-ingester-stream-cardinality-card',
  'airflow-dag-scheduler-sla-zombie-card',
  'rabbitmq-quorum-queue-raft-dlx-card',
  'scylladb-shard-compaction-tombstone-card',
  'fluentbit-buffer-backpressure-drop-card',
  'dagster-asset-materialization-sensor-card',
  'rookceph-bluestore-crush-quorum-card',
  'pulsar-bookkeeper-ensemble-ack-card',
  'harbor-oci-cosign-immutability-card',
  'superset-celery-sql-query-timeout-card',
  'tikv-raftstore-coprocessor-split-card',
  'temporal-history-shard-sticky-card',
  'openbao-kms-autounseal-lease-card',
  'duckdb-motherduck-spill-memory-card',
  'karpenter-nodepool-disruption-budget-card',
  'thanos-compactor-block-downsample-card',
  'openfga-zanzibar-tuple-check-latency-card',
  'deltalake-liquid-clustering-vacuum-card',
]);

export function resolveIntrinsicWidgetActionBindings(
  createdNode: SurfaceWidget,
): SurfaceParamActionBinding[] {
  const bindings: SurfaceParamActionBinding[] = [];
  const boundParamRaw = ACTION_PARAM_WIDGET_TYPES.has(createdNode.type)
    ? createdNode.props['actionParam']
    : createdNode.type === 'empty-placeholder'
      ? createdNode.props['resetParam']
      : PARAM_BOUND_WIDGET_TYPES.has(createdNode.type)
        ? createdNode.props['param']
        : undefined;
  if (typeof boundParamRaw === 'string') {
    const cleanParam = boundParamRaw.trim().replace(/^\$/u, '');
    if (cleanParam) {
      bindings.push({
        widgetId: createdNode.id,
        event: 'submit-values',
        paramMap: { [cleanParam]: cleanParam },
      });
    }
  }
  if (
    DUAL_ACTION_AND_PARAM_WIDGET_TYPES.has(createdNode.type) &&
    typeof createdNode.props['actionParam'] === 'string'
  ) {
    const cleanAct = createdNode.props['actionParam'].trim().replace(/^\$/u, '');
    if (cleanAct) {
      bindings.push({
        widgetId: createdNode.id,
        event: 'submit-values',
        paramMap: { [cleanAct]: cleanAct },
      });
    }
  } else if (createdNode.type === 'action-bar' && Array.isArray(createdNode.props['actions'])) {
    const paramMap: Record<string, string> = {};
    for (const rawAct of createdNode.props['actions']) {
      if (!rawAct || typeof rawAct !== 'object') continue;
      const rawP = (rawAct as Record<string, unknown>)['param'];
      if (typeof rawP === 'string') {
        const cleanP = rawP.trim().replace(/^\$/u, '');
        if (cleanP) paramMap[cleanP] = cleanP;
      }
    }
    if (Object.keys(paramMap).length > 0) {
      bindings.push({ widgetId: createdNode.id, event: 'submit-values', paramMap });
    }
  }
  return bindings;
}

export function widgetHasIntrinsicSubmitParam(widget: SurfaceWidget): boolean {
  const p = widget.props as Record<string, unknown>;
  if (
    PARAM_BOUND_WIDGET_TYPES.has(widget.type) &&
    typeof p['param'] === 'string' &&
    p['param'].length > 0
  ) {
    return true;
  }
  if (
    (ACTION_PARAM_WIDGET_TYPES.has(widget.type) ||
      DUAL_ACTION_AND_PARAM_WIDGET_TYPES.has(widget.type)) &&
    typeof p['actionParam'] === 'string' &&
    p['actionParam'].length > 0
  ) {
    return true;
  }
  if (
    widget.type === 'empty-placeholder' &&
    typeof p['resetParam'] === 'string' &&
    p['resetParam'].length > 0
  ) {
    return true;
  }
  if (widget.type === 'action-bar' && Array.isArray(p['actions']) && p['actions'].length > 0) {
    return true;
  }
  return false;
}
