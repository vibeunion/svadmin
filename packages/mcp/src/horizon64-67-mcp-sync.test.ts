import { describe, expect, it } from 'bun:test';
import { executeDesignSystemMCPTool } from './design-system-mcp';

function searchCatalog(query: string): {
  readonly count: number;
  readonly components: readonly { readonly name: string }[];
} {
  const res = executeDesignSystemMCPTool('svadmin_design_list', { query });
  return JSON.parse(res.content[0]?.text ?? '{"count":0,"components":[]}');
}

describe('Horizon-64..67 MCP design-system catalog synchronization', () => {
  it('indexes all Horizon-64..67 enterprise ProForm, OpenUI Surface, zero-eval stdlib, and MCP 2025-11-25 security components', () => {
    expect(searchCatalog('SpiffeTrustDomainFederationInput').components.some((c) => c.name === 'SpiffeKafkaOtelAndProFormParityControls')).toBe(true);
    expect(searchCatalog('AiMcpRootsBoundaryDisclosureGuardCard').components.some((c) => c.name === 'AiMcpRootsBoundaryDisclosureGuardCard')).toBe(true);
    expect(searchCatalog('KyvernoClusterAdmissionPolicyInput').components.some((c) => c.name === 'KyvernoValkeyPrometheusAndProFormParityControls')).toBe(true);
    expect(searchCatalog('AiMcpSamplingTokenBudgetLoopGuardCard').components.some((c) => c.name === 'AiMcpSamplingTokenBudgetLoopGuardCard')).toBe(true);
    expect(searchCatalog('CertManagerClusterIssuerPolicyInput').components.some((c) => c.name === 'CertManagerIcebergEnvoyAiAndProFormParityControls')).toBe(true);
    expect(searchCatalog('AiMcpStreamableHttpSessionGuardCard').components.some((c) => c.name === 'AiMcpStreamableHttpSessionGuardCard')).toBe(true);
    expect(searchCatalog('ExternalSecretsClusterStorePolicyInput').components.some((c) => c.name === 'EsoFlinkCnpgAndProFormParityControls')).toBe(true);
    expect(searchCatalog('ExternalSecretsSyncDriftCard').components.some((c) => c.name === 'EsoFlinkCnpgCrossplaneWidgets')).toBe(true);
    expect(searchCatalog('FlinkRocksdbSavepointBarrierCard').components.some((c) => c.name === 'EsoFlinkCnpgCrossplaneWidgets')).toBe(true);
    expect(searchCatalog('@MoorsOctileKurtosisExcessValue').components.some((c) => c.name === 'OpenUIEsoFlinkCnpgCrossplaneStdlib')).toBe(true);
    expect(searchCatalog('AiMcpOauthResourceAudienceGuardCard').components.some((c) => c.name === 'AiMcpOauthResourceAudienceGuardCard')).toBe(true);
    expect(searchCatalog('IstioAmbientWaypointAuthzPolicyInput').components.some((c) => c.name === 'IstioTrinoLonghornAndProFormParityControls')).toBe(true);
    expect(searchCatalog('IstioAmbientHboneWaypointDriftCard').components.some((c) => c.name === 'IstioTrinoLonghornKeycloakWidgets')).toBe(true);
    expect(searchCatalog('@GastwirthWeightedLocationValue').components.some((c) => c.name === 'OpenUIIstioTrinoLonghornKeycloakStdlib')).toBe(true);
    expect(searchCatalog('AiMcpToolRegistryRugpullGuardCard').components.some((c) => c.name === 'AiMcpToolRegistryRugpullGuardCard')).toBe(true);
    expect(searchCatalog('DebeziumCdcOutboxSlotPolicyInput').components.some((c) => c.name === 'DebeziumVeleroLokiAndProFormParityControls')).toBe(true);
    expect(searchCatalog('DebeziumCdcWalBacklogDriftCard').components.some((c) => c.name === 'DebeziumVeleroLokiAirflowWidgets')).toBe(true);
    expect(searchCatalog('@QuartileCoefficientDispersionValue').components.some((c) => c.name === 'OpenUIDebeziumVeleroLokiAirflowStdlib')).toBe(true);
    expect(searchCatalog('AiMcpAsyncTaskLifecycleQuotaGuardCard').components.some((c) => c.name === 'AiMcpAsyncTaskLifecycleQuotaGuardCard')).toBe(true);
    expect(searchCatalog('RabbitmqQuorumQueueDeliveryPolicyInput').components.some((c) => c.name === 'RabbitmqScylladbFluentbitAndProFormParityControls')).toBe(true);
    expect(searchCatalog('RabbitmqQuorumQueueRaftDlxCard').components.some((c) => c.name === 'RabbitmqScylladbFluentbitDagsterWidgets')).toBe(true);
    expect(searchCatalog('@HodgesLehmannPseudomedianValue').components.some((c) => c.name === 'OpenUIRabbitmqScylladbFluentbitDagsterStdlib')).toBe(true);
    expect(searchCatalog('AiMcpDualEraProtocolDiscoveryGuardCard').components.some((c) => c.name === 'AiMcpDualEraProtocolDiscoveryGuardCard')).toBe(true);
    expect(searchCatalog('RookCephPoolCrushScrubPolicyInput').components.some((c) => c.name === 'RookCephPulsarHarborAndProFormParityControls')).toBe(true);
    expect(searchCatalog('RookcephBluestoreCrushQuorumCard').components.some((c) => c.name === 'RookcephPulsarHarborSupersetWidgets')).toBe(true);
    expect(searchCatalog('@RousseeuwCrouxSnScaleValue').components.some((c) => c.name === 'OpenUIRookcephPulsarHarborSupersetStdlib')).toBe(true);
    expect(searchCatalog('AiMcpStatelessIssuerStateHandleGuardCard').components.some((c) => c.name === 'AiMcpStatelessIssuerStateHandleGuardCard')).toBe(true);
    expect(searchCatalog('TikvRaftstoreRegionSplitPolicyInput').components.some((c) => c.name === 'TikvTemporalOpenbaoAndProFormParityControls')).toBe(true);
    expect(searchCatalog('TikvRaftstoreCoprocessorSplitCard').components.some((c) => c.name === 'TikvTemporalOpenbaoDuckdbWidgets')).toBe(true);
    expect(searchCatalog('@RousseeuwCrouxQnScaleValue').components.some((c) => c.name === 'OpenUITikvTemporalOpenbaoDuckdbStdlib')).toBe(true);
    expect(searchCatalog('AiMcpMrtrInputRequiredLoopGuardCard').components.some((c) => c.name === 'AiMcpMrtrInputRequiredLoopGuardCard')).toBe(true);
    expect(searchCatalog('KarpenterNodepoolConsolidationPolicyInput').components.some((c) => c.name === 'KarpenterThanosOpenfgaAndProFormParityControls')).toBe(true);
    expect(searchCatalog('KarpenterNodepoolDisruptionBudgetCard').components.some((c) => c.name === 'KarpenterThanosOpenfgaDeltalakeWidgets')).toBe(true);
    expect(searchCatalog('@HarrellDavisQuantileMedianValue').components.some((c) => c.name === 'OpenUIKarpenterThanosOpenfgaDeltalakeStdlib')).toBe(true);
    expect(searchCatalog('AiMcpAppsExtensionSandboxCspGuardCard').components.some((c) => c.name === 'AiMcpAppsExtensionSandboxCspGuardCard')).toBe(true);
    expect(searchCatalog('VictoriaMetricsClusterRetentionDownsamplingPolicyInput').components.some((c) => c.name === 'VictoriaMetricsLitellmSpicedbAndProFormParityControls')).toBe(true);
    expect(searchCatalog('VictoriametricsVmstorageChurnIndexdbCard').components.some((c) => c.name === 'VictoriametricsLitellmSpicedbPaimonWidgets')).toBe(true);
    expect(searchCatalog('@MaritzJarrettMedianStdErrorValue').components.some((c) => c.name === 'OpenUIVictoriametricsLitellmSpicedbPaimonStdlib')).toBe(true);
    expect(searchCatalog('AiMcpExtensionLifecycleDcrDeprecationGuardCard').components.some((c) => c.name === 'AiMcpExtensionLifecycleDcrDeprecationGuardCard')).toBe(true);
    expect(searchCatalog('VllmPagedAttentionKvCachePolicyInput').components.some((c) => c.name === 'VllmCockroachdbTetragonAndProFormParityControls')).toBe(true);
    expect(searchCatalog('VllmPagedattentionKvcachePreemptionCard').components.some((c) => c.name === 'VllmCockroachdbTetragonDorisWidgets')).toBe(true);
    expect(searchCatalog('@ShamosBickelPairwiseScaleValue').components.some((c) => c.name === 'OpenUIVllmCockroachdbTetragonDorisStdlib')).toBe(true);
    expect(searchCatalog('AiMcpEventsSubscriptionWebhookSignatureGuardCard').components.some((c) => c.name === 'AiMcpEventsSubscriptionWebhookSignatureGuardCard')).toBe(true);
    expect(searchCatalog('QdrantHnswQuantizationPayloadIndexPolicyInput').components.some((c) => c.name === 'QdrantRedpandaTailscaleAndProFormParityControls')).toBe(true);
    expect(searchCatalog('QdrantHnswQuantizationRecallCard').components.some((c) => c.name === 'QdrantRedpandaTailscaleStarrocksWidgets')).toBe(true);
    expect(searchCatalog('@GiniMeanDifferenceScaleValue').components.some((c) => c.name === 'OpenUIQdrantRedpandaTailscaleStarrocksStdlib')).toBe(true);
    expect(searchCatalog('AiMcpHeaderRoutingCacheScopeGuardCard').components.some((c) => c.name === 'AiMcpHeaderRoutingCacheScopeGuardCard')).toBe(true);
    expect(searchCatalog('TensorrtLlmInflightBatchKvCachePolicyInput').components.some((c) => c.name === 'TrtllmVespaFoundationdbAndProFormParityControls')).toBe(true);
    expect(searchCatalog('TensorrtLlmInflightKvcacheBatchCard').components.some((c) => c.name === 'TrtllmVespaFoundationdbHudiWidgets')).toBe(true);
    expect(searchCatalog('@HodgesLehmannLocationValue').components.some((c) => c.name === 'OpenUITrtllmVespaFoundationdbHudiStdlib')).toBe(true);
    expect(searchCatalog('AiMcpSkillsExtensionIntegrityOriginGuardCard').components.some((c) => c.name === 'AiMcpSkillsExtensionIntegrityOriginGuardCard')).toBe(true);
    expect(searchCatalog('SglangRadixAttentionCacheSchedulePolicyInput').components.some((c) => c.name === 'SglangMilvusNatsJetstreamAndProFormParityControls')).toBe(true);
    expect(searchCatalog('KserveInferenceGraphCanaryGpuCard').components.some((c) => c.name === 'KserveRisingwaveNeonJuicefsWidgets')).toBe(true);
    expect(searchCatalog('@BickelLehmannTrimmedMeanValue').components.some((c) => c.name === 'OpenUIKserveRisingwaveNeonJuicefsStdlib')).toBe(true);
    expect(searchCatalog('AiMcpJsonSchema2020ServerCardGuardCard').components.some((c) => c.name === 'AiMcpJsonSchema2020ServerCardGuardCard')).toBe(true);
    expect(searchCatalog('ProFormClickhouseMergetreeTieredTtlZeroCopyPolicy').components.some((c) => c.name === 'ClickhouseCiliumGatewayKueueAndProFormParityControls')).toBe(true);
    expect(searchCatalog('KueueClusterqueueGpuCohortPreemptionCard').components.some((c) => c.name === 'KueueLmcacheTurbopufferFeastWidgets')).toBe(true);
    expect(searchCatalog('@TheilSenSlopeEstimatorValue').components.some((c) => c.name === 'OpenUIKueueLmcacheTurbopufferFeastStdlib')).toBe(true);
    expect(searchCatalog('AiMcpDpopProofIssuerMixupMrtrGuardCard').components.some((c) => c.name === 'AiMcpDpopProofIssuerMixupMrtrGuardCard')).toBe(true);
    expect(searchCatalog('ProFormGatewayApiInferencePoolEppKvPolicy').components.some((c) => c.name === 'GatewayInferencePoolKuberayDragonflyAndProFormParityControls')).toBe(true);
    expect(searchCatalog('GatewayInferencepoolEppKvRoutingCard').components.some((c) => c.name === 'InferencepoolKuberayTemporalnexusIcebergv3Widgets')).toBe(true);
    expect(searchCatalog('@SiegelRepeatedMedianSlopeValue').components.some((c) => c.name === 'OpenUIInferencepoolKuberayTemporalnexusIcebergv3Stdlib')).toBe(true);
    expect(searchCatalog('AiMcpEnterpriseIdJagCimdTasks2663GuardCard').components.some((c) => c.name === 'AiMcpEnterpriseIdJagCimdTasks2663GuardCard')).toBe(true);
  });
});
