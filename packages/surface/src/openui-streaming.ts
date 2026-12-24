import type { SurfacePendingWidget } from './dsl.js';
import { isJsonValue } from './json.js';
import { createCompactOpenUISignatureManifest, resolveOpenUIWidgetSignature, validateOpenUIActionSlot, type CompactWidgetSignature, type OpenUIActionInvocation, type OpenUIActionSlotContract } from './openui-compact.js';
import { compileControlledOpenUIMutation, compileControlledOpenUIQuery, isOpenUIRefToken, serializeComputedDescriptor, validateActionOrSequenceCandidate, type ParsedOpenUICall } from './openui-controlled-ast.js';
import { OPENUI_CONTROL_MACROS, compileBidirectionalControlMacro, packageOpenUIAssistantContext, type PackagedAssistantActionPayload } from './openui-controls.js';
import { createIncrementalOpenUIDeltaLexer, type OpenUIDeltaLexerSnapshot, type OpenUIStatementSpan } from './openui-delta-lexer.js';
import { areChartDataRefsResolved, compileTernaryConditionToVisibility, parseTopLevelTernaryStatement, type ParsedTopLevelTernaryStatement } from './openui-lang-v1.js';
import { auditOpenUIAstSafety } from './openui-stream-hardening.js';
import { extractPendingWidgetPropSlots, getSurfaceTelemetryBus, type PendingWidgetPropSlotsSnapshot } from './openui-grid-telemetry.js';
import {
  extractInFlightOpenUIPartialWidget,
  instantiateCompactWidgetNode,
  parseOpenUIStatement,
  remapContainerWidgetVarIds,
  splitBalancedOpenUIStatements,
} from './openui-streaming-node.js';
import type { SurfaceMutationBinding } from './mutations.js';
import { coerceSurfaceParamValue, validateSurfaceParamBindings, type SurfaceParamActionBinding, type SurfaceParamBindingsSpec, type SurfaceParamDefinition, type SurfaceParamFilterBinding, type SurfaceParamFilterOperator, type SurfaceParamKind, type SurfaceWidgetVisibilityBinding } from './reactive-params.js';
import type { PartialStreamingWidgetSnapshot } from './streaming-partial.js';
import { SURFACE_SCHEMA_VERSION, type JsonPrimitive, type SurfaceCatalog, type SurfaceDataSource, type SurfacePolicy, type SurfaceSpec, type SurfaceVisibilityOperator, type SurfaceWidget, type SurfaceWidgetDefinition } from './types.js';
import { validateSurfaceSpec } from './validation.js';
import { OPENUI_LIMITS, SurfaceOpenUIError } from './workflows/openui-guard.js';
export {
  compileBidirectionalControlMacro,
  packageOpenUIAssistantContext,
  parseOpenUIStatement,
  splitBalancedOpenUIStatements,
  type PackagedAssistantActionPayload,
};
export interface StreamingOpenUISurfaceSnapshot {
  readonly complete: boolean;
  readonly spec: SurfaceSpec | null;
  readonly paramBindings: SurfaceParamBindingsSpec;
  readonly pendingWidgets: readonly SurfacePendingWidget[];
  readonly partialWidget: PartialStreamingWidgetSnapshot | null;
  readonly pendingPropSlots?: PendingWidgetPropSlotsSnapshot | null;
  readonly unresolvedRefs: readonly string[];
  readonly validatedActions: readonly OpenUIActionInvocation[];
  readonly chartDataRefsResolved?: boolean;
  readonly mutationBindings?: Readonly<Record<string, SurfaceMutationBinding>>;
  readonly computedValues?: Readonly<Record<string, unknown>>;
  readonly recoveredStatements?: number;
  readonly hasPartialTailParamRef?: boolean;
  readonly statementSpans?: readonly OpenUIStatementSpan[];
}
export interface IncrementalOpenUISurfaceStream {
  push(chunk: string): StreamingOpenUISurfaceSnapshot;
  finish(): StreamingOpenUISurfaceSnapshot;
  getSnapshot(): StreamingOpenUISurfaceSnapshot;
}
const PARAM_TOKEN_RE = /^\$([A-Za-z_][A-Za-z0-9_]{0,63})$/u;
const LITERAL_PARAM_SHORTHAND_RE =
  /^\$([A-Za-z_][A-Za-z0-9_]{0,63})\s*=\s*(null|true|false|-?\d+(?:\.\d+)?|"(?:[^"\\]|\\.)*")$/u;
const FILTER_OPERATORS = new Set<SurfaceParamFilterOperator>([
  'eq', 'ne', 'lt', 'lte', 'gt', 'gte', 'contains', 'startswith', 'endswith',
]);
const VISIBILITY_OPERATORS = new Set<SurfaceVisibilityOperator>([
  'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'truthy', 'falsy', 'in', 'notIn',
]);
export interface StreamingOpenUIOptions {
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
  readonly actionSlots?: Readonly<Record<string, OpenUIActionSlotContract>>;
  /** Emit `surface.parse` spans on the global telemetry bus (defaults to `true`). */
  readonly emitTelemetry?: boolean;
}
interface CachedStatementEntry {
  readonly ternary: ParsedTopLevelTernaryStatement | null;
  readonly call?: ParsedOpenUICall;
  readonly parseError?: unknown;
}
interface PrecomputedCatalogContext {
  readonly signatures: readonly CompactWidgetSignature[];
  readonly sigByOpenUi: ReadonlyMap<string, CompactWidgetSignature>;
  readonly defByType: ReadonlyMap<string, SurfaceWidgetDefinition>;
  readonly hasSurfaceFormInCatalog: boolean;
}
function createCatalogContext(catalog: SurfaceCatalog): PrecomputedCatalogContext {
  const signatures = createCompactOpenUISignatureManifest(catalog);
  const sigByOpenUi = new Map(signatures.map((s) => [s.openUiName, s]));
  const defByType = new Map(catalog.widgets.map((w) => [w.type, w]));
  return {
    signatures,
    sigByOpenUi,
    defByType,
    hasSurfaceFormInCatalog: defByType.has('surface-form'),
  };
}
function evaluateOpenUILexerSnapshot(
  rawBufferLength: number,
  lexed: OpenUIDeltaLexerSnapshot,
  options: StreamingOpenUIOptions,
  catalogCtx: PrecomputedCatalogContext,
  stmtAstCache: Map<string, CachedStatementEntry>,
  final: boolean,
): StreamingOpenUISurfaceSnapshot {
  if (rawBufferLength > OPENUI_LIMITS.characters) {
    throw new SurfaceOpenUIError('limit', 'OpenUI Surface program exceeds maximum size');
  }
  const { completed, pendingBuffer } = lexed;
  if (completed.length > OPENUI_LIMITS.statements) {
    throw new SurfaceOpenUIError('limit', 'Too many OpenUI Surface statements');
  }
  if (final && pendingBuffer.length > 0) {
    parseOpenUIStatement(pendingBuffer);
  }
  const { sigByOpenUi, defByType, hasSurfaceFormInCatalog } = catalogCtx;
  const params = new Map<string, SurfaceParamDefinition>();
  const filterBindings: SurfaceParamFilterBinding[] = [];
  const visibilityBindings: SurfaceWidgetVisibilityBinding[] = [];
  const actionBindings: SurfaceParamActionBinding[] = [];
  const sourcesByVar = new Map<string, SurfaceDataSource>();
  const widgetsByVar = new Map<string, SurfaceWidget>();
  const mutationBindings: Record<string, SurfaceMutationBinding> = {};
  const computedValues: Record<string, unknown> = {};
  const orderedWidgetVars: string[] = [];
  const validatedActions: OpenUIActionInvocation[] = [];
  let rootCall: ParsedOpenUICall | undefined;
  const ternaryAliasExpansion = new Map<string, readonly string[]>();
  function getCachedStatement(stmtText: string): CachedStatementEntry {
    const hit = stmtAstCache.get(stmtText);
    if (hit) return hit;
    // Safety audit runs only once per newly completed statement!
    const safety = auditOpenUIAstSafety(stmtText);
    if (!safety.ok) {
      throw new SurfaceOpenUIError('limit', safety.message ?? 'OpenUI AST safety limit exceeded');
    }
    const maybeTernary = parseTopLevelTernaryStatement(stmtText);
    if (maybeTernary && !maybeTernary.lhs.startsWith('$') && maybeTernary.lhs !== 'root') {
      const entry: CachedStatementEntry = { ternary: maybeTernary };
      stmtAstCache.set(stmtText, entry);
      return entry;
    }
    const literalParam = LITERAL_PARAM_SHORTHAND_RE.exec(stmtText);
    if (literalParam?.[1] && literalParam[2] !== undefined) {
      const val = JSON.parse(literalParam[2]) as JsonPrimitive;
      const inferredKind: SurfaceParamKind =
        typeof val === 'boolean' ? 'boolean' : typeof val === 'number' ? 'number' : 'string';
      const entry: CachedStatementEntry = {
        ternary: null,
        call: {
          lhs: `$${literalParam[1]}`,
          callee: 'Param',
          args: [inferredKind, val],
        },
      };
      stmtAstCache.set(stmtText, entry);
      return entry;
    }
    try {
      const call = parseOpenUIStatement(stmtText);
      const entry: CachedStatementEntry = { ternary: null, call };
      stmtAstCache.set(stmtText, entry);
      return entry;
    } catch (parseError) {
      const entry: CachedStatementEntry = { ternary: null, parseError };
      stmtAstCache.set(stmtText, entry);
      return entry;
    }
  }
  for (const stmtText of completed) {
    const cached = getCachedStatement(stmtText);
    if (cached.ternary) {
      const maybeTernary = cached.ternary;
      const visPair = compileTernaryConditionToVisibility(maybeTernary.conditionText);
      if (visPair) {
        const knownIds = new Set([...sourcesByVar.values()].map((s) => s.id));
        const expandedVars: string[] = [];
        const compileBranch = (branchExpr: string, suffix: string, cond: typeof visPair.truthy): void => {
          if (branchExpr === 'null') return;
          const branchStmt = parseOpenUIStatement(`${maybeTernary.lhs}${suffix} = ${branchExpr}`);
          const bSig = resolveOpenUIWidgetSignature(sigByOpenUi, branchStmt.callee);
          const bDef = bSig ? defByType.get(bSig.widgetType) : undefined;
          if (!bSig || !bDef) {
            if (final) throw new SurfaceOpenUIError('unsupported', `Unregistered OpenUI component "${branchStmt.callee}"`);
            return;
          }
          const node = instantiateCompactWidgetNode(bSig, bDef, branchStmt.args, knownIds);
          const varKey = `${maybeTernary.lhs}${suffix}`;
          widgetsByVar.set(varKey, node);
          orderedWidgetVars.push(varKey);
          expandedVars.push(varKey);
          visibilityBindings.push({ widgetId: node.id, condition: cond });
        };
        try {
          compileBranch(maybeTernary.truthyBranchText, maybeTernary.falsyBranchText === 'null' ? '' : '__truthy', visPair.truthy);
          compileBranch(maybeTernary.falsyBranchText, '__falsy', visPair.falsy);
          if (expandedVars.length > 0) {
            ternaryAliasExpansion.set(maybeTernary.lhs, expandedVars);
          }
          continue;
        } catch (err) {
          if (final) throw err;
          continue;
        }
      }
    }
    if (cached.parseError || !cached.call) {
      if (final) throw cached.parseError ?? new SurfaceOpenUIError('syntax', 'Malformed OpenUI statement');
      continue;
    }
    const stmt = cached.call;
    if (stmt.callee === 'Query') {
      try {
        const compiledQuery = compileControlledOpenUIQuery(stmt.lhs, stmt.args, options.policy);
        sourcesByVar.set(stmt.lhs, compiledQuery.source);
        filterBindings.push(...compiledQuery.filters);
      } catch (err) {
        if (final) throw err;
      }
      continue;
    }
    if (stmt.callee === 'Mutation') {
      try {
        const compiledMut = compileControlledOpenUIMutation(stmt.args, options.policy);
        mutationBindings[compiledMut.widgetId] = compiledMut.binding;
      } catch (err) {
        if (final) throw err;
      }
      continue;
    }
    if (stmt.callee === 'Computed') {
      computedValues[stmt.lhs] = serializeComputedDescriptor(stmt.args[0]);
      continue;
    }
    const paramMatch = PARAM_TOKEN_RE.exec(stmt.lhs);
    if (paramMatch?.[1]) {
      if (stmt.callee !== 'Param') {
        throw new SurfaceOpenUIError('syntax', `State variable "${stmt.lhs}" must use Param(...)`);
      }
      const name = paramMatch[1];
      const [kind, defaultVal, label, enumOpts, minVal, maxVal] = stmt.args;
      if (kind !== 'string' && kind !== 'number' && kind !== 'boolean' && kind !== 'enum') {
        throw new SurfaceOpenUIError('syntax', `Invalid Param kind "${String(kind)}" for "$${name}"`);
      }
      const def: SurfaceParamDefinition = {
        name,
        kind: kind as SurfaceParamKind,
        defaultValue: (defaultVal ?? null) as JsonPrimitive,
        ...(typeof label === 'string' ? { label } : {}),
        ...(Array.isArray(enumOpts) ? { options: enumOpts as JsonPrimitive[] } : {}),
        ...(typeof minVal === 'number' ? { min: minVal } : {}),
        ...(typeof maxVal === 'number' ? { max: maxVal } : {}),
      };
      const coerced = coerceSurfaceParamValue(def, def.defaultValue);
      if (!coerced.ok) throw new SurfaceOpenUIError('invalid_surface', coerced.message);
      params.set(name, def);
      continue;
    }
    if (stmt.lhs === 'root') {
      if (stmt.callee !== 'Surface') {
        throw new SurfaceOpenUIError('syntax', 'root must be initialized with Surface(...)');
      }
      rootCall = stmt;
      continue;
    }
    if (stmt.callee === 'Source') {
      const raw = stmt.args[0];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw) || isOpenUIRefToken(raw) || !isJsonValue(raw)) {
        if (final) throw new SurfaceOpenUIError('syntax', 'Source(...) expects a JSON source object');
        continue;
      }
      sourcesByVar.set(stmt.lhs, raw as unknown as SurfaceDataSource);
      continue;
    }
    if (stmt.callee === 'BindFilter') {
      const [sourceId, field, operator, rawParam] = stmt.args;
      if (
        typeof sourceId === 'string' &&
        typeof field === 'string' &&
        typeof operator === 'string' &&
        FILTER_OPERATORS.has(operator as SurfaceParamFilterOperator) &&
        typeof rawParam === 'string'
      ) {
        filterBindings.push({
          sourceId,
          field,
          operator: operator as SurfaceParamFilterOperator,
          paramName: rawParam.replace(/^\$/u, ''),
        });
      } else if (final) {
        throw new SurfaceOpenUIError('syntax', 'Invalid BindFilter statement');
      }
      continue;
    }
    if (stmt.callee === 'VisibleWhen') {
      const [widgetId, rawParam, operator, condVal] = stmt.args;
      if (
        typeof widgetId === 'string' &&
        typeof rawParam === 'string' &&
        typeof operator === 'string' &&
        VISIBILITY_OPERATORS.has(operator as SurfaceVisibilityOperator)
      ) {
        visibilityBindings.push({
          widgetId,
          condition: {
            param: rawParam.replace(/^\$/u, ''),
            operator: operator as SurfaceVisibilityOperator,
            ...(condVal !== undefined && isJsonValue(condVal)
              ? { value: condVal as JsonPrimitive | readonly JsonPrimitive[] }
              : {}),
          },
        });
      } else if (final) {
        throw new SurfaceOpenUIError('syntax', 'Invalid VisibleWhen statement');
      }
      continue;
    }
    if (stmt.callee === 'OnSelect') {
      const [widgetId, payloadField, rawParam, toggleFlag] = stmt.args;
      if (
        typeof widgetId === 'string' &&
        typeof payloadField === 'string' &&
        typeof rawParam === 'string' &&
        rawParam.trim().length > 0
      ) {
        actionBindings.push({
          widgetId,
          event: 'select-record',
          paramMap: { [payloadField]: rawParam.replace(/^\$/u, '') },
          ...(typeof toggleFlag === 'boolean' ? { toggleOnRepeat: toggleFlag } : { toggleOnRepeat: true }),
        });
      } else if (final) {
        throw new SurfaceOpenUIError('syntax', 'Invalid OnSelect(widgetId, field, "$param") statement');
      }
      continue;
    }
    if (stmt.callee === 'BindAction') {
      const [widgetId, event, paramMap, toggleFlag] = stmt.args;
      if (
        typeof widgetId === 'string' &&
        (event === 'select-record' || event === 'submit-values') &&
        paramMap &&
        typeof paramMap === 'object' &&
        !Array.isArray(paramMap) &&
        !isOpenUIRefToken(paramMap)
      ) {
        const cleanMap: Record<string, string> = {};
        for (const [k, v] of Object.entries(paramMap as Record<string, unknown>)) {
          if (typeof v === 'string') cleanMap[k] = v.replace(/^\$/u, '');
        }
        actionBindings.push({
          widgetId,
          event,
          paramMap: cleanMap,
          ...(typeof toggleFlag === 'boolean' ? { toggleOnRepeat: toggleFlag } : {}),
        });
      } else if (final) {
        throw new SurfaceOpenUIError('syntax', 'Invalid BindAction statement');
      }
      continue;
    }
    if (stmt.callee === 'TriggerSlot') {
      const [slotKey, actionCandidate] = stmt.args;
      if (typeof slotKey !== 'string' || !options.actionSlots?.[slotKey]) {
        if (final) throw new SurfaceOpenUIError('unsupported', `Unregistered action slot "${String(slotKey)}"`);
        continue;
      }
      const slotDef = options.actionSlots[slotKey];
      const verdict = validateActionOrSequenceCandidate(actionCandidate, (single) =>
        validateOpenUIActionSlot({ ...slotDef, knownParams: params }, single),
      );
      if (!verdict.ok) throw new SurfaceOpenUIError('invalid_surface', `${verdict.code}: ${verdict.message}`);
      validatedActions.push(...verdict.invocations);
      continue;
    }
    const isLegacyControlMacro =
      OPENUI_CONTROL_MACROS.has(stmt.callee) &&
      (stmt.callee !== 'SegmentedFilter' ||
        !defByType.has('segmented-filter') ||
        (typeof stmt.args[1] === 'string' && typeof stmt.args[2] === 'string'));
    if (isLegacyControlMacro) {
      if (!hasSurfaceFormInCatalog) {
        if (final) {
          throw new SurfaceOpenUIError('unsupported', `${stmt.callee} requires surface-form in the SurfaceCatalog`);
        }
        continue;
      }
      const compiled = compileBidirectionalControlMacro(stmt.callee, stmt.args, params);
      widgetsByVar.set(stmt.lhs, compiled.widget);
      orderedWidgetVars.push(stmt.lhs);
      actionBindings.push(compiled.actionBinding);
      continue;
    }
    const sig = resolveOpenUIWidgetSignature(sigByOpenUi, stmt.callee);
    const def = sig ? defByType.get(sig.widgetType) : undefined;
    if (!sig || !def) {
      if (final) throw new SurfaceOpenUIError('unsupported', `Unregistered OpenUI component "${stmt.callee}"`);
      continue;
    }
    const knownIds = new Set([...sourcesByVar.values()].map((s) => s.id));
    const createdNode = instantiateCompactWidgetNode(sig, def, stmt.args, knownIds);
    widgetsByVar.set(stmt.lhs, createdNode);
    orderedWidgetVars.push(stmt.lhs);
    const boundParamRaw =
      createdNode.type === 'alert-banner' || createdNode.type === 'command-snippet' || createdNode.type === 'property-card' || createdNode.type === 'slo-burn-card' || createdNode.type === 'quota-usage-card' || createdNode.type === 'anomaly-alert-card' || createdNode.type === 'sla-countdown-card'
        ? createdNode.props['actionParam']
        : createdNode.type === 'empty-placeholder'
          ? createdNode.props['resetParam']
          : createdNode.type === 'segmented-filter' ||
              createdNode.type === 'filter-pills' ||
              createdNode.type === 'ranked-list' ||
              createdNode.type === 'tag-group' ||
              createdNode.type === 'checklist-card' ||
              createdNode.type === 'step-tracker' ||
              createdNode.type === 'search-box' ||
              createdNode.type === 'toggle-card' ||
              createdNode.type === 'tree-outline' ||
              createdNode.type === 'range-filter' ||
              createdNode.type === 'select-filter' ||
              createdNode.type === 'log-stream' ||
              createdNode.type === 'multi-select-filter' ||
              createdNode.type === 'approval-gate' ||
              createdNode.type === 'runbook-step-list' || createdNode.type === 'trace-span-waterfall' || createdNode.type === 'decision-matrix-card' || createdNode.type === 'date-preset-bar' || createdNode.type === 'filter-chip-bar' || createdNode.type === 'cohort-heatmap-card' || createdNode.type === 'dependency-graph-card' || createdNode.type === 'check-card-group' || createdNode.type === 'pivot-cross-tab' || createdNode.type === 'cascader-path-bar' || createdNode.type === 'gantt-milestone-track' || createdNode.type === 'transfer-bucket-card' || createdNode.type === 'diff-stat-summary' || createdNode.type === 'permission-matrix-card' || createdNode.type === 'breadcrumb-bar' || createdNode.type === 'schema-field-table' || createdNode.type === 'release-rollout-card' || createdNode.type === 'cost-breakdown-card'
            ? createdNode.props['param']
            : undefined;
    if (typeof boundParamRaw === 'string') {
      const cleanParam = boundParamRaw.trim().replace(/^\$/u, '');
      if (cleanParam) {
        actionBindings.push({
          widgetId: createdNode.id,
          event: 'submit-values',
          paramMap: { [cleanParam]: cleanParam },
        });
      }
    }
    if (createdNode.type === 'release-rollout-card' && typeof createdNode.props['actionParam'] === 'string') {
      const cleanAct = createdNode.props['actionParam'].trim().replace(/^\$/u, '');
      if (cleanAct) {
        actionBindings.push({ widgetId: createdNode.id, event: 'submit-values', paramMap: { [cleanAct]: cleanAct } });
      }
    } else if (createdNode.type === 'action-bar' && Array.isArray(createdNode.props['actions'])) {
      const paramMap: Record<string, string> = {};
      for (const rawAct of createdNode.props['actions']) {
        if (!rawAct || typeof rawAct !== 'object') continue;
        const rawP = (rawAct as Record<string, unknown>)['param'];
        if (typeof rawP === 'string') {
          const cleanP = rawP.trim().replace(/^\$/u, '');
          if (cleanP) paramMap[cleanP] = cleanP;
        }
      }
      if (Object.keys(paramMap).length > 0) {
        actionBindings.push({ widgetId: createdNode.id, event: 'submit-values', paramMap });
      }
    }
  }
  const partialWidget = final ? null : extractInFlightOpenUIPartialWidget(pendingBuffer);
  const pendingPropSlots = final ? null : extractPendingWidgetPropSlots(pendingBuffer, options.catalog);
  let surfaceId = 'streaming_surface';
  let title = 'Generating Surface…';
  let gap: 'sm' | 'md' | 'lg' | undefined;
  let requestedSourceRefs: readonly string[] = [...sourcesByVar.keys()];
  let requestedWidgetRefs: readonly string[] = orderedWidgetVars;
  if (rootCall) {
    const [rId, rTitle, rawSources, rawWidgets, rGap] = rootCall.args;
    if (typeof rId === 'string' && rId.trim()) surfaceId = rId;
    if (typeof rTitle === 'string' && rTitle.trim()) title = rTitle;
    if (rGap === 'sm' || rGap === 'md' || rGap === 'lg') gap = rGap;
    if (Array.isArray(rawSources)) {
      requestedSourceRefs = rawSources.filter(isOpenUIRefToken).map((r) => r.__ref);
    }
    if (Array.isArray(rawWidgets)) {
      requestedWidgetRefs = rawWidgets.filter(isOpenUIRefToken).map((r) => r.__ref);
    }
  } else if (final) {
    throw new SurfaceOpenUIError('syntax', 'Missing root = Surface(...) declaration');
  }
  const unresolvedRefs: string[] = [];
  const dataSources: SurfaceDataSource[] = [];
  for (const sRef of requestedSourceRefs) {
    const found = sourcesByVar.get(sRef);
    if (!found) {
      if (final) throw new SurfaceOpenUIError('syntax', `Unresolved Source reference "${sRef}"`);
      unresolvedRefs.push(sRef);
      continue;
    }
    dataSources.push(found);
  }
  const availableSourceIds = new Set(dataSources.map((s) => s.id));
  const visByWidget = new Map(visibilityBindings.map((v) => [v.widgetId, v.condition]));
  const widgetVarToId = new Map<string, string>();
  for (const [k, w] of widgetsByVar) widgetVarToId.set(k, w.id);
  const resolvedWidgets: SurfaceWidget[] = [];
  const pendingWidgets: SurfacePendingWidget[] = [];
  const expandedWidgetRefs = requestedWidgetRefs.flatMap((wRef) => ternaryAliasExpansion.get(wRef) ?? [wRef]);
  expandedWidgetRefs.forEach((wRef, slotIndex) => {
    const rawBase = widgetsByVar.get(wRef);
    const base = rawBase ? remapContainerWidgetVarIds(rawBase, defByType.get(rawBase.type), widgetVarToId) : undefined;
    if (!base) {
      if (final) throw new SurfaceOpenUIError('syntax', `Unresolved Widget reference "${wRef}"`);
      unresolvedRefs.push(wRef);
      pendingWidgets.push({ id: wRef, slotIndex, columnSpan: 6 });
      return;
    }
    if (base.binding && !availableSourceIds.has(base.binding.sourceId)) {
      if (final) throw new SurfaceOpenUIError('syntax', `Widget "${base.id}" references unresolved source "${base.binding.sourceId}"`);
      unresolvedRefs.push(base.binding.sourceId);
      pendingWidgets.push({
        id: base.id,
        slotIndex,
        columnSpan: base.placement?.columnSpan ?? 6,
      });
      return;
    }
    const cond = visByWidget.get(base.id) && params.has(visByWidget.get(base.id)?.param ?? '')
      ? visByWidget.get(base.id)
      : undefined;
    resolvedWidgets.push(cond ? { ...base, visibleWhen: cond } : base);
  });
  const resolvedWidgetIds = new Set(resolvedWidgets.map((w) => w.id));
  const activeFilters = filterBindings.filter(
    (fb) => availableSourceIds.has(fb.sourceId) && params.has(fb.paramName),
  );
  const activeActions = actionBindings.filter(
    (ab) => resolvedWidgetIds.has(ab.widgetId) && Object.values(ab.paramMap).every((p) => params.has(p)),
  );
  const activeVis = visibilityBindings.filter(
    (vb) => resolvedWidgetIds.has(vb.widgetId) && params.has(vb.condition.param),
  );
  const paramBindings: SurfaceParamBindingsSpec = {
    params: [...params.values()],
    ...(activeFilters.length > 0 ? { filters: activeFilters } : {}),
    ...(activeActions.length > 0 ? { actions: activeActions } : {}),
    ...(activeVis.length > 0 ? { visibility: activeVis } : {}),
  };
  if (!rootCall && resolvedWidgets.length === 0) {
    return {
      complete: false,
      spec: null,
      paramBindings,
      pendingWidgets,
      partialWidget,
      pendingPropSlots,
      unresolvedRefs,
      validatedActions,
      recoveredStatements: lexed.recoveredCount,
      hasPartialTailParamRef: lexed.hasPartialTailParamRef,
      statementSpans: lexed.spans,
    };
  }
  const candidateSpec: SurfaceSpec = {
    schemaVersion: SURFACE_SCHEMA_VERSION,
    catalogVersion: options.catalog.version,
    surfaceId,
    title,
    layout: {
      type: 'grid',
      columns: 12,
      ...(gap ? { gap } : {}),
    },
    dataSources,
    widgets: resolvedWidgets,
  };
  const specCheck = validateSurfaceSpec(candidateSpec, options.catalog, options.policy);
  if (!specCheck.ok) {
    if (final) {
      throw new SurfaceOpenUIError(
        'invalid_surface',
        specCheck.issues.map((i) => `${i.code}:${i.path}`).join(', '),
      );
    }
    return {
      complete: false,
      spec: null,
      paramBindings,
      pendingWidgets,
      partialWidget,
      pendingPropSlots,
      unresolvedRefs,
      validatedActions,
      recoveredStatements: lexed.recoveredCount,
      hasPartialTailParamRef: lexed.hasPartialTailParamRef,
      statementSpans: lexed.spans,
    };
  }
  const paramIssues = validateSurfaceParamBindings(specCheck.value, paramBindings, options.policy);
  if (paramIssues.length > 0 && final) {
    throw new SurfaceOpenUIError(
      'invalid_surface',
      paramIssues.map((i) => `${i.code}:${i.path}:${i.message}`).join(', '),
    );
  }
  const effectiveUnresolved = final ? [] : unresolvedRefs;
  return {
    complete: final,
    spec: specCheck.value,
    paramBindings,
    pendingWidgets: final ? [] : pendingWidgets,
    partialWidget: final ? null : partialWidget,
    pendingPropSlots: final ? null : pendingPropSlots,
    unresolvedRefs: effectiveUnresolved,
    validatedActions,
    chartDataRefsResolved: areChartDataRefsResolved(specCheck.value, effectiveUnresolved),
    ...(Object.keys(mutationBindings).length > 0 ? { mutationBindings } : {}),
    ...(Object.keys(computedValues).length > 0 ? { computedValues } : {}),
    recoveredStatements: lexed.recoveredCount,
    hasPartialTailParamRef: lexed.hasPartialTailParamRef,
    statementSpans: lexed.spans,
  };
}
export function parseStreamingOpenUISurface(
  rawBuffer: string,
  options: StreamingOpenUIOptions,
  final = false,
): StreamingOpenUISurfaceSnapshot {
  const span = options.emitTelemetry !== false
    ? getSurfaceTelemetryBus().startTimedSpan('surface.parse', {
        byte_len: rawBuffer.length,
        final,
      })
    : null;
  try {
    if (rawBuffer.length > OPENUI_LIMITS.characters) {
      throw new SurfaceOpenUIError('limit', 'OpenUI Surface program exceeds maximum size');
    }
    const astSafety = auditOpenUIAstSafety(rawBuffer);
    if (!astSafety.ok) {
      throw new SurfaceOpenUIError('limit', astSafety.message ?? 'OpenUI AST safety limit exceeded');
    }
    const lexer = createIncrementalOpenUIDeltaLexer();
    lexer.push(rawBuffer);
    const lexed = final ? lexer.finish() : lexer.getSnapshot();
    const catalogCtx = createCatalogContext(options.catalog);
    const result = evaluateOpenUILexerSnapshot(
      rawBuffer.length,
      lexed,
      options,
      catalogCtx,
      new Map(),
      final,
    );
    span?.finish({
      status: 'ok',
      attributes: {
        stmt_count: lexed.completed.length,
        recovered_count: lexed.recoveredCount,
        unresolved_count: result.unresolvedRefs.length,
      },
    });
    return result;
  } catch (err) {
    span?.finish({
      status: 'error',
      errorMessage: err instanceof Error ? err.message : 'parse failed',
    });
    throw err;
  }
}
export function createIncrementalOpenUISurfaceStream(
  options: StreamingOpenUIOptions,
): IncrementalOpenUISurfaceStream {
  const lexer = createIncrementalOpenUIDeltaLexer();
  const catalogCtx = createCatalogContext(options.catalog);
  const stmtAstCache = new Map<string, CachedStatementEntry>();
  let closed = false;
  let lastCompletedCount = -1;
  let lastPendingSig = '';
  let snapshot: StreamingOpenUISurfaceSnapshot = {
    complete: false,
    spec: null,
    paramBindings: { params: [] },
    pendingWidgets: [],
    partialWidget: null,
    pendingPropSlots: null,
    unresolvedRefs: [],
    validatedActions: [],
    recoveredStatements: 0,
    hasPartialTailParamRef: false,
    statementSpans: [],
  };
  return {
    push(chunk: string): StreamingOpenUISurfaceSnapshot {
      if (closed) throw new SurfaceOpenUIError('limit', 'OpenUI Surface stream is already closed');
      const span = options.emitTelemetry !== false
        ? getSurfaceTelemetryBus().startTimedSpan('surface.parse', {
            delta_len: chunk.length,
            final: false,
          })
        : null;
      try {
        const lexed = lexer.push(chunk);
        const totalLen = lexer.getBuffer().length;
        if (totalLen > OPENUI_LIMITS.characters) {
          throw new SurfaceOpenUIError('limit', 'OpenUI Surface program exceeds maximum size');
        }
        const pendingSig = `${lexed.pendingBuffer.length}:${lexed.hasPartialTailParamRef ? '1' : '0'}:${lexed.pendingBuffer.slice(0, 96)}`;
        // Fast O(1) short-circuit when no new statement completed and in-flight header/prop count didn't advance
        if (
          lexed.completed.length === lastCompletedCount &&
          pendingSig === lastPendingSig
        ) {
          span?.finish({
            status: 'ok',
            attributes: {
              byte_len: totalLen,
              stmt_count: lexed.completed.length,
              cache_short_circuit: true,
            },
          });
          return snapshot;
        }
        if (lexed.pendingBuffer.length > 0) {
          const tailSafety = auditOpenUIAstSafety(lexed.pendingBuffer);
          if (!tailSafety.ok) {
            throw new SurfaceOpenUIError('limit', tailSafety.message ?? 'OpenUI AST safety limit exceeded');
          }
        }
        lastCompletedCount = lexed.completed.length;
        lastPendingSig = pendingSig;
        snapshot = evaluateOpenUILexerSnapshot(
          totalLen,
          lexed,
          options,
          catalogCtx,
          stmtAstCache,
          false,
        );
        span?.finish({
          status: 'ok',
          attributes: {
            byte_len: totalLen,
            stmt_count: lexed.completed.length,
            recovered_count: lexed.recoveredCount,
            cache_short_circuit: false,
          },
        });
        return snapshot;
      } catch (err) {
        span?.finish({
          status: 'error',
          errorMessage: err instanceof Error ? err.message : 'stream push failed',
        });
        throw err;
      }
    },
    finish(): StreamingOpenUISurfaceSnapshot {
      if (closed) return snapshot;
      closed = true;
      const span = options.emitTelemetry !== false
        ? getSurfaceTelemetryBus().startTimedSpan('surface.parse', {
            delta_len: 0,
            final: true,
          })
        : null;
      try {
        const lexed = lexer.finish();
        snapshot = evaluateOpenUILexerSnapshot(
          lexer.getBuffer().length,
          lexed,
          options,
          catalogCtx,
          stmtAstCache,
          true,
        );
        span?.finish({
          status: 'ok',
          attributes: {
            byte_len: lexer.getBuffer().length,
            stmt_count: lexed.completed.length,
            recovered_count: lexed.recoveredCount,
          },
        });
        return snapshot;
      } catch (err) {
        span?.finish({
          status: 'error',
          errorMessage: err instanceof Error ? err.message : 'stream finish failed',
        });
        throw err;
      }
    },
    getSnapshot: () => snapshot,
  };
}
