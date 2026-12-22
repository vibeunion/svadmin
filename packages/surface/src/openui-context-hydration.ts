/**
 * Horizon-13 `h13-9`: Live OpenUI Context Hydration & `@ToAssistant` / `continue_conversation` Context Packaging.
 *
 * Persists and restores `formValues`, `stateParams`, and `dirtyFields` inside the OpenUI 1.0
 * stored-message `]]>openui:context` envelope while keeping legacy `params` / `formDrafts` /
 * `dirtyBindings` aliases fully compatible.
 */

import type { OpenUIActionInvocation } from './openui-compact.js';
import { parseOpenUIV1Message, type OpenUIV1PersistedContext } from './openui-v1-envelope.js';
import type { SurfaceParamValues } from './reactive-params.js';
import type { JsonObject, JsonPrimitive, JsonValue } from './types.js';

export interface OpenUILiveContext {
  readonly surfaceId?: string;
  readonly formValues: Readonly<Record<string, JsonValue>>;
  readonly stateParams: SurfaceParamValues;
  readonly dirtyFields: readonly string[];
  readonly revision?: number;
}

export interface OpenUILiveContextInput {
  readonly surfaceId?: string;
  readonly formValues?: Readonly<Record<string, JsonValue>>;
  readonly stateParams?: SurfaceParamValues;
  readonly params?: SurfaceParamValues;
  readonly dirtyFields?: readonly string[];
  readonly dirtyBindings?: readonly string[];
  readonly formDrafts?: Readonly<Record<string, JsonObject>>;
  readonly revision?: number;
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

function sanitizeJsonValue(value: unknown, depth = 0): JsonValue {
  if (depth > 32) return null;
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (Array.isArray(value)) return value.map((item) => sanitizeJsonValue(item, depth + 1));
  if (value && typeof value === 'object') {
    const out: Record<string, JsonValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!FORBIDDEN_KEYS.has(k)) out[k] = sanitizeJsonValue(v, depth + 1);
    }
    return out;
  }
  return null;
}

function sanitizeFormValues(raw: unknown): Record<string, JsonValue> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, JsonValue> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    out[k] = sanitizeJsonValue(v);
  }
  return out;
}

function sanitizeParams(raw: unknown): Record<string, JsonPrimitive> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, JsonPrimitive> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') out[k] = v;
  }
  return out;
}

function sanitizeFieldList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed.slice(0, 128));
  }
  return out;
}

/** Serializes live UI context into the OpenUI 1.0 persisted `context` envelope shape. */
export function serializeOpenUILiveContext(input: OpenUILiveContextInput = {}): OpenUIV1PersistedContext {
  const formValues = sanitizeFormValues(input.formValues);
  const rawState = input.stateParams ?? input.params;
  const stateParams = sanitizeParams(rawState);
  const dirtyFields = sanitizeFieldList(input.dirtyFields ?? input.dirtyBindings);
  return {
    ...(input.surfaceId ? { surfaceId: input.surfaceId } : {}),
    params: stateParams,
    formDrafts: formValues as unknown as Record<string, JsonObject>,
    dirtyBindings: dirtyFields,
    ...(input.revision !== undefined ? { revision: input.revision } : {}),
    ...(Object.keys(formValues).length > 0 ? { formValues } : {}),
    stateParams,
    dirtyFields,
  };
}

/** Restores live UI context from a parsed context envelope or a raw stored message string. */
export function hydrateOpenUILiveContext(
  contextOrStoredMessage: OpenUIV1PersistedContext | string | null | undefined,
): OpenUILiveContext {
  let ctx: OpenUIV1PersistedContext | null | undefined;
  if (typeof contextOrStoredMessage === 'string') {
    const parsed = parseOpenUIV1Message(contextOrStoredMessage);
    ctx = parsed.context ?? { params: parsed.initialState };
  } else {
    ctx = contextOrStoredMessage;
  }
  if (!ctx) {
    return { formValues: {}, stateParams: {}, dirtyFields: [] };
  }
  const rawForm = ctx.formValues ?? (ctx.formDrafts as unknown);
  const formValues = sanitizeFormValues(rawForm);
  const stateParams = sanitizeParams(ctx.stateParams ?? ctx.params);
  const dirtyFields = sanitizeFieldList(ctx.dirtyFields ?? ctx.dirtyBindings);
  return {
    ...(ctx.surfaceId ? { surfaceId: ctx.surfaceId } : {}),
    formValues,
    stateParams,
    dirtyFields,
    ...(ctx.revision !== undefined ? { revision: ctx.revision } : {}),
  };
}

export interface OpenUIToAssistantPayload {
  readonly prompt: string;
  readonly action: '@ToAssistant';
  readonly type: 'continue_conversation';
  readonly continue_conversation: true;
  readonly context: {
    readonly formValues: Readonly<Record<string, JsonValue>>;
    readonly stateParams: SurfaceParamValues;
    readonly dirtyFields: readonly string[];
    readonly params: SurfaceParamValues;
    readonly extra?: JsonValue;
  };
}

export type BuildToAssistantActionPayloadInput =
  | string
  | OpenUIActionInvocation
  | {
      readonly prompt?: string;
      readonly invocation?: OpenUIActionInvocation;
      readonly liveContext?: OpenUILiveContextInput;
      readonly formValues?: Readonly<Record<string, JsonValue>>;
      readonly stateParams?: SurfaceParamValues;
      readonly params?: SurfaceParamValues;
      readonly dirtyFields?: readonly string[];
      readonly dirtyBindings?: readonly string[];
      readonly extra?: JsonValue;
    };

/**
 * Builds a `@ToAssistant` / `continue_conversation` payload that automatically attaches the
 * current `{ formValues, stateParams, dirtyFields }` context envelope.
 */
export function buildToAssistantActionPayload(
  promptOrInvocation: BuildToAssistantActionPayloadInput,
  contextOrOptions?: OpenUILiveContextInput & { readonly extra?: JsonValue },
  maybeExtra?: JsonValue,
): OpenUIToAssistantPayload {
  let prompt = '';
  let extra = maybeExtra;
  let source: OpenUILiveContextInput = contextOrOptions ?? {};

  if (typeof promptOrInvocation === 'string') {
    prompt = promptOrInvocation.trim();
  } else if (promptOrInvocation && typeof promptOrInvocation === 'object') {
    const rec = promptOrInvocation as Record<string, unknown>;
    if (Array.isArray(rec['args']) && rec['action'] === '@ToAssistant') {
      const inv = promptOrInvocation as OpenUIActionInvocation;
      prompt = typeof inv.args[0] === 'string' ? inv.args[0].trim() : '';
      if (inv.args[1] !== undefined) extra = inv.args[1];
    } else {
      const obj = promptOrInvocation as Exclude<BuildToAssistantActionPayloadInput, string | OpenUIActionInvocation>;
      if (obj.invocation) {
        const inv = obj.invocation;
        prompt = typeof inv.args[0] === 'string' ? inv.args[0].trim() : '';
        if (inv.args[1] !== undefined) extra = inv.args[1];
      } else if (typeof obj.prompt === 'string') {
        prompt = obj.prompt.trim();
      }
      if (obj.extra !== undefined) extra = obj.extra;
      if (obj.liveContext) source = { ...obj.liveContext, ...source };
      source = {
        ...source,
        ...(obj.formValues ? { formValues: obj.formValues } : {}),
        ...(obj.stateParams ? { stateParams: obj.stateParams } : {}),
        ...(obj.params ? { params: obj.params } : {}),
        ...(obj.dirtyFields ? { dirtyFields: obj.dirtyFields } : {}),
        ...(obj.dirtyBindings ? { dirtyBindings: obj.dirtyBindings } : {}),
      };
    }
  }
  if (contextOrOptions && typeof contextOrOptions === 'object' && 'extra' in contextOrOptions && contextOrOptions.extra !== undefined) {
    extra = contextOrOptions.extra;
  }
  const live = hydrateOpenUILiveContext(serializeOpenUILiveContext(source));
  return {
    prompt,
    action: '@ToAssistant',
    type: 'continue_conversation',
    continue_conversation: true,
    context: {
      formValues: live.formValues,
      stateParams: live.stateParams,
      dirtyFields: live.dirtyFields,
      params: live.stateParams,
      ...(extra !== undefined ? { extra } : {}),
    },
  };
}
