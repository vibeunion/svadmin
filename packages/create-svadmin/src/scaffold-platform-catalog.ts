/**
 * Scaffold platform static catalogs, manifest types, and JSON Schema builder.
 */
import type { AuthProviderChoice, DataProviderChoice } from './project-manifest';

export const SCAFFOLD_CONFIG_PATH = 'src/svadmin.config.ts';
export const ADMIN_AI_MANIFEST_FILENAME = 'svadmin.ai.json';
export const ADMIN_SCHEMA_FILENAME = 'svadmin.schema.json';

export interface ScaffoldPlatformOptions {
  projectName: string;
  dataProvider: DataProviderChoice;
  authProvider: AuthProviderChoice;
  /** `@svadmin/create` version, recorded in the manifest migration section. */
  scaffoldVersion?: string;
  /** `@svadmin/core` range the project targets. */
  coreVersionRange?: string;
}

export interface ScaffoldPlatformFile {
  path: string;
  content: string;
}

export interface ScaffoldPlatformFiles {
  config: ScaffoldPlatformFile;
  aiManifest: ScaffoldPlatformFile;
  schema: ScaffoldPlatformFile;
}

export interface ScaffoldProviderDescriptor {
  package: string | null;
  capabilities: readonly string[];
}

export interface ScaffoldResourceField {
  key: string;
  label: string;
  type: string;
  required: boolean;
}

export interface ScaffoldResource {
  name: string;
  label: string;
  fields: readonly ScaffoldResourceField[];
  operations: readonly string[];
}

export interface AdminManifestRoute {
  resource: string;
  path: string;
  operations: readonly string[];
}

export interface AdminManifestComponent {
  name: string;
  package: string;
  import: string;
}

export interface AdminManifestMigration {
  scaffoldVersion: string;
  coreVersionRange: string | null;
  notes: readonly string[];
}

export interface AdminManifestProviderCatalogEntry {
  name: string;
  package: string;
  capabilities: readonly string[];
  stability: string;
}

/**
 * The official provider ecosystem. This is the capability catalog AI tooling and
 * `svadmin add provider` consult; each entry mirrors the package's `svadmin`
 * metadata in package.json.
 */
export const SCAFFOLD_OFFICIAL_PROVIDERS: readonly AdminManifestProviderCatalogEntry[] = [
  {
    name: 'simple-rest',
    package: '@svadmin/simple-rest',
    capabilities: ['data', 'jwt-auth', 'session'],
    stability: 'stable',
  },
  {
    name: 'supabase',
    package: '@svadmin/supabase',
    capabilities: ['data', 'auth', 'live', 'storage', 'audit'],
    stability: 'stable',
  },
  { name: 'graphql', package: '@svadmin/refine-adapter', capabilities: ['data', 'graphql'], stability: 'stable' },
  {
    name: 'rest',
    package: '@svadmin/rest',
    capabilities: ['data', 'rest', 'custom-endpoints'],
    stability: 'experimental',
  },
  { name: 'airtable', package: '@svadmin/refine-adapter', capabilities: ['data'], stability: 'stable' },
  {
    name: 'appwrite',
    package: '@svadmin/appwrite',
    capabilities: ['data', 'auth', 'storage', 'live'],
    stability: 'stable',
  },
  { name: 'directus', package: '@svadmin/directus', capabilities: ['data', 'auth'], stability: 'stable' },
  { name: 'drizzle', package: '@svadmin/drizzle', capabilities: ['server-data', 'migrations'], stability: 'stable' },
  { name: 'elysia', package: '@svadmin/elysia', capabilities: ['server-data'], stability: 'stable' },
  {
    name: 'firebase',
    package: '@svadmin/refine-adapter',
    capabilities: ['data', 'auth', 'storage', 'live'],
    stability: 'stable',
  },
  {
    name: 'hasura',
    package: '@svadmin/refine-adapter',
    capabilities: ['data', 'graphql', 'live'],
    stability: 'stable',
  },
  { name: 'medusa', package: '@svadmin/refine-adapter', capabilities: ['data', 'auth'], stability: 'stable' },
  { name: 'nestjs-query', package: '@svadmin/refine-adapter', capabilities: ['data', 'graphql'], stability: 'stable' },
  { name: 'nestjsx-crud', package: '@svadmin/refine-adapter', capabilities: ['data'], stability: 'stable' },
  {
    name: 'pocketbase',
    package: '@svadmin/pocketbase',
    capabilities: ['data', 'auth', 'storage', 'live'],
    stability: 'stable',
  },
  { name: 'sanity', package: '@svadmin/sanity', capabilities: ['data', 'live'], stability: 'stable' },
  { name: 'strapi', package: '@svadmin/refine-adapter', capabilities: ['data', 'auth'], stability: 'stable' },
  {
    name: 'refine-adapter',
    package: '@svadmin/refine-adapter',
    capabilities: ['adapter', 'refine-bridge'],
    stability: 'stable',
  },
  { name: 'sso', package: '@svadmin/sso', capabilities: ['auth', 'oidc', 'oauth2'], stability: 'stable' },
  { name: 'sveltekit', package: '@svadmin/sveltekit', capabilities: ['router', 'ssr'], stability: 'stable' },
];

export interface AdminAiManifest {
  $schema: string;
  version: 1;
  project: {
    name: string;
    entrypoints: {
      config: string;
      manifest: string;
    };
    commands: Readonly<Record<string, string>>;
    testCommand: string | null;
    forbiddenImports: readonly string[];
  };
  providers: {
    data: { choice: DataProviderChoice } & ScaffoldProviderDescriptor;
    auth: { choice: AuthProviderChoice } & ScaffoldProviderDescriptor;
  };
  resources: readonly ScaffoldResource[];
  routes: readonly AdminManifestRoute[];
  components: readonly AdminManifestComponent[];
  providerCatalog: readonly AdminManifestProviderCatalogEntry[];
  migration: AdminManifestMigration;
  plugins: readonly unknown[];
  guidance: readonly string[];
}

/** Provider capability matrix; the single source the CLI and doctor share. */
export const SCAFFOLD_DATA_PROVIDERS: Record<DataProviderChoice, ScaffoldProviderDescriptor> = {
  'simple-rest': {
    package: '@svadmin/simple-rest',
    capabilities: ['data', 'filter', 'sort', 'pagination'],
  },
  supabase: {
    package: '@svadmin/supabase',
    capabilities: ['data', 'auth', 'live', 'storage'],
  },
  graphql: {
    package: '@svadmin/refine-adapter',
    capabilities: ['data', 'graphql'],
  },
  rest: {
    package: '@svadmin/rest',
    capabilities: ['data', 'rest', 'custom-endpoints'],
  },
  airtable: {
    package: '@svadmin/refine-adapter',
    capabilities: ['data'],
  },
  appwrite: {
    package: '@svadmin/appwrite',
    capabilities: ['data', 'auth', 'storage', 'live'],
  },
  directus: {
    package: '@svadmin/directus',
    capabilities: ['data', 'auth'],
  },
  drizzle: {
    package: '@svadmin/drizzle',
    capabilities: ['server-data', 'migrations'],
  },
  elysia: {
    package: '@svadmin/elysia',
    capabilities: ['server-data'],
  },
  firebase: {
    package: '@svadmin/refine-adapter',
    capabilities: ['data', 'auth', 'storage', 'live'],
  },
  hasura: {
    package: '@svadmin/refine-adapter',
    capabilities: ['data', 'graphql', 'live'],
  },
  medusa: {
    package: '@svadmin/refine-adapter',
    capabilities: ['data', 'auth'],
  },
  'nestjs-query': {
    package: '@svadmin/refine-adapter',
    capabilities: ['data', 'graphql'],
  },
  'nestjsx-crud': {
    package: '@svadmin/refine-adapter',
    capabilities: ['data'],
  },
  pocketbase: {
    package: '@svadmin/pocketbase',
    capabilities: ['data', 'auth', 'storage', 'live'],
  },
  sanity: {
    package: '@svadmin/sanity',
    capabilities: ['data', 'live'],
  },
  strapi: {
    package: '@svadmin/refine-adapter',
    capabilities: ['data', 'auth'],
  },
  none: {
    package: null,
    capabilities: ['custom'],
  },
};

export const SCAFFOLD_AUTH_PROVIDERS: Record<AuthProviderChoice, ScaffoldProviderDescriptor> = {
  mock: {
    package: null,
    capabilities: ['demo-auth'],
  },
  jwt: {
    package: '@svadmin/simple-rest',
    capabilities: ['jwt-auth', 'session'],
  },
  supabase: {
    package: '@svadmin/supabase',
    capabilities: ['auth', 'session'],
  },
  none: {
    package: null,
    capabilities: [],
  },
};

/** Kept in sync with template/src/resource-contracts.ts and template/src/resources.ts. */
export const SCAFFOLD_RESOURCES: readonly ScaffoldResource[] = [
  {
    name: 'posts',
    label: 'Posts',
    operations: ['list', 'create', 'edit', 'show', 'delete'],
    fields: [
      { key: 'id', label: 'ID', type: 'number', required: true },
      { key: 'title', label: 'Title', type: 'text', required: false },
      { key: 'body', label: 'Body', type: 'textarea', required: false },
      { key: 'userId', label: 'Author', type: 'number', required: false },
    ],
  },
  {
    name: 'users',
    label: 'Users',
    operations: ['list', 'show'],
    fields: [
      { key: 'id', label: 'ID', type: 'number', required: true },
      { key: 'name', label: 'Name', type: 'text', required: false },
      { key: 'username', label: 'Username', type: 'text', required: false },
      { key: 'email', label: 'Email', type: 'email', required: false },
      { key: 'phone', label: 'Phone', type: 'phone', required: false },
      { key: 'website', label: 'Website', type: 'url', required: false },
    ],
  },
  {
    name: 'comments',
    label: 'Comments',
    operations: ['list', 'create', 'edit', 'show', 'delete'],
    fields: [
      { key: 'id', label: 'ID', type: 'number', required: true },
      { key: 'postId', label: 'Post', type: 'number', required: false },
      { key: 'name', label: 'Title', type: 'text', required: false },
      { key: 'email', label: 'Email', type: 'email', required: false },
      { key: 'body', label: 'Body', type: 'textarea', required: false },
    ],
  },
  {
    name: 'todos',
    label: 'Todos',
    operations: ['list', 'create', 'edit', 'show', 'delete'],
    fields: [
      { key: 'id', label: 'ID', type: 'number', required: true },
      { key: 'title', label: 'Title', type: 'text', required: false },
      { key: 'completed', label: 'Done', type: 'boolean', required: false },
      { key: 'userId', label: 'User', type: 'number', required: false },
    ],
  },
];

export const SCAFFOLD_MIGRATION_NOTES = [
  'Run `create-svadmin doctor` after changing providers or dependencies.',
  'Apply dependency migrations with `create-svadmin migrate --write`.',
  'Keep src/svadmin.config.ts and svadmin.ai.json in sync.',
] as const;

/** Curated public UI surface for AI page generation. */
export const SCAFFOLD_UI_COMPONENTS: readonly AdminManifestComponent[] = [
  ...[
    'AdminApp',
    'ResourceOverview',
    'DashboardPage',
    'PageSection',
    'ContentPageShell',
    'ContentPageHeader',
    'SectionHeader',
    'WorkspaceLayout',
    'MetricBlock',
    'FilterToolbar',
    'SettingsGroup',
    'SettingsFieldRow',
    'AutoTable',
    'AutoForm',
    'ShowPage',
    'Layout',
    'Sidebar',
    'Header',
    'CommandPalette',
    'DataState',
    'CreateButton',
    'EditButton',
    'DeleteButton',
    'ShowButton',
    'RefreshButton',
    'ExportButton',
    'ImportButton',
    'FilterBuilder',
    'ConfigErrorScreen',
    'AppFooter',
    'ResizableGrid',
    'HighlightText',
    'Marquee',
    'MediaPlayer',
    'TopProgressBar',
    'PhoneInput',
  ].map((name) => ({ name, package: '@svadmin/ui', import: '@svadmin/ui' })),
  ...['AreaChart', 'ScatterChart'].map((name) => ({ name, package: '@svadmin/charts', import: '@svadmin/charts' })),
  // Opt-in adapters over Svelte ecosystem packages; declared as optional peers.
  { name: 'CodeEditor', package: '@svadmin/ui', import: '@svadmin/ui/code-editor' },
  { name: 'CodeEditorPresets', package: '@svadmin/ui', import: '@svadmin/ui/code-editor/presets' },
  { name: 'JsonEditor', package: '@svadmin/ui', import: '@svadmin/ui/json-editor' },
  { name: 'QRCode', package: '@svadmin/ui', import: '@svadmin/ui/qr-code' },
];

/** JSON Schema (draft 2020-12) for `svadmin.ai.json`, shipped beside it. */
export function buildAdminSchemaJson(): Record<string, unknown> {
  const provider = {
    type: 'object',
    required: ['choice', 'package', 'capabilities'],
    properties: {
      choice: { type: 'string' },
      package: { type: ['string', 'null'] },
      capabilities: { type: 'array', items: { type: 'string' } },
    },
  };
  const field = {
    type: 'object',
    required: ['key', 'label', 'type', 'required'],
    properties: {
      key: { type: 'string' },
      label: { type: 'string' },
      type: { type: 'string' },
      required: { type: 'boolean' },
    },
  };
  const resource = {
    type: 'object',
    required: ['name', 'label', 'fields', 'operations'],
    properties: {
      name: { type: 'string' },
      label: { type: 'string' },
      fields: { type: 'array', items: field },
      operations: { type: 'array', items: { type: 'string' } },
    },
  };
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://svadmin.dev/schemas/svadmin.ai.json',
    title: 'svadmin AI manifest',
    type: 'object',
    required: ['version', 'project', 'providers', 'resources'],
    properties: {
      $schema: { type: 'string' },
      version: { const: 1 },
      project: {
        type: 'object',
        required: ['name', 'entrypoints', 'commands'],
        properties: {
          name: { type: 'string' },
          entrypoints: {
            type: 'object',
            required: ['config', 'manifest'],
            properties: { config: { type: 'string' }, manifest: { type: 'string' } },
          },
          commands: { type: 'object', additionalProperties: { type: 'string' } },
          testCommand: { type: ['string', 'null'] },
          forbiddenImports: { type: 'array', items: { type: 'string' } },
        },
      },
      providers: {
        type: 'object',
        required: ['data', 'auth'],
        properties: { data: provider, auth: provider },
      },
      resources: { type: 'array', items: resource },
      routes: {
        type: 'array',
        items: {
          type: 'object',
          required: ['resource', 'path', 'operations'],
          properties: {
            resource: { type: 'string' },
            path: { type: 'string' },
            operations: { type: 'array', items: { type: 'string' } },
          },
        },
      },
      components: {
        type: 'array',
        items: {
          type: 'object',
          required: ['name', 'package', 'import'],
          properties: {
            name: { type: 'string' },
            package: { type: 'string' },
            import: { type: 'string' },
          },
        },
      },
      providerCatalog: {
        type: 'array',
        items: {
          type: 'object',
          required: ['name', 'package', 'capabilities', 'stability'],
          properties: {
            name: { type: 'string' },
            package: { type: 'string' },
            capabilities: { type: 'array', items: { type: 'string' } },
            stability: { type: 'string' },
          },
        },
      },
      migration: {
        type: 'object',
        required: ['scaffoldVersion', 'notes'],
        properties: {
          scaffoldVersion: { type: 'string' },
          coreVersionRange: { type: ['string', 'null'] },
          notes: { type: 'array', items: { type: 'string' } },
        },
      },
      plugins: { type: 'array' },
      guidance: { type: 'array', items: { type: 'string' } },
    },
  };
}
