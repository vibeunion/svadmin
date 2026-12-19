/**
 * 单组件内部的半闭合流式字段/列渐进提取器（Intra-Widget Partial Prop Streaming）。
 *
 * 当大模型正在流式输出 `tbl = ResourceTable("orders_tbl", {"title":"Orders","columns":[{"field":"id","label":"ID"}, ...`
 * 或 `frm = SurfaceForm("edit_frm", {"title":"Quick Filter","fields":[{"name":"status","label":"Status","kind":"text"}, ...`
 * 且整行尚未闭合 `)` 时，安全提取已完整闭合的 `columns[0..k]` 或 `fields[0..k]` 子对象，
 * 在通过危险属性与策略字段白名单校验的前提下，让组件提前流式注水并在尾部渲染行内脉冲骨架占位。
 */
import { DSL_FORBIDDEN_KEYS } from './dsl-lexer.js';
import type { JsonObject } from './types.js';

export interface PartialStreamingWidgetSnapshot {
  readonly ref: string;
  readonly widgetId: string;
  readonly widgetType: 'resource-table' | 'surface-form';
  readonly title: string;
  /** 已完整闭合的列或字段对象列表。 */
  readonly items: readonly JsonObject[];
  /** 标记当前数组仍处于流式未闭合状态，通知 UI 在末尾渲染脉冲占位列/字段。 */
  readonly streamingIncomplete: true;
}

const FORBIDDEN_STREAM_PROPS = new Set(['href', 'html', 'innerHTML', 'src', 'url']);

function containsUnsafeKey(obj: Record<string, unknown>): boolean {
  for (const [k, v] of Object.entries(obj)) {
    if (DSL_FORBIDDEN_KEYS.has(k) || FORBIDDEN_STREAM_PROPS.has(k) || k.startsWith('on')) {
      return true;
    }
    if (v && typeof v === 'object' && !Array.isArray(v) && containsUnsafeKey(v as Record<string, unknown>)) {
      return true;
    }
  }
  return false;
}

function extractClosedJsonObjectsFromArrayPrefix(arrayBodyPrefix: string): JsonObject[] {
  const results: JsonObject[] = [];
  let inString = false;
  let escaped = false;
  let braceDepth = 0;
  let objStart = -1;

  for (let i = 0; i < arrayBodyPrefix.length; i += 1) {
    const ch = arrayBodyPrefix.charAt(i);
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === ']' && braceDepth === 0) {
      break;
    }
    if (ch === '{') {
      if (braceDepth === 0) objStart = i;
      braceDepth += 1;
    } else if (ch === '}') {
      braceDepth -= 1;
      if (braceDepth === 0 && objStart >= 0) {
        const slice = arrayBodyPrefix.slice(objStart, i + 1);
        objStart = -1;
        try {
          const parsed: unknown = JSON.parse(slice);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            if (!containsUnsafeKey(parsed as Record<string, unknown>)) {
              results.push(parsed as JsonObject);
            }
          }
        } catch {
          // 忽略尚未闭合或格式残缺的尾部对象
        }
      }
    }
  }
  return results;
}

/**
 * 从当前尚未换行闭合的 `surface-dsl` 行缓冲区中安全提取半闭合的表格列或表单字段快照。
 */
export function extractPartialStreamingWidget(
  pendingLineBuffer: string,
): PartialStreamingWidgetSnapshot | null {
  const trimmed = pendingLineBuffer.trim();
  if (!trimmed) return null;

  const headerMatch =
    /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(ResourceTable|SurfaceForm)\s*\(\s*"([^"\\]{1,64})"\s*,\s*\{/u.exec(
      trimmed,
    );
  if (!headerMatch) return null;

  const ref = headerMatch[1];
  const callName = headerMatch[2];
  const widgetId = headerMatch[3];
  if (!ref || !callName || !widgetId) return null;

  const propsPrefix = trimmed.slice(headerMatch[0].length - 1);
  if (/\b(?:__proto__|prototype|constructor|innerHTML|href|src|url)\b/u.test(propsPrefix)) {
    return null;
  }

  const titleMatch = /"title"\s*:\s*"([^"\\]{0,120})"/u.exec(propsPrefix);
  const title = titleMatch?.[1] ?? widgetId;

  const arrayKey = callName === 'ResourceTable' ? 'columns' : 'fields';
  const arrayKeyRegex = new RegExp(`"${arrayKey}"\\s*:\\s*\\[`, 'u');
  const arrayStartMatch = arrayKeyRegex.exec(propsPrefix);
  if (!arrayStartMatch) return null;

  const afterBracket = propsPrefix.slice(arrayStartMatch.index + arrayStartMatch[0].length);
  const closedObjects = extractClosedJsonObjectsFromArrayPrefix(afterBracket);
  if (closedObjects.length === 0) return null;

  if (callName === 'ResourceTable') {
    const validCols = closedObjects.filter(
      (item) => typeof item['field'] === 'string' && item['field'].length > 0 && typeof item['label'] === 'string',
    );
    if (validCols.length === 0) return null;
    return {
      ref,
      widgetId,
      widgetType: 'resource-table',
      title,
      items: validCols,
      streamingIncomplete: true,
    };
  }

  const validFields = closedObjects.filter(
    (item) => typeof item['name'] === 'string' && item['name'].length > 0 && typeof item['label'] === 'string',
  );
  if (validFields.length === 0) return null;
  return {
    ref,
    widgetId,
    widgetType: 'surface-form',
    title,
    items: validFields,
    streamingIncomplete: true,
  };
}
