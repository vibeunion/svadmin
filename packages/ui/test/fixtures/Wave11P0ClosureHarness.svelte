<script lang="ts">
  import { untrack } from 'svelte';
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import { defineResource, provideAdminContext, type DataProvider, type ResourceDefinition, type RouterProvider } from '@svadmin/core';
  import { Type } from 'typebox';
  import OverflowList from '../../src/components/OverflowList.svelte';
  import LayoutKeepAliveViewport from '../../src/components/LayoutKeepAliveViewport.svelte';
  import ModalForm from '../../src/components/ModalForm.svelte';
  import Layout from '../../src/components/Layout.svelte';
  import { uiPreferences, resetUiPreferences } from '../../src/ui-preferences.svelte.js';

  interface Props {
    mode: 'overflow' | 'keepalive' | 'topnav' | 'schema-modal';
    activePath?: string;
    activePaths?: string[];
    refreshEpochs?: Record<string, number>;
    onCreate?: (variables: Record<string, unknown>) => void;
    onFormSuccess?: () => void;
  }

  let {
    mode,
    activePath = '/',
    activePaths = ['/', '/users'],
    refreshEpochs = {},
    onCreate,
    onFormSuccess,
  }: Props = $props();

  const postSchema = Type.Object({
    id: Type.String(),
    title: Type.String(),
  });

  const resources: ResourceDefinition[] = [{
    name: 'posts',
    label: 'Posts',
    contract: defineResource('posts', {
      record: postSchema,
      create: Type.Object({ title: Type.String({ minLength: 1 }) }),
    }),
    fields: [
      { key: 'title', label: 'Post Title', type: 'text', required: true },
    ],
  }];

  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async () => ({ data: [], total: 0 }),
    getOne: async ({ id }) => ({ data: { id, title: 'Sample' } as never }),
    create: async ({ variables }) => {
      onCreate?.(variables as Record<string, unknown>);
      return { data: { id: 'created-1', ...(variables as Record<string, unknown>) } as never };
    },
    update: async ({ id, variables }) => ({ data: { id, ...(variables as Record<string, unknown>) } as never }),
    deleteOne: async ({ id }) => ({ data: { id } as never }),
  };

  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/', params: {} }),
  };

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  provideAdminContext({
    dataProvider,
    resources,
    routerProvider,
  });

  if (untrack(() => mode) === 'topnav') {
    resetUiPreferences();
    uiPreferences.navigation = 'top';
  }

  const manyMenu = Array.from({ length: 10 }, (_, idx) => ({
    name: `item-${idx}`,
    label: `Nav ${idx + 1}`,
    href: `/item-${idx}`,
  }));
</script>

<QueryClientProvider client={queryClient}>
  {#if mode === 'overflow'}
    <OverflowList items={['Alpha', 'Beta', 'Gamma', 'Delta']} maxVisible={2}>
      {#snippet item(entry)}
        <span data-overflow-pill={entry} class="px-2 py-1 text-xs">{entry}</span>
      {/snippet}
    </OverflowList>
  {:else if mode === 'keepalive'}
    <LayoutKeepAliveViewport keepAlive {activePath} {activePaths} {refreshEpochs}>
      {#snippet renderRoute(routePath)}
        <div data-route-pane={routePath}>
          <input data-route-input={routePath} placeholder={`Draft for ${routePath}`} />
        </div>
      {/snippet}
      <div>Fallback</div>
    </LayoutKeepAliveViewport>
  {:else if mode === 'topnav'}
    <Layout title="Top Overflow App" menu={manyMenu} maxTopNavItems={4}>
      <div>Body</div>
    </Layout>
  {:else}
    <ModalForm
      open={true}
      title="Create Post"
      resourceName="posts"
      showSaveAndContinue
      {onFormSuccess}
    />
  {/if}
</QueryClientProvider>
