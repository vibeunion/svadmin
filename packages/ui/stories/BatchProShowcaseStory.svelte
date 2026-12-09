<script lang="ts">
  import ComboChart from '@svadmin/charts/components/ComboChart.svelte';
  import OrganizationGraph from '@svadmin/charts/components/OrganizationGraph.svelte';
  import ParallelChart from '@svadmin/charts/components/ParallelChart.svelte';
  import TinyProgress from '@svadmin/charts/components/TinyProgress.svelte';
  import VennChart from '@svadmin/charts/components/VennChart.svelte';
  import Access from '../src/components/Access.svelte';
  import PageContainer from '../src/components/PageContainer.svelte';
  import ProCard from '../src/components/ProCard.svelte';
  import ProDescriptions from '../src/components/ProDescriptions.svelte';
  import ProForm from '../src/components/pro-form/ProForm.svelte';
  import ProFormCheckbox from '../src/components/pro-form/ProFormCheckbox.svelte';
  import ProFormDigit from '../src/components/pro-form/ProFormDigit.svelte';
  import ProFormSelect from '../src/components/pro-form/ProFormSelect.svelte';
  import ProFormSlider from '../src/components/pro-form/ProFormSlider.svelte';
  import ProFormSwitch from '../src/components/pro-form/ProFormSwitch.svelte';
  import ProFormText from '../src/components/pro-form/ProFormText.svelte';

  let { kind = 'pro-forms' }: { kind?: 'pro-forms' | 'pro-access' | 'pro-charts' } = $props();

  let formValues = $state<Record<string, unknown>>({
    serviceName: 'billing-gateway',
    tier: 'enterprise',
    replicas: 4,
    autoscaling: true,
    regions: ['us-east-1'],
    cpuThreshold: 75,
  });

  const comboSeries = [
    { name: 'Orders', type: 'bar' as const, data: [120, 152, 178, 205], yAxis: 'left' as const },
    { name: 'Conversion', type: 'line' as const, data: [3.2, 3.6, 4.1, 4.5], yAxis: 'right' as const, smooth: true },
  ];

  const vennSets = [
    { sets: ['Web'], label: 'Web', size: 640 },
    { sets: ['Mobile'], label: 'Mobile', size: 480 },
    { sets: ['Web', 'Mobile'], label: 'Both', size: 210 },
  ];

  const parallelDims = [
    { key: 'latency', label: 'Latency (ms)', min: 0, max: 200 },
    { key: 'throughput', label: 'RPS', min: 0, max: 1000 },
    { key: 'uptime', label: 'Uptime %', min: 95, max: 100 },
  ];

  const parallelData = [
    { id: 'gw', label: 'Gateway', latency: 24, throughput: 820, uptime: 99.9 },
    { id: 'billing', label: 'Billing', latency: 62, throughput: 450, uptime: 99.5 },
  ];

  const orgTree = {
    id: 'ceo',
    name: 'Avery Chen',
    title: 'VP Engineering',
    children: [
      { id: 'plat', name: 'Jordan Lee', title: 'Platform Lead' },
      { id: 'data', name: 'Mina Patel', title: 'Data Lead' },
    ],
  };
</script>

{#if kind === 'pro-forms'}
  <ProCard title="Modular ProForm Suite" subTitle="Schema-typed field primitives">
    <ProForm bind:values={formValues} grid>
      <ProFormText name="serviceName" label="Service Name" required />
      <ProFormSelect
        name="tier"
        label="Plan Tier"
        options={[
          { label: 'Standard', value: 'standard' },
          { label: 'Enterprise', value: 'enterprise' },
        ]}
      />
      <ProFormDigit name="replicas" label="Replicas" min={1} max={32} />
      <ProFormSwitch name="autoscaling" label="Autoscaling" />
      <ProFormCheckbox
        name="regions"
        label="Regions"
        options={[
          { label: 'US East', value: 'us-east-1' },
          { label: 'EU West', value: 'eu-west-1' },
        ]}
      />
      <ProFormSlider name="cpuThreshold" label="CPU Target (%)" min={20} max={95} />
    </ProForm>
  </ProCard>
{:else if kind === 'pro-access'}
  <PageContainer title="Access & Summary">
    <Access accessible={true}>
      <ProDescriptions
        title="Service Metadata"
        bordered
        columns={2}
        items={[
          { key: 'region', label: 'Region', value: 'us-east-1' },
          { key: 'tier', label: 'Tier', value: 'Enterprise' },
        ]}
      />
    </Access>
  </PageContainer>
{:else}
  <div class="grid gap-4 md:grid-cols-2" data-story="extended-charts">
    <ProCard title="ComboChart & TinyProgress">
      <ComboChart
        categories={['Q1', 'Q2', 'Q3', 'Q4']}
        series={comboSeries}
        leftAxisTitle="Orders"
        rightAxisTitle="Rate %"
        height={220}
      />
      <div class="mt-3">
        <TinyProgress percent={0.78} showLabel />
      </div>
    </ProCard>
    <ProCard title="VennChart & ParallelChart">
      <VennChart sets={vennSets} height={200} />
      <ParallelChart data={parallelData} dimensions={parallelDims} height={200} />
    </ProCard>
    <ProCard title="OrganizationGraph" colSpan={24}>
      <OrganizationGraph data={orgTree} height={220} />
    </ProCard>
  </div>
{/if}
