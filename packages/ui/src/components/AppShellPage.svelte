<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Menu, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { useComponentConfig } from './component-config.js';
  import { cn } from '../utils.js';

  type Width = 'narrow' | 'default' | 'wide' | 'full';
  type ScrollOwner = 'window' | 'main';
  interface Props {
    children: Snippet;
    sidebar?: Snippet;
    sidebarFooter?: Snippet;
    topbarStart?: Snippet;
    topbar?: Snippet;
    topbarEnd?: Snippet;
    aside?: Snippet;
    footer?: Snippet;
    width?: Width;
    scrollOwner?: ScrollOwner;
    collapsed?: boolean;
    mobileOpen?: boolean;
    label?: string;
    skipLabel?: string;
    contentId?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'AppShell'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'AppShell'>> | undefined;
    style?: string;
    class?: string;
  }

  let {
    children,
    sidebar,
    sidebarFooter,
    topbarStart,
    topbar,
    topbarEnd,
    aside,
    footer,
    width = 'default',
    scrollOwner = 'window',
    collapsed = false,
    mobileOpen = $bindable(false),
    label,
    skipLabel,
    contentId,
    classNames,
    styles,
    style,
    class: className = '',
  }: Props = $props();

  const generatedId = $props.id();
  const i18n = useTranslation();
  const config = useComponentConfig();
  const mainId = $derived(contentId ?? generatedId);
  const sidebarId = $derived(`${generatedId}-sidebar`);
  const resolvedLabel = $derived(label ?? i18n.t('common.mainNavigation'));
  const resolvedSkipLabel = $derived(skipLabel ?? i18n.t('common.skipToMainContent'));
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'AppShell',
      props: { width, scrollOwner, collapsed, mobileOpen },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  function closeMobileNav() {
    mobileOpen = false;
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && mobileOpen) closeMobileNav();
  }

  function focusMain(event: MouseEvent) {
    const target = document.getElementById(mainId);
    if (!target) return;
    event.preventDefault();
    target.focus();
    target.scrollIntoView?.({ block: 'start' });
  }
</script>

<svelte:window onkeydown={onKeydown} />

<a
  class="svadmin-app-shell__skip fixed start-sv-2 top-sv-2 z-60 -translate-y-[calc(var(--svadmin-space-6)+var(--svadmin-space-5))] rounded-md border border-border bg-card px-sv-3 py-sv-2 text-sv-caption font-semibold text-foreground focus-visible:translate-y-0 focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring"
  href="#{mainId}"
  onclick={focusMain}
>{resolvedSkipLabel}</a>

<div
  class={cn('svadmin-app-shell min-h-screen min-h-dvh max-sm:[--svadmin-shell-gutter:var(--svadmin-space-4)] grid grid-rows-[auto_minmax(0,1fr)_auto] grid-cols-[minmax(0,1fr)] bg-background text-foreground text-sv-body leading-sv-body data-[sidebar=true]:grid-cols-[var(--svadmin-shell-sidebar-w)_minmax(0,1fr)] data-[sidebar=true]:[grid-template-areas:"topbar_topbar"_"sidebar_main"_"sidebar_footer"] max-lg:data-[sidebar=true]:grid-cols-[minmax(0,1fr)] max-lg:data-[sidebar=true]:[grid-template-areas:"topbar"_"main"_"footer"] data-[scroll-owner=main]:h-dvh data-[scroll-owner=main]:overflow-hidden data-[width=narrow]:[--svadmin-shell-max:48rem] data-[width=wide]:[--svadmin-shell-max:92rem] data-[width=full]:[--svadmin-shell-max:none] data-[collapsed=true]:[--svadmin-shell-sidebar-w:var(--svadmin-shell-sidebar-w-collapsed)]', slotMap.classes.root, className)}
  style={slotMap.styles.root}
  data-sidebar={sidebar ? 'true' : undefined}
  data-aside={aside ? 'true' : undefined}
  data-collapsed={collapsed ? 'true' : undefined}
  data-mobile-open={mobileOpen ? 'true' : undefined}
  data-width={width}
  data-scroll-owner={scrollOwner}
>
  <header class={cn('svadmin-app-shell__topbar [grid-area:topbar] flex min-h-[var(--svadmin-shell-topbar-h)] min-w-0 items-center gap-[var(--svadmin-space-2)] sm:gap-[var(--svadmin-space-3)] border-b border-border bg-card pt-[env(safe-area-inset-top,0px)] ps-[max(var(--svadmin-shell-gutter),env(safe-area-inset-left,0px))] pe-[max(var(--svadmin-shell-gutter),env(safe-area-inset-right,0px))]', slotMap.classes.header)} style={slotMap.styles.header} data-slot="app-shell-topbar">
    {#if sidebar}
      <button
        type="button"
        class="svadmin-app-shell__mobile-toggle inline-flex h-[var(--svadmin-control-h)] w-[var(--svadmin-control-h)] shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-muted focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring lg:hidden"
        data-slot="app-shell-mobile-toggle"
        aria-controls={sidebarId}
        aria-expanded={mobileOpen ? 'true' : 'false'}
        aria-label={mobileOpen ? i18n.t('common.close') : i18n.t('common.menu')}
        onclick={() => (mobileOpen = !mobileOpen)}
      >
        {#if mobileOpen}
          <X aria-hidden="true" size={18} />
        {:else}
          <Menu aria-hidden="true" size={18} />
        {/if}
      </button>
    {/if}
    {#if topbarStart}
      <div class="flex min-w-0 items-center gap-sv-2">{@render topbarStart()}</div>
    {/if}
    <div class="flex min-w-0 flex-1 items-center gap-sv-3">{@render topbar?.()}</div>
    {#if topbarEnd}
      <div class="flex min-w-0 shrink-0 items-center justify-end gap-sv-2">{@render topbarEnd()}</div>
    {/if}
  </header>

  {#if sidebar}
    <nav
      id={sidebarId}
      class={cn('svadmin-app-shell__sidebar [grid-area:sidebar] max-lg:fixed max-lg:top-[var(--svadmin-shell-topbar-h)] max-lg:bottom-0 max-lg:start-0 max-lg:z-45 max-lg:w-[var(--svadmin-shell-sidebar-w)] max-lg:max-w-[85vw] max-lg:shadow-overlay max-lg:not-in-data-[mobile-open=true]:-translate-x-full max-lg:rtl:not-in-data-[mobile-open=true]:translate-x-full max-lg:not-in-data-[mobile-open=true]:invisible max-lg:in-data-[mobile-open=true]:translate-x-0 max-lg:in-data-[mobile-open=true]:visible max-lg:[transition:transform_var(--svadmin-motion-standard)_var(--svadmin-motion-easing),visibility_var(--svadmin-motion-standard)] flex min-h-0 min-w-0 flex-col overflow-y-auto overscroll-contain border-e border-[var(--sidebar-border,var(--border))] bg-[var(--sidebar,var(--card))] pb-[env(safe-area-inset-bottom,0px)] text-[var(--sidebar-foreground,var(--foreground))] data-[sidebar-footer=true]:overflow-clip lg:data-[sidebar-footer=true]:sticky lg:data-[sidebar-footer=true]:top-0 lg:data-[sidebar-footer=true]:max-h-[calc(100dvh-var(--svadmin-shell-topbar-h))]', slotMap.classes.sidebar)}
      style={slotMap.styles.sidebar}
      aria-label={resolvedLabel}
      data-slot="app-shell-sidebar"
      data-sidebar-footer={sidebarFooter ? 'true' : undefined}
    >
      <div
        class={cn(
          'svadmin-app-shell__sidebar-inner flex min-w-0 flex-1 flex-col gap-sv-2 px-sv-2 py-sv-3',
          sidebarFooter && 'min-h-0 overflow-y-auto overscroll-contain',
        )}
      >{@render sidebar()}</div>
      {#if sidebarFooter}
        <div class="min-w-0 shrink-0 border-t border-sidebar-border px-sv-2 py-sv-3" data-slot="app-shell-sidebar-footer">
          {@render sidebarFooter()}
        </div>
      {/if}
    </nav>
    <button
      type="button"
      class={mobileOpen ? 'fixed inset-x-0 bottom-0 top-[var(--svadmin-shell-topbar-h)] z-40 block cursor-pointer border-0 bg-foreground opacity-[0.28] lg:hidden' : 'hidden'}
      tabindex="-1"
      aria-hidden="true"
      data-slot="app-shell-scrim"
      onclick={closeMobileNav}
    ></button>
  {/if}

  <main
    id={mainId}
    class={cn(
      'svadmin-app-shell__main [grid-area:main] flex min-h-0 min-w-0 flex-col focus-visible:outline-none',
      scrollOwner === 'main' && 'overflow-auto overscroll-contain',
      slotMap.classes.main,
    )}
    style={slotMap.styles.main}
    tabindex="-1"
  >
    <div class="svadmin-app-shell__body max-sm:has-[>.svadmin-app-shell__content>[data-svadmin-component=PageContainer]]:p-0 max-sm:has-[>.svadmin-app-shell__content>[data-svadmin-component=PageContainer]]:pb-[env(safe-area-inset-bottom,0px)] mx-auto grid w-full min-w-0 max-w-[var(--svadmin-shell-max)] grid-cols-[minmax(0,1fr)] items-start gap-[var(--svadmin-section-gap)] pt-[var(--svadmin-shell-gutter)] pb-[max(var(--svadmin-shell-gutter),env(safe-area-inset-bottom,0px))] ps-[max(var(--svadmin-shell-gutter),env(safe-area-inset-left,0px))] pe-[max(var(--svadmin-shell-gutter),env(safe-area-inset-right,0px))] lg:in-data-[aside=true]:grid-cols-[minmax(0,1fr)_minmax(0,var(--svadmin-shell-aside-w))]" data-slot="app-shell-body">
      <div class="svadmin-app-shell__content grid min-w-0 gap-[var(--svadmin-section-gap)]" data-slot="app-shell-content">
        {@render children()}
      </div>
      {#if aside}
        <aside class="grid min-w-0 gap-[var(--svadmin-section-gap)]" data-slot="app-shell-aside">{@render aside()}</aside>
      {/if}
    </div>
  </main>

  {#if footer}
    <footer
      class={cn(
        'svadmin-app-shell__footer [grid-area:footer] mx-auto flex w-full max-w-[var(--svadmin-shell-max)] flex-wrap items-center justify-between gap-sv-2 border-t border-border pt-[var(--svadmin-space-3)] pb-[max(var(--svadmin-space-3),env(safe-area-inset-bottom,0px))] ps-[max(var(--svadmin-shell-gutter),env(safe-area-inset-left,0px))] pe-[max(var(--svadmin-shell-gutter),env(safe-area-inset-right,0px))] text-sv-caption text-muted-foreground',
        slotMap.classes.footer,
      )}
      style={slotMap.styles.footer}
      data-slot="app-shell-footer"
    >{@render footer()}</footer>
  {/if}
</div>
