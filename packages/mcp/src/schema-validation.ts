/**
 * `@svadmin/mcp` MCP 协议版本协商、JSON-RPC 2.0 通知判别与基于 TypeBox 的工具入参运行时校验器。
 */
import { Type, type TProperties, type TSchema } from 'typebox';
import { Value } from 'typebox/value';
import type { MCPPropertySchema, MCPTool } from './index';

export const ErrorCode = {
  ParseError: -32700,
  InvalidRequest: -32600,
  MethodNotFound: -32601,
  InvalidParams: -32602,
  InternalError: -32603,
} as const;

export const LATEST_PROTOCOL_VERSION = '2025-11-25';
export const SUPPORTED_PROTOCOL_VERSIONS = [
  LATEST_PROTOCOL_VERSION,
  '2025-06-18',
  '2025-03-26',
  '2024-11-05',
  '2024-10-07',
] as const;

export const MAX_QUERY_PAGE_SIZE = 1000;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * JSON-RPC 2.0 规范第 4.1 节：缺少 `id` 成员（`id === undefined`）的请求属于 Notification，服务端严禁返回任何响应。
 */
export function isJsonRpcNotification<T extends { readonly id?: unknown }>(
  request: T,
): request is Extract<T, { readonly id?: undefined }> {
  return !('id' in request) || request.id === undefined;
}

/**
 * 按 MCP 规范协商 `protocolVersion`（支持 `2025-11-25` 与 `2024-11-05` 等 SDK 已登记版本）：
 * - 客户端显式传入受支持版本时原样回显；
 * - 客户端传入未知版本时返回服务端最新受支持版本（`2025-11-25`）；
 * - 历史单测未携带 `params.protocolVersion` 时保持 `2024-11-05` 兼容默认值。
 */
export function negotiateMCPProtocolVersion(requestedVersion: unknown): string {
  if (typeof requestedVersion === 'string' && requestedVersion.trim().length > 0) {
    const trimmed = requestedVersion.trim();
    return (SUPPORTED_PROTOCOL_VERSIONS as readonly string[]).includes(trimmed)
      ? trimmed
      : LATEST_PROTOCOL_VERSION;
  }
  return '2024-11-05';
}

function buildEnumSchema(values: readonly string[]): TSchema {
  if (values.length === 0) return Type.Never();
  if (values.length === 1) return Type.Literal(values[0] ?? '');
  return Type.Union(values.map((item) => Type.Literal(item)));
}

function compilePropertySchema(toolName: string, propName: string, prop: MCPPropertySchema): TSchema {
  if (propName === 'page' && (prop.type === 'number' || prop.type === 'integer')) {
    return Type.Integer({ minimum: 1 });
  }
  if (propName === 'pageSize' && (prop.type === 'number' || prop.type === 'integer')) {
    return Type.Integer({ minimum: 1, maximum: prop.maximum ?? MAX_QUERY_PAGE_SIZE });
  }
  if (propName === 'sortOrder') {
    return Type.Union([Type.Literal('asc'), Type.Literal('desc')]);
  }
  if (toolName === 'svadmin_verifyGovernance' && propName === 'files') {
    return Type.Union([
      Type.String({ minLength: 1 }),
      Type.Array(
        Type.Object({
          path: Type.String(),
          content: Type.String(),
        }),
        { minItems: 1 },
      ),
    ]);
  }
  if (toolName === 'svadmin_applyResourcePatch' && propName === 'value') {
    return Type.Unknown();
  }
  if (Array.isArray(prop.enum)) {
    return buildEnumSchema(prop.enum);
  }
  switch (prop.type) {
    case 'integer':
      return Type.Integer({
        ...(prop.minimum !== undefined ? { minimum: prop.minimum } : {}),
        ...(prop.maximum !== undefined ? { maximum: prop.maximum } : {}),
      });
    case 'number':
      return Type.Number({
        ...(prop.minimum !== undefined ? { minimum: prop.minimum } : {}),
        ...(prop.maximum !== undefined ? { maximum: prop.maximum } : {}),
      });
    case 'boolean':
      return Type.Boolean();
    case 'array':
      return Type.Array(
        prop.items ? compilePropertySchema(toolName, `${propName}[]`, prop.items) : Type.Unknown(),
      );
    case 'object':
      return Type.Record(Type.String(), Type.Unknown());
    default:
      return Type.String();
  }
}

const compiledSchemaCache = new WeakMap<MCPTool, TSchema>();

export function getCompiledMCPToolSchema(tool: MCPTool): TSchema {
  const cached = compiledSchemaCache.get(tool);
  if (cached) return cached;

  const requiredSet = new Set(tool.inputSchema.required ?? []);
  const properties: TProperties = {};
  for (const [propName, propSpec] of Object.entries(tool.inputSchema.properties ?? {})) {
    const base = compilePropertySchema(tool.name, propName, propSpec);
    properties[propName] = requiredSet.has(propName) ? base : Type.Optional(base);
  }

  const compiled = Type.Object(properties, { additionalProperties: false });
  compiledSchemaCache.set(tool, compiled);
  return compiled;
}

export type ToolValidationOutcome =
  | { readonly ok: true; readonly args: Record<string, unknown> }
  | { readonly ok: false; readonly error: { readonly code: number; readonly message: string } };

/**
 * 使用 `typebox/value`（`Value.Check` / `Value.Errors`）严格校验 MCP `tools/call` 参数。
 */
export function validateMCPToolArguments(
  tool: MCPTool,
  rawArguments: unknown,
): ToolValidationOutcome {
  if (rawArguments !== undefined && !isPlainRecord(rawArguments)) {
    return {
      ok: false,
      error: {
        code: ErrorCode.InvalidParams,
        message: `Invalid arguments for "${tool.name}": expected a JSON object.`,
      },
    };
  }

  const args: Record<string, unknown> = rawArguments ? { ...rawArguments } : {};
  const schema = getCompiledMCPToolSchema(tool);
  if (Value.Check(schema, args)) {
    return { ok: true, args };
  }

  const governanceFiles: unknown = args['files'];
  if (
    tool.name === 'svadmin_verifyGovernance' &&
    (governanceFiles === undefined ||
      governanceFiles === '' ||
      (Array.isArray(governanceFiles) && governanceFiles.length === 0))
  ) {
    return {
      ok: false,
      error: {
        code: ErrorCode.InvalidParams,
        message:
          'Invalid arguments for "svadmin_verifyGovernance": svadmin_verifyGovernance requires a non-empty files array of { path, content } sources.',
      },
    };
  }

  const issues = [...Value.Errors(schema, args)]
    .slice(0, 5)
    .map((issue) => `${issue.instancePath || '/'}: ${issue.message}`)
    .join('; ');

  return {
    ok: false,
    error: {
      code: ErrorCode.InvalidParams,
      message: `Invalid arguments for "${tool.name}": ${issues || 'schema validation failed'}`,
    },
  };
}

/**
 * 校验分页与排序参数：`page` 为正安全整数，`pageSize` 为 `1..1000` 安全整数，`sortOrder` 仅限 `'asc' | 'desc'`。
 */
export function validateQueryPaginationAndSort(
  args: Readonly<Record<string, unknown>>,
  defaultPageSize = 10,
  maxPageSize = MAX_QUERY_PAGE_SIZE,
): {
  readonly page: number;
  readonly pageSize: number;
  readonly sortOrder: 'asc' | 'desc';
} {
  const rawPage = args['page'];
  const page = rawPage === undefined ? 1 : rawPage;
  if (typeof page !== 'number' || !Number.isSafeInteger(page) || page < 1) {
    throw new RangeError('Invalid "page": expected a positive safe integer (>= 1).');
  }

  const rawPageSize = args['pageSize'];
  const pageSize = rawPageSize === undefined ? defaultPageSize : rawPageSize;
  if (
    typeof pageSize !== 'number' ||
    !Number.isSafeInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > maxPageSize
  ) {
    throw new RangeError(
      `Invalid "pageSize": expected a positive safe integer between 1 and ${maxPageSize}.`,
    );
  }

  const rawSortOrder = args['sortOrder'];
  const sortOrder = rawSortOrder === undefined ? 'asc' : rawSortOrder;
  if (sortOrder !== 'asc' && sortOrder !== 'desc') {
    throw new RangeError('Invalid "sortOrder": expected "asc" or "desc".');
  }

  return { page, pageSize, sortOrder };
}
