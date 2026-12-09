export interface ProStarterFile {
  path: string;
  content: string;
}

/**
 * Generates a real Pro resource CRUD starter (`ProCrudWorkspace.svelte` and `src/lib/pro-routes.ts`)
 * wired with `AutoTable`, `ProForm`, `PageContainer`, `ProCard`, and `@svadmin/core` DataProvider hooks.
 */
export function buildProStarterFiles(projectName: string): ProStarterFile[] {
  const safeName = projectName.trim() || 'svadmin-pro';
  const safeAttrName = safeName.replace(/"/g, '\\"');

  const workspacePage = `<script lang="ts">
  import { useCreate, useInvalidate, useUpdate } from '@svadmin/core';
  import {
    AutoTable,
    PageContainer,
    ProCard,
    ProForm,
    ProFormSelect,
    ProFormText,
    ProFormTextArea,
  } from '@svadmin/ui/pro';
  import { Button } from '@svadmin/ui/primitives';
  import { posts } from '../resource-contracts';

  let editingRecord = $state<Record<string, unknown> | null>(null);
  let formValues = $state<Record<string, unknown>>({
    title: '',
    userId: '1',
    body: '',
  });
  let statusNotice = $state<string | null>(null);

  const invalidate = useInvalidate();
  const createMutation = useCreate({ resource: posts });
  const updateMutation = useUpdate({ resource: posts });

  function resetEditor(): void {
    editingRecord = null;
    formValues = { title: '', userId: '1', body: '' };
  }

  function startEditing(record: Record<string, unknown>): void {
    editingRecord = record;
    formValues = {
      title: String(record['title'] ?? ''),
      userId: String(record['userId'] ?? '1'),
      body: String(record['body'] ?? ''),
    };
    statusNotice = null;
  }

  async function handleSubmit(values: Record<string, unknown>): Promise<boolean> {
    const payload = {
      title: String(values['title'] ?? '').trim(),
      userId: Number(values['userId'] ?? 1),
      body: String(values['body'] ?? ''),
    };
    const editId = editingRecord?.['id'];
    if (editId !== undefined && editId !== null) {
      await updateMutation.mutateAsync({
        id: editId as string | number,
        values: payload,
      });
      statusNotice = \`Updated post #\${String(editId)}\`;
    } else {
      await createMutation.mutateAsync({ values: payload });
      statusNotice = 'Created new post';
    }
    await invalidate.invalidateResource('posts');
    resetEditor();
    return true;
  }
</script>

<PageContainer
  title="Pro Resource Workspace"
  subTitle="Manage posts for ${safeAttrName} with AutoTable and ProForm"
>
  <div class="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
    <ProCard title="Posts Catalog" headerBordered>
      <AutoTable
        resourceName="posts"
        allowViewSwitch
        onRowClick={(record) => startEditing(record)}
      />
    </ProCard>

    <ProCard
      title={editingRecord ? \`Edit Post #\${String(editingRecord['id'])}\` : 'Create Post'}
      headerBordered
    >
      {#if statusNotice}
        <div class="mb-3 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-foreground">
          {statusNotice}
        </div>
      {/if}
      <ProForm
        bind:values={formValues}
        layout="vertical"
        onFinish={handleSubmit}
      >
        <ProFormText
          name="title"
          label="Title"
          placeholder="Enter post title"
          required
        />
        <ProFormSelect
          name="userId"
          label="Author"
          options={[
            { label: 'User #1 (Admin)', value: '1' },
            { label: 'User #2 (Editor)', value: '2' },
            { label: 'User #3 (Reviewer)', value: '3' },
          ]}
          required
        />
        <ProFormTextArea
          name="body"
          label="Content"
          placeholder="Write summary or notes"
          rows={4}
        />
        {#if editingRecord}
          <div class="pt-2">
            <Button type="button" size="sm" variant="outline" onclick={resetEditor}>
              Cancel Edit
            </Button>
          </div>
        {/if}
      </ProForm>
    </ProCard>
  </div>
</PageContainer>
`;

  const routesModule = `import type { MenuItem } from '@svadmin/core';
import type { AdminPageRoute } from '@svadmin/ui';
import ProCrudWorkspace from '../pages/ProCrudWorkspace.svelte';

export const proMenu: MenuItem[] = [
  {
    name: 'pro-workspace',
    label: 'Pro Workspace',
    icon: 'list',
    href: '/pro/workspace',
  },
];

export const proCustomRoutes: AdminPageRoute[] = [
  {
    path: '/pro/workspace',
    title: 'Pro Resource Workspace',
    component: ProCrudWorkspace,
  },
];
`;

  return [
    { path: 'src/pages/ProCrudWorkspace.svelte', content: workspacePage },
    { path: 'src/lib/pro-routes.ts', content: routesModule },
  ];
}
