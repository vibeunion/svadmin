<script lang="ts">
  import { untrack } from 'svelte';
  import { provideAdminContext, type AuthProvider, type DataProvider, type RouterProvider } from '@svadmin/core';
  import Cascader, { type CascaderOption, type CascaderPath } from '../src/components/Cascader.svelte';
  import DataTable, { type DataTableColumn } from '../src/components/DataTable.svelte';
  import InputPair, { type InputPairValue } from '../src/components/InputPair.svelte';
  import LoginPage from '../src/components/LoginPage.svelte';
  import TreeTransfer, { type TreeTransferItem } from '../src/components/TreeTransfer.svelte';

  type StoryKind = 'input-pair' | 'data-table' | 'cascader-tree-transfer' | 'login-form';

  let { kind = 'input-pair' }: { kind?: StoryKind } = $props();

  let rangePair = $state<InputPairValue>(['09:00', '18:00']);

  interface ServiceRow extends Record<string, unknown> {
    id: string;
    name: string;
    region: string;
    latencyMs: number;
    status: string;
  }

  const tableRows: ServiceRow[] = [
    { id: 'svc-1', name: 'Identity Gateway', region: 'us-east-1', latencyMs: 18, status: 'healthy' },
    { id: 'svc-2', name: 'Billing Worker', region: 'eu-west-1', latencyMs: 34, status: 'healthy' },
    { id: 'svc-3', name: 'Audit Stream', region: 'ap-southeast-1', latencyMs: 52, status: 'degraded' },
  ];

  const tableColumns: DataTableColumn<ServiceRow>[] = [
    { title: 'Service', dataIndex: 'name', key: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
    { title: 'Region', dataIndex: 'region', key: 'region' },
    { title: 'Latency (ms)', dataIndex: 'latencyMs', key: 'latencyMs', align: 'right', sorter: (a, b) => a.latencyMs - b.latencyMs },
    { title: 'Status', dataIndex: 'status', key: 'status', align: 'center' },
  ];

  let selectedKeys = $state<Array<string | number>>(['svc-1']);

  const cascaderOptions: CascaderOption[] = [
    {
      value: 'cloud',
      label: 'Cloud',
      children: [
        { value: 'compute', label: 'Compute' },
        { value: 'storage', label: 'Object Storage' },
      ],
    },
    {
      value: 'edge',
      label: 'Edge',
      children: [{ value: 'waf', label: 'WAF Rules' }],
    },
  ];
  let cascaderPath = $state<CascaderPath>(['cloud', 'compute']);

  const treeTransferItems: TreeTransferItem[] = [
    {
      key: 'iam',
      title: 'IAM Scopes',
      children: [
        { key: 'iam:read', title: 'Read Users', isLeaf: true },
        { key: 'iam:write', title: 'Manage Roles', isLeaf: true },
      ],
    },
    {
      key: 'billing',
      title: 'Billing Scopes',
      children: [
        { key: 'billing:view', title: 'View Invoices', isLeaf: true },
      ],
    },
  ];
  let treeTargetKeys = $state<Array<string | number>>(['iam:read']);

  const mockDataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async () => ({ data: [], total: 0 }),
    getOne: async () => ({ data: {} }),
    create: async () => ({ data: {} }),
    update: async () => ({ data: {} }),
    deleteOne: async () => ({ data: {} }),
  };

  const mockAuthProvider: AuthProvider = {
    login: async () => ({ success: true, redirectTo: '/' }),
    logout: async () => ({ success: true, redirectTo: '/login' }),
    check: async () => ({ authenticated: false }),
    getIdentity: async () => null,
    onError: async () => ({}),
  };

  const mockRouterProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/login', params: {} }),
  };

  if (untrack(() => kind) === 'login-form') {
    provideAdminContext({
      dataProvider: mockDataProvider,
      authProvider: mockAuthProvider,
      routerProvider: mockRouterProvider,
      resources: [],
    });
  }
</script>

<div class="p-6 bg-background text-foreground space-y-4">
  {#if kind === 'input-pair'}
    <div class="max-w-md space-y-2" data-story="input-pair">
      <InputPair
        bind:values={rangePair}
        placeholder={['Start', 'End']}
        separator="→"
        ariaLabel={['Start window', 'End window']}
        allowClear
      />
      <p class="text-xs text-muted-foreground" data-testid="input-pair-readout">
        Window: {rangePair[0]} to {rangePair[1]}
      </p>
    </div>
  {:else if kind === 'data-table'}
    <div data-story="data-table">
      <DataTable
        dataSource={tableRows}
        columns={tableColumns}
        rowKey="id"
        bordered
        rowSelection={{
          selectedRowKeys: selectedKeys,
          onChange: (keys) => { selectedKeys = keys; },
        }}
        pagination={{ pageSize: 5, total: tableRows.length }}
      />
      <p class="mt-2 text-xs text-muted-foreground">Selected rows: {selectedKeys.join(', ')}</p>
    </div>
  {:else if kind === 'cascader-tree-transfer'}
    <div class="space-y-4" data-story="cascader-tree-transfer">
      <Cascader options={cascaderOptions} bind:value={cascaderPath} allowClear />
      <TreeTransfer
        dataSource={treeTransferItems}
        bind:targetKeys={treeTargetKeys}
        titles={['Available Scopes', 'Assigned Scopes']}
        showSearch
      />
    </div>
  {:else}
    <div data-story="login-form">
      <LoginPage
        title="SVAdmin Workspace"
        defaultIdentifier="demo@example.com"
        defaultPassword="demo"
        loginHint="Demo credentials prefilled"
        showRememberMe
        modes={['account', 'phone']}
      />
    </div>
  {/if}
</div>
