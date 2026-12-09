<script lang="ts">
  import ProForm from './ProForm.svelte';
  import ProFormText from './ProFormText.svelte';
  import ProFormSelect from './ProFormSelect.svelte';
  import ProFormList from './ProFormList.svelte';
  import ProFormDependency from './ProFormDependency.svelte';
  import ProFormFieldSet from '../ProFormFieldSet.svelte';
  import StepsForm from '../StepsForm.svelte';
  import StepsFormStepForm from './StepsFormStepForm.svelte';
  import ModalForm from '../ModalForm.svelte';
  import DrawerForm from '../DrawerForm.svelte';
  import type { ProFormInstance } from './pro-form-context.svelte.js';

  export type R7HostScenario =
    | 'steps-inactive-rules'
    | 'steps-destroy-inactive'
    | 'fieldset-errors-layout'
    | 'list-dependency-row'
    | 'nested-namepath-dep'
    | 'modal-reset-sync'
    | 'drawer-reset-sync';

  interface Props {
    scenario: R7HostScenario;
    open?: boolean | undefined;
    initialValues?: Record<string, unknown> | undefined;
    onFinish?: ((values: Record<string, unknown>) => unknown | Promise<unknown>) | undefined;
    onFormRef?: ((form: ProFormInstance) => void) | undefined;
    onRemoteCityRequest?: ((params?: Record<string, unknown>) => Promise<Array<{ label: string; value: string }>>) | undefined;
  }

  let {
    scenario,
    open = $bindable(true),
    initialValues = {},
    onFinish,
    onFormRef,
    onRemoteCityRequest,
  }: Props = $props();
</script>

{#if scenario === 'steps-inactive-rules'}
  <StepsForm
    initialValues={{ first: 'ok', second: '', third: ' raw ' }}
    {onFinish}
    formMapRef={undefined}
  >
    <StepsFormStepForm name="s1" title="Step 1">
      <ProFormText name="first" label="First" required />
      <ProFormDependency name="first">
        {#snippet children(watched)}
          <div data-testid="step-dep-value">DepFirst:{String(watched['first'] ?? '')}</div>
        {/snippet}
      </ProFormDependency>
    </StepsFormStepForm>
    <StepsFormStepForm name="s2" title="Step 2">
      <ProFormText
        name="second"
        label="Second"
        required
        transform={(v) => String(v ?? '').trim().toUpperCase()}
      />
    </StepsFormStepForm>
    <StepsFormStepForm name="s3" title="Step 3">
      <ProFormText
        name="third"
        label="Third"
        convertValue={(v) => String(v ?? '').trim()}
        transform={(v) => `done:${String(v ?? '')}`}
      />
    </StepsFormStepForm>
  </StepsForm>
{:else if scenario === 'steps-destroy-inactive'}
  <StepsForm destroyInactiveStep={true} {onFinish}>
    <StepsFormStepForm name="a" title="Alpha">
      <ProFormText name="alpha" label="Alpha Field" />
    </StepsFormStepForm>
    <StepsFormStepForm name="b" title="Beta">
      <ProFormText name="beta" label="Beta Field" />
    </StepsFormStepForm>
  </StepsForm>
{:else if scenario === 'fieldset-errors-layout'}
  <ProForm
    layout="horizontal"
    labelWidth={120}
    labelAlign="right"
    labelCol={{ span: 6 }}
    wrapperCol={{ span: 18 }}
    formRef={onFormRef}
    {onFinish}
  >
    <ProFormFieldSet name={['nested', 'range']} label="Nested Range">
      <ProFormText label="Start Slot" rules={[{ required: true, message: 'Slot 0 missing' }]} />
      <ProFormText label="End Slot" rules={[{ required: true, message: 'Slot 1 missing' }]} />
    </ProFormFieldSet>
  </ProForm>
{:else if scenario === 'list-dependency-row'}
  <ProForm
    initialValues={{
      rows: [
        { mode: 'local', host: 'localhost' },
        { mode: 'remote', host: 'api.prod' },
      ],
    }}
    {onFinish}
  >
    <ProFormList name="rows" label="Rows">
      {#snippet children({ index })}
        <ProFormSelect
          name="mode"
          label="Mode"
          options={[{ label: 'Local', value: 'local' }, { label: 'Remote', value: 'remote' }]}
        />
        <ProFormDependency name="mode">
          {#snippet children(watched)}
            <span data-testid={`row-dep-${index}`}>{String(watched['mode'] ?? '')}</span>
          {/snippet}
        </ProFormDependency>
      {/snippet}
    </ProFormList>
  </ProForm>
{:else if scenario === 'nested-namepath-dep'}
  <ProForm
    initialValues={{ user: { role: 'viewer' }, region: 'cn' }}
    {onFinish}
  >
    <ProFormSelect
      name={['user', 'role']}
      label="User Role"
      options={[{ label: 'Viewer', value: 'viewer' }, { label: 'Admin', value: 'admin' }]}
    />
    <ProFormDependency name={['user', 'role']}>
      {#snippet children(watched)}
        {@const userObj = watched['user'] as Record<string, unknown> | undefined}
        <div data-testid="dep-array-path">ArrayRole:{String(userObj?.['role'] ?? '')}</div>
      {/snippet}
    </ProFormDependency>
    <ProFormDependency name="user.role">
      {#snippet children(watched)}
        <div data-testid="dep-dot-path">DotRole:{String(watched['user.role'] ?? '')}</div>
      {/snippet}
    </ProFormDependency>
    <ProFormSelect
      name="city"
      label="City"
      dependencies={[['user', 'role']]}
      request={onRemoteCityRequest}
    />
  </ProForm>
{:else if scenario === 'modal-reset-sync'}
  <ModalForm
    bind:open
    title="Modal Reset Sync"
    resetOnOpen={true}
    destroyOnClose={false}
    syncToInitialValues={true}
    {initialValues}
    formRef={onFormRef}
    {onFinish}
  >
    <ProFormText name="title" label="Modal Title" required />
  </ModalForm>
{:else if scenario === 'drawer-reset-sync'}
  <DrawerForm
    bind:open
    title="Drawer Reset Sync"
    resetOnOpen={true}
    destroyOnClose={false}
    syncToInitialValues={true}
    {initialValues}
    formRef={onFormRef}
    {onFinish}
  >
    <ProFormText name="title" label="Drawer Title" required />
  </DrawerForm>
{/if}
