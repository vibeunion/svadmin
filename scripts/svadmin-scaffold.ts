#!/usr/bin/env bun
/**
 * SVAdmin Page Scaffold CLI
 *
 * Generates idiomatic Svelte 5 + `@svadmin/ui` admin pages following standard Pro
 * layout conventions and semantic design tokens.
 *
 * Usage:
 *   bun scripts/svadmin-scaffold.ts --type search-table --name OrdersPage --resource orders --out src/pages/OrdersPage.svelte
 *   bun scripts/svadmin-scaffold.ts --type step-form --name OnboardingWizard --dry-run
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export type ScaffoldTemplateType = 'search-table' | 'step-form' | 'detail' | 'workplace' | 'crud';

export interface ScaffoldOptions {
  type: ScaffoldTemplateType;
  name: string;
  resource: string;
  title?: string | undefined;
}

const VALID_TYPES: readonly ScaffoldTemplateType[] = [
  'search-table',
  'step-form',
  'detail',
  'workplace',
  'crud',
];

function toPascalCase(raw: string): string {
  return raw
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
    .join('') || 'AdminPage';
}

function toHumanTitle(resource: string, fallback: string): string {
  const clean = resource.replace(/[_-]+/g, ' ').trim();
  if (!clean) return fallback;
  return clean.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function generateScaffoldSource(options: ScaffoldOptions): string {
  const resource = options.resource.trim() || 'items';
  const title = options.title?.trim() || toHumanTitle(resource, options.name);

  if (options.type === 'search-table') {
    return `<script lang="ts">
  import {
    AutoTable,
    Button,
    Input,
    PageContainer,
    QueryFilter,
    type AutoTableActionRef,
  } from '@svadmin/ui';

  let tableRef = $state<AutoTableActionRef | undefined>(undefined);
  let keyword = $state('');
  let status = $state('');

  function handleSearch(): void {
    void tableRef?.reloadAndRest();
  }

  function handleReset(): void {
    keyword = '';
    status = '';
    tableRef?.reset();
  }
</script>

<PageContainer title="${title}" subTitle="Search, filter, and manage ${resource} records">
  {#snippet extra()}
    <Button variant="outline" size="sm" onclick={() => void tableRef?.reload()}>Refresh</Button>
    <Button size="sm" onclick={() => void tableRef?.reloadAndRest()}>Create</Button>
  {/snippet}

  <div class="space-y-4">
    <QueryFilter cols={3} actionsLayout="vertical-split" onsubmit={handleSearch} onreset={handleReset}>
      <Input bind:value={keyword} placeholder="Search ${resource}..." aria-label="Search ${resource}" />
      <select bind:value={status} class="svadmin-select w-full" aria-label="Status">
        <option value="">All statuses</option>
        <option value="active">Active</option>
        <option value="pending">Pending</option>
        <option value="archived">Archived</option>
      </select>
    </QueryFilter>

    <AutoTable
      resourceName="${resource}"
      headerFilter={true}
      columnEmptyText="-"
      params={{ keyword, status }}
      actionRef={(ref) => { tableRef = ref; }}
    />
  </div>
</PageContainer>
`;
  }

  if (options.type === 'step-form') {
    return `<script lang="ts">
  import {
    PageContainer,
    ProCard,
    ProFormText,
    ProFormSelect,
    StepsForm,
    StepsFormStepForm,
    toast,
  } from '@svadmin/ui';

  async function handleFinish(values: Record<string, unknown>): Promise<boolean> {
    void values;
    toast.success('${title} submitted');
    return true;
  }
</script>

<PageContainer title="${title}" subTitle="Guided multi-step workflow">
  <ProCard bordered>
    <StepsForm onFinish={handleFinish}>
      <StepsFormStepForm name="basic" title="Basic Info">
        <ProFormText name="name" label="Name" required />
        <ProFormSelect
          name="category"
          label="Category"
          options={[
            { label: 'Standard', value: 'standard' },
            { label: 'Priority', value: 'priority' },
          ]}
        />
      </StepsFormStepForm>
      <StepsFormStepForm name="confirm" title="Review & Confirm">
        <ProFormText name="notes" label="Approval Notes" />
      </StepsFormStepForm>
    </StepsForm>
  </ProCard>
</PageContainer>
`;
  }

  if (options.type === 'detail') {
    return `<script lang="ts">
  import {
    Button,
    PageContainer,
    ProCard,
    ProDescriptions,
    StatusBadge,
  } from '@svadmin/ui';

  let { recordId = '1' }: { recordId?: string | number } = $props();
</script>

<PageContainer title="${title} Detail" subTitle={\`Record #\${String(recordId)}\`}>
  {#snippet extra()}
    <StatusBadge status="success" label="Active" />
    <Button variant="outline" size="sm">Export</Button>
  {/snippet}

  <div class="space-y-4">
    <ProCard title="Overview" headerBordered>
      <ProDescriptions
        resource="${resource}"
        id={recordId}
        column={{ xs: 1, sm: 2, lg: 3 }}
        bordered
      />
    </ProCard>
  </div>
</PageContainer>
`;
  }

  if (options.type === 'workplace') {
    return `<script lang="ts">
  import {
    Button,
    MetricBlock,
    PageContainer,
    ProCard,
  } from '@svadmin/ui';

  const metrics = [
    { label: 'Total Records', value: '1,284', trend: '+12.4%', trendTone: 'positive' as const },
    { label: 'Pending Review', value: '18', trend: '-4.2%', trendTone: 'warning' as const },
    { label: 'SLA Compliance', value: '99.4%', trend: '+0.3%', trendTone: 'positive' as const },
    { label: 'Active Operators', value: '42', trend: 'Stable', trendTone: 'neutral' as const },
  ];
</script>

<PageContainer title="${title}" subTitle="Operational metrics and quick actions">
  {#snippet extra()}
    <Button size="sm">New Workflow</Button>
  {/snippet}

  <div class="space-y-4">
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {#each metrics as item (item.label)}
        <ProCard bordered>
          <MetricBlock
            label={item.label}
            value={item.value}
            trend={item.trend}
            trendTone={item.trendTone}
          />
        </ProCard>
      {/each}
    </div>

    <ProCard title="Recent Activity" headerBordered>
      <p class="text-sm text-muted-foreground">Bind your resource stream or ActivityFeed here.</p>
    </ProCard>
  </div>
</PageContainer>
`;
  }

  return `<script lang="ts">
  import {
    AutoForm,
    AutoTable,
    Button,
    DrawerForm,
    PageContainer,
    type AutoTableActionRef,
  } from '@svadmin/ui';

  let tableRef = $state<AutoTableActionRef | undefined>(undefined);
  let createOpen = $state(false);
</script>

<PageContainer title="${title}" subTitle="Full CRUD workspace for ${resource}">
  {#snippet extra()}
    <Button size="sm" onclick={() => { createOpen = true; }}>Create</Button>
  {/snippet}

  <AutoTable
    resourceName="${resource}"
    headerFilter={true}
    columnEmptyText="-"
    actionRef={(ref) => { tableRef = ref; }}
  />

  <DrawerForm bind:open={createOpen} title="Create ${title}" onFinish={async () => { await tableRef?.reload(); return true; }}>
    <AutoForm resourceName="${resource}" mode="create" />
  </DrawerForm>
</PageContainer>
`;
}

export function parseScaffoldArgs(argv: readonly string[]): {
  type: ScaffoldTemplateType;
  name: string;
  resource: string;
  title?: string | undefined;
  out?: string | undefined;
  dryRun: boolean;
} {
  const args = new Map<string, string>();
  let dryRun = false;
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i] ?? '';
    if (token === '--dry-run') {
      dryRun = true;
    } else if (token.startsWith('--') && i + 1 < argv.length) {
      args.set(token.slice(2), argv[i + 1] ?? '');
      i += 1;
    }
  }
  const rawType = (args.get('type') ?? 'search-table') as ScaffoldTemplateType;
  if (!VALID_TYPES.includes(rawType)) {
    throw new Error(`Invalid --type "${rawType}". Expected one of: ${VALID_TYPES.join(', ')}`);
  }
  const resource = args.get('resource') ?? 'items';
  const name = toPascalCase(args.get('name') ?? `${resource}-${rawType}-page`);
  const title = args.get('title');
  const out = args.get('out');
  return { type: rawType, name, resource, title, out, dryRun };
}

if (import.meta.main) {
  const parsed = parseScaffoldArgs(process.argv.slice(2));
  const code = generateScaffoldSource(parsed);
  if (parsed.dryRun || !parsed.out) {
    process.stdout.write(code);
  } else {
    const targetPath = resolve(process.cwd(), parsed.out);
    if (existsSync(targetPath)) {
      console.error(`[svadmin-scaffold] Refusing to overwrite existing file: ${targetPath}`);
      process.exit(1);
    }
    mkdirSync(dirname(targetPath), { recursive: true });
    writeFileSync(targetPath, code, 'utf8');
    console.info(`[OK] Generated ${parsed.type} page at ${targetPath}`);
  }
}
