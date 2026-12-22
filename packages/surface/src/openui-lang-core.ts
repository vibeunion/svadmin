/**
 * Zero-UI, Framework-Agnostic OpenUI Language Core (`@svadmin/surface/lang-core` — Horizon-11 `h11-2`).
 *
 * Isolates the incremental O(Δ) cursor lexer, streaming AST parser, deduplicated `### Types` prompt
 * compiler, 2-stage intent catalog router, and multi-turn statement merger so Node/Edge/Worker
 * backends and lightweight clients can parse & compile OpenUI Lang without pulling Svelte components,
 * benchmark suites, DevTools, or IM channel adapters.
 */

export { SurfaceOpenUIError, OPENUI_LIMITS } from './workflows/openui-guard.js';
export {
  createIncrementalOpenUIDeltaLexer,
  hasIncompleteTrailingParamToken,
  maskIncompleteTrailingParamToken,
  schemaAllowsNull,
  type IncrementalOpenUIDeltaLexer,
  type OpenUIDeltaLexerSnapshot,
  type OpenUIStatementSpan,
} from './openui-delta-lexer.js';
export {
  buildCompactSurfaceOpenUIMessages,
  createCompactOpenUISignatureManifest,
  createOpenUIActionInvocation,
  parseReactiveOpenUISurface,
  validateOpenUIActionSlot,
  type CompactWidgetPositionalArg,
  type CompactWidgetSignature,
  type OpenUIActionInvocation,
  type OpenUIActionSlotContract,
  type OpenUIActionTag,
  type OpenUIActionValidationResult,
  type ReactiveOpenUISurfaceResult,
} from './openui-compact.js';
export {
  compileBidirectionalControlMacro,
  createIncrementalOpenUISurfaceStream,
  packageOpenUIAssistantContext,
  parseOpenUIStatement,
  parseStreamingOpenUISurface,
  splitBalancedOpenUIStatements,
  type IncrementalOpenUISurfaceStream,
  type PackagedAssistantActionPayload,
  type StreamingOpenUIOptions,
  type StreamingOpenUISurfaceSnapshot,
} from './openui-streaming.js';
export {
  OPENUI_CANONICAL_ERROR_CODES,
  compileDeduplicatedOpenUISystemPrompt,
  createOpenUIDiagnostic,
  detectOpenUIQueryCycles,
  filterStreamingOpenUIDiagnostics,
  type BuildDeduplicatedOpenUIPromptOptions,
  type DeduplicatedPromptTypesResult,
  type OpenUICanonicalDiagnostic,
  type OpenUICanonicalErrorCode,
} from './openui-prompt-types.js';
export {
  DEFAULT_OPENUI_COMPONENT_GROUPS,
  generateGroupedOpenUISystemPrompt,
  routeSurfaceCatalogByIntent,
  type GroupedOpenUISystemPromptOptions,
  type GroupedOpenUISystemPromptResult,
  type OpenUIComponentGroupSpec,
  type RouteSurfaceCatalogOptions,
  type RoutedSurfaceCatalogResult,
} from './openui-catalog-router.js';
export {
  buildOpenUIMessageEnvelope,
  executeOpenUIClientRunAction,
  isSurfaceFieldValueEmpty,
  mergeOpenUIStatements,
  normalizeSurfaceStateForSerialization,
  parseOpenUIMessageEnvelope,
  stripOpenUIHistoryForModel,
  type ExecutedClientRunAction,
  type MergeOpenUIStatementsOptions,
  type MergedOpenUIProgramResult,
  type ModelHistoryTurn,
  type OpenUIMessageStateEnvelope,
  type OpenUIToolExecutionContext,
  type OpenUIToolExecutionResult,
  type OpenUIToolHandler,
  type OpenUIToolProvider,
  type ParsedOpenUIMessageEnvelope,
} from './openui-multiturn.js';
export {
  BUILTIN_FORMATTER_FUNCTIONS,
  DEFAULT_OPENUI_FUNCTION_REGISTRY,
  OPENUI_V1_EXTRA_FUNCTIONS,
  compileTernaryConditionToVisibility,
  createOpenUIFunctionRegistry,
  createOpenUITernary,
  defineOpenUIFunction,
  evaluateOpenUICollectionV1,
  isMultiLineStatementContinuation,
  isOpenUITernary,
  isTruthyOpenUIValue,
  parseTopLevelTernaryStatement,
  type CustomOpenUIFunctionSpec,
  type OpenUIBuiltinV1FunctionName,
  type OpenUIFunctionRegistry,
  type OpenUITernaryExpr,
  type ParsedTopLevelTernaryStatement,
} from './openui-lang-v1.js';
export {
  OPENUI_MARKER_CONTENT,
  OPENUI_MARKER_CONTEXT,
  OPENUI_MARKER_END,
  buildOpenUIV1Message,
  compileSystemPromptFromSpecJson,
  exportOpenUISpecJson,
  extendSurfaceCatalog,
  parseOpenUIV1Message,
  stripOpenUIV1MessagesForLLM,
  type BuildOpenUIV1MessageOptions,
  type CompilePromptFromStaticSpecOptions,
  type ExtendSurfaceCatalogOptions,
  type ExtendedSurfaceCatalog,
  type OpenUIExtendedActionSpec,
  type OpenUIExtendedFunctionDescriptor,
  type OpenUIStaticSpecDocument,
  type OpenUIV1LibraryHeader,
  type OpenUIV1PersistedContext,
  type OpenUIV1PersistedDiagnostic,
  type ParseOpenUIV1MessageOptions,
  type ParsedOpenUIV1Message,
  type StripOpenUIV1MessagesOptions,
} from './openui-v1-envelope.js';
export {
  sanitizeOpenUIInFlightLines,
  type OpenUIInFlightLineRepair,
  type OpenUIInFlightRepairRule,
  type SanitizeOpenUIInFlightOptions,
  type SanitizeOpenUIInFlightResult,
} from './openui-line-sanitizer.js';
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
} from './openui-form-runtime.js';
