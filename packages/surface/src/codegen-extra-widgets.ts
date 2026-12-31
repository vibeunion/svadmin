/**
 * Consolidated codegen dispatch for Horizon-25..46 enterprise Surface widgets,
 * keeping `codegen-widgets.ts` comfortably below 750 lines.
 */

import { renderCertCronMigrationRiskWidgetMarkup } from './codegen-cert-cron-widgets.js';
import { renderCostZtSunsetCdcWidgetMarkup } from './codegen-cost-zt-sunset-cdc-widgets.js';
import { renderDesignA11yBundleHandoffWidgetMarkup } from './codegen-design-a11y-widgets.js';
import { renderDoraWafGpuFreezeWidgetMarkup } from './codegen-dora-waf-gpu-widgets.js';
import { renderEgressFlagLockCarbonWidgetMarkup } from './codegen-egress-flag-lock-carbon-widgets.js';
import { renderFinopsOncallDqModelWidgetMarkup } from './codegen-finops-oncall-dq-widgets.js';
import { renderIndexShadowDriftDrWidgetMarkup } from './codegen-index-shadow-drift-widgets.js';
import { renderPartitionPdbOauthCommitmentWidgetMarkup } from './codegen-partition-pdb-oauth-commitment-widgets.js';
import { renderSpiffeGraphqlStorageNeighborWidgetMarkup } from './codegen-spiffe-graphql-storage-neighbor-widgets.js';
import { renderBgpWasmPiiReadreplicaWidgetMarkup } from './codegen-bgp-wasm-pii-readreplica-widgets.js';
import { renderRaftVexRebalanceKvcacheWidgetMarkup } from './codegen-raft-vex-rebalance-kvcache-widgets.js';
import { renderEbpfJwksClickhouseTemporalWidgetMarkup } from './codegen-ebpf-jwks-clickhouse-temporal-widgets.js';
import { renderCiliumPgbouncerOtelArgocdWidgetMarkup } from './codegen-cilium-pgbouncer-otel-argocd-widgets.js';
import { renderVaultRedisCephKyvernoWidgetMarkup } from './codegen-vault-redis-ceph-kyverno-widgets.js';
import { renderNatsIcebergRayTrivyWidgetMarkup } from './codegen-nats-iceberg-ray-trivy-widgets.js';
import { renderVllmEnvoyCosignOpenfgaWidgetMarkup } from './codegen-vllm-envoy-cosign-openfga-widgets.js';
import { renderMilvusFlinkLitellmFalcoWidgetMarkup } from './codegen-milvus-flink-litellm-falco-widgets.js';
import { renderQdrantSglangLinkerdTetragonWidgetMarkup } from './codegen-qdrant-sglang-linkerd-tetragon-widgets.js';
import { renderWeaviateTritonKarpenterOpaWidgetMarkup } from './codegen-weaviate-triton-karpenter-opa-widgets.js';
import { renderTypesenseBentoArgoVaultWidgetMarkup } from './codegen-typesense-bentoml-argo-vault-widgets.js';
import { renderMeilisearchModalKedaStepcaWidgetMarkup } from './codegen-meilisearch-modal-keda-stepca-widgets.js';
import { renderDaprLancedbRedpandaCorednsWidgetMarkup } from './codegen-dapr-lancedb-redpanda-coredns-widgets.js';
import { renderClickhouseVitessCockroachRayWidgetMarkup } from './codegen-clickhouse-vitess-cockroach-ray-widgets.js';
import { renderTikvPulsarDragonflySlurmWidgetMarkup } from './codegen-tikv-pulsar-dragonfly-slurm-widgets.js';
import { renderCephPinotHarborOpenbaoWidgetMarkup } from './codegen-ceph-pinot-harbor-openbao-widgets.js';
import { renderEtcdNatsCiliumTemporalWidgetMarkup } from './codegen-etcd-nats-cilium-temporal-widgets.js';
import { renderArgoCdVitessLinkerdRayWidgetMarkup } from './codegen-argocd-vitess-linkerd-ray-widgets.js';
import { renderCertmanagerIcebergEnvoyKedaWidgetMarkup } from './codegen-certmanager-iceberg-envoy-keda-widgets.js';
import { renderEsoFlinkCnpgCrossplaneWidgetMarkup } from './codegen-eso-flink-cnpg-crossplane-widgets.js';
import { renderIstioTrinoLonghornKeycloakWidgetMarkup } from './codegen-istio-trino-longhorn-keycloak-widgets.js';
import { renderDebeziumVeleroLokiAirflowWidgetMarkup } from './codegen-debezium-velero-loki-airflow-widgets.js';
import { renderRabbitmqScylladbFluentbitDagsterWidgetMarkup } from './codegen-rabbitmq-scylladb-fluentbit-dagster-widgets.js';
import { renderRookcephPulsarHarborSupersetWidgetMarkup } from './codegen-rookceph-pulsar-harbor-superset-widgets.js';
import { renderTikvTemporalOpenbaoDuckdbWidgetMarkup } from './codegen-tikv-temporal-openbao-duckdb-widgets.js';
import { renderKarpenterThanosOpenfgaDeltalakeWidgetMarkup } from './codegen-karpenter-thanos-openfga-deltalake-widgets.js';
import { renderVictoriametricsLitellmSpicedbPaimonWidgetMarkup } from './codegen-victoriametrics-litellm-spicedb-paimon-widgets.js';
import { renderVllmCockroachdbTetragonDorisWidgetMarkup } from './codegen-vllm-cockroachdb-tetragon-doris-widgets.js';
import { renderQdrantRedpandaTailscaleStarrocksWidgetMarkup } from './codegen-qdrant-redpanda-tailscale-starrocks-widgets.js';
import { renderTrtllmVespaFoundationdbHudiWidgetMarkup } from './codegen-trtllm-vespa-foundationdb-hudi-widgets.js';
import { renderKserveRisingwaveNeonJuicefsWidgetMarkup } from './codegen-kserve-risingwave-neon-juicefs-widgets.js';
import { renderKueueLmcacheTurbopufferFeastWidgetMarkup } from './codegen-kueue-lmcache-turbopuffer-feast-widgets.js';
import { renderInferencepoolKuberayTemporalnexusIcebergv3WidgetMarkup } from './codegen-inferencepool-kuberay-temporalnexus-icebergv3-widgets.js';
import { renderK8sdraDynamoArgorolloutsClickhousekeeperWidgetMarkup } from './codegen-k8sdra-dynamo-argorollouts-clickhousekeeper-widgets.js';
import { renderEnvoygwPolarisPyroscopePinotWidgetMarkup } from './codegen-envoygw-polaris-pyroscope-pinot-widgets.js';
import { renderKueuePaimonCiliumOteltailWidgetMarkup } from './codegen-kueue-paimon-cilium-oteltail-widgets.js';
import { renderFluxLancedbValkeyFlinkforstWidgetMarkup } from './codegen-flux-lancedb-valkey-flinkforst-widgets.js';
import { renderGravitinoKarmadaOpensearchSeaweedfsWidgetMarkup } from './codegen-gravitino-karmada-opensearch-seaweedfs-widgets.js';
import { renderCassandraKubevirtDruidQuestdbWidgetMarkup } from './codegen-cassandra-kubevirt-druid-questdb-widgets.js';
import { renderFluidFlussOpencostVictorialogsWidgetMarkup } from './codegen-fluid-fluss-opencost-victorialogs-widgets.js';
import { renderSeatunnelCrossplaneDaprQuickwitWidgetMarkup } from './codegen-seatunnel-crossplane-dapr-quickwit-widgets.js';
import { renderDorisStrimziObiRisingwaveWidgetMarkup } from './codegen-doris-strimzi-obi-risingwave-widgets.js';
import { renderKvrocksVolcanoAmoroGreptimedbWidgetMarkup } from './codegen-kvrocks-volcano-amoro-greptimedb-widgets.js';
import { renderSlsaDlqQuotaSearchWidgetMarkup } from './codegen-slsa-dlq-quota-widgets.js';
import { renderFinOpsTraceWidgetMarkup } from './codegen-finops-widgets.js';
import { renderGanttTransferDiffPermissionWidgetMarkup } from './codegen-gantt-transfer-widgets.js';
import { renderGatewayMeshVectorRetentionWidgetMarkup } from './codegen-gateway-mesh-widgets.js';
import { renderSloSbomChaosEntitlementWidgetMarkup } from './codegen-slo-sbom-widgets.js';
import { renderIncidentGovernanceWidgetMarkup } from './codegen-incident-widgets.js';
import { renderK8sCdnLineageRlsWidgetMarkup } from './codegen-k8s-cdn-widgets.js';
import { renderKanbanPostmortemFlagApiWidgetMarkup } from './codegen-kanban-postmortem-widgets.js';
import { renderOpsCohortTopologyWidgetMarkup } from './codegen-ops-cohort-widgets.js';
import { renderPivotCheckCascaderSlaWidgetMarkup } from './codegen-pivot-check-widgets.js';
import { renderRolloutSchemaCostBreadcrumbWidgetMarkup } from './codegen-rollout-schema-widgets.js';
import { renderSsoPoolReplicaFinOpsWidgetMarkup } from './codegen-sso-pool-widgets.js';
import { renderTenantBackupDnsAbTestWidgetMarkup } from './codegen-tenant-backup-widgets.js';
import { renderTimelineAuditRateLimitEnvWidgetMarkup } from './codegen-timeline-audit-widgets.js';
import { renderWebhookSecretQueueComplianceWidgetMarkup } from './codegen-webhook-queue-widgets.js';
import type { SurfaceWidget } from './types.js';

export function renderExtendedSurfaceWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  return (
    renderIncidentGovernanceWidgetMarkup(widget, innerIndent, title) ??
    renderFinOpsTraceWidgetMarkup(widget, innerIndent, title) ??
    renderOpsCohortTopologyWidgetMarkup(widget, innerIndent, title) ??
    renderPivotCheckCascaderSlaWidgetMarkup(widget, innerIndent, title) ??
    renderGanttTransferDiffPermissionWidgetMarkup(widget, innerIndent, title) ??
    renderRolloutSchemaCostBreadcrumbWidgetMarkup(widget, innerIndent, title) ??
    renderTimelineAuditRateLimitEnvWidgetMarkup(widget, innerIndent, title) ??
    renderKanbanPostmortemFlagApiWidgetMarkup(widget, innerIndent, title) ??
    renderWebhookSecretQueueComplianceWidgetMarkup(widget, innerIndent, title) ??
    renderCertCronMigrationRiskWidgetMarkup(widget, innerIndent, title) ??
    renderTenantBackupDnsAbTestWidgetMarkup(widget, innerIndent, title) ??
    renderSsoPoolReplicaFinOpsWidgetMarkup(widget, innerIndent, title) ??
    renderK8sCdnLineageRlsWidgetMarkup(widget, innerIndent, title) ??
    renderDesignA11yBundleHandoffWidgetMarkup(widget, innerIndent, title) ??
    renderGatewayMeshVectorRetentionWidgetMarkup(widget, innerIndent, title) ??
    renderSloSbomChaosEntitlementWidgetMarkup(widget, innerIndent, title) ??
    renderDoraWafGpuFreezeWidgetMarkup(widget, innerIndent, title) ??
    renderFinopsOncallDqModelWidgetMarkup(widget, innerIndent, title) ??
    renderIndexShadowDriftDrWidgetMarkup(widget, innerIndent, title) ??
    renderSlsaDlqQuotaSearchWidgetMarkup(widget, innerIndent, title) ??
    renderCostZtSunsetCdcWidgetMarkup(widget, innerIndent, title) ??
    renderEgressFlagLockCarbonWidgetMarkup(widget, innerIndent, title) ??
    renderPartitionPdbOauthCommitmentWidgetMarkup(widget, innerIndent, title) ??
    renderSpiffeGraphqlStorageNeighborWidgetMarkup(widget, innerIndent, title) ??
    renderBgpWasmPiiReadreplicaWidgetMarkup(widget, innerIndent, title) ??
    renderRaftVexRebalanceKvcacheWidgetMarkup(widget, innerIndent, title) ??
    renderEbpfJwksClickhouseTemporalWidgetMarkup(widget, innerIndent, title) ??
    renderCiliumPgbouncerOtelArgocdWidgetMarkup(widget, innerIndent, title) ??
    renderVaultRedisCephKyvernoWidgetMarkup(widget, innerIndent, title) ??
    renderNatsIcebergRayTrivyWidgetMarkup(widget, innerIndent, title) ??
    renderVllmEnvoyCosignOpenfgaWidgetMarkup(widget, innerIndent, title) ??
    renderMilvusFlinkLitellmFalcoWidgetMarkup(widget, innerIndent, title) ??
    renderQdrantSglangLinkerdTetragonWidgetMarkup(widget, innerIndent, title) ??
    renderWeaviateTritonKarpenterOpaWidgetMarkup(widget, innerIndent, title) ??
    renderTypesenseBentoArgoVaultWidgetMarkup(widget, innerIndent, title) ??
    renderMeilisearchModalKedaStepcaWidgetMarkup(widget, innerIndent, title) ??
    renderDaprLancedbRedpandaCorednsWidgetMarkup(widget, innerIndent, title) ??
    renderClickhouseVitessCockroachRayWidgetMarkup(widget, innerIndent, title) ??
    renderTikvPulsarDragonflySlurmWidgetMarkup(widget, innerIndent, title) ??
    renderCephPinotHarborOpenbaoWidgetMarkup(widget, innerIndent, title) ??
    renderEtcdNatsCiliumTemporalWidgetMarkup(widget, innerIndent, title) ??
    renderArgoCdVitessLinkerdRayWidgetMarkup(widget, innerIndent, title) ??
    renderCertmanagerIcebergEnvoyKedaWidgetMarkup(widget, innerIndent, title) ??
    renderEsoFlinkCnpgCrossplaneWidgetMarkup(widget, innerIndent, title) ??
    renderIstioTrinoLonghornKeycloakWidgetMarkup(widget, innerIndent, title) ??
    renderDebeziumVeleroLokiAirflowWidgetMarkup(widget, innerIndent, title) ??
    renderRabbitmqScylladbFluentbitDagsterWidgetMarkup(widget, innerIndent, title) ??
    renderRookcephPulsarHarborSupersetWidgetMarkup(widget, innerIndent, title) ??
    renderTikvTemporalOpenbaoDuckdbWidgetMarkup(widget, innerIndent, title) ??
    renderKarpenterThanosOpenfgaDeltalakeWidgetMarkup(widget, innerIndent, title) ??
    renderVictoriametricsLitellmSpicedbPaimonWidgetMarkup(widget, innerIndent, title) ??
    renderVllmCockroachdbTetragonDorisWidgetMarkup(widget, innerIndent, title) ??
    renderQdrantRedpandaTailscaleStarrocksWidgetMarkup(widget, innerIndent, title) ??
    renderTrtllmVespaFoundationdbHudiWidgetMarkup(widget, innerIndent, title) ??
    renderKserveRisingwaveNeonJuicefsWidgetMarkup(widget, innerIndent, title) ??
    renderKueueLmcacheTurbopufferFeastWidgetMarkup(widget, innerIndent, title) ??
    renderInferencepoolKuberayTemporalnexusIcebergv3WidgetMarkup(widget, innerIndent, title) ??
    renderK8sdraDynamoArgorolloutsClickhousekeeperWidgetMarkup(widget, innerIndent, title) ??
    renderEnvoygwPolarisPyroscopePinotWidgetMarkup(widget, innerIndent, title) ??
    renderKueuePaimonCiliumOteltailWidgetMarkup(widget, innerIndent, title) ??
    renderFluxLancedbValkeyFlinkforstWidgetMarkup(widget, innerIndent, title) ??
    renderGravitinoKarmadaOpensearchSeaweedfsWidgetMarkup(widget, innerIndent, title) ??
    renderKvrocksVolcanoAmoroGreptimedbWidgetMarkup(widget, innerIndent, title) ??
    renderCassandraKubevirtDruidQuestdbWidgetMarkup(widget, innerIndent, title) ??
    renderFluidFlussOpencostVictorialogsWidgetMarkup(widget, innerIndent, title) ??
    renderSeatunnelCrossplaneDaprQuickwitWidgetMarkup(widget, innerIndent, title) ??
    renderDorisStrimziObiRisingwaveWidgetMarkup(widget, innerIndent, title)
  );
}
