<script lang="ts">
  import ConfigProvider from '../src/components/ConfigProvider.svelte';
  import type { ControlVariant } from '../src/components/component-config.js';
  import Input from '../src/components/ui/input/input.svelte';
  import Select from '../src/components/ui/select/select.svelte';
  import NumberInput from '../src/components/NumberInput.svelte';
  import CheckboxGroup, { type CheckboxGroupOption } from '../src/components/CheckboxGroup.svelte';
  import AutoComplete, { type AutoCompleteOption } from '../src/components/AutoComplete.svelte';
  import Cascader, { type CascaderOption } from '../src/components/Cascader.svelte';
  import TreeSelect, { type TreeSelectOption } from '../src/components/TreeSelect.svelte';
  import ProCard from '../src/components/ProCard.svelte';
  import ProCardGroup from '../src/components/ProCardGroup.svelte';
  import Steps from '../src/components/Steps.svelte';
  import SegmentedControl from '../src/components/SegmentedControl.svelte';

  type StoryKind =
    | 'control-variants'
    | 'checkbox-autocomplete'
    | 'checked-strategy'
    | 'procard-steps';

  let { kind, theme = 'light' }: { kind: StoryKind; theme?: 'light' | 'dark' } = $props();

  let variant = $state<ControlVariant>('outlined');
  let inputVal = $state('SVAdmin Enterprise');
  let selectVal = $state('prod');
  let numVal = $state<number | null>(420);

  let selectedChannels = $state<string[]>(['email']);
  const channelOptions: CheckboxGroupOption<string>[] = [
    { value: 'email', label: 'Email' },
    { value: 'webhook', label: 'Webhook' },
    { value: 'sms', label: 'SMS' },
  ];

  let autoVal = $state<string | number | null>('gateway');
  const localAutoOptions: AutoCompleteOption[] = [
    { value: 'gateway', label: 'Identity Gateway', group: 'Core', description: 'Auth' },
    { value: 'audit', label: 'Audit Stream', group: 'Core', description: 'Logs' },
    { value: 'billing', label: 'Billing Worker', group: 'Jobs', description: 'Cron' },
  ];

  const hierarchyOptions: (CascaderOption & TreeSelectOption)[] = [
    {
      value: 'eng',
      label: 'Engineering',
      children: [
        { value: 'fe', label: 'Frontend' },
        { value: 'be', label: 'Backend' },
      ],
    },
    {
      value: 'ops',
      label: 'Operations',
      children: [{ value: 'sre', label: 'SRE' }],
    },
  ];
  let cascaderPaths = $state<(string | number)[][]>([['eng', 'fe'], ['eng', 'be']]);
  let treeKeys = $state<string | number | (string | number)[]>(['fe', 'be']);
</script>

<div class="p-6 bg-background text-foreground space-y-4" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'control-variants'}
    <SegmentedControl
      ariaLabel="Variant switcher"
      bind:value={variant}
      options={[
        { label: 'outlined', value: 'outlined' },
        { label: 'filled', value: 'filled' },
        { label: 'borderless', value: 'borderless' },
        { label: 'underlined', value: 'underlined' },
      ]}
    />
    <ConfigProvider {variant}>
      <div class="grid gap-3 max-w-md">
        <Input bind:value={inputVal} aria-label="Variant text input" />
        <Select bind:value={selectVal} aria-label="Variant select">
          <option value="prod">Production</option>
          <option value="staging">Staging</option>
        </Select>
        <NumberInput bind:value={numVal} controls />
      </div>
    </ConfigProvider>
  {:else if kind === 'checkbox-autocomplete'}
    <div class="grid gap-4 max-w-md">
      <CheckboxGroup
        legend="Notification channels"
        options={channelOptions}
        bind:value={selectedChannels}
        showSelectAll
        selectAllLabel="Select all"
      />
      <AutoComplete
        options={localAutoOptions}
        bind:value={autoVal}
        aria-label="Service lookup"
        placeholder="Search local options..."
      />
    </div>
  {:else if kind === 'checked-strategy'}
    <div class="grid gap-4 max-w-md">
      <Cascader
        options={hierarchyOptions}
        checkable
        showCheckedStrategy="parent"
        bind:value={cascaderPaths}
        ariaLabel="Cascader strategy"
      />
      <TreeSelect
        options={hierarchyOptions}
        multiple
        showCheckedStrategy="parent"
        bind:value={treeKeys}
        ariaLabel="TreeSelect strategy"
      />
    </div>
  {:else}
    <div class="space-y-4">
      <Steps
        current={1}
        percent={65}
        items={[
          { title: 'Draft', description: 'Schema validated' },
          { title: 'Review', description: 'In approval' },
          { title: 'Release', description: 'Production deploy' },
        ]}
      />
      <Steps
        type="inline"
        current={1}
        items={[
          { title: 'Spec' },
          { title: 'Build' },
          { title: 'Verify' },
        ]}
      />
      <ProCardGroup title="24-Column ProCardGroup" gutter={12} direction="row">
        <ProCard colSpan={12} title="Primary Pane">Col 12 (50%)</ProCard>
        <ProCard colSpan={12} title="Secondary Pane">Col 12 (50%)</ProCard>
      </ProCardGroup>
    </div>
  {/if}
</div>
