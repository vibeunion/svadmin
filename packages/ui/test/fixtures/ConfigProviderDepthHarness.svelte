<script lang="ts">
  import ConfigProvider, { type ComponentConfig } from '../../src/components/ConfigProvider.svelte';
  import AdminApp from '../../src/components/AdminApp.svelte';
  import AutoTable from '../../src/components/AutoTable.svelte';
  import AutoForm from '../../src/components/AutoForm.svelte';
  import ModalForm from '../../src/components/ModalForm.svelte';
  import QueryFilter from '../../src/components/QueryFilter.svelte';
  import { Input } from '../../src/components/ui/input/index.js';
  import { defineResource, type DataProvider, type ResourceDefinition, type RouterProvider } from '@svadmin/core';
  import { definedOptions } from '@svadmin/core/options';
  import { Type } from 'typebox';

  interface Props {
    direction?: 'ltr' | 'rtl';
    locale?: string;
    cssOverrides?: Record<string, string>;
    componentDefaults?: ComponentConfig['componentDefaults'];
    localeMessages?: Record<string, string>;
    explicitTableDensity?: 'compact' | 'comfortable';
    explicitFormLayout?: 'vertical' | 'horizontal' | 'inline';
  }

  let {
    direction = 'ltr',
    locale = 'en',
    cssOverrides,
    componentDefaults,
    localeMessages,
    explicitTableDensity,
    explicitFormLayout,
  }: Props = $props();

  const schema = Type.Object({
    id: Type.String(),
    name: Type.String(),
  });
  const writeSchema = Type.Object({
    name: Type.String(),
  });

  const resources: ResourceDefinition[] = [{
    name: 'users',
    label: 'Users',
    contract: defineResource('users', { record: schema, create: writeSchema }),
    fields: [{ key: 'name', label: 'Name', type: 'text', filterable: true }],
  }];

  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async () => ({ data: [{ id: '1', name: 'Alice' }] as never, total: 1 }),
    getOne: async () => ({ data: { id: '1', name: 'Alice' } as never }),
    create: async ({ variables }) => ({ data: { id: '2', ...(variables as Record<string, unknown>) } as never }),
    update: async ({ id, variables }) => ({ data: { id, ...(variables as Record<string, unknown>) } as never }),
    deleteOne: async ({ id }) => ({ data: { id } as never }),
  };

  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/', params: {} }),
  };
</script>

{#snippet dashboard()}
  <AutoTable
    resourceName="users"
    syncWithLocation={false}
    {...definedOptions({ density: explicitTableDensity })}
  />
  <AutoForm
    resourceName="users"
    mode="create"
    showHeader={false}
    {...definedOptions({ layout: explicitFormLayout })}
  />
  <ModalForm title="Dialog" open={true} />
  <QueryFilter />
  <Input data-testid="defaulted-input" />
{/snippet}

<ConfigProvider
  {direction}
  {locale}
  {...definedOptions({ cssOverrides, componentDefaults, localeMessages })}
>
  <AdminApp {dataProvider} {resources} {routerProvider} {locale} {dashboard} />
</ConfigProvider>
