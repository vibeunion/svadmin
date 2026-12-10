<script lang="ts">
  import {
    Badge,
    Button,
    Cascader,
    COMPONENT_TOKEN_REGISTRY,
    DatePicker,
    EditableTable,
    FileUpload,
    Input,
    Modal,
    ProCard,
    QueryFilter,
    RichSelect,
    SegmentedControl,
    Sheet,
    StatusBadge,
    Tabs,
    Tree,
    type ComponentTokenGroup,
  } from '@svadmin/ui';

  export type CoreShowcaseKind =
    | 'auto-table'
    | 'pro-form'
    | 'query-filter'
    | 'modal-drawer'
    | 'tabs'
    | 'tree'
    | 'date-picker'
    | 'select-cascader'
    | 'file-upload'
    | 'pro-card';

  interface Props {
    kind: CoreShowcaseKind;
    locale?: 'en' | 'zh-CN';
  }

  let { kind, locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  const TOKEN_GROUP_MAP: Record<CoreShowcaseKind, ComponentTokenGroup[]> = {
    'auto-table': ['Table', 'Pagination'],
    'pro-form': ['Form', 'Input', 'Button'],
    'query-filter': ['Form', 'Input', 'Select', 'Button'],
    'modal-drawer': ['Modal', 'Drawer', 'Button'],
    tabs: ['Tabs'],
    tree: ['Menu'],
    'date-picker': ['Input'],
    'select-cascader': ['Select', 'Input'],
    'file-upload': ['Card', 'Button'],
    'pro-card': ['Card', 'Tabs'],
  };

  const matchedTokens = $derived(
    COMPONENT_TOKEN_REGISTRY.filter((tok) => TOKEN_GROUP_MAP[kind].includes(tok.component)),
  );

  // Interactive demo states
  let tableRows = $state<Record<string, unknown>[]>([
    { id: 1, name: 'Gateway API', owner: 'Alice', status: 'active' },
    { id: 2, name: 'Billing Worker', owner: 'Bob', status: 'pending' },
    { id: 3, name: 'Audit Stream', owner: 'Carol', status: 'active' },
  ]);
  let formName = $state('SVAdmin Workspace');
  let formEmail = $state('ops@example.com');
  let formRole = $state('admin');
  let formSubmitted = $state('');

  let qKeyword = $state('');
  let qRegion = $state('all');
  let qActionsLayout = $state<'vertical-split' | 'inline'>('vertical-split');
  let qLog = $state('');

  let modalOpen = $state(false);
  let drawerOpen = $state(false);

  let activeTab = $state('overview');
  let treeSearch = $state('');
  let treeRef = $state<{ scrollTo?: (key: string) => Promise<boolean> } | undefined>(undefined);
  const treeNodes = [
    {
      id: 'org',
      label: 'Platform Group',
      children: [
        { id: 'eng', label: 'Engineering', children: [{ id: 'fe', label: 'Frontend Systems' }, { id: 'be', label: 'Core Services' }] },
        { id: 'ops', label: 'Operations', children: [{ id: 'sre', label: 'SRE Reliability' }, { id: 'sec', label: 'Security & Audit' }] },
      ],
    },
  ];

  let pickedDate = $state('2026-12-10');
  let selectedChannel = $state<string | number | undefined>('web');
  let cascaderVal = $state<(string | number)[] | undefined>(['cn', 'sh']);
  const cascaderOptions = [
    { value: 'cn', label: 'China', children: [{ value: 'sh', label: 'Shanghai' }, { value: 'bj', label: 'Beijing' }] },
    { value: 'us', label: 'United States', children: [{ value: 'sf', label: 'San Francisco' }, { value: 'ny', label: 'New York' }] },
  ];

  let cardCollapsed = $state(false);
  let cardTab = $state('metrics');
</script>

<div class="not-content svadmin-doc-showcase space-y-5 rounded-md border border-border bg-card p-5 text-foreground">
  {#if kind === 'auto-table'}
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <span class="text-sm font-medium">{isZh ? '单元格键盘编辑（点击单元格，支持 Tab / Shift+Tab / Enter / Esc）' : 'Spreadsheet Cell Editing (Click a cell; Tab / Shift+Tab / Enter / Esc)'}</span>
        <StatusBadge status="info" label="editableMode=cell" />
      </div>
      <EditableTable
        editableMode="cell"
        cellTrigger="click"
        allowAdd={true}
        allowDelete={false}
        bind:data={tableRows}
        columns={[
          { key: 'name', label: isZh ? '服务名称' : 'Service', type: 'text' },
          { key: 'owner', label: isZh ? '负责人' : 'Owner', type: 'text' },
          { key: 'status', label: isZh ? '状态' : 'Status', type: 'select', options: [{ label: 'Active', value: 'active' }, { label: 'Pending', value: 'pending' }] },
        ]}
      />
    </div>
  {:else if kind === 'pro-form'}
    <form
      class="grid gap-4 sm:grid-cols-2"
      onsubmit={(e) => {
        e.preventDefault();
        formSubmitted = `${formName} (${formRole}) · ${formEmail}`;
      }}
    >
      <label class="space-y-1.5 text-sm">
        <span class="text-muted-foreground">{isZh ? '空间名称' : 'Workspace Name'}</span>
        <Input bind:value={formName} allowClear showWordLimit maxLength={40} />
      </label>
      <label class="space-y-1.5 text-sm">
        <span class="text-muted-foreground">{isZh ? '联系邮箱' : 'Contact Email'}</span>
        <Input type="email" bind:value={formEmail} allowClear />
      </label>
      <label class="space-y-1.5 text-sm sm:col-span-2">
        <span class="text-muted-foreground">{isZh ? '默认角色' : 'Default Role'}</span>
        <select bind:value={formRole} class="svadmin-select w-full">
          <option value="admin">Admin</option>
          <option value="editor">Editor</option>
          <option value="viewer">Viewer</option>
        </select>
      </label>
      <div class="flex items-center gap-2 sm:col-span-2">
        <Button type="submit" size="sm">{isZh ? '提交保存' : 'Save Changes'}</Button>
        <Button type="button" variant="outline" size="sm" onclick={() => { formSubmitted = ''; }}>{isZh ? '重置提示' : 'Clear'}</Button>
        {#if formSubmitted}<Badge variant="secondary">{formSubmitted}</Badge>{/if}
      </div>
    </form>
  {:else if kind === 'query-filter'}
    <div class="space-y-3">
      <div class="flex items-center gap-3">
        <span class="text-xs text-muted-foreground">{isZh ? '操作区排版' : 'Actions layout'}</span>
        <SegmentedControl
          bind:value={qActionsLayout}
          options={[
            { value: 'vertical-split', label: isZh ? '右侧竖排分割线' : 'Vertical Split' },
            { value: 'inline', label: isZh ? '同行内联' : 'Inline' },
          ]}
        />
      </div>
      <QueryFilter
        cols={3}
        actionsLayout={qActionsLayout}
        onsubmit={() => { qLog = `keyword="${qKeyword || '*'}", region="${qRegion}"`; }}
        onreset={() => { qKeyword = ''; qRegion = 'all'; qLog = ''; }}
      >
        <Input bind:value={qKeyword} placeholder={isZh ? '输入关键词…' : 'Search keyword...'} />
        <select bind:value={qRegion} class="svadmin-select w-full">
          <option value="all">{isZh ? '全部区域' : 'All regions'}</option>
          <option value="us-east">us-east</option>
          <option value="eu-west">eu-west</option>
          <option value="ap-south">ap-south</option>
        </select>
      </QueryFilter>
      {#if qLog}<p class="text-xs text-muted-foreground">{qLog}</p>{/if}
    </div>
  {:else if kind === 'modal-drawer'}
    <div class="flex flex-wrap items-center gap-3">
      <Button size="sm" onclick={() => { modalOpen = true; }}>{isZh ? '打开可拖拽弹窗' : 'Open Draggable Modal'}</Button>
      <Button variant="outline" size="sm" onclick={() => { drawerOpen = true; }}>{isZh ? '打开右侧抽屉' : 'Open Drawer Sheet'}</Button>
      <Modal bind:open={modalOpen} title={isZh ? '可拖拽与全屏弹窗' : 'Draggable & Fullscreen Modal'} draggable fullscreen>
        <p class="text-sm text-muted-foreground">{isZh ? '拖动标题栏可移动位置，支持 ESC 关闭与焦点锁定。' : 'Drag the header to reposition; supports Esc dismiss and focus trapping.'}</p>
      </Modal>
      <Sheet.Root bind:open={drawerOpen}>
        <Sheet.Content>
          <Sheet.Header>
            <Sheet.Title>{isZh ? '详情抽屉' : 'Detail Drawer'}</Sheet.Title>
            <Sheet.Description>{isZh ? '适合侧滑查看与快速编辑记录。' : 'Ideal for slide-over inspection and quick record edits.'}</Sheet.Description>
          </Sheet.Header>
        </Sheet.Content>
      </Sheet.Root>
    </div>
  {:else if kind === 'tabs'}
    <Tabs.Root bind:value={activeTab}>
      <Tabs.List>
        <Tabs.Trigger value="overview">{isZh ? '概览' : 'Overview'}</Tabs.Trigger>
        <Tabs.Trigger value="security">{isZh ? '权限与安全' : 'Security'}</Tabs.Trigger>
        <Tabs.Trigger value="audit">{isZh ? '审计日志' : 'Audit Log'}</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="overview" class="pt-3 text-sm text-muted-foreground">{isZh ? '滑动底部蓝色指示条自动追踪激活标签。' : 'Sliding primary underline smoothly tracks the active tab.'}</Tabs.Content>
      <Tabs.Content value="security" class="pt-3 text-sm text-muted-foreground">{isZh ? '基于 RBAC 策略动态控制字段与按钮可见性。' : 'RBAC policies govern field and action visibility dynamically.'}</Tabs.Content>
      <Tabs.Content value="audit" class="pt-3 text-sm text-muted-foreground">{isZh ? '记录所有敏感配置与状态变更事件。' : 'Captures all sensitive configuration and workflow mutations.'}</Tabs.Content>
    </Tabs.Root>
  {:else if kind === 'tree'}
    <div class="space-y-3">
      <div class="flex flex-wrap items-center gap-2">
        <Input bind:value={treeSearch} placeholder={isZh ? '搜索节点…' : 'Filter tree nodes...'} class="max-w-xs" />
        <Button variant="outline" size="sm" onclick={() => void treeRef?.scrollTo?.('sec')}>
          {isZh ? '定位到 Security & Audit' : 'Scroll to Security & Audit'}
        </Button>
      </div>
      <Tree bind:this={treeRef} nodes={treeNodes} checkable showLine searchValue={treeSearch} />
    </div>
  {:else if kind === 'date-picker'}
    <div class="flex flex-wrap items-center gap-4">
      <div class="w-60">
        <DatePicker bind:value={pickedDate} />
      </div>
      <Badge variant="secondary">{pickedDate || '-'}</Badge>
    </div>
  {:else if kind === 'select-cascader'}
    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-1.5">
        <span class="text-xs text-muted-foreground">RichSelect</span>
        <RichSelect
          bind:value={selectedChannel}
          searchable
          options={[
            { value: 'web', label: 'Web Console' },
            { value: 'api', label: 'REST API' },
            { value: 'mobile', label: 'Mobile SDK' },
          ]}
        />
      </div>
      <div class="space-y-1.5">
        <span class="text-xs text-muted-foreground">Cascader (virtual-ready)</span>
        <Cascader bind:value={cascaderVal} options={cascaderOptions} showSearch />
      </div>
    </div>
  {:else if kind === 'file-upload'}
    <FileUpload listType="picture-circle" multiple accept="image/*" />
  {:else if kind === 'pro-card'}
    <ProCard
      title={isZh ? '可折叠与多页签 ProCard' : 'Collapsible & Tabbed ProCard'}
      subTitle={isZh ? '内置分栏、折叠与页签容器' : 'Built-in split, collapse, and tab layout'}
      collapsible
      bind:collapsed={cardCollapsed}
      headerBordered
      tabs={[
        { key: 'metrics', label: isZh ? '核心指标' : 'Metrics' },
        { key: 'config', label: isZh ? '配置项' : 'Settings' },
      ]}
      activeTabKey={cardTab}
      ontabchange={(k) => { cardTab = k; }}
    >
      <p class="text-sm text-muted-foreground">
        {cardTab === 'metrics'
          ? (isZh ? '当前激活：核心指标面板。点击右上角箭头可折叠。' : 'Active pane: Metrics. Click the header chevron to collapse.')
          : (isZh ? '当前激活：配置项面板。支持 split="vertical" 左右分栏。' : 'Active pane: Settings. Supports split="vertical" side-by-side panels.')}
      </p>
    </ProCard>
  {/if}

  {#if matchedTokens.length > 0}
    <details class="border-t border-border pt-3">
      <summary class="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground">
        {isZh ? `查看关联 Component Tokens（${matchedTokens.length} 项）` : `Inspect Related Component Tokens (${matchedTokens.length})`}
      </summary>
      <div class="mt-2 overflow-x-auto">
        <table class="w-full text-xs">
          <thead>
            <tr class="border-b border-border text-start text-muted-foreground">
              <th class="py-1.5 pe-3 font-medium">Component</th>
              <th class="py-1.5 pe-3 font-medium">CSS Variable</th>
              <th class="py-1.5 pe-3 font-medium">Default</th>
              <th class="py-1.5 font-medium">{isZh ? '说明' : 'Description'}</th>
            </tr>
          </thead>
          <tbody>
            {#each matchedTokens as tok (tok.cssVar)}
              <tr class="border-b border-border/50">
                <td class="py-1.5 pe-3 font-medium">{tok.component}.{tok.token}</td>
                <td class="py-1.5 pe-3 font-mono">{tok.cssVar}</td>
                <td class="py-1.5 pe-3 font-mono text-muted-foreground">{tok.fallback}</td>
                <td class="py-1.5 text-muted-foreground">{isZh ? tok.descriptionZh : tok.description}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </details>
  {/if}
</div>
