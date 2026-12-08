<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import type { ChatProvider, DataProvider, MenuItem, ResourceDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import AdminApp from '@svadmin/ui/components/AdminApp.svelte';
  import { setRichTextEditor } from '@svadmin/ui/editor-config';
  import '@svadmin/ai-elements/ai.css';
  import { createResources } from './resources';
  import { createExampleMenu, registerExampleMenuTranslations } from './exampleMenuCatalog';
  import { mockAuthProvider } from './providers/mockAuth';
  import LazyDashboard from './components/LazyDashboard.svelte';
  import LazyResourcePage from './components/LazyResourcePage.svelte';
  import LazyBusinessAutoForm from './components/LazyBusinessAutoForm.svelte';
  import LazyBusinessShowPage from './components/LazyBusinessShowPage.svelte';
  import LazyRichTextEditor from './components/LazyRichTextEditor.svelte';
  import LazyChatDialog from './components/LazyChatDialog.svelte';
  import LazyOfficeWorkspace from './components/LazyOfficeWorkspace.svelte';
  import LazyWorkspaceTabs from './components/LazyWorkspaceTabs.svelte';
  import LazyWorkspaceDock from './components/LazyWorkspaceDock.svelte';
  import LazyTemplateGallery from './components/LazyTemplateGallery.svelte';
  import LazyTemplatePage from './components/LazyTemplatePage.svelte';
  import { templateRoutes } from './features/templates/data';

  // DesignPrinciplesPage and other showcase resources are lazy-loaded via LazyResourcePage
  registerExampleMenuTranslations();
  setRichTextEditor(LazyRichTextEditor);

  const i18n = useTranslation();
  // Keep the example's derived resources in sync with AdminApp's browser-detected locale.
  let currentLocale = $state(i18n.locale);
  const baseResources = $derived.by(() => createResources(currentLocale));
  const officeLabel = $derived(currentLocale === 'zh-CN' ? '智能辅助办公' : 'Health Office');
  const resources = $derived.by<ResourceDefinition[]>(() => [
    ...baseResources,
    { name: 'health_office', label: officeLabel, icon: 'file', fields: [], showInMenu: false, canCreate: false, canEdit: false, canDelete: false, canShow: false },
  ]);
  const menu = $derived.by<MenuItem[]>(() => [
    { name: 'health_office', label: officeLabel, icon: 'file', href: '/health_office' },
    { name: 'workspace_tabs', label: currentLocale === 'zh-CN' ? '多标签工作台' : 'Multi-tab Workspace', icon: 'folder', href: '/workspace' },
    { name: 'workspace_dock', label: currentLocale === 'zh-CN' ? '停靠工作区' : 'Dock Workspace', icon: 'layout', href: '/workspace/dock' },
    { name: 'page_templates', label: currentLocale === 'zh-CN' ? '页面模板' : 'Page Templates', icon: 'layout', href: '/templates' },
    ...createExampleMenu(currentLocale),
  ]);
  const appTitle = 'svadmin example';
  const loginHint = $derived(currentLocale === 'zh-CN' ? '已预填演示账号，方便快速测试。' : 'Demo credentials are prefilled for quick testing.');

  // 登录页及首屏挂载不触发真实查询前，延迟加载本地示例库、账号演示模块与库存 AI。
  type InMemoryDbModule = typeof import('./providers/inMemoryDb');
  type AccountDemoModule = typeof import('./providers/accountDemo');
  type MemberDirectoryProvider = NonNullable<ComponentProps<typeof AdminApp>['memberDirectoryProvider']>;
  type NotificationPreferencesProvider = NonNullable<ComponentProps<typeof AdminApp>['notificationPreferencesProvider']>;

  let inMemoryDbPromise: Promise<DataProvider> | null = null;
  function loadInMemoryDataProvider(): Promise<DataProvider> {
    inMemoryDbPromise ??= import('./providers/inMemoryDb').then(
      (module: InMemoryDbModule) => module.inMemoryDataProvider,
    );
    return inMemoryDbPromise;
  }

  let accountDemoPromise: Promise<AccountDemoModule> | null = null;
  function loadAccountDemo(): Promise<AccountDemoModule> {
    accountDemoPromise ??= import('./providers/accountDemo');
    return accountDemoPromise;
  }

  const lazyDataProvider: DataProvider = {
    async getList(params) {
      return (await loadInMemoryDataProvider()).getList(params);
    },
    async getOne(params) {
      return (await loadInMemoryDataProvider()).getOne(params);
    },
    async getMany(params) {
      const provider = await loadInMemoryDataProvider();
      if (!provider.getMany) throw new Error('DataProvider.getMany is unavailable');
      return provider.getMany(params);
    },
    async create(params) {
      return (await loadInMemoryDataProvider()).create(params);
    },
    async createMany(params) {
      const provider = await loadInMemoryDataProvider();
      if (!provider.createMany) throw new Error('DataProvider.createMany is unavailable');
      return provider.createMany(params);
    },
    async update(params) {
      return (await loadInMemoryDataProvider()).update(params);
    },
    async updateMany(params) {
      const provider = await loadInMemoryDataProvider();
      if (!provider.updateMany) throw new Error('DataProvider.updateMany is unavailable');
      return provider.updateMany(params);
    },
    async deleteOne(params) {
      return (await loadInMemoryDataProvider()).deleteOne(params);
    },
    async deleteMany(params) {
      const provider = await loadInMemoryDataProvider();
      if (!provider.deleteMany) throw new Error('DataProvider.deleteMany is unavailable');
      return provider.deleteMany(params);
    },
    getApiUrl: () => 'in-memory://inventory-demo',
  };

  const lazyNotificationPreferences: NotificationPreferencesProvider = {
    description: '仅保存本机演示偏好，不会变更实际通知渠道。 Local demo preferences only; no real delivery channels are changed.',
    async load() {
      return (await loadAccountDemo()).exampleNotificationPreferences.load();
    },
    async save(preferences) {
      await (await loadAccountDemo()).exampleNotificationPreferences.save(preferences);
    },
  };

  const lazyMemberDirectory: MemberDirectoryProvider = {
    description: '目录来自本机样例用户，未接入真实邀请服务。 Local sample members; invitation delivery is not connected.',
    async list() {
      return (await loadAccountDemo()).exampleMemberDirectory.list();
    },
  };

  // 办公工作区不注册到库存 AI，且仅在首次发送对话时按需加载 inventoryAssistant 与 @svadmin/mcp。
  const chatProvider = $derived.by<ChatProvider>(() => {
    const snapshotResources = baseResources;
    let delegatePromise: Promise<ChatProvider> | null = null;
    return {
      async *sendMessage(messages, options) {
        delegatePromise ??= Promise.all([
          loadInMemoryDataProvider(),
          import('./providers/inventoryAssistant'),
        ]).then(([dataProvider, { createInventoryChatProvider }]) =>
          createInventoryChatProvider(dataProvider, snapshotResources),
        );
        const delegate = await delegatePromise;
        const result = delegate.sendMessage(messages, options);
        if (Symbol.asyncIterator in result) {
          yield* result;
          return;
        }
        const resolved = await result;
        if (Array.isArray(resolved)) {
          for (const part of resolved) {
            yield part;
          }
          return;
        }
        yield resolved;
      },
    };
  });

  const resourcePages = $derived.by(() => {
    const pages: NonNullable<ComponentProps<typeof AdminApp>['resourcePages']> = {};
    for (const resource of baseResources) {
      pages[resource.name] = {
        list: LazyResourcePage, create: LazyBusinessAutoForm, edit: LazyBusinessAutoForm,
        clone: LazyBusinessAutoForm, show: LazyBusinessShowPage,
      };
    }
    pages['design_principles'] = { list: LazyResourcePage };
    // 仅暴露独立工作区，不为合成报告自动生成通用 CRUD 路由。
    pages['health_office'] = { list: LazyOfficeWorkspace };
    return pages;
  });

  const pageRoutes = [
    // 直接打开这些路径时，若菜单项声明了 meta.resource，AdminApp 会按该权限拦截。
    { path: '/workspace', component: LazyWorkspaceTabs, title: 'Multi-tab Workspace' },
    { path: '/workspace/dock', component: LazyWorkspaceDock, title: 'Dock Workspace' },
    { path: '/templates', component: LazyTemplateGallery, title: 'Page Templates' },
    ...templateRoutes.map(({ id }) => ({
      path: `/templates/${id}`,
      component: LazyTemplatePage,
      title: `Page Template: ${id}`,
    })),
  ];
</script>

<AdminApp
  dataProvider={lazyDataProvider}
  {resources}
  authProvider={mockAuthProvider}
  memberDirectoryProvider={lazyMemberDirectory}
  notificationPreferencesProvider={lazyNotificationPreferences}
  {chatProvider}
  {resourcePages}
  {pageRoutes}
  {menu}
  title={appTitle}
  bind:locale={currentLocale}
  loginDefaults={{
    identifier: 'demo@example.com',
    password: 'demo',
    hint: loginHint,
  }}
  >
  {#snippet aiAssistant({ docked, scope, ownerScope })}
    <LazyChatDialog {docked} {scope} {ownerScope} />
  {/snippet}
  {#snippet dashboard()}
    <LazyDashboard />
  {/snippet}
</AdminApp>
