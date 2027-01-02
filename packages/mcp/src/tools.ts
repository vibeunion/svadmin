import type { MCPAppsOptions } from './mcp-apps';
import type { MCPPropertySchema, MCPServerOptions, MCPTool } from './index';

export function normalizeMcpAppsConfig(raw: MCPServerOptions['mcpApps']): {
  enabled: boolean;
  config: MCPAppsOptions;
} {
  if (raw === false) return { enabled: false, config: { enabled: false } };
  if (raw === true || raw === undefined) return { enabled: true, config: { enabled: true } };
  return { enabled: raw.enabled !== false, config: raw };
}

function buildResourceParam(resources: string[]): MCPPropertySchema {
  return {
    type: 'string',
    description: 'Resource name to operate on',
    enum: resources,
  };
}

export function generateMCPTools(options: MCPServerOptions): MCPTool[] {
  const { resources, readOnly = false } = options;
  const { enabled: appsEnabled, config: appsConfig } = normalizeMcpAppsConfig(options.mcpApps);
  const tools: MCPTool[] = [];

  tools.push({
    name: 'svadmin_getList',
    description: 'Fetch a paginated list of records from a resource. Supports filtering and sorting.',
    readOnly: true,
    concurrent: true,
    destructive: false,
    inputSchema: {
      type: 'object',
      properties: {
        resource: buildResourceParam(resources),
        page: { type: 'number', description: 'Page number (1-indexed)', default: 1, minimum: 1 },
        pageSize: { type: 'number', description: 'Number of records per page (1..1000)', default: 10, minimum: 1, maximum: 1000 },
        sortField: { type: 'string', description: 'Field to sort by' },
        sortOrder: { type: 'string', description: 'Sort direction', enum: ['asc', 'desc'] },
        filters: { type: 'string', description: 'JSON-encoded filter array: [{"field":"status","operator":"eq","value":"active"}]' },
      },
      required: ['resource'],
    },
  });

  tools.push({
    name: 'svadmin_getOne',
    description: 'Fetch a single record by ID from a resource.',
    readOnly: true,
    concurrent: true,
    destructive: false,
    inputSchema: {
      type: 'object',
      properties: {
        resource: buildResourceParam(resources),
        id: { type: 'string', description: 'Record ID' },
      },
      required: ['resource', 'id'],
    },
  });

  tools.push({
    name: 'svadmin_getMany',
    description: 'Fetch multiple records by their IDs from a resource.',
    readOnly: true,
    concurrent: true,
    destructive: false,
    inputSchema: {
      type: 'object',
      properties: {
        resource: buildResourceParam(resources),
        ids: { type: 'string', description: 'Comma-separated list of record IDs' },
      },
      required: ['resource', 'ids'],
    },
  });

  if (!readOnly) {
    tools.push({
      name: 'svadmin_create',
      description: 'Create a new record in a resource.',
      readOnly: false,
      concurrent: false,
      destructive: false,
      inputSchema: {
        type: 'object',
        properties: {
          resource: buildResourceParam(resources),
          data: { type: 'string', description: 'JSON-encoded record data to create' },
        },
        required: ['resource', 'data'],
      },
    });

    tools.push({
      name: 'svadmin_update',
      description: 'Update an existing record by ID in a resource.',
      readOnly: false,
      concurrent: false,
      destructive: false,
      inputSchema: {
        type: 'object',
        properties: {
          resource: buildResourceParam(resources),
          id: { type: 'string', description: 'Record ID to update' },
          data: { type: 'string', description: 'JSON-encoded partial record data' },
        },
        required: ['resource', 'id', 'data'],
      },
    });

    tools.push({
      name: 'svadmin_delete',
      description: 'Delete a record by ID from a resource.',
      readOnly: false,
      concurrent: false,
      destructive: true,
      inputSchema: {
        type: 'object',
        properties: {
          resource: buildResourceParam(resources),
          id: { type: 'string', description: 'Record ID to delete' },
        },
        required: ['resource', 'id'],
      },
    });
  }

  tools.push({
    name: 'svadmin_getDiagnostics',
    description:
      'Fetch current SVAdmin runtime diagnostics, including health status, configured providers, active resources, and error events.',
    readOnly: true,
    concurrent: true,
    destructive: false,
    inputSchema: {
      type: 'object',
      properties: {},
    },
  });

  tools.push({
    name: 'svadmin_getSelfHealingPrompt',
    description:
      'Get an AI-ready self-healing diagnosis report from runtime errors captured by SVAdmin DevTools, with structured root causes and suggested code fixes.',
    readOnly: true,
    concurrent: true,
    destructive: false,
    inputSchema: {
      type: 'object',
      properties: {},
    },
  });

  tools.push({
    name: 'svadmin_getManifest',
    description:
      'Get the active SVAdmin application manifest including registered resources, fields, operations, and data provider metadata.',
    readOnly: true,
    concurrent: true,
    destructive: false,
    inputSchema: {
      type: 'object',
      properties: {},
    },
  });

  tools.push({
    name: 'svadmin_generateResource',
    description:
      'Zero-hallucination code generator for SVAdmin. Infers ResourceDefinition, TypeBox validation, and complete Svelte 5 AutoTable/AutoForm component snippets from sample records, JSON Schema, or database column definitions.',
    readOnly: true,
    concurrent: true,
    destructive: false,
    inputSchema: {
      type: 'object',
      properties: {
        resource: { type: 'string', description: 'Name of the resource to generate (e.g. "orders", "users")' },
        sourceType: {
          type: 'string',
          enum: ['sampleData', 'jsonSchema', 'databaseColumns'],
          description: 'Type of input payload',
        },
        payload: { type: 'string', description: 'JSON-serialized payload matching the sourceType' },
        idKey: { type: 'string', description: 'Primary key name (defaults to "id")' },
        label: { type: 'string', description: 'Human-readable resource label' },
        target: {
          type: 'string',
          enum: ['web', 'gpui'],
          description: 'Optional component snippet target (defaults to "web")',
        },
      },
      required: ['resource', 'sourceType', 'payload'],
    },
  });

  tools.push({
    name: 'svadmin_applyResourcePatch',
    description:
      'Applies a structured writeback patch derived from the Visual Inspector (Click-to-Edit), generating verified code snippets and agent prompts to update ResourceDefinitions, column visibility, or field properties.',
    readOnly: true,
    concurrent: true,
    destructive: false,
    inputSchema: {
      type: 'object',
      properties: {
        resource: { type: 'string', description: 'Resource name to patch' },
        action: {
          type: 'string',
          enum: ['updateField', 'toggleColumnVisibility', 'updateColumnTitle', 'updatePageSize', 'reorderColumns'],
          description: 'Patch action to perform',
        },
        field: { type: 'string', description: 'Field name targeted' },
        column: { type: 'string', description: 'Column name targeted' },
        value: { type: 'string', description: 'JSON-serialized or string patch value' },
        targetComponent: { type: 'string', description: 'Component context (e.g. AutoTable, AutoForm)' },
        sourceCode: { type: 'string', description: 'Optional resource source code for deterministic Acorn AST writeback' },
      },
      required: ['resource', 'action'],
    },
  });

  tools.push({
    name: 'svadmin_verifyGovernance',
    description:
      'Runs the SVAdmin Vibe Coding architectural governance check on the supplied sources, verifying data provider isolation (no unmanaged fetch/axios) and escape-hatch annotation discipline. Returns the same verdict as `bun run check:vibe-governance`.',
    readOnly: true,
    concurrent: true,
    destructive: false,
    inputSchema: {
      type: 'object',
      properties: {
        files: {
          type: 'string',
          description: 'JSON-serialized array of { path, content } sources to scan (for example the files an agent just edited).',
        },
        strict: {
          type: 'boolean',
          default: true,
          description:
            'Require every @vibe-escape annotation to carry a non-empty reason before it suppresses the current or immediately following statement (defaults to true, matching `bun run check:vibe-governance`).',
        },
        checkAgentSemantics: {
          type: 'boolean',
          default: true,
          description:
            'Also scan Svelte views for non-semantic clickable div/span controls lacking A11y roles (defaults to true, matching `bun run check:vibe-governance`).',
        },
      },
      required: ['files'],
    },
  });

  if (appsEnabled && appsConfig.exposeRenderTool) {
    tools.push({
      name: 'svadmin_renderView',
      description:
        'Render an interactive SEP-1865 MCP-App (`ui://svadmin/...`) sandbox view (modern SVAdmin table, record detail inspector, audit timeline, or runtime diagnostics).',
      readOnly: true,
      concurrent: true,
      destructive: false,
      inputSchema: {
        type: 'object',
        properties: {
          view: {
            type: 'string',
            enum: ['table', 'detail', 'audit-timeline', 'diagnostics'],
            description: 'Interactive view kind to render',
          },
          resource: buildResourceParam(resources),
          id: { type: 'string', description: 'Record ID when view is "detail"' },
          page: { type: 'number', description: 'Page number (1-indexed)', default: 1 },
          pageSize: { type: 'number', description: 'Records per page', default: 20 },
          title: { type: 'string', description: 'Optional custom view title' },
        },
        required: ['view'],
      },
    });
  }

  return tools;
}

export function deriveMCPToolAnnotations(tool: Pick<MCPTool, 'readOnly' | 'destructive'>) {
  const readOnlyHint = tool.readOnly === true;
  const destructiveHint = tool.destructive === true;
  return {
    readOnlyHint,
    destructiveHint,
    idempotentHint: readOnlyHint,
    requiresConfirmation: destructiveHint || !readOnlyHint,
  };
}

export function projectMCPToolSchema(tool: MCPTool): MCPTool {
  return {
    name: tool.name,
    description: tool.description,
    inputSchema: {
      type: tool.inputSchema.type,
      properties: { ...tool.inputSchema.properties },
      ...(tool.inputSchema.required ? { required: [...tool.inputSchema.required] } : {}),
    },
    ...(tool.readOnly !== undefined ? { readOnly: tool.readOnly } : {}),
    ...(tool.concurrent !== undefined ? { concurrent: tool.concurrent } : {}),
    ...(tool.destructive !== undefined ? { destructive: tool.destructive } : {}),
    annotations: tool.annotations ?? deriveMCPToolAnnotations(tool),
    ...(tool._meta !== undefined ? { _meta: tool._meta } : {}),
  };
}

export interface ProjectedResourceMCPJsonSchema {
  readonly type: 'object';
  readonly properties: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  readonly required?: readonly string[];
  readonly additionalProperties: false;
}

/**
 * Projects a `@svadmin/core` `ResourceDefinition` (including one derived from `defineUnifiedEntitySchema`)
 * into a typed JSON Schema for MCP `create` / `update` / `filter` operations.
 */
export function projectResourceMCPJsonSchema(
  resource: import('@svadmin/core').ResourceDefinition,
  mode: 'create' | 'update' | 'filter' = 'create',
): ProjectedResourceMCPJsonSchema {
  const properties: Record<string, Readonly<Record<string, unknown>>> = {};
  const required: string[] = [];

  for (const field of resource.fields) {
    if (mode === 'filter' && field.searchable === false && field.filterable === false) continue;
    if ((mode === 'create' || mode === 'update') && field.showInForm === false) continue;
    const prop: Record<string, unknown> = { description: field.label };
    if (field.type === 'number' || field.type === 'currency' || field.type === 'money' || field.type === 'percent') {
      prop['type'] = 'number';
    } else if (field.type === 'boolean') {
      prop['type'] = 'boolean';
    } else if (
      field.type === 'multiselect' ||
      field.type === 'tags' ||
      field.type === 'cascader' ||
      field.type === 'daterange' ||
      field.type === 'dateTimeRange'
    ) {
      prop['type'] = 'array';
      prop['items'] = { type: 'string' };
    } else if (field.type === 'json' || field.type === 'jsonCode') {
      prop['type'] = 'object';
    } else {
      prop['type'] = 'string';
    }
    if (prop['type'] === 'string' && field.options && field.options.length > 0) {
      prop['enum'] = field.options.map((opt) => String(opt.value));
    }
    properties[field.key] = prop;
    if (mode === 'create' && field.required) {
      required.push(field.key);
    }
  }

  return {
    type: 'object',
    properties,
    ...(required.length > 0 ? { required } : {}),
    additionalProperties: false,
  };
}
