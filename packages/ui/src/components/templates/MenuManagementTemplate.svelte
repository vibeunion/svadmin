<script module lang="ts">
  export interface MenuManagementItem {
    id: string;
    parentId?: string | null | undefined;
    title: string;
    name?: string | undefined;
    path: string;
    component?: string | undefined;
    icon?: string | undefined;
    permission?: string | undefined;
    order?: number | undefined;
    visible?: boolean | undefined;
    external?: boolean | undefined;
    keepAlive?: boolean | undefined;
    children?: MenuManagementItem[] | undefined;
  }

  export interface MenuManagementSaveMeta {
    mode: 'create' | 'edit';
    parentId?: string | null | undefined;
  }
</script>

<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    ChevronDown,
    ChevronRight,
    ExternalLink,
    FolderTree,
    Pencil,
    Plus,
    Search,
    Shield,
    Trash2,
  } from '@lucide/svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import { Badge } from '../ui/badge/index.js';
  import { Button } from '../ui/button/index.js';
  import { Input } from '../ui/input/index.js';
  import { Label } from '../ui/label/index.js';
  import { Switch } from '../ui/switch/index.js';
  import * as Sheet from '../ui/sheet/index.js';

  interface FlatMenuNode {
    item: MenuManagementItem;
    depth: number;
    hasChildren: boolean;
  }

  interface Props {
    title?: string | undefined;
    description?: string | undefined;
    items?: MenuManagementItem[] | undefined;
    actions?: Snippet | undefined;
    onSave?: ((item: MenuManagementItem, meta: MenuManagementSaveMeta) => void | Promise<void>) | undefined;
    onDelete?: ((item: MenuManagementItem) => void | Promise<void>) | undefined;
    onToggleVisible?: ((item: MenuManagementItem, visible: boolean) => void | Promise<void>) | undefined;
    pageId?: string | undefined;
    width?: 'narrow' | 'default' | 'wide' | undefined;
  }

  let {
    title,
    description,
    items = $bindable<MenuManagementItem[]>([]),
    actions,
    onSave,
    onDelete,
    onToggleVisible,
    pageId = 'menu-management',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const resolvedTitle = $derived(title ?? (isZh ? '菜单与权限管理' : 'Menu & Route Permissions'));
  const resolvedDescription = $derived(
    description ?? (isZh ? '管理树形菜单路由、组件映射、外链状态与 RBAC 权限标识。' : 'Manage hierarchical route trees, components, external links, and RBAC permission keys.'),
  );

  let searchQuery = $state('');
  let visibilityFilter = $state<'all' | 'visible' | 'hidden'>('all');
  let expandedIds = $state<Set<string>>(new Set(untrack(() => collectParentIds(items))));
  let drawerOpen = $state(false);
  let formMode = $state<'create' | 'edit'>('create');
  let editingParentId = $state<string | null>(null);
  let draftError = $state('');
  let draft = $state<MenuManagementItem>({
    id: '',
    title: '',
    name: '',
    path: '',
    component: '',
    icon: 'folder',
    permission: '',
    order: 1,
    visible: true,
    external: false,
    keepAlive: true,
  });

  function collectParentIds(nodes: readonly MenuManagementItem[]): string[] {
    const ids: string[] = [];
    for (const node of nodes) {
      if (node.children?.length) {
        ids.push(node.id, ...collectParentIds(node.children));
      }
    }
    return ids;
  }

  function matchesFilter(node: MenuManagementItem, q: string): boolean {
    const visOk = visibilityFilter === 'all'
      || (visibilityFilter === 'visible' ? node.visible !== false : node.visible === false);
    const hay = `${node.title} ${node.name ?? ''} ${node.path} ${node.component ?? ''} ${node.permission ?? ''}`.toLowerCase();
    const qOk = !q || hay.includes(q);
    if (visOk && qOk) return true;
    return Boolean(node.children?.some((child) => matchesFilter(child, q)));
  }

  const visibleRows = $derived.by<FlatMenuNode[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const out: FlatMenuNode[] = [];
    const walk = (nodes: readonly MenuManagementItem[], depth: number): void => {
      const sorted = [...nodes].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      for (const node of sorted) {
        if (!matchesFilter(node, q)) continue;
        const hasChildren = Boolean(node.children?.length);
        out.push({ item: node, depth, hasChildren });
        if (hasChildren && (q !== '' || expandedIds.has(node.id))) {
          walk(node.children ?? [], depth + 1);
        }
      }
    };
    walk(items, 0);
    return out;
  });

  function toggleExpand(id: string): void {
    const next = new Set(expandedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    expandedIds = next;
  }

  function expandAll(): void {
    expandedIds = new Set(collectParentIds(items));
  }

  function collapseAll(): void {
    expandedIds = new Set();
  }

  function openCreateDrawer(parentId: string | null = null): void {
    formMode = 'create';
    editingParentId = parentId;
    draftError = '';
    draft = {
      id: `menu-${Date.now().toString(36)}`,
      parentId,
      title: '',
      name: '',
      path: parentId ? '' : '/',
      component: '',
      icon: 'file',
      permission: '',
      order: items.length + 1,
      visible: true,
      external: false,
      keepAlive: true,
    };
    drawerOpen = true;
  }

  function openEditDrawer(node: MenuManagementItem): void {
    formMode = 'edit';
    editingParentId = node.parentId ?? null;
    draftError = '';
    draft = {
      ...node,
      name: node.name ?? '',
      component: node.component ?? '',
      icon: node.icon ?? 'file',
      permission: node.permission ?? '',
      order: node.order ?? 1,
      visible: node.visible !== false,
      external: Boolean(node.external),
      keepAlive: node.keepAlive !== false,
    };
    drawerOpen = true;
  }

  function upsertTree(nodes: readonly MenuManagementItem[], nextItem: MenuManagementItem, parentId: string | null): MenuManagementItem[] {
    if (formMode === 'edit') {
      return nodes.map((n) => {
        if (n.id === nextItem.id) return { ...n, ...nextItem, children: n.children };
        if (n.children?.length) return { ...n, children: upsertTree(n.children, nextItem, parentId) };
        return n;
      });
    }
    if (!parentId) return [...nodes, nextItem];
    return nodes.map((n) => {
      if (n.id === parentId) {
        return { ...n, children: [...(n.children ?? []), { ...nextItem, parentId }] };
      }
      if (n.children?.length) return { ...n, children: upsertTree(n.children, nextItem, parentId) };
      return n;
    });
  }

  function updateVisibilityInTree(nodes: readonly MenuManagementItem[], id: string, visible: boolean): MenuManagementItem[] {
    return nodes.map((n) => {
      if (n.id === id) return { ...n, visible };
      if (n.children?.length) return { ...n, children: updateVisibilityInTree(n.children, id, visible) };
      return n;
    });
  }

  function removeFromTree(nodes: readonly MenuManagementItem[], id: string): MenuManagementItem[] {
    return nodes
      .filter((n) => n.id !== id)
      .map((n) => (n.children?.length ? { ...n, children: removeFromTree(n.children, id) } : n));
  }

  async function handleSave(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!draft.title.trim() || !draft.path.trim()) {
      draftError = isZh ? '请填写菜单名称和路由路径。' : 'Menu title and route path are required.';
      return;
    }
    const clean: MenuManagementItem = {
      ...draft,
      title: draft.title.trim(),
      path: draft.path.trim(),
      name: draft.name?.trim() || undefined,
      component: draft.component?.trim() || undefined,
      permission: draft.permission?.trim() || undefined,
      parentId: editingParentId,
    };
    items = upsertTree(items, clean, editingParentId);
    if (editingParentId) expandedIds = new Set([...expandedIds, editingParentId]);
    await onSave?.(clean, { mode: formMode, parentId: editingParentId });
    drawerOpen = false;
  }

  async function handleToggleVisible(node: MenuManagementItem, nextVisible: boolean): Promise<void> {
    items = updateVisibilityInTree(items, node.id, nextVisible);
    await onToggleVisible?.(node, nextVisible);
  }

  async function handleDelete(node: MenuManagementItem): Promise<void> {
    items = removeFromTree(items, node.id);
    await onDelete?.(node);
  }
</script>

{#snippet defaultActions()}
  {#if actions}
    {@render actions()}
  {:else}
    <Button type="button" size="sm" data-menu-add-root onclick={() => openCreateDrawer(null)}>
      <Plus class="me-1 h-4 w-4" aria-hidden="true" />
      {isZh ? '新建根菜单' : 'New Root Menu'}
    </Button>
  {/if}
{/snippet}

{#snippet toolbar()}
  <div class="flex flex-1 flex-wrap items-center justify-between gap-3">
    <div class="flex flex-wrap items-center gap-2">
      <div class="relative w-64">
        <Search class="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          bind:value={searchQuery}
          placeholder={isZh ? '搜索菜单名称、路径或权限码…' : 'Search menu title, path, or permission…'}
          class="ps-8 h-8"
          aria-label={isZh ? '搜索菜单' : 'Search menus'}
        />
      </div>
      <div class="inline-flex items-center rounded-md border border-border bg-muted/40 p-0.5 text-xs">
        {#each [
          { key: 'all', label: isZh ? '全部' : 'All' },
          { key: 'visible', label: isZh ? '显示' : 'Visible' },
          { key: 'hidden', label: isZh ? '隐藏' : 'Hidden' },
        ] as opt (opt.key)}
          <button
            type="button"
            class="rounded px-2.5 py-1 transition-colors {visibilityFilter === opt.key ? 'bg-background text-foreground shadow-xs font-medium' : 'text-muted-foreground hover:text-foreground'}"
            onclick={() => { visibilityFilter = opt.key as 'all' | 'visible' | 'hidden'; }}
          >
            {opt.label}
          </button>
        {/each}
      </div>
    </div>
    <div class="flex items-center gap-2">
      <Button type="button" variant="outline" size="sm" onclick={expandAll}>
        {isZh ? '展开全部' : 'Expand All'}
      </Button>
      <Button type="button" variant="outline" size="sm" onclick={collapseAll}>
        {isZh ? '折叠全部' : 'Collapse All'}
      </Button>
    </div>
  </div>
{/snippet}

{#snippet primaryContent()}
  <div class="overflow-x-auto rounded-md border border-border bg-card" data-svadmin-component="MenuManagementTemplate">
    <table class="w-full min-w-[780px] text-xs" aria-label={resolvedTitle}>
      <thead class="border-b border-border bg-muted/40 text-muted-foreground">
        <tr>
          <th class="px-4 py-2.5 text-start font-medium">{isZh ? '菜单名称' : 'Menu Title'}</th>
          <th class="px-4 py-2.5 text-start font-medium">{isZh ? '路由路径' : 'Route Path'}</th>
          <th class="px-4 py-2.5 text-start font-medium">{isZh ? '组件 / 类型' : 'Component / Type'}</th>
          <th class="px-4 py-2.5 text-start font-medium">{isZh ? '权限标识' : 'Permission Key'}</th>
          <th class="px-4 py-2.5 text-start font-medium">{isZh ? '排序' : 'Order'}</th>
          <th class="px-4 py-2.5 text-start font-medium">{isZh ? '可见性' : 'Visible'}</th>
          <th class="px-4 py-2.5 text-end font-medium">{isZh ? '操作' : 'Actions'}</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-border">
        {#each visibleRows as row (row.item.id)}
          {@const node = row.item}
          {@const expanded = expandedIds.has(node.id)}
          <tr class="hover:bg-muted/25 transition-colors" data-menu-row-id={node.id}>
            <td class="px-4 py-2.5">
              <div class="flex items-center gap-1.5" style={`padding-inline-start: ${row.depth * 20}px;`}>
                {#if row.hasChildren}
                  <button
                    type="button"
                    class="inline-flex h-5 w-5 items-center justify-center rounded hover:bg-muted text-muted-foreground"
                    aria-label={expanded ? (isZh ? '收起子菜单' : 'Collapse children') : (isZh ? '展开子菜单' : 'Expand children')}
                    aria-expanded={expanded}
                    onclick={() => toggleExpand(node.id)}
                  >
                    {#if expanded}<ChevronDown class="h-3.5 w-3.5" />{:else}<ChevronRight class="h-3.5 w-3.5" />{/if}
                  </button>
                {:else}
                  <span class="inline-block w-5 shrink-0"></span>
                {/if}
                <FolderTree class="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
                <span class="font-medium text-foreground">{node.title}</span>
                {#if node.icon}
                  <Badge variant="outline" class="text-[10px] font-normal">{node.icon}</Badge>
                {/if}
              </div>
            </td>
            <td class="px-4 py-2.5">
              <code class="rounded bg-muted px-1.5 py-0.5 text-[11px] text-foreground">{node.path}</code>
            </td>
            <td class="px-4 py-2.5">
              {#if node.external}
                <Badge variant="secondary" class="gap-1">
                  <ExternalLink class="h-3 w-3" aria-hidden="true" />
                  {isZh ? '外链' : 'External'}
                </Badge>
              {:else}
                <span class="text-muted-foreground">{node.component || '—'}</span>
              {/if}
            </td>
            <td class="px-4 py-2.5">
              {#if node.permission}
                <Badge variant="outline" class="gap-1 font-mono text-[11px]">
                  <Shield class="h-3 w-3 text-primary" aria-hidden="true" />
                  {node.permission}
                </Badge>
              {:else}
                <span class="text-muted-foreground">—</span>
              {/if}
            </td>
            <td class="px-4 py-2.5 text-muted-foreground">{node.order ?? 0}</td>
            <td class="px-4 py-2.5">
              <Switch
                checked={node.visible !== false}
                size="small"
                aria-label={`${node.title} ${isZh ? '可见状态' : 'visibility'}`}
                onCheckedChange={(val: boolean) => void handleToggleVisible(node, val)}
              />
            </td>
            <td class="px-4 py-2.5 text-end">
              <div class="inline-flex items-center gap-1">
                <Button type="button" variant="ghost" size="sm" class="h-7 px-2 text-xs" onclick={() => openCreateDrawer(node.id)}>
                  <Plus class="me-1 h-3 w-3" aria-hidden="true" />
                  {isZh ? '子菜单' : 'Child'}
                </Button>
                <Button type="button" variant="ghost" size="sm" class="h-7 px-2 text-xs" onclick={() => openEditDrawer(node)}>
                  <Pencil class="me-1 h-3 w-3" aria-hidden="true" />
                  {isZh ? '编辑' : 'Edit'}
                </Button>
                <Button type="button" variant="ghost" size="sm" class="h-7 px-2 text-xs text-destructive hover:text-destructive" onclick={() => void handleDelete(node)}>
                  <Trash2 class="me-1 h-3 w-3" aria-hidden="true" />
                  {isZh ? '删除' : 'Delete'}
                </Button>
              </div>
            </td>
          </tr>
        {:else}
          <tr>
            <td colspan="7" class="px-4 py-10 text-center text-muted-foreground">
              {isZh ? '暂无匹配的菜单节点' : 'No matching menu items'}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/snippet}

<TemplatePageShell
  title={resolvedTitle}
  description={resolvedDescription}
  actions={defaultActions}
  {toolbar}
  primary={primaryContent}
  {pageId}
  {width}
  primaryLabel={resolvedTitle}
/>

<Sheet.Root bind:open={drawerOpen} side="right">
  <Sheet.Content class="sm:max-w-md overflow-y-auto">
    <Sheet.Header>
      <Sheet.Title>
        {formMode === 'create'
          ? (editingParentId ? (isZh ? '新增子菜单' : 'Add Child Menu') : (isZh ? '新增根菜单' : 'Add Root Menu'))
          : (isZh ? '编辑菜单节点' : 'Edit Menu Item')}
      </Sheet.Title>
      <Sheet.Description>
        {isZh ? '配置路由路径、页面组件、权限 Key 及导航展示选项。' : 'Configure route path, component mapping, permission key, and visibility.'}
      </Sheet.Description>
    </Sheet.Header>
    <form class="mt-4 space-y-4 text-xs" onsubmit={(e) => void handleSave(e)}>
      {#if draftError}
        <p role="alert" class="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-destructive">{draftError}</p>
      {/if}
      <div class="space-y-1.5">
        <Label for="menu-form-title">{isZh ? '菜单名称' : 'Menu Title'} *</Label>
        <Input id="menu-form-title" bind:value={draft.title} placeholder={isZh ? '例如：订单管理' : 'e.g. Orders'} />
      </div>
      <div class="space-y-1.5">
        <Label for="menu-form-path">{isZh ? '路由路径 / 外链地址' : 'Route Path / URL'} *</Label>
        <Input id="menu-form-path" bind:value={draft.path} placeholder="/orders" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1.5">
          <Label for="menu-form-icon">{isZh ? '图标标识' : 'Icon'}</Label>
          <Input id="menu-form-icon" bind:value={draft.icon} placeholder="folder" />
        </div>
        <div class="space-y-1.5">
          <Label for="menu-form-order">{isZh ? '排序值' : 'Order'}</Label>
          <Input id="menu-form-order" type="number" bind:value={draft.order} />
        </div>
      </div>
      <div class="space-y-1.5">
        <Label for="menu-form-component">{isZh ? '组件路径' : 'Component'}</Label>
        <Input id="menu-form-component" bind:value={draft.component} placeholder="features/orders/OrdersPage.svelte" />
      </div>
      <div class="space-y-1.5">
        <Label for="menu-form-permission">{isZh ? '权限标识' : 'Permission Key'}</Label>
        <Input id="menu-form-permission" bind:value={draft.permission} placeholder="orders:view" />
      </div>
      <div class="grid grid-cols-3 gap-2 pt-1">
        <label class="flex items-center gap-2 text-xs text-foreground">
          <Switch checked={draft.visible !== false} size="small" onCheckedChange={(v: boolean) => { draft.visible = v; }} />
          <span>{isZh ? '显示' : 'Visible'}</span>
        </label>
        <label class="flex items-center gap-2 text-xs text-foreground">
          <Switch checked={Boolean(draft.external)} size="small" onCheckedChange={(v: boolean) => { draft.external = v; }} />
          <span>{isZh ? '外链' : 'External'}</span>
        </label>
        <label class="flex items-center gap-2 text-xs text-foreground">
          <Switch checked={draft.keepAlive !== false} size="small" onCheckedChange={(v: boolean) => { draft.keepAlive = v; }} />
          <span>{isZh ? '缓存' : 'KeepAlive'}</span>
        </label>
      </div>
      <Sheet.Footer class="pt-4">
        <Button type="button" variant="outline" onclick={() => { drawerOpen = false; }}>
          {isZh ? '取消' : 'Cancel'}
        </Button>
        <Button type="submit">{isZh ? '保存菜单' : 'Save Menu'}</Button>
      </Sheet.Footer>
    </form>
  </Sheet.Content>
</Sheet.Root>
