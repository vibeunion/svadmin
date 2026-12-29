<script lang="ts">
  import { untrack } from 'svelte';
  import { captureAdminContext, type MenuItem } from '@svadmin/core';
  import { resolveIcon } from '../icons.js';
  import { ChevronRight, PanelLeftClose, PanelLeftOpen, Settings } from '@lucide/svelte';
  import * as Tooltip from './ui/tooltip/index.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { resolveFirstMenuHref } from './admin-route-helpers.js';
  import { resolveLocalizedText } from './layout-nav-helpers.svelte.js';

  interface Props {
    items: MenuItem[];
    activeRootName?: string | null;
    onSelectRoot: (item: MenuItem) => void;
    onSelectItem?: ((item: MenuItem, root: MenuItem) => void) | undefined;
    label?: string;
    collapsed?: boolean;
    flyoutOnHover?: boolean;
    showFlyoutToggle?: boolean;
    showGroupTitles?: boolean;
  }

  let {
    items,
    activeRootName = null,
    onSelectRoot,
    onSelectItem,
    label = 'Primary navigation',
    collapsed = $bindable(true),
    flyoutOnHover = true,
    showFlyoutToggle = true,
    showGroupTitles = true,
  }: Props = $props();

  const i18n = useTranslation();
  const adminContext = captureAdminContext();
  let hoverFlyoutEnabled = $state(untrack(() => flyoutOnHover));
  let hoveredRootName = $state<string | null>(null);

  function resolveItemLabel(item: MenuItem): string {
    return item.label ?? i18n.t(`menu.${item.name}`);
  }

  function resolveItemGroup(item: MenuItem): string | undefined {
    const meta = item.meta as { group?: string; groupTitle?: string } | undefined;
    return meta?.groupTitle ?? meta?.group;
  }

  const groupedSections = $derived.by(() => {
    const sections: Array<{ group: string | null; items: MenuItem[] }> = [];
    const byGroup = new Map<string | null, MenuItem[]>();
    for (const item of items) {
      if (item.meta?.hidden) continue;
      const group = resolveItemGroup(item) ?? null;
      let list = byGroup.get(group);
      if (!list) {
        list = [];
        byGroup.set(group, list);
        sections.push({ group, items: list });
      }
      list.push(item);
    }
    return sections;
  });

  function handleChildClick(child: MenuItem, root: MenuItem): void {
    hoveredRootName = null;
    onSelectRoot(root);
    if (onSelectItem) {
      onSelectItem(child, root);
      return;
    }
    const href = resolveFirstMenuHref(child);
    if (href) void adminContext.navigate(href);
  }

  const flyoutToggleLabel = $derived(
    hoverFlyoutEnabled
      ? resolveLocalizedText(i18n, 'splitRail.disableFlyout', 'Disable hover flyout menu', '关闭悬停弹出子菜单')
      : resolveLocalizedText(i18n, 'splitRail.enableFlyout', 'Enable hover flyout menu', '开启悬停弹出子菜单'),
  );
</script>

<nav
  data-svadmin-split-rail
  data-split-collapsed={collapsed ? 'true' : 'false'}
  data-split-flyout-enabled={hoverFlyoutEnabled ? 'true' : 'false'}
  aria-label={label}
  class="svadmin-split-rail print:hidden flex shrink-0 flex-col items-center gap-2 border-e border-sidebar-border bg-sidebar text-sidebar-foreground py-4 px-2 {collapsed ? 'w-16' : 'w-28'}"
>
  <div class="flex flex-1 w-full flex-col items-center gap-2 overflow-y-auto overflow-x-visible">
    {#each groupedSections as section, sIdx (section.group ?? `section-${sIdx}`)}
      {#if section.group && showGroupTitles}
        {#if !collapsed}
          <div
            data-split-group-title={section.group}
            class="w-full px-1.5 pt-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/50 truncate"
          >
            {section.group}
          </div>
        {:else if sIdx > 0}
          <div
            data-split-group-divider={section.group}
            title={section.group}
            aria-label={section.group}
            class="my-0.5 h-px w-8 bg-border/60"
          ></div>
        {/if}
      {/if}
      {#each section.items as item (item.name)}
        {@const active = activeRootName === item.name}
        {@const ItemIcon = (typeof item.icon === 'string' ? resolveIcon(item.icon, Settings) : item.icon) ?? resolveIcon(item.name, Settings) ?? Settings}
        {@const itemLabel = resolveItemLabel(item)}
        {@const visibleChildren = (item.children ?? []).filter((c) => !c.meta?.hidden)}
        {@const showFlyout = hoverFlyoutEnabled && visibleChildren.length > 0 && hoveredRootName === item.name}
        <div
          class="relative flex w-full justify-center"
          role="none"
          onmouseenter={() => { if (hoverFlyoutEnabled && visibleChildren.length > 0) hoveredRootName = item.name; }}
          onmouseleave={() => { if (hoveredRootName === item.name) hoveredRootName = null; }}
          onfocusin={() => { if (hoverFlyoutEnabled && visibleChildren.length > 0) hoveredRootName = item.name; }}
          onfocusout={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null) && hoveredRootName === item.name) {
              hoveredRootName = null;
            }
          }}
        >
          <Tooltip.Root>
            <Tooltip.Trigger>
              {#snippet child({ props })}
                <button
                  {...props}
                  type="button"
                  class="svadmin-split-rail__item flex {collapsed ? 'h-11 w-11 flex-col justify-center gap-0.5' : 'h-10 w-full flex-row justify-start gap-2 px-2'} items-center rounded-lg text-[10px] font-medium transition-colors in-data-[svadmin-navigation-theme=dark]:text-sidebar-foreground in-data-[svadmin-navigation-theme=dark]:hover:bg-sidebar-accent in-data-[svadmin-navigation-theme=dark]:hover:text-sidebar-accent-foreground in-data-[svadmin-navigation-theme=dark]:data-[active=true]:bg-sidebar-accent in-data-[svadmin-navigation-theme=dark]:data-[active=true]:text-sidebar-accent-foreground in-data-[svadmin-navigation-theme=dark-sider]:text-sidebar-foreground in-data-[svadmin-navigation-theme=dark-sider]:hover:bg-[var(--svadmin-menu-dark-hover)] in-data-[svadmin-navigation-theme=dark-sider]:hover:text-[var(--svadmin-text-white,Canvas)] in-data-[svadmin-navigation-theme=dark-sider]:data-[active=true]:bg-[color-mix(in_srgb,var(--primary)_24%,var(--svadmin-menu-dark-bg))] in-data-[svadmin-navigation-theme=dark-sider]:data-[active=true]:text-[var(--svadmin-text-white,Canvas)] in-data-[svadmin-navigation-theme=dark-sider]:data-[active=true]:[&_svg]:text-[var(--primary-5,var(--primary))] {active ? 'bg-sidebar-accent text-primary shadow-xs' : 'text-sidebar-foreground/65 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'}"
                  aria-label={itemLabel}
                  aria-current={active ? 'page' : undefined}
                  aria-haspopup={hoverFlyoutEnabled && visibleChildren.length > 0 ? 'menu' : undefined}
                  aria-expanded={hoverFlyoutEnabled && visibleChildren.length > 0 ? showFlyout : undefined}
                  data-active={active ? 'true' : undefined}
                  data-split-root={item.name}
                  onclick={() => onSelectRoot(item)}
                >
                  <ItemIcon class="h-4 w-4 shrink-0" />
                  <span class="max-w-full truncate px-0.5 leading-none">{itemLabel}</span>
                </button>
              {/snippet}
            </Tooltip.Trigger>
            {#if !showFlyout}
              <Tooltip.Content side="right">{itemLabel}</Tooltip.Content>
            {/if}
          </Tooltip.Root>
          {#if showFlyout}
            <div
              role="menu"
              aria-label={itemLabel}
              data-svadmin-split-flyout={item.name}
              class="absolute start-full top-0 z-50 ms-1.5 min-w-44 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
            >
              <div class="px-2 py-1 text-xs font-semibold text-foreground border-b border-border/50 mb-1" data-svadmin-split-flyout-title>
                {itemLabel}
              </div>
              {#each visibleChildren as child (child.name)}
                {@const grandChildren = (child.children ?? []).filter((g) => !g.meta?.hidden)}
                {#if grandChildren.length > 0}
                  <div class="mt-1.5 first:mt-0" data-svadmin-split-flyout-group={child.name}>
                    <div class="px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                      {resolveItemLabel(child)}
                    </div>
                    {#each grandChildren as leaf (leaf.name)}
                      <button
                        type="button"
                        role="menuitem"
                        class="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs text-start text-popover-foreground hover:bg-accent/60"
                        onclick={() => handleChildClick(leaf, item)}
                      >
                        <span class="truncate">{resolveItemLabel(leaf)}</span>
                      </button>
                    {/each}
                  </div>
                {:else}
                  <button
                    type="button"
                    role="menuitem"
                    class="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs text-start text-popover-foreground hover:bg-accent/60"
                    onclick={() => handleChildClick(child, item)}
                  >
                    <span class="truncate">{resolveItemLabel(child)}</span>
                    <ChevronRight class="h-3 w-3 shrink-0 opacity-40" aria-hidden="true" />
                  </button>
                {/if}
              {/each}
            </div>
          {/if}
        </div>
      {/each}
    {/each}
  </div>
  {#if showFlyoutToggle}
    <button
      type="button"
      data-svadmin-split-flyout-toggle
      aria-pressed={hoverFlyoutEnabled}
      aria-label={flyoutToggleLabel}
      title={flyoutToggleLabel}
      class="flex h-8 w-8 items-center justify-center rounded-md text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors"
      onclick={() => {
        hoverFlyoutEnabled = !hoverFlyoutEnabled;
        if (!hoverFlyoutEnabled) hoveredRootName = null;
      }}
    >
      {#if hoverFlyoutEnabled}
        <PanelLeftClose class="h-4 w-4" aria-hidden="true" />
      {:else}
        <PanelLeftOpen class="h-4 w-4" aria-hidden="true" />
      {/if}
    </button>
  {/if}
</nav>
