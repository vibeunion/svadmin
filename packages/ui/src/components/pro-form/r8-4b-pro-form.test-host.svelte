<script lang="ts">
  import ProForm from './ProForm.svelte';
  import ProFormText from './ProFormText.svelte';
  import ProFormDateRangePicker from './ProFormDateRangePicker.svelte';
  import ProFormDateTimeRangePicker from './ProFormDateTimeRangePicker.svelte';
  import ProFormFieldSet from '../ProFormFieldSet.svelte';
  import StepsForm from '../StepsForm.svelte';
  import StepsFormStepForm from './StepsFormStepForm.svelte';
  import ModalStepsForm from '../ModalStepsForm.svelte';
  import type { ProFormInstance } from './pro-form-context.svelte.js';

  export type R8HostScenario =
    | 'imperative-convert-and-range'
    | 'fieldset-convert-transform'
    | 'steps-goto-and-props'
    | 'modal-steps-forward';

  interface Props {
    scenario: R8HostScenario;
    open?: boolean | undefined;
    onFinish?: ((values: Record<string, unknown>) => unknown | Promise<unknown>) | undefined;
    onFormRef?: ((form: ProFormInstance) => void) | undefined;
    onFormMapRef?: ((ref: { getValues: () => Record<string, unknown>; setValues: (patch: Record<string, unknown>) => void; reset: () => void; gotoStep: (step: number) => Promise<boolean> }) => void) | undefined;
    onStep1Finish?: ((values: Record<string, unknown>) => boolean | Promise<boolean>) | undefined;
  }

  let {
    scenario,
    open = $bindable(true),
    onFinish,
    onFormRef,
    onFormMapRef,
    onStep1Finish,
  }: Props = $props();
</script>

{#if scenario === 'imperative-convert-and-range'}
  <ProForm
    initialValues={{
      code: '  init  ',
      period: ['2026-01-01', '2026-01-10'],
      window: { start: '2026-02-01T08:30', end: '2026-02-02T17:45' },
    }}
    formRef={onFormRef}
    {onFinish}
  >
    <ProFormText
      name="code"
      label="Code"
      convertValue={(v) => String(v ?? '').trim().toUpperCase()}
    />
    <ProFormDateRangePicker
      name="period"
      label="Period"
      valueFormat="tuple"
      dataFormat="YYYY/MM/DD"
      transformKeys={['startDate', 'endDate']}
    />
    <ProFormDateTimeRangePicker
      name="window"
      label="Window"
      dataFormat="YYYY-MM-DD HH:mm"
      valueFormat="tuple"
    />
  </ProForm>
{:else if scenario === 'fieldset-convert-transform'}
  <ProForm
    initialValues={{ coords: '10,20' }}
    formRef={onFormRef}
    {onFinish}
  >
    <ProFormFieldSet
      name="coords"
      label="Coords"
      convertValue={(v) => (typeof v === 'string' ? v.split(',').map((s) => s.trim()) : v)}
      transform={(v) => (Array.isArray(v) ? v.join(':') : v)}
    >
      <ProFormText label="X" />
      <ProFormText label="Y" />
    </ProFormFieldSet>
  </ProForm>
{:else if scenario === 'steps-goto-and-props'}
  <StepsForm
    stepsProps={{ direction: 'vertical', size: 'small' }}
    formMapRef={onFormMapRef}
    {onFinish}
  >
    <StepsFormStepForm
      name="step-a"
      title="Step A"
      stepProps={{ subTitle: 'Basics' }}
      onFinish={onStep1Finish}
    >
      <ProFormText name="title" label="Title" required />
    </StepsFormStepForm>
    <StepsFormStepForm
      name="step-b"
      title="Step B"
      stepProps={{ subTitle: 'Blocked', disabled: true }}
    >
      <ProFormText name="detail" label="Detail" />
    </StepsFormStepForm>
  </StepsForm>
{:else if scenario === 'modal-steps-forward'}
  <ModalStepsForm
    bind:open
    title="Wizard Modal"
    layout="horizontal"
    grid={true}
    destroyInactiveStep={true}
    formMapRef={onFormMapRef}
    {onFinish}
  >
    <StepsFormStepForm name="ms1" title="Step One">
      <ProFormText name="alpha" label="Alpha" required />
    </StepsFormStepForm>
    <StepsFormStepForm name="ms2" title="Step Two">
      <ProFormText name="beta" label="Beta" />
    </StepsFormStepForm>
  </ModalStepsForm>
{/if}
