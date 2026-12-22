<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import type { AgentProvider, AppListItem, DataProvider, MenuItem, ResourceDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import AdminApp from '@svadmin/ui/components/AdminApp.svelte';
  import { setRichTextEditor } from '@svadmin/ui/editor-config';
  import '@svadmin/ai-elements/ai.css';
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
  import LazyGenerativeWorkbench from './components/LazyGenerativeWorkbench.svelte';
  import LazyEcosystemShowcase from './components/LazyEcosystemShowcase.svelte';
  import LazyTemplateGallery from './components/LazyTemplateGallery.svelte';
  import LazyTemplatePage from './components/LazyTemplatePage.svelte';
  import LazyMenuManagementPage from './components/LazyMenuManagementPage.svelte';
  import { templateRoutes } from './features/templates/data';

  const STARTUP_RESOURCE_NAMES = [
    'design_principles', 'case_workspace', 'products', 'skus', 'categories', 'suppliers',
    'warehouses', 'notifications', 'store_client_products', 'store_client_orders',
    'project_planning', 'store_admin', 'store_services', 'ai_prompt', 'invoice_generator',
    'billing_plans', 'billing_invoices', 'billing_subscriptions', 'security_sessions',
    'security_devices', 'security_allowed_ips', 'referral_invites', 'stock_movements',
    'purchase_orders', 'sales_orders', 'stock_transfers', 'cycle_counts',
    'inventory_adjustments', 'reorder_rules', 'todos', 'users', 'roles', 'permissions',
    'user_accounts', 'user_logs', 'user_settings', 'calendar_events', 'ai_conversations',
    'crm_accounts', 'crm_contacts', 'crm_deals', 'crm_activities', 'properties',
    'property_agents', 'property_leads', 'property_showings', 'mail_inbox', 'mail_draft',
    'mail_sent', 'mail_archive', 'mail_snoozed', 'mail_spam', 'mail_trash',
  ] as const;

  // DesignPrinciplesPage and other showcase resources are lazy-loaded via LazyResourcePage
  setRichTextEditor(LazyRichTextEditor);

  const i18n = useTranslation();
  // Keep the example's derived resources in sync with AdminApp's browser-detected locale.
  let currentLocale = $state(i18n.locale);
  type ResourcesModule = typeof import('./resources');
  type MenuCatalogModule = typeof import('./exampleMenuCatalog');
  let resourcesModule = $state.raw<ResourcesModule | null>(null);
  let menuCatalogModule = $state.raw<MenuCatalogModule | null>(null);
  let resourcesModulePromise: Promise<ResourcesModule> | null = null;
  let menuCatalogPromise: Promise<MenuCatalogModule> | null = null;
  function loadResourcesModule(): Promise<ResourcesModule> {
    resourcesModulePromise ??= import('./resources').then((mod) => {
      resourcesModule = mod;
      return mod;
    });
    return resourcesModulePromise;
  }
  function loadMenuCatalogModule(): Promise<MenuCatalogModule> {
    menuCatalogPromise ??= import('./exampleMenuCatalog').then((mod) => {
      mod.registerExampleMenuTranslations();
      menuCatalogModule = mod;
      return mod;
    });
    return menuCatalogPromise;
  }
  $effect(() => {
    void loadResourcesModule();
    void loadMenuCatalogModule();
  });

  const startupStubResources: ResourceDefinition[] = STARTUP_RESOURCE_NAMES.map((name) => ({
    name,
    label: name,
    fields: [],
  }));
  const baseResources = $derived.by<ResourceDefinition[]>(() =>
    resourcesModule ? resourcesModule.createResources(currentLocale) : startupStubResources,
  );
  const officeLabel = $derived(currentLocale === 'zh-CN' ? '智能辅助办公' : 'Health Office');
  const resources = $derived.by<ResourceDefinition[]>(() => [
    ...baseResources,
    { name: 'health_office', label: officeLabel, icon: 'file', fields: [], showInMenu: false, canCreate: false, canEdit: false, canDelete: false, canShow: false },
  ]);
  const groupedTemplateMenu = $derived.by<MenuItem>(() => ({
    name: 'page_templates',
    label: currentLocale === 'zh-CN' ? '页面模板' : 'Page Templates',
    icon: 'layout',
    href: '/templates',
    children: [
      {
        name: 'templates_dashboard',
        label: currentLocale === 'zh-CN' ? '数据驾驶舱' : 'Dashboards',
        icon: 'layout',
        children: [
          { name: 'tpl_workplace', label: currentLocale === 'zh-CN' ? '工作台' : 'Workplace', href: '/templates/workplace' },
          { name: 'tpl_monitor', label: currentLocale === 'zh-CN' ? '实时监控' : 'Monitor', href: '/templates/monitor' },
          { name: 'tpl_analysis', label: currentLocale === 'zh-CN' ? '转化分析' : 'Analysis', href: '/templates/analysis' },
          { name: 'tpl_analysis_multi', label: currentLocale === 'zh-CN' ? '多维分析' : 'Multi-dimension', href: '/templates/analysis-multi' },
        ],
      },
      {
        name: 'templates_list',
        label: currentLocale === 'zh-CN' ? '列表页' : 'List Pages',
        icon: 'list',
        children: [
          { name: 'tpl_search_table', label: currentLocale === 'zh-CN' ? '查询表格' : 'Search table', href: '/templates/search-table' },
          { name: 'tpl_card_list', label: currentLocale === 'zh-CN' ? '卡片列表' : 'Card list', href: '/templates/card-list' },
          { name: 'tpl_basic_list', label: currentLocale === 'zh-CN' ? '标准列表' : 'Basic list', href: '/templates/basic-list' },
          { name: 'tpl_search_list', label: currentLocale === 'zh-CN' ? '搜索列表' : 'Search list', href: '/templates/search-list' },
        ],
      },
      {
        name: 'templates_form',
        label: currentLocale === 'zh-CN' ? '表单页' : 'Form Pages',
        icon: 'file',
        children: [
          { name: 'tpl_basic_form', label: currentLocale === 'zh-CN' ? '基础表单' : 'Basic form', href: '/templates/basic-form' },
          { name: 'tpl_group_form', label: currentLocale === 'zh-CN' ? '分组表单' : 'Group form', href: '/templates/group-form' },
          { name: 'tpl_step_form', label: currentLocale === 'zh-CN' ? '分步表单' : 'Step form', href: '/templates/step-form' },
          { name: 'tpl_advanced_form', label: currentLocale === 'zh-CN' ? '高级表单' : 'Advanced form', href: '/templates/advanced-form' },
          { name: 'tpl_schema_form', label: currentLocale === 'zh-CN' ? 'Schema 表单' : 'Schema form', href: '/templates/schema-form' },
        ],
      },
      {
        name: 'templates_profile',
        label: currentLocale === 'zh-CN' ? '详情与资料页' : 'Profile & Detail',
        icon: 'user',
        children: [
          { name: 'tpl_basic_detail', label: currentLocale === 'zh-CN' ? '基础详情' : 'Basic detail', href: '/templates/basic-detail' },
          { name: 'tpl_advanced_detail', label: currentLocale === 'zh-CN' ? '高级详情' : 'Advanced detail', href: '/templates/advanced-detail' },
          { name: 'tpl_basic_profile', label: currentLocale === 'zh-CN' ? '基础资料页' : 'Basic profile', href: '/templates/basic-profile' },
          { name: 'tpl_advanced_profile', label: currentLocale === 'zh-CN' ? '高级资料页' : 'Advanced profile', href: '/templates/advanced-profile' },
        ],
      },
      {
        name: 'templates_result_exception',
        label: currentLocale === 'zh-CN' ? '结果与异常页' : 'Result & Exception',
        icon: 'alert-triangle',
        children: [
          { name: 'tpl_result', label: currentLocale === 'zh-CN' ? '成功页' : 'Result', href: '/templates/result' },
          { name: 'tpl_result_error', label: currentLocale === 'zh-CN' ? '失败页' : 'Result error', href: '/templates/result-error' },
          { name: 'tpl_register_result', label: currentLocale === 'zh-CN' ? '注册结果页' : 'Register result', href: '/templates/register-result' },
          { name: 'tpl_exception_403', label: '403', href: '/templates/exception' },
          { name: 'tpl_exception_404', label: '404', href: '/templates/exception-404' },
          { name: 'tpl_exception_500', label: '500', href: '/templates/exception-500' },
        ],
      },
      {
        name: 'templates_user',
        label: currentLocale === 'zh-CN' ? '个人中心' : 'User Center',
        icon: 'settings',
        children: [
          { name: 'tpl_profile', label: currentLocale === 'zh-CN' ? '个人页' : 'Profile', href: '/templates/profile' },
          { name: 'tpl_account_center', label: currentLocale === 'zh-CN' ? '个人中心' : 'Account center', href: '/templates/account-center' },
          { name: 'tpl_user_info', label: currentLocale === 'zh-CN' ? '用户信息' : 'User info', href: '/templates/user-info' },
          { name: 'tpl_user_settings', label: currentLocale === 'zh-CN' ? '账号设置' : 'User settings', href: '/templates/user-settings' },
          { name: 'tpl_login', label: currentLocale === 'zh-CN' ? '登录页' : 'Login', href: '/templates/login' },
          { name: 'tpl_register', label: currentLocale === 'zh-CN' ? '注册页' : 'Register', href: '/templates/register' },
        ],
      },
    ],
  }));

  const demoNotifications = $derived([
    {
      id: 'n1',
      title: currentLocale === 'zh-CN' ? '月度安全巡检已完成' : 'Security posture check passed',
      description: currentLocale === 'zh-CN' ? '14 个租户未发现高危告警。' : 'Zero critical findings across 14 tenants.',
      time: '09:30',
      read: false,
      category: 'notice',
      tone: 'success' as const,
    },
    {
      id: 'n2',
      title: currentLocale === 'zh-CN' ? '发票批次 402 待复核' : 'Invoice batch 402 awaiting review',
      description: currentLocale === 'zh-CN' ? '请在今日 18:00 前完成双人复核。' : 'Dual sign-off required before 18:00 UTC.',
      time: '10:15',
      read: false,
      category: 'todo',
      tone: 'warning' as const,
    },
    {
      id: 'n3',
      title: currentLocale === 'zh-CN' ? 'Mina 在事件群聊提及了你' : 'Mina mentioned you in incident room',
      description: currentLocale === 'zh-CN' ? '请确认亚太网关延迟基线已恢复。' : 'Confirm APAC gateway P95 baseline stabilized.',
      time: '11:05',
      read: true,
      category: 'message',
      tone: 'info' as const,
    },
  ]);

  const dictCatalog: Record<string, Array<{ label: string; value: string; status?: 'success' | 'processing' | 'error' | 'default' }>> = {
    order_status: [
      { label: 'Shipped', value: 'shipped', status: 'success' },
      { label: 'Processing', value: 'processing', status: 'processing' },
      { label: 'Pending', value: 'pending', status: 'default' },
      { label: 'Cancelled', value: 'cancelled', status: 'error' },
    ],
    priority: [
      { label: 'High', value: 'high', status: 'error' },
      { label: 'Medium', value: 'medium', status: 'processing' },
      { label: 'Low', value: 'low', status: 'default' },
    ],
  };

  async function resolveExampleDict(code: string) {
    return dictCatalog[code] ?? [];
  }

  const menu = $derived.by<MenuItem[]>(() => [
    { name: 'health_office', label: officeLabel, icon: 'file', href: '/health_office' },
    { name: 'workspace_tabs', label: currentLocale === 'zh-CN' ? '多标签工作台' : 'Multi-tab Workspace', icon: 'folder', href: '/workspace' },
    { name: 'workspace_dock', label: currentLocale === 'zh-CN' ? '停靠工作区' : 'Dock Workspace', icon: 'layout', href: '/workspace/dock' },
    { name: 'workspace_generative', label: currentLocale === 'zh-CN' ? '生成式工作台' : 'Generative Workbench', icon: 'bot', href: '/workspace/generative' },
    { name: 'workspace_ecosystem', label: currentLocale === 'zh-CN' ? '高阶交互实验台' : 'Interactive Lab', icon: 'sparkles', href: '/workspace/ecosystem' },
    groupedTemplateMenu,
    ...(menuCatalogModule ? menuCatalogModule.createExampleMenu(currentLocale) : []),
  ]);
  const appTitle = 'svadmin example';
  const appList = $derived<AppListItem[]>([
    {
      title: currentLocale === 'zh-CN' ? '主控制台' : 'Operations Console',
      desc: currentLocale === 'zh-CN' ? '核心业务资源与仪表盘' : 'Core resource CRUD and KPIs',
      icon: 'dashboard',
      href: '/',
      group: currentLocale === 'zh-CN' ? '工作台' : 'Workspaces',
    },
    {
      title: currentLocale === 'zh-CN' ? '高阶交互实验台' : 'Interactive Lab',
      desc: currentLocale === 'zh-CN' ? '响应式 $params 画布、64 列二维虚拟表与语义槽位' : 'Reactive $params canvas, 64-col 2D grid & semantic slots',
      icon: 'sparkles',
      href: '/workspace/ecosystem',
      group: currentLocale === 'zh-CN' ? '工作台' : 'Workspaces',
    },
    {
      title: currentLocale === 'zh-CN' ? '页面模板库' : 'Page Templates',
      desc: currentLocale === 'zh-CN' ? '标准中后台场景模板预览' : 'Standard enterprise page templates',
      icon: 'layout',
      href: '/templates',
      group: currentLocale === 'zh-CN' ? '工作台' : 'Workspaces',
    },
    {
      title: currentLocale === 'zh-CN' ? '个人中心' : 'Account Center',
      desc: currentLocale === 'zh-CN' ? '个人资料、标签与项目动态' : 'Profile tags and activity feed',
      icon: 'users',
      href: '/templates/account-center',
      group: currentLocale === 'zh-CN' ? '工具' : 'Tools',
    },
    {
      title: currentLocale === 'zh-CN' ? '多标签工作台' : 'Multi-tab Workspace',
      desc: currentLocale === 'zh-CN' ? '保活标签与跨视图切换' : 'Keep-alive tabbed navigation',
      icon: 'folder',
      href: '/workspace',
      group: currentLocale === 'zh-CN' ? '工具' : 'Tools',
    },
  ]);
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

  // 仅在首次发送对话时按需加载 OpenAI SSE 流式推理适配器、ThoughtChain 追踪器与只读 MCP 库存助手。
  const agentProvider = $derived.by<AgentProvider>(() => {
    const snapshotResources = baseResources;
    let delegatePromise: Promise<AgentProvider> | null = null;
    return {
      async *chat(messages, options) {
        delegatePromise ??= Promise.all([
          loadInMemoryDataProvider(),
          import('./providers/copilotOpenAiSse'),
        ]).then(([dataProvider, { createGlobalCopilotAgentProvider }]) =>
          createGlobalCopilotAgentProvider(dataProvider, snapshotResources),
        );
        const delegate = await delegatePromise;
        yield* delegate.chat(messages, options);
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
    { path: '/workspace/generative', component: LazyGenerativeWorkbench, title: 'Generative Workbench' },
    { path: '/workspace/ecosystem', component: LazyEcosystemShowcase, title: 'Interactive Lab' },
    { path: '/templates', component: LazyTemplateGallery, title: 'Page Templates' },
    { path: '/menu_management', component: LazyMenuManagementPage, title: 'Menu Management' },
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
  {agentProvider}
  {resourcePages}
  {pageRoutes}
  {menu}
  {appList}
  title={appTitle}
  bind:locale={currentLocale}
  showTabs={true}
  keepAliveTabs={true}
  showFullscreen={true}
  enableLockScreen={true}
  notifications={demoNotifications}
  getInitialState={() => ({ operator: 'Jordan Lee', region: 'us-east-1', plan: 'Enterprise' })}
  access={(state) => ({
    canApproveOrders: true,
    canExportReports: true,
    canManageUsers: state?.['plan'] === 'Enterprise',
  })}
  getDict={resolveExampleDict}
  models={{ templateStats: { activeCount: templateRoutes.length } }}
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
