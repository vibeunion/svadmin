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
  groupCopilotConversations,
  loadPersistedCopilotSessions,
  matchCopilotSessionShortcut,
  savePersistedCopilotSessions,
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
  type BubbleProps,
  type BubbleSlot,
  type BubbleSemanticResolver,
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
