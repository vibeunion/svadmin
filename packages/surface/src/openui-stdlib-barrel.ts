/**
 * Consolidated barrel of all built-in zero-eval OpenUI extended stdlib function suites.
 */

import { BUILTIN_ANALYTICS_FUNCTIONS } from './openui-analytics-functions.js';
import { BUILTIN_COLLECTION_DATE_STDLIB_FUNCTIONS } from './openui-collection-date-stdlib.js';
import { BUILTIN_FINANCE_FUZZY_STDLIB_FUNCTIONS } from './openui-finance-fuzzy-stdlib.js';
import { BUILTIN_GROUP_DATE_STDLIB_FUNCTIONS } from './openui-group-date-stdlib.js';
import { BUILTIN_HASH_POINTER_STDLIB_FUNCTIONS } from './openui-hash-pointer-stdlib.js';
import type { CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import { BUILTIN_MATH_TEXT_STDLIB_FUNCTIONS } from './openui-math-text-stdlib.js';
import { BUILTIN_NETWORK_SCHEMA_STDLIB_FUNCTIONS } from './openui-network-schema-stdlib.js';
import { BUILTIN_OBJECT_SET_STDLIB_FUNCTIONS } from './openui-object-set-stdlib.js';
import { BUILTIN_RECORD_METRIC_STDLIB_FUNCTIONS } from './openui-record-metric-stdlib.js';
import { BUILTIN_SET_WINDOW_STDLIB_FUNCTIONS } from './openui-set-window-stdlib.js';
import { BUILTIN_SEMVER_SECURITY_STDLIB_FUNCTIONS } from './openui-semver-security-stdlib.js';
import { BUILTIN_STAT_ARRAY_STDLIB_FUNCTIONS } from './openui-stat-array-stdlib.js';
import { BUILTIN_STDLIB_FUNCTIONS } from './openui-stdlib-functions.js';
import { BUILTIN_STRING_PREDICATE_STDLIB_FUNCTIONS } from './openui-string-predicate-stdlib.js';
import { BUILTIN_TIMESERIES_URL_STDLIB_FUNCTIONS } from './openui-timeseries-url-stdlib.js';
import { BUILTIN_URI_STAT_STDLIB_FUNCTIONS } from './openui-uri-semver-hhi-stdlib.js';
import { BUILTIN_WEBHOOK_QUEUE_COMPLIANCE_STDLIB_FUNCTIONS } from './openui-webhook-queue-compliance-stdlib.js';
import { BUILTIN_CERT_CRON_RISK_STDLIB_FUNCTIONS } from './openui-cert-cron-risk-stdlib.js';
import { BUILTIN_TENANT_EXPERIMENT_STDLIB_FUNCTIONS } from './openui-tenant-experiment-stdlib.js';
import { BUILTIN_POOL_REPLICA_FINOPS_STDLIB_FUNCTIONS } from './openui-pool-replica-finops-stdlib.js';
import { BUILTIN_K8S_CDN_LINEAGE_STDLIB_FUNCTIONS } from './openui-k8s-cdn-lineage-stdlib.js';
import { BUILTIN_DESIGN_A11Y_PERF_STDLIB_FUNCTIONS } from './openui-design-a11y-perf-stdlib.js';
import { BUILTIN_GATEWAY_VECTOR_STDLIB_FUNCTIONS } from './openui-gateway-vector-stdlib.js';
import { BUILTIN_SLO_SBOM_CHAOS_STDLIB_FUNCTIONS } from './openui-slo-sbom-stdlib.js';
import { BUILTIN_DORA_GPU_WAF_STDLIB_FUNCTIONS } from './openui-dora-gpu-waf-stdlib.js';
import { BUILTIN_FINOPS_ONCALL_DQ_STDLIB_FUNCTIONS } from './openui-finops-oncall-dq-stdlib.js';
import { BUILTIN_INDEX_SHADOW_DRIFT_STDLIB_FUNCTIONS } from './openui-index-shadow-drift-stdlib.js';
import { BUILTIN_SLSA_DLQ_QUOTA_STDLIB_FUNCTIONS } from './openui-slsa-dlq-quota-stdlib.js';
import { BUILTIN_COST_ZT_SUNSET_CDC_STDLIB_FUNCTIONS } from './openui-cost-zt-sunset-cdc-stdlib.js';
import { BUILTIN_EGRESS_LOCK_CARBON_STDLIB_FUNCTIONS } from './openui-egress-lock-carbon-stdlib.js';
import { BUILTIN_PARTITION_PDB_COMMITMENT_STDLIB_FUNCTIONS } from './openui-partition-pdb-oauth-commitment-stdlib.js';
import { BUILTIN_SPIFFE_GRAPHQL_STORAGE_NEIGHBOR_STDLIB_FUNCTIONS } from './openui-spiffe-graphql-storage-neighbor-stdlib.js';
import { BUILTIN_BGP_WASM_PII_READREPLICA_STDLIB_FUNCTIONS } from './openui-bgp-wasm-pii-readreplica-stdlib.js';
import { BUILTIN_RAFT_VEX_REBALANCE_KVCACHE_STDLIB_FUNCTIONS } from './openui-raft-vex-rebalance-kvcache-stdlib.js';
import { BUILTIN_EBPF_JWKS_CLICKHOUSE_TEMPORAL_STDLIB_FUNCTIONS } from './openui-ebpf-jwks-clickhouse-temporal-stdlib.js';
import { BUILTIN_CILIUM_PGBOUNCER_OTEL_ARGOCD_STDLIB_FUNCTIONS } from './openui-cilium-pgbouncer-otel-argocd-stdlib.js';
import { BUILTIN_VAULT_REDIS_CEPH_KYVERNO_STDLIB_FUNCTIONS } from './openui-vault-redis-ceph-kyverno-stdlib.js';
import { BUILTIN_NATS_ICEBERG_RAY_TRIVY_STDLIB_FUNCTIONS } from './openui-nats-iceberg-ray-trivy-stdlib.js';
import { BUILTIN_VLLM_ENVOY_COSIGN_OPENFGA_STDLIB_FUNCTIONS } from './openui-vllm-envoy-cosign-openfga-stdlib.js';
import { BUILTIN_MILVUS_FLINK_LITELLM_FALCO_STDLIB_FUNCTIONS } from './openui-milvus-flink-litellm-falco-stdlib.js';
import { BUILTIN_QDRANT_SGLANG_LINKERD_TETRAGON_STDLIB_FUNCTIONS } from './openui-qdrant-sglang-linkerd-tetragon-stdlib.js';
import { BUILTIN_WEAVIATE_TRITON_KARPENTER_OPA_STDLIB_FUNCTIONS } from './openui-weaviate-triton-karpenter-opa-stdlib.js';
import { BUILTIN_TYPESENSE_BENTOML_ARGO_VAULT_STDLIB_FUNCTIONS } from './openui-typesense-bentoml-argo-vault-stdlib.js';
import { BUILTIN_MEILISEARCH_MODAL_KEDA_STEPCA_STDLIB_FUNCTIONS } from './openui-meilisearch-modal-keda-stepca-stdlib.js';
import { BUILTIN_DAPR_LANCEDB_REDPANDA_COREDNS_STDLIB_FUNCTIONS } from './openui-dapr-lancedb-redpanda-coredns-stdlib.js';
import { BUILTIN_CLICKHOUSE_VITESS_COCKROACH_RAY_STDLIB_FUNCTIONS } from './openui-clickhouse-vitess-cockroach-ray-stdlib.js';
import { BUILTIN_TIKV_PULSAR_DRAGONFLY_SLURM_STDLIB_FUNCTIONS } from './openui-tikv-pulsar-dragonfly-slurm-stdlib.js';
import { BUILTIN_CEPH_PINOT_HARBOR_OPENBAO_STDLIB_FUNCTIONS } from './openui-ceph-pinot-harbor-openbao-stdlib.js';
import { BUILTIN_ETCD_NATS_CILIUM_TEMPORAL_STDLIB_FUNCTIONS } from './openui-etcd-nats-cilium-temporal-stdlib.js';
import { BUILTIN_ARGOCD_VITESS_LINKERD_RAY_STDLIB_FUNCTIONS } from './openui-argocd-vitess-linkerd-ray-stdlib.js';
import { BUILTIN_CERTMANAGER_ICEBERG_ENVOY_KEDA_STDLIB_FUNCTIONS } from './openui-certmanager-iceberg-envoy-keda-stdlib.js';
import { BUILTIN_ESO_FLINK_CNPG_CROSSPLANE_STDLIB_FUNCTIONS } from './openui-eso-flink-cnpg-crossplane-stdlib.js';
import { BUILTIN_ISTIO_TRINO_LONGHORN_KEYCLOAK_STDLIB_FUNCTIONS } from './openui-istio-trino-longhorn-keycloak-stdlib.js';
import { BUILTIN_DEBEZIUM_VELERO_LOKI_AIRFLOW_STDLIB_FUNCTIONS } from './openui-debezium-velero-loki-airflow-stdlib.js';
import { BUILTIN_RABBITMQ_SCYLLADB_FLUENTBIT_DAGSTER_STDLIB_FUNCTIONS } from './openui-rabbitmq-scylladb-fluentbit-dagster-stdlib.js';
import { BUILTIN_ROOKCEPH_PULSAR_HARBOR_SUPERSET_STDLIB_FUNCTIONS } from './openui-rookceph-pulsar-harbor-superset-stdlib.js';
import { BUILTIN_TIKV_TEMPORAL_OPENBAO_DUCKDB_STDLIB_FUNCTIONS } from './openui-tikv-temporal-openbao-duckdb-stdlib.js';
import { BUILTIN_KARPENTER_THANOS_OPENFGA_DELTALAKE_STDLIB_FUNCTIONS } from './openui-karpenter-thanos-openfga-deltalake-stdlib.js';
import { BUILTIN_VICTORIAMETRICS_LITELLM_SPICEDB_PAIMON_STDLIB_FUNCTIONS } from './openui-victoriametrics-litellm-spicedb-paimon-stdlib.js';

export const ALL_EXTENDED_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  ...BUILTIN_ANALYTICS_FUNCTIONS,
  ...BUILTIN_STDLIB_FUNCTIONS,
  ...BUILTIN_COLLECTION_DATE_STDLIB_FUNCTIONS,
  ...BUILTIN_RECORD_METRIC_STDLIB_FUNCTIONS,
  ...BUILTIN_STRING_PREDICATE_STDLIB_FUNCTIONS,
  ...BUILTIN_OBJECT_SET_STDLIB_FUNCTIONS,
  ...BUILTIN_STAT_ARRAY_STDLIB_FUNCTIONS,
  ...BUILTIN_GROUP_DATE_STDLIB_FUNCTIONS,
  ...BUILTIN_SET_WINDOW_STDLIB_FUNCTIONS,
  ...BUILTIN_MATH_TEXT_STDLIB_FUNCTIONS,
  ...BUILTIN_TIMESERIES_URL_STDLIB_FUNCTIONS,
  ...BUILTIN_FINANCE_FUZZY_STDLIB_FUNCTIONS,
  ...BUILTIN_SEMVER_SECURITY_STDLIB_FUNCTIONS,
  ...BUILTIN_NETWORK_SCHEMA_STDLIB_FUNCTIONS,
  ...BUILTIN_HASH_POINTER_STDLIB_FUNCTIONS,
  ...BUILTIN_URI_STAT_STDLIB_FUNCTIONS,
  ...BUILTIN_WEBHOOK_QUEUE_COMPLIANCE_STDLIB_FUNCTIONS,
  ...BUILTIN_CERT_CRON_RISK_STDLIB_FUNCTIONS,
  ...BUILTIN_TENANT_EXPERIMENT_STDLIB_FUNCTIONS,
  ...BUILTIN_POOL_REPLICA_FINOPS_STDLIB_FUNCTIONS,
  ...BUILTIN_K8S_CDN_LINEAGE_STDLIB_FUNCTIONS,
  ...BUILTIN_DESIGN_A11Y_PERF_STDLIB_FUNCTIONS,
  ...BUILTIN_GATEWAY_VECTOR_STDLIB_FUNCTIONS,
  ...BUILTIN_SLO_SBOM_CHAOS_STDLIB_FUNCTIONS,
  ...BUILTIN_DORA_GPU_WAF_STDLIB_FUNCTIONS,
  ...BUILTIN_FINOPS_ONCALL_DQ_STDLIB_FUNCTIONS,
  ...BUILTIN_INDEX_SHADOW_DRIFT_STDLIB_FUNCTIONS,
  ...BUILTIN_SLSA_DLQ_QUOTA_STDLIB_FUNCTIONS,
  ...BUILTIN_COST_ZT_SUNSET_CDC_STDLIB_FUNCTIONS,
  ...BUILTIN_EGRESS_LOCK_CARBON_STDLIB_FUNCTIONS,
  ...BUILTIN_PARTITION_PDB_COMMITMENT_STDLIB_FUNCTIONS,
  ...BUILTIN_SPIFFE_GRAPHQL_STORAGE_NEIGHBOR_STDLIB_FUNCTIONS,
  ...BUILTIN_BGP_WASM_PII_READREPLICA_STDLIB_FUNCTIONS,
  ...BUILTIN_RAFT_VEX_REBALANCE_KVCACHE_STDLIB_FUNCTIONS,
  ...BUILTIN_EBPF_JWKS_CLICKHOUSE_TEMPORAL_STDLIB_FUNCTIONS,
  ...BUILTIN_CILIUM_PGBOUNCER_OTEL_ARGOCD_STDLIB_FUNCTIONS,
  ...BUILTIN_VAULT_REDIS_CEPH_KYVERNO_STDLIB_FUNCTIONS,
  ...BUILTIN_NATS_ICEBERG_RAY_TRIVY_STDLIB_FUNCTIONS,
  ...BUILTIN_VLLM_ENVOY_COSIGN_OPENFGA_STDLIB_FUNCTIONS,
  ...BUILTIN_MILVUS_FLINK_LITELLM_FALCO_STDLIB_FUNCTIONS,
  ...BUILTIN_QDRANT_SGLANG_LINKERD_TETRAGON_STDLIB_FUNCTIONS,
  ...BUILTIN_WEAVIATE_TRITON_KARPENTER_OPA_STDLIB_FUNCTIONS,
  ...BUILTIN_TYPESENSE_BENTOML_ARGO_VAULT_STDLIB_FUNCTIONS,
  ...BUILTIN_MEILISEARCH_MODAL_KEDA_STEPCA_STDLIB_FUNCTIONS,
  ...BUILTIN_DAPR_LANCEDB_REDPANDA_COREDNS_STDLIB_FUNCTIONS,
  ...BUILTIN_CLICKHOUSE_VITESS_COCKROACH_RAY_STDLIB_FUNCTIONS,
  ...BUILTIN_TIKV_PULSAR_DRAGONFLY_SLURM_STDLIB_FUNCTIONS,
  ...BUILTIN_CEPH_PINOT_HARBOR_OPENBAO_STDLIB_FUNCTIONS,
  ...BUILTIN_ETCD_NATS_CILIUM_TEMPORAL_STDLIB_FUNCTIONS,
  ...BUILTIN_ARGOCD_VITESS_LINKERD_RAY_STDLIB_FUNCTIONS,
  ...BUILTIN_CERTMANAGER_ICEBERG_ENVOY_KEDA_STDLIB_FUNCTIONS,
  ...BUILTIN_ESO_FLINK_CNPG_CROSSPLANE_STDLIB_FUNCTIONS,
  ...BUILTIN_ISTIO_TRINO_LONGHORN_KEYCLOAK_STDLIB_FUNCTIONS,
  ...BUILTIN_DEBEZIUM_VELERO_LOKI_AIRFLOW_STDLIB_FUNCTIONS,
  ...BUILTIN_RABBITMQ_SCYLLADB_FLUENTBIT_DAGSTER_STDLIB_FUNCTIONS,
  ...BUILTIN_ROOKCEPH_PULSAR_HARBOR_SUPERSET_STDLIB_FUNCTIONS,
  ...BUILTIN_TIKV_TEMPORAL_OPENBAO_DUCKDB_STDLIB_FUNCTIONS,
  ...BUILTIN_KARPENTER_THANOS_OPENFGA_DELTALAKE_STDLIB_FUNCTIONS,
  ...BUILTIN_VICTORIAMETRICS_LITELLM_SPICEDB_PAIMON_STDLIB_FUNCTIONS,
];
