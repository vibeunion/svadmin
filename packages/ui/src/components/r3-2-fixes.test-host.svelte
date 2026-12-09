<script lang="ts">
  import Watermark from './Watermark.svelte';
  import * as Dialog from './ui/dialog/index.js';
  import * as DropdownMenu from './ui/dropdown-menu/index.js';
  import * as Tabs from './ui/tabs/index.js';
  import Splitter from './Splitter.svelte';
  import SplitterPanel from './SplitterPanel.svelte';
  import Row from './Row.svelte';
  import Col from './Col.svelte';
  import Form from './Form.svelte';
  import FormItem from './FormItem.svelte';
  import { createFormController, type FormInstance, type FormRule } from './form-context.svelte.js';
  import { Input } from './ui/input/index.js';
  import RichSelect from './RichSelect.svelte';
  import Spin from './Spin.svelte';
  import App from './App.svelte';
  import { modalConfirm } from './modal-confirm.svelte.js';

  interface Props {
    scenario:
      | 'watermark-dialog'
      | 'splitter-lazy-last'
      | 'dropdown-submenu'
      | 'tabs-a11y'
      | 'spin-fullscreen'
      | 'row-col-responsive'
      | 'form-system'
      | 'modal-confirm-host';
    gutter?: number | Partial<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl', number>>;
    wrap?: boolean;
    formDisabled?: boolean;
    formSize?: 'mini' | 'small' | 'default' | 'large';
    asyncRuleDelayMs?: number;
    onFormReady?: (form: FormInstance, getModel: () => Record<string, unknown>) => void;
    onTriggerConfirm?: () => void;
  }

  let {
    scenario,
    gutter = { xs: 8, md: 16, lg: 24 },
    wrap = true,
    formDisabled = false,
    formSize = 'default',
    asyncRuleDelayMs = 40,
    onFormReady,
    onTriggerConfirm,
  }: Props = $props();

  let dialogOpen = $state(true);
  let form = createFormController();
  let formModel = $state<Record<string, unknown>>({});

  $effect(() => {
    if (scenario === 'form-system') {
      onFormReady?.(form, () => formModel);
    }
  });

  const asyncEmailRules: FormRule[] = [
    { required: true },
    {
      validator: async (val) => {
        await new Promise((r) => setTimeout(r, asyncRuleDelayMs));
        return String(val ?? '').includes('@') ? undefined : 'Must include @';
      },
    },
  ];
</script>

{#if scenario === 'watermark-dialog'}
  <Watermark content="CONFIDENTIAL" inherit={true}>
    <Dialog.Root open={dialogOpen}>
      <Dialog.Content>
        <p>Inside dialog</p>
      </Dialog.Content>
    </Dialog.Root>
  </Watermark>
{:else if scenario === 'splitter-lazy-last'}
  <Splitter lazy={true}>
    <SplitterPanel defaultSize={50}>Left Pane</SplitterPanel>
    <SplitterPanel defaultSize={50} collapsible={true}>Right Pane</SplitterPanel>
  </Splitter>
{:else if scenario === 'dropdown-submenu'}
  <DropdownMenu.Root>
    <DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
    <DropdownMenu.Content>
      <DropdownMenu.Item>First</DropdownMenu.Item>
      <DropdownMenu.Sub>
        <DropdownMenu.SubTrigger>More</DropdownMenu.SubTrigger>
        <DropdownMenu.SubContent>
          <DropdownMenu.Item>Nested One</DropdownMenu.Item>
          <DropdownMenu.Sub>
            <DropdownMenu.SubTrigger>Deep</DropdownMenu.SubTrigger>
            <DropdownMenu.SubContent>
              <DropdownMenu.Item>Leaf</DropdownMenu.Item>
            </DropdownMenu.SubContent>
          </DropdownMenu.Sub>
        </DropdownMenu.SubContent>
      </DropdownMenu.Sub>
    </DropdownMenu.Content>
  </DropdownMenu.Root>
{:else if scenario === 'tabs-a11y'}
  <Tabs.Root value="t1">
    <Tabs.List overflow="dropdown">
      <Tabs.Trigger value="t1">Tab 1</Tabs.Trigger>
      <Tabs.Trigger value="t2">Tab 2</Tabs.Trigger>
    </Tabs.List>
    <Tabs.Content value="t1">Panel 1</Tabs.Content>
    <Tabs.Content value="t2">Panel 2</Tabs.Content>
  </Tabs.Root>
{:else if scenario === 'spin-fullscreen'}
  <Spin spinning={true} fullscreen={true} tip="Global loading">
    <button type="button">Protected button</button>
  </Spin>
{:else if scenario === 'row-col-responsive'}
  <Row {gutter} {wrap}>
    <Col span={12} md={{ span: 8, order: 2, push: 2 }}>Col A</Col>
    <Col span={12} md={{ span: 8, order: 1 }}>Col B</Col>
  </Row>
{:else if scenario === 'form-system'}
  <Form
    {form}
    bind:model={formModel}
    layout="horizontal"
    hasFeedback={true}
    disabled={formDisabled}
    size={formSize}
    labelCol={{ span: 6, offset: 2 }}
    wrapperCol={{ span: 14, offset: 1 }}
  >
    <FormItem
      field="user.profile[0].email"
      label="Email"
      tooltip="Primary contact email"
      help="Enter a valid work email"
      initialValue="init@example.com"
      rules={asyncEmailRules}
    >
      {#snippet children({ value, inputId, describedBy, setValue })}
        <Input
          id={inputId}
          aria-describedby={describedBy}
          value={String(value ?? '')}
          oninput={(e) => setValue((e.currentTarget as HTMLInputElement).value)}
        />
      {/snippet}
    </FormItem>
    <FormItem field={['user', 'role']} label="Role" initialValue="admin">
      {#snippet children({ value, setValue })}
        <RichSelect
          options={[{ value: 'admin', label: 'Admin' }, { value: 'user', label: 'User' }]}
          value={typeof value === 'string' ? value : null}
          onchange={(v) => setValue(v)}
        />
      {/snippet}
    </FormItem>
  </Form>
{:else if scenario === 'modal-confirm-host'}
  <App>
    <button
      type="button"
      data-testid="launch-confirm"
      onclick={() => {
        onTriggerConfirm?.();
        void modalConfirm.confirm({
          title: 'Confirm Action',
          content: 'Proceed?',
          width: '640px',
          centered: true,
          closable: true,
          maskClosable: false,
          okButtonProps: { variant: 'destructive' },
          cancelButtonProps: { disabled: true },
          onOk: () => new Promise((r) => setTimeout(r, 30)),
        });
      }}
    >
      Launch
    </button>
  </App>
{/if}
