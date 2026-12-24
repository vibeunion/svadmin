<script lang="ts">
  import { Plus, Save, ArrowLeft, ArrowRight, Check, MoreHorizontal } from '@lucide/svelte';
  import PagePattern, { type PagePatternKind } from '../src/components/PagePattern.svelte';
  import DataState from '../src/components/content/DataState.svelte';
  import FilterToolbar from '../src/components/content/FilterToolbar.svelte';
  import StatusTabs, { type StatusTabItem } from '../src/components/content/StatusTabs.svelte';
  import StatusBadge from '../src/components/content/StatusBadge.svelte';
  import BatchActionBar from '../src/components/BatchActionBar.svelte';
  import { Button } from '../src/components/ui/button/index.js';
  import * as DropdownMenu from '../src/components/ui/dropdown-menu/index.js';
  import { Input } from '../src/components/ui/input/index.js';
  import SettingsGroup from '../src/components/content/SettingsGroup.svelte';
  import SettingsFieldRow from '../src/components/content/SettingsFieldRow.svelte';

  let { kind = 'list', viewState = 'ready' }: {
    kind?: PagePatternKind;
    viewState?: 'ready' | 'empty' | 'loading' | 'error' | 'forbidden';
  } = $props();
  const id = $props.id();
  let query = $state('');
  let selected = $state(0);
  let name = $state('华东检测中心');
  let savedName = $state('华东检测中心');
  let savedOnce = $state(false);
  let recovered = $state(false);
  let page = $state(0);
  let mode = $state<'list' | 'create'>('list');
  let statusFilter = $state('all');
  let selectedNames = $state<string[]>([]);
  const initialRow = { name: '华东检测中心', owner: '李明', status: '处理中', count: 12 };
  let rows = $state([
    { name: '华东检测中心', owner: '李明', status: '处理中', count: 12 },
    { name: '新能源汽车高压电气安全与环境可靠性联合实验室', owner: '王静', status: '待审核', count: 8 },
    { name: '材料分析实验室', owner: '陈浩', status: '已完成', count: 6 },
  ]);
  const filtered = $derived(rows.filter(row =>
    row.name.includes(query.trim()) && (statusFilter === 'all' || row.status === statusFilter)
  ));
  const visible = $derived(filtered.slice(page * 2, page * 2 + 2));
  const selectedRows = $derived(rows.filter(row => selectedNames.includes(row.name)));
  const statusTabs = $derived<StatusTabItem[]>([
    { key: 'all', label: '全部', count: rows.length },
    { key: '处理中', label: '处理中', count: rows.filter(row => row.status === '处理中').length, tone: 'info' },
    { key: '待审核', label: '待审核', count: rows.filter(row => row.status === '待审核').length, tone: 'warning' },
    { key: '已完成', label: '已完成', count: rows.filter(row => row.status === '已完成').length, tone: 'success' },
  ]);
  const titles = { list: '客户项目', form: '编辑客户', detail: '客户详情', workspace: '项目处理', dashboard: '项目概览' };
  const activeState = $derived(recovered ? 'ready' : viewState);
  const active = $derived(rows[selected] ?? initialRow);
  function resetSearch(value: string) { query = value; page = 0; }
  function selectStatus(value: string) {
    statusFilter = value;
    page = 0;
    selectedNames = [];
  }
  function toggleSelected(name: string) {
    selectedNames = selectedNames.includes(name)
      ? selectedNames.filter(item => item !== name)
      : [...selectedNames, name];
  }
  function completeSelected() {
    const selected = new Set(selectedNames);
    rows = rows.map(row => selected.has(row.name) ? { ...row, status: '已完成' } : row);
    selectedNames = [];
  }
  function save() {
    const value = name.trim();
    if (!value) return;
    if (mode === 'create') {
      if (rows.some(row => row.name === value)) return;
      rows = [...rows, { name: value, owner: '未分配', status: '待审核', count: 0 }];
      mode = 'list';
      resetSearch(value);
    }
    savedName = value;
    name = value;
    savedOnce = true;
  }
</script>

<div class="example box-border min-h-screen bg-background p-6 text-sm text-foreground max-sm:p-4">
  <PagePattern {kind} title={titles[kind]}>
    {#snippet actions()}
      {#if kind === 'list' && activeState === 'ready'}
        <Button onclick={() => { mode = mode === 'list' ? 'create' : 'list'; name = mode === 'create' ? '' : savedName; savedOnce = false; }}>{#if mode === 'list'}<Plus size={16} />新建项目{:else}<ArrowLeft size={16} />返回列表{/if}</Button>
      {/if}
    {/snippet}
    {#snippet toolbar()}
      {#if kind === 'list' && activeState === 'ready' && mode === 'list'}
        <div class="list-tools grid gap-3">
          <StatusTabs items={statusTabs} value={statusFilter} onchange={selectStatus} />
          <FilterToolbar bind:query={() => query, resetSearch} placeholder="搜索客户项目" clearLabel="清除搜索" />
        </div>
      {/if}
    {/snippet}
    {#snippet metrics()}
      {#if kind === 'dashboard' && activeState === 'ready'}
        {#each rows as row (row.name)}
          <div class="metric grid min-w-0 gap-2 border-b border-border py-4"><span class="text-muted-foreground">{row.status}</span><strong class="text-[28px]">{row.count}</strong></div>
        {/each}
      {/if}
    {/snippet}

    {#if activeState !== 'ready'}
      <DataState state={activeState} {...(activeState === 'empty' ? { title: '还没有项目', description: '当前没有可查看的项目。' } : {})}
        {...(activeState === 'error' ? { retry: () => { recovered = true; } } : {})} />
    {:else if kind === 'form' || mode === 'create'}
      <SettingsGroup title={mode === 'create' ? '项目信息' : '基本信息'}>
        <SettingsFieldRow label="客户名称" controlId={`${id}-name`}>
          {#snippet control()}<Input id={`${id}-name`} value={name} oninput={event => { name = event.currentTarget.value; }} />{/snippet}
        </SettingsFieldRow>
      </SettingsGroup>
      <div class="commands flex flex-wrap items-center justify-end gap-2">
        <span class="me-auto" role="status">{name !== savedName ? '有未保存的修改' : savedOnce ? '已保存至本次演示' : ''}</span>
        <Button disabled={!name.trim() || (mode === 'create' ? rows.some(row => row.name === name.trim()) : name === savedName)} onclick={save}><Save size={16} />保存</Button>
      </div>
    {:else if kind === 'detail'}
      <dl class="m-0 grid grid-cols-[minmax(80px,1fr)_minmax(0,3fr)] gap-4"><dt class="text-muted-foreground">客户名称</dt><dd class="m-0 [overflow-wrap:anywhere]">{active.name}</dd><dt class="text-muted-foreground">负责人</dt><dd class="m-0 [overflow-wrap:anywhere]">{active.owner}</dd><dt class="text-muted-foreground">状态</dt><dd class="m-0 [overflow-wrap:anywhere]">{active.status}</dd></dl>
    {:else if kind === 'workspace'}
      <div class="workarea grid grid-cols-[minmax(200px,1fr)_minmax(0,3fr)] gap-6 max-sm:grid-cols-1">
        <nav aria-label="项目选择" class="grid content-start border-e border-border pe-4 max-sm:border-e-0 max-sm:border-b max-sm:pe-0">
          {#each rows as row, index (row.name)}
            <button
              class="cursor-pointer border-0 p-3 text-start font-[inherit] text-foreground [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring {selected === index ? 'chosen bg-muted' : 'bg-transparent'}"
              aria-pressed={selected === index}
              onclick={() => { selected = index; }}
            >
              {row.name}<small class="mt-2 block text-muted-foreground">{row.status}</small>
            </button>
          {/each}
        </nav>
        <section aria-label="项目详情" class="min-w-0">
          <h2 class="m-0 mb-6 text-lg leading-normal [overflow-wrap:anywhere]">{active.name}</h2>
          <dl class="m-0 grid grid-cols-[minmax(80px,1fr)_minmax(0,3fr)] gap-4"><dt class="text-muted-foreground">负责人</dt><dd class="m-0 [overflow-wrap:anywhere]">{active.owner}</dd><dt class="text-muted-foreground">状态</dt><dd class="m-0 [overflow-wrap:anywhere]">{active.status}</dd></dl>
        </section>
      </div>
    {:else}
      {#if kind === 'list' && selectedRows.length > 0}
        <BatchActionBar
          selectedCount={selectedRows.length}
          totalCount={filtered.length}
          selectedLabel={'已选择 {count} 条记录'}
          clearLabel="清除选择"
          onclear={() => selectedNames = []}
        >
          {#snippet actions()}
            <Button size="sm" onclick={completeSelected}><Check size={16} />标记完成</Button>
          {/snippet}
        </BatchActionBar>
      {/if}
      {#if filtered.length === 0}
        <DataState state="empty" title="没有匹配的项目" description="请调整搜索条件。">
          {#snippet action()}<Button variant="outline" onclick={() => resetSearch('')}>清除筛选</Button>{/snippet}
        </DataState>
      {:else}
        <div class="table-scroll min-w-0 overflow-x-auto">
          <table class="w-full table-fixed border-collapse"><thead><tr>
            {#if kind === 'list'}<th scope="col" class="select-column w-10 border-b border-border bg-muted px-2 py-3 text-start font-medium"><span class="sr-only">选择</span></th>{/if}
            <th scope="col" class="border-b border-border bg-muted p-3 text-start font-medium first:w-[55%] [overflow-wrap:anywhere]">客户项目</th><th scope="col" class="border-b border-border bg-muted p-3 text-start font-medium [overflow-wrap:anywhere]">负责人</th><th scope="col" class="border-b border-border bg-muted p-3 text-start font-medium [overflow-wrap:anywhere]">状态</th>
            {#if kind === 'list'}<th scope="col" class="action-column w-[52px] border-b border-border bg-muted px-1 py-3 text-end font-medium"><span class="sr-only">操作</span></th>{/if}
          </tr></thead>
            <tbody>{#each kind === 'dashboard' ? rows : visible as row (row.name)}<tr>
              {#if kind === 'list'}
                <td class="select-column w-10 border-b border-border px-2 py-3">
                  <input type="checkbox" class="size-4 accent-primary" aria-label={`选择记录 ${row.name}`} checked={selectedNames.includes(row.name)} onchange={() => toggleSelected(row.name)} />
                </td>
              {/if}
              <td class="border-b border-border p-3 text-start [overflow-wrap:anywhere]">{row.name}</td>
              <td class="border-b border-border p-3 text-start [overflow-wrap:anywhere]">{row.owner}</td>
              <td class="border-b border-border p-3 text-start [overflow-wrap:anywhere]"><StatusBadge status={row.status === '已完成' ? 'success' : row.status === '待审核' ? 'warning' : 'info'} label={row.status} /></td>
              {#if kind === 'list'}
                <td class="action-column w-[52px] border-b border-border px-1 py-3 text-end">
                  <DropdownMenu.Root>
                    <DropdownMenu.Trigger>
                      {#snippet child({ props })}
                        <Button {...props} variant="ghost" size="icon" aria-label={`打开 ${row.name} 操作`}><MoreHorizontal size={16} /></Button>
                      {/snippet}
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Content>
                      <DropdownMenu.Item onclick={() => toggleSelected(row.name)}>选择记录</DropdownMenu.Item>
                      <DropdownMenu.Item onclick={() => { selected = rows.findIndex(item => item.name === row.name); }}>查看详情</DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu.Root>
                </td>
              {/if}
            </tr>{/each}</tbody>
          </table>
        </div>
        {#if kind === 'list'}<div class="commands flex flex-wrap items-center justify-end gap-2"><span class="me-auto">共 {filtered.length} 项</span>
          <Button variant="outline" size="icon" title="上一页" aria-label="上一页" disabled={page === 0} onclick={() => { page -= 1; }}><ArrowLeft size={16} /></Button>
          <Button variant="outline" size="icon" title="下一页" aria-label="下一页" disabled={(page + 1) * 2 >= filtered.length} onclick={() => { page += 1; }}><ArrowRight size={16} /></Button>
        </div>{/if}
      {/if}
    {/if}
  </PagePattern>
</div>
