<script lang="ts">
  import { defineResource, type DataProvider, type ResourceDefinition, type RouterProvider } from '@svadmin/core';
  import { Type } from 'typebox';
  import AdminApp from '../AdminApp.svelte';
  import AutoForm from '../AutoForm.svelte';
  import ProForm from './ProForm.svelte';
  import ProFormText from './ProFormText.svelte';
  import ProFormSelect from './ProFormSelect.svelte';
  import ProFormDateRangePicker from './ProFormDateRangePicker.svelte';
  import ProFormFieldSet from '../ProFormFieldSet.svelte';
  import ProFormList from './ProFormList.svelte';
  import ModalForm from '../ModalForm.svelte';
  import DrawerForm from '../DrawerForm.svelte';
  import QueryFilter from '../QueryFilter.svelte';
  import ProCard from '../ProCard.svelte';
  import ProCardTabPane from '../ProCardTabPane.svelte';
  import PageContainer from '../PageContainer.svelte';
  import StatisticCard from '../StatisticCard.svelte';
  import CheckCard from '../CheckCard.svelte';
  import type { ProFormInstance } from './pro-form-context.svelte.js';

  export type R5HostScenario =
    | 'proform-advanced'
    | 'fieldset-tuple'
    | 'proform-list-scoped'
    | 'proform-list-readonly'
    | 'modal-hooks'
    | 'drawer-hooks'
    | 'queryfilter-preserve-false'
    | 'queryfilter-dynamic'
    | 'procard-tabs-bottom'
    | 'procard-tabs-left'
    | 'procard-wrap-colspan'
    | 'pagecontainer-footer-watermark'
    | 'statistic-card'
    | 'check-card'
    | 'auto-form-request';

  interface Props {
    scenario: R5HostScenario;
    onFinish?: ((values: Record<string, unknown>) => unknown | Promise<unknown>) | undefined;
    onFormRef?: ((form: ProFormInstance) => void) | undefined;
    onReset?: (() => void) | undefined;
    onRequest?: ((params?: Record<string, unknown>) => Promise<Record<string, unknown>>) | undefined;
    requestParams?: Record<string, unknown> | undefined;
    syncToUrl?: boolean | undefined;
    syncToUrlAsImportant?: boolean | undefined;
    initialValues?: Record<string, unknown> | undefined;
    extraField?: boolean | undefined;
    autoFormId?: string | number | undefined;
    autoFormResource?: string | undefined;
    autoFormRequest?: (() => Promise<Record<string, unknown>>) | undefined;
    onBack?: (() => void) | undefined;
  }

  let {
    scenario,
    onFinish,
    onFormRef,
    onReset,
    onRequest,
    requestParams,
    syncToUrl = false,
    syncToUrlAsImportant = false,
    initialValues,
    extraField = false,
    autoFormId = '1',
    autoFormResource = 'users',
    autoFormRequest,
    onBack,
  }: Props = $props();

  const userSchema = Type.Object({ id: Type.String(), name: Type.String(), email: Type.Optional(Type.String()) });
  const userWriteSchema = Type.Object({ name: Type.String(), email: Type.Optional(Type.String()) });
  const projectSchema = Type.Object({ id: Type.String(), name: Type.String() });
  const projectWriteSchema = Type.Object({ name: Type.String() });

  const resources: ResourceDefinition[] = [
    {
      name: 'users',
      label: 'Users',
      contract: defineResource('users', { record: userSchema, create: userWriteSchema, update: userWriteSchema }),
      fields: [
        { key: 'name', label: 'Name', type: 'text', required: true },
        { key: 'email', label: 'Email', type: 'email' },
      ],
    },
    {
      name: 'projects',
      label: 'Projects',
      contract: defineResource('projects', { record: projectSchema, create: projectWriteSchema, update: projectWriteSchema }),
      fields: [{ key: 'name', label: 'Project Name', type: 'text', required: true }],
    },
  ];

  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async () => ({ data: [], total: 0 }),
    getOne: async ({ id: recordId }) => ({ data: { id: recordId, name: 'Loaded', email: 'loaded@example.com' } as never }),
    create: async ({ variables }) => ({ data: { id: 'new', ...(variables as Record<string, unknown>) } as never }),
    update: async ({ id: recordId, variables }) => ({ data: { id: recordId, ...(variables as Record<string, unknown>) } as never }),
    deleteOne: async ({ id: recordId }) => ({ data: { id: recordId } as never }),
  };

  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => { onBack?.(); },
    parse: () => ({ pathname: '/', params: {} }),
  };
</script>

{#if scenario === 'proform-advanced'}
  <ProForm
    {...(initialValues ? { initialValues } : {})}
    {syncToUrl}
    {syncToUrlAsImportant}
    validateTrigger="change"
    {...(onRequest ? { request: onRequest } : {})}
    {...(requestParams ? { params: requestParams } : {})}
    formRef={onFormRef}
    onFinish={onFinish}
    onReset={onReset}
  >
    <ProFormText
      name={['user', 'email']}
      label="Nested Email"
      rules={[{ required: true, message: 'Email is required' }]}
    />
    <ProFormDateRangePicker
      name="period"
      label="Period"
      transform={(val) => {
        const range = val as { start?: string; end?: string } | [string, string] | undefined;
        if (Array.isArray(range)) return { startTime: range[0], endTime: range[1] };
        return range ? { startTime: range.start ?? null, endTime: range.end ?? null } : {};
      }}
    />
    <ProFormText
      name="code"
      label="Code"
      transform={(v) => (typeof v === 'string' ? v.trim().toUpperCase() : v)}
    />
  </ProForm>
{:else if scenario === 'fieldset-tuple'}
  <ProForm formRef={onFormRef} onFinish={onFinish}>
    <ProFormFieldSet name="combo" label="Combo">
      <ProFormText label="Left" placeholder="first-slot" />
      <ProFormSelect
        label="Right"
        options={[{ label: 'One', value: 'one' }, { label: 'Two', value: 'two' }]}
      />
    </ProFormFieldSet>
  </ProForm>
{:else if scenario === 'proform-list-scoped'}
  <ProForm
    initialValues={initialValues ?? { items: [{ title: 'Alpha' }, { title: 'Beta' }, { title: 'Gamma' }] }}
    formRef={onFormRef}
    onFinish={onFinish}
  >
    <ProFormList name="items" label="Items" max={2} creatorRecord={{ title: 'Created' }}>
      <ProFormText name="title" label="Item Title" />
    </ProFormList>
  </ProForm>
{:else if scenario === 'proform-list-readonly'}
  <ProForm readonly initialValues={{ items: [{ title: 'Locked' }] }}>
    <ProFormList name="items" label="Readonly Items">
      <ProFormText name="title" label="Title" />
    </ProFormList>
  </ProForm>
{:else if scenario === 'modal-hooks'}
  <ModalForm title="Modal Hooks" open={true} formRef={onFormRef} onFinish={onFinish}>
    <ProFormText
      name="tag"
      label="Tag"
      convertValue={(v) => (typeof v === 'string' ? v.trim() : v)}
      transform={(v) => (typeof v === 'string' ? v.toUpperCase() : v)}
    />
  </ModalForm>
{:else if scenario === 'drawer-hooks'}
  <DrawerForm title="Drawer Hooks" open={true} formRef={onFormRef} onFinish={onFinish}>
    <ProFormText
      name="tag"
      label="Tag"
      transform={(val) => ({ renamedTag: typeof val === 'string' ? val.toLowerCase() : val })}
    />
  </DrawerForm>
{:else if scenario === 'queryfilter-preserve-false'}
  <QueryFilter cols={3} defaultCollapsed={true} preserve={false} onSearch={(_e, vals) => { onFinish?.(vals ?? {}); }}>
    <ProFormText name="f1" label="First" />
    <ProFormText name="f2" label="Second" />
    <ProFormText name="f3" label="Third Overflow" />
  </QueryFilter>
{:else if scenario === 'queryfilter-dynamic'}
  <QueryFilter cols={3} defaultCollapsed={true}>
    <ProFormText name="a" label="A" />
    <ProFormText name="b" label="B" />
    {#if extraField}
      <ProFormText name="c" label="C" />
    {/if}
  </QueryFilter>
{:else if scenario === 'procard-tabs-bottom'}
  <ProCard title="Tabbed Card" tabPosition="bottom">
    <ProCardTabPane key="t1" tab="First Tab">First Panel Content</ProCardTabPane>
    <ProCardTabPane key="t2" tab="Second Tab">Second Panel Content</ProCardTabPane>
  </ProCard>
{:else if scenario === 'procard-tabs-left'}
  <ProCard title="Side Card" tabPosition="left" tabs={[{ key: 's1', label: 'Left One' }, { key: 's2', label: 'Left Two' }]}>
    <ProCardTabPane key="s1" tab="Left One">Left Content One</ProCardTabPane>
    <ProCardTabPane key="s2" tab="Left Two">Left Content Two</ProCardTabPane>
  </ProCard>
{:else if scenario === 'procard-wrap-colspan'}
  <ProCard direction="row" wrap={true}>
    <ProCard colSpan={12} title="Half A">A</ProCard>
    <ProCard colSpan={12} title="Half B">B</ProCard>
    <ProCard colSpan={12} title="Half C">C</ProCard>
  </ProCard>
{:else if scenario === 'pagecontainer-footer-watermark'}
  <PageContainer
    title="Page Title"
    watermark={{ content: 'DRAFT' }}
    avatar={{ src: 'https://example.com/av.png', alt: 'User' }}
    extraContent="Header Extra Content"
    tabProps={{ type: 'card' }}
    tabs={[{ key: 'overview', label: 'Overview' }, { key: 'logs', label: 'Logs' }]}
  >
    {#snippet footer()}
      <div data-testid="non-sticky-footer">Footer Content</div>
    {/snippet}
    <div data-testid="page-main-body">Main Body Content</div>
  </PageContainer>
{:else if scenario === 'statistic-card'}
  <StatisticCard
    status="success"
    operation="View details"
    statistic={{ title: 'Revenue', value: 126560, precision: 2, prefix: '$', suffix: 'USD' }}
  >
    {#snippet icon()}<span data-testid="stat-icon">*</span>{/snippet}
  </StatisticCard>
{:else if scenario === 'check-card'}
  <CheckCard
    title="Plan Pro"
    description="Includes analytics"
    avatar="https://example.com/plan.png"
    size="large"
  />
{:else if scenario === 'auto-form-request'}
  {#snippet dashboard()}
    <AutoForm
      resourceName={autoFormResource}
      mode="edit"
      id={autoFormId}
      showHeader={false}
      {...(autoFormRequest ? { request: autoFormRequest } : {})}
      submitter={{
        searchConfig: { submitText: 'Save Item', resetText: 'Reset Form' },
        submitButtonProps: { disabled: false },
        resetButtonProps: { disabled: false },
      }}
    />
  {/snippet}
  <AdminApp {dataProvider} {resources} {routerProvider} locale="en" {dashboard} />
{/if}
