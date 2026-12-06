<script lang="ts">
  import { defineResource, type DataProvider, type RouterProvider } from '@svadmin/core';
  import { Type } from 'typebox';
  import AdminApp from '../../src/components/AdminApp.svelte';
  import Sidebar from '../../src/components/Sidebar.svelte';
  import Popconfirm from '../../src/components/Popconfirm.svelte';
  import Image from '../../src/components/Image.svelte';
  import ImagePreviewGroup from '../../src/components/ImagePreviewGroup.svelte';
  import * as Sheet from '../../src/components/ui/sheet/index.js';
  import * as Dialog from '../../src/components/ui/dialog/index.js';
  import ModalForm from '../../src/components/ModalForm.svelte';

  interface Props {
    mode: 'sidebar-rtl' | 'popconfirm' | 'image-lightbox' | 'sheets' | 'dialog-features' | 'modal-form-features';
    onAsyncConfirm?: () => Promise<void>;
    locale?: string;
    sheetOpenOne?: boolean;
    sheetOpenTwo?: boolean;
    sheetBottomOpen?: boolean;
    dialogOpen?: boolean;
    modalFormOpen?: boolean;
  }

  let {
    mode,
    onAsyncConfirm,
    locale = 'en',
    sheetOpenOne = false,
    sheetOpenTwo = false,
    sheetBottomOpen = false,
    dialogOpen = false,
    modalFormOpen = false,
  }: Props = $props();

  let openSheet1 = $derived(sheetOpenOne);
  let openSheet2 = $derived(sheetOpenTwo);
  let openBottomSheet = $derived(sheetBottomOpen);
  let openDialog = $derived(dialogOpen);
  let dialogFullscreen = $state(false);
  let openModalForm = $derived(modalFormOpen);
  let modalFullscreen = $state(false);

  const schema = Type.Object({ id: Type.String(), name: Type.String() });
  const resources = [{
    name: 'items',
    label: 'Items',
    contract: defineResource('items', { record: schema }),
    fields: [{ key: 'name', label: 'Name', type: 'text' as const }],
  }];
  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async () => ({ data: [], total: 0 }),
    getOne: async ({ id }) => ({ data: { id, name: 'Item' } as never }),
    create: async ({ variables }) => ({ data: { id: '1', ...(variables as Record<string, unknown>) } as never }),
    update: async ({ id, variables }) => ({ data: { id, ...(variables as Record<string, unknown>) } as never }),
    deleteOne: async ({ id }) => ({ data: { id } as never }),
  };
  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/', params: {} }),
  };
</script>

{#snippet sidebarDashboard()}
  <Sidebar
    collapsed={false}
    identity={{ id: '1', name: 'Admin', role: 'admin' }}
    title="SVAdmin"
    onToggle={() => {}}
    onLogout={() => {}}
  />
{/snippet}

{#if mode === 'sidebar-rtl'}
  <AdminApp {dataProvider} {resources} {routerProvider} {locale} dashboard={sidebarSidebarWrapper} />
{:else if mode === 'popconfirm'}
  <Popconfirm title="Confirm delete?" {locale} onConfirm={onAsyncConfirm}>
    <button type="button" data-pop-trigger>Delete Item</button>
  </Popconfirm>
{:else if mode === 'image-lightbox'}
  <div class="space-y-4">
    <Image src="https://example.test/solo.png" alt="Solo Image" preview />
    <ImagePreviewGroup>
      <Image src="https://example.test/first.png" alt="First Photo" preview />
      <Image src="https://example.test/second.png" alt="Second Photo" preview />
    </ImagePreviewGroup>
  </div>
{:else if mode === 'sheets'}
  <div>
    <Sheet.Root bind:open={openSheet1} side="right" resizable>
      <Sheet.Content>
        <div data-sheet-one>First Right Drawer</div>
      </Sheet.Content>
    </Sheet.Root>
    <Sheet.Root bind:open={openSheet2} side="right">
      <Sheet.Content>
        <div data-sheet-two>Second Stacked Drawer</div>
      </Sheet.Content>
    </Sheet.Root>
    <Sheet.Root bind:open={openBottomSheet} side="bottom" resizable>
      <Sheet.Content>
        <div data-sheet-bottom>Bottom Drawer</div>
      </Sheet.Content>
    </Sheet.Root>
  </div>
{:else if mode === 'dialog-features'}
  <Dialog.Root bind:open={openDialog}>
    <Dialog.Content draggable fullscreenable bind:fullscreen={dialogFullscreen}>
      <Dialog.Header>
        <Dialog.Title>Draggable Modal</Dialog.Title>
      </Dialog.Header>
      <div data-dialog-body>Body</div>
    </Dialog.Content>
  </Dialog.Root>
{:else if mode === 'modal-form-features'}
  <ModalForm
    bind:open={openModalForm}
    title="Modal Form"
    draggable
    fullscreenable
    bind:fullscreen={modalFullscreen}
  >
    <p>Form fields</p>
  </ModalForm>
{/if}

{#snippet sidebarSidebarWrapper()}
  {@render sidebarDashboard()}
{/snippet}
