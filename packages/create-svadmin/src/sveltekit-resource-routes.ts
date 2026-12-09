import type { ScaffoldFile } from './sveltekit-scaffold';

function renderResourceFormErrorBanner(): string {
  return `{#if form?.success === false && form.error}
    <div
      role="alert"
      class="max-w-4xl rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
    >
      <p class="font-medium">{form.error}</p>
      {#if fieldErrorList.length > 0}
        <ul class="mt-1 list-disc pl-5 text-xs">
          {#each fieldErrorList as [key, message] (key)}
            <li>{key}: {message}</li>
          {/each}
        </ul>
      {/if}
    </div>
  {/if}`;
}

function renderProgressiveDraftInputs(): string {
  return `{#each formFieldDefs as field (field.key)}
      {#if field.type === 'file' || field.type === 'image' || field.type === 'images'}
        <input
          type="file"
          name={field.key}
          multiple={field.type === 'images'}
          accept={field.accept}
          class="sr-only"
          tabindex={-1}
          aria-hidden="true"
        />
      {:else}
        {#each serializeEntry(draftValues[field.key]) as val, idx (\`\${field.key}-\${idx}\`)}
          <input type="hidden" name={field.key} value={val} />
        {/each}
      {/if}
    {/each}`;
}

function renderFormDataHelpers(): string {
  return `  function serializeEntry(value: unknown): string[] {
    if (value === undefined || value === null) return [];
    if (typeof Blob !== 'undefined' && value instanceof Blob) return [];
    if (Array.isArray(value)) {
      return value
        .filter((item) => !(typeof Blob !== 'undefined' && item instanceof Blob))
        .map((item) => (typeof item === 'object' && item !== null ? JSON.stringify(item) : String(item)));
    }
    if (typeof value === 'object') return [JSON.stringify(value)];
    return [String(value)];
  }

  function syncDraftToFormData(formData: FormData, values: Record<string, unknown>): void {
    const serialized = serializeFormActionPayload(values);
    if (serialized instanceof FormData) {
      for (const key of new Set(serialized.keys())) {
        formData.delete(key);
        for (const entry of serialized.getAll(key)) {
          formData.append(key, entry);
        }
      }
      return;
    }
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined || value === null) continue;
      formData.delete(key);
      if (typeof Blob !== 'undefined' && value instanceof Blob) {
        formData.append(key, value);
      } else if (Array.isArray(value)) {
        for (const item of value) {
          if (typeof Blob !== 'undefined' && item instanceof Blob) {
            formData.append(key, item);
          } else if (item !== undefined && item !== null) {
            formData.append(key, typeof item === 'object' ? JSON.stringify(item) : String(item));
          }
        }
      } else {
        formData.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
      }
    }
  }`;
}

/**
 * Generates file-based SvelteKit resource routes (`/resources/[resource]`,
 * `create`, `[id]`, `[id]/edit`) backed by `@svadmin/sveltekit/server` loaders
 * and progressive `+page.server.ts` form actions.
 */
export function buildSvelteKitResourceRoutes(safeJsName: string): ScaffoldFile[] {
  return [
    {
      path: 'src/routes/resources/+layout.svelte',
      content: `<script lang="ts">
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { Layout } from '@svadmin/ui';

  let { children }: { children?: Snippet } = $props();
</script>

<Layout title="${safeJsName}" routeMode="path" activePath={page.url.pathname}>
  {@render children?.()}
</Layout>
`,
    },
    {
      path: 'src/routes/resources/+page.svelte',
      content: `<script lang="ts">
  import type { ResourceDefinition } from '@svadmin/core';
  import { ResourceOverview } from '@svadmin/ui';
  import { resources } from '../../resources';

  const resourceList: readonly ResourceDefinition[] = resources;
</script>

<ResourceOverview resources={[...resourceList]} />
`,
    },
    {
      path: 'src/routes/resources/[resource]/+page.server.ts',
      content: `import { error } from '@sveltejs/kit';
import { resolveAdminConfig } from '@svadmin/app';
import { createResourceFormActions, createResourceListLoader } from '@svadmin/sveltekit/server';
import { resolveServerDataProvider } from '../../../lib/server/data-provider';
import config from '../../../svadmin.config';
import { resources } from '../../../resources';
import type { Actions, PageServerLoad } from './$types';

const resolved = resolveAdminConfig(config);

export const load: PageServerLoad = async (event) => {
  const resource = resources.find((entry) => entry.name === event.params.resource);
  const dataProvider = resolveServerDataProvider(resolved.providers.dataProvider, resource);
  if (!resource || !dataProvider) {
    return { resourceName: event.params.resource, records: [], total: 0 };
  }
  return createResourceListLoader(dataProvider, resource)(event);
};

export const actions: Actions = {
  delete: async (event) => {
    const resource = resources.find((entry) => entry.name === event.params.resource);
    const dataProvider = resolveServerDataProvider(resolved.providers.dataProvider, resource);
    if (!resource || !dataProvider) {
      throw error(404, \`Resource "\${event.params.resource}" not found\`);
    }
    return createResourceFormActions(dataProvider, resource).delete(event);
  },
};
`,
    },
    {
      path: 'src/routes/resources/[resource]/+page.ts',
      content: `import type { ResourceDefinition } from '@svadmin/core';
import { resources } from '../../../resources';

export interface ResourcePageData {
  resourceName: string;
  resource: ResourceDefinition | null;
  records?: Record<string, unknown>[];
  total?: number;
}

export const load = ({
  params,
  data,
}: {
  params: { resource: string };
  data?: Partial<ResourcePageData>;
}): ResourcePageData => {
  const matched = resources.find((entry) => entry.name === params.resource) ?? null;
  return {
    ...(data ?? {}),
    resourceName: params.resource,
    resource: matched,
  };
};
`,
    },
    {
      path: 'src/routes/resources/[resource]/+page.svelte',
      content: `<script lang="ts">
  import { AutoTable, CreateButton, PageHeader } from '@svadmin/ui';
  import type { ResourcePageData } from './+page';

  let { data }: { data: ResourcePageData } = $props();
  const pageTitle = $derived(data.resource?.label ?? data.resourceName);
</script>

<div class="space-y-4" data-svadmin-list-page={data.resourceName}>
  <PageHeader title={pageTitle}>
    {#snippet actions()}
      {#if data.resource?.canCreate !== false}
        <CreateButton resource={data.resourceName} />
      {/if}
    {/snippet}
  </PageHeader>
  <AutoTable
    resourceName={data.resourceName}
    dataSource={data.records}
    showHeader={false}
  />
</div>
`,
    },
    {
      path: 'src/routes/resources/[resource]/create/+page.server.ts',
      content: `import { error } from '@sveltejs/kit';
import { resolveAdminConfig } from '@svadmin/app';
import { createResourceFormActions } from '@svadmin/sveltekit/server';
import { resolveServerDataProvider } from '../../../../lib/server/data-provider';
import config from '../../../../svadmin.config';
import { resources } from '../../../../resources';
import type { Actions } from './$types';

const resolved = resolveAdminConfig(config);

export const actions: Actions = {
  default: async (event) => {
    const resource = resources.find((entry) => entry.name === event.params.resource);
    const dataProvider = resolveServerDataProvider(resolved.providers.dataProvider, resource);
    if (!resource || !dataProvider) {
      throw error(404, \`Resource "\${event.params.resource}" not found\`);
    }
    return createResourceFormActions(dataProvider, resource).create(event);
  },
};
`,
    },
    {
      path: 'src/routes/resources/[resource]/create/+page.ts',
      content: `export const load = ({ params }: { params: { resource: string } }) => {
  return { resourceName: params.resource };
};
`,
    },
    {
      path: 'src/routes/resources/[resource]/create/+page.svelte',
      content: `<script lang="ts">
  import { applyAction, enhance } from '$app/forms';
  import { goto, invalidateAll } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { createFormActionBridge, serializeFormActionPayload } from '@svadmin/sveltekit';
  import { AutoForm, Button, PageHeader } from '@svadmin/ui';
  import { resources } from '../../../../resources';

  interface ActionResultData {
    success?: boolean;
    action?: string;
    error?: string;
    fieldErrors?: Record<string, string>;
    values?: Record<string, unknown>;
  }

  let {
    data,
    form,
  }: {
    data: { resourceName: string };
    form?: ActionResultData | null;
  } = $props();

  const resource = $derived(resources.find((entry) => entry.name === data.resourceName));
  const primaryKey = $derived(resource?.primaryKey ?? 'id');
  const formFieldDefs = $derived(
    resource?.fields.filter((f) => f.key !== primaryKey && f.showInForm !== false && f.showInCreate !== false) ?? [],
  );
  const draftFields = $derived(formFieldDefs.map((f) => f.key));
  const hasFileFields = $derived(
    formFieldDefs.some((f) => f.type === 'file' || f.type === 'image' || f.type === 'images'),
  );
  let draftValues = $state<Record<string, unknown>>({});
  let submitting = $state(false);
  let autoFormRef = $state<{ restoreDraft?: (candidate: Record<string, unknown>) => boolean }>();
  const actionBridge = createFormActionBridge({
    resource: () => data.resourceName,
    action: 'create',
  });

  $effect(() => {
    if (form?.success === false && form.values && autoFormRef?.restoreDraft) {
      autoFormRef.restoreDraft(form.values);
    }
  });

${renderFormDataHelpers()}

  const fieldErrorList = $derived(Object.entries(form?.fieldErrors ?? {}));
  const listHref = $derived(
    resolve(...([\`/resources/\${data.resourceName}\`] as unknown as Parameters<typeof resolve>)),
  );
</script>

<div class="space-y-6" data-svadmin-crud-page="create" data-svadmin-resource={data.resourceName}>
  <PageHeader
    title={\`Create \${resource?.label ?? data.resourceName}\`}
    onBack={() => void goto(listHref)}
  />

  ${renderResourceFormErrorBanner()}

  <AutoForm
    bind:this={autoFormRef}
    resourceName={data.resourceName}
    mode="create"
    showHeader={false}
    submitter={false}
    {draftFields}
    onDraftChange={(draft) => {
      draftValues = draft ?? {};
    }}
  />

  <form
    method="POST"
    enctype={hasFileFields ? 'multipart/form-data' : undefined}
    class="flex max-w-4xl items-center gap-3"
    use:enhance={({ formData }) => {
      submitting = true;
      syncDraftToFormData(formData, draftValues);
      actionBridge.prepare?.(formData, draftValues);
      return async ({ result }) => {
        submitting = false;
        if (result.type === 'success') {
          await invalidateAll();
          await goto(listHref);
          return;
        }
        await applyAction(result);
      };
    }}
  >
    ${renderProgressiveDraftInputs()}
    <Button type="submit" disabled={submitting}>
      {submitting ? 'Saving...' : 'Create'}
    </Button>
    <Button type="button" variant="outline" onclick={() => void goto(listHref)}>
      Cancel
    </Button>
  </form>
</div>
`,
    },
    {
      path: 'src/routes/resources/[resource]/[id]/+page.server.ts',
      content: `import { resolveAdminConfig } from '@svadmin/app';
import { createResourceDetailLoader } from '@svadmin/sveltekit/server';
import { resolveServerDataProvider } from '../../../../lib/server/data-provider';
import config from '../../../../svadmin.config';
import { resources } from '../../../../resources';
import type { PageServerLoad } from './$types';

const resolved = resolveAdminConfig(config);

export const load: PageServerLoad = async (event) => {
  const resource = resources.find((entry) => entry.name === event.params.resource);
  const dataProvider = resolveServerDataProvider(resolved.providers.dataProvider, resource);
  if (!resource || !dataProvider) {
    return { resourceName: event.params.resource, id: event.params.id, record: {} };
  }
  return createResourceDetailLoader(dataProvider, resource)(event);
};
`,
    },
    {
      path: 'src/routes/resources/[resource]/[id]/+page.ts',
      content: `export const load = ({
  params,
  data,
}: {
  params: { resource: string; id: string };
  data?: Record<string, unknown>;
}) => {
  return { ...(data ?? {}), resourceName: params.resource, id: params.id };
};
`,
    },
    {
      path: 'src/routes/resources/[resource]/[id]/+page.svelte',
      content: `<script lang="ts">
  import { AutoForm, ShowPage } from '@svadmin/ui';

  let { data }: { data: { resourceName: string; id: string } } = $props();
</script>

<ShowPage resourceName={data.resourceName} id={data.id}>
  <AutoForm resourceName={data.resourceName} id={data.id} mode="show" />
</ShowPage>
`,
    },
    {
      path: 'src/routes/resources/[resource]/[id]/edit/+page.server.ts',
      content: `import { error } from '@sveltejs/kit';
import { resolveAdminConfig } from '@svadmin/app';
import { createResourceDetailLoader, createResourceFormActions } from '@svadmin/sveltekit/server';
import { resolveServerDataProvider } from '../../../../../lib/server/data-provider';
import config from '../../../../../svadmin.config';
import { resources } from '../../../../../resources';
import type { Actions, PageServerLoad } from './$types';

const resolved = resolveAdminConfig(config);

export const load: PageServerLoad = async (event) => {
  const resource = resources.find((entry) => entry.name === event.params.resource);
  const dataProvider = resolveServerDataProvider(resolved.providers.dataProvider, resource);
  if (!resource || !dataProvider) {
    return { resourceName: event.params.resource, id: event.params.id, record: {} };
  }
  return createResourceDetailLoader(dataProvider, resource)(event);
};

export const actions: Actions = {
  update: async (event) => {
    const resource = resources.find((entry) => entry.name === event.params.resource);
    const dataProvider = resolveServerDataProvider(resolved.providers.dataProvider, resource);
    if (!resource || !dataProvider) {
      throw error(404, \`Resource "\${event.params.resource}" not found\`);
    }
    return createResourceFormActions(dataProvider, resource).update(event);
  },
  delete: async (event) => {
    const resource = resources.find((entry) => entry.name === event.params.resource);
    const dataProvider = resolveServerDataProvider(resolved.providers.dataProvider, resource);
    if (!resource || !dataProvider) {
      throw error(404, \`Resource "\${event.params.resource}" not found\`);
    }
    return createResourceFormActions(dataProvider, resource).delete(event);
  },
};
`,
    },
    {
      path: 'src/routes/resources/[resource]/[id]/edit/+page.ts',
      content: `export const load = ({
  params,
  data,
}: {
  params: { resource: string; id: string };
  data?: { record?: Record<string, unknown> } & Record<string, unknown>;
}) => {
  return { ...(data ?? {}), resourceName: params.resource, id: params.id };
};
`,
    },
    {
      path: 'src/routes/resources/[resource]/[id]/edit/+page.svelte',
      content: `<script lang="ts">
  import { applyAction, enhance } from '$app/forms';
  import { goto, invalidateAll } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { createFormActionBridge, serializeFormActionPayload } from '@svadmin/sveltekit';
  import { AutoForm, Button, PageHeader } from '@svadmin/ui';
  import { resources } from '../../../../../resources';

  interface ActionResultData {
    success?: boolean;
    action?: string;
    error?: string;
    fieldErrors?: Record<string, string>;
    values?: Record<string, unknown>;
  }

  let {
    data,
    form,
  }: {
    data: { resourceName: string; id: string; record?: Record<string, unknown> };
    form?: ActionResultData | null;
  } = $props();

  const resource = $derived(resources.find((entry) => entry.name === data.resourceName));
  const primaryKey = $derived(resource?.primaryKey ?? 'id');
  const formFieldDefs = $derived(
    resource?.fields.filter((f) => f.key !== primaryKey && f.showInForm !== false && f.showInEdit !== false) ?? [],
  );
  const draftFields = $derived(formFieldDefs.map((f) => f.key));
  const hasFileFields = $derived(
    formFieldDefs.some((f) => f.type === 'file' || f.type === 'image' || f.type === 'images'),
  );
  let draftValues = $state<Record<string, unknown>>({});
  let submitting = $state(false);
  let deleting = $state(false);
  let autoFormRef = $state<{ restoreDraft?: (candidate: Record<string, unknown>) => boolean }>();
  const actionBridge = createFormActionBridge({
    resource: () => data.resourceName,
    action: 'update',
  });

  $effect(() => {
    if (form?.success === false && form.values && autoFormRef?.restoreDraft) {
      autoFormRef.restoreDraft(form.values);
    }
  });

${renderFormDataHelpers()}

  const fieldErrorList = $derived(Object.entries(form?.fieldErrors ?? {}));
  const listHref = $derived(
    resolve(...([\`/resources/\${data.resourceName}\`] as unknown as Parameters<typeof resolve>)),
  );
  const detailHref = $derived(
    resolve(...([\`/resources/\${data.resourceName}/\${data.id}\`] as unknown as Parameters<typeof resolve>)),
  );
</script>

<div
  class="space-y-6"
  data-svadmin-crud-page="edit"
  data-svadmin-resource={data.resourceName}
  data-svadmin-record-id={data.id}
>
  <PageHeader
    title={\`Edit \${resource?.label ?? data.resourceName} #\${data.id}\`}
    onBack={() => void goto(listHref)}
  >
    {#snippet actions()}
      {#if resource?.canDelete !== false}
        <form
          method="POST"
          action="?/delete"
          use:enhance={() => {
            deleting = true;
            return async ({ result }) => {
              deleting = false;
              if (result.type === 'success') {
                await invalidateAll();
                await goto(listHref);
                return;
              }
              await applyAction(result);
            };
          }}
        >
          <input type="hidden" name={primaryKey} value={data.id} />
          <Button type="submit" variant="destructive" size="sm" disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </form>
      {/if}
    {/snippet}
  </PageHeader>

  ${renderResourceFormErrorBanner()}

  <AutoForm
    bind:this={autoFormRef}
    resourceName={data.resourceName}
    id={data.id}
    mode="edit"
    showHeader={false}
    submitter={false}
    request={data.record ? async () => data.record ?? {} : undefined}
    {draftFields}
    onDraftChange={(draft) => {
      draftValues = draft ?? {};
    }}
  />

  <form
    method="POST"
    action="?/update"
    enctype={hasFileFields ? 'multipart/form-data' : undefined}
    class="flex max-w-4xl items-center gap-3"
    use:enhance={({ formData }) => {
      submitting = true;
      syncDraftToFormData(formData, draftValues);
      actionBridge.prepare?.(formData, draftValues);
      return async ({ result }) => {
        submitting = false;
        if (result.type === 'success') {
          await invalidateAll();
          await goto(detailHref);
          return;
        }
        await applyAction(result);
      };
    }}
  >
    ${renderProgressiveDraftInputs()}
    <Button type="submit" disabled={submitting}>
      {submitting ? 'Saving...' : 'Save'}
    </Button>
    <Button type="button" variant="outline" onclick={() => void goto(detailHref)}>
      Cancel
    </Button>
  </form>
</div>
`,
    },
  ];
}
