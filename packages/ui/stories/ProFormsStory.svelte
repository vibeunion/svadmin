<script lang="ts">
  import BetaSchemaForm from '../src/components/BetaSchemaForm.svelte';
  import DrawerForm from '../src/components/DrawerForm.svelte';
  import LoginFormPage from '../src/components/LoginFormPage.svelte';
  import ModalForm from '../src/components/ModalForm.svelte';
  import StepForm, { type FormStep } from '../src/components/StepForm.svelte';
  import Input from '../src/components/ui/input/input.svelte';
  import type { SchemaFormLayoutType } from '../src/components/auto-form-values.js';
  import type { BetaSchemaColumn, BetaSchemaStepConfig } from '../src/components/beta-schema-columns.js';

  type StoryKind =
    | 'modal-form'
    | 'drawer-form'
    | 'step-form'
    | 'beta-schema-form'
    | 'login-form-page';

  export interface Props {
    kind?: StoryKind;
    theme?: 'light' | 'dark';
    layoutType?: SchemaFormLayoutType;
    layout?: 'vertical' | 'horizontal' | 'inline';
    cols?: 1 | 2 | 3 | 4;
    grid?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    loginTitle?: string;
    loginSubTitle?: string;
    activityTitle?: string;
  }

  let {
    kind = 'modal-form',
    theme = 'light',
    layoutType = 'Form',
    layout = 'vertical',
    cols = 2,
    grid = true,
    disabled = false,
    readonly = false,
    loginTitle = 'SVAdmin Cloud Console',
    loginSubTitle = 'Enterprise unified operations workspace',
    activityTitle = 'Release R4-5 Highlights',
  }: Props = $props();

  let modalOpen = $state(false);
  let drawerOpen = $state(false);
  let currentStep = $state(0);
  let schemaValues = $state<Record<string, unknown>>({
    service: 'billing-worker',
    tier: 'production',
    replicas: 3,
  });
  let submittedPayload = $state('');

  const steps: FormStep[] = [
    { title: 'Metadata', description: 'Identify the target rule' },
    { title: 'Conditions', description: 'Configure matching thresholds' },
    { title: 'Confirm', description: 'Review & publish' },
  ];

  const schemaSteps: BetaSchemaStepConfig[] = [
    { title: 'Service Identity', description: 'Basic service metadata' },
    { title: 'Scaling Policy', description: 'Runtime sizing & tier' },
  ];

  const schemaColumns: BetaSchemaColumn[] = [
    {
      title: 'Service Name',
      dataIndex: 'service',
      valueType: 'text',
      required: true,
      colProps: { span: 12 },
    },
    {
      title: 'Environment Tier',
      dataIndex: 'tier',
      valueType: 'select',
      valueEnum: {
        production: { text: 'Production', status: 'Success' },
        staging: { text: 'Staging', status: 'Processing' },
      },
      colProps: { span: 12 },
    },
    {
      title: 'Replica Count',
      dataIndex: 'replicas',
      valueType: 'digit',
      colProps: { span: 12 },
    },
    {
      title: 'Auto-Heal Enabled',
      dataIndex: 'autoHeal',
      valueType: 'switch',
      initialValue: true,
      colProps: { span: 12 },
    },
  ];

  const stepSchemaColumns: readonly (readonly BetaSchemaColumn[])[] = [
    [schemaColumns[0], schemaColumns[1]],
    [schemaColumns[2], schemaColumns[3]],
  ];
</script>

<div class="p-6 bg-background text-foreground space-y-4" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'modal-form'}
    <ModalForm
      bind:open={modalOpen}
      title="Create Environment"
      triggerText="Open ModalForm"
      showSaveAndContinue
      resetOnOpen
      autoFocusFirst
    >
      <Input aria-label="Environment name" placeholder="staging-ap" />
    </ModalForm>
  {:else if kind === 'drawer-form'}
    <DrawerForm
      bind:open={drawerOpen}
      title="Configure Webhook"
      triggerText="Open DrawerForm"
      showSaveAndContinue
      resetOnOpen
    >
      <Input aria-label="Target URL" placeholder="https://hooks.example.test/events" />
    </DrawerForm>
  {:else if kind === 'beta-schema-form'}
    <BetaSchemaForm
      columns={layoutType === 'StepsForm' ? stepSchemaColumns : schemaColumns}
      steps={layoutType === 'StepsForm' ? schemaSteps : undefined}
      {layoutType}
      {layout}
      {cols}
      {grid}
      {disabled}
      {readonly}
      bind:values={schemaValues}
      title="Service Provisioning Schema"
      triggerText="Open Schema Overlay"
      onFinish={(data) => {
        submittedPayload = JSON.stringify(data);
      }}
    />
    {#if submittedPayload}
      <p class="text-xs font-mono text-muted-foreground">Submitted: {submittedPayload}</p>
    {/if}
  {:else if kind === 'login-form-page'}
    <LoginFormPage
      title={loginTitle}
      subTitle={loginSubTitle}
      tabs={true}
      activityConfig={{
        title: activityTitle,
        subTitle: 'Self-healing runtime diagnostics, schema-driven forms, and design tokens.',
        actionText: 'Read Docs',
      }}
      onFinish={async (values) => {
        submittedPayload = JSON.stringify(values);
      }}
    />
  {:else}
    <StepForm {steps} bind:currentStep>
      {#snippet stepContent(step)}
        <div class="rounded-md border border-border bg-card p-4 text-sm">
          Active step {step + 1}: {steps[step]?.title}
        </div>
      {/snippet}
    </StepForm>
  {/if}
</div>
