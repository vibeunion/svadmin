<script module lang="ts">
  const loadCalendarWorkspacePage = () =>
    import('../features/calendar/index.js').then((m) => m.loadCalendarWorkspacePage());
  const loadUserManagementPage = () =>
    import('../features/people/index.js').then((m) => m.loadUserManagementPage());
  const loadCrmDashboardPage = () =>
    import('../features/crm/index.js').then((m) => m.loadCrmDashboardPage());
  const loadMailWorkspacePage = () =>
    import('../features/mail/index.js').then((m) => m.loadMailWorkspacePage());
  const loadOperationsWorkspacePage = () =>
    import('../features/operations/index.js').then((m) => m.loadOperationsWorkspacePage());
  const loadAiWorkspacePage = () =>
    import('../features/ai/index.js').then((m) => m.loadAiWorkspacePage());
  const loadRealEstateWorkspacePage = () =>
    import('../features/property/index.js').then((m) => m.loadRealEstateWorkspacePage());
  const loadTodoWorkspacePage = () =>
    import('../features/planning/index.js').then((m) => m.loadTodoWorkspacePage());
  const loadDomainWorkspacePage = () =>
    import('../features/domain/index.js').then((m) => m.loadDomainWorkspacePage());
  const loadCaseWorkspacePage = () =>
    import('../features/case/index.js').then((m) => m.loadCaseWorkspacePage());
  const loadStandardResourceListPage = () =>
    import('../features/resource/index.js').then((module) => module.loadStandardResourceListPage());
  const loadExampleResourcePage = () =>
    import('../features/resource/index.js').then((module) => module.loadExampleResourcePage());
  const loadDesignPrinciplesPage = () =>
    import('../features/showcase/index.js').then((m) => m.loadDesignPrinciplesPage());
  import type { DemoResource } from '../resource-schemas';

  type ResourcePageKey = DemoResource | 'design_principles';
  const loadDefaultResourcePage = loadStandardResourceListPage;

  // Core catalog CRUD resources render standard default ListPage + AutoTable unless ?view=workspace is requested.
  const STANDARD_DEFAULT_CRUD_RESOURCES = new Set([
    'products',
    'skus',
    'categories',
    'suppliers',
    'warehouses',
  ]);

  const resourcePageLoaders = {
    case_workspace: loadCaseWorkspacePage,
    todos: loadTodoWorkspacePage,
    users: loadUserManagementPage,
    roles: loadUserManagementPage,
    permissions: loadUserManagementPage,
    user_accounts: loadUserManagementPage,
    user_logs: loadUserManagementPage,
    user_settings: loadUserManagementPage,
    calendar_events: loadCalendarWorkspacePage,
    ai_conversations: loadAiWorkspacePage,
    mail_inbox: loadMailWorkspacePage,
    mail_draft: loadMailWorkspacePage,
    mail_sent: loadMailWorkspacePage,
    mail_archive: loadMailWorkspacePage,
    mail_snoozed: loadMailWorkspacePage,
    mail_spam: loadMailWorkspacePage,
    mail_trash: loadMailWorkspacePage,
    crm_accounts: loadCrmDashboardPage,
    crm_contacts: loadCrmDashboardPage,
    crm_deals: loadCrmDashboardPage,
    crm_activities: loadCrmDashboardPage,
    properties: loadRealEstateWorkspacePage,
    property_agents: loadRealEstateWorkspacePage,
    property_leads: loadRealEstateWorkspacePage,
    property_showings: loadRealEstateWorkspacePage,
    stock_movements: loadOperationsWorkspacePage,
    stock_transfers: loadOperationsWorkspacePage,
    cycle_counts: loadOperationsWorkspacePage,
    inventory_adjustments: loadOperationsWorkspacePage,
    reorder_rules: loadOperationsWorkspacePage,
    purchase_orders: loadOperationsWorkspacePage,
    sales_orders: loadOperationsWorkspacePage,
    notifications: loadDomainWorkspacePage,
    store_client_products: loadDomainWorkspacePage,
    store_client_orders: loadDomainWorkspacePage,
    project_planning: loadDomainWorkspacePage,
    store_admin: loadDomainWorkspacePage,
    store_services: loadDomainWorkspacePage,
    ai_prompt: loadDomainWorkspacePage,
    invoice_generator: loadDomainWorkspacePage,
    billing_plans: loadDomainWorkspacePage,
    billing_invoices: loadDomainWorkspacePage,
    billing_subscriptions: loadDomainWorkspacePage,
    security_sessions: loadDomainWorkspacePage,
    security_devices: loadDomainWorkspacePage,
    security_allowed_ips: loadDomainWorkspacePage,
    referral_invites: loadDomainWorkspacePage,
    design_principles: loadDesignPrinciplesPage,
  } as const satisfies Partial<Record<ResourcePageKey, unknown>>;

  function getResourcePageLoader(resourceName: string, view: string) {
    if (resourceName === 'design_principles') return loadDesignPrinciplesPage;
    if (view === 'crud' || view === 'table') return loadStandardResourceListPage;
    if (view === 'operations') return loadExampleResourcePage;
    if (STANDARD_DEFAULT_CRUD_RESOURCES.has(resourceName)) {
      return view === 'workspace' ? loadDomainWorkspacePage : loadStandardResourceListPage;
    }
    const entry = Object.entries(resourcePageLoaders).find(([name]) => name === resourceName);
    if (entry) return entry[1];
    return loadDefaultResourcePage;
  }
</script>

<script lang="ts">
  import LazyPage from '@svadmin/ui/components/LazyPage.svelte';
  import { readHashView } from '../utils/hashView';

  let { resourceName }: { resourceName: string } = $props();
  let activeView = $state(readHashView('default'));

  function syncView(): void {
    activeView = readHashView('default');
  }

  $effect(() => {
    void resourceName;
    syncView();
  });

  const loader = $derived(getResourcePageLoader(resourceName, activeView));
</script>

<svelte:window onhashchange={syncView} onpopstate={syncView} />

<LazyPage {loader} props={{ resourceName }} />
