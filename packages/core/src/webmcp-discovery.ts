import type { ResolvedAdminConfig } from './admin-config';
import type { FieldDefinition, ResourceDefinition } from './types';
import type { WebMcpToolDescriptor } from './webmcp';

export interface SvadminAgentRouteDescriptor {
  readonly path: string;
  readonly title: string;
  readonly description?: string;
  readonly resource?: string;
  readonly queryParams?: readonly string[];
  readonly permission?: string;
}

export interface SvadminDiscoveryResourceEntry {
  readonly name: string;
  readonly label: string;
  readonly listPath: string;
  readonly createPath: string | null;
  readonly primaryKey: string;
  readonly searchableFields: readonly string[];
  readonly filterableFields: readonly string[];
  readonly sortableFields: readonly string[];
  readonly editableFields: readonly string[];
  readonly pageTools: readonly string[];
}

export interface SvadminModelContextManifest {
  readonly schemaVersion: '2026-11';
  readonly name: string;
  readonly version: string;
  readonly description: string;
  readonly llmsTxtPath: string;
  readonly openapiPath?: string;
  readonly urlQueryConvention: string;
  readonly webMcpEntrypoint: 'document.modelContext';
  readonly webMcpBridgeGlobal: 'window.__SVADMIN_AGENT__';
  readonly resources: readonly SvadminDiscoveryResourceEntry[];
  readonly routes: readonly SvadminAgentRouteDescriptor[];
  readonly staticTools: readonly WebMcpToolDescriptor[];
}

export interface SvadminDiscoveryOptions {
  readonly name?: string;
  readonly version?: string;
  readonly description?: string;
  readonly basePath?: string;
  readonly llmsTxtPath?: string;
  readonly openapiPath?: string;
  readonly resources?: readonly ResourceDefinition[];
  readonly config?: Pick<ResolvedAdminConfig, 'name' | 'resources'>;
  readonly routes?: readonly SvadminAgentRouteDescriptor[];
  readonly staticTools?: readonly WebMcpToolDescriptor[];
  /** Optional resource name whitelist for per-actor permission pruning. */
  readonly allowedResources?: readonly string[];
  /** Optional route permission predicate for per-actor route pruning. */
  readonly canAccessPermission?: (permission: string) => boolean;
}

function normalizePathPrefix(basePath: string | undefined): string {
  if (!basePath || basePath === '/') return '';
  return `/${basePath.replace(/^\/+|\/+$/g, '')}`;
}

function extractFieldCapabilities(fields: readonly FieldDefinition[], primaryKey = 'id') {
  const searchable: string[] = [];
  const filterable: string[] = [];
  const sortable: string[] = [];
  const editable: string[] = [];

  for (const field of fields) {
    if (field.type === 'password') continue;
    if (field.searchable) searchable.push(field.key);
    if (field.filterable || field.type === 'select' || field.type === 'boolean') {
      filterable.push(field.key);
    }
    if (field.sortable !== false && field.showInList !== false) {
      sortable.push(field.key);
    }
    if (
      field.key !== primaryKey &&
      field.showInForm !== false &&
      (field.showInCreate !== false || field.showInEdit !== false)
    ) {
      editable.push(field.key);
    }
  }

  return { searchable, filterable, sortable, editable };
}

/**
 * Builds the `/.well-known/model-context.json` discovery payload from SVAdmin
 * `ResourceDefinition` contracts, route metadata, and optional actor permissions.
 */
export function buildSvadminModelContextManifest(
  options: SvadminDiscoveryOptions = {},
): SvadminModelContextManifest {
  const name = options.name ?? options.config?.name ?? 'SVAdmin Application';
  const version = options.version ?? '1.0.0';
  const description =
    options.description ?? `${name} agent discovery manifest for URL navigation and live WebMCP page tools`;
  const prefix = normalizePathPrefix(options.basePath);
  const llmsTxtPath = options.llmsTxtPath ?? `${prefix}/llms.txt`;
  const rawResources = options.resources ?? options.config?.resources ?? [];
  const allowedSet = options.allowedResources ? new Set(options.allowedResources) : null;

  const resources: SvadminDiscoveryResourceEntry[] = rawResources
    .filter((res) => (allowedSet === null ? true : allowedSet.has(res.name)))
    .map((res) => {
      const caps = extractFieldCapabilities(res.fields, res.primaryKey ?? 'id');
      const canCreate = res.canCreate !== false;
      const canEdit = res.canEdit !== false;
      const pageTools: string[] = [
        `svadmin_table_${res.name}_inspect`,
        `svadmin_table_${res.name}_filter`,
        `svadmin_table_${res.name}_select`,
      ];
      if (canCreate || canEdit) {
        pageTools.push(
          `svadmin_form_${res.name}_inspect`,
          `svadmin_form_${res.name}_fill`,
          `svadmin_form_${res.name}_reset`,
          `svadmin_form_${res.name}_submit`,
        );
      }

      return {
        name: res.name,
        label: res.label,
        listPath: `${prefix}/${res.name}`,
        createPath: canCreate ? `${prefix}/${res.name}/create` : null,
        primaryKey: res.primaryKey ?? 'id',
        searchableFields: caps.searchable,
        filterableFields: caps.filterable,
        sortableFields: caps.sortable,
        editableFields: caps.editable,
        pageTools,
      };
    });

  const routes = (options.routes ?? []).filter((route) => {
    if (route.resource && allowedSet !== null && !allowedSet.has(route.resource)) return false;
    if (route.permission && options.canAccessPermission && !options.canAccessPermission(route.permission)) {
      return false;
    }
    return true;
  });

  return {
    schemaVersion: '2026-11',
    name,
    version,
    description,
    llmsTxtPath,
    ...(options.openapiPath !== undefined ? { openapiPath: options.openapiPath } : {}),
    urlQueryConvention: '?page=1&pageSize=20&sort=<field>&order=asc|desc&q=<keyword>&<field>=<value>',
    webMcpEntrypoint: 'document.modelContext',
    webMcpBridgeGlobal: 'window.__SVADMIN_AGENT__',
    resources,
    routes,
    staticTools: [...(options.staticTools ?? [])],
  };
}

/**
 * Builds an llmstxt.org-compliant `/llms.txt` site map tailored for AI browser
 * agents operating SVAdmin applications via URL query jumps and WebMCP tools.
 */
export function buildSvadminLlmsTxt(options: SvadminDiscoveryOptions = {}): string {
  const manifest = buildSvadminModelContextManifest(options);
  const prefix = normalizePathPrefix(options.basePath);
  const lines: string[] = [
    `# ${manifest.name}`,
    '',
    `> ${manifest.description}`,
    '',
    '## Discovery & Live Execution Protocols',
    `- Structured tool & resource manifest: \`${prefix}/.well-known/model-context.json\``,
    ...(manifest.openapiPath ? [`- Backend OpenAPI 3.1 contract: \`${manifest.openapiPath}\``] : []),
    '- Live in-page W3C WebMCP registry: `document.modelContext` (`getTools` / `executeTool`) and `window.__SVADMIN_AGENT__`',
    `- List URL query jump convention: \`${manifest.urlQueryConvention}\``,
    '',
  ];

  if (manifest.resources.length > 0) {
    lines.push('## Managed Resources');
    for (const res of manifest.resources) {
      const filters = res.filterableFields.length > 0 ? res.filterableFields.join(', ') : 'none';
      const search = res.searchableFields.length > 0 ? res.searchableFields.join(', ') : 'none';
      const editable = res.editableFields.length > 0 ? res.editableFields.join(', ') : 'read-only';
      lines.push(
        `- **${res.label}** (\`${res.name}\`): list=\`${res.listPath}\`${res.createPath ? `, create=\`${res.createPath}\`` : ''} | filterable=[${filters}] | searchable=[${search}] | formFields=[${editable}]`,
      );
    }
    lines.push('');
  }

  if (manifest.routes.length > 0) {
    lines.push('## Application Workbenches & Routes');
    for (const route of manifest.routes) {
      const queryHint =
        route.queryParams && route.queryParams.length > 0
          ? ` (query: ${route.queryParams.map((p) => `\`${p}\``).join(', ')})`
          : '';
      const permHint = route.permission ? ` [perm: \`${route.permission}\`]` : '';
      const desc = route.description ? ` — ${route.description}` : '';
      lines.push(`- \`${route.path}\`: ${route.title}${queryHint}${permHint}${desc}`);
    }
    lines.push('');
  }

  if (manifest.staticTools.length > 0) {
    lines.push('## Workbench Page Tools');
    for (const tool of manifest.staticTools) {
      const badge = tool.annotations.readOnlyHint
        ? '[read-only]'
        : tool.annotations.destructiveHint
          ? '[destructive: confirm-required]'
          : tool.annotations.consequentialHint || tool.annotations.requiresConfirmation
            ? '[consequential: confirm-required]'
            : '[write: safe-prefill]';
      lines.push(`- \`${tool.name}\` ${badge}: ${tool.description}`);
    }
    lines.push('');
  }

  lines.push(
    '## Agent Execution Rules',
    '1. Prefer URL query navigation (`?q=...&<field>=...`) or `svadmin_table_<resource>_filter` over clicking filter dropdowns.',
    '2. Inspect active page tools via `await document.modelContext.getTools()` or `window.__SVADMIN_AGENT__.listTools()` after navigation.',
    '3. Use `svadmin_form_<resource>_fill` (`readOnlyHint: false, consequentialHint: false`) to prefill drafts so the user can visually verify fields.',
    '4. Never invoke `svadmin_form_<resource>_submit` or any `consequentialHint: true` tool unless `userConfirmed: true` is explicitly granted by the user.',
    '',
  );

  return lines.join('\n');
}
