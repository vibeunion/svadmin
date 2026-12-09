<script lang="ts">
  import ConfigProvider from '../ConfigProvider.svelte';
  import ProForm from './ProForm.svelte';
  import ProFormText from './ProFormText.svelte';
  import ProFormList from './ProFormList.svelte';
  import ProFormCaptcha from '../ProFormCaptcha.svelte';
  import ModalForm from '../ModalForm.svelte';
  import DrawerForm from '../DrawerForm.svelte';
  import QueryFilter from '../QueryFilter.svelte';
  import StepsForm from '../StepsForm.svelte';
  import StepsFormStepForm from './StepsFormStepForm.svelte';
  import type { ProFormInstance } from './pro-form-context.svelte.js';

  export type R6HostScenario =
    | 'proform-props'
    | 'modal-props'
    | 'drawer-zh'
    | 'queryfilter-fullrow'
    | 'steps-declarative';

  interface Props {
    scenario: R6HostScenario;
    onFinish?: ((values: Record<string, unknown>) => unknown | Promise<unknown>) | undefined;
    onFinishFailed?: ((info: unknown) => void) | undefined;
    onGetCaptcha?: ((phone?: string) => void | Promise<void>) | undefined;
    onFormRef?: ((form: ProFormInstance) => void) | undefined;
  }

  let {
    scenario,
    onFinish,
    onFinishFailed,
    onGetCaptcha,
    onFormRef,
  }: Props = $props();

  let modalOpen = $state(true);
  let drawerOpen = $state(true);
</script>

{#if scenario === 'proform-props'}
  <ProForm
    layout="horizontal"
    labelWidth={144}
    labelAlign="right"
    labelCol={{ span: 6 }}
    wrapperCol={{ span: 18 }}
    autoFocusFirstInput={true}
    scrollToFirstError={true}
    initialValues={{ title: '', phone: '13800138000', code: ' 4242 ', nested: { items: [{ label: 'Alpha' }] } }}
    {onFinish}
    {onFinishFailed}
    formRef={onFormRef}
  >
    <ProFormText name="title" label="Service Title" required />
    <ProFormText name="phone" label="Phone" />
    <ProFormCaptcha
      name="code"
      phoneName="phone"
      label="OTP Code"
      tooltip="6-digit code"
      width="md"
      countDown={15}
      transform={(v) => String(v ?? '').trim()}
      {onGetCaptcha}
    />
    <ProFormCaptcha name="hiddenOtp" label="Hidden OTP" hidden />
    <ProFormList name={['nested', 'items']} label="Path Items" creatorButtonProps={{ creatorButtonText: 'Add item' }}>
      <ProFormText name="label" label="Item label" />
    </ProFormList>
  </ProForm>
{:else if scenario === 'modal-props'}
  <ModalForm
    bind:open={modalOpen}
    title="Modal Parity"
    layout="horizontal"
    labelWidth={150}
    labelAlign="right"
    readonly={true}
    size="sm"
    initialValues={{ owner: 'Avery Chen' }}
    {onFinish}
  >
    <ProFormText name="owner" label="Owner" />
  </ModalForm>
{:else if scenario === 'drawer-zh'}
  <ConfigProvider locale="zh-CN">
    <DrawerForm
      bind:open={drawerOpen}
      title="抽屉表单"
      layout="horizontal"
      labelWidth={132}
      labelAlign="left"
      readonly={false}
      size="large"
      initialValues={{ target: 'prod-east' }}
      {onFinish}
    >
      <ProFormText name="target" label="目标集群" />
    </DrawerForm>
  </ConfigProvider>
{:else if scenario === 'queryfilter-fullrow'}
  <QueryFilter
    cols={3}
    split={true}
    defaultCollapsed={false}
    submitter={{ searchConfig: { submitText: 'Run Query', resetText: 'Clear All' } }}
    onsubmit={(_e, values) => onFinish?.(values ?? {})}
  >
    <ProFormText name="a" label="Field A" colSize={2} />
    <ProFormText name="b" label="Field B" colSize={1} />
  </QueryFilter>
{:else if scenario === 'steps-declarative'}
  <StepsForm bordered={false} {onFinish}>
    <StepsFormStepForm name="account" title="Account Setup">
      <ProFormText name="email" label="Account Email" required />
    </StepsFormStepForm>
    <StepsFormStepForm name="confirm" title="Confirm Details">
      <ProFormText name="note" label="Release Note" required />
    </StepsFormStepForm>
  </StepsForm>
{/if}
