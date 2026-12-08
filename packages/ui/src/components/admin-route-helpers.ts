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
  readonly access?: CustomRouteAccessConfig | false;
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

/** 递归判断菜单项或其任意层级子菜单是否命中当前路径。 */
export function hasActiveMenuDescendant(
  item: MenuItem,
  currentPath: string,
): boolean {
  if (isMenuPathActive(item.href, currentPath)) return true;
  return item.children?.some((child) => hasActiveMenuDescendant(child, currentPath)) ?? false;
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
