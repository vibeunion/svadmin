import { Type, type Static } from 'typebox';
import { Value } from 'typebox/value';
import { styledSurfaceDefinitions } from './builtin-definitions.js';
import { surfaceDesignContract } from './design-contract.js';
import { enterpriseB2bWidgetDefinitions } from './enterprise-b2b-definitions.js';
import { chatMediaWidgetDefinitions } from './chat-media-definitions.js';
import { enterpriseDrilldownWidgetDefinitions } from './enterprise-drilldown-definitions.js';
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
import { polymorphicNestedContainerDefinitions } from './openui-nested-containers.js';
import type { JsonObject, SurfaceCatalog, SurfaceWidgetDefinition } from './types.js';

const fieldKeySchema = Type.String({
  minLength: 1,
  maxLength: 64,
  pattern: '^[A-Za-z][A-Za-z0-9_-]*$',
});

const toneSchema = Type.Union(
  surfaceDesignContract.metric.tone.map((value) => Type.Literal(value)),
);

export const calloutPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 100 }),
    body: Type.String({ minLength: 1, maxLength: 400 }),
    tone: Type.Optional(toneSchema),
    badge: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
  },
  { additionalProperties: false },
);

export const tabsContainerPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    defaultTab: Type.Optional(fieldKeySchema),
    tabs: Type.Array(
      Type.Object(
        {
          key: fieldKeySchema,
          label: Type.String({ minLength: 1, maxLength: 48 }),
          summary: Type.Optional(Type.String({ minLength: 1, maxLength: 320 })),
          badge: Type.Optional(Type.String({ minLength: 1, maxLength: 24 })),
          widgetIds: Type.Optional(Type.Array(fieldKeySchema, { maxItems: 12 })),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 8 },
    ),
  },
  { additionalProperties: false },
);

export const collapseContainerPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    accordion: Type.Optional(Type.Boolean()),
    defaultOpenKeys: Type.Optional(Type.Array(fieldKeySchema, { maxItems: 12 })),
    panels: Type.Array(
      Type.Object(
        {
          key: fieldKeySchema,
          title: Type.String({ minLength: 1, maxLength: 80 }),
          body: Type.Optional(Type.String({ minLength: 1, maxLength: 400 })),
          meta: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
          widgetIds: Type.Optional(Type.Array(fieldKeySchema, { maxItems: 12 })),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 12 },
    ),
  },
  { additionalProperties: false },
);

export const splitContainerPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    ratio: Type.Optional(
      Type.Union([
        Type.Literal('1:1'),
        Type.Literal('1:2'),
        Type.Literal('2:1'),
        Type.Literal('1:3'),
        Type.Literal('3:1'),
      ]),
    ),
    leftTitle: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
    rightTitle: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
    leftWidgetIds: Type.Array(fieldKeySchema, { maxItems: 12 }),
    rightWidgetIds: Type.Array(fieldKeySchema, { maxItems: 12 }),
  },
  { additionalProperties: false },
);

export const pieChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    labelField: fieldKeySchema,
    valueField: fieldKeySchema,
    donut: Type.Optional(Type.Boolean()),
    showLegend: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const surfaceFormFieldOptionSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 60 }),
    value: Type.Union([
      Type.String({ maxLength: 120 }),
      Type.Number(),
    ]),
  },
  { additionalProperties: false },
);

export const surfaceFormFieldConditionSchema = Type.Object(
  {
    field: Type.String({ minLength: 1, maxLength: 65, pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$' }),
    operator: Type.Union([
      Type.Literal('eq'),
      Type.Literal('neq'),
      Type.Literal('gt'),
      Type.Literal('gte'),
      Type.Literal('lt'),
      Type.Literal('lte'),
      Type.Literal('in'),
      Type.Literal('notIn'),
      Type.Literal('truthy'),
      Type.Literal('falsy'),
    ]),
    value: Type.Optional(
      Type.Union([
        Type.String({ maxLength: 120 }),
        Type.Number(),
        Type.Boolean(),
        Type.Null(),
        Type.Array(Type.Union([Type.String({ maxLength: 120 }), Type.Number(), Type.Boolean()]), { maxItems: 24 }),
      ]),
    ),
  },
  { additionalProperties: false },
);

export const surfaceFormFieldSchema = Type.Object(
  {
    name: fieldKeySchema,
    label: Type.String({ minLength: 1, maxLength: 60 }),
    kind: Type.Union([
      Type.Literal('text'),
      Type.Literal('number'),
      Type.Literal('boolean'),
      Type.Literal('select'),
      Type.Literal('textarea'),
      Type.Literal('date'),
      Type.Literal('date-range'),
      Type.Literal('file'),
      Type.Literal('segmented'),
      Type.Literal('slider'),
    ]),
    required: Type.Optional(Type.Boolean()),
    requiredWhen: Type.Optional(surfaceFormFieldConditionSchema),
    visibleWhen: Type.Optional(surfaceFormFieldConditionSchema),
    min: Type.Optional(Type.Number()),
    max: Type.Optional(Type.Number()),
    minLength: Type.Optional(Type.Number({ minimum: 0, maximum: 100000 })),
    maxLength: Type.Optional(Type.Number({ minimum: 0, maximum: 100000 })),
    minField: Type.Optional(fieldKeySchema),
    maxField: Type.Optional(fieldKeySchema),
    pattern: Type.Optional(Type.String({ maxLength: 240 })),
    email: Type.Optional(Type.Boolean()),
    url: Type.Optional(Type.Boolean()),
    numeric: Type.Optional(Type.Boolean()),
    custom: Type.Optional(Type.Unknown()),
    rules: Type.Optional(Type.Unknown()),
    accept: Type.Optional(Type.String({ maxLength: 160 })),
    maxSizeBytes: Type.Optional(Type.Number({ minimum: 1 })),
    stepIndex: Type.Optional(Type.Integer({ minimum: 0, maximum: 12 })),
    startParam: Type.Optional(Type.String({ minLength: 1, maxLength: 65 })),
    endParam: Type.Optional(Type.String({ minLength: 1, maxLength: 65 })),
    step: Type.Optional(Type.Number()),
    placeholder: Type.Optional(Type.String({ maxLength: 80 })),
    defaultValue: Type.Optional(
      Type.Union([
        Type.String({ maxLength: 120 }),
        Type.Number(),
        Type.Boolean(),
        Type.Array(Type.String({ maxLength: 40 }), { minItems: 2, maxItems: 2 }),
      ]),
    ),
    options: Type.Optional(Type.Array(surfaceFormFieldOptionSchema, { minItems: 1, maxItems: 24 })),
  },
  { additionalProperties: false },
);

export const surfaceFormPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    description: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    submitLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
    resetLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
    liveSubmit: Type.Optional(Type.Boolean()),
    wizardSteps: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 48 }), { minItems: 2, maxItems: 8 })),
    fields: Type.Array(surfaceFormFieldSchema, { minItems: 1, maxItems: 16 }),
  },
  { additionalProperties: false },
);

export type CalloutWidgetProps = Static<typeof calloutPropsSchema>;
export type TabsContainerWidgetProps = Static<typeof tabsContainerPropsSchema>;
export type CollapseContainerWidgetProps = Static<typeof collapseContainerPropsSchema>;
export type SplitContainerWidgetProps = Static<typeof splitContainerPropsSchema>;
export type PieChartWidgetProps = Static<typeof pieChartPropsSchema>;
export type SurfaceFormWidgetProps = Static<typeof surfaceFormPropsSchema>;

export const richSurfaceWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'callout',
    dataKind: 'none',
    propsSchema: calloutPropsSchema,
    description: 'Display a semantic insight, policy notice, or anomaly summary banner without raw HTML or CSS.',
    examples: [{ title: 'SLA Notice', body: 'Asia-Pacific latency improved by 18%.', tone: 'info' }],
  },
  {
    type: 'tabs-container',
    dataKind: 'none',
    propsSchema: tabsContainerPropsSchema,
    description: 'Interactive tabbed container supporting nested child widgetIds and reactive $params drill-down.',
    examples: [{
      title: 'Regional Views',
      defaultTab: 'apac',
      tabs: [
        { key: 'apac', label: 'APAC', summary: 'Tokyo and Singapore clusters healthy.' },
        { key: 'eu', label: 'EU', summary: 'Frankfurt failover standby ready.' },
      ],
    }],
    getChildWidgetIds: (props: JsonObject) => {
      const decoded = Value.Decode(tabsContainerPropsSchema, props);
      return decoded.tabs.flatMap((tab) => tab.widgetIds ?? []);
    },
  },
  {
    type: 'collapse-container',
    dataKind: 'none',
    propsSchema: collapseContainerPropsSchema,
    description: 'Collapsible disclosure panels supporting nested child widgetIds for runbooks and grouped views.',
    examples: [{
      title: 'Runbook Steps',
      accordion: true,
      panels: [{ key: 'step1', title: 'Verify quota', body: 'Check tenant rate-limit headroom.' }],
    }],
    getChildWidgetIds: (props: JsonObject) => {
      const decoded = Value.Decode(collapseContainerPropsSchema, props);
      return decoded.panels.flatMap((panel) => panel.widgetIds ?? []);
    },
  },
  {
    type: 'split-container',
    dataKind: 'none',
    propsSchema: splitContainerPropsSchema,
    description: 'Two-column master-detail split layout container nesting leftWidgetIds and rightWidgetIds.',
    examples: [{
      title: 'Master-Detail View',
      ratio: '1:2',
      leftWidgetIds: [],
      rightWidgetIds: [],
    }],
    getChildWidgetIds: (props: JsonObject) => {
      const decoded = Value.Decode(splitContainerPropsSchema, props);
      return [...decoded.leftWidgetIds, ...decoded.rightWidgetIds];
    },
  },
  {
    type: 'pie-chart',
    dataKind: 'items',
    propsSchema: pieChartPropsSchema,
    description: 'Proportional pie or donut chart bound to /items; clicking a slice can filter sibling widgets via $params.',
    examples: [{ title: 'Share by Status', labelField: 'status', valueField: 'amount', donut: true }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(pieChartPropsSchema, props);
      return [decoded.labelField, decoded.valueField];
    },
  },
  {
    type: 'surface-form',
    dataKind: 'none',
    propsSchema: surfaceFormPropsSchema,
    description: 'Scoped parameter, multi-step wizard, date-range, file-handle, and conditional submission form; emits validated form-scoped values without cross-form state leaks.',
    examples: [{
      title: 'Scenario Filter',
      submitLabel: 'Apply',
      fields: [{ name: 'region', label: 'Region', kind: 'text', defaultValue: 'APAC' }],
    }],
  },
];

/**
 * 在现有目录基础上组合注册容器（Tabs/Collapse/Split/Callout）、饼图与受控表单组件定义。
 */
export function createRichSurfaceDefinitions(base: SurfaceCatalog = styledSurfaceDefinitions): SurfaceCatalog {
  const additions = [
    ...richSurfaceWidgetDefinitions,
    ...polymorphicNestedContainerDefinitions,
    ...enterpriseDrilldownWidgetDefinitions,
    ...enterpriseB2bWidgetDefinitions,
    ...chatMediaWidgetDefinitions,
    ...executiveSummaryWidgetDefinitions,
    ...interactiveFilterWidgetDefinitions,
    ...structuredFeedbackWidgetDefinitions,
    ...workflowComparisonWidgetDefinitions,
    ...controlInspectionWidgetDefinitions,
    ...operationalMatrixWidgetDefinitions,
    ...telemetryControlWidgetDefinitions,
    ...incidentGovernanceWidgetDefinitions,
    ...finopsTraceWidgetDefinitions,
    ...opsCohortTopologyWidgetDefinitions,
    ...pivotCheckCascaderSlaWidgetDefinitions,
    ...ganttTransferDiffPermissionWidgetDefinitions,
    ...rolloutSchemaCostBreadcrumbWidgetDefinitions,
    ...timelineAuditRateLimitEnvWidgetDefinitions,
    ...kanbanPostmortemFlagApiWidgetDefinitions,
    ...webhookSecretQueueComplianceWidgetDefinitions,
    ...certCronMigrationRiskWidgetDefinitions,
    ...tenantBackupDnsAbTestWidgetDefinitions,
    ...ssoPoolReplicaFinOpsWidgetDefinitions,
    ...k8sCdnLineageRlsWidgetDefinitions,
    ...designA11yBundleHandoffWidgetDefinitions,
    ...gatewayMeshVectorRetentionWidgetDefinitions,
    ...sloSbomChaosEntitlementWidgetDefinitions,
    ...doraWafGpuFreezeWidgetDefinitions,
    ...finopsOncallDqModelWidgetDefinitions,
    ...indexShadowDriftDrWidgetDefinitions,
    ...slsaDlqQuotaSearchWidgetDefinitions,
    ...costZtSunsetCdcWidgetDefinitions,
    ...egressFlagLockCarbonWidgetDefinitions,
    ...partitionPdbOauthCommitmentWidgetDefinitions,
    ...spiffeGraphqlStorageNeighborWidgetDefinitions,
    ...bgpWasmPiiReadreplicaWidgetDefinitions,
    ...raftVexRebalanceKvcacheWidgetDefinitions,
    ...ebpfJwksClickhouseTemporalWidgetDefinitions,
    ...ciliumPgbouncerOtelArgocdWidgetDefinitions,
    ...vaultRedisCephKyvernoWidgetDefinitions,
    ...natsIcebergRayTrivyWidgetDefinitions,
    ...vllmEnvoyCosignOpenfgaWidgetDefinitions,
    ...milvusFlinkLitellmFalcoWidgetDefinitions,
    ...qdrantSglangLinkerdTetragonWidgetDefinitions,
    ...weaviateTritonKarpenterOpaWidgetDefinitions,
    ...typesenseBentoArgoVaultWidgetDefinitions,
    ...meilisearchModalKedaStepcaWidgetDefinitions,
    ...daprLancedbRedpandaCorednsWidgetDefinitions,
    ...clickhouseVitessCockroachRayWidgetDefinitions,
    ...tikvPulsarDragonflySlurmWidgetDefinitions,
    ...cephPinotHarborOpenbaoWidgetDefinitions,
    ...etcdNatsCiliumTemporalWidgetDefinitions,
    ...argoCdVitessLinkerdRayWidgetDefinitions,
    ...certmanagerIcebergEnvoyKedaWidgetDefinitions,
    ...esoFlinkCnpgCrossplaneWidgetDefinitions,
    ...istioTrinoLonghornKeycloakWidgetDefinitions,
    ...debeziumVeleroLokiAirflowWidgetDefinitions,
    ...rabbitmqScylladbFluentbitDagsterWidgetDefinitions,
    ...rookcephPulsarHarborSupersetWidgetDefinitions,
    ...tikvTemporalOpenbaoDuckdbWidgetDefinitions,
    ...karpenterThanosOpenfgaDeltalakeWidgetDefinitions,
    ...victoriametricsLitellmSpicedbPaimonWidgetDefinitions,
    ...vllmCockroachdbTetragonDorisWidgetDefinitions,
    ...qdrantRedpandaTailscaleStarrocksWidgetDefinitions,
    ...trtllmVespaFoundationdbHudiWidgetDefinitions,
    ...kserveRisingwaveNeonJuicefsWidgetDefinitions,
    ...kueueLmcacheTurbopufferFeastWidgetDefinitions,
    ...inferencepoolKuberayTemporalnexusIcebergv3WidgetDefinitions,
    ...k8sdraDynamoArgorolloutsClickhousekeeperWidgetDefinitions,
    ...envoygwPolarisPyroscopePinotWidgetDefinitions,
    ...kueuePaimonCiliumOteltailWidgetDefinitions,
    ...fluxLancedbValkeyFlinkforstWidgetDefinitions,
    ...gravitinoKarmadaOpensearchSeaweedfsWidgetDefinitions,
    ...kvrocksVolcanoAmoroGreptimedbWidgetDefinitions,
    ...cassandraKubevirtDruidQuestdbWidgetDefinitions,
    ...fluidFlussOpencostVictorialogsWidgetDefinitions,
    ...seatunnelCrossplaneDaprQuickwitWidgetDefinitions,
    ...dorisStrimziObiRisingwaveWidgetDefinitions,
  ];
  const reserved = new Set(additions.map((widget) => widget.type));
  if (base.widgets.some((widget) => reserved.has(widget.type))) {
    throw new Error('Rich surface widget type is already registered');
  }
  return {
    version: `${base.version}+rich/v1`,
    widgets: [...base.widgets, ...additions],
  };
}
