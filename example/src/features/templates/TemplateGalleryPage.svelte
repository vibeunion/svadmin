<!-- // @vibe-escape: Level 3 Headless / lazy-loaded showcase template gallery dispatcher -->
<script lang="ts">
  import type { Component } from 'svelte';
  import { untrack } from 'svelte';
  import { QueryClient, setQueryClientContext, useQueryClient } from '@tanstack/svelte-query';
  import { getDataProvider, setDataProvider, setResources } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Menu, SegmentedControl, Skeleton, uiPreferences, updateUiPreferences } from '@svadmin/ui';
  import { templateRoutes } from './template-routes';
  import { INITIAL_LEDGER_RECORDS, type TemplateLedgerRecord } from './demos/demo-data';
  import { inMemoryDataProvider } from '../../providers/inMemoryDb';
  import { createResources } from '../../resources';

  try {
    getDataProvider();
  } catch {
    setDataProvider(inMemoryDataProvider);
    setResources(createResources('en'));
  }
  try {
    useQueryClient();
  } catch {
    setQueryClientContext(new QueryClient());
  }

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const navItems = $derived(
    templateRoutes.map(({ id, label, labelZh }) => ({ id, label: isZh ? labelZh : label })),
  );
  let { route = '/templates', standalone = false }: { route?: string; standalone?: boolean } = $props();

  const routeTemplate = $derived.by(() => {
    const fromRoute = route.split('/').filter(Boolean).pop() ?? '';
    if (templateRoutes.some((item) => item.id === fromRoute)) return fromRoute;
    const fromHash = typeof window === 'undefined'
      ? ''
      : (window.location.hash.split('?')[0]?.split('/').filter(Boolean).pop() ?? '');
    return templateRoutes.some((item) => item.id === fromHash) ? fromHash : 'workplace';
  });

  let active = $state<string>(untrack(() => routeTemplate));
  $effect(() => {
    const candidate = route.split('/').filter(Boolean).pop() ?? '';
    if (route && templateRoutes.some((item) => item.id === candidate)) {
      active = routeTemplate;
    }
  });
  let publishedSubtitle = $state('');
  let ledgerRecords = $state<TemplateLedgerRecord[]>(INITIAL_LEDGER_RECORDS.map((r) => ({ ...r })));
  let draftWorkspaceName = $state('');
  let registeredEmail = $state('jordan.lee@example.com');

  function selectTemplate(id: string): void {
    active = id;
    if (typeof window === 'undefined') return;
    if (!standalone) window.history.replaceState(null, '', `#/templates/${id}`);
    else window.location.hash = `#/templates/${id}`;
  }

  type DemoLoader = () => Promise<{ default: Component<Record<string, unknown>> }>;
  const WORKPLACE_LOADER: DemoLoader = () => import('./demos/WorkplaceDemo.svelte');

  const DEMO_LOADERS: Record<string, DemoLoader> = {
    workplace: WORKPLACE_LOADER,
    monitor: () => import('./demos/MonitorDemo.svelte'),
    analysis: () => import('./demos/AnalysisDemo.svelte'),
    'analysis-multi': () => import('./demos/MultiDimensionAnalysisDemo.svelte'),
    'search-table': () => import('./demos/SearchTableDemo.svelte'),
    'card-list': () => import('./demos/CardListDemo.svelte'),
    'basic-list': () => import('./demos/BasicListDemo.svelte'),
    'search-list': () => import('./demos/SearchListDemo.svelte'),
    'basic-form': () => import('./demos/BasicFormDemo.svelte'),
    'group-form': () => import('./demos/GroupFormDemo.svelte'),
    'step-form': () => import('./demos/StepFormDemo.svelte'),
    'advanced-form': () => import('./demos/AdvancedFormDemo.svelte'),
    'schema-form': () => import('./demos/SchemaFormDemo.svelte'),
    'basic-detail': () => import('./demos/DetailDemo.svelte'),
    'advanced-detail': () => import('./demos/DetailDemo.svelte'),
    'basic-profile': () => import('./demos/BasicProfileDemo.svelte'),
    'advanced-profile': () => import('./demos/AdvancedProfileDemo.svelte'),
    profile: () => import('./demos/UserWorkspaceDemo.svelte'),
    'account-center': () => import('./demos/AccountCenterDemo.svelte'),
    'user-info': () => import('./demos/UserWorkspaceDemo.svelte'),
    'user-settings': () => import('./demos/UserWorkspaceDemo.svelte'),
    result: () => import('./demos/FeedbackDemo.svelte'),
    'result-error': () => import('./demos/FeedbackDemo.svelte'),
    'register-result': () => import('./demos/RegisterResultDemo.svelte'),
    exception: () => import('./demos/FeedbackDemo.svelte'),
    'exception-404': () => import('./demos/FeedbackDemo.svelte'),
    'exception-500': () => import('./demos/FeedbackDemo.svelte'),
    login: () => import('./demos/LoginDemo.svelte'),
    register: () => import('./demos/RegisterDemo.svelte'),
    'menu-management': () => import('./demos/MenuManagementDemo.svelte'),
  };

  const activeLoader = $derived(DEMO_LOADERS[active] ?? WORKPLACE_LOADER);

  const demoProps = $derived.by<Record<string, unknown>>(() => {
    const base = {
      onNavigate: selectTemplate,
      onPublished: (subtitle: string, record?: TemplateLedgerRecord) => {
        publishedSubtitle = subtitle;
        if (record) ledgerRecords = [record, ...ledgerRecords];
        draftWorkspaceName = '';
      },
    };
    switch (active) {
      case 'search-table':
        return {
          ...base,
          records: ledgerRecords,
          onRecordsChange: (next: TemplateLedgerRecord[]) => {
            ledgerRecords = next;
          },
          onStartCreate: (name: string) => {
            draftWorkspaceName = name;
            selectTemplate('group-form');
          },
        };
      case 'group-form':
        return { ...base, initialName: draftWorkspaceName };
      case 'basic-detail':
        return { ...base, mode: 'basic' };
      case 'advanced-detail':
        return { ...base, mode: 'advanced' };
      case 'profile':
        return { ...base, mode: 'profile' };
      case 'user-info':
        return { ...base, mode: 'user-info' };
      case 'user-settings':
        return { ...base, mode: 'user-settings' };
      case 'result':
        return {
          ...base,
          mode: 'result',
          ...(publishedSubtitle ? { subtitle: publishedSubtitle } : {}),
        };
      case 'result-error':
        return { ...base, mode: 'result-error' };
      case 'register':
        return {
          ...base,
          onRegistered: (email: string) => {
            registeredEmail = email;
          },
        };
      case 'register-result':
        return { ...base, email: registeredEmail };
      case 'exception':
        return { ...base, mode: 'exception-403' };
      case 'exception-404':
        return { ...base, mode: 'exception-404' };
      case 'exception-500':
        return { ...base, mode: 'exception-500' };
      default:
        return base;
    }
  });
</script>

<div
  class="svadmin-template-gallery grid grid-cols-[minmax(0,1fr)] gap-sv-5 p-sv-4 {standalone ? 'is-standalone' : 'min-[60.0625rem]:grid-cols-[minmax(12rem,16rem)_minmax(0,1fr)]'}"
>
  {#if !standalone}
    <aside
      class="svadmin-template-gallery__nav self-start rounded-lg border border-border bg-card p-sv-3 min-[60.0625rem]:sticky min-[60.0625rem]:top-sv-4 min-[60.0625rem]:max-h-[calc(100vh-5rem)] min-[60.0625rem]:overflow-y-auto"
      aria-label={isZh ? '页面模板导航' : 'Template navigation'}
    >
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p class="svadmin-template-gallery__eyebrow m-0 text-sv-caption tracking-[0.06em] text-muted-foreground uppercase">
          {isZh ? `页面模板 (${navItems.length})` : `Page templates (${navItems.length})`}
        </p>
        <SegmentedControl
          size="small"
          value={uiPreferences.surfaceStyle}
          options={[
            { value: 'flat', label: isZh ? '平铺' : 'Clean' },
            { value: 'carded', label: isZh ? '卡片' : 'Carded' },
          ]}
          ariaLabel={isZh ? '画布表面风格' : 'Workspace surface style'}
          onchange={(val) => updateUiPreferences({ surfaceStyle: val as 'flat' | 'carded' })}
        />
      </div>
      <Menu items={navItems} bind:selected={active} onselect={(item) => selectTemplate(item.id)} />
    </aside>
  {/if}

  <div role="region" aria-label={isZh ? '模板预览区' : 'Template preview'} class="svadmin-template-gallery__main min-w-0">
    {#if standalone}
      <div class="svadmin-template-gallery__standalone-nav mb-sv-3 grid gap-sv-2">
        <a class="svadmin-template-gallery__back inline-flex text-sv-label text-primary no-underline hover:underline" href="#/templates">
          {isZh ? '← 返回页面模板库' : '← All page templates'}
        </a>
      </div>
    {/if}

    {#await activeLoader()}
      <div class="space-y-3 rounded-lg border border-border bg-card p-6">
        <Skeleton class="h-6 w-48" />
        <Skeleton class="h-40 w-full" />
      </div>
    {:then mod}
      {@const ActiveDemo = mod.default}
      <ActiveDemo {...demoProps} />
    {/await}
  </div>
</div>
