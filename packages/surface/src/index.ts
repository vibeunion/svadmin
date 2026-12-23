export { SURFACE_LIMITS, SURFACE_SCHEMA_VERSION } from './types.js';
export type {
  JsonObject,
  JsonPrimitive,
  JsonValue,
  ResourceListDataSource,
  ResourceListSource,
  ResourceOneDataSource,
  ResourceOneSource,
  SurfaceBinding,
  SurfaceCatalog,
  SurfaceCatalogDataKind,
  SurfaceDataError,
  SurfaceDataProvider,
  SurfaceDataSource,
  SurfaceFilter,
  SurfaceGridLayout,
  SurfaceGridSpan,
  SurfacePolicy,
  SurfaceResourceMutationOperation,
  SurfaceResourceMutationRule,
  SurfaceResourceMutationsPolicy,
  SurfaceResourcePolicy,
  SurfaceSort,
  SurfaceSpec,
  SurfaceValidationCode,
  SurfaceValidationIssue,
  SurfaceValidationResult,
  SurfaceVisibilityCondition,
  SurfaceVisibilityOperator,
  SurfaceWidget,
  SurfaceWidgetDataState,
  SurfaceWidgetDefinition,
} from './types.js';
export { validateSurfaceSpec } from './validation.js';
export { executeSurfaceMutation } from './mutations.js';
export type {
  ExecuteSurfaceMutationOptions,
  SurfaceMutationApprovalDecision,
  SurfaceMutationApprovalRequest,
  SurfaceMutationBinding,
  SurfaceMutationErrorCode,
  SurfaceMutationResult,
} from './mutations.js';
export { extractPartialStreamingWidget } from './streaming-partial.js';
export type { PartialStreamingWidgetSnapshot } from './streaming-partial.js';
export { SURFACE_INTERACTION_MAX_CHARACTERS, projectInteractionRecord, projectInteractionValues } from './interactions.js';
export type { SurfaceInteraction, SurfaceInteractionEvent } from './interactions.js';
export type { SurfaceMessages } from './localization.js';
export {
  SURFACE_AGENT_SCHEMA_VERSION,
  buildSurfaceAgentPrompt,
  buildSurfaceAgentMessages,
  parseSurfaceAgentProposal,
  parseSurfaceAgentResponse,
  createSurfaceAgentStream,
} from './agent.js';
export {
  SURFACE_AGENT_FENCE_TAG,
  splitSurfaceAgentText,
} from './agent-text.js';
export type {
  SurfaceAgentTextSegment,
  SurfaceAgentTextOptions,
} from './agent-text.js';
export type {
  SurfaceAgentMessageOptions,
  SurfaceAgentPresentation,
} from './agent.js';
export type {
  SurfaceAgentProposal,
  SurfaceAgentProposalV2,
  SurfaceAgentCannotFulfill,
  SurfaceAgentResponse,
  SurfaceAgentResponseResult,
  SurfaceAgentMessage,
  SurfaceAgentStream,
  SurfaceAgentValidationResult,
} from './agent.js';
export {
  SURFACE_AGENT_LIMITS,
  SURFACE_AGENT_RESPONSE_SCHEMA_VERSION,
  SURFACE_CATALOG_SCHEMA_VERSION,
  createSurfaceCatalogManifest,
  createSurfaceAgentResponseSchema,
  selectSurfaceCatalog,
} from './agent-contract.js';
export type { SurfaceCatalogManifest } from './agent-contract.js';
export {
  SURFACE_EDIT_SCHEMA_VERSION,
  SURFACE_EDIT_LIMITS,
  createSurfaceRevision,
  applySurfaceEditProposal,
  createSurfaceEditSchema,
  buildSurfaceEditMessages,
} from './edits.js';
export type {
  SurfaceEditOperation,
  SurfaceEditProposal,
  SurfaceEditIssue,
  SurfaceRevision,
  SurfaceRevisionResult,
} from './edits.js';
export { svarGridPropsSchema, svarGridDefinition } from './svar-schema.js';
export type { SvarGridProps } from './svar-schema.js';
export {
  jsonRenderSurfaceRootPropsSchema,
  jsonRenderUiElementSchema,
  jsonRenderSpecSchema,
  jsonRenderSpecToSurfaceSpec,
  surfaceSpecToJsonRenderSpec,
} from './json-render.js';
export type {
  JsonRenderSurfaceElement,
  JsonRenderSurfaceSpec,
  JsonRenderSurfaceResult,
} from './json-render.js';
export {
  SURFACE_DSL_VERSION,
  SURFACE_DSL_FENCE_TAG,
  SURFACE_DSL_LIMITS,
  SurfaceDslError,
  buildSurfaceDslCallMap,
  createSurfaceDslStream,
  parseSurfaceDsl,
  formatSurfaceDsl,
  buildSurfaceDslMessages,
  splitSurfaceDslText,
} from './dsl.js';
export type {
  CreateSurfaceDslStreamOptions,
  SurfaceDslErrorCode,
  SurfaceDslMessageOptions,
  SurfaceDslStream,
  SurfaceDslStreamStepResult,
  SurfaceDslTextSegment,
  SurfacePendingWidget,
} from './dsl.js';
export { repairSurfaceProposal } from './repair.js';
export type {
  SurfaceRepairAction,
  SurfaceRepairCode,
  SurfaceRepairResult,
} from './repair.js';
export {
  coerceSurfaceParamValue,
  validateSurfaceParamBindings,
  evaluateSurfaceVisibility,
  isSurfaceWidgetVisible,
  resolveParameterizedSurfaceSpec,
  resolveSurfaceInteractionParamPatch,
  createSurfaceParamController,
} from './reactive-params.js';
export type {
  SurfaceParamKind,
  SurfaceParamDefinition,
  SurfaceParamFilterOperator,
  SurfaceParamFilterBinding,
  SurfaceParamSortBinding,
  SurfaceParamPageSizeBinding,
  SurfaceParamActionBinding,
  SurfaceWidgetVisibilityBinding,
  SurfaceParamBindingsSpec,
  SurfaceParamValues,
  CreateSurfaceParamControllerOptions,
  SurfaceParamController,
} from './reactive-params.js';
export {
  repairSurfaceDslLine,
  repairSurfaceDsl,
  createResilientSurfaceDslStream,
  parseSurfaceDslResilient,
  applySurfaceDslPatch,
} from './dsl-resilience.js';
export type {
  SurfaceDroppedWidget,
  SurfaceDslRepairRecord,
  ResilientSurfaceDslOptions,
  ResilientSurfaceDslResult,
} from './dsl-resilience.js';
export {
  sliceSurfaceContractForIntent,
  buildCompactSurfaceDslMessages,
} from './catalog-slice.js';
export type {
  SliceSurfaceContractOptions,
  SlicedSurfaceContract,
  CompactSurfaceDslPromptOptions,
} from './catalog-slice.js';
export {
  formatWidgetMentionToken,
  extractWidgetMentions,
  buildSurgicalWidgetContext,
  applySurfaceSurgicalPatch,
  createSurfaceCheckpointTimeline,
} from './surgical-patch.js';
export type {
  SurfaceWidgetInspectPayload,
  ExtractedWidgetMentions,
  SurgicalWidgetContextPacket,
  SurfaceSurgicalWidgetPatch,
  SurfaceSurgicalPatchResult,
  SurfaceCheckpointEntry,
} from './surgical-patch.js';
export {
  parseOpenUIExpressionAst,
  tryParseOpenUIExpressionAst,
  evaluateOpenUIExpressionAst,
  evaluateOpenUICompoundCondition,
  evaluateCompoundVisibilityCondition,
  isTruthyOpenUIExpressionValue,
  collectOpenUIExpressionParamNames,
  collectOpenUIExpressionCallNames,
  compileCompoundCondition,
  setOpenUIExpressionComputedDelegate,
  isOpenUIExpressionLikeString,
  isOpenUIExpressionActionTag,
  type OpenUIExpressionAst,
  type OpenUIExpressionEvalContext,
  type OpenUIComputedDelegate,
  type OpenUICompiledConditionPair,
} from './openui-bool-ast.js';
export {
  normalizeArbitraryRootOpenUIProgram,
  parseOpenUIArbitraryProgram,
  expandOpenUIEachWidgetSubtrees,
  expandOpenUIEachStatementMap,
  hoistOpenUIEachStatements,
  type NormalizeArbitraryRootOptions,
  type ParseOpenUIArbitraryProgramOptions,
  type SurfaceWidgetSpec,
  type ExpandedOpenUIEachStatementMapResult,
  type HoistedOpenUIEachProgram,
} from './openui-arbitrary-root.js';
export {
  serializeOpenUILiveContext,
  hydrateOpenUILiveContext,
  buildToAssistantActionPayload,
  type OpenUILiveContext,
  type OpenUILiveContextInput,
  type OpenUIToAssistantPayload,
  type BuildToAssistantActionPayloadInput,
} from './openui-context-hydration.js';
export {
  validateOpenUIFieldRules,
  validateOpenUIFormValues,
  type OpenUIFieldValidationRules,
  type OpenUIFieldRuleValidationResult,
  type OpenUIFormValuesValidationResult,
  type OpenUIFormRule,
  type OpenUICustomRule,
  type OpenUICustomRuleDescriptor,
  type OpenUICustomRuleFn,
} from './openui-form-runtime.js';
export {
  handleOpenUIChannelActionCallback,
  type OpenUIChannelPlatform,
  type OpenUIChannelSessionState,
  type OpenUIChannelActionCallbackEvent,
  type HandleOpenUIChannelActionCallbackOptions,
  type OpenUIChannelActionCallbackResult,
} from './openui-channel-callbacks.js';
export {
  compileOpenUIToEmailHtml,
  type OpenUIEmailAction,
  type OpenUIEmailCompileOptions,
  type CompiledOpenUIEmail,
} from './openui-email-compiler.js';
export {
  compileOpenUIToA2UIMessages,
  parseA2UIMessagesToOpenUI,
  translateA2UIUserActionToOpenUI,
  buildA2UIParamDataModel,
  type A2UIV1Message,
  type A2UIV1MessageType,
  type A2UIV1Component,
  type CompileOpenUIA2UIOptions,
  type ParseA2UIOpenUIOptions,
  type TranslatedA2UIUserAction,
} from './openui-a2ui-bridge.js';
export {
  extendSurfaceCatalog,
  extendSurfaceCatalog as extendSurfaceDefinitions,
  type ExtendSurfaceCatalogOptions,
  type ExtendedSurfaceCatalog,
  type OpenUIExtendedActionSpec,
  type OpenUIExtendedFunctionDescriptor,
} from './openui-v1-envelope.js';
export {
  spliceExpandedEachContainerWidgetIds,
} from './openui-container-refs.js';
export {
  formatSurfaceSpecToOpenUIProgram,
  projectOpenUIToDingTalkCard,
  projectOpenUIToWeComCard,
  type DingTalkInteractiveCardPayload,
  type WeComMarkdownCardPayload,
} from './openui-rich-media-channels.js';
export {
  DESKTOP_ONLY_SURFACE_WIDGET_TYPES,
  OPENUI_CHAT_CATALOG_VERSION,
  createOpenUIChatSurfaceCatalog,
  openuiChatSurfaceCatalog,
  openuiChatSurfaceDefinitions,
  type CreateOpenUIChatCatalogOptions,
} from './openui-chat-catalog.js';
export {
  generateOpenUIAgentGuide,
  type OpenUIAgentGuideDocument,
  type OpenUIAgentGuideOptions,
} from './openui-agent-guide.js';
export {
  createOpenUITelemetryReporter,
  type OpenUITelemetryEventKind,
  type OpenUITelemetryPrimitive,
  type OpenUITelemetryReportEvent,
  type OpenUITelemetryReporter,
  type OpenUITelemetryReporterOptions,
  type OpenUITelemetryReporterStats,
} from './openui-telemetry-reporter.js';
export {
  extractOpenUIToolResult,
  formatOpenUIToolSpecsMarkdown,
  isOpenUIMcpClient,
  type OpenUIMcpCallToolParams,
  type OpenUIMcpClientLike,
  type OpenUIToolSpec,
} from './openui-mcp-tools.js';
export {
  setSurfaceQueryStateContext,
  useSurfaceQueryState,
  type SurfaceQueryStateContextValue,
} from './openui-query-context.js';
