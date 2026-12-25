import { definedOptions } from '@svadmin/core/options';
/**
 * @svadmin/mcp — Model Context Protocol server for svadmin DataProvider
 *
 * Exposes svadmin's DataProvider CRUD operations as MCP-compatible tools and
 * SEP-1865 MCP-Apps (`ui://`) interactive views, allowing any MCP client
 * (Claude Desktop, Cursor, ChatGPT, VS Code Copilot, custom agents) to query,
 * inspect, and mutate admin data through a standardized protocol.
 */

import type { DataProvider, ResourceDefinition } from '@svadmin/core';
import { inferResource } from '@svadmin/core/inferencer';
import { scanAgentReadiness, scanVibeGovernance, type GovernanceSource } from './governance';
import { inferFromJSONSchema, inferFromDatabaseColumns } from '@svadmin/core/inferencer-schema';
import {
  buildResourcePatch,
  buildSelfHealingReport,
  type DevtoolsAppDiagnostics,
  type DevtoolsCollector,
  type DevtoolsDiagnostic,
  type DevtoolsSnapshot,
  type ResourcePatchAction,
} from '@svadmin/devtools';
import {
  createMCPAppRegistry,
  projectSafeRecord,
  type MCPAppRegistry,
  type MCPAppsOptions,
  type MCPAppViewKind,
} from './mcp-apps';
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
}

export interface MCPRequest {
  jsonrpc: '2.0';
  id: string | number;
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
  getServerInfo(): { name: string; version: string; tools: MCPTool[] };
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
  if (dataCrudTools.includes(toolName) && resource && !options.resources.includes(resource)) {
    throw new Error(`Unauthorized resource access: ${resource} is not exposed.`);
  }
  const dp = options.dataProvider;
  const def = resource ? options.resourceDefinitions?.find((d) => d.name === resource) : undefined;

  switch (toolName) {
    case 'svadmin_getList': {
      const page = (args['page'] as number) ?? 1;
      const pageSize = (args['pageSize'] as number) ?? 10;
      const sorters = args['sortField']
        ? [{ field: args['sortField'] as string, order: (args['sortOrder'] as 'asc' | 'desc') ?? 'asc' }]
        : undefined;
      const filters = args['filters'] ? JSON.parse(args['filters'] as string) : undefined;

      const payload = await dp.getList(definedOptions({
        resource,
        pagination: { current: page, pageSize },
        sorters,
        filters,
      }));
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
      const page = (args['page'] as number) ?? 1;
      const pageSize = Math.max(1, Math.min(100, (args['pageSize'] as number) ?? 20));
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
      return { payload: buildSelfHealingReport(diags) };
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

      return {
        payload: {
          resource: result.resource,
          code: result.code,
          typeboxCode: result.typeboxCode,
          componentCode: result.componentCode,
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
      let value = args['value'];
      if (typeof value === 'string') {
        try {
          value = JSON.parse(value);
        } catch {
          // Keep as string
        }
      }

      return {
        payload: buildResourcePatch({
          resource: targetResource,
          action,
          value,
          ...definedOptions({
            field,
            column,
            targetComponent,
          }),
        }),
      };
    }

    case 'svadmin_verifyGovernance': {
      const strict = typeof args['strict'] === 'boolean' ? args['strict'] : true;
      const checkAgentSemantics =
        typeof args['checkAgentSemantics'] === 'boolean' ? args['checkAgentSemantics'] : true;
      const rawFiles = args['files'];
      const parsed: unknown = typeof rawFiles === 'string' ? JSON.parse(rawFiles) : rawFiles;
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('svadmin_verifyGovernance requires a non-empty files array of { path, content } sources.');
      }

      const sources: GovernanceSource[] = parsed.map((entry: unknown, index: number) => {
        const candidate = entry as { path?: unknown; content?: unknown } | null;
        if (
          candidate === null ||
          typeof candidate !== 'object' ||
          typeof candidate.path !== 'string' ||
          typeof candidate.content !== 'string'
        ) {
          throw new Error(`svadmin_verifyGovernance: files[${index}] must be an object with string path and content.`);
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

  async function handleRequest(request: MCPRequest): Promise<MCPResponse> {
    const { id, method, params } = request;

    try {
      switch (method) {
        case 'initialize':
          return {
            jsonrpc: '2.0',
            id,
            result: {
              protocolVersion: '2024-11-05',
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
              error: { code: -32601, message: 'MCP-Apps resources are disabled on this server' },
            };
          }
          const uri = (params as Record<string, unknown> | undefined)?.['uri'];
          if (typeof uri !== 'string' || !uri) {
            return { jsonrpc: '2.0', id, error: { code: -32602, message: 'Missing resource uri' } };
          }
          const content = await appRegistry.readResource(uri);
          return { jsonrpc: '2.0', id, result: { contents: [content] } };
        }

        case 'tools/call': {
          const toolName = (params as Record<string, unknown>)?.['name'] as string;
          const toolArgs = ((params as Record<string, unknown>)?.['arguments'] ?? {}) as Record<string, unknown>;

          if (!toolName) {
            return { jsonrpc: '2.0', id, error: { code: -32602, message: 'Missing tool name' } };
          }

          const knownTool = tools.find((t) => t.name === toolName);
          if (!knownTool) {
            return { jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown tool: ${toolName}` } };
          }

          const { payload, resourceUri } = await handleToolCall(toolName, toolArgs, options, appRegistry);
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
          return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      return { jsonrpc: '2.0', id, error: { code: -32000, message } };
    }
  }

  return {
    getTools: () => tools,
    getServerInfo: () => ({ name: serverName, version: serverVersion, tools }),
    handleRequest,
  };
}

export {
  executeStandaloneDesignSystemMCPTool,
  handleStandaloneDesignSystemJsonRpc,
  listStandaloneDesignSystemMCPTools,
  runStandaloneDesignSystemStdioServer,
  validateOpenUIDslSnippetOffline,
  type StandaloneMCPJsonRpcRequest,
} from './design-system-stdio';
