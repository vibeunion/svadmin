<script lang="ts">
  import { defineResource, type DataProvider, type FieldDefinition, type ResourceDefinition, type RouterProvider } from '@svadmin/core';
  import { Type } from 'typebox';
  import AdminApp from './AdminApp.svelte';
  import AutoTable from './AutoTable.svelte';

  interface Props {
    onGetList: (params: Parameters<DataProvider['getList']>[0]) => void;
    beforeSearchSubmit: (params: Record<string, unknown>) => Record<string, unknown>;
  }

  let { onGetList, beforeSearchSubmit }: Props = $props();

  const resource: ResourceDefinition = {
    name: 'docs',
    label: 'Docs',
    contract: defineResource('docs', { record: Type.Object({ id: Type.String(), name: Type.String(), tag: Type.String() }) }),
    fields: [
      { key: 'name', label: 'Name', type: 'text', filterable: true },
      { key: 'tag', label: 'Tag', type: 'text', filterable: true },
    ] satisfies FieldDefinition[],
  };

  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async (params) => {
      onGetList(params);
      return {
        data: [
          { id: '1', name: 'DocOne', tag: 'a' },
          { id: '2', name: 'DocTwo', tag: 'b' },
        ] as never,
        total: 2,
      };
    },
    getOne: async () => ({ data: { id: '1', name: 'DocOne', tag: 'a' } as never }),
    create: async () => ({ data: { id: '9' } as never }),
    update: async () => ({ data: { id: '1' } as never }),
    deleteOne: async () => ({ data: { id: '1' } as never }),
  };

  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/', params: {} }),
  };
</script>

{#snippet dashboard()}
  <AutoTable
    resourceName="docs"
    syncWithLocation={false}
    filterMode="bar"
    {beforeSearchSubmit}
  />
{/snippet}

<AdminApp
  {dataProvider}
  resources={[resource]}
  {routerProvider}
  locale="en"
  {dashboard}
/>
