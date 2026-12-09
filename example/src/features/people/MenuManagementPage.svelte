<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { Badge, Button, ContentPageHeader, ContentPageShell } from '@svadmin/ui';
  import { Input } from '@svadmin/ui/components/ui/input/index.js';
  import { Label } from '@svadmin/ui/components/ui/label/index.js';
  import { Switch } from '@svadmin/ui/components/ui/switch/index.js';
  import * as Sheet from '@svadmin/ui/components/ui/sheet/index.js';
  import { ChevronDown, ChevronRight, ExternalLink, FolderTree, Pencil, Plus, Search, Shield, Trash2 } from '@lucide/svelte';

  interface DemoMenuItem {
    id: string;
    parentId?: string | null;
    title: string;
    path: string;
    component?: string;
    icon?: string;
    permission?: string;
    order?: number;
    visible?: boolean;
    external?: boolean;
    children?: DemoMenuItem[];
  }

  interface FlatMenuNode {
    item: DemoMenuItem;
    depth: number;
    hasChildren: boolean;
  }

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale === 'zh-CN');

  let menus = $state<DemoMenuItem[]>([
    {
      id: 'm-dashboard',
      title: 'Dashboards',
      path: '/',
      component: 'features/dashboard/DashboardPage.svelte',
      icon: 'dashboard',
      permission: 'dashboard:view',
      order: 1,
      visible: true,
      children: [
        { id: 'm-ops', parentId: 'm-dashboard', title: 'Operations Home', path: '/', component: 'features/dashboard/Operations.svelte', icon: 'home', permission: 'dashboard:ops', order: 1, visible: true },
        { id: 'm-workplace', parentId: 'm-dashboard', title: 'Workplace', path: '/templates/workplace', component: 'features/templates/Workplace.svelte', icon: 'layout', permission: 'templates:workplace', order: 2, visible: true },
      ],
    },
    {
      id: 'm-org',
      title: 'Organization & RBAC',
      path: '/users',
      component: 'features/people/UserManagementPage.svelte',
      icon: 'users',
      permission: 'org:manage',
      order: 2,
      visible: true,
      children: [
        { id: 'm-users', parentId: 'm-org', title: 'Users', path: '/users', component: 'features/people/UserManagementPage.svelte', icon: 'user', permission: 'users:list', order: 1, visible: true },
        { id: 'm-roles', parentId: 'm-org', title: 'Roles', path: '/roles', component: 'features/people/UserManagementPage.svelte', icon: 'shield', permission: 'roles:list', order: 2, visible: true },
        { id: 'm-menus', parentId: 'm-org', title: 'Menu Management', path: '/menu_management', component: 'features/people/MenuManagementPage.svelte', icon: 'folder', permission: 'menus:manage', order: 3, visible: true },
      ],
    },
    {
      id: 'm-docs',
      title: 'API Docs Portal',
      path: 'https://docs.svadmin.example',
      icon: 'external-link',
      permission: 'docs:read',
      order: 3,
      visible: false,
      external: true,
    },
  ]);

  let searchQuery = $state('');
  let expandedIds = $state<Set<string>>(new Set(['m-dashboard', 'm-org']));
  let drawerOpen = $state(false);
  let formMode = $state<'create' | 'edit'>('create');
  let editingParentId = $state<string | null>(null);
  let draftError = $state('');
  let draft = $state<DemoMenuItem>({
    id: '',
    title: '',
    path: '',
    component: '',
    icon: 'file',
    permission: '',
    order: 1,
    visible: true,
    external: false,
  });

  function matches(node: DemoMenuItem, q: string): boolean {
    if (!q) return true;
    const hay = `${node.title} ${node.path} ${node.permission ?? ''} ${node.component ?? ''}`.toLowerCase();
    return hay.includes(q) || Boolean(node.children?.some((c) => matches(c, q)));
  }

  const visibleRows = $derived.by<FlatMenuNode[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const rows: FlatMenuNode[] = [];
    const walk = (list: readonly DemoMenuItem[], depth: number): void => {
      for (const node of [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) {
        if (!matches(node, q)) continue;
        const hasChildren = Boolean(node.children?.length);
        rows.push({ item: node, depth, hasChildren });
        if (hasChildren && (q !== '' || expandedIds.has(node.id))) {
          walk(node.children ?? [], depth + 1);
        }
      }
    };
    walk(menus, 0);
    return rows;
  });

  function toggleExpand(id: string): void {
    const next = new Set(expandedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    expandedIds = next;
  }

  function openCreate(parentId: string | null): void {
    formMode = 'create';
    editingParentId = parentId;
    draftError = '';
    draft = {
      id: `m-${Date.now().toString(36)}`,
      parentId,
      title: '',
      path: '',
      component: '',
      icon: 'file',
      permission: '',
      order: menus.length + 1,
      visible: true,
      external: false,
    };
    drawerOpen = true;
  }

  function openEdit(node: DemoMenuItem): void {
    formMode = 'edit';
    editingParentId = node.parentId ?? null;
    draftError = '';
    draft = { ...node };
    drawerOpen = true;
  }

  function updateTree(list: readonly DemoMenuItem[], fn: (node: DemoMenuItem) => DemoMenuItem | null): DemoMenuItem[] {
    const next: DemoMenuItem[] = [];
    for (const item of list) {
      const updated = fn(item);
      if (!updated) continue;
      next.push(updated.children ? { ...updated, children: updateTree(updated.children, fn) } : updated);
    }
    return next;
  }

  function appendChild(list: readonly DemoMenuItem[], parentId: string, child: DemoMenuItem): DemoMenuItem[] {
    return list.map((item) => {
      if (item.id === parentId) {
        return { ...item, children: [...(item.children ?? []), child] };
      }
      return item.children ? { ...item, children: appendChild(item.children, parentId, child) } : item;
    });
  }

  function handleSave(event: SubmitEvent): void {
    event.preventDefault();
    if (!draft.title.trim() || !draft.path.trim()) {
      draftError = isZh ? '请输入菜单名称和路由路径。' : 'Title and route path are required.';
      return;
    }
    const clean: DemoMenuItem = {
      ...draft,
      title: draft.title.trim(),
      path: draft.path.trim(),
      parentId: editingParentId,
    };
    if (formMode === 'edit') {
      menus = updateTree(menus, (node) => (node.id === clean.id ? { ...node, ...clean, ...(node.children !== undefined ? { children: node.children } : {}) } : node));
    } else if (editingParentId) {
      menus = appendChild(menus, editingParentId, clean);
      expandedIds = new Set([...expandedIds, editingParentId]);
    } else {
      menus = [...menus, clean];
    }
    drawerOpen = false;
  }

  function handleToggleVisible(id: string, visible: boolean): void {
    menus = updateTree(menus, (node) => (node.id === id ? { ...node, visible } : node));
  }

  function handleDelete(id: string): void {
    menus = updateTree(menus, (node) => (node.id === id ? null : node));
  }
</script>

<ContentPageShell pageId="menu-management" width="wide">
  <ContentPageHeader
    title={isZh ? '菜单与路由权限管理' : 'Menu & Route Permissions'}
    description={isZh ? '配置系统导航树、路由组件映射、外链和权限标识。' : 'Configure system navigation tree, component mapping, external links, and permission keys.'}
  >
    {#snippet actions()}
      <Button type="button" size="sm" data-menu-add-root onclick={() => openCreate(null)}>
        <Plus class="me-1 h-4 w-4" />
        {isZh ? '新建根菜单' : 'New Root Menu'}
      </Button>
    {/snippet}
  </ContentPageHeader>

  <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
    <div class="relative w-72">
      <Search class="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        bind:value={searchQuery}
        placeholder={isZh ? '搜索菜单名称、路径或权限码…' : 'Search menu title, path, or permission…'}
        class="ps-8 h-8"
      />
    </div>
  </div>

  <div class="overflow-x-auto rounded-md border border-border bg-card" data-svadmin-example-menu-management>
    <table class="w-full min-w-[760px] text-xs">
      <thead class="border-b border-border bg-muted/40 text-muted-foreground">
        <tr>
          <th class="px-4 py-2.5 text-start font-medium">{isZh ? '菜单名称' : 'Menu Title'}</th>
          <th class="px-4 py-2.5 text-start font-medium">{isZh ? '路由路径' : 'Route Path'}</th>
          <th class="px-4 py-2.5 text-start font-medium">{isZh ? '组件 / 类型' : 'Component / Type'}</th>
          <th class="px-4 py-2.5 text-start font-medium">{isZh ? '权限标识' : 'Permission Key'}</th>
          <th class="px-4 py-2.5 text-start font-medium">{isZh ? '可见性' : 'Visible'}</th>
          <th class="px-4 py-2.5 text-end font-medium">{isZh ? '操作' : 'Actions'}</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-border">
        {#each visibleRows as row (row.item.id)}
          {@const node = row.item}
          <tr class="hover:bg-muted/25">
            <td class="px-4 py-2.5">
              <div class="flex items-center gap-1.5" style={`padding-inline-start: ${row.depth * 20}px;`}>
                {#if row.hasChildren}
                  <button type="button" class="inline-flex h-5 w-5 items-center justify-center rounded hover:bg-muted" onclick={() => toggleExpand(node.id)}>
                    {#if expandedIds.has(node.id)}<ChevronDown class="h-3.5 w-3.5" />{:else}<ChevronRight class="h-3.5 w-3.5" />{/if}
                  </button>
                {:else}
                  <span class="inline-block w-5"></span>
                {/if}
                <FolderTree class="h-3.5 w-3.5 text-primary" />
                <span class="font-medium text-foreground">{node.title}</span>
              </div>
            </td>
            <td class="px-4 py-2.5"><code class="rounded bg-muted px-1.5 py-0.5 text-[11px]">{node.path}</code></td>
            <td class="px-4 py-2.5">
              {#if node.external}
                <Badge variant="secondary" class="gap-1"><ExternalLink class="h-3 w-3" /> {isZh ? '外链' : 'External'}</Badge>
              {:else}
                <span class="text-muted-foreground">{node.component || '—'}</span>
              {/if}
            </td>
            <td class="px-4 py-2.5">
              {#if node.permission}
                <Badge variant="outline" class="gap-1 font-mono text-[11px]"><Shield class="h-3 w-3 text-primary" />{node.permission}</Badge>
              {:else}
                —
              {/if}
            </td>
            <td class="px-4 py-2.5">
              <Switch checked={node.visible !== false} size="small" aria-label={`${node.title} visibility`} onCheckedChange={(v: boolean) => handleToggleVisible(node.id, v)} />
            </td>
            <td class="px-4 py-2.5 text-end">
              <div class="inline-flex items-center gap-1">
                <Button type="button" variant="ghost" size="sm" class="h-7 px-2 text-xs" onclick={() => openCreate(node.id)}>{isZh ? '子菜单' : 'Child'}</Button>
                <Button type="button" variant="ghost" size="sm" class="h-7 px-2 text-xs" onclick={() => openEdit(node)}><Pencil class="me-1 h-3 w-3" />{isZh ? '编辑' : 'Edit'}</Button>
                <Button type="button" variant="ghost" size="sm" class="h-7 px-2 text-xs text-destructive" onclick={() => handleDelete(node.id)}><Trash2 class="me-1 h-3 w-3" />{isZh ? '删除' : 'Delete'}</Button>
              </div>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</ContentPageShell>

<Sheet.Root bind:open={drawerOpen} side="right">
  <Sheet.Content class="sm:max-w-md overflow-y-auto">
    <Sheet.Header>
      <Sheet.Title>{formMode === 'create' ? (isZh ? '新增菜单' : 'Add Menu') : (isZh ? '编辑菜单' : 'Edit Menu')}</Sheet.Title>
    </Sheet.Header>
    <form class="mt-4 space-y-4 text-xs" onsubmit={handleSave}>
      {#if draftError}
        <p role="alert" class="rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-destructive">{draftError}</p>
      {/if}
      <div class="space-y-1.5">
        <Label for="ex-menu-title">{isZh ? '菜单名称' : 'Menu Title'}</Label>
        <Input id="ex-menu-title" bind:value={draft.title} />
      </div>
      <div class="space-y-1.5">
        <Label for="ex-menu-path">{isZh ? '路由路径' : 'Route Path'}</Label>
        <Input id="ex-menu-path" bind:value={draft.path} />
      </div>
      <div class="space-y-1.5">
        <Label for="ex-menu-comp">{isZh ? '组件路径' : 'Component'}</Label>
        <Input id="ex-menu-comp" bind:value={draft.component} />
      </div>
      <div class="space-y-1.5">
        <Label for="ex-menu-perm">{isZh ? '权限标识' : 'Permission Key'}</Label>
        <Input id="ex-menu-perm" bind:value={draft.permission} />
      </div>
      <Sheet.Footer class="pt-4">
        <Button type="button" variant="outline" onclick={() => { drawerOpen = false; }}>{isZh ? '取消' : 'Cancel'}</Button>
        <Button type="submit">{isZh ? '保存' : 'Save'}</Button>
      </Sheet.Footer>
    </form>
  </Sheet.Content>
</Sheet.Root>
