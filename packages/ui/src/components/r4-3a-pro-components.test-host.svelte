<script lang="ts">
  import ProForm from './pro-form/ProForm.svelte';
  import ProFormGroup from './ProFormGroup.svelte';
  import ProFormFieldSet from './ProFormFieldSet.svelte';
  import ProFormText from './pro-form/ProFormText.svelte';
  import ProFormSelect from './pro-form/ProFormSelect.svelte';
  import ProCard from './ProCard.svelte';
  import type { ProFormInstance } from './pro-form/pro-form-context.svelte.js';

  interface Props {
    scenario: 'proform-group-fieldset' | 'proform-dependencies' | 'procard-tabs-responsive';
    onFinish?: ((values: Record<string, unknown>) => void) | undefined;
    onFormRef?: ((form: ProFormInstance) => void) | undefined;
    requestCities?: ((params?: Record<string, unknown>) => Promise<Array<{ label: string; value: string }>>) | undefined;
    onCardTabChange?: ((key: string) => void) | undefined;
  }

  let {
    scenario,
    onFinish,
    onFormRef,
    requestCities,
    onCardTabChange,
  }: Props = $props();
</script>

{#if scenario === 'proform-group-fieldset'}
  <ProForm
    grid={true}
    initialValues={{ pair: ['alpha', 'beta'], solo: 'ok' }}
    formRef={onFormRef}
    {onFinish}
  >
    <ProFormGroup title="Group One">
      <ProFormText name="solo" label="Solo" />
    </ProFormGroup>
    <ProFormFieldSet
      name="pair"
      label="Pair"
      transform={(val) => (Array.isArray(val) ? val.map((v) => String(v).toUpperCase()) : val)}
    >
      <ProFormText name="0" label="First" />
      <ProFormText name="1" label="Second" />
    </ProFormFieldSet>
  </ProForm>
{:else if scenario === 'proform-dependencies'}
  <ProForm
    initialValues={{ country: 'us', city: 'nyc' }}
    formRef={onFormRef}
    {onFinish}
  >
    <ProFormSelect
      name="country"
      label="Country"
      options={[
        { label: 'US', value: 'us' },
        { label: 'JP', value: 'jp' },
      ]}
    />
    <ProFormSelect
      name="city"
      label="City"
      dependencies={['country']}
      params={{ scope: 'active' }}
      request={requestCities}
      clearOnDependencyChange={true}
      fieldProps={{ allowClear: false, placeholder: 'Pick city' }}
    />
  </ProForm>
{:else if scenario === 'procard-tabs-responsive'}
  <ProCard
    title="Dashboard"
    direction="row"
    tabs={{
      type: 'line',
      defaultActiveKey: 't2',
      onChange: (k) => onCardTabChange?.(k),
      items: [
        { key: 't1', label: 'Tab 1' },
        { key: 't2', label: 'Tab 2' },
      ],
    }}
  >
    <ProCard colSpan={{ xs: 24, sm: 12, md: 8, lg: 6 }} title="Child Card">Body</ProCard>
  </ProCard>
{/if}
