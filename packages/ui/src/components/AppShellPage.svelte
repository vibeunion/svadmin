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

<a class="svadmin-app-shell__skip" href="#{mainId}" onclick={focusMain}>{resolvedSkipLabel}</a>

<div
  class={cn('svadmin-app-shell', slotMap.classes.root, className)}
  style={slotMap.styles.root}
  data-sidebar={sidebar ? 'true' : undefined}
  data-aside={aside ? 'true' : undefined}
  data-collapsed={collapsed ? 'true' : undefined}
  data-mobile-open={mobileOpen ? 'true' : undefined}
  data-width={width}
  data-scroll-owner={scrollOwner}
>
  <header class={cn("svadmin-app-shell__topbar", slotMap.classes.header)} style={slotMap.styles.header} data-slot="app-shell-topbar">
    {#if sidebar}
      <button
        type="button"
        class="svadmin-app-shell__mobile-toggle h-[var(--svadmin-control-h)] w-[var(--svadmin-control-h)] shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-muted focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring"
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
      <div class="svadmin-app-shell__topbar-start">{@render topbarStart()}</div>
    {/if}
    <div class="svadmin-app-shell__topbar-main">{@render topbar?.()}</div>
    {#if topbarEnd}
      <div class="svadmin-app-shell__topbar-end">{@render topbarEnd()}</div>
    {/if}
  </header>

  {#if sidebar}
    <nav
      id={sidebarId}
      class={cn("svadmin-app-shell__sidebar", slotMap.classes.sidebar)}
      style={slotMap.styles.sidebar}
      aria-label={resolvedLabel}
      data-slot="app-shell-sidebar"
      data-sidebar-footer={sidebarFooter ? 'true' : undefined}
    >
      <div class="svadmin-app-shell__sidebar-inner">{@render sidebar()}</div>
      {#if sidebarFooter}
        <div class="svadmin-app-shell__sidebar-footer" data-slot="app-shell-sidebar-footer">
          {@render sidebarFooter()}
        </div>
      {/if}
    </nav>
    <button
      type="button"
      class="svadmin-app-shell__scrim"
      tabindex="-1"
      aria-hidden="true"
      data-slot="app-shell-scrim"
      onclick={closeMobileNav}
    ></button>
  {/if}

  <main id={mainId} class={cn("svadmin-app-shell__main focus-visible:outline-none", slotMap.classes.main)} style={slotMap.styles.main} tabindex="-1">
    <div class="svadmin-app-shell__body" data-slot="app-shell-body">
      <div class="svadmin-app-shell__content" data-slot="app-shell-content">
        {@render children()}
      </div>
      {#if aside}
        <aside class="svadmin-app-shell__aside" data-slot="app-shell-aside">{@render aside()}</aside>
      {/if}
    </div>
  </main>

  {#if footer}
    <footer class={cn("svadmin-app-shell__footer", slotMap.classes.footer)} style={slotMap.styles.footer} data-slot="app-shell-footer">{@render footer()}</footer>
  {/if}
</div>
