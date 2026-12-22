/**
 * 12-Column Trailing Orphan Auto-Span Packer, Per-Prop `pendingProps` Streaming Shimmer,
 * Span-Offset Bidirectional Code/Canvas Patcher (Preserving `Query`/`Mutation`/Comments) &
 * Browser-Safe OpenTelemetry / W3C `traceparent` Telemetry Bridge
 * (`@svadmin/surface/openui` — Horizon-9 `h9-4`).
 */

import { createCompactOpenUISignatureManifest } from './openui-compact.js';
import { createIncrementalOpenUIDeltaLexer } from './openui-delta-lexer.js';
import type { JsonValue, SurfaceCatalog, SurfaceGridSpan } from './types.js';
import { parseOpenUIStatement } from './openui-streaming.js';
import { patchOpenUIStatementInPlace, type InPlaceOpenUIPatchResult } from './openui-grid-telemetry.js';
export * from './openui-grid-telemetry.js';

/**
 * Bidirectional Canvas -> Code surgical editor: updates a widget's positional or JSON prop
 * (or `columnSpan`) by `widgetId` directly inside raw OpenUI Lang text without touching
 * `Query()`, `Mutation()`, or comments.
 */
export function updateOpenUIWidgetPropInSource(options: {
  readonly programSource: string;
  readonly widgetId: string;
  readonly catalog: SurfaceCatalog;
  readonly propUpdates?: Readonly<Record<string, JsonValue>>;
  readonly columnSpan?: SurfaceGridSpan;
}): InPlaceOpenUIPatchResult {
  const lexer = createIncrementalOpenUIDeltaLexer();
  lexer.push(options.programSource);
  const snap = lexer.finish();
  const signatures = createCompactOpenUISignatureManifest(options.catalog);
  const sigByOpenUi = new Map(signatures.map((s) => [s.openUiName, s]));

  for (const span of snap.spans) {
    if (!span.lhs || span.lhs === 'root' || span.lhs.startsWith('$')) continue;
    let parsed;
    try {
      parsed = parseOpenUIStatement(span.text);
    } catch {
      continue;
    }
    const sig = sigByOpenUi.get(parsed.callee);
    if (!sig || parsed.args[0] !== options.widgetId) continue;

    const args = [...parsed.args];
    const second = args[1];
    const isObjectMode =
      Boolean(second) &&
      typeof second === 'object' &&
      !Array.isArray(second) &&
      !('__ref' in (second as Record<string, unknown>)) &&
      (sig.positionalProps[0]?.typeHint !== 'object' || sig.positionalProps.length > 1);

    if (isObjectMode) {
      const nextProps = { ...(second as Record<string, JsonValue>), ...(options.propUpdates ?? {}) };
      args[1] = nextProps;
      if (options.columnSpan !== undefined) {
        if (args.length < 3) args.push(null);
        args[3] = options.columnSpan;
      }
    } else {
      if (options.propUpdates) {
        for (const [propKey, propVal] of Object.entries(options.propUpdates)) {
          const posIdx = sig.positionalProps.findIndex((p) => p.name === propKey);
          if (posIdx >= 0) {
            const argIdx = posIdx + 1;
            while (args.length <= argIdx) args.push(null);
            args[argIdx] = propVal;
          }
        }
      }
      if (options.columnSpan !== undefined) {
        const last = args[args.length - 1];
        if (typeof last === 'number' && Number.isInteger(last) && last >= 1 && last <= 12 && args.length > sig.positionalProps.length + 1) {
          args[args.length - 1] = options.columnSpan;
        } else {
          args.push(options.columnSpan);
        }
      }
    }

    const serializedArgs = args
      .map((a) => {
        if (a && typeof a === 'object' && '__ref' in (a as Record<string, unknown>)) {
          return String((a as { __ref: unknown }).__ref);
        }
        return JSON.stringify(a);
      })
      .join(', ');
    const replacement = `${span.lhs} = ${parsed.callee}(${serializedArgs})`;
    return patchOpenUIStatementInPlace(options.programSource, span.lhs, replacement);
  }

  return {
    ok: false,
    updatedSource: options.programSource,
    patchedLhs: null,
  };
}
