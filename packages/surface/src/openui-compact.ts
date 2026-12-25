/**
 * Compact Positional OpenUI Lang Signatures, `$param` Reactive Params Bridge &
 * Fail-Closed Runtime Action-Slot Union Validator for `@svadmin/surface/openui`.
 */

import { SURFACE_AGENT_LIMITS } from './agent-contract.js';
import { isJsonValue } from './json.js';
import type { SurfaceMutationBinding } from './mutations.js';
import {
  coerceOpenUIBindingArg,
  compileControlledOpenUIMutation,
  compileControlledOpenUIQuery,
  isOpenUIRefToken,
  parseSharedOpenUIStatement,
  serializeComputedDescriptor,
  validateActionOrSequenceCandidate,
  type ParsedOpenUICall,
} from './openui-controlled-ast.js';
import { OPENUI_CONTROL_MACROS, compileBidirectionalControlMacro } from './openui-controls.js';
import { schemaAllowsNull } from './openui-delta-lexer.js';
import {
  remapContainerWidgetVarIds,
  resolveOpenUIRefsInWidgetValue,
} from './openui-container-refs.js';
import {
  compileTernaryConditionToVisibility,
  isMultiLineStatementContinuation,
  parseTopLevelTernaryStatement,
} from './openui-lang-v1.js';
import { auditOpenUIAstSafety } from './openui-stream-hardening.js';
import {
  coerceSurfaceParamValue,
  validateSurfaceParamBindings,
  type SurfaceParamActionBinding,
  type SurfaceParamBindingsSpec,
  type SurfaceParamDefinition,
  type SurfaceParamFilterBinding,
  type SurfaceParamFilterOperator,
  type SurfaceParamKind,
  type SurfaceWidgetVisibilityBinding,
} from './reactive-params.js';
import {
  SURFACE_SCHEMA_VERSION,
  type JsonObject,
  type JsonPrimitive,
  type JsonValue,
  type SurfaceBinding,
  type SurfaceCatalog,
  type SurfaceDataSource,
  type SurfaceGridSpan,
  type SurfacePolicy,
  type SurfaceSpec,
  type SurfaceVisibilityOperator,
  type SurfaceWidget,
  type SurfaceWidgetDefinition,
} from './types.js';
import { validateSurfaceSpec } from './validation.js';
import { OPENUI_LIMITS, SurfaceOpenUIError } from './workflows/openui-guard.js';

export interface CompactWidgetPositionalArg {
  readonly name: string;
  readonly typeHint: string;
  readonly required: boolean;
  readonly allowsNull?: boolean;
}

export interface CompactWidgetSignature {
  readonly openUiName: string;
  readonly widgetType: string;
  readonly positionalProps: readonly CompactWidgetPositionalArg[];
  readonly signatureLine: string;
}

export type OpenUIActionTag = '@Set' | '@Reset' | '@Run' | '@ToAssistant' | '@OpenUrl' | `@${string}`;

export interface OpenUIActionInvocation {
  readonly __openuiAction: true;
  readonly action: OpenUIActionTag;
  readonly args: readonly JsonValue[];
}

export interface OpenUIActionSlotContract {
  readonly slotName: string;
  readonly allowedActions: readonly OpenUIActionTag[];
  readonly knownParams?: ReadonlyMap<string, SurfaceParamDefinition>;
  readonly allowedUrlOrigins?: readonly string[];
  readonly allowedRunTargets?: readonly string[];
}

export type OpenUIActionValidationResult =
  | { readonly ok: true; readonly invocation: OpenUIActionInvocation }
  | {
      readonly ok: false;
      readonly code: 'spoofed_action' | 'disallowed_action_kind' | 'invalid_action_args' | 'unsafe_url';
      readonly message: string;
    };

export interface ReactiveOpenUISurfaceResult {
  readonly spec: SurfaceSpec;
  readonly paramBindings: SurfaceParamBindingsSpec;
  readonly validatedActions: readonly OpenUIActionInvocation[];
  readonly mutationBindings?: Readonly<Record<string, SurfaceMutationBinding>>;
  readonly computedValues?: Readonly<Record<string, unknown>>;
}

const PARAM_TOKEN_RE = /^\$([A-Za-z_][A-Za-z0-9_]{0,63})$/u;
const FILTER_OPERATORS = new Set<SurfaceParamFilterOperator>([
  'eq', 'ne', 'lt', 'lte', 'gt', 'gte', 'contains', 'startswith', 'endswith',
]);
const VISIBILITY_OPERATORS = new Set<SurfaceVisibilityOperator>([
  'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'truthy', 'falsy', 'in', 'notIn',
]);

const OPENUI_CONSTRUCTOR_NAME_OVERRIDES: Readonly<Record<string, string>> = {
  'carousel-deck': 'Carousel', 'incident-oncall-schedule-card': 'IncidentOnCallScheduleCard',
};

export const OPENUI_CONSTRUCTOR_ALIASES: Readonly<Record<string, string>> = {
  Table: 'ResourceTable', CarouselDeck: 'Carousel', Stack: 'StackContainer', Grid: 'StackContainer',
  GridContainer: 'StackContainer', Card: 'StackContainer', CardContainer: 'StackContainer',
  Tabs: 'TabsContainer', Collapse: 'CollapseContainer', Split: 'SplitContainer', Accordion: 'AccordionContainer', IncidentOncallScheduleCard: 'IncidentOnCallScheduleCard',
};

function toOpenUIName(widgetType: string): string {
  const override = OPENUI_CONSTRUCTOR_NAME_OVERRIDES[widgetType];
  if (override) return override;
  return widgetType
    .split(/[^A-Za-z0-9]+/u)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

export function resolveOpenUIWidgetSignature(
  sigByOpenUi: ReadonlyMap<string, CompactWidgetSignature>,
  callee: string,
): CompactWidgetSignature | undefined {
  const direct = sigByOpenUi.get(callee);
  if (direct) return direct;
  const canonical = OPENUI_CONSTRUCTOR_ALIASES[callee];
  return canonical ? sigByOpenUi.get(canonical) : undefined;
}

function summarizeJsonSchemaType(propSchema: Record<string, unknown>): string {
  if (Array.isArray(propSchema['enum'])) {
    return (propSchema['enum'] as unknown[]).map((v) => JSON.stringify(v)).join('|');
  }
  if (typeof propSchema['const'] !== 'undefined') {
    return JSON.stringify(propSchema['const']);
  }
  if (typeof propSchema['type'] === 'string') {
    return propSchema['type'];
  }
  if (Array.isArray(propSchema['anyOf'])) {
    return (propSchema['anyOf'] as Array<Record<string, unknown>>)
      .map((item) => summarizeJsonSchemaType(item))
      .join('|');
  }
  return 'json';
}

export function createCompactOpenUISignatureManifest(
  catalog: SurfaceCatalog,
): readonly CompactWidgetSignature[] {
  const seen = new Set<string>();
  const signatures: CompactWidgetSignature[] = [];
  for (const widget of catalog.widgets) {
    const openUiName = toOpenUIName(widget.type);
    if (!/^[A-Z][A-Za-z0-9]*$/u.test(openUiName) || seen.has(openUiName)) {
      throw new Error(`Widget "${widget.type}" cannot map to a unique OpenUI identifier`);
    }
    seen.add(openUiName);
    const rawSchema = widget.propsSchema as unknown as Record<string, unknown>;
    let rawProps = (rawSchema['properties'] ?? {}) as Record<string, Record<string, unknown>>;
    let reqSet = new Set<string>(Array.isArray(rawSchema['required']) ? (rawSchema['required'] as string[]) : []);
    const unionBranches = Array.isArray(rawSchema['anyOf'])
      ? (rawSchema['anyOf'] as Array<Record<string, unknown>>)
      : Array.isArray(rawSchema['oneOf'])
        ? (rawSchema['oneOf'] as Array<Record<string, unknown>>)
        : null;
    if (Object.keys(rawProps).length === 0 && unionBranches && unionBranches.length > 0) {
      const mergedProps: Record<string, Record<string, unknown>> = {};
      const branchReqSets: Array<Set<string>> = [];
      for (const branch of unionBranches) {
        const bProps = (branch['properties'] ?? {}) as Record<string, Record<string, unknown>>;
        branchReqSets.push(new Set<string>(Array.isArray(branch['required']) ? (branch['required'] as string[]) : []));
        for (const [pKey, pVal] of Object.entries(bProps)) {
          if ('not' in pVal && Object.keys(pVal).length === 1) continue;
          const existing = mergedProps[pKey];
          mergedProps[pKey] = existing ? { anyOf: [existing, pVal] } : pVal;
        }
      }
      rawProps = mergedProps;
      reqSet = new Set<string>(
        Object.keys(mergedProps).filter((k) => branchReqSets.every((s) => s.has(k))),
      );
    }
    const orderedKeys = [
      ...Object.keys(rawProps).filter((k) => reqSet.has(k)),
      ...Object.keys(rawProps).filter((k) => !reqSet.has(k)),
    ];
    const positionalProps: CompactWidgetPositionalArg[] = orderedKeys.map((key) => {
      const propSchema = rawProps[key] ?? {};
      const allowsNull = schemaAllowsNull(propSchema);
      const baseHint = summarizeJsonSchemaType(propSchema);
      const typeHint = allowsNull && !baseHint.split('|').includes('null') ? `${baseHint}|null` : baseHint;
      return {
        name: key,
        typeHint,
        required: reqSet.has(key),
        ...(allowsNull ? { allowsNull: true } : {}),
      };
    });
    const propList = positionalProps
      .map((p) => `${p.name}${p.required ? '' : '?'}: ${p.typeHint}`)
      .join(', ');
    const bindingTail = widget.dataKind === 'none' ? 'span?: 1..12' : 'sourceOrBinding?: string|object|null, span?: 1..12';
    const signatureLine = `${openUiName}(id: string${propList ? `, ${propList}` : ''}, ${bindingTail})`;
    signatures.push({ openUiName, widgetType: widget.type, positionalProps, signatureLine });
  }
  return signatures;
}

export function buildCompactSurfaceOpenUIMessages(
  request: string,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
): readonly [{ readonly role: 'system'; readonly content: string }, { readonly role: 'user'; readonly content: string }] {
  if (typeof request !== 'string' || !request.trim() || request.length > 8000) {
    throw new Error('Invalid Surface request');
  }
  const signatures = createCompactOpenUISignatureManifest(catalog);
  const policyLines = Object.entries(policy.resources).map(([res, rule]) => {
    const filters = rule.filterFields?.length ? ` filters=[${rule.filterFields.join(',')}]` : '';
    const sorts = rule.sortFields?.length ? ` sorts=[${rule.sortFields.join(',')}]` : '';
    return `- ${res}: read=[${rule.readFields.join(',')}]${filters}${sorts} maxPage=${rule.maxPageSize ?? 50}`;
  });
  const content = [
    'Emit line-oriented OpenUI Lang declarations only (no Markdown fences or arbitrary JS/CSS).',
    'Root syntax: root = Surface(surfaceId, title, [sourceRefs], [widgetRefs], gap?)',
    'Data sources: s1 = Source({"id":"s1","type":"resource-list","resource":"...","pageSize":20})',
    'Optional local reactive params (zero LLM round-trip):',
    '  $p = Param("string"|"number"|"boolean"|"enum", defaultValue, label?, optionsArray?)',
    '  bf = BindFilter(sourceId, field, operator, "$p")',
    '  vw = VisibleWhen(widgetId, "$p", operator, value?)',
    'Components (positional args follow signature order; trailing sourceId string or {"sourceId":"..."} + span 1..12):',
    ...signatures.map((s) => `  ${s.signatureLine}`),
    'Allowed resources:',
    ...policyLines,
  ].join('\n');
  if (content.length > SURFACE_AGENT_LIMITS.maxContractCharacters) {
    throw new Error('Select a smaller Surface catalog');
  }
  return [
    { role: 'system', content },
    { role: 'user', content: request },
  ];
}

export function createOpenUIActionInvocation(
  action: OpenUIActionTag,
  args: readonly JsonValue[],
): OpenUIActionInvocation {
  return Object.freeze({ __openuiAction: true as const, action, args: Object.freeze([...args]) });
}

export function validateOpenUIActionSlot(
  contract: OpenUIActionSlotContract,
  candidate: unknown,
): OpenUIActionValidationResult {
  if (
    !candidate ||
    typeof candidate !== 'object' ||
    Array.isArray(candidate) ||
    (candidate as Record<string, unknown>)['__openuiAction'] !== true
  ) {
    return { ok: false, code: 'spoofed_action', message: `Slot "${contract.slotName}" rejected a non-literal or spoofed action payload` };
  }
  const inv = candidate as OpenUIActionInvocation;
  if (typeof inv.action !== 'string' || !inv.action.startsWith('@') || !Array.isArray(inv.args)) {
    return { ok: false, code: 'spoofed_action', message: `Malformed action invocation on "${contract.slotName}"` };
  }
  if (!contract.allowedActions.includes(inv.action)) {
    return { ok: false, code: 'disallowed_action_kind', message: `Action "${inv.action}" is not permitted in slot "${contract.slotName}" (allowed: ${contract.allowedActions.join(' | ')})` };
  }
  for (const arg of inv.args) {
    if (!isJsonValue(arg)) return { ok: false, code: 'invalid_action_args', message: `Action "${inv.action}" contains non-JSON arguments` };
  }

  if (inv.action === '@Set') {
    if (inv.args.length !== 2 || typeof inv.args[0] !== 'string') {
      return { ok: false, code: 'invalid_action_args', message: '@Set requires ("$param", primitiveValue)' };
    }
    const paramName = inv.args[0].replace(/^\$/u, '');
    if (contract.knownParams) {
      const def = contract.knownParams.get(paramName);
      if (!def) return { ok: false, code: 'invalid_action_args', message: `@Set references undeclared param "$${paramName}"` };
      const check = coerceSurfaceParamValue(def, inv.args[1]);
      if (!check.ok) return { ok: false, code: 'invalid_action_args', message: check.message };
    }
  } else if (inv.action === '@Reset') {
    if (inv.args.length < 1 || !inv.args.every((a) => typeof a === 'string')) {
      return { ok: false, code: 'invalid_action_args', message: '@Reset requires at least one "$param" name' };
    }
    if (contract.knownParams) {
      for (const raw of inv.args as string[]) {
        const name = raw.replace(/^\$/u, '');
        if (!contract.knownParams.has(name)) return { ok: false, code: 'invalid_action_args', message: `@Reset references undeclared param "$${name}"` };
      }
    }
  } else if (inv.action === '@Run') {
    if (inv.args.length < 1 || inv.args.length > 2 || typeof inv.args[0] !== 'string' || !inv.args[0].trim()) {
      return { ok: false, code: 'invalid_action_args', message: '@Run requires (targetId, optionalParamsObject?)' };
    }
    const targetId = inv.args[0].trim();
    if (contract.allowedRunTargets && !contract.allowedRunTargets.includes(targetId)) {
      return { ok: false, code: 'invalid_action_args', message: `@Run target "${targetId}" is not in allowedRunTargets` };
    }
    if (inv.args[1] !== undefined && (!inv.args[1] || typeof inv.args[1] !== 'object' || Array.isArray(inv.args[1]))) {
      return { ok: false, code: 'invalid_action_args', message: '@Run second argument must be a JSON object when provided' };
    }
  } else if (inv.action === '@ToAssistant') {
    if (inv.args.length < 1 || inv.args.length > 2 || typeof inv.args[0] !== 'string' || !inv.args[0].trim()) {
      return { ok: false, code: 'invalid_action_args', message: '@ToAssistant requires (nonEmptyPrompt, optionalContext?)' };
    }
  } else if (inv.action === '@OpenUrl') {
    if (inv.args.length !== 1 || typeof inv.args[0] !== 'string') {
      return { ok: false, code: 'invalid_action_args', message: '@OpenUrl requires a single URL string' };
    }
    const rawUrl = inv.args[0].trim();
    if (rawUrl.startsWith('/')) {
      if (rawUrl.startsWith('//')) return { ok: false, code: 'unsafe_url', message: 'Protocol-relative URLs are forbidden in @OpenUrl' };
    } else {
      let parsed: URL;
      try {
        parsed = new URL(rawUrl);
      } catch {
        return { ok: false, code: 'unsafe_url', message: `Invalid URL in @OpenUrl: ${rawUrl}` };
      }
      if (parsed.protocol !== 'https:') return { ok: false, code: 'unsafe_url', message: `@OpenUrl requires https: or relative path, got ${parsed.protocol}` };
      if (contract.allowedUrlOrigins && !contract.allowedUrlOrigins.includes(parsed.origin)) {
        return { ok: false, code: 'unsafe_url', message: `Origin "${parsed.origin}" is not in allowedUrlOrigins` };
      }
    }
  }

  return { ok: true, invocation: inv };
}

function instantiateCompactWidget(
  sig: CompactWidgetSignature,
  def: SurfaceWidgetDefinition,
  rawArgs: readonly unknown[],
  knownSourceIds?: ReadonlySet<string>,
): SurfaceWidget {
  const args =
    def.getChildWidgetIds !== undefined
      ? rawArgs.map((arg, idx) => (idx === 0 ? arg : resolveOpenUIRefsInWidgetValue(arg, new Map())))
      : rawArgs;
  if (args.length < 1 || typeof args[0] !== 'string' || !args[0].trim()) {
    throw new SurfaceOpenUIError('syntax', `${sig.openUiName} requires a string widget id as its first argument`);
  }
  const id = args[0];
  const second = args[1];
  const firstPropIsObjectInSchema = sig.positionalProps[0]?.typeHint === 'object';
  if (
    second &&
    typeof second === 'object' &&
    !Array.isArray(second) &&
    !isOpenUIRefToken(second) &&
    args.length <= 4 &&
    (!firstPropIsObjectInSchema || sig.positionalProps.length > 1)
  ) {
    if (!isJsonValue(second)) throw new SurfaceOpenUIError('syntax', `${sig.openUiName} props object must be pure JSON`);
    const binding = coerceOpenUIBindingArg(args[2], def.dataKind);
    const span = typeof args[3] === 'number' ? (args[3] as SurfaceGridSpan) : undefined;
    return {
      id,
      type: def.type,
      props: second as JsonObject,
      ...(binding ? { binding } : {}),
      ...(span ? { placement: { columnSpan: span } } : {}),
    };
  }

  const remaining = [...args.slice(1)];
  const requiredCount = sig.positionalProps.filter((p) => p.required).length;
  const isUnambiguousBindingToken = (candidate: unknown): boolean => {
    if (candidate === null) return true;
    if (typeof candidate === 'string') {
      return /^[A-Za-z_][A-Za-z0-9_-]*:\/.+/u.test(candidate.trim()) || Boolean(knownSourceIds?.has(candidate.trim()));
    }
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate) && !isOpenUIRefToken(candidate)) {
      return typeof (candidate as Record<string, unknown>)['sourceId'] === 'string';
    }
    return false;
  };
  let span: SurfaceGridSpan | undefined;
  let binding: SurfaceBinding | undefined;

  if (remaining.length > requiredCount) {
    const last = remaining[remaining.length - 1];
    const slotProp = sig.positionalProps[remaining.length - 1];
    const slotExpectsNumber = slotProp?.typeHint === 'number' || slotProp?.typeHint === 'integer';
    const precededByBinding = remaining.length >= 2 && isUnambiguousBindingToken(remaining[remaining.length - 2]);
    if (
      typeof last === 'number' &&
      Number.isInteger(last) &&
      last >= 1 &&
      last <= 12 &&
      (remaining.length > sig.positionalProps.length || !slotExpectsNumber || precededByBinding)
    ) {
      span = last as SurfaceGridSpan;
      remaining.pop();
    }
  }
  if (
    def.dataKind !== 'none' &&
    remaining.length > requiredCount &&
    (remaining.length > sig.positionalProps.length || isUnambiguousBindingToken(remaining[remaining.length - 1]))
  ) {
    const maybeBind = coerceOpenUIBindingArg(remaining[remaining.length - 1], def.dataKind);
    if (maybeBind || remaining[remaining.length - 1] === null) {
      binding = maybeBind;
      remaining.pop();
    }
  }

  const props: Record<string, JsonValue> = {};
  sig.positionalProps.forEach((p, idx) => {
    if (idx >= remaining.length || remaining[idx] === undefined) return;
    const val = remaining[idx];
    if (val === null) {
      if (p.allowsNull) {
        props[p.name] = null;
      }
      return;
    }
    if (!isJsonValue(val)) {
      throw new SurfaceOpenUIError('syntax', `Positional argument "${p.name}" on ${sig.openUiName} must be JSON`);
    }
    props[p.name] = val;
  });

  return {
    id,
    type: def.type,
    props,
    ...(binding ? { binding } : {}),
    ...(span ? { placement: { columnSpan: span } } : {}),
  };
}

export function parseReactiveOpenUISurface(
  input: string,
  options: {
    readonly catalog: SurfaceCatalog;
    readonly policy: SurfacePolicy;
    readonly actionSlots?: Readonly<Record<string, OpenUIActionSlotContract>>;
  },
): ReactiveOpenUISurfaceResult {
  if (input.length > OPENUI_LIMITS.characters) {
    throw new SurfaceOpenUIError('limit', 'OpenUI Surface program exceeds maximum size');
  }
  const astSafety = auditOpenUIAstSafety(input);
  if (!astSafety.ok) {
    throw new SurfaceOpenUIError('limit', astSafety.message ?? 'OpenUI AST safety limit exceeded');
  }
  const signatures = createCompactOpenUISignatureManifest(options.catalog);
  const sigByOpenUi = new Map(signatures.map((s) => [s.openUiName, s]));
  const defByType = new Map(options.catalog.widgets.map((w) => [w.type, w]));

  const rawLines = input
    .split(/\r?\n/u)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('//'));

  const lines: string[] = [];
  for (let i = 0; i < rawLines.length; i += 1) {
    let current = rawLines[i] ?? '';
    while (i + 1 < rawLines.length && isMultiLineStatementContinuation(current, rawLines.slice(i + 1).join('\n'))) {
      i += 1;
      current = `${current} ${rawLines[i] ?? ''}`;
    }
    lines.push(current);
  }

  if (lines.length === 0 || lines.length > OPENUI_LIMITS.statements) {
    throw new SurfaceOpenUIError('syntax', 'Empty or oversized OpenUI Surface statement list');
  }

  const params = new Map<string, SurfaceParamDefinition>();
  const filterBindings: SurfaceParamFilterBinding[] = [];
  const visibilityBindings: SurfaceWidgetVisibilityBinding[] = [];
  const actionBindings: SurfaceParamActionBinding[] = [];
  const sourcesByVar = new Map<string, SurfaceDataSource>();
  const widgetsByVar = new Map<string, SurfaceWidget>();
  const mutationBindings: Record<string, SurfaceMutationBinding> = {};
  const computedValues: Record<string, unknown> = {};
  const validatedActions: OpenUIActionInvocation[] = [];
  const ternaryAliasExpansion = new Map<string, readonly string[]>();
  let rootCall: ParsedOpenUICall | undefined;

  for (const line of lines) {
    const maybeTernary = parseTopLevelTernaryStatement(line);
    if (maybeTernary && !maybeTernary.lhs.startsWith('$') && maybeTernary.lhs !== 'root') {
      const visPair = compileTernaryConditionToVisibility(maybeTernary.conditionText);
      if (visPair) {
        const knownSourceIds = new Set([...sourcesByVar.values()].map((s) => s.id));
        const expandedVars: string[] = [];
        const compileBranch = (branchExpr: string, suffix: string, cond: typeof visPair.truthy): void => {
          if (branchExpr === 'null') return;
          const branchStmt = parseSharedOpenUIStatement(
            `${maybeTernary.lhs}${suffix} = ${branchExpr}`,
            (tag, args) => createOpenUIActionInvocation(tag, args),
          );
          const bSig = resolveOpenUIWidgetSignature(sigByOpenUi, branchStmt.callee);
          const bDef = bSig ? defByType.get(bSig.widgetType) : undefined;
          if (!bSig || !bDef) {
            throw new SurfaceOpenUIError('unsupported', `Unregistered OpenUI component "${branchStmt.callee}"`);
          }
          const node = instantiateCompactWidget(bSig, bDef, branchStmt.args, knownSourceIds);
          const varKey = `${maybeTernary.lhs}${suffix}`;
          widgetsByVar.set(varKey, node);
          expandedVars.push(varKey);
          visibilityBindings.push({ widgetId: node.id, condition: cond });
        };
        compileBranch(maybeTernary.truthyBranchText, maybeTernary.falsyBranchText === 'null' ? '' : '__truthy', visPair.truthy);
        compileBranch(maybeTernary.falsyBranchText, '__falsy', visPair.falsy);
        if (expandedVars.length > 0) {
          ternaryAliasExpansion.set(maybeTernary.lhs, expandedVars);
        }
        continue;
      }
    }
    const stmt = parseSharedOpenUIStatement(line, (tag, args) => createOpenUIActionInvocation(tag, args));
    if (stmt.callee === 'Query') {
      const compiledQuery = compileControlledOpenUIQuery(stmt.lhs, stmt.args, options.policy);
      sourcesByVar.set(stmt.lhs, compiledQuery.source);
      filterBindings.push(...compiledQuery.filters);
      continue;
    }
    if (stmt.callee === 'Mutation') {
      const compiledMut = compileControlledOpenUIMutation(stmt.args, options.policy);
      mutationBindings[compiledMut.widgetId] = compiledMut.binding;
      continue;
    }
    if (stmt.callee === 'Computed') {
      computedValues[stmt.lhs] = serializeComputedDescriptor(stmt.args[0]);
      continue;
    }

    const paramMatch = PARAM_TOKEN_RE.exec(stmt.lhs);
    if (paramMatch?.[1]) {
      if (stmt.callee !== 'Param') {
        throw new SurfaceOpenUIError('syntax', `State variable "${stmt.lhs}" must be initialized with Param(...)`);
      }
      const name = paramMatch[1];
      if (params.has(name)) throw new SurfaceOpenUIError('syntax', `Duplicate parameter "$${name}"`);
      const [kind, defaultVal, label, enumOpts] = stmt.args;
      if (kind !== 'string' && kind !== 'number' && kind !== 'boolean' && kind !== 'enum') {
        throw new SurfaceOpenUIError('syntax', `Invalid Param kind "${String(kind)}" for "$${name}"`);
      }
      const def: SurfaceParamDefinition = {
        name,
        kind: kind as SurfaceParamKind,
        defaultValue: (defaultVal ?? null) as JsonPrimitive,
        ...(typeof label === 'string' ? { label } : {}),
        ...(Array.isArray(enumOpts) ? { options: enumOpts as JsonPrimitive[] } : {}),
      };
      const coerced = coerceSurfaceParamValue(def, def.defaultValue);
      if (!coerced.ok) throw new SurfaceOpenUIError('invalid_surface', coerced.message);
      params.set(name, def);
      continue;
    }

    if (stmt.lhs === 'root') {
      if (stmt.callee !== 'Surface' || rootCall) {
        throw new SurfaceOpenUIError('syntax', 'Exactly one root = Surface(...) declaration is required');
      }
      rootCall = stmt;
      continue;
    }

    if (stmt.callee === 'Source') {
      const raw = stmt.args[0];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw) || isOpenUIRefToken(raw) || !isJsonValue(raw)) {
        throw new SurfaceOpenUIError('syntax', 'Source(...) expects a JSON source object');
      }
      sourcesByVar.set(stmt.lhs, raw as unknown as SurfaceDataSource);
      continue;
    }

    if (stmt.callee === 'BindFilter') {
      const [sourceId, field, operator, rawParam] = stmt.args;
      if (
        typeof sourceId !== 'string' ||
        typeof field !== 'string' ||
        typeof operator !== 'string' ||
        !FILTER_OPERATORS.has(operator as SurfaceParamFilterOperator) ||
        typeof rawParam !== 'string'
      ) {
        throw new SurfaceOpenUIError('syntax', 'BindFilter requires (sourceId, field, operator, "$param")');
      }
      filterBindings.push({
        sourceId,
        field,
        operator: operator as SurfaceParamFilterOperator,
        paramName: rawParam.replace(/^\$/u, ''),
      });
      continue;
    }

    if (stmt.callee === 'VisibleWhen') {
      const [widgetId, rawParam, operator, condVal] = stmt.args;
      if (
        typeof widgetId !== 'string' ||
        typeof rawParam !== 'string' ||
        typeof operator !== 'string' ||
        !VISIBILITY_OPERATORS.has(operator as SurfaceVisibilityOperator)
      ) {
        throw new SurfaceOpenUIError('syntax', 'VisibleWhen requires (widgetId, "$param", operator, value?)');
      }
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
      continue;
    }

    if (stmt.callee === 'OnSelect') {
      const [widgetId, payloadField, rawParam, toggleFlag] = stmt.args;
      if (
        typeof widgetId !== 'string' ||
        typeof payloadField !== 'string' ||
        typeof rawParam !== 'string' ||
        !rawParam.trim()
      ) {
        throw new SurfaceOpenUIError('syntax', 'OnSelect requires (widgetId, field, "$param", toggleOnRepeat?)');
      }
      actionBindings.push({
        widgetId,
        event: 'select-record',
        paramMap: { [payloadField]: rawParam.replace(/^\$/u, '') },
        toggleOnRepeat: typeof toggleFlag === 'boolean' ? toggleFlag : true,
      });
      continue;
    }

    if (stmt.callee === 'BindAction') {
      const [widgetId, event, paramMap, toggleFlag] = stmt.args;
      if (
        typeof widgetId !== 'string' ||
        (event !== 'select-record' && event !== 'submit-values') ||
        !paramMap ||
        typeof paramMap !== 'object' ||
        Array.isArray(paramMap) ||
        isOpenUIRefToken(paramMap)
      ) {
        throw new SurfaceOpenUIError('syntax', 'BindAction requires (widgetId, "select-record"|"submit-values", paramMap)');
      }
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
      continue;
    }

    if (stmt.callee === 'TriggerSlot') {
      const [slotKey, actionCandidate] = stmt.args;
      if (typeof slotKey !== 'string') {
        throw new SurfaceOpenUIError('syntax', 'TriggerSlot requires (slotKey, @Action(...) | Action([...]))');
      }
      const baseContract = options.actionSlots?.[slotKey];
      if (!baseContract) {
        throw new SurfaceOpenUIError('unsupported', `Unregistered action slot "${slotKey}"`);
      }
      const verdict = validateActionOrSequenceCandidate(actionCandidate, (single) =>
        validateOpenUIActionSlot({ ...baseContract, knownParams: params }, single),
      );
      if (!verdict.ok) {
        throw new SurfaceOpenUIError('invalid_surface', `${verdict.code}: ${verdict.message}`);
      }
      validatedActions.push(...verdict.invocations);
      continue;
    }

    if (OPENUI_CONTROL_MACROS.has(stmt.callee)) {
      if (!defByType.has('surface-form')) {
        throw new SurfaceOpenUIError('unsupported', `${stmt.callee} requires surface-form in the SurfaceCatalog`);
      }
      const compiled = compileBidirectionalControlMacro(stmt.callee, stmt.args, params);
      widgetsByVar.set(stmt.lhs, compiled.widget);
      actionBindings.push(compiled.actionBinding);
      continue;
    }
    const sig = resolveOpenUIWidgetSignature(sigByOpenUi, stmt.callee);
    const def = sig ? defByType.get(sig.widgetType) : undefined;
    if (!sig || !def) {
      throw new SurfaceOpenUIError('unsupported', `Unregistered OpenUI component "${stmt.callee}"`);
    }
    const knownSourceIds = new Set([...sourcesByVar.values()].map((s) => s.id));
    widgetsByVar.set(stmt.lhs, instantiateCompactWidget(sig, def, stmt.args, knownSourceIds));
  }

  if (!rootCall) {
    throw new SurfaceOpenUIError('syntax', 'Missing root = Surface(...) declaration');
  }
  const [surfaceId, title, rawSources, rawWidgets, gap] = rootCall.args;
  if (typeof surfaceId !== 'string' || typeof title !== 'string' || !Array.isArray(rawSources) || !Array.isArray(rawWidgets)) {
    throw new SurfaceOpenUIError('syntax', 'Surface requires (surfaceId, title, [sources], [widgets], gap?)');
  }

  const dataSources: SurfaceDataSource[] = rawSources.map((ref) => {
    const found = isOpenUIRefToken(ref) ? sourcesByVar.get(ref.__ref) : undefined;
    if (!found) {
      throw new SurfaceOpenUIError('syntax', `Unresolved Source reference "${isOpenUIRefToken(ref) ? ref.__ref : String(ref)}"`);
    }
    return found;
  });

  const visByWidget = new Map(visibilityBindings.map((v) => [v.widgetId, v.condition]));
  const widgetVarToId = new Map<string, string>();
  for (const [k, w] of widgetsByVar) widgetVarToId.set(k, w.id);
  const defByTypeMap = new Map(options.catalog.widgets.map((w) => [w.type, w]));
  const expandedWidgetRefs = rawWidgets.flatMap((ref) => {
    if (!isOpenUIRefToken(ref)) throw new SurfaceOpenUIError('syntax', `Unresolved Widget reference "${String(ref)}"`);
    return ternaryAliasExpansion.get(ref.__ref) ?? [ref.__ref];
  });
  const widgets: SurfaceWidget[] = expandedWidgetRefs.map((varName) => {
    const rawBase = widgetsByVar.get(varName);
    if (!rawBase) {
      throw new SurfaceOpenUIError('syntax', `Unresolved Widget reference "${varName}"`);
    }
    const base = remapContainerWidgetVarIds(rawBase, defByTypeMap.get(rawBase.type), widgetVarToId);
    const cond = visByWidget.get(base.id);
    return cond ? { ...base, visibleWhen: cond } : base;
  });

  const candidateSpec: SurfaceSpec = {
    schemaVersion: SURFACE_SCHEMA_VERSION,
    catalogVersion: options.catalog.version,
    surfaceId,
    title,
    layout: {
      type: 'grid',
      columns: 12,
      ...(gap === 'sm' || gap === 'md' || gap === 'lg' ? { gap } : {}),
    },
    dataSources,
    widgets,
  };

  const specCheck = validateSurfaceSpec(candidateSpec, options.catalog, options.policy);
  if (!specCheck.ok) {
    throw new SurfaceOpenUIError(
      'invalid_surface',
      specCheck.issues.map((i) => `${i.code}:${i.path}`).join(', '),
    );
  }

  const paramBindings: SurfaceParamBindingsSpec = {
    params: [...params.values()],
    ...(filterBindings.length > 0 ? { filters: filterBindings } : {}),
    ...(actionBindings.length > 0 ? { actions: actionBindings } : {}),
    ...(visibilityBindings.length > 0 ? { visibility: visibilityBindings } : {}),
  };

  const paramIssues = validateSurfaceParamBindings(specCheck.value, paramBindings, options.policy);
  if (paramIssues.length > 0) {
    throw new SurfaceOpenUIError(
      'invalid_surface',
      paramIssues.map((i) => `${i.code}:${i.path}:${i.message}`).join(', '),
    );
  }

  return {
    spec: specCheck.value,
    paramBindings,
    validatedActions,
    ...(Object.keys(mutationBindings).length > 0 ? { mutationBindings } : {}),
    ...(Object.keys(computedValues).length > 0 ? { computedValues } : {}),
  };
}
