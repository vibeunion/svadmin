<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

  import { captureAdminContext, getResources, type MenuItem } from '@svadmin/core';
  import { getPath } from '../router-state.svelte.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';

  import { ChevronDown } from '@lucide/svelte';
  import * as Breadcrumb from './ui/breadcrumb/index.js';
  import * as DropdownMenu from './ui/dropdown-menu/index.js';
  import { findMenuTrailByPrefix, normalizePathnameOnly } from './admin-route-helpers.js';

  export interface BreadcrumbMenuItem {
    label: string;
    href?: string;
    disabled?: boolean;
  }

  export interface BreadcrumbItem {
    label?: string;
    breadcrumbName?: string;
    href?: string;
    path?: string;
    hideInBreadcrumb?: boolean;
    droplist?: BreadcrumbMenuItem[];
    menu?: BreadcrumbMenuItem[];
  }

  const i18n = useTranslation();

  const adminContext = captureAdminContext();
  const resources = $derived((() => { try { return getResources(); } catch { return []; } })());

  let {
    items: explicitItems,
    routes,
    menu,
    separator = 'slash',
    maxItems = 0,
    maxCount,
    class: className = 'svadmin-breadcrumbs--spaced',
  }: {
    items?: BreadcrumbItem[] | undefined;
    routes?: BreadcrumbItem[] | undefined;
    menu?: MenuItem[] | undefined;
    separator?: 'slash' | 'arrow' | string;
    maxItems?: number;
    maxCount?: number;
    class?: string;
  } = $props();

  const resolvedMaxItems = $derived(maxCount ?? maxItems);
  const effectiveItems = $derived(explicitItems ?? routes);

  interface Crumb { label: string; href?: string; hidden?: boolean; children?: Crumb[]; droplist?: BreadcrumbMenuItem[]; }

  // 仅复用 AdminApp 明确支持的成员页别名，宿主精确菜单项始终优先。
  const memberAliases: Readonly<Record<string, string>> = {
    '/account/members-starter': '/account/members/members-starter',
    '/account/team-members': '/account/members/team-members',
  };

  function normalizePath(path: string): string {
    return normalizePathnameOnly(path);
  }

  function appendSegmentCrumbs(
    segments: string[],
    basePath: string,
    resourceNames: string[],
    result: Crumb[],
  ): void {
    let currentPath = basePath;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (seg === undefined) continue;
      currentPath += `/${seg}`;

      if (resourceNames.includes(seg)) {
        const res = resources.find((r) => r.name === seg);
        if (res) {
          result.push({ label: res.label, href: adminContext.formatLink(currentPath) });
        }
      } else if (seg === 'create') {
        result.push({ label: i18n.t('common.create') ?? 'Create', href: adminContext.formatLink(currentPath) });
      } else if (['edit', 'show', 'clone'].includes(seg) && segments[i + 1]) {
        const actionLabel = seg === 'edit' ? (i18n.t('common.edit') ?? 'Edit') :
          seg === 'show' ? (i18n.t('common.detail') ?? 'Details') :
            (i18n.t('common.clone') ?? 'Clone');
        const id = segments[i + 1];
        currentPath += `/${id}`;
        result.push({ label: `${actionLabel} #${id}`, href: adminContext.formatLink(currentPath) });
        i++;
      } else if (seg === 'settings') {
        result.push({ label: i18n.t('settings.title') ?? 'Settings', href: adminContext.formatLink(currentPath) });
      } else if (i > 0 && segments[i - 1] === 'settings') {
        result.push({ label: seg.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()), href: adminContext.formatLink(currentPath) });
      } else if (i > 0 && resourceNames.some((name) => name === segments[i - 1])) {
        result.push({ label: `#${seg}`, href: adminContext.formatLink(currentPath) });
      }
    }
  }

  const crumbs = $derived.by<Crumb[]>(() => {
    if (effectiveItems && effectiveItems.length > 0) {
      // exactOptionalPropertyTypes: 不把 undefined 塞进可选 href。
      return effectiveItems
        .filter((item) => !item.hideInBreadcrumb)
        .map((item) => {
          const itemLabel = item.label ?? item.breadcrumbName ?? '';
          const itemHref = item.href ?? item.path;
          const itemDroplist = item.droplist ?? item.menu;
          return {
            label: itemLabel,
            ...(itemHref === undefined ? {} : { href: itemHref }),
            ...(itemDroplist && itemDroplist.length > 0 ? { droplist: itemDroplist } : {}),
          };
        });
    }

    const result: Crumb[] = [{ label: i18n.t('common.home') ?? 'Home', href: adminContext.formatLink('/') }];
    const currentPathname = normalizePath(getPath());
    if (currentPathname === '/') return result;

    const canonicalPath = memberAliases[currentPathname];
    const menuMatch = menu
      ? findMenuTrailByPrefix(menu, currentPathname)
        ?? (canonicalPath ? findMenuTrailByPrefix(menu, canonicalPath) : undefined)
      : undefined;
    const resourceNames = resources.map((r) => r.name);
    if (menuMatch) {
      for (const item of menuMatch.trail) {
        if (item.hideInBreadcrumb) continue;
        result.push(definedOptions({
          label: item.label ?? item.name,
          href: item.href ? adminContext.formatLink(normalizePath(item.href)) : undefined,
        }));
      }
      if (!menuMatch.exact) {
        const matchedBase = menuMatch.matchedHref === '/' ? '' : menuMatch.matchedHref;
        const remainder = (canonicalPath ?? currentPathname).slice(matchedBase.length).split('/').filter(Boolean);
        appendSegmentCrumbs(remainder, matchedBase, resourceNames, result);
      }
      return result;
    }

    const path = currentPathname.replace(/^\//, '');
    const segments = path.split('/').filter(Boolean);
    appendSegmentCrumbs(segments, '', resourceNames, result);
    return result;
  });

  const displayCrumbs = $derived.by<Crumb[]>(() => {
    if (resolvedMaxItems < 3 || crumbs.length <= resolvedMaxItems) return crumbs;
    const first = crumbs[0];
    const last = crumbs[crumbs.length - 1];
    if (!first || !last) return crumbs;
    return [
      first,
      { label: '…', hidden: true, children: crumbs.slice(1, -1) },
      last,
    ];
  });
</script>

{#if effectiveItems ? crumbs.length > 0 : crumbs.length > 1}
  <Breadcrumb.Root class={cn('svadmin-breadcrumbs', className)}>
    <Breadcrumb.List>
      {#each displayCrumbs as crumb, i (`${crumb.label}-${i}`)}
        {#if i > 0}
          <Breadcrumb.Separator {separator} />
        {/if}
        <Breadcrumb.Item>
          <span class="svadmin-breadcrumbs__item svadmin-page-enter" style="animation-duration: 0.2s;">
          {#if crumb.hidden}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger
                class="svadmin-breadcrumbs__ellipsis"
                aria-label="Show hidden breadcrumbs"
              >
                <Breadcrumb.Ellipsis />
              </DropdownMenu.Trigger>
              <DropdownMenu.Content align="start" class="min-w-40">
                {#each crumb.children ?? [] as child (child.label)}
                  <DropdownMenu.Item class="p-0">
                    {#if child.href}
                      <a class="block w-full px-2 py-1.5 text-sm" href={child.href}>{child.label}</a>
                    {:else}
                      <span class="block px-2 py-1.5 text-sm text-muted-foreground">{child.label}</span>
                    {/if}
                  </DropdownMenu.Item>
                {/each}
              </DropdownMenu.Content>
            </DropdownMenu.Root>
          {:else if crumb.droplist && crumb.droplist.length > 0}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger class="svadmin-breadcrumbs__dropdown inline-flex items-center gap-1 hover:text-foreground" data-breadcrumb-droplist={crumb.label}>
                {#if i === displayCrumbs.length - 1}
                  <Breadcrumb.Page>{crumb.label}</Breadcrumb.Page>
                {:else if crumb.href}
                  <Breadcrumb.Link href={crumb.href}>{crumb.label}</Breadcrumb.Link>
                {:else}
                  <span class="svadmin-breadcrumbs__label">{crumb.label}</span>
                {/if}
                <ChevronDown class="size-3 opacity-60" aria-hidden="true" />
              </DropdownMenu.Trigger>
              <DropdownMenu.Content align="start" class="min-w-40">
                {#each crumb.droplist as entry (entry.label)}
                  <DropdownMenu.Item disabled={entry.disabled ?? false} class="p-0">
                    {#if entry.href}
                      <a class="block w-full px-2 py-1.5 text-sm" href={entry.href}>{entry.label}</a>
                    {:else}
                      <span class="block px-2 py-1.5 text-sm">{entry.label}</span>
                    {/if}
                  </DropdownMenu.Item>
                {/each}
              </DropdownMenu.Content>
            </DropdownMenu.Root>
          {:else if i === displayCrumbs.length - 1}
            <Breadcrumb.Page>{crumb.label}</Breadcrumb.Page>
          {:else if crumb.href}
            <Breadcrumb.Link href={crumb.href}>{crumb.label}</Breadcrumb.Link>
          {:else}
            <span class="svadmin-breadcrumbs__label">{crumb.label}</span>
          {/if}
          </span>
        </Breadcrumb.Item>
      {/each}
    </Breadcrumb.List>
  </Breadcrumb.Root>
{/if}
