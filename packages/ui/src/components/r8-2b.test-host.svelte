<script lang="ts">
  import { QueryClient, setQueryClientContext } from '@tanstack/svelte-query';
  import { Type } from 'typebox';
  import { defineResource, provideAccess, provideAdminContext, type AccessMap, type DataProvider, type RouterProvider } from '@svadmin/core';
  import Access from './Access.svelte';
  import CreateButton from './buttons/CreateButton.svelte';
  import EditButton from './buttons/EditButton.svelte';
  import DeleteButton from './buttons/DeleteButton.svelte';
  import ShowButton from './buttons/ShowButton.svelte';
  import CloneButton from './buttons/CloneButton.svelte';
  import ImportButton from './buttons/ImportButton.svelte';
  import ExportButton from './buttons/ExportButton.svelte';
  import RadioGroup from './RadioGroup.svelte';
  import RadioItem from './RadioItem.svelte';
  import SelectWrapper from './ui/select/select.svelte';
  import Image from './Image.svelte';
  import ImagePreviewGroup from './ImagePreviewGroup.svelte';

  interface Props {
    accessMap?: AccessMap;
    previewCurrent?: number;
    onPreviewChange?: (current: number, prev: number) => void;
    selectValue?: string;
    radioValue?: string;
  }

  let {
    accessMap = {},
    previewCurrent = $bindable(0),
    onPreviewChange,
    selectValue = $bindable(''),
    radioValue = $bindable('a'),
  }: Props = $props();

  const dataProvider: DataProvider = {
    getList: async () => ({ data: [], total: 0 }),
    getOne: async () => ({ data: { id: '1', title: 'Sample' } }),
    create: async () => ({ data: { id: '1', title: 'Sample' } }),
    update: async () => ({ data: { id: '1', title: 'Sample' } }),
    deleteOne: async () => ({ data: { id: '1' } }),
    getApiUrl: () => 'https://api.example.test',
  };
  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/posts', params: {} }),
  };

  const postsContract = defineResource('posts', {
    record: Type.Object({
      id: Type.String(),
      title: Type.String(),
    }),
  });

  setQueryClientContext(new QueryClient());
  provideAdminContext({
    dataProvider,
    routerProvider,
    resources: [
      {
        name: 'posts',
        label: 'Posts',
        contract: postsContract,
        fields: [
          { key: 'id', label: 'ID', type: 'text' },
          { key: 'title', label: 'Title', type: 'text' },
        ],
      },
    ],
  });
  provideAccess(() => accessMap);
</script>

<div data-testid="r8-2b-host">
  <Access access="canManageUsers">
    {#snippet fallback()}
      <span data-testid="access-denied">Denied</span>
    {/snippet}
    <span data-testid="access-granted">Allowed</span>
  </Access>

  <CreateButton resource="posts" />
  <EditButton resource="posts" recordItemId="1" />
  <DeleteButton resource="posts" recordItemId="1" accessControl={{ enabled: true, hideIfUnauthorized: false }} />
  <ShowButton resource="posts" recordItemId="1" />
  <CloneButton resource="posts" recordItemId="1" />
  <ImportButton resource="posts" />
  <ExportButton resource="posts" />

  <RadioGroup bind:value={radioValue} type="button" buttonStyle="solid" size="large" ariaLabel="R8 radio">
    <RadioItem value="a" label="Option A" />
    <RadioItem value="b" label="Option B" />
  </RadioGroup>

  <SelectWrapper
    bind:value={selectValue}
    status="error"
  >
    <option value="alpha">Alpha Option</option>
    <option value="beta">Beta Option</option>
  </SelectWrapper>

  <ImagePreviewGroup current={previewCurrent} onChange={onPreviewChange}>
    <Image src="/img-1.png" alt="First" width={80} height={60} preview={true} />
    <Image src="/img-2.png" alt="Second" width={80} height={60} preview={true} />
  </ImagePreviewGroup>
</div>
