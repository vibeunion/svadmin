import { SURFACE_AGENT_LIMITS, createSurfaceCatalogManifest } from './agent-contract.js';
import { validateSurfaceSpec } from './validation.js';
import { isJsonValue } from './json.js';
import type { SurfaceCatalog, SurfacePolicy, SurfaceSpec, SurfaceWidget, SurfaceDataSource } from './types.js';
import { createOpenUIStatementGuard, SurfaceOpenUIError, OPENUI_LIMITS } from './workflows/openui-guard.js';

export { SurfaceOpenUIError, OPENUI_LIMITS };
export { resolveSurfaceInteractionParamPatch } from './reactive-params.js';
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
  createIncrementalOpenUIDeltaLexer,
  hasIncompleteTrailingParamToken,
  maskIncompleteTrailingParamToken,
  schemaAllowsNull,
  type IncrementalOpenUIDeltaLexer,
  type OpenUIDeltaLexerSnapshot,
  type OpenUIStatementSpan,
} from './openui-delta-lexer.js';
export {
  createFormSubmitReplayGuard,
  createSafeSurfaceFileHandle,
  evaluateSurfaceFormFieldCondition,
  isSurfaceFileHandle,
  isSurfaceFormFieldVisible,
  parseStrictSurfaceDecimal,
  validateAndShapeScopedSurfaceForm,
  validateOpenUIFieldRules,
  validateOpenUIFormValues,
  type FormSubmitReplayGuard,
  type FormSubmitReplayGuardOptions,
  type RuntimeSurfaceFormFieldSpec,
  type ScopedSurfaceFormValidationResult,
  type SurfaceFileHandle,
  type SurfaceFormConditionOperator,
  type SurfaceFormFieldCondition,
  type OpenUIFieldValidationRules,
  type OpenUIFieldRuleValidationResult,
  type OpenUIFormValuesValidationResult,
  type OpenUIFormRule,
  type OpenUICustomRule,
  type OpenUICustomRuleDescriptor,
  type OpenUICustomRuleFn,
} from './openui-form-runtime.js';
export {
  attachOpenTelemetrySurfaceBridge,
  createSurfaceTelemetryBus,
  extractPendingWidgetPropSlots,
  formatW3CTraceparent,
  getSurfaceTelemetryBus,
  packSurfaceGridOrphanSpans,
  patchOpenUIStatementInPlace,
  updateOpenUIWidgetPropInSource,
  type InPlaceOpenUIPatchResult,
  type MinimalOpenTelemetrySpanLike,
  type MinimalOpenTelemetryTracerLike,
  type OrphanPackableWidget,
  type PendingWidgetPropSlotsSnapshot,
  type SurfaceTelemetryBus,
  type SurfaceTelemetrySpanEvent,
  type SurfaceTelemetrySpanKind,
} from './openui-telemetry-canvas.js';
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
  sanitizeOpenUIProgramLines,
  verifyOpenUISchemaBackwardCompat,
  type OpenUISanitizerIssue,
  type OpenUISanitizerRepairKind,
  type OpenUISchemaCompatReport,
  type OpenUISchemaCompatViolation,
  type SanitizedOpenUIProgramResult,
} from './openui-reliability.js';
export {
  createOpenUILibrary,
  defineOpenUIWidget,
  repairOpenUIWithAutofix,
  type DefineOpenUIWidgetOptions,
  type ExtendOpenUILibraryOptions,
  type OpenUIAutofixOutcome,
  type OpenUIAutofixStatus,
  type OpenUIAutofixSummary,
  type OpenUIChildSlotRefRule,
  type OpenUIChildSlotValidationIssue,
  type OpenUILibrary,
  type OpenUIWidgetBlueprint,
  type RepairOpenUIWithAutofixOptions,
} from './openui-library.js';
export {
  OPENUI_COMPUTED_FUNCTIONS,
  compileOpenUIProgramToSvelte,
  createOpenUIActionSequence,
  createOpenUIComputedCall,
  evaluateOpenUIComputed,
  evaluateOpenUIValue,
  executeOpenUIActionChain,
  exportOpenUIProgramAsRegistryBlock,
  generateConditionalOpenUIPrompt,
  isOpenUIActionSequence,
  isOpenUIComputedCall,
  isOpenUIComputedFunctionName,
  pluckOpenUIColumn,
  resolveOpenUIDataPath,
  type CompileOpenUIProgramToSvelteOptions,
  type ConditionalOpenUIPromptOptions,
  type ExecuteOpenUIActionChainOptions,
  type ExecutedOpenUIActionChainResult,
  type OpenUIActionSequence,
  type OpenUIComputedCall,
  type OpenUIComputedDiagnosticEvent,
  type OpenUIComputedFunctionName,
  type OpenUIControlledApprovalDecision,
  type OpenUIControlledApprovalRequest,
  type OpenUIExpressionContext,
} from './openui-expressions.js';
export {
  buildMcpAppSandboxDescriptor,
  createBidirectionalA2UIBridge,
  projectOpenUIToA2UIMessages,
  projectOpenUIToMatrixAppCard,
  splitMcpAppsToolPayload,
  type A2UICallerPermission,
  type A2UIClientActionEnvelope,
  type A2UIJsonPointerOperation,
  type A2UIv09Envelope,
  type BidirectionalA2UIBridge,
  type MatrixAppCardActionItem,
  type MatrixAppCardFieldItem,
  type MatrixAppCardMetricItem,
  type MatrixXiguAppCardV1,
  type McpAppSandboxFrameDescriptor,
  type McpAppsSplitToolResult,
  type ProjectMatrixCardOptions,
  type ProjectOpenUIChannelOptions,
  type RegisteredA2UIRendererFunction,
} from './openui-channels.js';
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
  areChartDataRefsResolved,
  auditOpenUIDataIntegrity,
  createOpenUIRevisionStack,
  enforceRuntimeActionSlotAllowlist,
  runBoundedOpenUIAutofix,
  sanitizeOpenUIMarkdownUrls,
  sanitizeOpenUIUrl,
  type BoundedAutofixOptions,
  type BoundedAutofixResult,
  type DataIntegrityAuditOptions,
  type DataIntegrityAuditReport,
  type OpenUIRevisionEntry,
  type OpenUIRevisionStack,
  type RuntimeActionSlotPolicy,
  type SanitizeMarkdownBeaconsOptions,
  type SanitizeOpenUIUrlOptions,
  type SanitizedMarkdownResult,
  type SanitizedOpenUIUrlResult,
  type UngroundedNumericClaim,
} from './openui-security-eval.js';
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
  MAX_OPENUI_AST_DEPTH,
  MAX_OPENUI_UNARY_RUN,
  auditOpenUIAstSafety,
  checkOpenUIActionCommitSafety,
  createOptimisticMutationEnvelope,
  detectOpenUIReferenceCycles,
  evaluateKeyedOpenUIEach,
  extractQuoteAwareOpenUIFences,
  verifyOptimisticMutationVersion,
  type ActionCommitSafetyInput,
  type ActionCommitSafetyVerdict,
  type ExtractedOpenUIFenceBlock,
  type KeyedOpenUIEachItem,
  type KeyedOpenUIEachResult,
  type OpenUIAstSafetyReport,
  type OptimisticMutationEnvelope,
} from './openui-stream-hardening.js';
export {
  evaluateOpenUIProgramCompleteness,
  runOpenUIBenchSuite,
  scanOpenUIStreamPrefixConsistency,
  type OpenUIBenchCase,
  type OpenUIBenchFailureCategory,
  type OpenUIBenchSuiteSummary,
  type OpenUIProgramEvalReport,
  type StreamPrefixConsistencyReport,
} from './openui-bench-evaluator.js';
export {
  MAX_RENDERS_SAME_DEPTH,
  MIN_RESERVED_WIDGET_HEIGHT_PX,
  createSurfaceWidgetMemoizer,
  rendersSameSurfaceNode,
  resolveIntrinsicWidgetMinHeight,
  sanitizeChartSeriesProps,
  sanitizeUnionNumericSeries,
  type SanitizedNumericSeriesResult,
} from './openui-render-isolation.js';
export {
  buildStableQueryCacheKey,
  createReactiveQueryPushdownManager,
  stableQueryStringify,
  type ReactiveQueryDescriptor,
  type ReactiveQueryPushdownOptions,
  type ReactiveQuerySnapshot,
  type ReactiveQueryStatus,
} from './openui-query-pushdown.js';
export {
  ANALYTICS_INTENT_KEYWORDS,
  BUILTIN_ANALYTICS_FUNCTIONS,
  evaluateOpenUIGroupBy,
  evaluateOpenUIHashJoin,
  evaluateOpenUIPivot,
  shouldExposeAnalyticsFunctions,
  type AnalyticsAggregateOp,
} from './openui-analytics-functions.js';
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

/** Structural subset of @openuidev/lang-core's public types. The actual parser
 * factory is injected by the trusted host, avoiding a React/Zod/runtime dependency
 * in the existing Surface root entry. Tested integration must use the real factory.
 */
export interface SurfaceOpenUILibrarySchema {
  $defs: Record<string, { properties: Record<string, unknown>; required: string[] }>;
}
export interface SurfaceOpenUIElement {
  type: 'element'; typeName: string; props: Record<string, unknown>; partial: boolean;
}
export interface SurfaceOpenUIParseResult {
  root: SurfaceOpenUIElement | null;
  meta: { incomplete: boolean; unresolved: string[]; orphaned: string[]; errors: readonly unknown[] };
  stateDeclarations?: Record<string, unknown>;
  queryStatements?: readonly unknown[];
  mutationStatements?: readonly unknown[];
}
export type SurfaceOpenUIParserFactory = (schema: SurfaceOpenUILibrarySchema, rootName?: string) => {
  push(chunk: string): SurfaceOpenUIParseResult;
  getResult(): SurfaceOpenUIParseResult;
};
export type SurfaceOpenUIResult =
  | { readonly ok: true; readonly complete: boolean; readonly preview: SurfaceSpec | null; readonly unresolved: readonly string[] }
  | { readonly ok: false; readonly preview: null; readonly error: { readonly code: string; readonly message: string } };

function componentNames(catalog: SurfaceCatalog): Map<string, string> {
  const names = new Map<string, string>();
  for (const widget of catalog.widgets) {
    const name = widget.type.split(/[^A-Za-z0-9]+/u).filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('');
    if (!/^[A-Z][A-Za-z0-9]*$/u.test(name) || ['Surface', 'Source'].includes(name) || names.has(name)) {
      throw new Error(`Surface widget cannot be mapped to a unique OpenUI name: ${widget.type}`);
    }
    names.set(name, widget.type);
  }
  return names;
}

export function createSurfaceOpenUISchema(catalog: SurfaceCatalog): SurfaceOpenUILibrarySchema {
  // Validates the same host-owned catalog used by prompts and the renderer.
  createSurfaceCatalogManifest(catalog);
  const names = componentNames(catalog);
  const defs: SurfaceOpenUILibrarySchema['$defs'] = {
    Surface: { properties: {
      surfaceId: { type: 'string' }, title: { type: 'string' },
      sources: { type: 'array' }, widgets: { type: 'array' }, gap: { type: 'string' },
    }, required: ['surfaceId', 'title', 'sources', 'widgets'] },
    Source: { properties: { value: { type: 'object' } }, required: ['value'] },
  };
  for (const [name, type] of names) {
    const definition = catalog.widgets.find((widget) => widget.type === type);
    if (!definition) throw new Error(`Missing component definition: ${type}`);
    defs[name] = { properties: {
      id: { type: 'string' }, props: JSON.parse(JSON.stringify(definition.propsSchema)) as unknown,
      binding: { anyOf: [{ type: 'object' }, { type: 'null' }] },
      span: { type: 'number' },
    }, required: ['id', 'props'] };
  }
  return { $defs: defs };
}

function element(value: unknown): value is SurfaceOpenUIElement {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && (value as SurfaceOpenUIElement).type === 'element'
    && typeof (value as SurfaceOpenUIElement).typeName === 'string'
    && !!(value as SurfaceOpenUIElement).props && typeof (value as SurfaceOpenUIElement).props === 'object';
}

function surfaceDataSource(value: unknown): value is SurfaceDataSource {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const source = value as Record<string, unknown>;
  if (typeof source['id'] !== 'string' || typeof source['resource'] !== 'string') return false;
  if (source['type'] === 'resource-one') {
    return typeof source['recordId'] === 'string' || typeof source['recordId'] === 'number';
  }
  if (source['type'] !== 'resource-list') return false;
  if (source['pageSize'] !== undefined && typeof source['pageSize'] !== 'number') return false;
  return true;
}

export function createSurfaceOpenUIStream(options: {
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
  readonly createStreamingParser: SurfaceOpenUIParserFactory;
}) {
  const { catalog, policy } = options;
  const schema = createSurfaceOpenUISchema(catalog);
  const names = componentNames(catalog);
  const parser = options.createStreamingParser(schema, 'Surface');
  const guard = createOpenUIStatementGuard(Object.keys(schema.$defs));
  let terminal: SurfaceOpenUIResult | undefined;
  let latestPreview: SurfaceOpenUIResult = { ok: true, complete: false, preview: null, unresolved: [] };

  function normalize(final: boolean): SurfaceOpenUIResult {
    const parsed = parser.getResult();
    if ((parsed.queryStatements?.length ?? 0) || (parsed.mutationStatements?.length ?? 0)
      || Object.keys(parsed.stateDeclarations ?? {}).length) {
      throw new SurfaceOpenUIError('unsupported', 'OpenUI state, Query and Mutation execution is not allowed');
    }
    if (parsed.meta.errors.length) throw new SurfaceOpenUIError('syntax', 'OpenUI component arguments failed validation');
    if (final && (parsed.meta.incomplete || parsed.meta.unresolved.length || parsed.meta.orphaned.length)) {
      throw new SurfaceOpenUIError('syntax', 'Incomplete, unresolved or unreachable declarations remain');
    }
    if (!parsed.root) {
      if (final) throw new SurfaceOpenUIError('syntax', 'A Surface root is required');
      return { ok: true, complete: false, preview: null, unresolved: parsed.meta.unresolved };
    }
    const root = parsed.root;
    if (root.typeName !== 'Surface' || root.partial) throw new SurfaceOpenUIError('syntax', 'Expected a complete Surface declaration');
    const { surfaceId, title, sources, widgets, gap } = root.props;
    if (!Array.isArray(sources) || !Array.isArray(widgets)) throw new SurfaceOpenUIError('syntax', 'Surface sources and widgets must be arrays');
    const dataSources: SurfaceDataSource[] = [];
    for (const source of sources) {
      if (source === null && !final) continue;
      if (!element(source) || source.typeName !== 'Source' || source.partial
        || !isJsonValue(source.props['value']) || !surfaceDataSource(source.props['value'])) {
        throw new SurfaceOpenUIError('syntax', 'Invalid Source node');
      }
      dataSources.push(source.props['value']);
    }
    const normalized: SurfaceWidget[] = [];
    for (const widget of widgets) {
      if (widget === null && !final) continue;
      if (!element(widget) || widget.partial || !names.has(widget.typeName)) throw new SurfaceOpenUIError('syntax', 'Unregistered widget node');
      const { id, props, binding, span } = widget.props;
      if (!isJsonValue(props)) throw new SurfaceOpenUIError('syntax', 'Widget props must be literal JSON');
      // A forward reference is never replaced with invented data or defaults.
      // Exclude widgets depending on unresolved sources from structural previews.
      if (!final && binding && typeof binding === 'object'
        && !dataSources.some((source) => source.id === (binding as { sourceId?: unknown }).sourceId)) continue;
      normalized.push({ id, type: names.get(widget.typeName), props,
        ...(binding == null ? {} : { binding }),
        ...(span == null ? {} : { placement: { columnSpan: span } }),
      } as SurfaceWidget);
    }
    const candidate = { schemaVersion: 'surface/v1', catalogVersion: catalog.version,
      surfaceId, title, layout: { type: 'grid', columns: 12, ...(gap == null ? {} : { gap }) }, dataSources, widgets: normalized };
    const result = validateSurfaceSpec(candidate, catalog, policy);
    if (!result.ok) throw new SurfaceOpenUIError('invalid_surface', result.issues.map((issue) => `${issue.code}:${issue.path}`).join(', '));
    return { ok: true, complete: final, preview: result.value, unresolved: [...parsed.meta.unresolved] };
  }
  function fail(error: unknown): SurfaceOpenUIResult {
    terminal = { ok: false, preview: null, error: {
      code: error instanceof SurfaceOpenUIError ? error.code : 'syntax',
      message: error instanceof SurfaceOpenUIError ? error.message : 'OpenUI parser failed',
    } };
    return terminal;
  }
  return {
    push(chunk: string): SurfaceOpenUIResult {
      if (terminal) return { ok: false, preview: null, error: { code: 'closed', message: 'Stream is closed' } };
      try {
        const statements = guard.push(chunk);
        // Token-by-token transport must not repeatedly materialize an unchanged tree.
        if (!statements.length) return latestPreview;
        for (const statement of statements) parser.push(statement);
        latestPreview = normalize(false);
        return latestPreview;
      } catch (error) { return fail(error); }
    },
    finish(): SurfaceOpenUIResult {
      if (terminal) return terminal;
      try {
        for (const statement of guard.finish()) parser.push(statement);
        terminal = normalize(true);
        return terminal;
      } catch (error) { return fail(error); }
    },
  };
}

export function buildSurfaceOpenUIMessages(request: string, catalog: SurfaceCatalog, policy: SurfacePolicy) {
  if (typeof request !== 'string' || !request.trim() || request.length > 8000) throw new Error('Invalid Surface request');
  const schema = createSurfaceOpenUISchema(catalog);
  const content = [
    'Return only static OpenUI Lang declarations. Use root = Surface(surfaceId, title, sources, widgets, gap).',
    'Use Source(resourceSourceJSON). Each catalog component uses (id, props, bindingOrNull, columnSpan).',
    'Use named component declarations, never inline calls or reusable literal declarations. Forward references are allowed only once in the Surface root. Use quoted JSON object keys and double-quoted strings.',
    'Never emit Markdown, expressions, state, Query, Mutation, Action, arbitrary code, CSS, URLs or tool calls.',
    'Form field schemas and submission labels belong to registered host actions, not model output. Never claim a write has executed.',
    `Library: ${JSON.stringify(schema)}`,
    `Catalog: ${JSON.stringify(createSurfaceCatalogManifest(catalog))}`,
    `Resource policy: ${JSON.stringify(policy)}`,
  ].join('\n');
  if (content.length > SURFACE_AGENT_LIMITS.maxContractCharacters) throw new Error('Select a smaller Surface catalog');
  return [{ role: 'system' as const, content }, { role: 'user' as const, content: request }];
}

export {
  accordionContainerPropsSchema,
  auditPolymorphicContainerTree,
  buildAcyclicContainerUnionTiers,
  carouselContainerPropsSchema,
  polymorphicNestedContainerDefinitions,
  resolveOpenUIRefsInWidgetValue,
  stackContainerPropsSchema,
  stepsContainerPropsSchema,
  type AccordionContainerWidgetProps,
  type CarouselContainerWidgetProps,
  type ContainerNestingAuditResult,
  type PolymorphicContainerUnionTiers,
  type StackContainerWidgetProps,
  type StepsContainerWidgetProps,
} from './openui-nested-containers.js';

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
  computeSurfaceWidgetAstHash,
  createThrottledSurfaceAriaLiveAnnouncer,
  gateStreamingInlineSvg,
  type StreamingSvgGuardResult,
  type ThrottledSurfaceAriaLiveOptions,
} from './openui-streaming-a11y.js';
export {
  sanitizeWidgetPropsForStreaming,
} from './openui-render-isolation.js';
export {
  buildLiveSurfaceQueryDescriptors,
  createLiveSurfaceQueryBridge,
  extractOpenUIQueryDeclarations,
  resolveQueryArgsWithParams,
  type CreateLiveSurfaceQueryBridgeOptions,
  type HostSurfaceQueryConfig,
  type ParsedOpenUIQueryOptions,
} from './openui-live-query-bridge.js';
export {
  escapeNotificationHtml,
  projectOpenUIToDingTalkCard as projectEnterpriseDingTalkCard,
  projectOpenUIToEmailHtml,
  projectOpenUIToFeishuCardV2,
  projectOpenUIToSlackBlockKit,
  projectOpenUIToTeamsAdaptiveCard,
  projectOpenUIToWeComCard as projectEnterpriseWeComCard,
  type EnterpriseChannelCompileOptions,
  type FeishuInteractiveCardV2,
  type SlackBlockKitPayload,
  type TeamsAdaptiveCardV15,
} from './openui-enterprise-channels.js';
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
  type NormalizeArbitraryRootOptions,
  type ParseOpenUIArbitraryProgramOptions,
  type SurfaceWidgetSpec,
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
  createOpenUIQualityTelemetry,
  type OpenUIQualityTelemetry,
  type OpenUIQualityTelemetryOptions,
  type OpenUIQualityTelemetrySnapshot,
} from './openui-quality-telemetry.js';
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
  evaluateOpenUIGoldenSuite,
  type OpenUIGoldenCase,
  type OpenUIGoldenChunkReport,
  type OpenUIGoldenCaseReport,
  type OpenUIGoldenSuiteReport,
  type OpenUIGoldenSuiteOptions,
} from './openui-golden-eval.js';

export {
  spliceExpandedEachContainerWidgetIds,
} from './openui-container-refs.js';
export {
  expandOpenUIEachStatementMap,
  hoistOpenUIEachStatements,
  type ExpandedOpenUIEachStatementMapResult,
  type HoistedOpenUIEachProgram,
} from './openui-each-expander.js';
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
  BUILTIN_STDLIB_FUNCTIONS,
  coalesceOpenUIValues,
  formatOpenUICompact,
  formatOpenUICurrency,
  formatOpenUINumber,
  formatOpenUIPercent,
  truncateOpenUIText,
} from './openui-stdlib-functions.js';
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
export {
  BUILTIN_COLLECTION_DATE_STDLIB_FUNCTIONS,
  containsOpenUIValue,
  formatOpenUIDate,
  formatOpenUIRelativeTime,
  sliceOpenUICollection,
  uniqueOpenUICollection,
} from './openui-collection-date-stdlib.js';
export {
  computeRankedListMetrics,
  filterPillOptionSchema,
  filterPillsPropsSchema,
  interactiveFilterWidgetDefinitions,
  rankedListItemSchema,
  rankedListPropsSchema,
  segmentedFilterOptionSchema,
  segmentedFilterPropsSchema,
  statusTimelineItemSchema,
  statusTimelinePropsSchema,
  type ComputedRankedListItem,
  type FilterPillsWidgetProps,
  type RankedListWidgetProps,
  type SegmentedFilterWidgetProps,
  type StatusTimelineWidgetProps,
} from './interactive-filter-definitions.js';
export * from './structured-feedback-definitions.js';
export * from './openui-record-metric-stdlib.js';
export * from './workflow-comparison-definitions.js';
export * from './openui-string-predicate-stdlib.js';
export * from './control-inspection-definitions.js';
export * from './openui-object-set-stdlib.js';
export * from './operational-matrix-definitions.js';
export * from './openui-stat-array-stdlib.js';
export * from './telemetry-control-definitions.js';
export * from './openui-group-date-stdlib.js';
export * from './incident-governance-definitions.js';
export * from './openui-set-window-stdlib.js';
export * from './finops-trace-definitions.js';
export * from './openui-math-text-stdlib.js';
export * from './ops-cohort-topology-definitions.js';
export * from './openui-timeseries-url-stdlib.js';
export * from './pivot-check-cascader-sla-definitions.js';
export * from './openui-finance-fuzzy-stdlib.js';
export * from './gantt-transfer-diff-permission-definitions.js';
export * from './openui-semver-security-stdlib.js';
export * from './rollout-schema-cost-breadcrumb-definitions.js';
export * from './openui-network-schema-stdlib.js';
export * from './timeline-audit-ratelimit-env-definitions.js';
export * from './openui-hash-pointer-stdlib.js';
export * from './kanban-postmortem-flag-api-definitions.js';
export * from './openui-uri-semver-hhi-stdlib.js';
export * from './webhook-secret-queue-compliance-definitions.js';
export * from './openui-webhook-queue-compliance-stdlib.js';
export * from './cert-cron-migration-risk-definitions.js';
export * from './openui-cert-cron-risk-stdlib.js';
export * from './tenant-backup-dns-abtest-definitions.js';
export * from './openui-tenant-experiment-stdlib.js';
export * from './sso-pool-replica-finops-definitions.js';
export * from './openui-pool-replica-finops-stdlib.js';
