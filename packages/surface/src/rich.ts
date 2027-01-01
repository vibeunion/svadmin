import { defineSurfaceCatalog, styledSurfaceCatalog, type SurfaceRenderCatalog } from './catalog.js';
import { enterpriseB2bWidgetDefinitions } from './enterprise-b2b-definitions.js';
import { enterpriseDrilldownWidgetDefinitions } from './enterprise-drilldown-definitions.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import CalloutWidget from './components/CalloutWidget.svelte';
import TabsContainerWidget from './components/TabsContainerWidget.svelte';
import CollapseContainerWidget from './components/CollapseContainerWidget.svelte';
import SplitContainerWidget from './components/SplitContainerWidget.svelte';
import PieChartWidget from './components/PieChartWidget.svelte';
import SurfaceFormWidget from './components/SurfaceFormWidget.svelte';
import EnterpriseDrilldownWidget from './components/EnterpriseDrilldownWidget.svelte';
import EnterpriseB2bWidget from './components/EnterpriseB2bWidget.svelte';
import SurfacePolymorphicContainerWidget from './components/SurfacePolymorphicContainerWidget.svelte';
import ChatMediaSurfaceWidget from './components/ChatMediaSurfaceWidget.svelte';
import ExecutiveSummarySurfaceWidget from './components/ExecutiveSummarySurfaceWidget.svelte';
import InteractiveSurfaceWidget from './components/InteractiveSurfaceWidget.svelte';
import StructuredFeedbackSurfaceWidget from './components/StructuredFeedbackSurfaceWidget.svelte';
import WorkflowComparisonSurfaceWidget from './components/WorkflowComparisonSurfaceWidget.svelte';
import ControlInspectionSurfaceWidget from './components/ControlInspectionSurfaceWidget.svelte';
import OperationalMatrixSurfaceWidget from './components/OperationalMatrixSurfaceWidget.svelte';
import TelemetryControlSurfaceWidget from './components/TelemetryControlSurfaceWidget.svelte';
import IncidentGovernanceSurfaceWidget from './components/IncidentGovernanceSurfaceWidget.svelte';
import FinOpsTraceSurfaceWidget from './components/FinOpsTraceSurfaceWidget.svelte';
import OpsCohortTopologySurfaceWidget from './components/OpsCohortTopologySurfaceWidget.svelte';
import PivotCheckCascaderSlaSurfaceWidget from './components/PivotCheckCascaderSlaSurfaceWidget.svelte';
import GanttTransferDiffPermissionSurfaceWidget from './components/GanttTransferDiffPermissionSurfaceWidget.svelte';
import RolloutSchemaCostBreadcrumbSurfaceWidget from './components/RolloutSchemaCostBreadcrumbSurfaceWidget.svelte';
import TimelineAuditRateLimitEnvSurfaceWidget from './components/TimelineAuditRateLimitEnvSurfaceWidget.svelte';
import KanbanPostmortemFlagApiSurfaceWidget from './components/KanbanPostmortemFlagApiSurfaceWidget.svelte';
import WebhookSecretQueueComplianceSurfaceWidget from './components/WebhookSecretQueueComplianceSurfaceWidget.svelte';
import CertCronMigrationRiskSurfaceWidget from './components/CertCronMigrationRiskSurfaceWidget.svelte';
import TenantBackupDnsAbTestSurfaceWidget from './components/TenantBackupDnsAbTestSurfaceWidget.svelte';
import SsoPoolReplicaFinOpsSurfaceWidget from './components/SsoPoolReplicaFinOpsSurfaceWidget.svelte';
import K8sCdnLineageRlsSurfaceWidget from './components/K8sCdnLineageRlsSurfaceWidget.svelte';
import DesignA11yBundleHandoffSurfaceWidget from './components/DesignA11yBundleHandoffSurfaceWidget.svelte';
import GatewayMeshVectorRetentionSurfaceWidget from './components/GatewayMeshVectorRetentionSurfaceWidget.svelte';
import SloSbomChaosEntitlementSurfaceWidget from './components/SloSbomChaosEntitlementSurfaceWidget.svelte';
import DoraWafGpuFreezeSurfaceWidget from './components/DoraWafGpuFreezeSurfaceWidget.svelte';
import FinopsOncallDqModelSurfaceWidget from './components/FinopsOncallDqModelSurfaceWidget.svelte';
import IndexShadowDriftDrSurfaceWidget from './components/IndexShadowDriftDrSurfaceWidget.svelte';
import SlsaDlqQuotaSearchSurfaceWidget from './components/SlsaDlqQuotaSearchSurfaceWidget.svelte';
import CostZtSunsetCdcSurfaceWidget from './components/CostZtSunsetCdcSurfaceWidget.svelte';
import EgressFlagLockCarbonSurfaceWidget from './components/EgressFlagLockCarbonSurfaceWidget.svelte';
import PartitionPdbOauthCommitmentSurfaceWidget from './components/PartitionPdbOauthCommitmentSurfaceWidget.svelte';
import SpiffeGraphqlStorageNeighborSurfaceWidget from './components/SpiffeGraphqlStorageNeighborSurfaceWidget.svelte';
import BgpWasmPiiReadreplicaSurfaceWidget from './components/BgpWasmPiiReadreplicaSurfaceWidget.svelte';
import RaftVexRebalanceKvcacheSurfaceWidget from './components/RaftVexRebalanceKvcacheSurfaceWidget.svelte';
import EbpfJwksClickhouseTemporalSurfaceWidget from './components/EbpfJwksClickhouseTemporalSurfaceWidget.svelte';
import CiliumPgbouncerOtelArgocdSurfaceWidget from './components/CiliumPgbouncerOtelArgocdSurfaceWidget.svelte';
import VaultRedisCephKyvernoSurfaceWidget from './components/VaultRedisCephKyvernoSurfaceWidget.svelte';
import NatsIcebergRayTrivySurfaceWidget from './components/NatsIcebergRayTrivySurfaceWidget.svelte';
import VllmEnvoyCosignOpenfgaSurfaceWidget from './components/VllmEnvoyCosignOpenfgaSurfaceWidget.svelte';
import MilvusFlinkLitellmFalcoSurfaceWidget from './components/MilvusFlinkLitellmFalcoSurfaceWidget.svelte';
import QdrantSglangLinkerdTetragonSurfaceWidget from './components/QdrantSglangLinkerdTetragonSurfaceWidget.svelte';
import WeaviateTritonKarpenterOpaSurfaceWidget from './components/WeaviateTritonKarpenterOpaSurfaceWidget.svelte';
import TypesenseBentoArgoVaultSurfaceWidget from './components/TypesenseBentoArgoVaultSurfaceWidget.svelte';
import MeilisearchModalKedaStepcaSurfaceWidget from './components/MeilisearchModalKedaStepcaSurfaceWidget.svelte';
import DaprLancedbRedpandaCorednsSurfaceWidget from './components/DaprLancedbRedpandaCorednsSurfaceWidget.svelte';
import ClickhouseVitessCockroachRaySurfaceWidget from './components/ClickhouseVitessCockroachRaySurfaceWidget.svelte';
import TikvPulsarDragonflySlurmSurfaceWidget from './components/TikvPulsarDragonflySlurmSurfaceWidget.svelte';
import CephPinotHarborOpenbaoSurfaceWidget from './components/CephPinotHarborOpenbaoSurfaceWidget.svelte';
import EtcdNatsCiliumTemporalSurfaceWidget from './components/EtcdNatsCiliumTemporalSurfaceWidget.svelte';
import ArgoCdVitessLinkerdRaySurfaceWidget from './components/ArgoCdVitessLinkerdRaySurfaceWidget.svelte';
import CertmanagerIcebergEnvoyKedaSurfaceWidget from './components/CertmanagerIcebergEnvoyKedaSurfaceWidget.svelte';
import EsoFlinkCnpgCrossplaneSurfaceWidget from './components/EsoFlinkCnpgCrossplaneSurfaceWidget.svelte';
import IstioTrinoLonghornKeycloakSurfaceWidget from './components/IstioTrinoLonghornKeycloakSurfaceWidget.svelte';
import DebeziumVeleroLokiAirflowSurfaceWidget from './components/DebeziumVeleroLokiAirflowSurfaceWidget.svelte';
import RabbitmqScylladbFluentbitDagsterSurfaceWidget from './components/RabbitmqScylladbFluentbitDagsterSurfaceWidget.svelte';
import RookcephPulsarHarborSupersetSurfaceWidget from './components/RookcephPulsarHarborSupersetSurfaceWidget.svelte';
import TikvTemporalOpenbaoDuckdbSurfaceWidget from './components/TikvTemporalOpenbaoDuckdbSurfaceWidget.svelte';
import KarpenterThanosOpenfgaDeltalakeSurfaceWidget from './components/KarpenterThanosOpenfgaDeltalakeSurfaceWidget.svelte';
import VictoriametricsLitellmSpicedbPaimonSurfaceWidget from './components/VictoriametricsLitellmSpicedbPaimonSurfaceWidget.svelte';
import VllmCockroachdbTetragonDorisSurfaceWidget from './components/VllmCockroachdbTetragonDorisSurfaceWidget.svelte';
import QdrantRedpandaTailscaleStarrocksSurfaceWidget from './components/QdrantRedpandaTailscaleStarrocksSurfaceWidget.svelte';
import TrtllmVespaFoundationdbHudiSurfaceWidget from './components/TrtllmVespaFoundationdbHudiSurfaceWidget.svelte';
import KserveRisingwaveNeonJuicefsSurfaceWidget from './components/KserveRisingwaveNeonJuicefsSurfaceWidget.svelte';
import KueueLmcacheTurbopufferFeastSurfaceWidget from './components/KueueLmcacheTurbopufferFeastSurfaceWidget.svelte';
import InferencepoolKuberayTemporalnexusIcebergv3SurfaceWidget from './components/InferencepoolKuberayTemporalnexusIcebergv3SurfaceWidget.svelte';
import K8sdraDynamoArgorolloutsClickhousekeeperSurfaceWidget from './components/K8sdraDynamoArgorolloutsClickhousekeeperSurfaceWidget.svelte';
import EnvoygwPolarisPyroscopePinotSurfaceWidget from './components/EnvoygwPolarisPyroscopePinotSurfaceWidget.svelte';
import KueuePaimonCiliumOteltailSurfaceWidget from './components/KueuePaimonCiliumOteltailSurfaceWidget.svelte';
import FluxLancedbValkeyFlinkforstSurfaceWidget from './components/FluxLancedbValkeyFlinkforstSurfaceWidget.svelte';
import GravitinoKarmadaOpensearchSeaweedfsSurfaceWidget from './components/GravitinoKarmadaOpensearchSeaweedfsSurfaceWidget.svelte';
import CassandraKubevirtDruidQuestdbSurfaceWidget from './components/CassandraKubevirtDruidQuestdbSurfaceWidget.svelte';
import FluidFlussOpencostVictorialogsSurfaceWidget from './components/FluidFlussOpencostVictorialogsSurfaceWidget.svelte';
import SeatunnelCrossplaneDaprQuickwitSurfaceWidget from './components/SeatunnelCrossplaneDaprQuickwitSurfaceWidget.svelte';
import DorisStrimziObiRisingwaveSurfaceWidget from './components/DorisStrimziObiRisingwaveSurfaceWidget.svelte';
import KvrocksVolcanoAmoroGreptimedbSurfaceWidget from './components/KvrocksVolcanoAmoroGreptimedbSurfaceWidget.svelte';
import { polymorphicNestedContainerDefinitions } from './openui-nested-containers.js';
import { chatMediaWidgetDefinitions } from './chat-media-definitions.js';
import { executiveSummaryWidgetDefinitions } from './executive-summary-definitions.js';
import { interactiveFilterWidgetDefinitions } from './interactive-filter-definitions.js';
import { structuredFeedbackWidgetDefinitions } from './structured-feedback-definitions.js';
import { workflowComparisonWidgetDefinitions } from './workflow-comparison-definitions.js';
import { controlInspectionWidgetDefinitions } from './control-inspection-definitions.js';
import { operationalMatrixWidgetDefinitions } from './operational-matrix-definitions.js';
import { telemetryControlWidgetDefinitions } from './telemetry-control-definitions.js';
import { incidentGovernanceWidgetDefinitions } from './incident-governance-definitions.js';
import { finopsTraceWidgetDefinitions } from './finops-trace-definitions.js';
import { opsCohortTopologyWidgetDefinitions } from './ops-cohort-topology-definitions.js';
import { pivotCheckCascaderSlaWidgetDefinitions } from './pivot-check-cascader-sla-definitions.js';
import { ganttTransferDiffPermissionWidgetDefinitions } from './gantt-transfer-diff-permission-definitions.js';
import { rolloutSchemaCostBreadcrumbWidgetDefinitions } from './rollout-schema-cost-breadcrumb-definitions.js';
import { timelineAuditRateLimitEnvWidgetDefinitions } from './timeline-audit-ratelimit-env-definitions.js';
import { kanbanPostmortemFlagApiWidgetDefinitions } from './kanban-postmortem-flag-api-definitions.js';
import { webhookSecretQueueComplianceWidgetDefinitions } from './webhook-secret-queue-compliance-definitions.js';
import { certCronMigrationRiskWidgetDefinitions } from './cert-cron-migration-risk-definitions.js';
import { tenantBackupDnsAbTestWidgetDefinitions } from './tenant-backup-dns-abtest-definitions.js';
import { ssoPoolReplicaFinOpsWidgetDefinitions } from './sso-pool-replica-finops-definitions.js';
import { k8sCdnLineageRlsWidgetDefinitions } from './k8s-cdn-lineage-rls-definitions.js';
import { designA11yBundleHandoffWidgetDefinitions } from './design-a11y-bundle-handoff-definitions.js';
import { gatewayMeshVectorRetentionWidgetDefinitions } from './gateway-mesh-vector-retention-definitions.js';
import { sloSbomChaosEntitlementWidgetDefinitions } from './slo-sbom-chaos-entitlement-definitions.js';
import { doraWafGpuFreezeWidgetDefinitions } from './dora-waf-gpu-freeze-definitions.js';
import { finopsOncallDqModelWidgetDefinitions } from './finops-oncall-dq-model-definitions.js';
import { indexShadowDriftDrWidgetDefinitions } from './index-shadow-drift-dr-definitions.js';
import { slsaDlqQuotaSearchWidgetDefinitions } from './slsa-dlq-quota-search-definitions.js';
import { costZtSunsetCdcWidgetDefinitions } from './cost-zt-sunset-cdc-definitions.js';
import { egressFlagLockCarbonWidgetDefinitions } from './egress-flag-lock-carbon-definitions.js';
import { partitionPdbOauthCommitmentWidgetDefinitions } from './partition-pdb-oauth-commitment-definitions.js';
import { spiffeGraphqlStorageNeighborWidgetDefinitions } from './spiffe-graphql-storage-neighbor-definitions.js';
import { bgpWasmPiiReadreplicaWidgetDefinitions } from './bgp-wasm-pii-readreplica-definitions.js';
import { raftVexRebalanceKvcacheWidgetDefinitions } from './raft-vex-rebalance-kvcache-definitions.js';
import { ebpfJwksClickhouseTemporalWidgetDefinitions } from './ebpf-jwks-clickhouse-temporal-definitions.js';
import { ciliumPgbouncerOtelArgocdWidgetDefinitions } from './cilium-pgbouncer-otel-argocd-definitions.js';
import { vaultRedisCephKyvernoWidgetDefinitions } from './vault-redis-ceph-kyverno-definitions.js';
import { natsIcebergRayTrivyWidgetDefinitions } from './nats-iceberg-ray-trivy-definitions.js';
import { vllmEnvoyCosignOpenfgaWidgetDefinitions } from './vllm-envoy-cosign-openfga-definitions.js';
import { milvusFlinkLitellmFalcoWidgetDefinitions } from './milvus-flink-litellm-falco-definitions.js';
import { qdrantSglangLinkerdTetragonWidgetDefinitions } from './qdrant-sglang-linkerd-tetragon-definitions.js';
import { weaviateTritonKarpenterOpaWidgetDefinitions } from './weaviate-triton-karpenter-opa-definitions.js';
import { typesenseBentoArgoVaultWidgetDefinitions } from './typesense-bentoml-argo-vault-definitions.js';
import { meilisearchModalKedaStepcaWidgetDefinitions } from './meilisearch-modal-keda-stepca-definitions.js';
import { daprLancedbRedpandaCorednsWidgetDefinitions } from './dapr-lancedb-redpanda-coredns-definitions.js';
import { clickhouseVitessCockroachRayWidgetDefinitions } from './clickhouse-vitess-cockroach-ray-definitions.js';
import { tikvPulsarDragonflySlurmWidgetDefinitions } from './tikv-pulsar-dragonfly-slurm-definitions.js';
import { cephPinotHarborOpenbaoWidgetDefinitions } from './ceph-pinot-harbor-openbao-definitions.js';
import { etcdNatsCiliumTemporalWidgetDefinitions } from './etcd-nats-cilium-temporal-definitions.js';
import { argoCdVitessLinkerdRayWidgetDefinitions } from './argocd-vitess-linkerd-ray-definitions.js';
import { certmanagerIcebergEnvoyKedaWidgetDefinitions } from './certmanager-iceberg-envoy-keda-definitions.js';
import { esoFlinkCnpgCrossplaneWidgetDefinitions } from './eso-flink-cnpg-crossplane-definitions.js';
import { istioTrinoLonghornKeycloakWidgetDefinitions } from './istio-trino-longhorn-keycloak-definitions.js';
import { debeziumVeleroLokiAirflowWidgetDefinitions } from './debezium-velero-loki-airflow-definitions.js';
import { rabbitmqScylladbFluentbitDagsterWidgetDefinitions } from './rabbitmq-scylladb-fluentbit-dagster-definitions.js';
import { rookcephPulsarHarborSupersetWidgetDefinitions } from './rookceph-pulsar-harbor-superset-definitions.js';
import { tikvTemporalOpenbaoDuckdbWidgetDefinitions } from './tikv-temporal-openbao-duckdb-definitions.js';
import { karpenterThanosOpenfgaDeltalakeWidgetDefinitions } from './karpenter-thanos-openfga-deltalake-definitions.js';
import { victoriametricsLitellmSpicedbPaimonWidgetDefinitions } from './victoriametrics-litellm-spicedb-paimon-definitions.js';
import { vllmCockroachdbTetragonDorisWidgetDefinitions } from './vllm-cockroachdb-tetragon-doris-definitions.js';
import { qdrantRedpandaTailscaleStarrocksWidgetDefinitions } from './qdrant-redpanda-tailscale-starrocks-definitions.js';
import { trtllmVespaFoundationdbHudiWidgetDefinitions } from './trtllm-vespa-foundationdb-hudi-definitions.js';
import { kserveRisingwaveNeonJuicefsWidgetDefinitions } from './kserve-risingwave-neon-juicefs-definitions.js';
import { kueueLmcacheTurbopufferFeastWidgetDefinitions } from './kueue-lmcache-turbopuffer-feast-definitions.js';
import { inferencepoolKuberayTemporalnexusIcebergv3WidgetDefinitions } from './inferencepool-kuberay-temporalnexus-icebergv3-definitions.js';
import { k8sdraDynamoArgorolloutsClickhousekeeperWidgetDefinitions } from './k8sdra-dynamo-argorollouts-clickhousekeeper-definitions.js';
import { envoygwPolarisPyroscopePinotWidgetDefinitions } from './envoygw-polaris-pyroscope-pinot-definitions.js';
import { kueuePaimonCiliumOteltailWidgetDefinitions } from './kueue-paimon-cilium-oteltail-definitions.js';
import { fluxLancedbValkeyFlinkforstWidgetDefinitions } from './flux-lancedb-valkey-flinkforst-definitions.js';
import { gravitinoKarmadaOpensearchSeaweedfsWidgetDefinitions } from './gravitino-karmada-opensearch-seaweedfs-definitions.js';
import { cassandraKubevirtDruidQuestdbWidgetDefinitions } from './cassandra-kubevirt-druid-questdb-definitions.js';
import { fluidFlussOpencostVictorialogsWidgetDefinitions } from './fluid-fluss-opencost-victorialogs-definitions.js';
import { seatunnelCrossplaneDaprQuickwitWidgetDefinitions } from './seatunnel-crossplane-dapr-quickwit-definitions.js';
import { dorisStrimziObiRisingwaveWidgetDefinitions } from './doris-strimzi-obi-risingwave-definitions.js';
import { kvrocksVolcanoAmoroGreptimedbWidgetDefinitions } from './kvrocks-volcano-amoro-greptimedb-definitions.js';
import { DESKTOP_ONLY_SURFACE_WIDGET_TYPES, OPENUI_CHAT_CATALOG_VERSION } from './openui-chat-catalog.js';

export {
  calloutPropsSchema,
  tabsContainerPropsSchema,
  collapseContainerPropsSchema,
  splitContainerPropsSchema,
  pieChartPropsSchema,
  surfaceFormPropsSchema,
  richSurfaceWidgetDefinitions,
  createRichSurfaceDefinitions,
  type CalloutWidgetProps,
  type TabsContainerWidgetProps,
  type CollapseContainerWidgetProps,
  type SplitContainerWidgetProps,
  type PieChartWidgetProps,
  type SurfaceFormWidgetProps,
} from './rich-definitions.js';

export {
  carouselDeckPropsSchema,
  codeBlockPropsSchema,
  markdownBlockPropsSchema,
  imageGalleryPropsSchema,
  chatMediaWidgetDefinitions,
  type CarouselDeckWidgetProps,
  type CodeBlockWidgetProps,
  type MarkdownBlockWidgetProps,
  type ImageGalleryWidgetProps,
} from './chat-media-definitions.js';

export {
  areaChartPropsSchema,
  auditTimelinePropsSchema,
  drawerBlockPropsSchema,
  enterpriseDrilldownWidgetDefinitions,
  inlineEditableTablePropsSchema,
  modalBlockPropsSchema,
  scatterChartPropsSchema,
  stackedBarChartPropsSchema,
  stepsProgressPropsSchema,
  type AreaChartWidgetProps,
  type AuditTimelineWidgetProps,
  type DrawerBlockWidgetProps,
  type InlineEditableTableWidgetProps,
  type ModalBlockWidgetProps,
  type ScatterChartWidgetProps,
  type StackedBarChartWidgetProps,
  type StepsProgressWidgetProps,
} from './enterprise-drilldown-definitions.js';

export {
  STRICT_SANDBOX_ARTIFACT_CSP,
  buildStrictSandboxArtifactSrcDoc,
  calendarSchedulePropsSchema,
  comparisonMatrixPropsSchema,
  enterpriseB2bWidgetDefinitions,
  kanbanBoardPropsSchema,
  parseSandboxArtifactRpcMessage,
  sandboxArtifactPropsSchema,
  sqlSandboxPropsSchema,
  type CalendarScheduleWidgetProps,
  type ComparisonMatrixWidgetProps,
  type KanbanBoardWidgetProps,
  type ParsedSandboxRpcMessage,
  type SandboxArtifactWidgetProps,
  type SqlSandboxWidgetProps,
} from './enterprise-b2b-definitions.js';

export {
  DESKTOP_ONLY_SURFACE_WIDGET_TYPES,
  OPENUI_CHAT_CATALOG_VERSION,
  createOpenUIChatSurfaceCatalog,
  openuiChatSurfaceCatalog,
  openuiChatSurfaceDefinitions,
  type CreateOpenUIChatCatalogOptions,
} from './openui-chat-catalog.js';

export {
  computeFunnelStageMetrics,
  conversionFunnelPropsSchema,
  descriptionListItemSchema,
  descriptionListPropsSchema,
  executiveSummaryWidgetDefinitions,
  funnelStageItemSchema,
  progressListItemSchema,
  progressListPropsSchema,
  statGroupItemSchema,
  statGroupPropsSchema,
  type ComputedFunnelStageMetric,
  type ConversionFunnelWidgetProps,
  type DescriptionListWidgetProps,
  type ProgressListWidgetProps,
  type StatGroupWidgetProps,
} from './executive-summary-definitions.js';

export function createRichSurfaceCatalog(
  base: SurfaceRenderCatalog = styledSurfaceCatalog,
): SurfaceRenderCatalog {
  const definitions = createRichSurfaceDefinitions(base);
  const components = new Map(base.widgets.map((widget) => [widget.type, widget.component]));
  components.set('callout', CalloutWidget);
  components.set('tabs-container', TabsContainerWidget);
  components.set('collapse-container', CollapseContainerWidget);
  components.set('split-container', SplitContainerWidget);
  components.set('pie-chart', PieChartWidget);
  components.set('surface-form', SurfaceFormWidget);
  for (const nested of polymorphicNestedContainerDefinitions) {
    components.set(nested.type, SurfacePolymorphicContainerWidget);
  }
  for (const ent of enterpriseDrilldownWidgetDefinitions) {
    components.set(ent.type, EnterpriseDrilldownWidget);
  }
  for (const b2b of enterpriseB2bWidgetDefinitions) {
    components.set(b2b.type, EnterpriseB2bWidget);
  }
  for (const media of chatMediaWidgetDefinitions) {
    components.set(media.type, ChatMediaSurfaceWidget);
  }
  for (const exec of executiveSummaryWidgetDefinitions) {
    components.set(exec.type, ExecutiveSummarySurfaceWidget);
  }
  for (const inter of interactiveFilterWidgetDefinitions) {
    components.set(inter.type, InteractiveSurfaceWidget);
  }
  for (const sf of structuredFeedbackWidgetDefinitions) {
    components.set(sf.type, StructuredFeedbackSurfaceWidget);
  }
  for (const wc of workflowComparisonWidgetDefinitions) {
    components.set(wc.type, WorkflowComparisonSurfaceWidget);
  }
  for (const ci of controlInspectionWidgetDefinitions) {
    components.set(ci.type, ControlInspectionSurfaceWidget);
  }
  for (const om of operationalMatrixWidgetDefinitions) {
    components.set(om.type, OperationalMatrixSurfaceWidget);
  }
  for (const tc of telemetryControlWidgetDefinitions) {
    components.set(tc.type, TelemetryControlSurfaceWidget);
  }
  for (const ig of incidentGovernanceWidgetDefinitions) {
    components.set(ig.type, IncidentGovernanceSurfaceWidget);
  }
  for (const ft of finopsTraceWidgetDefinitions) {
    components.set(ft.type, FinOpsTraceSurfaceWidget);
  }
  for (const oc of opsCohortTopologyWidgetDefinitions) {
    components.set(oc.type, OpsCohortTopologySurfaceWidget);
  }
  for (const pc of pivotCheckCascaderSlaWidgetDefinitions) {
    components.set(pc.type, PivotCheckCascaderSlaSurfaceWidget);
  }
  for (const gt of ganttTransferDiffPermissionWidgetDefinitions) {
    components.set(gt.type, GanttTransferDiffPermissionSurfaceWidget);
  }
  for (const rsc of rolloutSchemaCostBreadcrumbWidgetDefinitions) {
    components.set(rsc.type, RolloutSchemaCostBreadcrumbSurfaceWidget);
  }
  for (const tare of timelineAuditRateLimitEnvWidgetDefinitions) {
    components.set(tare.type, TimelineAuditRateLimitEnvSurfaceWidget);
  }
  for (const kpfa of kanbanPostmortemFlagApiWidgetDefinitions) {
    components.set(kpfa.type, KanbanPostmortemFlagApiSurfaceWidget);
  }
  for (const wsqc of webhookSecretQueueComplianceWidgetDefinitions) {
    components.set(wsqc.type, WebhookSecretQueueComplianceSurfaceWidget);
  }
  for (const ccmr of certCronMigrationRiskWidgetDefinitions) {
    components.set(ccmr.type, CertCronMigrationRiskSurfaceWidget);
  }
  for (const tbda of tenantBackupDnsAbTestWidgetDefinitions) {
    components.set(tbda.type, TenantBackupDnsAbTestSurfaceWidget);
  }
  for (const sprf of ssoPoolReplicaFinOpsWidgetDefinitions) {
    components.set(sprf.type, SsoPoolReplicaFinOpsSurfaceWidget);
  }
  for (const kclr of k8sCdnLineageRlsWidgetDefinitions) {
    components.set(kclr.type, K8sCdnLineageRlsSurfaceWidget);
  }
  for (const dabh of designA11yBundleHandoffWidgetDefinitions) {
    components.set(dabh.type, DesignA11yBundleHandoffSurfaceWidget);
  }
  for (const gmvr of gatewayMeshVectorRetentionWidgetDefinitions) {
    components.set(gmvr.type, GatewayMeshVectorRetentionSurfaceWidget);
  }
  for (const ssce of sloSbomChaosEntitlementWidgetDefinitions) {
    components.set(ssce.type, SloSbomChaosEntitlementSurfaceWidget);
  }
  for (const dwgf of doraWafGpuFreezeWidgetDefinitions) {
    components.set(dwgf.type, DoraWafGpuFreezeSurfaceWidget);
  }
  for (const fodm of finopsOncallDqModelWidgetDefinitions) {
    components.set(fodm.type, FinopsOncallDqModelSurfaceWidget);
  }
  for (const isdd of indexShadowDriftDrWidgetDefinitions) {
    components.set(isdd.type, IndexShadowDriftDrSurfaceWidget);
  }
  for (const sdqs of slsaDlqQuotaSearchWidgetDefinitions) {
    components.set(sdqs.type, SlsaDlqQuotaSearchSurfaceWidget);
  }
  for (const czsc of costZtSunsetCdcWidgetDefinitions) {
    components.set(czsc.type, CostZtSunsetCdcSurfaceWidget);
  }
  for (const eflc of egressFlagLockCarbonWidgetDefinitions) {
    components.set(eflc.type, EgressFlagLockCarbonSurfaceWidget);
  }
  for (const ppoc of partitionPdbOauthCommitmentWidgetDefinitions) {
    components.set(ppoc.type, PartitionPdbOauthCommitmentSurfaceWidget);
  }
  for (const sgsn of spiffeGraphqlStorageNeighborWidgetDefinitions) {
    components.set(sgsn.type, SpiffeGraphqlStorageNeighborSurfaceWidget);
  }
  for (const bwpr of bgpWasmPiiReadreplicaWidgetDefinitions) {
    components.set(bwpr.type, BgpWasmPiiReadreplicaSurfaceWidget);
  }
  for (const rvrk of raftVexRebalanceKvcacheWidgetDefinitions) {
    components.set(rvrk.type, RaftVexRebalanceKvcacheSurfaceWidget);
  }
  for (const ejct of ebpfJwksClickhouseTemporalWidgetDefinitions) {
    components.set(ejct.type, EbpfJwksClickhouseTemporalSurfaceWidget);
  }
  for (const cpoa of ciliumPgbouncerOtelArgocdWidgetDefinitions) {
    components.set(cpoa.type, CiliumPgbouncerOtelArgocdSurfaceWidget);
  }
  for (const vrck of vaultRedisCephKyvernoWidgetDefinitions) {
    components.set(vrck.type, VaultRedisCephKyvernoSurfaceWidget);
  }
  for (const nirt of natsIcebergRayTrivyWidgetDefinitions) {
    components.set(nirt.type, NatsIcebergRayTrivySurfaceWidget);
  }
  for (const veco of vllmEnvoyCosignOpenfgaWidgetDefinitions) {
    components.set(veco.type, VllmEnvoyCosignOpenfgaSurfaceWidget);
  }
  for (const mflf of milvusFlinkLitellmFalcoWidgetDefinitions) {
    components.set(mflf.type, MilvusFlinkLitellmFalcoSurfaceWidget);
  }
  for (const qslt of qdrantSglangLinkerdTetragonWidgetDefinitions) {
    components.set(qslt.type, QdrantSglangLinkerdTetragonSurfaceWidget);
  }
  for (const wtko of weaviateTritonKarpenterOpaWidgetDefinitions) {
    components.set(wtko.type, WeaviateTritonKarpenterOpaSurfaceWidget);
  }
  for (const tbav of typesenseBentoArgoVaultWidgetDefinitions) {
    components.set(tbav.type, TypesenseBentoArgoVaultSurfaceWidget);
  }
  for (const mmks of meilisearchModalKedaStepcaWidgetDefinitions) {
    components.set(mmks.type, MeilisearchModalKedaStepcaSurfaceWidget);
  }
  for (const dlrc of daprLancedbRedpandaCorednsWidgetDefinitions) {
    components.set(dlrc.type, DaprLancedbRedpandaCorednsSurfaceWidget);
  }
  for (const cvcr of clickhouseVitessCockroachRayWidgetDefinitions) {
    components.set(cvcr.type, ClickhouseVitessCockroachRaySurfaceWidget);
  }
  for (const tpds of tikvPulsarDragonflySlurmWidgetDefinitions) {
    components.set(tpds.type, TikvPulsarDragonflySlurmSurfaceWidget);
  }
  for (const cpho of cephPinotHarborOpenbaoWidgetDefinitions) {
    components.set(cpho.type, CephPinotHarborOpenbaoSurfaceWidget);
  }
  for (const enct of etcdNatsCiliumTemporalWidgetDefinitions) {
    components.set(enct.type, EtcdNatsCiliumTemporalSurfaceWidget);
  }
  for (const avlr of argoCdVitessLinkerdRayWidgetDefinitions) {
    components.set(avlr.type, ArgoCdVitessLinkerdRaySurfaceWidget);
  }
  for (const ciek of certmanagerIcebergEnvoyKedaWidgetDefinitions) {
    components.set(ciek.type, CertmanagerIcebergEnvoyKedaSurfaceWidget);
  }
  for (const efcc of esoFlinkCnpgCrossplaneWidgetDefinitions) {
    components.set(efcc.type, EsoFlinkCnpgCrossplaneSurfaceWidget);
  }
  for (const itlk of istioTrinoLonghornKeycloakWidgetDefinitions) {
    components.set(itlk.type, IstioTrinoLonghornKeycloakSurfaceWidget);
  }
  for (const dvla of debeziumVeleroLokiAirflowWidgetDefinitions) {
    components.set(dvla.type, DebeziumVeleroLokiAirflowSurfaceWidget);
  }
  for (const rsfd of rabbitmqScylladbFluentbitDagsterWidgetDefinitions) {
    components.set(rsfd.type, RabbitmqScylladbFluentbitDagsterSurfaceWidget);
  }
  for (const rphs of rookcephPulsarHarborSupersetWidgetDefinitions) {
    components.set(rphs.type, RookcephPulsarHarborSupersetSurfaceWidget);
  }
  for (const ttod of tikvTemporalOpenbaoDuckdbWidgetDefinitions) {
    components.set(ttod.type, TikvTemporalOpenbaoDuckdbSurfaceWidget);
  }
  for (const ktod of karpenterThanosOpenfgaDeltalakeWidgetDefinitions) {
    components.set(ktod.type, KarpenterThanosOpenfgaDeltalakeSurfaceWidget);
  }
  for (const vlsp of victoriametricsLitellmSpicedbPaimonWidgetDefinitions) {
    components.set(vlsp.type, VictoriametricsLitellmSpicedbPaimonSurfaceWidget);
  }
  for (const vctd of vllmCockroachdbTetragonDorisWidgetDefinitions) {
    components.set(vctd.type, VllmCockroachdbTetragonDorisSurfaceWidget);
  }
  for (const qrts of qdrantRedpandaTailscaleStarrocksWidgetDefinitions) {
    components.set(qrts.type, QdrantRedpandaTailscaleStarrocksSurfaceWidget);
  }
  for (const tvfh of trtllmVespaFoundationdbHudiWidgetDefinitions) {
    components.set(tvfh.type, TrtllmVespaFoundationdbHudiSurfaceWidget);
  }
  for (const krnj of kserveRisingwaveNeonJuicefsWidgetDefinitions) {
    components.set(krnj.type, KserveRisingwaveNeonJuicefsSurfaceWidget);
  }
  for (const kltf of kueueLmcacheTurbopufferFeastWidgetDefinitions) {
    components.set(kltf.type, KueueLmcacheTurbopufferFeastSurfaceWidget);
  }
  for (const ikti of inferencepoolKuberayTemporalnexusIcebergv3WidgetDefinitions) {
    components.set(ikti.type, InferencepoolKuberayTemporalnexusIcebergv3SurfaceWidget);
  }
  for (const kdac of k8sdraDynamoArgorolloutsClickhousekeeperWidgetDefinitions) {
    components.set(kdac.type, K8sdraDynamoArgorolloutsClickhousekeeperSurfaceWidget);
  }
  for (const eppp of envoygwPolarisPyroscopePinotWidgetDefinitions) {
    components.set(eppp.type, EnvoygwPolarisPyroscopePinotSurfaceWidget);
  }
  for (const kpco of kueuePaimonCiliumOteltailWidgetDefinitions) {
    components.set(kpco.type, KueuePaimonCiliumOteltailSurfaceWidget);
  }
  for (const flvf of fluxLancedbValkeyFlinkforstWidgetDefinitions) {
    components.set(flvf.type, FluxLancedbValkeyFlinkforstSurfaceWidget);
  }
  for (const gkos of gravitinoKarmadaOpensearchSeaweedfsWidgetDefinitions) {
    components.set(gkos.type, GravitinoKarmadaOpensearchSeaweedfsSurfaceWidget);
  }
  for (const kvag of kvrocksVolcanoAmoroGreptimedbWidgetDefinitions) {
    components.set(kvag.type, KvrocksVolcanoAmoroGreptimedbSurfaceWidget);
  }
  for (const ckdq of cassandraKubevirtDruidQuestdbWidgetDefinitions) {
    components.set(ckdq.type, CassandraKubevirtDruidQuestdbSurfaceWidget);
  }
  for (const ffov of fluidFlussOpencostVictorialogsWidgetDefinitions) {
    components.set(ffov.type, FluidFlussOpencostVictorialogsSurfaceWidget);
  }
  for (const scdq of seatunnelCrossplaneDaprQuickwitWidgetDefinitions) {
    components.set(scdq.type, SeatunnelCrossplaneDaprQuickwitSurfaceWidget);
  }
  for (const dsor of dorisStrimziObiRisingwaveWidgetDefinitions) {
    components.set(dsor.type, DorisStrimziObiRisingwaveSurfaceWidget);
  }

  return defineSurfaceCatalog({
    ...definitions,
    widgets: definitions.widgets.map((widget) => {
      const component = components.get(widget.type);
      if (!component) throw new Error(`Missing renderer for ${widget.type}`);
      return { ...widget, component };
    }),
  });
}

export function createOpenUIChatRenderCatalog(
  base: SurfaceRenderCatalog = styledSurfaceCatalog,
): SurfaceRenderCatalog {
  const rich = createRichSurfaceCatalog(base);
  const pruned = new Set<string>(DESKTOP_ONLY_SURFACE_WIDGET_TYPES);
  return defineSurfaceCatalog({
    version: OPENUI_CHAT_CATALOG_VERSION,
    widgets: rich.widgets.filter((w) => !pruned.has(w.type)),
  });
}
