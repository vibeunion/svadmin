/**
 * Horizon-17 `h17-6`: Native MCP Client `ToolProvider` Adapter, `extractOpenUIToolResult`,
 * and Schema-Typed `OpenUIToolSpec` System Prompt Formatter.
 */

import { isJsonValue } from './json.js';
import type { JsonObject, JsonValue } from './types.js';

export interface OpenUIMcpCallToolParams {
  readonly name: string;
  readonly arguments?: Readonly<Record<string, unknown>> | undefined;
}

export interface OpenUIMcpClientLike {
  readonly callTool: (params: OpenUIMcpCallToolParams) => Promise<unknown>;
}

export interface OpenUIToolSpec {
  readonly name: string;
  readonly description?: string | undefined;
  readonly inputSchema?: JsonObject | undefined;
  readonly outputSchema?: JsonObject | undefined;
}

export function isOpenUIMcpClient(provider: unknown): provider is OpenUIMcpClientLike {
  if (!provider || typeof provider !== 'object' || Array.isArray(provider)) return false;
  const rec = provider as Record<string, unknown>;
  return typeof rec['callTool'] === 'function';
}

function tryParseTextJson(text: string): JsonValue {
  const trimmed = text.trim();
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
    trimmed === 'true' ||
    trimmed === 'false' ||
    trimmed === 'null' ||
    /^-?\d+(?:\.\d+)?$/u.test(trimmed)
  ) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (isJsonValue(parsed)) return parsed;
    } catch {
      // fall back to literal text
    }
  }
  return text;
}

/**
 * Unwraps MCP `CallToolResult` envelopes (`structuredContent`, JSON/text `content[]`, and `isError`)
 * as well as direct `JsonValue` payloads returned by custom `OpenUIToolHandler` functions.
 */
export function extractOpenUIToolResult(raw: unknown): JsonValue {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as Record<string, unknown>;
    const contentBlocks = Array.isArray(rec['content']) ? rec['content'] : null;

    if (rec['isError'] === true) {
      const errText = contentBlocks
        ?.map((b) => (b && typeof b === 'object' && typeof (b as Record<string, unknown>)['text'] === 'string'
          ? String((b as Record<string, unknown>)['text'])
          : ''))
        .filter(Boolean)
        .join('\n');
      throw new Error(errText || 'MCP tool call returned isError=true');
    }

    if (Object.hasOwn(rec, 'structuredContent') && rec['structuredContent'] !== undefined) {
      const sc = rec['structuredContent'];
      if (isJsonValue(sc)) return sc;
    }

    if (contentBlocks) {
      const textItems = contentBlocks
        .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
        .filter((b) => b['type'] === undefined || b['type'] === 'text')
        .map((b) => (typeof b['text'] === 'string' ? b['text'] : null))
        .filter((t): t is string => t !== null);

      if (textItems.length === 1 && textItems[0] !== undefined) {
        return tryParseTextJson(textItems[0]);
      }
      if (textItems.length > 1) {
        return textItems.map(tryParseTextJson);
      }
    }
  }
  return isJsonValue(raw) ? raw : null;
}

export function formatOpenUIToolSpecsMarkdown(tools: readonly OpenUIToolSpec[]): readonly string[] {
  if (tools.length === 0) return [];
  const lines: string[] = [
    '',
    `## Available Tools for Query / Mutation / @Run (${tools.length})`,
    '- Invoke read tools with `q = Query("toolName", { arg: value })` and action tools with `@Run("toolName", { arg: value })`.',
  ];
  for (const tool of tools) {
    const name = tool.name.trim();
    if (!name) continue;
    const propsRec =
      tool.inputSchema && typeof tool.inputSchema['properties'] === 'object' && !Array.isArray(tool.inputSchema['properties'])
        ? (tool.inputSchema['properties'] as Record<string, unknown>)
        : null;
    const reqSet = new Set(
      Array.isArray(tool.inputSchema?.['required'])
        ? (tool.inputSchema['required'] as unknown[]).filter((x): x is string => typeof x === 'string')
        : [],
    );
    const argParts: string[] = [];
    if (propsRec) {
      for (const [propName, propSchema] of Object.entries(propsRec)) {
        const schemaObj = propSchema && typeof propSchema === 'object' && !Array.isArray(propSchema)
          ? (propSchema as Record<string, unknown>)
          : {};
        const typeLabel = Array.isArray(schemaObj['enum'])
          ? (schemaObj['enum'] as unknown[]).map((v) => JSON.stringify(v)).join('|')
          : typeof schemaObj['type'] === 'string'
            ? schemaObj['type']
            : 'json';
        argParts.push(`${propName}${reqSet.has(propName) ? '' : '?'}: ${typeLabel}`);
      }
    }
    const sig = argParts.length > 0 ? `{ ${argParts.join(', ')} }` : '{}';
    const desc = tool.description?.trim() ? ` — ${tool.description.trim()}` : '';
    lines.push(`- \`${name}(${sig})\`${desc}`);
  }
  return lines;
}
