<script lang="ts">
  import { svadminComponentTokenClasses } from '../recipes.js';
  import { getContext, hasContext, setContext, untrack, type Snippet } from 'svelte';
  import { useBreadcrumb, useMenu } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Plus, X } from '@lucide/svelte';
  import { componentText } from './component-messages.js';
  import FooterToolbar from './FooterToolbar.svelte';
  import ProSkeleton from './ProSkeleton.svelte';
  import Watermark from './Watermark.svelte';
  import { Avatar } from './ui/avatar/index.js';
  import { cn } from '../utils.js';

  const i18n = useTranslation();
  const insideLayout = getContext<boolean | undefined>('svadmin-layout-main') === true;
  const getViewportFlush = hasContext('svadmin-viewport-flush')
    ? getContext<() => boolean>('svadmin-viewport-flush')
    : undefined;
  let routeMenu: ReturnType<typeof useMenu> | undefined;
  let routeBreadcrumb: ReturnType<typeof useBreadcrumb> | undefined;
  try {
    routeMenu = useMenu();
    routeBreadcrumb = useBreadcrumb();
  } catch {
    // Standalone PageContainer outside AdminApp
  }

  export interface PageContainerTab {
    key: string;
    label: string;
    disabled?: boolean;
    badge?: number | string;
    closable?: boolean;
    content?: Snippet;
  }

  export interface PageContainerTag {
    label: string;
    tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  }

  export interface PageContainerBreadcrumb {
    label: string;
    href?: string;
  }

  export interface PageContainerHeaderConfig {
    title?: string | Snippet | undefined;
    subTitle?: string | Snippet | undefined;
    breadcrumb?: PageContainerBreadcrumb[] | false | undefined;
    backIcon?: boolean | undefined;
    avatar?: string | { src?: string; alt?: string; fallback?: string } | Snippet | undefined;
    extra?: Snippet | undefined;
    extraContent?: Snippet | string | undefined;
  }

  export interface PageContainerProps {
    /** Main page title text */
    title?: string | Snippet;
    /** Subtitle or secondary description text */
    subTitle?: string | Snippet;
    /** Breadcrumb trail items */
    breadcrumbs?: PageContainerBreadcrumb[];
    /** Alias for breadcrumbs (pass false to hide auto-breadcrumbs) */
    breadcrumb?: PageContainerBreadcrumb[] | false;
    /** Custom breadcrumb renderer */
    breadcrumbRender?: Snippet<[{ items: PageContainerBreadcrumb[] }]>;
    /** Whether to show back navigation button */
    backIcon?: boolean;
    /** Callback when back button is clicked */
    onback?: () => void;
    /** Alias for onback */
    onBack?: () => void;
    /** Avatar next to page title */
    avatar?: string | { src?: string; alt?: string; fallback?: string } | Snippet;
    /** Status tags or badges displayed next to the title */
    tags?: PageContainerTag[];
    /** Header tabs navigation items */
    tabs?: PageContainerTab[];
    /** Alias for tabs */
    tabList?: PageContainerTab[];
    /** Currently active tab key */
    activeTab?: string;
    /** Alias for activeTab */
    tabActiveKey?: string;
    /** Default active tab for uncontrolled usage */
    defaultActiveTab?: string;
    /** Alias for defaultActiveTab */
    defaultTabActiveKey?: string;
    /** Callback triggered when a tab is selected */
    ontabchange?: (key: string) => void;
    /** Alias for ontabchange */
    onTabChange?: (key: string) => void;
    /** If true, content has no card wrapper background (transparent). 'auto' (default when omitted) drops outer border when composing modular cards/tables. */
    ghost?: boolean | 'auto';
    /** Content container width layout ('fluid' or 'fixed') */
    contentWidth?: 'fluid' | 'fixed';
    /** Whether header is fixed/sticky at top */
    fixedHeader?: boolean;
    stickyHeader?: boolean;
    /** Flush header edge-to-edge against Layout viewport padding */
    flushHeader?: boolean;
    /** Content area below title in header */
    content?: string | Snippet;
    /** Secondary content area on the right side of header content */
    extraContent?: string | Snippet;
    /** Main content body */
    children?: Snippet;
    /** Custom complete header slot or header config object */
    header?: Snippet | PageContainerHeaderConfig;
    /** Extra actions slot placed on top right */
    extra?: Snippet;
    /** Footer slot below page body or sticky FooterToolbar when stickyFooter=true */
    footer?: Snippet;
    /** Render footer inside sticky FooterToolbar at the bottom of the page */
    stickyFooter?: boolean;
    /** Show structural loading skeleton inside the content area */
    loading?: boolean;
    /** Skeleton layout preset when loading is true */
    loadingType?: 'list' | 'result' | 'descriptions' | 'table' | 'form' | 'cards';
    /** Extra content aligned right in the header tab strip */
    tabBarExtraContent?: Snippet;
    /** Optional page watermark configuration */
    watermark?: boolean | { content?: string | string[]; opacity?: number; gap?: [number, number] };
    /** Optional sticky header affix options (Pro PageContainer compat) */
    affixProps?: { offsetTop?: number } | undefined;
    /** Whether tab bar remains sticky at top when scrolling */
    affixTabs?: boolean | undefined;
    /** Destroy inactive tab pane DOM when switching tabs */
    destroyInactiveTabPane?: boolean | undefined;
    /** Optional watermark props object alias (Pro PageContainer compat) */
    waterMarkProps?: { content?: string | string[]; opacity?: number; gap?: [number, number] } | undefined;
    /** Optional header tab strip styling configuration */
    tabProps?: {
      size?: 'sm' | 'md';
      type?: 'line' | 'card' | 'editable-card';
      hideAdd?: boolean;
      onEdit?: (targetKey: string | undefined, action: 'add' | 'remove') => void;
    } | undefined;
    /** Additional classes */
    class?: string;
  }

  let {
    title,
    subTitle,
    breadcrumbs: breadcrumbsProp,
    breadcrumb: breadcrumbProp,
    breadcrumbRender,
    backIcon = false,
    onback,
    onBack,
    avatar,
    tags,
    tabs: tabsProp,
    tabList,
    activeTab = $bindable(),
    tabActiveKey = $bindable(),
    defaultActiveTab,
    defaultTabActiveKey,
    ontabchange,
    onTabChange,
    ghost,
    contentWidth = 'fluid',
    fixedHeader = false,
    stickyHeader = false,
    flushHeader = false,
    content,
    extraContent,
    children,
    header,
    extra,
    footer,
    stickyFooter = false,
    loading = false,
    loadingType = 'table',
    tabBarExtraContent,
    watermark = false,
    affixProps,
    affixTabs = false,
    destroyInactiveTabPane = false,
    waterMarkProps,
    tabProps,
    class: className = '',
  }: PageContainerProps = $props();

  const headerCfg = $derived(header && typeof header === 'object' ? header : undefined);
  const resolvedGhost = $derived(ghost === true ? 'true' : ghost === false ? 'false' : 'auto');
  const effectiveGhost = $derived(ghost === true);
  const headerSnippet = $derived(typeof header === 'function' ? header : undefined);
  const isStickyHeader = $derived(stickyHeader || fixedHeader);
  const needsHeaderBleed = $derived(flushHeader && insideLayout && !getViewportFlush?.());
  const autoDerivedBreadcrumbs = $derived.by((): PageContainerBreadcrumb[] | undefined => {
    const items = routeBreadcrumb?.items;
    if (!items || items.length === 0) return undefined;
    return items.map((item) => ({
      label: item.label,
      ...(item.link ? { href: item.link } : {}),
    }));
  });
  const effectiveBreadcrumbProp = $derived(headerCfg?.breadcrumb !== undefined ? headerCfg.breadcrumb : breadcrumbProp);
  const resolvedBreadcrumbs = $derived(
    effectiveBreadcrumbProp === false
      ? undefined
      : (effectiveBreadcrumbProp ?? breadcrumbsProp ?? autoDerivedBreadcrumbs),
  );
  const autoDerivedTitle = $derived.by(() => {
    const matched = routeMenu?.menuItems.find((m) => m.name === routeMenu.selectedKey);
    return matched?.label ?? routeBreadcrumb?.items?.[routeBreadcrumb.items.length - 1]?.label;
  });
  const resolvedTitle = $derived(headerCfg?.title ?? title ?? autoDerivedTitle);
  const resolvedSubTitle = $derived(headerCfg?.subTitle ?? subTitle);
  const resolvedExtra = $derived(headerCfg?.extra ?? extra);
  const resolvedExtraContent = $derived(headerCfg?.extraContent ?? extraContent);
  const resolvedAvatar = $derived(headerCfg?.avatar ?? avatar);
  const resolvedBackIcon = $derived(headerCfg?.backIcon ?? backIcon);
  const resolvedTabs = $derived(tabList ?? tabsProp);
  const resolvedSkeletonType = $derived(loadingType === 'cards' ? 'list' : loadingType);
  const watermarkConfig = $derived(
    waterMarkProps
      ? waterMarkProps
      : watermark === true
        ? {}
        : watermark && typeof watermark === 'object'
          ? watermark
          : null
  );
  // callbacks resolved on demand

  let internalActiveTab = $state(untrack(() => (defaultTabActiveKey ?? defaultActiveTab) ?? (tabList ?? tabsProp)?.[0]?.key ?? ''));
  const effectiveActiveTab = $derived(tabActiveKey ?? activeTab ?? internalActiveTab);
  const hasTabContents = $derived(Boolean(resolvedTabs?.some((t) => Boolean(t.content))));
  setContext('svadmin-page-container-tabs', {
    get activeTab() { return effectiveActiveTab; },
    get destroyInactiveTabPane() { return destroyInactiveTabPane; },
  });

  function handleTabClick(tab: PageContainerTab) {
    if (tab.disabled) return;
    if (activeTab !== undefined) {
      activeTab = tab.key;
    }
    if (tabActiveKey !== undefined) {
      tabActiveKey = tab.key;
    }
    if (activeTab === undefined && tabActiveKey === undefined) {
      internalActiveTab = tab.key;
    }
    (onTabChange ?? ontabchange)?.(tab.key);
  }

  function handleBack() {
    (onBack ?? onback)?.();
  }

  function getTagToneClasses(tone?: PageContainerTag['tone']): string {
    switch (tone) {
      case 'success':
        return 'bg-success/10 text-success border-success/30';
      case 'warning':
        return 'bg-warning/10 text-warning border-warning/30';
      case 'danger':
        return 'bg-destructive/10 text-destructive border-destructive/30';
      case 'primary':
        return 'bg-primary/10 text-primary border-primary/30';
      case 'neutral':
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  }
</script>

{#snippet pageContainerCore()}
  <!-- Page Header Container -->
  {#if headerSnippet}
    {@render headerSnippet()}
  {:else if resolvedTitle || resolvedSubTitle || resolvedBreadcrumbs || resolvedExtra || resolvedTabs || content || resolvedExtraContent || resolvedAvatar}
    <header
      data-flush-header={flushHeader ? 'true' : undefined}
      style:top={isStickyHeader && affixProps?.offsetTop !== undefined ? `${affixProps.offsetTop}px` : undefined}
      class={cn(
        'svadmin-page-header border-b border-border bg-card px-3.5 pt-3 pb-0 sm:px-6 sm:pt-4 transition-all',
        needsHeaderBleed && '-mx-4 -mt-5 sm:-mx-5 md:-mx-7.5 md:-mt-7 px-4 sm:px-5 md:px-7.5',
        isStickyHeader && 'sticky top-0 z-20 shadow-xs'
      )}
    >
      <div
        class={cn(
          'mx-auto w-full',
          contentWidth === 'fixed' && 'max-w-7xl'
        )}
      >
        <!-- Breadcrumb row -->
        {#if resolvedBreadcrumbs && resolvedBreadcrumbs.length > 0}
          {#if breadcrumbRender}
            <div class="mb-2">{@render breadcrumbRender({ items: resolvedBreadcrumbs })}</div>
          {:else}
            <nav aria-label="Breadcrumb" class="mb-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              {#each resolvedBreadcrumbs as item, index (item.href ?? `${item.label}-${index}`)}
                {#if index > 0}
                  <span class="text-muted select-none">/</span>
                {/if}
                {#if item.href}
                  <a
                    href={item.href}
                    class="transition-colors hover:text-primary focus-visible:outline-none"
                  >
                    {item.label}
                  </a>
                {:else}
                  <span class="text-foreground font-normal">{item.label}</span>
                {/if}
              {/each}
            </nav>
          {/if}
        {/if}

        <!-- Title & Extra row -->
        <div class="flex flex-wrap items-center justify-between gap-3 pb-3 sm:pb-4">
          <div class="flex flex-wrap items-center gap-2 sm:gap-2.5 min-w-0">
            {#if resolvedBackIcon || onBack || onback}
              <button
                type="button"
                aria-label={i18n.t('common.back')}
                class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-primary active:bg-accent"
                onclick={handleBack}
              >
                <svg
                  class="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
            {/if}

            {#if resolvedAvatar}
              {#if typeof resolvedAvatar === 'function'}
                {@render resolvedAvatar()}
              {:else if typeof resolvedAvatar === 'string'}
                <Avatar src={resolvedAvatar} alt={typeof resolvedTitle === 'string' ? resolvedTitle : ''} fallback={typeof resolvedTitle === 'string' ? resolvedTitle.charAt(0).toUpperCase() : '?'} size="sm" />
              {:else}
                <Avatar src={resolvedAvatar.src ?? ''} alt={resolvedAvatar.alt ?? (typeof resolvedTitle === 'string' ? resolvedTitle : '')} fallback={resolvedAvatar.fallback ?? '?'} size="sm" />
              {/if}
            {/if}

            {#if typeof resolvedTitle === 'function'}
              {@render resolvedTitle()}
            {:else if resolvedTitle}
              <h1 class="min-w-0 break-words text-base sm:text-lg font-semibold tracking-tight text-foreground">
                {resolvedTitle}
              </h1>
            {/if}

            {#if typeof resolvedSubTitle === 'function'}
              <div class="max-sm:[display:none] sm:inline-block border-s border-border ps-2.5 text-xs text-muted-foreground">
                {@render resolvedSubTitle()}
              </div>
            {:else if resolvedSubTitle}
              <span class="max-sm:[display:none] sm:inline-block border-s border-border ps-2.5 text-xs text-muted-foreground">
                {resolvedSubTitle}
              </span>
            {/if}

            {#if tags && tags.length > 0}
              <div class="flex max-w-full flex-wrap items-center gap-1.5 sm:ms-1">
                {#each tags as tag (tag.label)}
                  <span
                    class={cn(
                      'inline-flex items-center rounded-[2px] border px-2 py-0.5 text-[11px] font-medium leading-none select-none',
                      getTagToneClasses(tag.tone)
                    )}
                  >
                    {tag.label}
                  </span>
                {/each}
              </div>
            {/if}
          </div>

          {#if resolvedExtra}
            <div class="flex max-w-full min-w-0 flex-wrap items-center gap-2">
              {@render resolvedExtra()}
            </div>
          {/if}
        </div>

        {#if content || resolvedExtraContent}
          <div class="flex flex-wrap items-start justify-between gap-4 pb-3 text-xs text-muted-foreground">
            {#if content}
              <div class="min-w-0 flex-1">
                {#if typeof content === 'function'}
                  {@render content()}
                {:else}
                  {content}
                {/if}
              </div>
            {/if}
            {#if resolvedExtraContent}
              <div class="shrink-0" data-slot="page-extra-content">
                {#if typeof resolvedExtraContent === 'function'}
                  {@render resolvedExtraContent()}
                {:else}
                  {resolvedExtraContent}
                {/if}
              </div>
            {/if}
          </div>
        {/if}

        <!-- Header Tabs -->
        {#if (resolvedTabs && resolvedTabs.length > 0) || tabProps?.type === 'editable-card'}
          {@const isEditableCardTabs = tabProps?.type === 'editable-card'}
          {@const isCardTabs = tabProps?.type === 'card' || isEditableCardTabs}
          <div
            data-affix-tabs={affixTabs ? 'true' : undefined}
            data-tab-type={tabProps?.type ?? 'line'}
            style:top={affixTabs && !isStickyHeader ? `${affixProps?.offsetTop ?? 0}px` : undefined}
            class={cn(
              'svadmin-page-container__tabs-row flex items-center justify-between gap-3 border-t border-border/60 -mb-[1px]',
              isCardTabs && 'pt-2',
              affixTabs && !isStickyHeader && 'sticky top-0 z-20 bg-card',
            )}
          >
            <div role="tablist" class={cn('svadmin-page-container__tablist overscroll-x-contain [-webkit-overflow-scrolling:touch] flex max-w-full flex-1 items-center overflow-x-auto', isCardTabs ? 'gap-1' : 'gap-4 sm:gap-6')}>
              {#each resolvedTabs ?? [] as tab (tab.key)}
                {@const showClose = isEditableCardTabs && tab.closable !== false && !tab.disabled}
                <div class="inline-flex shrink-0 items-center">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveActiveTab === tab.key}
                    disabled={tab.disabled}
                    class={cn(
                      'relative inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap font-medium transition-colors focus-visible:outline-none',
                      isCardTabs
                        ? cn(
                            'rounded-t-[4px] border border-b-0 px-3',
                            tabProps?.size === 'sm' ? 'py-1 text-[11px]' : 'py-2 text-xs',
                            effectiveActiveTab === tab.key
                              ? 'border-border bg-background text-primary font-semibold'
                              : 'border-transparent bg-muted/40 text-muted-foreground hover:text-foreground',
                          )
                        : cn(
                            tabProps?.size === 'sm' ? 'py-1.5 text-[11px]' : 'py-2.5 text-xs',
                            effectiveActiveTab === tab.key ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-primary',
                          ),
                      tab.disabled && 'cursor-not-allowed opacity-40 hover:text-inherit'
                    )}
                    onclick={() => handleTabClick(tab)}
                  >
                    {tab.label}
                    {#if tab.badge !== undefined}
                      <span class="rounded-full bg-muted px-1.5 py-0.5 text-[10px] leading-none text-muted-foreground">
                        {tab.badge}
                      </span>
                    {/if}
                    {#if showClose}
                      <span
                        role="button"
                        tabindex="0"
                        data-page-tab-close={tab.key}
                        aria-label={`${i18n.t('common.close')} ${tab.label}`}
                        class="ms-1 inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                        onclick={(e) => {
                          e.stopPropagation();
                          tabProps?.onEdit?.(tab.key, 'remove');
                        }}
                        onkeydown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            e.stopPropagation();
                            tabProps?.onEdit?.(tab.key, 'remove');
                          }
                        }}
                      >
                        <X class="size-3" aria-hidden="true" />
                      </span>
                    {/if}
                    {#if !isCardTabs && effectiveActiveTab === tab.key}
                      <span
                        class="absolute bottom-0 start-0 end-0 h-[2px] rounded-full bg-primary"
                      ></span>
                    {/if}
                  </button>
                </div>
              {/each}
              {#if isEditableCardTabs && !tabProps?.hideAdd}
                <button
                  type="button"
                  data-page-tab-add
                  aria-label={componentText(i18n, i18n.locale, 'tabs.add')}
                  class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-border/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  onclick={() => tabProps?.onEdit?.(undefined, 'add')}
                >
                  <Plus class="size-3.5" aria-hidden="true" />
                </button>
              {/if}
            </div>
            {#if tabBarExtraContent}
              <div class="shrink-0 flex items-center gap-2 py-1.5" data-slot="tab-bar-extra">
                {@render tabBarExtraContent()}
              </div>
            {/if}
          </div>
        {/if}
      </div>
    </header>
  {/if}

  <!-- Content Container -->
  <svelte:element
    this={insideLayout ? 'div' : 'main'}
    role={insideLayout ? 'region' : undefined}
    aria-label={typeof resolvedTitle === 'string' ? resolvedTitle : undefined}
    data-svadmin-page-content
    data-slot="page-content"
    class={cn("page-body w-full p-3 sm:p-6", svadminComponentTokenClasses.pageContainerContent)}
  >
    <div
      data-svadmin-page-canvas
      data-ghost={resolvedGhost}
      class={cn(
        'svadmin-page-container__canvas mx-auto w-full transition-all data-[ghost=true]:border-0 data-[ghost=true]:bg-transparent data-[ghost=true]:p-0 data-[ghost=true]:shadow-none',
        resolvedGhost === 'auto' &&
          'has-[>[data-svadmin-component=ProCard],>[data-svadmin-component=ProCardGroup],>[data-svadmin-component=AutoTable],>[data-svadmin-component=EditableTable],>[data-svadmin-component=DraggableRowTable],>[data-svadmin-component=ProDescriptions],>[data-svadmin-component=ProList],>[data-slot=card]]:border-0 has-[>[data-svadmin-component=ProCard],>[data-svadmin-component=ProCardGroup],>[data-svadmin-component=AutoTable],>[data-svadmin-component=EditableTable],>[data-svadmin-component=DraggableRowTable],>[data-svadmin-component=ProDescriptions],>[data-svadmin-component=ProList],>[data-slot=card]]:bg-transparent has-[>[data-svadmin-component=ProCard],>[data-svadmin-component=ProCardGroup],>[data-svadmin-component=AutoTable],>[data-svadmin-component=EditableTable],>[data-svadmin-component=DraggableRowTable],>[data-svadmin-component=ProDescriptions],>[data-svadmin-component=ProList],>[data-slot=card]]:p-0 has-[>[data-svadmin-component=ProCard],>[data-svadmin-component=ProCardGroup],>[data-svadmin-component=AutoTable],>[data-svadmin-component=EditableTable],>[data-svadmin-component=DraggableRowTable],>[data-svadmin-component=ProDescriptions],>[data-svadmin-component=ProList],>[data-slot=card]]:shadow-none',
        contentWidth === 'fixed' && 'max-w-7xl',
        !effectiveGhost && 'rounded-[4px] border border-border bg-card p-3.5 sm:p-5 shadow-xs'
      )}
    >
      {#if loading}
        <ProSkeleton type={resolvedSkeletonType} />
      {:else if hasTabContents && resolvedTabs}
        {#if destroyInactiveTabPane}
          {@const currentPane = resolvedTabs.find((t) => t.key === effectiveActiveTab)}
          {#if currentPane?.content}
            <div data-page-tab-pane={currentPane.key} data-destroy-inactive="true">
              {@render currentPane.content()}
            </div>
          {/if}
        {:else}
          {#each resolvedTabs as tab (tab.key)}
            {#if tab.content}
              <div data-page-tab-pane={tab.key} hidden={effectiveActiveTab !== tab.key}>
                {@render tab.content()}
              </div>
            {/if}
          {/each}
        {/if}
        {#if children}
          {@render children()}
        {/if}
      {:else if children}
        {@render children()}
      {/if}
    </div>
  </svelte:element>

  {#if footer && !stickyFooter}
    <footer class="svadmin-page-footer w-full border-t border-border bg-card px-3.5 py-3 sm:px-6" data-slot="page-footer">
      <div class={cn('mx-auto w-full', contentWidth === 'fixed' && 'max-w-7xl')}>
        {@render footer()}
      </div>
    </footer>
  {/if}
{/snippet}

<div
  data-svadmin-component="PageContainer"
  data-flush-header={flushHeader ? 'true' : undefined}
  class={cn(
    'svadmin-page-container min-h-full w-full bg-background',
    className
  )}
>
  {#if watermarkConfig}
    <Watermark
      content={watermarkConfig.content ?? 'CONFIDENTIAL'}
      opacity={watermarkConfig.opacity ?? 0.12}
      gap={watermarkConfig.gap ?? [100, 100]}
    >
      {@render pageContainerCore()}
    </Watermark>
  {:else}
    {@render pageContainerCore()}
  {/if}

  {#if footer && stickyFooter}
    <FooterToolbar>
      {@render footer()}
    </FooterToolbar>
  {/if}
</div>
