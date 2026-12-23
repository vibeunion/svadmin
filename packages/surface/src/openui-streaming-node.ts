import { isJsonValue } from './json.js';
import {
  createOpenUIActionInvocation,
  type CompactWidgetSignature,
} from './openui-compact.js';
import {
  coerceOpenUIBindingArg,
  isOpenUIRefToken,
  parseSharedOpenUIStatement,
  type ParsedOpenUICall,
} from './openui-controlled-ast.js';
import {
  createIncrementalOpenUIDeltaLexer,
  hasIncompleteTrailingParamToken,
  maskIncompleteTrailingParamToken,
} from './openui-delta-lexer.js';
import { isMultiLineStatementContinuation } from './openui-lang-v1.js';
import {
  remapContainerWidgetVarIds,
  resolveOpenUIRefsInWidgetValue,
} from './openui-nested-containers.js';
import {
  extractPartialStreamingWidget,
  type PartialStreamingWidgetSnapshot,
} from './streaming-partial.js';
import type {
  JsonObject,
  JsonValue,
  SurfaceBinding,
  SurfaceGridSpan,
  SurfaceWidget,
  SurfaceWidgetDefinition,
} from './types.js';
import { SurfaceOpenUIError } from './workflows/openui-guard.js';

export { remapContainerWidgetVarIds };

export function splitBalancedOpenUIStatements(buffer: string): {
  readonly completed: readonly string[];
  readonly pendingBuffer: string;
} {
  const lexer = createIncrementalOpenUIDeltaLexer();
  lexer.push(buffer);
  const snap = lexer.getSnapshot();
  if (
    snap.pendingBuffer &&
    !hasIncompleteTrailingParamToken(snap.pendingBuffer) &&
    !isMultiLineStatementContinuation(snap.pendingBuffer, '') &&
    /^\$[A-Za-z_][A-Za-z0-9_]{0,63}\s*=\s*-?\d+(?:\.\d+)?$/u.test(snap.pendingBuffer)
  ) {
    return {
      completed: [...snap.completed, snap.pendingBuffer],
      pendingBuffer: '',
    };
  }
  return {
    completed: snap.completed,
    pendingBuffer: snap.pendingBuffer,
  };
}

export function parseOpenUIStatement(statementText: string): ParsedOpenUICall {
  return parseSharedOpenUIStatement(statementText, (tag, args) =>
    createOpenUIActionInvocation(tag, args),
  );
}

export function instantiateCompactWidgetNode(
  sig: CompactWidgetSignature,
  def: SurfaceWidgetDefinition,
  rawArgs: readonly unknown[],
  knownSourceIds?: ReadonlySet<string>,
  widgetVarToId?: ReadonlyMap<string, string>,
): SurfaceWidget {
  const args =
    def.getChildWidgetIds !== undefined
      ? rawArgs.map((arg, idx) =>
          idx === 0 ? arg : resolveOpenUIRefsInWidgetValue(arg, widgetVarToId ?? new Map()),
        )
      : rawArgs;

  if (args.length < 1 || typeof args[0] !== 'string' || !args[0].trim()) {
    throw new SurfaceOpenUIError(
      'syntax',
      `${sig.openUiName} requires a string widget id as its first argument`,
    );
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
    if (!isJsonValue(second)) {
      throw new SurfaceOpenUIError('syntax', `${sig.openUiName} props object must be pure JSON`);
    }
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
  const requiredCount = sig.positionalProps.filter((p) => p.required).length;
  const remaining = [...args.slice(1)];
  let span: SurfaceGridSpan | undefined;
  let binding: SurfaceBinding | undefined;
  if (remaining.length > requiredCount) {
    const last = remaining[remaining.length - 1];
    const propAtSlot = sig.positionalProps[remaining.length - 1];
    const slotAcceptsNumber = Boolean(propAtSlot && propAtSlot.typeHint.includes('number'));
    if (
      typeof last === 'number' &&
      Number.isInteger(last) &&
      last >= 1 &&
      last <= 12 &&
      (remaining.length > sig.positionalProps.length || !slotAcceptsNumber)
    ) {
      span = last as SurfaceGridSpan;
      remaining.pop();
    }
  }
  if (def.dataKind !== 'none' && remaining.length > requiredCount) {
    const last = remaining[remaining.length - 1];
    const isExplicitSourceMatch =
      (typeof last === 'string' && (last.includes(':') || Boolean(knownSourceIds?.has(last)))) ||
      (typeof last === 'object' &&
        last !== null &&
        !Array.isArray(last) &&
        !isOpenUIRefToken(last) &&
        'sourceId' in last);
    if (remaining.length > sig.positionalProps.length || isExplicitSourceMatch) {
      const maybeBind = coerceOpenUIBindingArg(last, def.dataKind);
      if (maybeBind || last === null) {
        binding = maybeBind;
        remaining.pop();
      }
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
      throw new SurfaceOpenUIError(
        'syntax',
        `Positional argument "${p.name}" on ${sig.openUiName} must be JSON`,
      );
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

export function extractInFlightOpenUIPartialWidget(
  pendingBuffer: string,
): PartialStreamingWidgetSnapshot | null {
  const safeBuffer = maskIncompleteTrailingParamToken(pendingBuffer);
  const structured = extractPartialStreamingWidget(safeBuffer);
  if (structured) return structured;
  const trimmed = safeBuffer.trim();
  if (!trimmed) return null;
  const header =
    /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([A-Z][A-Za-z0-9]*)\s*\(\s*"([^"\\]{1,64})"(?:\s*,\s*"([^"\\]{0,80}))?/u.exec(
      trimmed,
    );
  if (!header?.[1] || !header[2] || !header[3] || header[2] === 'Surface' || header[2] === 'Source') {
    return null;
  }
  const ref = header[1];
  const callee = header[2];
  const widgetId = header[3];
  const partialTitle = header[4]?.trim() || `${callee} (${widgetId})`;
  const widgetType = callee === 'ResourceTable' || callee === 'Table'
    ? 'resource-table'
    : callee === 'BarChart'
      ? 'bar-chart'
      : callee === 'LineChart'
        ? 'line-chart'
        : callee === 'AreaChart'
          ? 'area-chart'
          : callee === 'PieChart'
            ? 'pie-chart'
            : callee === 'StepsProgress'
              ? 'steps-progress'
              : callee === 'Carousel' || callee === 'CarouselDeck'
                ? 'carousel-deck'
                : 'surface-form';
  return {
    ref,
    widgetId,
    widgetType,
    title: partialTitle,
    items: [{ name: widgetId, field: widgetId, label: partialTitle }],
    streamingIncomplete: true,
  };
}
