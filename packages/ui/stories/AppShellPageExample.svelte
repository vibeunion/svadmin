<script lang="ts">
  import { Bell, Inbox, LayoutDashboard, Search, Settings, UserRound } from '@lucide/svelte';
  import AppShellPage from '../src/components/AppShellPage.svelte';
  import PagePattern from '../src/components/PagePattern.svelte';
  import { Input } from '../src/components/ui/input/index.js';
  import { Button } from '../src/components/ui/button/index.js';

  let {
    width = 'default',
    collapsed = false,
    withSidebarFooter = false,
  }: {
    width?: 'narrow' | 'default' | 'wide' | 'full';
    collapsed?: boolean;
    withSidebarFooter?: boolean;
  } = $props();

  const groups = [
    { label: '工作台', icon: LayoutDashboard, items: ['项目概览', '待办队列'] },
    { label: '业务', icon: Inbox, items: ['委托单', '报告编制', '任务分派'] },
    { label: '设置', icon: Settings, items: ['组织与成员'] },
  ];
  const archives = Array.from({ length: 40 }, (_, index) => ({ id: index + 1, label: `项目归档 ${index + 1}` }));

  let mobileOpen = $state(false);
  let query = $state('');
  const rows = $derived(
    [
      { name: '华东检测中心', owner: '李明', status: '处理中' },
      { name: '材料分析实验室', owner: '王静', status: '待审核' },
      { name: '可靠性联合实验室', owner: '陈浩', status: '已完成' },
    ].filter((row) => row.name.includes(query.trim())),
  );
</script>

{#snippet account()}
  <div class="demo-account flex items-center gap-2 px-2 text-xs" aria-label="李明，审核员" title="李明，审核员">
    <UserRound size={16} aria-hidden="true" />
    {#if !collapsed}
      <div><strong>李明</strong><span class="block text-muted-foreground">审核员</span></div>
    {/if}
  </div>
{/snippet}

<AppShellPage
  {width}
  {collapsed}
  bind:mobileOpen
  label="主导航"
  sidebarFooter={withSidebarFooter ? account : undefined}
>
  {#snippet sidebar()}
    {#each groups as group (group.label)}
      <div class="demo-group grid gap-1">
        <p class="demo-group-label m-0 px-2 text-xs font-semibold text-muted-foreground">{collapsed ? '' : group.label}</p>
        {#each group.items as item (item)}
          <button
            type="button"
            class="demo-nav-item flex h-(--svadmin-control-h,2rem) cursor-pointer items-center gap-2 rounded-md border-0 px-2 text-start text-sm no-underline {item === '委托单' ? 'demo-nav-item--active bg-accent font-semibold text-accent-foreground' : 'bg-transparent text-sidebar-foreground hover:bg-muted'}"
            aria-label={item}
          >
            <group.icon size={16} aria-hidden="true" />
            {#if !collapsed}<span>{item}</span>{/if}
          </button>
        {/each}
      </div>
    {/each}
    {#if withSidebarFooter}
      <div class="demo-group grid gap-1">
        {#each archives as archive (archive.id)}
          <a
            class="demo-nav-item flex h-(--svadmin-control-h,2rem) cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent px-2 text-start text-sm text-sidebar-foreground no-underline hover:bg-muted"
            href={`#/archives/${archive.id}`}
            aria-label={archive.label}
          >
            <Inbox size={16} aria-hidden="true" />
            {#if !collapsed}<span>{archive.label}</span>{/if}
          </a>
        {/each}
      </div>
    {/if}
  {/snippet}

  {#snippet topbar()}
    <div class="demo-search flex w-[min(100%,24rem)] items-center gap-2 text-muted-foreground">
      <Search size={16} aria-hidden="true" />
      <Input bind:value={query} placeholder="搜索委托单、报告、客户" aria-label="搜索" />
    </div>
  {/snippet}

  {#snippet topbarEnd()}
    <Button variant="ghost" size="icon" aria-label="通知"><Bell size={16} /></Button>
  {/snippet}

  {#snippet aside()}
    <PagePattern kind="detail" title="审核轨迹" description="最近的审批与变更记录">
      <ul class="demo-timeline m-0 grid list-none gap-2 p-0 text-sm text-muted-foreground">
        <li>10:24 李明 提交报告初稿</li>
        <li>09:58 王静 补充原始记录</li>
        <li>昨天 陈浩 完成方法确认</li>
      </ul>
    </PagePattern>
  {/snippet}

  {#snippet footer()}
    <span>svadmin AppShellPage</span>
    <span>路由与数据由宿主提供</span>
  {/snippet}

  <PagePattern kind="list" title="委托单" description="审核未完成的委托单并分派任务" eyebrow="业务">
    {#snippet toolbar()}
      <div class="demo-toolbar flex w-full flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{rows.length} 条记录</span>
        <span>当前视图：全部</span>
      </div>
    {/snippet}
    <div class="demo-table grid overflow-hidden rounded-lg border border-border bg-card" role="table" aria-label="委托单列表">
      <div
        class="demo-row demo-row--head grid min-h-(--svadmin-row-h,2.5rem) grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-3 bg-muted px-4 text-xs font-semibold text-muted-foreground"
        role="row"
      >
        <span role="columnheader">客户</span>
        <span role="columnheader">负责人</span>
        <span role="columnheader">状态</span>
      </div>
      {#each rows as row (row.name)}
        <div
          class="demo-row grid min-h-(--svadmin-row-h,2.5rem) grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-3 border-t border-border px-4 text-sm text-foreground"
          role="row"
        >
          <span role="cell">{row.name}</span>
          <span role="cell">{row.owner}</span>
          <span role="cell">{row.status}</span>
        </div>
      {/each}
    </div>
  </PagePattern>
</AppShellPage>
