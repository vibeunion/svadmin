<script lang="ts">
  import { defineResource, type DataProvider, type FieldDefinition, type ResourceDefinition, type RouterProvider } from '@svadmin/core';
  import { Type } from 'typebox';
  import AdminApp from '../../src/components/AdminApp.svelte';
  import AutoComplete, { type AutoCompleteOption } from '../../src/components/AutoComplete.svelte';
  import AutoTable from '../../src/components/AutoTable.svelte';
  import Cascader, { type CascaderOption } from '../../src/components/Cascader.svelte';
  import CheckboxGroup, { type CheckboxGroupOption } from '../../src/components/CheckboxGroup.svelte';
  import ConfigProvider from '../../src/components/ConfigProvider.svelte';
  import DatePicker from '../../src/components/DatePicker.svelte';
  import DateTimeInput from '../../src/components/DateTimeInput.svelte';
  import FieldRenderer from '../../src/components/FieldRenderer.svelte';
  import NumberInput from '../../src/components/NumberInput.svelte';
  import NumericInput from '../../src/components/NumericInput.svelte';
  import PageContainer from '../../src/components/PageContainer.svelte';
  import ProCard from '../../src/components/ProCard.svelte';
  import ProCardGroup from '../../src/components/ProCardGroup.svelte';
  import Steps from '../../src/components/Steps.svelte';
  import TreeSelect, { type TreeSelectOption } from '../../src/components/TreeSelect.svelte';
  import type { ControlVariant } from '../../src/components/component-config.js';
  import type { CheckedStrategy } from '../../src/components/tree-utils.js';
  import Input from '../../src/components/ui/input/input.svelte';
  import Select from '../../src/components/ui/select/select.svelte';
  import Textarea from '../../src/components/ui/textarea/textarea.svelte';

  interface Props {
    mode:
      | 'variants'
      | 'auto-table'
      | 'admin-route-isolation'
      | 'checkbox-autocomplete'
      | 'checked-strategy'
      | 'pro-layout-steps';
    variant?: ControlVariant;
    cascaderStrategy?: CheckedStrategy;
    treeStrategy?: CheckedStrategy;
    crashDashboard?: boolean;
    onRowClick?: (record: Record<string, unknown>, index: number) => void;
    onRowDoubleClick?: (record: Record<string, unknown>, index: number) => void;
    onCascaderChange?: (value: unknown) => void;
    onTreeChange?: (value: unknown) => void;
    onCheckboxChange?: (value: string[]) => void;
    onAutoCompleteChange?: (value: string | number | null) => void;
  }

  let {
    mode,
    variant = 'filled',
    cascaderStrategy = 'parent',
    treeStrategy = 'parent',
    crashDashboard = false,
    onRowClick,
    onRowDoubleClick,
    onCascaderChange,
    onTreeChange,
    onCheckboxChange,
    onAutoCompleteChange,
  }: Props = $props();

  const itemSchema = Type.Object({
    id: Type.String(),
    name: Type.String(),
    score: Type.Number(),
    status: Type.String(),
  });

  const tableRows = [
    { id: '1', name: 'Alpha Service', score: 90, status: 'active' },
    { id: '2', name: 'Beta Worker', score: 75, status: 'inactive' },
    { id: '3', name: 'Gamma Gateway', score: 90, status: 'active' },
  ];

  const resources: ResourceDefinition[] = [{
    name: 'services',
    label: 'Services',
    contract: defineResource('services', { record: itemSchema }),
    fields: [
      { key: 'name', label: 'Service', type: 'text', sortable: true, filterable: true },
      { key: 'score', label: 'Score', type: 'number', sortable: true },
      { key: 'status', label: 'Status', type: 'text' },
    ],
  }];

  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async ({ filters }) => {
      const nameEntry = filters?.find((f) => 'field' in f && f.field === 'name');
      const nameFilter = nameEntry && 'value' in nameEntry ? nameEntry.value : undefined;
      const filtered = typeof nameFilter === 'string' && nameFilter
        ? tableRows.filter((row) => row.name.toLowerCase().includes(nameFilter.toLowerCase()))
        : tableRows;
      return { data: filtered as never[], total: filtered.length };
    },
    getOne: async ({ id }) => ({ data: (tableRows.find((r) => r.id === id) ?? tableRows[0]) as never }),
    create: async ({ variables }) => ({ data: { id: '99', ...(variables as Record<string, unknown>) } as never }),
    update: async ({ id, variables }) => ({ data: { id, ...(variables as Record<string, unknown>) } as never }),
    deleteOne: async ({ id }) => ({ data: { id } as never }),
  };

  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/', params: {} }),
  };

  let numericVal = $state<number | null>(12);
  let numberVal = $state<number | null>(42);
  let checkboxVals = $state<string[]>(['email']);
  let schemaChannels = $state<string[]>(['webhook']);
  let autoVal = $state<string | number | null>(null);
  let cascaderVal = $state<(string | number)[][]>([]);
  let treeVal = $state<(string | number)[]>([]);
  let pageLoading = $state(true);

  const channelOptions: CheckboxGroupOption<string>[] = [
    { value: 'email', label: 'Email' },
    { value: 'webhook', label: 'Webhook' },
    { value: 'sms', label: 'SMS' },
  ];

  const checkboxField: FieldDefinition = {
    key: 'channels',
    label: 'Channels',
    type: 'checkbox-group',
    options: channelOptions,
  };

  const localAutoOptions: AutoCompleteOption[] = [
    { value: 'gw', label: 'Identity Gateway', group: 'Core', description: 'Auth' },
    { value: 'audit', label: 'Audit Stream', group: 'Core', description: 'Logs' },
    { value: 'billing', label: 'Billing Worker', group: 'Jobs', description: 'Cron' },
  ];

  const cascaderOptions: CascaderOption[] = [
    {
      value: 'zhejiang',
      label: 'Zhejiang',
      children: [
        { value: 'hangzhou', label: 'Hangzhou' },
        { value: 'ningbo', label: 'Ningbo' },
      ],
    },
  ];

  const treeOptions: TreeSelectOption[] = [
    {
      value: 'dept-1',
      label: 'Engineering',
      expanded: true,
      children: [
        { value: 'team-fe', label: 'Frontend' },
        { value: 'team-be', label: 'Backend' },
      ],
    },
  ];

  function maybeCrash(flag: boolean): string {
    if (flag) throw new Error('Simulated route failure');
    return 'Healthy Route Body';
  }
</script>

{#if mode === 'variants'}
  <ConfigProvider {variant}>
    <div data-variant-harness>
      <Input aria-label="v-input" value="hello" />
      <Textarea aria-label="v-textarea" value="hello" />
      <Select aria-label="v-select" value="a"><option value="a">A</option></Select>
      <NumericInput bind:value={numericVal} />
      <NumberInput bind:value={numberVal} />
      <DateTimeInput ariaLabel="v-datetime" value="2026-12-06" />
      <DatePicker ariaLabel="v-datepicker" value="2026-12-06" />
      <Cascader ariaLabel="v-cascader" options={cascaderOptions} />
      <TreeSelect ariaLabel="v-treeselect" options={treeOptions} />
    </div>
  </ConfigProvider>
{:else if mode === 'auto-table'}
  {#snippet tableShell()}
    <AutoTable
      resourceName="services"
      headerFilter={true}
      multiSort={true}
      rowClassName={(row) => (row['status'] === 'inactive' ? 'row-inactive-highlight' : undefined)}
      onRowClick={(record, index) => onRowClick?.(record, index)}
      onRowDoubleClick={(record, index) => onRowDoubleClick?.(record, index)}
    />
  {/snippet}
  <AdminApp {dataProvider} {resources} {routerProvider} dashboard={tableShell} />
{:else if mode === 'admin-route-isolation'}
  {#snippet menuHeaderSlot({ collapsed }: { collapsed: boolean })}
    <div data-test-menu-header>{collapsed ? 'MiniHeader' : 'Workspace Header'}</div>
  {/snippet}
  {#snippet menuFooterSlot({ collapsed }: { collapsed: boolean })}
    <div data-test-menu-footer>{collapsed ? 'MiniFooter' : 'Workspace Footer'}</div>
  {/snippet}
  {#snippet headerActionsSlot()}
    <button type="button" data-test-header-action>Quick Env</button>
  {/snippet}
  {#snippet dashboardSlot()}
    <div data-test-route-ok>{maybeCrash(crashDashboard)}</div>
  {/snippet}
  <AdminApp
    title="Isolated Console"
    {dataProvider}
    {resources}
    {routerProvider}
    isolateRouteErrors={true}
    menuHeader={menuHeaderSlot}
    menuFooter={menuFooterSlot}
    headerActions={headerActionsSlot}
    dashboard={dashboardSlot}
  />
{:else if mode === 'checkbox-autocomplete'}
  <div data-wave24-controls>
    <CheckboxGroup
      legend="Channels"
      options={channelOptions}
      bind:value={checkboxVals}
      showSelectAll={true}
      direction="vertical"
      onchange={(vals) => onCheckboxChange?.(vals)}
    />
    <FieldRenderer field={checkboxField} value={schemaChannels} onchange={(next) => { schemaChannels = Array.isArray(next) ? next.map(String) : []; }} />
    <AutoComplete
      aria-label="Standalone lookup"
      options={localAutoOptions}
      bind:value={autoVal}
      allowClear={true}
      freeSolo={true}
      onchange={(next) => onAutoCompleteChange?.(next)}
    />
  </div>
{:else if mode === 'checked-strategy'}
  <div data-strategy-harness>
    <Cascader
      ariaLabel="Strategy Cascader"
      options={cascaderOptions}
      checkable={true}
      showCheckedStrategy={cascaderStrategy}
      bind:value={cascaderVal}
      onchange={(val) => onCascaderChange?.(val)}
    />
    <TreeSelect
      ariaLabel="Strategy TreeSelect"
      options={treeOptions}
      multiple={true}
      showCheckedStrategy={treeStrategy}
      bind:value={treeVal}
      onchange={(val) => onTreeChange?.(val)}
    />
  </div>
{:else if mode === 'pro-layout-steps'}
  <div data-pro-layout-harness>
    <ProCardGroup title="24-Grid Container" gutter={16} direction="row">
      <ProCard colSpan={12} title="Left Card">Half A</ProCard>
      <ProCard colSpan={12} title="Right Card">Half B</ProCard>
    </ProCardGroup>
    <PageContainer
      title="Order Workspace"
      tabs={[{ key: 'all', label: 'All' }, { key: 'open', label: 'Open' }]}
      loading={pageLoading}
      loadingType="descriptions"
      watermark={{ content: 'INTERNAL', opacity: 0.1 }}
    >
      {#snippet tabBarExtraContent()}
        <button type="button" data-toggle-page-loading onclick={() => { pageLoading = !pageLoading; }}>Toggle</button>
      {/snippet}
      <div data-page-content>Loaded Body Content</div>
    </PageContainer>
    <Steps
      current={1}
      percent={65}
      items={[{ title: 'Draft' }, { title: 'Review' }, { title: 'Done' }]}
    />
    <Steps
      type="inline"
      current={0}
      items={[{ title: 'A' }, { title: 'B' }]}
    />
  </div>
{/if}
