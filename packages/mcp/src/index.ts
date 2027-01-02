import { definedOptions } from '@svadmin/core/options';
/**
 * @svadmin/mcp — Model Context Protocol server for svadmin DataProvider
 *
 * Exposes svadmin's DataProvider CRUD operations as MCP-compatible tools and
 * SEP-1865 MCP-Apps (`ui://`) interactive views, allowing any MCP client
 * (Claude Desktop, Cursor, ChatGPT, VS Code Copilot, custom agents) to query,
 * inspect, and mutate admin data through a standardized protocol.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListResourceTemplatesRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  McpError,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import type { DataProvider, ResourceDefinition } from '@svadmin/core';
import { inferResource } from '@svadmin/core/inferencer';
import { inferFromDatabaseColumns, inferFromJSONSchema } from '@svadmin/core/inferencer-schema';
import type {
  DevtoolsAppDiagnostics,
  DevtoolsCollector,
  DevtoolsDiagnostic,
  DevtoolsSnapshot,
  ResourcePatchAction,
} from '@svadmin/devtools';
import { applyDeterministicResourceAstPatch, renderGpuiResourceComponentSnippet } from './ast-writeback';
import { invokeBuildResourcePatch, invokeBuildSelfHealingReport } from './devtools-bridge';
import { scanAgentReadiness, scanVibeGovernance, type GovernanceSource } from './governance';
import {
  createMCPAppRegistry,
  projectSafeRecord,
  type MCPAppRegistry,
  type MCPAppsOptions,
  type MCPAppViewKind,
} from './mcp-apps';
import {
  LATEST_PROTOCOL_VERSION,
  SUPPORTED_PROTOCOL_VERSIONS,
  isJsonRpcNotification,
  negotiateMCPProtocolVersion,
  validateMCPToolArguments,
  validateQueryPaginationAndSort,
} from './schema-validation';
import {
  deriveMCPToolAnnotations,
  generateMCPTools,
  normalizeMcpAppsConfig,
  projectMCPToolSchema,
  projectResourceMCPJsonSchema,
  type ProjectedResourceMCPJsonSchema,
} from './tools';

export {
  MCP_APP_CSP,
  MCP_APP_MIME_TYPE,
  createMCPAppRegistry,
  escapeHtml,
  projectSafeRecord,
  renderMCPAppHtml,
  serializeScriptSafeJson,
} from './mcp-apps';
export type {
  MCPAppRegistry,
  MCPAppSnapshotPayload,
  MCPAppsOptions,
  MCPAppViewKind,
  MCPResourceContent,
  MCPResourceDescriptor,
  MCPResourceTemplateDescriptor,
} from './mcp-apps';
export {
  renderSurfaceMCPAppHtml,
  type MCPSurfaceSnapshotPayload,
  type MCPSurfaceSpecLike,
  type MCPSurfaceWidgetSpec,
} from './mcp-surface-app';
export {
  deriveMCPToolAnnotations,
  projectMCPToolSchema,
  projectResourceMCPJsonSchema,
  scanAgentReadiness,
  type ProjectedResourceMCPJsonSchema,
};
export {
  ANATOMY_MODULES,
  DESIGN_COMPONENT_CATALOG,
  DESIGN_TOKEN_LAYERS,
  createDesignSystemMCPTools,
  executeDesignSystemMCPTool,
  getDesignSystemMCPPrompts,
  renderCanonicalDesignMd,
  renderCanonicalLlmsSemanticMd,
  scanDesignSystemCompliance,
  type DesignComponentCategory,
  type DesignComponentSpec,
  type DesignLintReport,
  type DesignLintRuleId,
  type DesignLintViolation,
  type DesignMCPPrompt,
  type DesignTokenLayerSpec,
} from './design-system-mcp';

export interface MCPServerOptions {
  /** The svadmin DataProvider to expose via MCP */
  dataProvider: DataProvider;
  /** List of resource names to expose (whitelist) */
  resources: string[];
  /** Optional resource definitions for richer tool descriptions and field projection */
  resourceDefinitions?: ResourceDefinition[];
  /** Server name shown to MCP clients */
  name?: string;
  /** Server version */
  version?: string;
  /** When true, only expose read operations (getList, getOne, getMany) */
  readOnly?: boolean;
  /** Optional DevTools collector instance to expose runtime diagnostics to Agent */
  collector?: DevtoolsCollector;
  /** Optional custom diagnostics provider function */
  getDiagnostics?: () =>
    | DevtoolsAppDiagnostics
    | DevtoolsSnapshot
    | DevtoolsDiagnostic[]
    | Promise<DevtoolsAppDiagnostics | DevtoolsSnapshot | DevtoolsDiagnostic[]>;
  /** SEP-1865 MCP-Apps (`ui://`) interactive sandbox views configuration (enabled by default). */
  mcpApps?: boolean | MCPAppsOptions;
}

export interface MCPTool {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, MCPPropertySchema>;
    required?: string[];
  };
  readOnly?: boolean;
  concurrent?: boolean;
  destructive?: boolean;
  annotations?: {
    readonly readOnlyHint: boolean;
    readonly destructiveHint: boolean;
    readonly idempotentHint: boolean;
    readonly requiresConfirmation: boolean;
  };
  _meta?: {
    readonly ui?: {
      readonly resourceUri: string;
    };
  };
}

export interface MCPPropertySchema {
  type: string;
  description?: string;
  enum?: string[];
  items?: MCPPropertySchema;
  default?: unknown;
  minimum?: number;
  maximum?: number;
}

export interface MCPRequest {
  jsonrpc: '2.0';
  id: string | number;
  method: string;
  params?: Record<string, unknown>;
}

export interface MCPNotification {
  jsonrpc: '2.0';
  id?: undefined;
  method: string;
  params?: Record<string, unknown>;
}

export interface MCPResponse {
  jsonrpc: '2.0';
  id: string | number;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

export interface MCPServer {
  getTools(): MCPTool[];
  handleRequest(request: MCPRequest): Promise<MCPResponse>;
  handleRequest(request: MCPNotification): Promise<null>;
  handleRequest(request: MCPRequest | MCPNotification): Promise<MCPResponse | null>;
  getServerInfo(): { name: string; version: string; tools: MCPTool[] };
  createSDKServer(): Server;
  connectStdio(): Promise<Server>;
}

async function resolveDiagnosticsPayload(options: MCPServerOptions): Promise<unknown> {
  if (options.collector) return options.collector.snapshot();
  if (options.getDiagnostics) return await options.getDiagnostics();
  return {
    status: 'healthy',
    resources: options.resources,
    dataProvider: options.dataProvider.getApiUrl?.() ?? 'configured',
    message: 'No DevTools collector attached. Basic provider info returned.',
  };
}

async function handleToolCall(
  toolName: string,
  args: Record<string, unknown>,
  options: MCPServerOptions,
  appRegistry: MCPAppRegistry | null,
): Promise<{ payload: unknown; resourceUri?: string }> {
  const effectiveToolName = toolName === 'svadmin_queryRecords' ? 'svadmin_getList' : toolName;
  const resource = args['resource'] as string;
  const dataCrudTools = [
    'svadmin_getList',
    'svadmin_getOne',
    'svadmin_getMany',
    'svadmin_create',
    'svadmin_update',
    'svadmin_delete',
    'svadmin_renderView',
  ];
  if (dataCrudTools.includes(effectiveToolName) && resource && !options.resources.includes(resource)) {
    throw new Error(`Unauthorized resource access: ${resource} is not exposed.`);
  }
  const dp = options.dataProvider;
  const def = resource ? options.resourceDefinitions?.find((d) => d.name === resource) : undefined;

  switch (effectiveToolName) {
    case 'svadmin_getList': {
      const { page, pageSize, sortOrder } = validateQueryPaginationAndSort(args, 10, 1000);
      const sorters =
        typeof args['sortField'] === 'string' && args['sortField'].trim().length > 0
          ? [{ field: args['sortField'], order: sortOrder }]
          : undefined;
      let filters: unknown;
      if (typeof args['filters'] === 'string' && args['filters'].trim().length > 0) {
        try {
          filters = JSON.parse(args['filters']);
        } catch {
          throw new RangeError('Invalid "filters": expected valid JSON-encoded filter array.');
        }
      }

      const payload = await dp.getList(
        definedOptions({
          resource,
          pagination: { current: page, pageSize },
          sorters,
          filters: filters as Parameters<typeof dp.getList>[0]['filters'],
        }),
      );
      const resourceUri = appRegistry?.recordSnapshot(`${resource}-list`, {
        kind: 'table',
        title: def?.label ?? resource,
        subtitle: `Page ${page} (${payload.data.length} of ${payload.total})`,
        resource,
        records: payload.data.map((row) => projectSafeRecord(row as Record<string, unknown>, def)),
        total: payload.total,
        page,
        pageSize,
      });
      return { payload, ...(resourceUri ? { resourceUri } : {}) };
    }

    case 'svadmin_getOne': {
      const id = args['id'] as string;
      const payload = await dp.getOne({ resource, id });
      const resourceUri = appRegistry?.recordSnapshot(`${resource}-${id}`, {
        kind: 'detail',
        title: `${def?.label ?? resource} #${id}`,
        subtitle: `Resource: ${resource}`,
        resource,
        record: projectSafeRecord(payload.data as Record<string, unknown>, def),
        total: 1,
      });
      return { payload, ...(resourceUri ? { resourceUri } : {}) };
    }

    case 'svadmin_getMany': {
      const ids = (args['ids'] as string).split(',').map((id) => id.trim());
      const payload = dp.getMany
        ? await dp.getMany({ resource, ids })
        : { data: (await Promise.all(ids.map((id) => dp.getOne({ resource, id })))).map((r) => r.data) };
      const resourceUri = appRegistry?.recordSnapshot(`${resource}-many`, {
        kind: 'table',
        title: `${def?.label ?? resource} Selection`,
        subtitle: `${payload.data.length} selected records`,
        resource,
        records: payload.data.map((row) => projectSafeRecord(row as Record<string, unknown>, def)),
        total: payload.data.length,
      });
      return { payload, ...(resourceUri ? { resourceUri } : {}) };
    }

    case 'svadmin_create': {
      const data = JSON.parse(args['data'] as string);
      return { payload: await dp.create({ resource, variables: data }) };
    }

    case 'svadmin_update': {
      const data = JSON.parse(args['data'] as string);
      return { payload: await dp.update({ resource, id: args['id'] as string, variables: data }) };
    }

    case 'svadmin_delete': {
      return { payload: await dp.deleteOne({ resource, id: args['id'] as string }) };
    }

    case 'svadmin_getDiagnostics': {
      const payload = await resolveDiagnosticsPayload(options);
      const resourceUri = appRegistry?.recordSnapshot('diagnostics', {
        kind: 'diagnostics',
        title: 'Runtime Diagnostics',
        subtitle: 'Live provider & health snapshot',
        diagnostics: payload,
      });
      return { payload, ...(resourceUri ? { resourceUri } : {}) };
    }

    case 'svadmin_renderView': {
      if (!appRegistry) throw new Error('MCP-Apps is disabled on this server instance.');
      const view = (args['view'] as MCPAppViewKind) ?? 'table';
      const customTitle = typeof args['title'] === 'string' && args['title'].trim() ? args['title'].trim() : undefined;
      if (view === 'diagnostics') {
        const diag = await resolveDiagnosticsPayload(options);
        const resourceUri = appRegistry.recordSnapshot('diagnostics-view', {
          kind: 'diagnostics',
          title: customTitle ?? 'Runtime Diagnostics',
          diagnostics: diag,
        });
        return { payload: { view, resourceUri }, resourceUri };
      }
      if (!resource) throw new Error(`svadmin_renderView requires a valid resource for view "${view}".`);
      if (view === 'detail') {
        const id = args['id'] as string;
        if (!id) throw new Error('svadmin_renderView requires "id" when view is "detail".');
        const one = await dp.getOne({ resource, id });
        const resourceUri = appRegistry.recordSnapshot(`${resource}-detail`, {
          kind: 'detail',
          title: customTitle ?? `${def?.label ?? resource} #${id}`,
          resource,
          record: projectSafeRecord(one.data as Record<string, unknown>, def),
          total: 1,
        });
        return { payload: { view, resource, id, resourceUri }, resourceUri };
      }
      const validated = validateQueryPaginationAndSort(args, 20, 1000);
      const page = validated.page;
      const pageSize = Math.max(1, Math.min(100, validated.pageSize));
      const list = await dp.getList({ resource, pagination: { current: page, pageSize } });
      const resourceUri = appRegistry.recordSnapshot(`${resource}-${view}`, {
        kind: view === 'audit-timeline' ? 'audit-timeline' : 'table',
        title: customTitle ?? (view === 'audit-timeline' ? `${def?.label ?? resource} Timeline` : (def?.label ?? resource)),
        resource,
        records: list.data.map((row) => projectSafeRecord(row as Record<string, unknown>, def)),
        total: list.total,
        page,
        pageSize,
      });
      return { payload: { view, resource, total: list.total, resourceUri }, resourceUri };
    }

    case 'svadmin_getSelfHealingPrompt': {
      let diags: DevtoolsDiagnostic[] = [];
      if (options.collector) {
        diags = options.collector.snapshot().diagnostics;
      } else if (options.getDiagnostics) {
        const res = await options.getDiagnostics();
        if (Array.isArray(res)) {
          diags = res;
        } else if (res && typeof res === 'object') {
          if ('snapshot' in res && res.snapshot) {
            diags = (res.snapshot as DevtoolsSnapshot).diagnostics;
          } else if ('diagnostics' in res && Array.isArray((res as { diagnostics: unknown }).diagnostics)) {
            diags = (res as { diagnostics: DevtoolsDiagnostic[] }).diagnostics;
          }
        }
      }
      return { payload: await invokeBuildSelfHealingReport(diags) };
    }

    case 'svadmin_getManifest': {
      return {
        payload: {
          resources: options.resourceDefinitions ?? options.resources.map((name) => ({ name })),
          capabilities: {
            apiUrl: options.dataProvider.getApiUrl?.() ?? undefined,
            readOnly: !!options.readOnly,
            hasCollector: !!options.collector,
            mcpApps: appRegistry !== null,
          },
        },
      };
    }

    case 'svadmin_generateResource': {
      const targetResource = args['resource'] as string;
      const sourceType = args['sourceType'] as 'sampleData' | 'jsonSchema' | 'databaseColumns';
      const rawPayload = args['payload'] as string;
      const idKey = (args['idKey'] as string) ?? 'id';
      const label = args['label'] as string | undefined;
      const target = args['target'] === 'gpui' ? 'gpui' : 'web';

      const parsedPayload = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload;
      let result;

      if (sourceType === 'sampleData') {
        result = inferResource(targetResource, Array.isArray(parsedPayload) ? parsedPayload : [parsedPayload], definedOptions({
          primaryKey: idKey,
          label,
        }));
      } else if (sourceType === 'jsonSchema') {
        result = inferFromJSONSchema(targetResource, parsedPayload, definedOptions({
          primaryKey: idKey,
          label,
        }));
      } else if (sourceType === 'databaseColumns') {
        result = inferFromDatabaseColumns(targetResource, parsedPayload, definedOptions({
          primaryKey: idKey,
          label,
        }));
      } else {
        throw new Error(`Invalid sourceType: ${sourceType}`);
      }

      const componentCode = target === 'gpui'
        ? renderGpuiResourceComponentSnippet(targetResource, result.resource.fields, definedOptions({ label, idKey }))
        : result.componentCode;

      return {
        payload: {
          target,
          resource: result.resource,
          code: result.code,
          typeboxCode: result.typeboxCode,
          componentCode,
          review: result.review,
        },
      };
    }

    case 'svadmin_applyResourcePatch': {
      const targetResource = args['resource'] as string;
      const action = args['action'] as ResourcePatchAction;
      const field = args['field'] as string | undefined;
      const column = args['column'] as string | undefined;
      const targetComponent = args['targetComponent'] as string | undefined;
      const sourceCode = typeof args['sourceCode'] === 'string' ? args['sourceCode'] : undefined;
      let value = args['value'];
      if (typeof value === 'string') {
        try {
          value = JSON.parse(value);
        } catch {
          // Keep as string
        }
      }
      const patchResult = await invokeBuildResourcePatch({
        resource: targetResource,
        action,
        value,
        ...definedOptions({ field, column, targetComponent }),
      });
      const astPatch = sourceCode !== undefined
        ? applyDeterministicResourceAstPatch({ sourceCode, resource: targetResource, action, value, ...definedOptions({ field, column }) })
        : undefined;
      return {
        payload: astPatch && typeof patchResult === 'object' && patchResult !== null
          ? { ...patchResult, astPatch }
          : patchResult,
      };
    }

    case 'svadmin_verifyGovernance': {
      const strict = typeof args['strict'] === 'boolean' ? args['strict'] : true;
      const checkAgentSemantics =
        typeof args['checkAgentSemantics'] === 'boolean' ? args['checkAgentSemantics'] : true;
      const rawFiles = args['files'];
      const parsed: unknown = typeof rawFiles === 'string' ? JSON.parse(rawFiles) : rawFiles;
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new RangeError('svadmin_verifyGovernance requires a non-empty files array of { path, content } sources.');
      }

      const sources: GovernanceSource[] = parsed.map((entry: unknown, index: number) => {
        const candidate = entry as { path?: unknown; content?: unknown } | null;
        if (
          candidate === null ||
          typeof candidate !== 'object' ||
          typeof candidate.path !== 'string' ||
          typeof candidate.content !== 'string'
        ) {
          throw new RangeError(`svadmin_verifyGovernance: files[${index}] must be an object with string path and content.`);
        }
        return { path: candidate.path, content: candidate.content };
      });

      const report = scanVibeGovernance(sources, { strict, checkAgentSemantics });
      return {
        payload: {
          governancePassed: report.passed,
          status: report.passed ? 'compliant' : 'violations',
          strictMode: strict,
          rulesChecked: report.rulesChecked,
          filesScanned: report.totalFilesScanned,
          violations: report.violations,
          summary: report.summary,
        },
      };
    }

    default:
      throw new Error(`Unknown tool: ${toolName}`);
  }
}

export { scanVibeGovernance } from './governance';
export type {
  GovernanceRuleId,
  GovernanceSource,
  GovernanceViolation,
  VibeGovernanceOptions,
  VibeGovernanceReport,
} from './governance';
export {
  LATEST_PROTOCOL_VERSION,
  SUPPORTED_PROTOCOL_VERSIONS,
  isJsonRpcNotification,
  negotiateMCPProtocolVersion,
  validateMCPToolArguments,
  validateQueryPaginationAndSort,
};

export function createMCPServer(options: MCPServerOptions): MCPServer {
  const serverName = options.name ?? '@svadmin/mcp';
  const serverVersion = options.version ?? '0.1.0';
  const tools = generateMCPTools(options);
  const { enabled: appsEnabled, config: appsConfig } = normalizeMcpAppsConfig(options.mcpApps);
  const appRegistry = appsEnabled
    ? createMCPAppRegistry({
      dataProvider: options.dataProvider,
      resources: options.resources,
      ...(options.resourceDefinitions ? { resourceDefinitions: options.resourceDefinitions } : {}),
      getDiagnosticsPayload: () => resolveDiagnosticsPayload(options),
      mcpApps: appsConfig,
    })
    : null;

  function resolveKnownTool(toolName: string): MCPTool | undefined {
    if (toolName === 'svadmin_queryRecords') {
      return tools.find((t) => t.name === 'svadmin_getList');
    }
    return tools.find((t) => t.name === toolName);
  }

  async function handleRequest(request: MCPRequest): Promise<MCPResponse>;
  async function handleRequest(request: MCPNotification): Promise<null>;
  async function handleRequest(request: MCPRequest | MCPNotification): Promise<MCPResponse | null>;
  async function handleRequest(request: MCPRequest | MCPNotification): Promise<MCPResponse | null> {
    // JSON-RPC 2.0 Notification（无 id 成员）严禁返回任何响应或 -32601 错误
    if (isJsonRpcNotification(request)) {
      return null;
    }
    const { id, method, params } = request;

    try {
      switch (method) {
        case 'ping':
          return { jsonrpc: '2.0', id, result: {} };

        case 'initialize': {
          const requestedProtocol = (params as Record<string, unknown> | undefined)?.['protocolVersion'];
          return {
            jsonrpc: '2.0',
            id,
            result: {
              protocolVersion: negotiateMCPProtocolVersion(requestedProtocol),
              serverInfo: { name: serverName, version: serverVersion },
              capabilities: {
                tools: {},
                ...(appRegistry
                  ? {
                    resources: { listChanged: false },
                    experimental: { 'mcp-apps': { version: '2026-01', scheme: 'ui' } },
                  }
                  : {}),
              },
            },
          };
        }

        case 'tools/list':
          return { jsonrpc: '2.0', id, result: { tools } };

        case 'resources/list':
          return {
            jsonrpc: '2.0',
            id,
            result: { resources: appRegistry ? appRegistry.listResources() : [] },
          };

        case 'resources/templates/list':
          return {
            jsonrpc: '2.0',
            id,
            result: { resourceTemplates: appRegistry ? appRegistry.listResourceTemplates() : [] },
          };

        case 'resources/read': {
          if (!appRegistry) {
            return {
              jsonrpc: '2.0',
              id,
              error: { code: ErrorCode.MethodNotFound, message: 'MCP-Apps resources are disabled on this server' },
            };
          }
          const uri = (params as Record<string, unknown> | undefined)?.['uri'];
          if (typeof uri !== 'string' || !uri) {
            return { jsonrpc: '2.0', id, error: { code: ErrorCode.InvalidParams, message: 'Missing resource uri' } };
          }
          const content = await appRegistry.readResource(uri);
          return { jsonrpc: '2.0', id, result: { contents: [content] } };
        }

        case 'tools/call': {
          const rawName = (params as Record<string, unknown> | undefined)?.['name'];
          const toolName = typeof rawName === 'string' ? rawName : '';

          if (!toolName) {
            return { jsonrpc: '2.0', id, error: { code: ErrorCode.InvalidParams, message: 'Missing tool name' } };
          }

          const knownTool = resolveKnownTool(toolName);
          if (!knownTool) {
            return {
              jsonrpc: '2.0',
              id,
              error: { code: ErrorCode.InvalidParams, message: `Unknown tool: ${toolName}` },
            };
          }

          const validation = validateMCPToolArguments(
            knownTool,
            (params as Record<string, unknown> | undefined)?.['arguments'],
          );
          if (!validation.ok) {
            return { jsonrpc: '2.0', id, error: validation.error };
          }

          const { payload, resourceUri } = await handleToolCall(
            toolName,
            validation.args,
            options,
            appRegistry,
          );
          return {
            jsonrpc: '2.0',
            id,
            result: {
              content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
              ...(resourceUri ? { _meta: { ui: { resourceUri } } } : {}),
            },
          };
        }

        default:
          return {
            jsonrpc: '2.0',
            id,
            error: { code: ErrorCode.MethodNotFound, message: `Method not found: ${method}` },
          };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      const code = err instanceof RangeError ? ErrorCode.InvalidParams : -32000;
      return { jsonrpc: '2.0', id, error: { code, message } };
    }
  }

  function createSDKServer(): Server {
    const sdkServer = new Server(
      { name: serverName, version: serverVersion },
      {
        capabilities: {
          tools: {},
          ...(appRegistry ? { resources: { listChanged: false } } : {}),
        },
      },
    );

    sdkServer.setRequestHandler(ListToolsRequestSchema, () => ({
      tools: tools.map((tool) => ({
        name: tool.name,
        description: tool.description,
        inputSchema: { ...tool.inputSchema, additionalProperties: false },
      })),
    }));

    sdkServer.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
      const knownTool = resolveKnownTool(params.name);
      if (!knownTool) {
        throw new McpError(ErrorCode.InvalidParams, `Unknown tool: ${params.name}`);
      }
      const validation = validateMCPToolArguments(knownTool, params.arguments);
      if (!validation.ok) {
        throw new McpError(ErrorCode.InvalidParams, validation.error.message);
      }
      try {
        const { payload, resourceUri } = await handleToolCall(
          params.name,
          validation.args,
          options,
          appRegistry,
        );
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(payload, null, 2) }],
          ...(resourceUri ? { _meta: { ui: { resourceUri } } } : {}),
        };
      } catch (err: unknown) {
        if (err instanceof RangeError) {
          throw new McpError(ErrorCode.InvalidParams, err.message);
        }
        throw err;
      }
    });

    if (appRegistry) {
      sdkServer.setRequestHandler(ListResourcesRequestSchema, () => ({
        resources: appRegistry.listResources(),
      }));
      sdkServer.setRequestHandler(ListResourceTemplatesRequestSchema, () => ({
        resourceTemplates: appRegistry.listResourceTemplates(),
      }));
      sdkServer.setRequestHandler(ReadResourceRequestSchema, async ({ params }) => {
        const content = await appRegistry.readResource(params.uri);
        return { contents: [content] };
      });
    }

    return sdkServer;
  }

  async function connectStdio(): Promise<Server> {
    const sdkServer = createSDKServer();
    await sdkServer.connect(
      new StdioServerTransport(process.stdin, process.stdout, { maxBufferSize: 1024 * 1024 }),
    );
    return sdkServer;
  }

  return {
    getTools: () => tools,
    getServerInfo: () => ({ name: serverName, version: serverVersion, tools }),
    handleRequest,
    createSDKServer,
    connectStdio,
  };
}

export { createStandaloneDesignSystemSDKServer } from './design-system-sdk-server';
export {
  DEFAULT_MAX_STDIO_FRAME_BYTES,
  executeStandaloneDesignSystemMCPTool,
  handleStandaloneDesignSystemJsonRpc,
  listStandaloneDesignSystemMCPTools,
  runStandaloneDesignSystemStdioServer,
  validateOpenUIDslSnippetOffline,
  type StandaloneMCPJsonRpcRequest,
  type StandaloneStdioServerOptions,
} from './design-system-stdio';
export { applyDeterministicResourceAstPatch, renderGpuiResourceComponentSnippet } from './ast-writeback';
