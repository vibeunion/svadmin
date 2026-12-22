/**
 * Horizon-13: Bidirectional A2UI v1.0 <-> OpenUI Lang Protocol Bridge.
 *
 * Compiles OpenUI Lang / `SurfaceSpec` into A2UI v1.0 messages (`createSurface`,
 * `updateComponents`, `updateDataModel`, optional `deleteSurface`) and reconstructs
 * OpenUI Lang programs + `@Run` / `@Set` / `@ToAssistant` actions from A2UI envelopes.
 */

import { createOpenUIActionInvocation, type OpenUIActionInvocation, type OpenUIActionTag } from './openui-compact.js';
import type { SurfaceParamValues } from './reactive-params.js';
import type { JsonObject, JsonPrimitive, JsonValue, SurfaceCatalog, SurfacePolicy } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export type A2UIV1MessageType = 'createSurface' | 'updateComponents' | 'updateDataModel' | 'deleteSurface' | 'userAction';

export interface A2UIV1Component {
  readonly id: string;
  readonly component: string;
  readonly props?: JsonObject;
  readonly dataPointer?: string | null;
  readonly span?: number;
  readonly binding?: JsonObject;
}

export interface A2UIV1Message {
  readonly version: '1.0';
  readonly type: A2UIV1MessageType;
  readonly surfaceId: string;
  readonly title?: string;
  readonly catalogId?: string;
  readonly columns?: number;
  readonly components?: readonly A2UIV1Component[] | Readonly<Record<string, A2UIV1Component>>;
  readonly operations?: readonly Readonly<Record<string, unknown>>[];
  readonly dataModel?: Readonly<Record<string, JsonValue>>;
  readonly surface?: Readonly<Record<string, unknown>>;
  readonly context?: Readonly<Record<string, JsonValue>>;
  readonly widgetId?: string;
  readonly actionName?: string;
  readonly [key: string]: unknown;
}

export interface CompileOpenUIA2UIOptions {
  readonly catalog?: SurfaceCatalog;
  readonly policy?: SurfacePolicy;
  readonly catalogId?: string;
  readonly includeDeleteSurface?: boolean;
}

export interface ParseA2UIOpenUIOptions {
  readonly surfaceId?: string;
}

export interface TranslatedA2UIUserAction {
  readonly action: OpenUIActionTag;
  readonly args: readonly JsonValue[];
  readonly invocation: OpenUIActionInvocation;
  readonly surfaceId: string;
  readonly widgetId: string;
  readonly context: Readonly<Record<string, JsonValue>>;
  readonly openuiAction: string;
  readonly statement: string;
}

function formatArgsLiteral(args: readonly JsonValue[]): string {
  return args.map((a) => JSON.stringify(a)).join(', ');
}

/** Translates an A2UI `userAction` envelope into a scoped OpenUI action invocation. */
export function translateA2UIUserActionToOpenUI(
  messageOrEnvelope: A2UIV1Message | Readonly<Record<string, unknown>>,
): TranslatedA2UIUserAction {
  const rec = messageOrEnvelope as Record<string, unknown>;
  const surfaceId = typeof rec['surfaceId'] === 'string' ? rec['surfaceId'] : 'a2ui_surface';
  const widgetId = typeof rec['widgetId'] === 'string' ? rec['widgetId']
    : typeof rec['componentId'] === 'string' ? rec['componentId'] : '';
  const actionName = typeof rec['actionName'] === 'string' && rec['actionName'].trim()
    ? rec['actionName'].trim()
    : typeof rec['action'] === 'string' && rec['action'].trim() ? rec['action'].trim() : 'continue_conversation';
  const rawContext = rec['context'] && typeof rec['context'] === 'object' && !Array.isArray(rec['context'])
    ? rec['context'] as Record<string, unknown>
    : {};
  const context: Record<string, JsonValue> = {};
  for (const [k, v] of Object.entries(rawContext)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    try {
      const sanitized = JSON.parse(JSON.stringify(v)) as JsonValue;
      context[k] = sanitized;
    } catch {
      // ignore non-JSON context entry
    }
  }
  let action: OpenUIActionTag;
  let args: JsonValue[];
  if (actionName.startsWith('@')) {
    action = actionName as OpenUIActionTag;
    if (action === '@ToAssistant') {
      const prompt = typeof context['prompt'] === 'string' ? context['prompt'] : actionName;
      args = [prompt, context];
    } else if (action === '@Set') {
      const key = typeof context['param'] === 'string' ? context['param'] : typeof context['field'] === 'string' ? context['field'] : 'value';
      const val = Object.prototype.hasOwnProperty.call(context, 'value') ? context['value'] ?? null : null;
      args = [`$${key.replace(/^\$/u, '')}`, val];
    } else if (Array.isArray(rec['args'])) {
      args = rec['args'] as JsonValue[];
    } else {
      args = [context];
    }
  } else if (actionName === 'continue_conversation' || actionName === 'toAssistant' || actionName === 'ToAssistant') {
    action = '@ToAssistant';
    const prompt = typeof context['prompt'] === 'string' ? context['prompt']
      : typeof rec['prompt'] === 'string' ? rec['prompt'] : 'Continue conversation';
    args = [prompt, context];
  } else {
    action = '@Run';
    args = [actionName, { ...context, ...(widgetId ? { widgetId } : {}) }];
  }
  const invocation = createOpenUIActionInvocation(action, args);
  const callText = `${action}(${formatArgsLiteral(args)})`;
  return {
    action,
    args,
    invocation,
    surfaceId,
    widgetId,
    context,
    openuiAction: callText,
    statement: `act = ${callText}`,
  };
}

/** Helper to compute a `dataModel` patch from a primitive param bag. */
export function buildA2UIParamDataModel(params: SurfaceParamValues): Record<string, JsonValue> {
  const out: Record<string, JsonValue> = {};
  for (const [k, v] of Object.entries(params)) {
    if (!FORBIDDEN_KEYS.has(k) && (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')) {
      out[k] = v as JsonPrimitive;
    }
  }
  return out;
}

export { compileOpenUIToA2UIMessages, parseA2UIMessagesToOpenUI } from './openui-a2ui-codec.js';
