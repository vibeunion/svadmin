export {
  DEFAULT_FENCE_SKELETON_MAP,
  extractStreamingFenceSkeletons,
  type PendingStreamingFence,
  type StreamingFenceExtractionResult,
  type StreamingFenceSkeletonOptions,
  type StreamingSkeletonKind,
} from './streaming-fence-skeletons.js';
export {
  createFallbackChatProvider,
  createQueuedChatController,
  type CreateQueuedChatControllerOptions,
  type PromoteQueuedOptions,
  type QueuedChatController,
  type QueuedChatPendingItem,
  type QueuedChatRequestHandle,
  type QueuedChatSnapshot,
  type QueuedChatStatus,
} from './chat-provider-queue.js';
export {
  isOpenUIFenceLanguage,
  parseLiveOpenUIFencePreview,
  type LiveOpenUIFenceSnapshot,
  type LiveOpenUINodeKind,
  type LiveOpenUIParamMeta,
  type LiveOpenUIStreamNode,
} from './live-openui-fence.js';
export {
  LIVE_OPENUI_RENDERER_GLOBAL_KEY,
  clearDefaultOpenUISurfaceRenderer,
  getDefaultOpenUISurfaceRenderer,
  registerDefaultOpenUISurfaceRenderer,
  type RegisteredLiveOpenUIRenderer,
} from './live-openui-registry.js';
export {
  dehydrateCopilotHistoryForModel,
  extractLatestOpenUIProgramFromMarkdown,
  mergeOpenUIDeltaInChat,
  resolveCumulativeOpenUIMarkdown,
  stripAssistantOpenUIStateEnvelope,
  wrapAssistantOpenUIStateEnvelope,
  type PersistedOpenUIEnvelopeState,
} from './openui-chat-loop.js';
export {
  applyComposerSuggestion,
  buildCopilotSuggestionItems,
  detectComposerTrigger,
  extractClipboardFiles,
  finalizeRunningThoughtNodes,
  foldChatPartIntoThoughtNodes,
  readMultimodalCopilotFiles,
  type ActiveComposerTrigger,
  type ComposerTriggerKind,
  type CopilotSuggestionItem,
  type FoldThoughtPartResult,
  type RichCopilotAttachment,
  type ThoughtStepClockMap,
} from './copilot-rich-ux.js';
export {
  DEFAULT_COPILOT_SKILLS,
  buildCopilotSessionStorageKey,
  computeVirtualizedTurnWindow,
  decoratePromptWithSkillAndSwitches,
  deriveCopilotSessionTitle,
  exportCopilotSession,
  groupCopilotConversations,
  loadPersistedCopilotSessions,
  matchCopilotSessionShortcut,
  renameCopilotSession,
  savePersistedCopilotSessions,
  togglePinCopilotSession,
  shouldStickCopilotThreadToBottom,
  type CopilotConversationGroup,
  type CopilotConversationSession,
  type CopilotSessionShortcutAction,
  type MatchCopilotSessionShortcutOptions,
  type CopilotSkillMode,
  type CopilotSwitchOption,
  type VirtualizedTurnWindowInput,
  type VirtualizedTurnWindowResult,
} from './copilot-conversations.js';
export {
  classifyStructuredToolOutput,
  extractToolNameFromThoughtNode,
  type StructuredToolCardShape,
  type ThoughtToolRendererProps,
  type ThoughtToolRendererRegistry,
} from './copilot-tool-cards.js';
export {
  expandInlineSlotTokens,
  extractInlineSlotChips,
  insertInlineSlotToken,
  isWebSpeechTtsSupported,
  speakWithWebSpeech,
  stopWebSpeech,
  updateInlineSlotTokenValue,
  type ExtractedInlineSlotChip,
} from './inline-prompt-slots.js';
export {
  default as CopilotTurnItem,
  type CopilotBranchedTurn,
  type CopilotFeedbackRating,
  type CopilotTurnAttachment,
  type CopilotTurnBranchVersion,
} from './components/CopilotTurnItem.svelte';
export { default as CopilotSuggestionMenu } from './components/CopilotSuggestionMenu.svelte';
export { default as CopilotConversationsDrawer } from './components/CopilotConversationsDrawer.svelte';
export { default as CopilotSkillBar } from './components/CopilotSkillBar.svelte';
export { default as ThoughtToolResultCard } from './components/ThoughtToolResultCard.svelte';
export {
  default as CopilotInlineSlotComposer,
  type CopilotInlineSlotComposerProps,
} from './components/CopilotInlineSlotComposer.svelte';
export {
  createStructuredSlotComposerController,
  formatSlotPromptResult,
  normalizeAdjacentTextSegments,
  parseTemplateToSlotSegments,
  type CopilotSpeechConfig,
  type FormattedSlotPromptResult,
  type StructuredCapsuleSegment,
  type StructuredComposerSlotKind,
  type StructuredSlotComposerController,
  type StructuredSlotSegment,
  type StructuredTextSegment,
} from './structured-slot-composer.js';
export {
  default as MermaidCanvas,
  type MermaidCanvasExportPayload,
  type MermaidCanvasProps,
} from './components/MermaidCanvas.svelte';
export {
  createMonotonicMermaidRenderGate,
  exportUnclippedMermaidSvg,
  isMermaidSourceComplete,
  renderLightweightMermaidSvg,
  type MermaidDiagramLayoutResult,
  type MonotonicRenderGate,
} from './mermaid-canvas-engine.js';
export {
  default as FileCard,
  type FileCardCategory,
  type FileCardProps,
} from './components/FileCard.svelte';
export {
  classifyFileCardExtension,
  formatFileCardBytes,
  type FileCardClassification,
} from './file-card-helpers.js';
export {
  StreamRequestTimeoutError,
  createDefaultSseTransformStream,
  createStreamRequest,
  resolveStreamTraceContext,
  type CreateStreamRequestOptions,
  type StreamRequestHandle,
  type StreamRequestTelemetryMetrics,
  type StreamRequestTimeoutPhase,
  type StreamSseFrame,
  type StreamTelemetryStatus,
} from './stream-request.js';
export {
  groupThoughtChainTopology,
  type StartThoughtStepMeta,
  type ThoughtChainTopologyStage,
} from './thought-chain.js';
export {
  default as CopilotReferenceDrawer,
  type CopilotReferenceItem,
} from './components/CopilotReferenceDrawer.svelte';
export {
  default as CopilotPromptPlaybook,
  type CopilotPromptGroup,
  type CopilotPromptPlaybookItem,
} from './components/CopilotPromptPlaybook.svelte';
export {
  createConversationVirtualWindow,
  estimateContextTokenBudget,
  estimateTextTokenCount,
  evaluateConversationScrollLock,
  type ContextTokenBudgetSnapshot,
  type ContextTokenBudgetStatus,
  type ConversationScrollLockInput,
  type ConversationScrollLockVerdict,
  type ConversationVirtualizerOptions,
  type EstimateContextTokenBudgetInput,
  type VirtualConversationItemSlice,
  type VirtualConversationWindowResult,
} from './conversation-virtual-budget.js';
export {
  createInitialStreamedSurfaceTurnState,
  reduceStreamedSurfaceTurn,
  type ArtifactLifecycleStatusPill,
  type StreamedSurfaceTurnState,
  type StreamedToolCallRecord,
  type StreamedToolTurnEvent,
  type StreamingToolTurnOptions,
} from './openui-tool-stream-state.js';
export {
  createGraphemeTypewriterController,
  createIncrementalHeadingMarkdownCache,
  escapeUntrustedMarkdownHtml,
  extractIncompleteMarkdownSkeletons,
  segmentGraphemeSafeUnits,
  splitMarkdownAtSafeAtxHeadings,
  type GraphemeTypewriterOptions,
  type IncompleteMarkdownSkeleton,
  type IncompleteMarkdownSkeletonKind,
  type IncrementalHeadingMarkdownOptions,
  type IncrementalHeadingMarkdownSnapshot,
  type MarkdownIncrementalSection,
} from './markdown-incremental-engine.js';
export {
  computePrependScrollAnchorCompensation,
  copyRichMessageToClipboard,
  resolveConversationScrollBehavior,
  type DualMimeCopyResult,
  type MessageActionSubItem,
  type MessageAudioPlaybackState,
  type MessageFeedbackValue,
  type PrependScrollAnchorInput,
  type PrependScrollAnchorResult,
  type ResolveScrollBehaviorInput,
} from './conversation-scroll-anchor.js';
export {
  createConversationBranchTree,
  forkTurnOnEdit,
  switchBranchSibling,
  selectBranchSibling,
  getActiveBranchTranscript,
  getBranchSiblingStatus,
  getChildTurnIds,
  type BranchTreeTurn,
  type BranchTreeSeedTurn,
  type ConversationBranchTree,
  type BranchSiblingStatus,
  type BranchSwitchDirection,
} from './bubble-branch-tree.js';
export {
  default as Bubble,
  type BubblePlacement,
  type BubbleProps,
  type BubbleSlot,
  type BubbleSemanticResolver,
  type BubbleTypingConfig,
  type BubbleVariant,
  type BubbleShape,
  type BubbleStreamingAnimation,
} from './components/Bubble.svelte';
export {
  default as BubbleSystem,
  type BubbleSystemProps,
  type BubbleSystemTone,
} from './components/BubbleSystem.svelte';
export {
  default as BubbleDivider,
  type BubbleDividerProps,
  type BubbleDividerKind,
} from './components/BubbleDivider.svelte';
export {
  stabilizeStreamingMathAndTables,
  hasPendingStreamingStabilization,
  type StreamingMarkdownStabilizeOptions,
} from './markdown-stream-stabilizer.js';
export {
  createSourcesAnchorController,
  resolveSourceKey,
  applyCitationBadgeActiveState,
  findCitationKeyFromEvent,
  type CitationSourceLike,
  type SourcesAnchorControllerOptions,
  type SourcesAnchorController,
} from './sources-anchor-sync.js';
export {
  default as ArtifactWorkspace,
  type WorkspaceArtifactKind,
  type WorkspaceArtifactTab,
  type WorkspaceArtifactVersion,
} from './components/ArtifactWorkspace.svelte';
export {
  extractStreamedArtifactsFromTurns,
  createCopilotBranchArtifactController,
  createCopilotBranchController,
  createCopilotTurnBranchController,
  type CopilotBranchGenerationRequest,
  type CopilotBranchForkOptions,
  type CopilotBranchForkResult,
  type CopilotBranchSwitchResult,
  type CopilotBranchArtifactControllerOptions,
  type CopilotBranchArtifactController,
} from './copilot-branch-artifact-controller.js';
export {
  detectVendorChunkFormat,
  createUnifiedVendorStreamParser,
  adaptVendorChatStream,
  createInferenceTelemetryTracker,
  type VendorProtocol,
  type NormalizedVendorUsage,
  type NormalizedVendorEventType,
  type NormalizedVendorStreamEvent,
  type UnifiedVendorStreamParser,
  type AdaptVendorChatStreamOptions,
  type InferencePricingEntry,
  type InferencePricingConfig,
  type TurnInferenceTelemetry,
  type InferenceTelemetryTrackerOptions,
  type InferenceTelemetryTracker,
} from './chat-vendor-adapters.js';
export { default as InferenceMetricsBar } from './components/InferenceMetricsBar.svelte';

// Horizon-15 Lane 3: global AIProvider, headless chat SDK, 4-slot Sender & drop zone.
export {
  AI_PROVIDER_MESSAGES,
  mergeAIProviderMessages,
  resolveAISemanticContext,
  isModKeySubmit,
  setAIProviderContext,
  useAIProviderContext,
  useAIProviderMessages,
  type AIComponentName,
  type AIProviderLocale,
  type AIProviderDirection,
  type AIShortcutSubmitMode,
  type AISemanticSlotMap,
  type AIProviderShortcuts,
  type AIProviderMessagePack,
  type AIProviderMessagesOverride,
  type AIProviderContextValue,
  type AIProviderSenderMessages,
  type AIProviderConversationsMessages,
  type AIProviderThoughtChainMessages,
  type AIProviderBubbleMessages,
  type AIProviderSourcesMessages,
  type AIProviderDropZoneMessages,
  type AIProviderTelemetry,
  type AIProviderCopyEvent,
  type AIProviderFeedbackEvent,
  type AIProviderBranchChangeEvent,
  type AIProviderSourceClickEvent,
  type AIProviderThinkToggleEvent,
} from './ai-provider-context.js';
export { default as AIProvider } from './components/AIProvider.svelte';
export {
  default as Sender,
  type SenderSemanticSlot,
  type SenderSkillTag,
  type SenderSlotConfigItem,
  type SenderSlotSelectOption,
  type SenderSpeechConfig,
} from './components/Sender.svelte';
export { default as SenderSwitch } from './components/SenderSwitch.svelte';
export { default as AttachmentsDropZone } from './components/AttachmentsDropZone.svelte';
export { default as ThinkBlock } from './components/ThinkBlock.svelte';
export {
  default as Welcome,
  type WelcomeProps,
  type WelcomeSemanticSlot,
  type WelcomeVariant,
} from './components/Welcome.svelte';
export {
  default as Prompts,
  type PromptsItem,
  type PromptsProps,
  type PromptsSemanticSlot,
} from './components/Prompts.svelte';
export {
  createAINotification,
  type AINotificationConstructorLike,
  type AINotificationController,
  type AINotificationHandle,
  type AINotificationInstanceLike,
  type AINotificationOpenOptions,
  type AINotificationPermission,
  type CreateAINotificationOptions,
} from './ai-notification.js';
export {
  splitStreamingThinkSegments,
  type StreamingThinkSegment,
} from './think-stream-parser.js';
export {
  resolveAIProviderDefaults,
  resolveAIProviderLocaleTag,
  type AIProviderDefaultOverrides,
  type ResolvedAIProviderDefaults,
} from './components/copilot-provider-defaults.js';
export {
  createAIChatStore,
  createAIConversationsStore,
  type AIChatStreamInput,
  type AIChatRawStream,
  type AIChatStreamFactory,
  type AIChatStreamSource,
  type AIChatFetchTransport,
  type CreateAIChatStoreOptions,
  type AIChatStore,
  type CreateAIConversationsStoreOptions,
  type AIConversationsStore,
} from './ai-chat-sdk.svelte.js';

// Horizon-18 Lane 3: pure-Tailwind declarative BubbleList, Suggestion, FeedbackActions & AIFileTree.
export {
  default as BubbleList,
  type BubbleListItem,
  type BubbleListProps,
  type BubbleListRole,
  type BubbleListRoleDefaults,
  type BubbleListRolesConfig,
  type BubbleListSemanticSlot,
} from './components/BubbleList.svelte';
export {
  default as Suggestion,
  type SuggestionChildContext,
  type SuggestionEntry,
  type SuggestionItemsSource,
  type SuggestionProps,
  type SuggestionSemanticSlot,
} from './components/Suggestion.svelte';
export {
  default as FeedbackActions,
  type FeedbackActionExtraItem,
  type FeedbackActionsProps,
  type FeedbackActionsSemanticSlot,
  type FeedbackRatingValue,
} from './components/FeedbackActions.svelte';
export {
  default as AIFileTree,
  buildAIFileTreeFromPaths,
  type AIFileChangeStatus,
  type AIFileTreeNode,
  type AIFileTreeProps,
  type AIFileTreeSemanticSlot,
} from './components/AIFileTree.svelte';

// Horizon-19 Lane 3: pure-Tailwind Attachments strip & human-in-the-loop ConfirmationCard.
export {
  default as Attachments,
  type AttachmentEntry,
  type AttachmentUploadStatus,
  type AttachmentsEmptyPlaceholder,
  type AttachmentsOverflow,
  type AttachmentsProps,
  type AttachmentsSemanticSlot,
} from './components/Attachments.svelte';
export {
  default as ConfirmationCard,
  type ConfirmationCardProps,
  type ConfirmationCardSemanticSlot,
  type ConfirmationDecisionPayload,
  type ConfirmationRiskLevel,
  type ConfirmationStatus,
} from './components/ConfirmationCard.svelte';

// Horizon-20 Lane 3: pure-Tailwind multi-step Agent ExecutionPlanCard.
export {
  default as ExecutionPlanCard,
  computeExecutionPlanProgress,
  type ExecutionPlanCardProps,
  type ExecutionPlanProgress,
  type ExecutionPlanSemanticSlot,
  type ExecutionPlanStep,
  type ExecutionPlanStepStatus,
} from './components/ExecutionPlanCard.svelte';

// Horizon-21 Lane 3: pure-Tailwind MCP & function ToolCallCard.
export {
  default as ToolCallCard,
  formatToolCallPayload,
  type ToolCallCardProps,
  type ToolCallSemanticSlot,
  type ToolCallStatus,
} from './components/ToolCallCard.svelte';

// Horizon-22 Lane 3: pure-Tailwind ContextBudgetBar.
export {
  default as ContextBudgetBar,
  formatCompactTokenCount,
  type ContextBudgetBarProps,
  type ContextBudgetSegment,
  type ContextBudgetSemanticSlot,
} from './components/ContextBudgetBar.svelte';

// Horizon-23 Lane 3: pure-Tailwind parallel SubagentTaskCard.
export {
  default as SubagentTaskCard,
  computeSubagentGroupSummary,
  type SubagentGroupSummary,
  type SubagentTaskCardProps,
  type SubagentTaskItem,
  type SubagentTaskSemanticSlot,
  type SubagentTaskStatus,
} from './components/SubagentTaskCard.svelte';

// Horizon-24 Lane 3: pure-Tailwind McpServerStatusCard.
export {
  default as McpServerStatusCard,
  computeMcpFleetSummary,
  type McpFleetSummary,
  type McpServerConnectionStatus,
  type McpServerEntry,
  type McpServerSemanticSlot,
  type McpServerStatusCardProps,
  type McpServerTransportKind,
} from './components/McpServerStatusCard.svelte';

// Horizon-25 Lane 3: pure-Tailwind GuardrailPolicyCard.
export {
  default as GuardrailPolicyCard,
  computeGuardrailVerdictSummary,
  type GuardrailInspectionStage,
  type GuardrailPolicyCardProps,
  type GuardrailPolicyCategory,
  type GuardrailPolicyRuleEntry,
  type GuardrailRuleVerdict,
  type GuardrailSemanticSlot,
  type GuardrailVerdictSummary,
} from './components/GuardrailPolicyCard.svelte';

// Horizon-26 Lane 3: pure-Tailwind RetrievalProvenanceCard.
export {
  default as RetrievalProvenanceCard,
  computeRetrievalProvenanceSummary,
  type RetrievalChunkEntry,
  type RetrievalGroundingStatus,
  type RetrievalProvenanceCardProps,
  type RetrievalProvenanceSemanticSlot,
  type RetrievalProvenanceSummary,
  type RetrievalStrategyKind,
} from './components/RetrievalProvenanceCard.svelte';

// Horizon-27 Lane 3: pure-Tailwind EvalScorecard.
export {
  default as EvalScorecard,
  computeEvalScorecardSummary,
  resolveEvalDimensionVerdict,
  type EvalDimensionEntry,
  type EvalFailureCaseEntry,
  type EvalRubricCategory,
  type EvalScorecardProps,
  type EvalScorecardSemanticSlot,
  type EvalScorecardSummary,
  type EvalVerdictStatus,
} from './components/EvalScorecard.svelte';

// Horizon-28 Lane 3: pure-Tailwind MemoryContextCard.
export {
  default as MemoryContextCard,
  computeMemoryContextSummary,
  type MemoryContextCardProps,
  type MemoryContextSemanticSlot,
  type MemoryContextSummary,
  type MemoryEntryItem,
  type MemoryLifecycleState,
  type MemoryScopeKind,
} from './components/MemoryContextCard.svelte';

// Horizon-29 Lane 3: pure-Tailwind PromptVariableFormCard.
export {
  default as PromptVariableFormCard,
  computePromptVariableSummary,
  extractPromptTemplateVariables,
  interpolatePromptTemplate,
  mergePromptVariableSchemas,
  type PromptVariableFormCardProps,
  type PromptVariableInputKind,
  type PromptVariablePreset,
  type PromptVariableSchemaItem,
  type PromptVariableSemanticSlot,
  type PromptVariableSummary,
} from './components/PromptVariableFormCard.svelte';

// Horizon-30 Lane 3: pure-Tailwind CitationVerificationCard.
export {
  default as CitationVerificationCard,
  computeCitationVerificationSummary,
  type CitationClaimEntry,
  type CitationClaimVerdict,
  type CitationVerificationCardProps,
  type CitationVerificationSemanticSlot,
  type CitationVerificationSummary,
} from './components/CitationVerificationCard.svelte';

// Horizon-31 Lane 3: pure-Tailwind ToolApprovalBatchCard.
export {
  default as ToolApprovalBatchCard,
  computeToolApprovalBatchSummary,
  type ToolApprovalBatchCardProps,
  type ToolApprovalBatchDecision,
  type ToolApprovalBatchItem,
  type ToolApprovalBatchSemanticSlot,
  type ToolApprovalBatchSummary,
  type ToolApprovalRiskLevel,
} from './components/ToolApprovalBatchCard.svelte';

// Horizon-32 Lane 3: pure-Tailwind ModelRoutingCard.
export {
  default as ModelRoutingCard,
  computeModelRoutingSummary,
  type ModelCandidateStatus,
  type ModelRouteCandidate,
  type ModelRoutingCardProps,
  type ModelRoutingSemanticSlot,
  type ModelRoutingStrategy,
  type ModelRoutingSummary,
} from './components/ModelRoutingCard.svelte';

// Horizon-33 Lane 3: pure-Tailwind AgentSandboxExecutionCard.
export {
  default as AgentSandboxExecutionCard,
  computeSandboxExecutionSummary,
  type AgentSandboxExecutionCardProps,
  type SandboxExecutionSemanticSlot,
  type SandboxExecutionStatus,
  type SandboxExecutionSummary,
  type SandboxExecutionSummaryInput,
  type SandboxFailureReason,
  type SandboxFilesystemPolicyKind,
  type SandboxNetworkPolicyKind,
  type SandboxRuntimeIsolationKind,
} from './components/AgentSandboxExecutionCard.svelte';

// Horizon-34 Lane 3: pure-Tailwind ContextCacheMetricsCard.
export {
  default as ContextCacheMetricsCard,
  computeContextCacheSummary,
  type ContextCacheMetricsCardProps,
  type ContextCacheSegmentEntry,
  type ContextCacheSegmentState,
  type ContextCacheSemanticSlot,
  type ContextCacheStrategyMode,
  type ContextCacheSummary,
  type ContextCacheSummaryInput,
} from './components/ContextCacheMetricsCard.svelte';

// Horizon-35 Lane 3: pure-Tailwind StructuredOutputValidatorCard.
export {
  default as StructuredOutputValidatorCard,
  computeStructuredOutputSummary,
  type StructuredOutputIssueSeverity,
  type StructuredOutputSchemaFormat,
  type StructuredOutputSemanticSlot,
  type StructuredOutputSummary,
  type StructuredOutputSummaryInput,
  type StructuredOutputValidationIssue,
  type StructuredOutputValidationStatus,
  type StructuredOutputValidatorCardProps,
} from './components/StructuredOutputValidatorCard.svelte';

// Horizon-36 Lane 3: pure-Tailwind VoiceSessionTelemetryCard.
export {
  default as VoiceSessionTelemetryCard,
  computeVoiceSessionSummary,
  type VoiceNetworkQuality,
  type VoiceSessionSemanticSlot,
  type VoiceSessionState,
  type VoiceSessionSummary,
  type VoiceSessionSummaryInput,
  type VoiceSessionTelemetryCardProps,
  type VoiceSessionTransportKind,
  type VoiceTurnLatencyEntry,
} from './components/VoiceSessionTelemetryCard.svelte';

// Horizon-37 Lane 3: pure-Tailwind BrowserComputerUseCard.
export {
  default as BrowserComputerUseCard,
  computeComputerUseSummary,
  type BrowserComputerUseCardProps,
  type ComputerUseActionKind,
  type ComputerUseActionStep,
  type ComputerUseEngineKind,
  type ComputerUseSemanticSlot,
  type ComputerUseSessionStatus,
  type ComputerUseSummary,
  type ComputerUseSummaryInput,
} from './components/BrowserComputerUseCard.svelte';

// Horizon-38 Lane 3: pure-Tailwind AgentHandoffCard & KnowledgeIngestionCard.
export {
  default as AgentHandoffCard,
  computeAgentHandoffCardSummary,
  type AgentHandoffCardProps,
  type AgentHandoffHop,
  type AgentHandoffProtocol,
  type AgentHandoffSemanticSlot,
  type AgentHandoffState,
  type AgentHandoffSummary,
  type AgentHandoffSummaryInput,
} from './components/AgentHandoffCard.svelte';
export {
  default as KnowledgeIngestionCard,
  computeKnowledgeIngestionSummary,
  type KnowledgeDocumentEntry,
  type KnowledgeDocumentStage,
  type KnowledgeIngestionCardProps,
  type KnowledgeIngestionSemanticSlot,
  type KnowledgeIngestionStatus,
  type KnowledgeIngestionSummary,
  type KnowledgeIngestionSummaryInput,
  type KnowledgePipelineKind,
} from './components/KnowledgeIngestionCard.svelte';

// Horizon-39 Lane 3: pure-Tailwind BatchInferenceJobCard.
export {
  default as BatchInferenceJobCard,
  computeBatchInferenceSummary,
  type BatchInferenceJobCardProps,
  type BatchInferenceProvider,
  type BatchInferenceSemanticSlot,
  type BatchInferenceSlaWindow,
  type BatchInferenceStatus,
  type BatchInferenceSummary,
  type BatchInferenceSummaryInput,
  type BatchShardEntry,
  type BatchShardState,
} from './components/BatchInferenceJobCard.svelte';

// Horizon-40 Lane 3: pure-Tailwind FineTuningJobCard.
export {
  default as FineTuningJobCard,
  computeFineTuningJobSummary,
  type FineTuningCheckpointEntry,
  type FineTuningJobCardProps,
  type FineTuningJobSummary,
  type FineTuningMethod,
  type FineTuningSemanticSlot,
  type FineTuningStatus,
  type FineTuningSummaryInput,
} from './components/FineTuningJobCard.svelte';

// Horizon-41 Lane 3: pure-Tailwind PolicyComplianceScorecard.
export {
  default as PolicyComplianceScorecard,
  computePolicyComplianceSummary,
  type PolicyComplianceControlItem,
  type PolicyComplianceFramework,
  type PolicyComplianceScorecardProps,
  type PolicyComplianceSemanticSlot,
  type PolicyComplianceSummary,
  type PolicyComplianceSummaryInput,
  type PolicyComplianceVerdict,
  type PolicyControlStatus,
} from './components/PolicyComplianceScorecard.svelte';

// Horizon-42 Lane 3: pure-Tailwind RedTeamCampaignCard.
export {
  default as RedTeamCampaignCard,
  computeRedTeamCampaignSummary,
  type RedTeamAttackSuite,
  type RedTeamCampaignCardProps,
  type RedTeamCampaignPosture,
  type RedTeamCampaignSummary,
  type RedTeamCampaignSummaryInput,
  type RedTeamProbeOutcome,
  type RedTeamProbeSeverity,
  type RedTeamProbeVectorItem,
  type RedTeamSemanticSlot,
} from './components/RedTeamCampaignCard.svelte';

// Horizon-43 Lane 3: pure-Tailwind DlpRedactionAuditCard.
export {
  default as DlpRedactionAuditCard,
  computeDlpRedactionSummary,
  type DlpPolicyProfile,
  type DlpRedactionAuditCardProps,
  type DlpRedactionSemanticSlot,
  type DlpRedactionSpanItem,
  type DlpRedactionSummary,
  type DlpRedactionSummaryInput,
  type DlpSpanAction,
  type DlpTurnPosture,
} from './components/DlpRedactionAuditCard.svelte';
