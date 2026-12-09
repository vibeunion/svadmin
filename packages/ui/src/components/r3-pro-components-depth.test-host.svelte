<script lang="ts">
  import { defineResource, type DataProvider, type ResourceDefinition, type RouterProvider } from '@svadmin/core';
  import { Type } from 'typebox';
  import AdminApp from './AdminApp.svelte';
  import R3PageContainerTestPage from './r3-pagecontainer.test-page.svelte';
  import AutoTable from './AutoTable.svelte';
  import ConfigProvider from './ConfigProvider.svelte';
  import ProForm from './pro-form/ProForm.svelte';
  import ProFormText from './pro-form/ProFormText.svelte';
  import ProFormDigit from './pro-form/ProFormDigit.svelte';
  import ProFormList from './pro-form/ProFormList.svelte';
  import ProFormDateTimeRangePicker from './pro-form/ProFormDateTimeRangePicker.svelte';
  import ProFormTimeRangePicker from './pro-form/ProFormTimeRangePicker.svelte';
  import ProFormGroup from './ProFormGroup.svelte';
  import ProFormFieldSet from './ProFormFieldSet.svelte';
  import ProFormCaptcha from './ProFormCaptcha.svelte';
  import DynamicFormList from './DynamicFormList.svelte';
  import LightFilter from './LightFilter.svelte';
  import FieldRenderer from './FieldRenderer.svelte';
  import ProCard from './ProCard.svelte';
  import ProDescriptions from './ProDescriptions.svelte';
  import ModalForm from './ModalForm.svelte';
  import DrawerForm from './DrawerForm.svelte';
  import ModalStepsForm from './ModalStepsForm.svelte';
  import ItemList from './ItemList.svelte';
  import type { ProFormFinishFailedInfo, ProFormInstance } from './pro-form/pro-form-context.svelte.js';
  import type { CustomValueTypeRenderContext } from './component-config.js';
  import type { AutoTableActionRef } from './auto-table-enhancements.js';
  import type { AutoTableColumnField, AutoTableColumnsStateConfig, AutoTableFormRef } from './auto-table-types.js';

  interface Props {
    scenario:
      | 'proform-depth'
      | 'proform-list-pickers'
      | 'config-value-type-map'
      | 'procard-split-inner'
      | 'prodescriptions-depth'
      | 'pagecontainer-route'
      | 'modal-drawer-submitter'
      | 'autotable-depth'
      | 'autotable-manual-uselist'
      | 'itemlist-depth';
    onFinish?: ((values: Record<string, unknown>) => void) | undefined;
    onFinishFailed?: ((info: ProFormFinishFailedInfo) => void) | undefined;
    onFormRef?: ((form: ProFormInstance) => void) | undefined;
    onGetCaptcha?: ((phone?: string) => void) | undefined;
    onActionRef?: ((actions: AutoTableActionRef) => void) | undefined;
    onTableFormRef?: ((form: AutoTableFormRef) => void) | undefined;
    onListSpy?: (() => void) | undefined;
    onMetaAction?: ((action: { key: string; label: string }) => void) | undefined;
    onRowSelectionChange?: ((keys: string[]) => void) | undefined;
    columnsState?: AutoTableColumnsStateConfig | undefined;
    initialValues?: Record<string, unknown> | undefined;
    syncToInitialValues?: boolean | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    modalOpen?: boolean | undefined;
    drawerOpen?: boolean | undefined;
    modalStepsOpen?: boolean | undefined;
    submitterMode?: 'false' | 'custom' | 'props' | undefined;
  }

  let {
    scenario,
    onFinish,
    onFinishFailed,
    onFormRef,
    onGetCaptcha,
    onActionRef,
    onTableFormRef,
    onListSpy,
    onMetaAction,
    onRowSelectionChange,
    columnsState,
    initialValues = {},
    syncToInitialValues = false,
    readonly = false,
    disabled = false,
    modalOpen = $bindable(false),
    drawerOpen = $bindable(false),
    modalStepsOpen = $bindable(false),
    submitterMode = 'props',
  }: Props = $props();

  const userSchema = Type.Object({
    id: Type.String(),
    name: Type.String(),
    status: Type.String(),
  });

  const resources: ResourceDefinition[] = [
    {
      name: 'orders',
      label: 'Orders Management',
      contract: defineResource('orders', { record: userSchema }),
      fields: [
        { key: 'name', label: 'Order Name', type: 'text', searchable: true, filterable: true },
        {
          key: 'status',
          label: 'Status',
          type: 'select',
          filterable: true,
          options: [
            { label: 'Active', value: 'active' },
            { label: 'Draft', value: 'draft' },
          ],
        },
      ],
    },
  ];

  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async () => {
      onListSpy?.();
      return {
        data: [{ id: 'o1', name: 'Order One', status: 'active' }] as never,
        total: 1,
      };
    },
    getOne: async () => ({ data: { id: 'o1', name: 'Order One', status: 'active' } as never }),
    create: async ({ variables }) => ({ data: { id: 'new', ...(variables as Record<string, unknown>) } as never }),
    update: async ({ id, variables }) => ({ data: { id, ...(variables as Record<string, unknown>) } as never }),
    deleteOne: async ({ id }) => ({ data: { id } as never }),
  };

  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/orders', resource: 'orders', action: 'list', params: {} }),
  };

  const tableColumns: AutoTableColumnField[] = [
    {
      key: 'name',
      label: 'Name',
      type: 'text',
      valueType: 'text',
      order: 10,
      filterable: true,
      searchable: true,
      initialValue: '',
      fieldProps: { placeholder: 'Enter row name' },
      formItemProps: { class: 'custom-cell-item' },
    },
    {
      key: 'lockedNote',
      label: 'Locked Note',
      type: 'text',
      editable: false,
    },
    {
      key: 'priority',
      label: 'Priority',
      type: 'number',
      valueType: 'number',
      order: 20,
      filterable: true,
    },
  ];

  let tableRows = $state([
    { id: '1', name: 'Alpha', lockedNote: 'Immutable', priority: 1 },
    { id: '2', name: 'Beta', lockedNote: 'Fixed', priority: 2 },
  ]);
</script>

{#if scenario === 'proform-depth'}
  <ProForm
    {initialValues}
    {syncToInitialValues}
    {readonly}
    {disabled}
    grid={true}
    formRef={onFormRef}
    {onFinish}
    {onFinishFailed}
  >
    <ProFormText
      name="title"
      label="Title"
      required={true}
      colProps={{ xs: 24, sm: 12, md: 8, lg: 6, xl: 4, xxl: 3 }}
      convertValue={(v) => (typeof v === 'string' ? v.trim() : v)}
      transform={(v) => (typeof v === 'string' ? v.toUpperCase() : v)}
    />
    <ProFormText name="phone" label="Phone" />
    <ProFormCaptcha name="code" phoneName="phone" label="Code" required={true} onGetCaptcha={onGetCaptcha} />
    <ProFormGroup title="Grouped" grid={true} colProps={{ span: 12 }}>
      <ProFormDigit name="qty" label="Qty" />
      <ProFormFieldSet name="metaTag" label="Meta" transform={(v) => (typeof v === 'string' ? v.trim() : v)}>
        {#snippet children(val)}
          <span data-fieldset-val>{String(val ?? '')}</span>
        {/snippet}
      </ProFormFieldSet>
    </ProFormGroup>
    <DynamicFormList name="tagsList" defaultItem={{ tag: 'v1' }} items={[{ tag: 'a' }]}>
      {#snippet children({ item })}
        <span>{item.tag}</span>
      {/snippet}
    </DynamicFormList>
    <LightFilter
      items={[{ key: 'stage', label: 'Stage', options: [{ label: 'Beta', value: 'beta' }] }]}
    />
  </ProForm>

{:else if scenario === 'proform-list-pickers'}
  <ProForm {initialValues} {readonly} {onFinish}>
    <ProFormList
      name="contacts"
      label="Contacts"
      min={1}
      max={2}
      alwaysShowItemLabel={true}
      creatorButtonProps={{ creatorButtonText: 'Add Contact' }}
      defaultItem={{ name: 'New Member' }}
      items={[{ name: 'Alice' }]}
    >
      {#snippet children({ item })}
        <span>{item.name}</span>
      {/snippet}
    </ProFormList>
    <ProFormDateTimeRangePicker name="windowRange" label="Window" />
    <ProFormTimeRangePicker name="shiftRange" label="Shift" />
  </ProForm>

{:else if scenario === 'config-value-type-map'}
  {#snippet badgeRead(ctx: CustomValueTypeRenderContext)}
    <span data-custom-vt-read>{`CUSTOM:${String(ctx.value)}`}</span>
  {/snippet}
  {#snippet badgeEdit(ctx: CustomValueTypeRenderContext)}
    <input
      data-custom-vt-edit
      value={String(ctx.value ?? '')}
      oninput={(e) => ctx.onchange?.((e.currentTarget as HTMLInputElement).value)}
    />
  {/snippet}
  <ConfigProvider
    valueTypeMap={{
      customTag: {
        render: badgeRead,
        renderFormItem: badgeEdit,
      },
    }}
  >
    <FieldRenderer
      field={{ key: 'tag', label: 'Tag', type: 'customTag' as never }}
      value="alpha"
      readonly={true}
      onchange={() => {}}
    />
    <FieldRenderer
      field={{ key: 'tagEdit', label: 'Tag Edit', type: 'customTag' as never }}
      value="beta"
      readonly={false}
      onchange={() => {}}
    />
    <ProDescriptions
      items={[{ key: 'tagDesc', label: 'Tag Desc', type: 'customTag' as never, value: 'gamma' }]}
    />
  </ConfigProvider>

{:else if scenario === 'procard-split-inner'}
  <ProCard split="vertical" bordered={true}>
    <ProCard colSpan={6} style="min-height: 80px;" data-testid="left-split">Left 25%</ProCard>
    <ProCard type="inner" title="Inner Card" data-testid="right-inner">Right Inner</ProCard>
  </ProCard>

{:else if scenario === 'prodescriptions-depth'}
  {#snippet customAmountRender(ctx: { value: unknown })}
    <strong data-desc-custom-render>{`Rendered:${String(ctx.value)}`}</strong>
  {/snippet}
  <ProDescriptions
    record={{ user: { name: 'Jane Doe' }, profile: { city: 'Shanghai' }, amount: 2500, plan: 'enterprise' }}
    items={[
      { key: 'userName', label: 'User Name', dataIndex: ['user', 'name'], tooltip: 'Full legal name', copyable: true },
      { key: 'userCity', label: 'City', dataIndex: 'profile.city' },
      { key: 'amount', label: 'Amount', type: 'money', currency: 'USD' },
      { key: 'plan', label: 'Plan', render: customAmountRender },
    ]}
  />

{:else if scenario === 'pagecontainer-route'}
  <AdminApp
    {dataProvider}
    {resources}
    {routerProvider}
    pageRoutes={[{ path: '/orders', component: R3PageContainerTestPage, access: false }]}
    locale="en"
  />

{:else if scenario === 'modal-drawer-submitter'}
  {#snippet customSubmitter(ctx: { submit: () => void; reset: () => void })}
    <button type="button" data-custom-modal-submit onclick={ctx.submit}>Custom Save</button>
    <button type="button" data-custom-modal-reset onclick={ctx.reset}>Custom Close</button>
  {/snippet}
  <ModalForm
    bind:open={modalOpen}
    title="Edit Item"
    triggerText=""
    {onFinish}
    submitter={submitterMode === 'false'
      ? false
      : submitterMode === 'custom'
        ? { render: customSubmitter }
        : { resetButtonProps: { hidden: true }, submitButtonProps: { disabled: true } }}
  >
    <ProFormText name="title" label="Title" />
  </ModalForm>
  <DrawerForm
    bind:open={drawerOpen}
    title="Drawer Item"
    triggerText=""
    {onFinish}
    submitter={submitterMode === 'false'
      ? false
      : submitterMode === 'custom'
        ? { render: customSubmitter }
        : { resetButtonProps: { hidden: true }, submitButtonProps: { disabled: true } }}
  >
    <ProFormText name="drawerTitle" label="Drawer Title" />
  </DrawerForm>
  <ModalStepsForm
    bind:open={modalStepsOpen}
    title="Wizard"
    triggerText=""
    steps={[{ title: 'Step 1', fields: ['s1'], fieldDefinitions: [{ key: 's1', label: 'S1', type: 'text', required: true }] }]}
    submitter={submitterMode === 'false' ? false : undefined}
  />

{:else if scenario === 'autotable-depth'}
  {#snippet extraBanner(ctx: { total: number })}
    <div data-autotable-extra-banner>Extra Total: {ctx.total}</div>
  {/snippet}
  <AutoTable
    resourceName="orders"
    syncWithLocation={false}
    fieldDefs={tableColumns}
    {columnsState}
    ghost={true}
    dragSortKey="priority"
    revalidateOnFocus={true}
    search={{ layout: 'vertical', filterType: 'query', transform: (v) => ({ ...v, transformed: true }) }}
    beforeSearchSubmit={(p) => ({ ...p, hooked: true })}
    actionRef={onActionRef}
    formRef={onTableFormRef}
    tableExtraRender={extraBanner}
    editable={{
      type: 'single',
      recordCreatorProps: { position: 'bottom', creatorButtonText: 'Add Order', record: () => ({ id: 'draft-1', name: 'Draft', lockedNote: 'Fixed', priority: 9 }) },
      onSave: async (key, row) => {
        tableRows = tableRows.some((r) => r.id === String(key))
          ? tableRows.map((r) => (r.id === String(key) ? (row as typeof r) : r))
          : [...tableRows, row as (typeof tableRows)[number]];
      },
    }}
    request={async () => {
      onListSpy?.();
      return { data: tableRows, total: tableRows.length };
    }}
  />

{:else if scenario === 'autotable-manual-uselist'}
  <AdminApp
    {dataProvider}
    {resources}
    routerProvider={{ ...routerProvider, parse: () => ({ pathname: '/', params: {} }) }}
    locale="en"
  >
    {#snippet dashboard()}
      <AutoTable
        resourceName="orders"
        syncWithLocation={false}
        manualRequest={true}
        actionRef={onActionRef}
      />
    {/snippet}
  </AdminApp>

{:else if scenario === 'itemlist-depth'}
  <ItemList
    items={[
      { id: 'i1', title: 'Alpha Node', description: 'Primary worker', meta: { keyword: 'k8s', actions: [{ key: 'restart', label: 'Restart' }] } },
      { id: 'i2', title: 'Beta Node', description: 'Secondary worker', meta: { keyword: 'db', actions: ['Inspect'] } },
      { id: 'i3', title: 'Gamma Node', description: 'Cache worker', disabled: true, meta: { keyword: 'redis', actions: ['Flush'] } },
    ]}
    metas={{
      search: { dataIndex: 'keyword' },
      actions: { dataIndex: 'actions', onAction: (act) => onMetaAction?.(act) },
    }}
    toolbar={{
      title: 'Cluster Nodes',
      subTitle: 'Live pool',
      search: { placeholder: 'Search nodes...' },
    }}
    itemCardProps={(item) => ({ bordered: true, hoverable: true, class: `card-${item.id}` })}
    rowSelection={{
      type: 'checkbox',
      onChange: (keys) => onRowSelectionChange?.(keys),
      getCheckboxProps: (item) => ({ disabled: Boolean(item.disabled) }),
    }}
  />
{/if}
