<script lang="ts">
  import { getContext, untrack, type Snippet } from 'svelte';
  import { useBreadcrumb, useMenu } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import FooterToolbar from './FooterToolbar.svelte';
  import ProSkeleton from './ProSkeleton.svelte';
  import Watermark from './Watermark.svelte';
  import { cn } from '../utils.js';

  const i18n = useTranslation();
  const insideLayout = getContext<boolean | undefined>('svadmin-layout-main') === true;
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
  }

  export interface PageContainerTag {
    label: string;
    tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  }

  export interface PageContainerBreadcrumb {
    label: string;
    href?: string;
  }

  export interface PageContainerProps {
    /** Main page title text */
    title?: string | Snippet;
    /** Subtitle or secondary description text */
    subTitle?: string | Snippet;
    /** Breadcrumb trail items */
    breadcrumbs?: PageContainerBreadcrumb[];
    /** Alias for breadcrumbs */
    breadcrumb?: PageContainerBreadcrumb[];
    /** Whether to show back navigation button */
    backIcon?: boolean;
    /** Callback when back button is clicked */
    onback?: () => void;
    /** Alias for onback */
    onBack?: () => void;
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
    /** If true, content has no card wrapper background (transparent) */
    ghost?: boolean;
    /** Content container width layout ('fluid' or 'fixed') */
    contentWidth?: 'fluid' | 'fixed';
    /** Whether header is fixed/sticky at top */
    fixedHeader?: boolean;
    stickyHeader?: boolean;
    /** Content area below title in header */
    content?: string | Snippet;
    /** Main content body */
    children?: Snippet;
    /** Custom complete header slot */
    header?: Snippet;
    /** Extra actions slot placed on top right */
    extra?: Snippet;
    /** Footer slot for header or sticky FooterToolbar when stickyFooter=true */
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
    /** Optional watermark props object alias (Pro PageContainer compat) */
    waterMarkProps?: { content?: string | string[]; opacity?: number; gap?: [number, number] } | undefined;
    /** Optional header tab strip styling configuration */
    tabProps?: { size?: 'sm' | 'md' } | undefined;
    /** Additional classes */
    class?: string;
  }

  let {
    title,
    subTitle,
    breadcrumbs: breadcrumbsProp,
    breadcrumb: breadcrumbProp,
    backIcon = false,
    onback,
    onBack,
    tags,
    tabs: tabsProp,
    tabList,
    activeTab = $bindable(),
    tabActiveKey = $bindable(),
    defaultActiveTab,
    defaultTabActiveKey,
    ontabchange,
    onTabChange,
    ghost = false,
    contentWidth = 'fluid',
    fixedHeader = false,
    stickyHeader = false,
    content,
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
    waterMarkProps,
    tabProps,
    class: className = '',
  }: PageContainerProps = $props();

  const isStickyHeader = $derived(stickyHeader || fixedHeader);
  const autoDerivedBreadcrumbs = $derived.by((): PageContainerBreadcrumb[] | undefined => {
    const items = routeBreadcrumb?.items;
    if (!items || items.length === 0) return undefined;
    return items.map((item) => ({
      label: item.label,
      ...(item.link ? { href: item.link } : {}),
    }));
  });
  const resolvedBreadcrumbs = $derived(breadcrumbProp ?? breadcrumbsProp ?? autoDerivedBreadcrumbs);
  const autoDerivedTitle = $derived.by(() => {
    const matched = routeMenu?.menuItems.find((m) => m.name === routeMenu.selectedKey);
    return matched?.label ?? routeBreadcrumb?.items?.[routeBreadcrumb.items.length - 1]?.label;
  });
  const resolvedTitle = $derived(title ?? autoDerivedTitle);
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

<div
  data-svadmin-component="PageContainer"
  class={cn(
    'svadmin-page-container min-h-full w-full bg-background',
    className
  )}
>
  <!-- Page Header Container -->
  {#if header}
    {@render header()}
  {:else if resolvedTitle || resolvedBreadcrumbs || extra || resolvedTabs || content}
    <header
      style:top={isStickyHeader && affixProps?.offsetTop !== undefined ? `${affixProps.offsetTop}px` : undefined}
      class={cn(
        'svadmin-page-header border-b border-border bg-card px-3.5 pt-3 pb-0 sm:px-6 sm:pt-4 transition-all',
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

        <!-- Title & Extra row -->
        <div class="flex flex-wrap items-center justify-between gap-3 pb-3 sm:pb-4">
          <div class="flex flex-wrap items-center gap-2 sm:gap-2.5 min-w-0">
            {#if backIcon || onBack || onback}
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

            {#if typeof resolvedTitle === 'function'}
              {@render resolvedTitle()}
            {:else if resolvedTitle}
              <h1 class="min-w-0 break-words text-base sm:text-lg font-semibold tracking-tight text-foreground">
                {resolvedTitle}
              </h1>
            {/if}

            {#if typeof subTitle === 'function'}
              <div class="hidden sm:inline-block border-s border-border ps-2.5 text-xs text-muted-foreground">
                {@render subTitle()}
              </div>
            {:else if subTitle}
              <span class="hidden sm:inline-block border-s border-border ps-2.5 text-xs text-muted-foreground">
                {subTitle}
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

          {#if extra}
            <div class="flex max-w-full min-w-0 flex-wrap items-center gap-2">
              {@render extra()}
            </div>
          {/if}
        </div>

        {#if content}
          <div class="pb-3 text-xs text-muted-foreground">
            {#if typeof content === 'function'}
              {@render content()}
            {:else}
              {content}
            {/if}
          </div>
        {/if}

        <!-- Header Tabs -->
        {#if resolvedTabs && resolvedTabs.length > 0}
          <div class="svadmin-page-container__tabs-row flex items-center justify-between gap-3 border-t border-border/60 -mb-[1px]">
            <div role="tablist" class="svadmin-page-container__tablist flex max-w-full flex-1 items-center gap-4 sm:gap-6 overflow-x-auto">
              {#each resolvedTabs as tab (tab.key)}
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveActiveTab === tab.key}
                  disabled={tab.disabled}
                  class={cn(
                    'relative inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap font-medium transition-colors focus-visible:outline-none',
                    tabProps?.size === 'sm' ? 'py-1.5 text-[11px]' : 'py-2.5 text-xs',
                    effectiveActiveTab === tab.key
                      ? 'text-primary font-semibold'
                      : 'text-muted-foreground hover:text-primary',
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
                  {#if effectiveActiveTab === tab.key}
                    <span
                      class="absolute bottom-0 start-0 end-0 h-[2px] rounded-full bg-primary"
                    ></span>
                  {/if}
                </button>
              {/each}
            </div>
            {#if tabBarExtraContent}
              <div class="shrink-0 flex items-center gap-2 py-1.5" data-slot="tab-bar-extra">
                {@render tabBarExtraContent()}
              </div>
            {/if}
          </div>
        {/if}

        {#if footer && !stickyFooter}
          <div class="pt-2 pb-3">
            {@render footer()}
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
    class="w-full p-3 sm:p-6"
  >
    <div
      class={cn(
        'mx-auto w-full transition-all',
        contentWidth === 'fixed' && 'max-w-7xl',
        !ghost && 'rounded-[4px] border border-border bg-card p-3.5 sm:p-5 shadow-xs'
      )}
    >
      {#if loading}
        <ProSkeleton type={resolvedSkeletonType} />
      {:else if watermarkConfig}
        <Watermark
          content={watermarkConfig.content ?? 'CONFIDENTIAL'}
          opacity={watermarkConfig.opacity ?? 0.12}
          gap={watermarkConfig.gap ?? [100, 100]}
        >
          {#if children}
            {@render children()}
          {/if}
        </Watermark>
      {:else if children}
        {@render children()}
      {/if}
    </div>
  </svelte:element>

  {#if footer && stickyFooter}
    <FooterToolbar>
      {@render footer()}
    </FooterToolbar>
  {/if}
</div>
