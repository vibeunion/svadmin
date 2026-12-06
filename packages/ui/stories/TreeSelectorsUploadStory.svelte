<script lang="ts">
  import Tree, { type TreeNode } from '../src/components/Tree.svelte';
  import TreeSelect, { type TreeSelectOption } from '../src/components/TreeSelect.svelte';
  import Cascader, { type CascaderOption, type CascaderPath } from '../src/components/Cascader.svelte';
  import Transfer, { type TransferItem } from '../src/components/Transfer.svelte';
  import FileUpload from '../src/components/FileUpload.svelte';
  import NumberInput from '../src/components/NumberInput.svelte';
  import ColorPicker from '../src/components/ColorPicker.svelte';
  import { DEFAULT_GRADIENT_VALUE } from '../src/components/color-picker-utils.js';

  type StoryKind = 'tree' | 'cascader-transfer' | 'upload' | 'numeric-gradient';

  let { kind, theme = 'light' }: { kind: StoryKind; theme?: 'light' | 'dark' } = $props();

  const treeNodes: TreeNode[] = [
    {
      id: 'platform',
      label: 'Platform',
      children: [
        { id: 'auth', label: 'Identity & SSO' },
        { id: 'billing', label: 'Billing Ledger' },
      ],
    },
    {
      id: 'edge',
      label: 'Edge Gateway',
      children: [{ id: 'waf', label: 'Ruleset Engine' }],
    },
  ];

  const treeOptions: TreeSelectOption[] = [
    {
      value: 'apac',
      label: 'APAC',
      children: [
        { value: 'sg', label: 'Singapore' },
        { value: 'jp', label: 'Tokyo' },
      ],
    },
    {
      value: 'emea',
      label: 'EMEA',
      children: [{ value: 'fra', label: 'Frankfurt' }],
    },
  ];

  const cascaderOptions: CascaderOption[] = [
    {
      value: 'cloud',
      label: 'Cloud',
      children: [
        { value: 'compute', label: 'Compute' },
        { value: 'storage', label: 'Object Storage' },
      ],
    },
  ];

  const transferItems: TransferItem[] = [
    { key: 'read', title: 'Read Resources' },
    { key: 'write', title: 'Write Policies' },
    { key: 'audit', title: 'Export Audit Logs' },
    { key: 'admin', title: 'Tenant Admin' },
  ];

  let selectedTreeVal = $state<string | number>('sg');
  let cascaderVal = $state<CascaderPath>(['cloud', 'compute']);
  let transferKeys = $state<Array<string | number>>(['read']);
  let quotaNumber = $state<number | null>(2500);
  let highPrecision = $state<string | null>('9007199254740993.125');
  let gradientValue = $state<string>(DEFAULT_GRADIENT_VALUE);
  let pickerMode = $state<'single' | 'gradient'>('gradient');
</script>

<div class="p-6 bg-background text-foreground space-y-4" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'tree'}
    <div class="grid gap-4 md:grid-cols-2">
      <div class="rounded-md border border-border p-4">
        <Tree data={treeNodes} />
      </div>
      <div class="space-y-2">
        <TreeSelect options={treeOptions} bind:value={selectedTreeVal} searchable allowClear />
        <p class="text-xs text-muted-foreground">Selected region: {selectedTreeVal}</p>
      </div>
    </div>
  {:else if kind === 'cascader-transfer'}
    <div class="space-y-4">
      <Cascader options={cascaderOptions} bind:value={cascaderVal} allowClear />
      <Transfer
        dataSource={transferItems}
        bind:targetKeys={transferKeys}
        titles={['Available Scopes', 'Assigned Scopes']}
        searchable
      />
    </div>
  {:else if kind === 'upload'}
    <FileUpload multiple listType="picture-card" accept="image/*" />
  {:else}
    <div class="grid gap-4 md:grid-cols-2 max-w-2xl">
      <div class="space-y-2">
        <NumberInput
          bind:value={quotaNumber}
          controls
          controlsMode="embed"
          prefix="$"
          suffix="USD"
          formatter={(raw: string) => (raw ? `$ ${raw}` : '')}
          parser={(raw: string) => raw.replace(/[^0-9.-]/g, '')}
        />
        <NumberInput bind:stringValue={highPrecision} controls controlsMode="button" stringMode />
      </div>
      <div class="space-y-2">
        <ColorPicker bind:value={gradientValue} bind:mode={pickerMode} allowModeSwitch showText />
        <code class="block text-xs text-muted-foreground">{gradientValue}</code>
      </div>
    </div>
  {/if}
</div>
