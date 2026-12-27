import { describe, expect, test } from 'bun:test';
import {
  DESIGN_COMPONENT_CATALOG,
  executeDesignSystemMCPTool,
  getDesignSystemMCPPrompts,
  renderCanonicalLlmsSemanticMd,
} from './design-system-mcp';
import { handleStandaloneDesignSystemJsonRpc } from './design-system-stdio';

const REQUIRED_HORIZON_COMPONENTS = [
  'Trigger',
  'ImageCropModal',
  'FileUpload',
  'TagsInput',
  'RichSelect',
  'TreeSelect',
  'NumberInput',
  'ModalForm',
  'DrawerForm',
  'FormEditableTableField',
  'TableSavedViewsBar',
  'TableDualSummaryFooter',
  'DescriptionList',
  'EditableTable',
  'Watermark',
  'Tour',
  'convertExternalDsmThemeToConfig',
  'SemanticSlotContract',
  'SurfaceRootProgram',
  'OpenUIEach',
  'OpenUIValidationAst',
  'OpenUISurfaceElement',
  'OpenUIStatefulCallbacks',
  'OpenUIEmailCompiler',
  'A2UIBridge',
  'OpenUIQualityTelemetry',
  'Bubble',
  'BubbleSystem',
  'BubbleDivider',
  'ConversationBranchTree',
  'StreamingMathTables',
  'Sources',
  'ArtifactWorkspace',
  'VendorChatStream',
  'InferenceMetricsBar',
  'resolveProgressiveDataPalette',
  'RadioGroup',
  'Input',
  'Alert',
  'AutoTable',
  'SearchHighlightLabel',
  'BetaSchemaForm',
  'SurfaceFormWidget',
  'OpenUIStreamingHydration',
  'Carousel',
  'CodeBlock',
  'MarkdownBlock',
  'ImageGallery',
  'evaluateOpenUIGoldenSuite',
  'AIProvider',
  'CopilotConversationsDrawer',
  'createAIChatStore',
  'createAIConversationsStore',
  'Sender',
  'SenderSwitch',
  'AttachmentsDropZone',
] as const;

function searchCatalog(query: string): {
  count: number;
  components: Array<{ name: string; summary: string; keyProps: string[]; category: string }>;
} {
  const res = executeDesignSystemMCPTool('svadmin_design_list', { query });
  expect(res.isError).toBeUndefined();
  return JSON.parse(res.content[0]?.text ?? '{}');
}

describe('Horizon-13/14 MCP catalog synchronization (h14-10)', () => {
  test('registers all Horizon-13/14 UI, Surface, AI, and Charts lookup entries', () => {
    const names = new Set(DESIGN_COMPONENT_CATALOG.map((c) => c.name));
    for (const name of REQUIRED_HORIZON_COMPONENTS) {
      expect(names.has(name)).toBe(true);
    }
  });

  test('searches new UI component capabilities across props and summaries', () => {
    expect(searchCatalog('alignPoint').components.some((c) => c.name === 'Trigger')).toBe(true);
    expect(searchCatalog('nested popup guard').components.some((c) => c.name === 'Trigger')).toBe(true);
    expect(searchCatalog('ImageCropModal').components.some((c) => c.name === 'ImageCropModal')).toBe(true);
    expect(searchCatalog('crop').components.some((c) => c.name === 'FileUpload')).toBe(true);
    expect(searchCatalog('editableTags').components.some((c) => c.name === 'TagsInput')).toBe(true);
    expect(searchCatalog('draggableTags').components.some((c) => c.name === 'TagsInput')).toBe(true);
    expect(searchCatalog('fallbackLabels').components.some((c) => c.name === 'RichSelect')).toBe(true);
    expect(searchCatalog('resolveMissingLabels').components.some((c) => c.name === 'TreeSelect')).toBe(true);
    expect(searchCatalog('mode="embed"').components.some((c) => c.name === 'NumberInput')).toBe(true);
    expect(searchCatalog('tableActionRef').components.some((c) => c.name === 'DrawerForm')).toBe(true);
    expect(searchCatalog('editable-table').components.some((c) => c.name === 'FormEditableTableField')).toBe(true);
    expect(searchCatalog('TableSavedViewsBar').components.some((c) => c.name === 'TableSavedViewsBar')).toBe(true);
    expect(searchCatalog('serverSummaryRow').components.some((c) => c.name === 'TableDualSummaryFooter')).toBe(true);
    expect(searchCatalog('matrix paste').components.some((c) => c.name === 'EditableTable')).toBe(true);
    expect(searchCatalog('beforeStepChange').components.some((c) => c.name === 'Tour')).toBe(true);
    expect(searchCatalog('tamperProof').components.some((c) => c.name === 'Watermark')).toBe(true);
    expect(searchCatalog('convertExternalDsmThemeToConfig').components.some((c) => c.name === 'convertExternalDsmThemeToConfig')).toBe(true);
    expect(searchCatalog('77/77').components.some((c) => c.name === 'SemanticSlotContract')).toBe(true);
  });

  test('exposes OpenUI grammar/capability guides and AI workbench docs via lookup and search', () => {
    expect(searchCatalog('@Each').components.some((c) => c.name === 'OpenUIEach')).toBe(true);
    expect(searchCatalog('root = Widget').components.some((c) => c.name === 'SurfaceRootProgram')).toBe(true);
    expect(searchCatalog('zero-eval').components.some((c) => c.name === 'OpenUIValidationAst')).toBe(true);
    expect(searchCatalog('9 declarative form validation rules').components.some((c) => c.name === 'OpenUIValidationAst')).toBe(true);
    expect(searchCatalog('svadmin-openui-surface').components.some((c) => c.name === 'OpenUISurfaceElement')).toBe(true);
    expect(searchCatalog('registerOpenUISurfaceCustomElement').components.some((c) => c.name === 'OpenUISurfaceElement')).toBe(true);
    expect(searchCatalog('in_place').components.some((c) => c.name === 'OpenUIStatefulCallbacks')).toBe(true);
    expect(searchCatalog('DingTalk').components.some((c) => c.name === 'OpenUIStatefulCallbacks')).toBe(true);
    expect(searchCatalog('Email HTML').components.some((c) => c.name === 'OpenUIEmailCompiler')).toBe(true);
    expect(searchCatalog('A2UI v1.0').components.some((c) => c.name === 'A2UIBridge')).toBe(true);
    expect(searchCatalog('createOpenUIQualityTelemetry').components.some((c) => c.name === 'OpenUIQualityTelemetry')).toBe(true);

    expect(searchCatalog('editable').components.some((c) => c.name === 'Bubble')).toBe(true);
    expect(searchCatalog('createConversationBranchTree').components.some((c) => c.name === 'ConversationBranchTree')).toBe(true);
    expect(searchCatalog('stabilizeStreamingMathAndTables').components.some((c) => c.name === 'StreamingMathTables')).toBe(true);
    expect(searchCatalog('activeKey').components.some((c) => c.name === 'Sources')).toBe(true);
    expect(searchCatalog('ArtifactWorkspace').components.some((c) => c.name === 'ArtifactWorkspace')).toBe(true);
    expect(searchCatalog('adaptVendorChatStream').components.some((c) => c.name === 'VendorChatStream')).toBe(true);
    expect(searchCatalog('InferenceMetricsBar').components.some((c) => c.name === 'InferenceMetricsBar')).toBe(true);
    expect(searchCatalog('resolveProgressiveDataPalette').components.some((c) => c.name === 'resolveProgressiveDataPalette')).toBe(true);
    expect(searchCatalog('--color-data-1..20').components.some((c) => c.name === 'resolveProgressiveDataPalette')).toBe(true);
  });

  test('surfaces Horizon-15 provider, SDK, composer, widget and golden-suite capabilities', () => {
    expect(searchCatalog('AIProvider').components.some((c) => c.name === 'AIProvider')).toBe(true);
    expect(searchCatalog('mod+enter').components.some((c) => c.name === 'AIProvider')).toBe(true);
    expect(searchCatalog('CopilotConversationsDrawer').components.some((c) => c.name === 'CopilotConversationsDrawer')).toBe(true);
    expect(searchCatalog('onTogglePinSession').components.some((c) => c.name === 'CopilotConversationsDrawer')).toBe(true);
    expect(searchCatalog('createAIChatStore').components.some((c) => c.name === 'createAIChatStore')).toBe(true);
    expect(searchCatalog('editAndBranch').components.some((c) => c.name === 'createAIChatStore')).toBe(true);
    expect(searchCatalog('createAIConversationsStore').components.some((c) => c.name === 'createAIConversationsStore')).toBe(true);
    expect(searchCatalog('Sender').components.some((c) => c.name === 'Sender')).toBe(true);
    expect(searchCatalog('SenderSwitch').components.some((c) => c.name === 'SenderSwitch')).toBe(true);
    expect(searchCatalog('AttachmentsDropZone').components.some((c) => c.name === 'AttachmentsDropZone')).toBe(true);
    expect(searchCatalog('Carousel').components.some((c) => c.name === 'Carousel')).toBe(true);
    expect(searchCatalog('CodeBlock').components.some((c) => c.name === 'CodeBlock')).toBe(true);
    expect(searchCatalog('MarkdownBlock').components.some((c) => c.name === 'MarkdownBlock')).toBe(true);
    expect(searchCatalog('ImageGallery').components.some((c) => c.name === 'ImageGallery')).toBe(true);
    expect(searchCatalog('BetaSchemaForm').components.some((c) => c.name === 'BetaSchemaForm')).toBe(true);
    expect(searchCatalog('layoutType').components.some((c) => c.name === 'BetaSchemaForm')).toBe(true);
    expect(searchCatalog('asyncValidator').components.some((c) => c.name === 'FormItem' || c.name === 'BetaSchemaForm')).toBe(true);
    expect(searchCatalog('evaluateOpenUIGoldenSuite').components.some((c) => c.name === 'evaluateOpenUIGoldenSuite')).toBe(true);
    expect(searchCatalog('SurfaceFormWidget').components.some((c) => c.name === 'SurfaceFormWidget')).toBe(true);
    expect(searchCatalog('formValues').components.some((c) => c.name === 'SurfaceFormWidget')).toBe(true);
    expect(searchCatalog('RadioGroup').components.some((c) => c.name === 'RadioGroup')).toBe(true);
    expect(searchCatalog('Intl.Segmenter').components.some((c) => c.name === 'Input')).toBe(true);
    expect(searchCatalog('errorOnly').components.some((c) => c.name === 'Input')).toBe(true);
    expect(searchCatalog('showIcon').components.some((c) => c.name === 'Alert')).toBe(true);
    expect(searchCatalog('resizableColumns').components.some((c) => c.name === 'AutoTable')).toBe(true);
    expect(searchCatalog('reorderableColumns').components.some((c) => c.name === 'AutoTable')).toBe(true);
    expect(searchCatalog('SearchHighlightLabel').components.some((c) => c.name === 'SearchHighlightLabel')).toBe(true);
    expect(searchCatalog('validateDebounceMs').components.some((c) => c.name === 'FormItem' || c.name === 'BetaSchemaForm')).toBe(true);
    expect(searchCatalog('partial hydration').components.some((c) => c.name === 'OpenUIStreamingHydration')).toBe(true);
    expect(searchCatalog('ImagePreview').components.some((c) => c.name === 'Watermark')).toBe(true);

    const sender = executeDesignSystemMCPTool('svadmin_design_info', { component: 'Sender' });
    expect(sender.content[0]?.text ?? '').toContain('headerOpen');
    const demo = executeDesignSystemMCPTool('svadmin_design_demo', { scenario: 'ai-sdk-sender' });
    expect(demo.isError).toBeUndefined();
    expect(demo.content[0]?.text ?? '').toContain('createAIChatStore');
  });

  test('returns detailed specs via svadmin_design_info and new demo recipes', () => {
    const trigger = executeDesignSystemMCPTool('svadmin_design_info', { component: 'Trigger' });
    expect(trigger.content[0]?.text ?? '').toContain('alignPoint');
    expect(trigger.content[0]?.text ?? '').toContain('nestedPopupGuard');

    const surface = executeDesignSystemMCPTool('svadmin_design_info', { component: 'OpenUIEach' });
    expect(surface.content[0]?.text ?? '').toContain('@Each(rows');

    const ai = executeDesignSystemMCPTool('svadmin_design_info', { component: 'ArtifactWorkspace' });
    expect(ai.content[0]?.text ?? '').toContain('rollback');

    const eachDemo = executeDesignSystemMCPTool('svadmin_design_demo', { scenario: 'openui-each' });
    expect(eachDemo.isError).toBeUndefined();
    expect(eachDemo.content[0]?.text ?? '').toContain('@Each(rows');

    const aiDemo = executeDesignSystemMCPTool('svadmin_design_demo', { scenario: 'ai-artifact' });
    expect(aiDemo.isError).toBeUndefined();
    expect(aiDemo.content[0]?.text ?? '').toContain('ArtifactWorkspace');
  });

  test('surfaces Horizon guidance in canonical semantic blueprint and MCP prompt responses', () => {
    const semantic = renderCanonicalLlmsSemanticMd();
    expect(semantic).toContain('Horizon-13/14 Component Capabilities');
    expect(semantic).toContain('OpenUI 1.0/1.1 Grammar');
    expect(semantic).toContain('ArtifactWorkspace');
    expect(semantic).toContain('adaptVendorChatStream');

    const prompts = getDesignSystemMCPPrompts();
    expect(prompts.some((p) => p.name === 'svadmin-expert')).toBe(true);
    const rpc = handleStandaloneDesignSystemJsonRpc({
      jsonrpc: '2.0',
      id: 1,
      method: 'prompts/get',
      params: { name: 'svadmin-expert', arguments: { task: 'Build Horizon-14 dashboard' } },
    }) as { result?: { messages?: Array<{ content?: { text?: string } }> } };
    const promptText = rpc.result?.messages?.[0]?.content?.text ?? '';
    expect(promptText).toContain('@Each');
    expect(promptText).toContain('A2UI');
    expect(promptText).toContain('resolveProgressiveDataPalette');
  });

  test('surfaces Horizon-16 and Horizon-17 Tailwind-first controls, OpenUI 1.3 channels, and AI primitives', () => {
    expect(searchCatalog('ProList').components.some((c) => c.name === 'ProList')).toBe(true);
    expect(searchCatalog('metas').components.some((c) => c.name === 'ProList')).toBe(true);
    expect(searchCatalog('Welcome').components.some((c) => c.name === 'Welcome')).toBe(true);
    expect(searchCatalog('Prompts').components.some((c) => c.name === 'Prompts')).toBe(true);
    expect(searchCatalog('createAINotification').components.some((c) => c.name === 'createAINotification')).toBe(true);
    expect(searchCatalog('slotConfig').components.some((c) => c.name === 'Sender')).toBe(true);
    expect(searchCatalog('allowSpeech').components.some((c) => c.name === 'Sender')).toBe(true);
    expect(searchCatalog('compileSurfaceToDiscordComponentsV2').components.some((c) => c.name === 'OpenUIConsumerChannels')).toBe(true);
    expect(searchCatalog('ThinkBlock').components.some((c) => c.name === 'ThinkBlock')).toBe(true);
    expect(searchCatalog('moveTreeNode').components.some((c) => c.name === 'Tree')).toBe(true);
    expect(searchCatalog('extendSurfaceCatalog').components.some((c) => c.name === 'extendSurfaceCatalog')).toBe(true);

    const semantic = renderCanonicalLlmsSemanticMd();
    expect(semantic).toContain('Horizon-17 Tailwind-First Controls');
    expect(semantic).toContain('Horizon-18/19 Zero-`<style>` Pure-Tailwind Completion');
  });

  test('surfaces Horizon-18 and Horizon-19 Tailwind-first controls, OpenUI widgets/stdlib, and 4-stage AI workbench components', () => {
    expect(searchCatalog('SegmentedControl').components.some((c) => c.name === 'SegmentedControl')).toBe(true);
    expect(searchCatalog('InputSearch').components.some((c) => c.name === 'InputSearch')).toBe(true);
    expect(searchCatalog('capsLockIndicator').components.some((c) => c.name === 'PasswordInput')).toBe(true);
    expect(searchCatalog('snapCollapse').components.some((c) => c.name === 'Splitter')).toBe(true);
    expect(searchCatalog('ConversionFunnel').components.some((c) => c.name === 'ExecutiveSummaryWidgets')).toBe(true);
    expect(searchCatalog('@FormatCurrency').components.some((c) => c.name === 'OpenUIStdlibFunctions')).toBe(true);
    expect(searchCatalog('BubbleList').components.some((c) => c.name === 'BubbleList')).toBe(true);
    expect(searchCatalog('Suggestion').components.some((c) => c.name === 'Suggestion')).toBe(true);
    expect(searchCatalog('FeedbackActions').components.some((c) => c.name === 'FeedbackActions')).toBe(true);
    expect(searchCatalog('AIFileTree').components.some((c) => c.name === 'AIFileTree')).toBe(true);
    expect(searchCatalog('dotType').components.some((c) => c.name === 'Timeline')).toBe(true);
    expect(searchCatalog('SegmentedFilter').components.some((c) => c.name === 'InteractiveFilterWidgets')).toBe(true);
    expect(searchCatalog('@FormatDate').components.some((c) => c.name === 'OpenUIDateCollectionStdlib')).toBe(true);
    expect(searchCatalog('Attachments').components.some((c) => c.name === 'Attachments')).toBe(true);
    expect(searchCatalog('ConfirmationCard').components.some((c) => c.name === 'ConfirmationCard')).toBe(true);
    expect(searchCatalog('ChecklistCard').components.some((c) => c.name === 'StructuredFeedbackWidgets')).toBe(true);
    expect(searchCatalog('@DeltaPercent').components.some((c) => c.name === 'OpenUIRecordMetricStdlib')).toBe(true);
    expect(searchCatalog('ExecutionPlanCard').components.some((c) => c.name === 'ExecutionPlanCard')).toBe(true);
    expect(searchCatalog('StepTracker').components.some((c) => c.name === 'WorkflowComparisonWidgets')).toBe(true);
    expect(searchCatalog('@PadStart').components.some((c) => c.name === 'OpenUIStringPredicateStdlib')).toBe(true);
    expect(searchCatalog('ToolCallCard').components.some((c) => c.name === 'ToolCallCard')).toBe(true);
    expect(searchCatalog('CodeDiff').components.some((c) => c.name === 'ControlInspectionWidgets')).toBe(true);
    expect(searchCatalog('@PercentOf').components.some((c) => c.name === 'OpenUIObjectSetStdlib')).toBe(true);
    expect(searchCatalog('ContextBudgetBar').components.some((c) => c.name === 'ContextBudgetBar')).toBe(true);
    expect(searchCatalog('StatusMatrix').components.some((c) => c.name === 'OperationalMatrixWidgets')).toBe(true);
    expect(searchCatalog('@Percentile').components.some((c) => c.name === 'OpenUIStatArrayStdlib')).toBe(true);
    expect(searchCatalog('SubagentTaskCard').components.some((c) => c.name === 'SubagentTaskCard')).toBe(true);
    expect(searchCatalog('LogStream').components.some((c) => c.name === 'TelemetryControlWidgets')).toBe(true);
    expect(searchCatalog('@CountBy').components.some((c) => c.name === 'OpenUIGroupDateStdlib')).toBe(true);
    expect(searchCatalog('McpServerStatusCard').components.some((c) => c.name === 'McpServerStatusCard')).toBe(true);
    expect(searchCatalog('ApprovalGate').components.some((c) => c.name === 'IncidentGovernanceWidgets')).toBe(true);
    expect(searchCatalog('@ZScore').components.some((c) => c.name === 'OpenUISetWindowStdlib')).toBe(true);
    expect(searchCatalog('GuardrailPolicyCard').components.some((c) => c.name === 'GuardrailPolicyCard')).toBe(true);
    expect(searchCatalog('TraceSpanWaterfall').components.some((c) => c.name === 'FinOpsTraceDecisionWidgets')).toBe(true);
    expect(searchCatalog('@WeightedAvg').components.some((c) => c.name === 'OpenUIMathTextStdlib')).toBe(true);
    expect(searchCatalog('RetrievalProvenanceCard').components.some((c) => c.name === 'RetrievalProvenanceCard')).toBe(true);
    expect(searchCatalog('CohortHeatmapCard').components.some((c) => c.name === 'OpsCohortTopologyWidgets')).toBe(true);
    expect(searchCatalog('@Ema').components.some((c) => c.name === 'OpenUITimeseriesUrlStdlib')).toBe(true);
    expect(searchCatalog('EvalScorecard').components.some((c) => c.name === 'EvalScorecard')).toBe(true);
    expect(searchCatalog('PivotCrossTab').components.some((c) => c.name === 'PivotCheckCascaderSlaWidgets')).toBe(true);
    expect(searchCatalog('@Npv').components.some((c) => c.name === 'OpenUIFinanceFuzzyStdlib')).toBe(true);
    expect(searchCatalog('MemoryContextCard').components.some((c) => c.name === 'MemoryContextCard')).toBe(true);
    expect(searchCatalog('GanttMilestoneTrack').components.some((c) => c.name === 'GanttTransferDiffPermissionWidgets')).toBe(true);
    expect(searchCatalog('@SemverCompare').components.some((c) => c.name === 'OpenUISemverSecurityStdlib')).toBe(true);
    expect(searchCatalog('PromptVariableFormCard').components.some((c) => c.name === 'PromptVariableFormCard')).toBe(true);
    expect(searchCatalog('ReleaseRolloutCard').components.some((c) => c.name === 'RolloutSchemaCostBreadcrumbWidgets')).toBe(true);
    expect(searchCatalog('@CidrContains').components.some((c) => c.name === 'OpenUINetworkSchemaStdlib')).toBe(true);
    expect(searchCatalog('CitationVerificationCard').components.some((c) => c.name === 'CitationVerificationCard')).toBe(true);
    expect(searchCatalog('EnvironmentMatrix').components.some((c) => c.name === 'TimelineAuditRateLimitEnvWidgets')).toBe(true);
    expect(searchCatalog('@JsonPointer').components.some((c) => c.name === 'OpenUIHashPointerStdlib')).toBe(true);
    expect(searchCatalog('ToolApprovalBatchCard').components.some((c) => c.name === 'ToolApprovalBatchCard')).toBe(true);
    expect(searchCatalog('KanbanSwimlane').components.some((c) => c.name === 'KanbanPostmortemFlagApiWidgets')).toBe(true);
    expect(searchCatalog('@SemverSatisfies').components.some((c) => c.name === 'OpenUIUriSemverHhiStdlib')).toBe(true);
    expect(searchCatalog('ModelRoutingCard').components.some((c) => c.name === 'ModelRoutingCard')).toBe(true);
    expect(searchCatalog('WebhookDeliveryTable').components.some((c) => c.name === 'WebhookSecretQueueComplianceWidgets')).toBe(true);
    expect(searchCatalog('@DrainEtaMinutes').components.some((c) => c.name === 'OpenUIWebhookQueueComplianceStdlib')).toBe(true);
    expect(searchCatalog('AgentSandboxExecutionCard').components.some((c) => c.name === 'AgentSandboxExecutionCard')).toBe(true);
    expect(searchCatalog('CertificateExpiryTable').components.some((c) => c.name === 'CertCronMigrationRiskWidgets')).toBe(true);
    expect(searchCatalog('@RiskBand').components.some((c) => c.name === 'OpenUICertCronRiskStdlib')).toBe(true);
    expect(searchCatalog('ContextCacheMetricsCard').components.some((c) => c.name === 'ContextCacheMetricsCard')).toBe(true);
    expect(searchCatalog('TenantIsolationCard').components.some((c) => c.name === 'TenantBackupDnsAbTestWidgets')).toBe(true);
    expect(searchCatalog('@LiftPercent').components.some((c) => c.name === 'OpenUITenantExperimentStdlib')).toBe(true);
    expect(searchCatalog('StructuredOutputValidatorCard').components.some((c) => c.name === 'StructuredOutputValidatorCard')).toBe(true);
    expect(searchCatalog('SsoFederationCard').components.some((c) => c.name === 'SsoPoolReplicaFinOpsWidgets')).toBe(true);
    expect(searchCatalog('@PoolSaturation').components.some((c) => c.name === 'OpenUIPoolReplicaFinOpsStdlib')).toBe(true);
    expect(searchCatalog('VoiceSessionTelemetryCard').components.some((c) => c.name === 'VoiceSessionTelemetryCard')).toBe(true);
    expect(searchCatalog('K8sWorkloadCard').components.some((c) => c.name === 'K8sCdnLineageRlsWidgets')).toBe(true);
    expect(searchCatalog('@CacheHitRatio').components.some((c) => c.name === 'OpenUIK8sCdnLineageStdlib')).toBe(true);
    expect(searchCatalog('BrowserComputerUseCard').components.some((c) => c.name === 'BrowserComputerUseCard')).toBe(true);
    expect(searchCatalog('ApiGatewayRouteCard').components.some((c) => c.name === 'GatewayMeshVectorRetentionWidgets')).toBe(true);
    expect(searchCatalog('@RecallGapPct').components.some((c) => c.name === 'OpenUIGatewayVectorStdlib')).toBe(true);
    expect(searchCatalog('KnowledgeIngestionCard').components.some((c) => c.name === 'KnowledgeIngestionCard')).toBe(true);
    expect(searchCatalog('DropdownButton').components.some((c) => c.name === 'CheckableTagAndDropdownButtonControls')).toBe(true);
    expect(searchCatalog('SloBurnRateCard').components.some((c) => c.name === 'SloSbomChaosEntitlementWidgets')).toBe(true);
    expect(searchCatalog('@BurnRateMultiplier').components.some((c) => c.name === 'OpenUISloSbomChaosStdlib')).toBe(true);
    expect(searchCatalog('BatchInferenceJobCard').components.some((c) => c.name === 'BatchInferenceJobCard')).toBe(true);
    expect(searchCatalog('ProFormMentions').components.some((c) => c.name === 'ProFormPeriodMentionsAndCheckTagControls')).toBe(true);
    expect(searchCatalog('ProFormCheckTagGroup').components.some((c) => c.name === 'ProFormPeriodMentionsAndCheckTagControls')).toBe(true);
    expect(searchCatalog('DoraMetricsScorecard').components.some((c) => c.name === 'DoraWafGpuFreezeWidgets')).toBe(true);
    expect(searchCatalog('GpuClusterUtilizationCard').components.some((c) => c.name === 'DoraWafGpuFreezeWidgets')).toBe(true);
    expect(searchCatalog('@DoraTier').components.some((c) => c.name === 'OpenUIDoraGpuWafStdlib')).toBe(true);
    expect(searchCatalog('FineTuningJobCard').components.some((c) => c.name === 'FineTuningJobCard')).toBe(true);
    expect(searchCatalog('StatisticDivider').components.some((c) => c.name === 'StatisticDividerAndProFormControls')).toBe(true);
    expect(searchCatalog('ProFormPercent').components.some((c) => c.name === 'StatisticDividerAndProFormControls')).toBe(true);
    expect(searchCatalog('ProFormCheckCardGroup').components.some((c) => c.name === 'StatisticDividerAndProFormControls')).toBe(true);
    expect(searchCatalog('CostAllocationMatrix').components.some((c) => c.name === 'FinopsOncallDqModelWidgets')).toBe(true);
    expect(searchCatalog('ModelRegistryCard').components.some((c) => c.name === 'FinopsOncallDqModelWidgets')).toBe(true);
    expect(searchCatalog('@ChargebackSharePct').components.some((c) => c.name === 'OpenUIFinopsOncallDqStdlib')).toBe(true);
    expect(searchCatalog('@IqrBounds').components.some((c) => c.name === 'OpenUIFinopsOncallDqStdlib')).toBe(true);
    expect(searchCatalog('PolicyComplianceScorecard').components.some((c) => c.name === 'PolicyComplianceScorecard')).toBe(true);
    expect(searchCatalog('AlertBanner').components.some((c) => c.name === 'AlertBannerAndProFormParityControls')).toBe(true);
    expect(searchCatalog('ProFormPhone').components.some((c) => c.name === 'AlertBannerAndProFormParityControls')).toBe(true);
    expect(searchCatalog('ProFormJson').components.some((c) => c.name === 'AlertBannerAndProFormParityControls')).toBe(true);
    expect(searchCatalog('DatabaseIndexHealthTable').components.some((c) => c.name === 'IndexShadowDriftDrWidgets')).toBe(true);
    expect(searchCatalog('ShadowTrafficDiffCard').components.some((c) => c.name === 'IndexShadowDriftDrWidgets')).toBe(true);
    expect(searchCatalog('@IndexBloatSeverity').components.some((c) => c.name === 'OpenUIIndexShadowDriftStdlib')).toBe(true);
    expect(searchCatalog('@WeightedQuantile').components.some((c) => c.name === 'OpenUIIndexShadowDriftStdlib')).toBe(true);
    expect(searchCatalog('RedTeamCampaignCard').components.some((c) => c.name === 'RedTeamCampaignCard')).toBe(true);
    expect(searchCatalog('SecretInput').components.some((c) => c.name === 'SecretKeyValueCronAndParityControls')).toBe(true);
    expect(searchCatalog('ProFormCron').components.some((c) => c.name === 'SecretKeyValueCronAndParityControls')).toBe(true);
    expect(searchCatalog('ProFormKeyValue').components.some((c) => c.name === 'SecretKeyValueCronAndParityControls')).toBe(true);
    expect(searchCatalog('SupplyChainAttestationCard').components.some((c) => c.name === 'SlsaDlqQuotaSearchWidgets')).toBe(true);
    expect(searchCatalog('QueueDeadLetterCard').components.some((c) => c.name === 'SlsaDlqQuotaSearchWidgets')).toBe(true);
    expect(searchCatalog('@SlsaProvenanceVerdict').components.some((c) => c.name === 'OpenUISlsaDlqQuotaStdlib')).toBe(true);
    expect(searchCatalog('@TokenCostUsd').components.some((c) => c.name === 'OpenUISlsaDlqQuotaStdlib')).toBe(true);
    expect(searchCatalog('DlpRedactionAuditCard').components.some((c) => c.name === 'DlpRedactionAuditCard')).toBe(true);
    expect(searchCatalog('CidrInput').components.some((c) => c.name === 'CidrDurationSemverAndParityControls')).toBe(true);
    expect(searchCatalog('ProFormDuration').components.some((c) => c.name === 'CidrDurationSemverAndParityControls')).toBe(true);
    expect(searchCatalog('ProFormSemver').components.some((c) => c.name === 'CidrDurationSemverAndParityControls')).toBe(true);
    expect(searchCatalog('CostAnomalyAttributionCard').components.some((c) => c.name === 'CostZtSunsetCdcWidgets')).toBe(true);
    expect(searchCatalog('CdcReplicationSlotCard').components.some((c) => c.name === 'CostZtSunsetCdcWidgets')).toBe(true);
    expect(searchCatalog('@WalSlotRiskVerdict').components.some((c) => c.name === 'OpenUICostZtSunsetCdcStdlib')).toBe(true);
    expect(searchCatalog('@Pareto80Count').components.some((c) => c.name === 'OpenUICostZtSunsetCdcStdlib')).toBe(true);
    expect(searchCatalog('AiCircuitBreakerFallbackCard').components.some((c) => c.name === 'AiCircuitBreakerFallbackCard')).toBe(true);
    expect(searchCatalog('ByteSizeInput').components.some((c) => c.name === 'ByteSizeEndpointSlugAndParityControls')).toBe(true);
    expect(searchCatalog('ProFormEndpoint').components.some((c) => c.name === 'ByteSizeEndpointSlugAndParityControls')).toBe(true);
    expect(searchCatalog('ProFormSlug').components.some((c) => c.name === 'ByteSizeEndpointSlugAndParityControls')).toBe(true);
    expect(searchCatalog('EgressAllowlistAuditCard').components.some((c) => c.name === 'EgressFlagLockCarbonWidgets')).toBe(true);
    expect(searchCatalog('GreenopsCarbonIntensityCard').components.some((c) => c.name === 'EgressFlagLockCarbonWidgets')).toBe(true);
    expect(searchCatalog('@SsrfHostRisk').components.some((c) => c.name === 'OpenUIEgressLockCarbonStdlib')).toBe(true);
    expect(searchCatalog('@GiniCoefficient').components.some((c) => c.name === 'OpenUIEgressLockCarbonStdlib')).toBe(true);
    expect(searchCatalog('AiToolPermissionScopeCard').components.some((c) => c.name === 'AiToolPermissionScopeCard')).toBe(true);
    expect(searchCatalog('PortRangeInput').components.some((c) => c.name === 'PortTimezoneRegexAndProFormParityControls')).toBe(true);
    expect(searchCatalog('ProFormTimezone').components.some((c) => c.name === 'PortTimezoneRegexAndProFormParityControls')).toBe(true);
    expect(searchCatalog('ProFormRegex').components.some((c) => c.name === 'PortTimezoneRegexAndProFormParityControls')).toBe(true);
    expect(searchCatalog('KafkaPartitionSkewCard').components.some((c) => c.name === 'PartitionPdbOauthCommitmentWidgets')).toBe(true);
    expect(searchCatalog('FinopsCommitmentCoverageCard').components.some((c) => c.name === 'PartitionPdbOauthCommitmentWidgets')).toBe(true);
    expect(searchCatalog('@PartitionSkewVerdict').components.some((c) => c.name === 'OpenUIPartitionPdbCommitmentStdlib')).toBe(true);
    expect(searchCatalog('@TheilEntropyIndex').components.some((c) => c.name === 'OpenUIPartitionPdbCommitmentStdlib')).toBe(true);
    expect(searchCatalog('AiEvalRegressionGateCard').components.some((c) => c.name === 'AiEvalRegressionGateCard')).toBe(true);
    expect(searchCatalog('HttpHeaderInput').components.some((c) => c.name === 'HttpHeaderLocaleUrnAndProFormParityControls')).toBe(true);
    expect(searchCatalog('ProFormLocaleCode').components.some((c) => c.name === 'HttpHeaderLocaleUrnAndProFormParityControls')).toBe(true);
    expect(searchCatalog('ProFormUrnResource').components.some((c) => c.name === 'HttpHeaderLocaleUrnAndProFormParityControls')).toBe(true);
    expect(searchCatalog('MtlsSpiffeTrustCard').components.some((c) => c.name === 'SpiffeGraphqlStorageNeighborWidgets')).toBe(true);
    expect(searchCatalog('TenantNoisyNeighborCard').components.some((c) => c.name === 'SpiffeGraphqlStorageNeighborWidgets')).toBe(true);
    expect(searchCatalog('@SpiffeTrustVerdict').components.some((c) => c.name === 'OpenUISpiffeGraphqlStorageNeighborStdlib')).toBe(true);
    expect(searchCatalog('@JainsFairnessIndex').components.some((c) => c.name === 'OpenUISpiffeGraphqlStorageNeighborStdlib')).toBe(true);
    expect(searchCatalog('AiRagCitationGroundingCard').components.some((c) => c.name === 'AiRagCitationGroundingCard')).toBe(true);
    expect(searchCatalog('MimeTypeInput').components.some((c) => c.name === 'MimeHashDigestCurrencyAndProFormParityControls')).toBe(true);
    expect(searchCatalog('ProFormHashDigest').components.some((c) => c.name === 'MimeHashDigestCurrencyAndProFormParityControls')).toBe(true);
    expect(searchCatalog('ProFormCurrencyCode').components.some((c) => c.name === 'MimeHashDigestCurrencyAndProFormParityControls')).toBe(true);
    expect(searchCatalog('BgpRouteHealthCard').components.some((c) => c.name === 'BgpWasmPiiReadreplicaWidgets')).toBe(true);
    expect(searchCatalog('ReadReplicaRoutingCard').components.some((c) => c.name === 'BgpWasmPiiReadreplicaWidgets')).toBe(true);
    expect(searchCatalog('@BgpSessionVerdict').components.some((c) => c.name === 'OpenUIBgpWasmPiiReadreplicaStdlib')).toBe(true);
    expect(searchCatalog('@MeanAbsoluteDeviation').components.some((c) => c.name === 'OpenUIBgpWasmPiiReadreplicaStdlib')).toBe(true);
    expect(searchCatalog('AiPromptInjectionFirewallCard').components.some((c) => c.name === 'AiPromptInjectionFirewallCard')).toBe(true);
    expect(searchCatalog('HostnameInput').components.some((c) => c.name === 'HostnameEnvVarJsonPathAndProFormParityControls')).toBe(true);
    expect(searchCatalog('EtcdRaftQuorumCard').components.some((c) => c.name === 'RaftVexRebalanceKvcacheWidgets')).toBe(true);
    expect(searchCatalog('GpuKvCacheEvictionCard').components.some((c) => c.name === 'RaftVexRebalanceKvcacheWidgets')).toBe(true);
    expect(searchCatalog('@RaftQuorumVerdict').components.some((c) => c.name === 'OpenUIRaftVexRebalanceKvcacheStdlib')).toBe(true);
    expect(searchCatalog('@WinsorizedMean').components.some((c) => c.name === 'OpenUIRaftVexRebalanceKvcacheStdlib')).toBe(true);
    expect(searchCatalog('AiSemanticCacheHitCard').components.some((c) => c.name === 'AiSemanticCacheHitCard')).toBe(true);
    expect(searchCatalog('MacAddressInput').components.some((c) => c.name === 'MacJwtLogQueryAndProFormParityControls')).toBe(true);
    expect(searchCatalog('EbpfProbeOverheadCard').components.some((c) => c.name === 'EbpfJwksClickhouseTemporalWidgets')).toBe(true);
    expect(searchCatalog('TemporalWorkflowDlqCard').components.some((c) => c.name === 'EbpfJwksClickhouseTemporalWidgets')).toBe(true);
    expect(searchCatalog('@EbpfOverheadVerdict').components.some((c) => c.name === 'OpenUIEbpfJwksClickhouseTemporalStdlib')).toBe(true);
    expect(searchCatalog('@RootMeanSquare').components.some((c) => c.name === 'OpenUIEbpfJwksClickhouseTemporalStdlib')).toBe(true);
    expect(searchCatalog('AiMcpServerTrustCard').components.some((c) => c.name === 'AiMcpServerTrustCard')).toBe(true);
    expect(searchCatalog('OciImageRefInput').components.some((c) => c.name === 'OciK8sSelectorSshKeyAndProFormParityControls')).toBe(true);
    expect(searchCatalog('CiliumNetworkPolicyDropCard').components.some((c) => c.name === 'CiliumPgbouncerOtelArgocdWidgets')).toBe(true);
    expect(searchCatalog('ArgocdGitopsDriftCard').components.some((c) => c.name === 'CiliumPgbouncerOtelArgocdWidgets')).toBe(true);
    expect(searchCatalog('@CniPolicyDropVerdict').components.some((c) => c.name === 'OpenUICiliumPgbouncerOtelArgocdStdlib')).toBe(true);
    expect(searchCatalog('@TrimeanValue').components.some((c) => c.name === 'OpenUICiliumPgbouncerOtelArgocdStdlib')).toBe(true);
    expect(searchCatalog('AiA2aAgentCardTrustCard').components.some((c) => c.name === 'AiA2aAgentCardTrustCard')).toBe(true);
    expect(searchCatalog('SpiffeIdInput').components.some((c) => c.name === 'SpiffePgUriIbanAndProFormParityControls')).toBe(true);
    expect(searchCatalog('VaultLeaseRenewalCard').components.some((c) => c.name === 'VaultValkeyCephKyvernoWidgets')).toBe(true);
    expect(searchCatalog('KyvernoAdmissionPolicyCard').components.some((c) => c.name === 'VaultValkeyCephKyvernoWidgets')).toBe(true);
    expect(searchCatalog('@VaultLeaseVerdict').components.some((c) => c.name === 'OpenUIVaultValkeyCephKyvernoStdlib')).toBe(true);
    expect(searchCatalog('@MedianAbsoluteDeviation').components.some((c) => c.name === 'OpenUIVaultValkeyCephKyvernoStdlib')).toBe(true);
    expect(searchCatalog('AiToolReplayDeterminismCard').components.some((c) => c.name === 'AiToolReplayDeterminismCard')).toBe(true);
    expect(searchCatalog('K8sResourceQuantityInput').components.some((c) => c.name === 'K8sQuantityS3UriDidAndProFormParityControls')).toBe(true);
    expect(searchCatalog('NatsJetstreamConsumerLagCard').components.some((c) => c.name === 'NatsIcebergRayTrivyWidgets')).toBe(true);
    expect(searchCatalog('TrivyImageVulnGateCard').components.some((c) => c.name === 'NatsIcebergRayTrivyWidgets')).toBe(true);
    expect(searchCatalog('@K8sQuantityBytes').components.some((c) => c.name === 'OpenUINatsIcebergRayTrivyStdlib')).toBe(true);
    expect(searchCatalog('@QuartileDispersionCoeff').components.some((c) => c.name === 'OpenUINatsIcebergRayTrivyStdlib')).toBe(true);
    expect(searchCatalog('AiContextWindowIntegrityCard').components.some((c) => c.name === 'AiContextWindowIntegrityCard')).toBe(true);
    expect(searchCatalog('CelPolicyExpressionInput').components.some((c) => c.name === 'CelKafkaPemAndProFormParityControls')).toBe(true);
    expect(searchCatalog('VllmSpeculativeDecodeCard').components.some((c) => c.name === 'VllmEnvoyCosignOpenfgaWidgets')).toBe(true);
    expect(searchCatalog('OpenfgaRebacTupleLagCard').components.some((c) => c.name === 'VllmEnvoyCosignOpenfgaWidgets')).toBe(true);
    expect(searchCatalog('@SpeculativeAcceptVerdict').components.some((c) => c.name === 'OpenUIVllmEnvoyCosignOpenfgaStdlib')).toBe(true);
    expect(searchCatalog('@TrimmedRangeValue').components.some((c) => c.name === 'OpenUIVllmEnvoyCosignOpenfgaStdlib')).toBe(true);
    expect(searchCatalog('AiStructuredOutputSchemaDriftCard').components.some((c) => c.name === 'AiStructuredOutputSchemaDriftCard')).toBe(true);
    expect(searchCatalog('GraphqlSelectionSetInput').components.some((c) => c.name === 'GraphqlRedisCspAndProFormParityControls')).toBe(true);
    expect(searchCatalog('MilvusHnswSegmentHealthCard').components.some((c) => c.name === 'MilvusFlinkLitellmFalcoWidgets')).toBe(true);
    expect(searchCatalog('FalcoRuntimeSyscallDriftCard').components.some((c) => c.name === 'MilvusFlinkLitellmFalcoWidgets')).toBe(true);
    expect(searchCatalog('@VectorSegmentBacklogVerdict').components.some((c) => c.name === 'OpenUIMilvusFlinkLitellmFalcoStdlib')).toBe(true);
    expect(searchCatalog('@InterdecileRangeValue').components.some((c) => c.name === 'OpenUIMilvusFlinkLitellmFalcoStdlib')).toBe(true);
    expect(searchCatalog('AiReasoningBudgetSpinCard').components.some((c) => c.name === 'AiReasoningBudgetSpinCard')).toBe(true);
    expect(searchCatalog('OtelTraceparentInput').components.some((c) => c.name === 'OtelCorsPromqlAndProFormParityControls')).toBe(true);
    expect(searchCatalog('QdrantPayloadIndexDriftCard').components.some((c) => c.name === 'QdrantSglangLinkerdTetragonWidgets')).toBe(true);
    expect(searchCatalog('TetragonKprobeEnforcementCard').components.some((c) => c.name === 'QdrantSglangLinkerdTetragonWidgets')).toBe(true);
    expect(searchCatalog('@QdrantPayloadDriftVerdict').components.some((c) => c.name === 'OpenUIQdrantSglangLinkerdTetragonStdlib')).toBe(true);
    expect(searchCatalog('@GastwirthLocationValue').components.some((c) => c.name === 'OpenUIQdrantSglangLinkerdTetragonStdlib')).toBe(true);
    expect(searchCatalog('AiMultiAgentConsensusGuardCard').components.some((c) => c.name === 'AiMultiAgentConsensusGuardCard')).toBe(true);
    expect(searchCatalog('CloudEventsEnvelopeInput').components.some((c) => c.name === 'CloudEventsJsonPatchSystemdAndProFormParityControls')).toBe(true);
    expect(searchCatalog('WeaviateShardReplicationLagCard').components.some((c) => c.name === 'WeaviateTritonKarpenterOpaWidgets')).toBe(true);
    expect(searchCatalog('OpaBundleDecisionLatencyCard').components.some((c) => c.name === 'WeaviateTritonKarpenterOpaWidgets')).toBe(true);
    expect(searchCatalog('@WeaviateShardQuorumVerdict').components.some((c) => c.name === 'OpenUIWeaviateTritonKarpenterOpaStdlib')).toBe(true);
    expect(searchCatalog('@MoorsOctileKurtosis').components.some((c) => c.name === 'OpenUIWeaviateTritonKarpenterOpaStdlib')).toBe(true);
    expect(searchCatalog('AiToolCallSandboxEgressCard').components.some((c) => c.name === 'AiToolCallSandboxEgressCard')).toBe(true);
    expect(searchCatalog('AsyncApiChannelSpecInput').components.some((c) => c.name === 'AsyncApiKyvernoPgBouncerAndProFormParityControls')).toBe(true);
    expect(searchCatalog('TypesenseShardMemoryDriftCard').components.some((c) => c.name === 'TypesenseBentoMlArgoRolloutsVaultWidgets')).toBe(true);
    expect(searchCatalog('VaultLeaseRenewalDriftCard').components.some((c) => c.name === 'TypesenseBentoMlArgoRolloutsVaultWidgets')).toBe(true);
    expect(searchCatalog('@TypesenseShardMemoryVerdict').components.some((c) => c.name === 'OpenUITypesenseBentoArgoVaultStdlib')).toBe(true);
    expect(searchCatalog('@MidhingeLocationValue').components.some((c) => c.name === 'OpenUITypesenseBentoArgoVaultStdlib')).toBe(true);
    expect(searchCatalog('AiMcpSamplingHumanApprovalCard').components.some((c) => c.name === 'AiMcpSamplingHumanApprovalCard')).toBe(true);
    expect(searchCatalog('OpenFeatureTargetingRuleInput').components.some((c) => c.name === 'OpenFeatureSystemdTimerNginxAndProFormParityControls')).toBe(true);
    expect(searchCatalog('MeilisearchIndexerTaskLagCard').components.some((c) => c.name === 'MeilisearchModalKedaStepcaWidgets')).toBe(true);
    expect(searchCatalog('StepcaAcmeRenewalDriftCard').components.some((c) => c.name === 'MeilisearchModalKedaStepcaWidgets')).toBe(true);
    expect(searchCatalog('@MeilisearchTaskLagVerdict').components.some((c) => c.name === 'OpenUIMeilisearchModalKedaStepcaStdlib')).toBe(true);
    expect(searchCatalog('@OctileSkewnessValue').components.some((c) => c.name === 'OpenUIMeilisearchModalKedaStepcaStdlib')).toBe(true);
    expect(searchCatalog('AiMcpRootUriBoundaryCard').components.some((c) => c.name === 'AiMcpRootUriBoundaryCard')).toBe(true);
    expect(searchCatalog('GatewayApiHttpRouteInput').components.some((c) => c.name === 'GatewayApiWireGuardOpenApiWebhookAndProFormParityControls')).toBe(true);
    expect(searchCatalog('DaprActorPlacementSkewCard').components.some((c) => c.name === 'DaprLancedbRedpandaCorednsWidgets')).toBe(true);
    expect(searchCatalog('CorednsUpstreamServfailCard').components.some((c) => c.name === 'DaprLancedbRedpandaCorednsWidgets')).toBe(true);
    expect(searchCatalog('@DaprActorSkewVerdict').components.some((c) => c.name === 'OpenUIDaprLancedbRedpandaCorednsStdlib')).toBe(true);
    expect(searchCatalog('@DecileTailRatioValue').components.some((c) => c.name === 'OpenUIDaprLancedbRedpandaCorednsStdlib')).toBe(true);
    expect(searchCatalog('AiMcpToolAnnotationTrustCard').components.some((c) => c.name === 'AiMcpToolAnnotationTrustCard')).toBe(true);
    expect(searchCatalog('OAuth2PkceClientGrantInput').components.some((c) => c.name === 'OAuth2PkceK8sPdbClickHouseAndProFormParityControls')).toBe(true);
    expect(searchCatalog('ClickhouseMergePartsBacklogCard').components.some((c) => c.name === 'ClickhouseVitessCockroachRayWidgets')).toBe(true);
    expect(searchCatalog('RayClusterAutoscalerPendingCard').components.some((c) => c.name === 'ClickhouseVitessCockroachRayWidgets')).toBe(true);
    expect(searchCatalog('@ClickhousePartsBacklogVerdict').components.some((c) => c.name === 'OpenUIClickhouseVitessCockroachRayStdlib')).toBe(true);
    expect(searchCatalog('@TrimmedMidhingeValue').components.some((c) => c.name === 'OpenUIClickhouseVitessCockroachRayStdlib')).toBe(true);
    expect(searchCatalog('AiMcpResourceSubscriptionFloodCard').components.some((c) => c.name === 'AiMcpResourceSubscriptionFloodCard')).toBe(true);
    expect(searchCatalog('WebAuthnPasskeyRelyingPartyInput').components.some((c) => c.name === 'WebAuthnK8sNetpolPostgresSlotAndProFormParityControls')).toBe(true);
    expect(searchCatalog('TikvRegionSplitHotspotCard').components.some((c) => c.name === 'TikvPulsarDragonflySlurmWidgets')).toBe(true);
    expect(searchCatalog('SlurmGpuPartitionPreemptionCard').components.some((c) => c.name === 'TikvPulsarDragonflySlurmWidgets')).toBe(true);
    expect(searchCatalog('@TikvRegionHotspotVerdict').components.some((c) => c.name === 'OpenUITikvPulsarDragonflySlurmStdlib')).toBe(true);
    expect(searchCatalog('@WinsorizedMidrangeValue').components.some((c) => c.name === 'OpenUITikvPulsarDragonflySlurmStdlib')).toBe(true);
    expect(searchCatalog('AiMcpElicitationFormPrivacyCard').components.some((c) => c.name === 'AiMcpElicitationFormPrivacyCard')).toBe(true);
    expect(searchCatalog('SigstoreCosignVerificationPolicyInput').components.some((c) => c.name === 'SigstoreEnvoyS3ObjectLockAndProFormParityControls')).toBe(true);
    expect(searchCatalog('CephPlacementGroupScrubCard').components.some((c) => c.name === 'CephPinotHarborOpenbaoWidgets')).toBe(true);
    expect(searchCatalog('OpenbaoPkiCertRotationCard').components.some((c) => c.name === 'CephPinotHarborOpenbaoWidgets')).toBe(true);
    expect(searchCatalog('@PinotRealtimeLagVerdict').components.some((c) => c.name === 'OpenUICephPinotHarborOpenbaoStdlib')).toBe(true);
    expect(searchCatalog('@TrimeanStatisticValue').components.some((c) => c.name === 'OpenUICephPinotHarborOpenbaoStdlib')).toBe(true);
    expect(searchCatalog('AiMcpPromptInjectionTemplateGuardCard').components.some((c) => c.name === 'AiMcpPromptInjectionTemplateGuardCard')).toBe(true);
  });
});
