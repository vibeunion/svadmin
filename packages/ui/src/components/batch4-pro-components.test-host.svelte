<script lang="ts">
  import {
    ProForm,
    ProFormText,
    ProFormDigit,
    ProFormMoney,
    ProFormSelect,
    ProFormSwitch,
    ProFormRadio,
    ProFormSegmented,
    ProFormDependency,
    StatisticCard,
  } from '../pro/index.js';

  interface Props {
    readonlyMode?: boolean;
    onSubmitted?: (values: Record<string, unknown>) => void;
  }

  let { readonlyMode = false, onSubmitted }: Props = $props();
  let formValues = $state<Record<string, unknown>>({ title: 'Batch 4', amount: 120, mode: 'pro' });
</script>

<ProForm
  bind:values={formValues}
  readonly={readonlyMode}
  grid={true}
  onFinish={(vals) => onSubmitted?.(vals)}
>
  <ProFormText name="title" label="Title" required width="md" colProps={{ span: 12 }} />
  <ProFormDigit name="count" label="Count" colProps={{ span: 6 }} />
  <ProFormMoney name="amount" label="Amount" colProps={{ span: 6 }} />
  <ProFormSelect
    name="status"
    label="Status"
    valueEnum={{ open: { text: 'Open', status: 'success' }, closed: { text: 'Closed', status: 'error' } }}
  />
  <ProFormRadio
    name="mode"
    label="Mode"
    radioType="button"
    options={[{ label: 'Standard', value: 'std' }, { label: 'Pro', value: 'pro' }]}
  />
  <ProFormSwitch name="enabled" label="Enabled" />
  <ProFormSegmented name="tier" label="Tier" options={['S', 'M', 'L']} />
  <ProFormDependency name="mode">
    {#snippet children(watched)}
      <div data-testid="dep-mode">{String(watched['mode'] ?? '')}</div>
    {/snippet}
  </ProFormDependency>
</ProForm>

<StatisticCard title="MRR" value={9900} prefix="$" chartPlacement="right">
  {#snippet chart()}
    <span data-testid="stat-chart">Spark</span>
  {/snippet}
</StatisticCard>
