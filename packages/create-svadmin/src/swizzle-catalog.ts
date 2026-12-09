/**
 * Swizzleable `@svadmin/ui` component catalog and `$bindable()` prop discovery.
 */

export type SwizzleCategory = 'core' | 'pro' | 'template';

export interface SwizzleCatalogEntry {
  name: string;
  category: SwizzleCategory;
  description: string;
  sourceFile: string;
  importPackage?: '@svadmin/ui' | '@svadmin/ui/pro';
  bindableProps?: readonly string[];
}

export const SWIZZLE_CATALOG: SwizzleCatalogEntry[] = [
  // Core CRUD & shell components
  {
    name: 'AutoTable',
    category: 'core',
    description: 'Declarative data table with sorting, filtering, selection, and pagination',
    sourceFile: 'AutoTable.svelte',
    bindableProps: ['viewMode', 'activeToolbarTab'],
  },
  {
    name: 'AutoForm',
    category: 'core',
    description: 'Schema-driven form with validation, dirty tracking, and responsive layout',
    sourceFile: 'AutoForm.svelte',
  },
  {
    name: 'Layout',
    category: 'core',
    description: 'Application shell layout supporting side, top, and mix navigation modes',
    sourceFile: 'Layout.svelte',
    bindableProps: ['maximized'],
  },
  {
    name: 'Header',
    category: 'core',
    description: 'Top application bar with brand slot, breadcrumbs, notifications, and user menu',
    sourceFile: 'Header.svelte',
  },
  {
    name: 'Sidebar',
    category: 'core',
    description: 'Application navigation sidebar with collapsible menu tree and badge indicators',
    sourceFile: 'Sidebar.svelte',
  },
  {
    name: 'Modal',
    category: 'core',
    description: 'Accessible dialog modal with loading, draggable, and fullscreen support',
    sourceFile: 'Modal.svelte',
    bindableProps: ['open', 'fullscreen'],
  },
  {
    name: 'Drawer',
    category: 'core',
    description: 'Slide-over drawer panel with placement, resize, and header/footer slots',
    sourceFile: 'Drawer.svelte',
    bindableProps: ['open'],
  },
  {
    name: 'PageContainer',
    category: 'core',
    description: 'Standard administrative page container with header, breadcrumbs, tabs, and footer toolbar',
    sourceFile: 'PageContainer.svelte',
    bindableProps: ['activeTab', 'tabActiveKey'],
  },
  {
    name: 'ModalForm',
    category: 'core',
    description: 'Dialog-based modal form with submit and cancel lifecycle',
    sourceFile: 'ModalForm.svelte',
    bindableProps: ['open', 'visible', 'fullscreen'],
  },
  {
    name: 'DrawerForm',
    category: 'core',
    description: 'Slide-over drawer form for detail editing without page leaves',
    sourceFile: 'DrawerForm.svelte',
    bindableProps: ['open', 'visible'],
  },
  {
    name: 'RecordDetailDrawer',
    category: 'core',
    description: 'High-density record preview and detail drawer',
    sourceFile: 'RecordDetailDrawer.svelte',
    bindableProps: ['open'],
  },
  {
    name: 'DetailDrawer',
    category: 'core',
    description: 'Flexible slide-over detail drawer with ref and open binding',
    sourceFile: 'DetailDrawer.svelte',
    bindableProps: ['open', 'ref'],
  },
  {
    name: 'ListPage',
    category: 'core',
    description: 'Standard resource list page wrapper with header actions and breadcrumbs',
    sourceFile: 'ListPage.svelte',
  },
  {
    name: 'CreatePage',
    category: 'core',
    description: 'Standard resource creation page wrapper',
    sourceFile: 'CreatePage.svelte',
  },
  {
    name: 'EditPage',
    category: 'core',
    description: 'Standard resource editing page wrapper',
    sourceFile: 'EditPage.svelte',
  },
  {
    name: 'ShowPage',
    category: 'core',
    description: 'Standard resource detail view page wrapper',
    sourceFile: 'ShowPage.svelte',
  },
  {
    name: 'LoginPage',
    category: 'core',
    description: 'Built-in authentication login page with multi-mode sign-in support',
    sourceFile: 'LoginPage.svelte',
    bindableProps: ['activeMode', 'rememberMe', 'selectedTenant'],
  },
  {
    name: 'ProfilePage',
    category: 'core',
    description: 'User account profile page component',
    sourceFile: 'ProfilePage.svelte',
  },
  {
    name: 'CommandPalette',
    category: 'core',
    description: 'Global keyboard-driven command palette (Cmd/Ctrl+K)',
    sourceFile: 'CommandPalette.svelte',
    bindableProps: ['open'],
  },
  {
    name: 'ConfirmDialog',
    category: 'core',
    description: 'Confirmation modal dialog for destructive and guarded actions',
    sourceFile: 'ConfirmDialog.svelte',
    bindableProps: ['open'],
  },
  {
    name: 'FooterToolbar',
    category: 'core',
    description: 'Sticky bottom action bar for wide forms and batch operations',
    sourceFile: 'FooterToolbar.svelte',
  },
  {
    name: 'DataTableShell',
    category: 'core',
    description: 'Composable table shell with empty, loading, and pagination regions',
    sourceFile: 'DataTableShell.svelte',
  },

  // Pro components
  {
    name: 'ProForm',
    category: 'pro',
    description: 'Enterprise Pro form container with grid layout, URL sync, and request hydration',
    sourceFile: 'pro-form/ProForm.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['values'],
  },
  {
    name: 'BetaSchemaForm',
    category: 'pro',
    description: 'JSON-driven Pro schema form supporting step, query, modal, and drawer layouts',
    sourceFile: 'BetaSchemaForm.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['value', 'values', 'open', 'collapsed'],
  },
  {
    name: 'StepForm',
    category: 'pro',
    description: 'Multi-step wizard form with step state binding and per-step validation',
    sourceFile: 'StepForm.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['currentStep'],
  },
  {
    name: 'StepsForm',
    category: 'pro',
    description: 'Composable multi-step form orchestrator supporting horizontal and vertical steps',
    sourceFile: 'StepsForm.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['current'],
  },
  {
    name: 'ProFormGroup',
    category: 'pro',
    description: 'Collapsible grouped section container for Pro forms',
    sourceFile: 'ProFormGroup.svelte',
    importPackage: '@svadmin/ui/pro',
  },
  {
    name: 'ProFormFieldSet',
    category: 'pro',
    description: 'Structured Pro form field set wrapper',
    sourceFile: 'ProFormFieldSet.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['value'],
  },
  {
    name: 'QueryFilter',
    category: 'pro',
    description: 'Collapsible multi-column table filter bar with reset and expand controls',
    sourceFile: 'QueryFilter.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['collapsed'],
  },
  {
    name: 'LightFilter',
    category: 'pro',
    description: 'Compact inline popover filter bar for high-density toolbars',
    sourceFile: 'LightFilter.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['values', 'value'],
  },
  {
    name: 'ProDescriptions',
    category: 'pro',
    description: 'Structured key-value detail grid with valueType formatting and copy actions',
    sourceFile: 'ProDescriptions.svelte',
    importPackage: '@svadmin/ui/pro',
  },
  {
    name: 'ProCard',
    category: 'pro',
    description: 'Composable dashboard card with tabs, split panes, and collapsible header',
    sourceFile: 'ProCard.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['activeTabKey'],
  },
  {
    name: 'ProList',
    category: 'pro',
    description: 'Versatile Pro list and card-grid component with selection and expansion',
    sourceFile: 'ItemList.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['grid', 'selectedKeys', 'expandedKeys'],
  },
  {
    name: 'ProField',
    category: 'pro',
    description: 'Unified read/edit field primitive driven by valueType',
    sourceFile: 'ProField.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['value'],
  },
  {
    name: 'EditableTable',
    category: 'pro',
    description: 'Inline-editable Pro data table with row creation and cell validation',
    sourceFile: 'EditableTable.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['data', 'editableKeys'],
  },
  {
    name: 'TreeTable',
    category: 'pro',
    description: 'Hierarchical tree data table with selection, sorting, and filtering',
    sourceFile: 'TreeTable.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['selectedKeys', 'filterText', 'sort', 'page'],
  },
  {
    name: 'QueryBuilder',
    category: 'pro',
    description: 'Visual nested AND/OR rule query builder',
    sourceFile: 'QueryBuilder.svelte',
    importPackage: '@svadmin/ui/pro',
  },
  {
    name: 'FilterBuilder',
    category: 'pro',
    description: 'Structured field filter builder with operator selection',
    sourceFile: 'FilterBuilder.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['filters', 'logicalOperator'],
  },
  {
    name: 'TableToolbar',
    category: 'pro',
    description: 'Pro table toolbar with search, density, refresh, and column settings',
    sourceFile: 'TableToolbar.svelte',
    importPackage: '@svadmin/ui/pro',
  },
  {
    name: 'KpiCard',
    category: 'pro',
    description: 'Executive KPI summary card with trend indicator and target progress',
    sourceFile: 'KpiCard.svelte',
    importPackage: '@svadmin/ui/pro',
  },
  {
    name: 'CheckCard',
    category: 'pro',
    description: 'Selectable option card for workflows and configuration wizards',
    sourceFile: 'CheckCard.svelte',
    importPackage: '@svadmin/ui/pro',
  },
  {
    name: 'LoginFormPage',
    category: 'pro',
    description: 'Split-screen Pro login page with activity showcase and brand chrome',
    sourceFile: 'LoginFormPage.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['activeTab'],
  },
  {
    name: 'ThemeSettingsDrawer',
    category: 'pro',
    description: 'Interactive layout, density, preset, and color-scheme settings drawer',
    sourceFile: 'ThemeSettingsDrawer.svelte',
    importPackage: '@svadmin/ui/pro',
    bindableProps: ['open', 'showHeader', 'showMenu'],
  },

  // Standard page templates
  {
    name: 'WorkplaceTemplate',
    category: 'template',
    description: 'Executive workplace dashboard page template with metrics and activity slots',
    sourceFile: 'templates/WorkplaceTemplate.svelte',
  },
  {
    name: 'MonitorTemplate',
    category: 'template',
    description: 'Real-time operations monitor page template for telemetry gauges and charts',
    sourceFile: 'templates/MonitorTemplate.svelte',
  },
  {
    name: 'AnalysisTemplate',
    category: 'template',
    description: 'KPI strip and analytical charts page template',
    sourceFile: 'templates/AnalysisTemplate.svelte',
  },
  {
    name: 'MultiDimensionAnalysisTemplate',
    category: 'template',
    description: 'Multi-dimensional analytical breakdown page template',
    sourceFile: 'templates/MultiDimensionAnalysisTemplate.svelte',
    bindableProps: ['activeDimension'],
  },
  {
    name: 'SearchTableTemplate',
    category: 'template',
    description: 'Standard search-filter + data-table operational page template',
    sourceFile: 'templates/SearchTableTemplate.svelte',
    bindableProps: ['filterValues', 'selectedRowKeys'],
  },
  {
    name: 'SearchListTemplate',
    category: 'template',
    description: 'Searchable list and catalog page template',
    sourceFile: 'templates/SearchListTemplate.svelte',
    bindableProps: ['mode', 'selectedTags', 'searchQuery'],
  },
  {
    name: 'BasicFormTemplate',
    category: 'template',
    description: 'Single-column focused form page template',
    sourceFile: 'templates/BasicFormTemplate.svelte',
    bindableProps: ['values'],
  },
  {
    name: 'GroupFormTemplate',
    category: 'template',
    description: 'Grouped multi-section form page template with contextual summary',
    sourceFile: 'templates/GroupFormTemplate.svelte',
    bindableProps: ['values'],
  },
  {
    name: 'AdvancedFormTemplate',
    category: 'template',
    description: 'Wide enterprise form template with sticky FooterToolbar',
    sourceFile: 'templates/AdvancedFormTemplate.svelte',
    bindableProps: ['values'],
  },
  {
    name: 'StepFormTemplate',
    category: 'template',
    description: 'Multi-step wizard form page template',
    sourceFile: 'templates/StepFormTemplate.svelte',
    bindableProps: ['currentStep', 'values'],
  },
  {
    name: 'BasicDetailTemplate',
    category: 'template',
    description: 'Structured read-only detail page template',
    sourceFile: 'templates/BasicDetailTemplate.svelte',
  },
  {
    name: 'AdvancedDetailTemplate',
    category: 'template',
    description: 'Multi-panel enterprise detail page template',
    sourceFile: 'templates/AdvancedDetailTemplate.svelte',
  },
  {
    name: 'BasicListTemplate',
    category: 'template',
    description: 'Clean administrative list page template',
    sourceFile: 'templates/BasicListTemplate.svelte',
  },
  {
    name: 'CardListTemplate',
    category: 'template',
    description: 'Multi-column card catalog page template',
    sourceFile: 'templates/CardListTemplate.svelte',
  },
  {
    name: 'AccountCenterTemplate',
    category: 'template',
    description: 'Account center overview page template with profile and tabs',
    sourceFile: 'templates/AccountCenterTemplate.svelte',
    bindableProps: ['tags', 'activeTab'],
  },
  {
    name: 'UserInfoTemplate',
    category: 'template',
    description: 'User profile overview page template',
    sourceFile: 'templates/UserInfoTemplate.svelte',
  },
  {
    name: 'UserSettingsTemplate',
    category: 'template',
    description: 'Tabbed personal account and security settings page template',
    sourceFile: 'templates/UserSettingsTemplate.svelte',
    bindableProps: ['active'],
  },
  {
    name: 'ProfileTemplate',
    category: 'template',
    description: 'Standard profile page template',
    sourceFile: 'templates/ProfileTemplate.svelte',
  },
  {
    name: 'BasicProfileTemplate',
    category: 'template',
    description: 'Basic profile page template',
    sourceFile: 'templates/BasicProfileTemplate.svelte',
  },
  {
    name: 'AdvancedProfileTemplate',
    category: 'template',
    description: 'Advanced profile page template with timeline and tabs',
    sourceFile: 'templates/AdvancedProfileTemplate.svelte',
  },
  {
    name: 'LoginTemplate',
    category: 'template',
    description: 'Standard login page template',
    sourceFile: 'templates/LoginTemplate.svelte',
    bindableProps: ['activeMode', 'rememberMe'],
  },
  {
    name: 'ResultTemplate',
    category: 'template',
    description: 'Success / info / warning outcome page template',
    sourceFile: 'templates/ResultTemplate.svelte',
  },
  {
    name: 'ExceptionTemplate',
    category: 'template',
    description: 'Standard 403 / 404 / 500 exception page template',
    sourceFile: 'templates/ExceptionTemplate.svelte',
  },
];

/** Extract `$bindable` prop names declared in a Svelte 5 component's `$props()` destructuring. */
export function extractBindablePropsFromSource(source: string): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  const re = /\b([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*\$bindable\b/g;
  for (const match of source.matchAll(re)) {
    const propName = match[1];
    if (propName && !seen.has(propName)) {
      seen.add(propName);
      names.push(propName);
    }
  }
  return names;
}
