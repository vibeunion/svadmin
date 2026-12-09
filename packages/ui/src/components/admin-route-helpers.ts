import type { MenuItem, ResourceDefinition } from '@svadmin/core';
import { matchRoute } from '@svadmin/core/router';
import { parseContractRouteId } from '@svadmin/core/schema';
import { ADMIN_ROUTES } from '../router-state.svelte.js';
import type { CustomRouteAccessConfig } from './custom-route-access.js';
import { normalizeNavPath } from './custom-route-access.js';
import type { Component as PageComponent } from 'svelte';

export interface AdminPageRouteLike {
  readonly path: string;
  readonly component: PageComponent<{ route: string; params: Record<string, string | undefined> }>;
  readonly title?: string;
  readonly access?: CustomRouteAccessConfig | string | readonly string[] | false;
  readonly layout?: boolean;
}

export function deriveResourceMenuItems(
  resources: readonly ResourceDefinition[],
  homeLabel: string,
): MenuItem[] {
  const items: MenuItem[] = [{ name: 'home', label: homeLabel, icon: 'dashboard', href: '/' }];
  const groupMap = new Map<string, MenuItem[]>();
  for (const resource of resources) {
    const leaf: MenuItem = {
      name: resource.name,
      label: resource.label,
      href: `/${resource.name}`,
      ...(typeof resource.icon === 'string' || resource.icon ? { icon: resource.icon } : {}),
      meta: { resource: resource.name, action: 'list' },
    };
    if (resource.group) {
      const list = groupMap.get(resource.group) ?? [];
      list.push(leaf);
      groupMap.set(resource.group, list);
    } else {
      items.push(leaf);
    }
  }
  for (const [groupName, children] of groupMap.entries()) {
    items.push({ name: `group-${groupName}`, label: groupName, icon: 'folder', children });
  }
  return items;
}

export function promoteFlatMenuItems(items: readonly MenuItem[]): MenuItem[] {
  return items.flatMap((item) => (item.children?.length ? item.children : [item]));
}

/** 处理节点级 flatMenu（向上铺平子菜单）与 hideChildrenInMenu（隐藏子菜单仅保留父级入口）。 */
export function transformSidebarMenuItems(items: readonly MenuItem[]): MenuItem[] {
  const result: MenuItem[] = [];
  for (const item of items) {
    if (item.flatMenu && item.children?.length) {
      result.push(...transformSidebarMenuItems(item.children));
      continue;
    }
    if (item.hideChildrenInMenu) {
      const nextItem: MenuItem = { ...item };
      delete nextItem.children;
      result.push(nextItem);
      continue;
    }
    if (item.children?.length) {
      result.push({ ...item, children: transformSidebarMenuItems(item.children) });
      continue;
    }
    result.push(item);
  }
  return result;
}

export function resolveFirstMenuHref(item: MenuItem): string | undefined {
  if (item.href) return item.href;
  if (!item.children?.length) return undefined;
  for (const child of item.children) {
    const nested = resolveFirstMenuHref(child);
    if (nested) return nested;
  }
  return undefined;
}

export interface ResolvedAdminRouteState {
  readonly path: string;
  readonly route: string;
  readonly params: Record<string, string | undefined>;
  readonly customRouteMatch?: {
    readonly candidate: AdminPageRouteLike;
    readonly params: Record<string, string | undefined>;
  };
  readonly resourceName?: string;
  readonly recordId?: string | number;
  readonly recordInvalid: boolean;
  readonly hasRouteResource: boolean;
}

const BUILTIN_ADMIN_ROUTE_PREFIXES = ['/public-profile', '/account/', '/network/', '/settings'] as const;

export function isBuiltinAdminRoute(route: string): boolean {
  return BUILTIN_ADMIN_ROUTE_PREFIXES.some((prefix) => route === prefix || route.startsWith(prefix));
}

export function normalizePathnameOnly(path: string): string {
  return normalizeNavPath(path) || '/';
}

export function isMenuPathActive(itemHref: string | undefined, currentPath: string): boolean {
  if (!itemHref) return false;
  const baseHref = normalizePathnameOnly(itemHref);
  const baseCurrentPath = normalizePathnameOnly(currentPath);
  if (baseHref === '/') return baseCurrentPath === '/';
  return (
    baseCurrentPath === baseHref ||
    baseCurrentPath.startsWith(`${baseHref}/`)
  );
}

/** 递归判断菜单项或其任意层级子菜单是否命中当前路径或 parentKeys 激活集。 */
export function hasActiveMenuDescendant(
  item: MenuItem,
  currentPath: string,
  activeParentKeys?: ReadonlySet<string>,
): boolean {
  if (activeParentKeys?.has(item.name)) return true;
  if (isMenuPathActive(item.href, currentPath)) return true;
  return item.children?.some((child) => hasActiveMenuDescendant(child, currentPath, activeParentKeys)) ?? false;
}

function findMatchingDescendantHref(item: MenuItem, targetKeys: ReadonlySet<string>): string | undefined {
  if (targetKeys.has(item.name) && item.href) return item.href;
  for (const child of item.children ?? []) {
    const found = findMatchingDescendantHref(child, targetKeys);
    if (found) return found;
  }
  return undefined;
}

/** 精确优先、否则按段边界最长前缀匹配菜单路径链，用于详情/编辑等派生路由的面包屑。 */
export function findMenuTrailByPrefix(
  items: readonly MenuItem[],
  currentPath: string,
): { readonly trail: MenuItem[]; readonly matchedHref: string; readonly exact: boolean } | undefined {
  const target = normalizePathnameOnly(currentPath);
  let best:
    | { readonly score: number; readonly trail: MenuItem[]; readonly matchedHref: string; readonly exact: boolean }
    | undefined;

  function visit(nodes: readonly MenuItem[], ancestors: MenuItem[]) {
    for (const item of nodes) {
      const trail = [...ancestors, item];
      if (item.href) {
        const href = normalizePathnameOnly(item.href);
        const exact = href === target;
        const prefix = href !== '/' && target.startsWith(`${href}/`);
        if (exact || prefix) {
          const score = (exact ? 1_000_000 : 0) + href.length;
          if (!best || score > best.score) {
            best = { score, trail, matchedHref: href, exact };
          }
        }
      }
      if (item.children?.length) visit(item.children, trail);
    }
  }

  visit(items, []);
  return best
    ? { trail: best.trail, matchedHref: best.matchedHref, exact: best.exact }
    : undefined;
}

export function resolveActiveParentKeys(
  items: readonly MenuItem[] | undefined,
  currentPath: string,
): Set<string> {
  if (!items?.length) return new Set();
  const match = findMenuTrailByPrefix(items, currentPath);
  const leaf = match?.trail[match.trail.length - 1];
  return new Set(leaf?.parentKeys ?? []);
}

/** 为 hideChildrenInMenu 父节点及 parentKeys 关联节点计算供 SidebarItem 高亮的等效路径。 */
export function resolveSidebarItemPath(
  item: MenuItem,
  currentPath: string,
  fullMenu: readonly MenuItem[] | undefined,
): string {
  if (hasActiveMenuDescendant(item, currentPath)) return currentPath;
  if (!fullMenu?.length) return currentPath;
  const trailMatch = findMenuTrailByPrefix(fullMenu, currentPath);
  if (!trailMatch) return currentPath;
  if (item.href && trailMatch.trail.some((node) => node.name === item.name)) {
    return item.href;
  }
  const leaf = trailMatch.trail[trailMatch.trail.length - 1];
  if (leaf?.parentKeys?.length) {
    const matchedHref = findMatchingDescendantHref(item, new Set(leaf.parentKeys));
    if (matchedHref) return matchedHref;
  }
  return currentPath;
}

export function resolveRouteStateForPath(
  rawPath: string,
  resources: readonly ResourceDefinition[],
  pageRoutes?: readonly AdminPageRouteLike[],
  overrideParams?: Record<string, string | undefined>,
): ResolvedAdminRouteState {
  const path = rawPath || '/';
  const match = matchRoute(path, ADMIN_ROUTES);
  const route = match?.route ?? '/';
  const params: Record<string, string | undefined> = {
    ...(match?.params ?? {}),
    ...(overrideParams ?? {}),
  };

  let customRouteMatch: ResolvedAdminRouteState['customRouteMatch'];
  if (pageRoutes?.length) {
    for (const candidate of pageRoutes) {
      const custom = matchRoute(path, [candidate.path]);
      if (custom) {
        customRouteMatch = { candidate, params: custom.params };
        break;
      }
    }
  }

  const resourceName = params['resource'];
  const resource = resourceName
    ? resources.find((candidate) => candidate.name === resourceName)
    : undefined;
  const hasRouteResource = resource !== undefined;

  let recordId: string | number | undefined = params['id'];
  let recordInvalid = false;
  if (recordId !== undefined && resource?.contract) {
    try {
      recordId = parseContractRouteId(resource.contract, recordId);
    } catch {
      recordId = undefined;
      recordInvalid = true;
    }
  }

  return {
    path,
    route,
    params,
    ...(customRouteMatch ? { customRouteMatch } : {}),
    ...(resourceName !== undefined ? { resourceName } : {}),
    ...(recordId !== undefined ? { recordId } : {}),
    recordInvalid,
    hasRouteResource,
  };
}

export function resolveAdminDocumentTitle(options: {
  route: string;
  path?: string;
  params: Record<string, string | undefined>;
  resources: readonly ResourceDefinition[];
  customRouteMatch?: ResolvedAdminRouteState['customRouteMatch'];
  title: string;
  t: (key: string) => string;
}): string {
  const { route, path, params, resources, customRouteMatch, title, t } = options;
  const resource = params['resource']
    ? resources.find((candidate) => candidate.name === params['resource'])
    : undefined;

  let pageLabel: string;
  if (resource) {
    const baseLabel = resource.label || resource.name;
    if (route.endsWith('/create')) {
      pageLabel = `${t('common.create')} · ${baseLabel}`;
    } else if (route.includes('/edit/')) {
      pageLabel = `${t('common.edit')} · ${baseLabel}`;
    } else if (route.includes('/show/') || route === '/:resource/:id') {
      pageLabel = `${t('common.detail')} · ${baseLabel}`;
    } else if (route.includes('/clone/')) {
      pageLabel = `${t('common.clone')} · ${baseLabel}`;
    } else {
      pageLabel = baseLabel;
    }
  } else if (customRouteMatch) {
    pageLabel = customRouteMatch.candidate.title || customRouteMatch.candidate.path;
  } else if (route.startsWith('/settings') || route === '/account/:tab') {
    const tab = params['tab'] === 'api-keys'
      ? 'api'
      : params['tab'] === 'audit-logs'
        ? 'audit'
        : params['tab'] ?? 'profile';
    const labels: Record<string, string> = {
      profile: t('settings.profile'),
      appearance: t('settings.appearance'),
      notifications: t('settings.notifications'),
      security: t('settings.security'),
      roles: t('settings.rolesAndPermissions'),
      integrations: t('settings.integrations'),
      api: t('settings.api'),
      audit: t('settings.auditLogs'),
      about: t('settings.about'),
    };
    pageLabel = labels[tab] ?? t('settings.title');
  } else if (route.startsWith('/account/')) {
    const seg = (path ?? route).split('/').filter(Boolean).pop() ?? 'account';
    pageLabel = seg.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  } else if (route.startsWith('/public-profile')) {
    pageLabel = t('settings.profile');
  } else if (route.startsWith('/network')) {
    const seg = (path ?? route).split('/').filter(Boolean).pop() ?? 'network';
    pageLabel = seg.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  } else if (route === '/login') {
    pageLabel = t('auth.login');
  } else if (route === '/' || route === '/inventory-dashboard') {
    pageLabel = t('common.dashboard');
  } else {
    pageLabel = t('common.pageNotFound');
  }

  return pageLabel && pageLabel !== title ? `${pageLabel} - ${title}` : title;
}

export function isRegisterResultPath(route: string, path: string, resourceParam?: string): boolean {
  return path.split('?')[0] === '/register-result'
    || (route === '/:resource' && resourceParam === 'register-result');
}

export function isPublicAuthOrSystemRoute(currentRoute: string, currentPath: string): boolean {
  if (currentPath.split('?')[0] === '/register-result') return true;
  return currentRoute === '/login'
    || currentRoute === '/register'
    || currentRoute === '/forgot-password'
    || currentRoute === '/update-password'
    || currentRoute === '/authentication/error-404'
    || currentRoute === '/authentication/error-500'
    || currentRoute === '/404'
    || currentRoute === '/500';
}
