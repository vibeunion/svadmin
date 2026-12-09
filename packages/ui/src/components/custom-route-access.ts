import type { AccessMap, MenuItem } from '@svadmin/core';

export interface SyncAccessRequirement {
  readonly access?: string | readonly string[];
  readonly accessAll?: readonly string[];
  readonly accessAny?: readonly string[];
}

/** 自定义页面的直接访问权限。与菜单 `meta.resource` / `meta.action` 或 `useAccess()` 权限键共用。 */
export interface CustomRouteAccessConfig extends SyncAccessRequirement {
  readonly resource?: string;
  /** 缺省为 `list`，与侧栏菜单一致。 */
  readonly action?: string;
  readonly id?: string | number;
  /** 从匹配到的路由参数读取记录 id，用于带参数的直接 URL。 */
  readonly idParam?: string;
}

export interface CustomRouteAccess extends SyncAccessRequirement {
  readonly resource?: string;
  readonly action?: string;
  readonly id?: string | number;
}

export interface CustomRouteAccessSource {
  /**
   * 显式权限覆盖菜单继承。`false` 表示该路由保持公开，即使同路径菜单受保护。
   * 也可直接传入 `useAccess()` 权限键（如 `'canAdmin'` 或 `['canAdmin', 'canAudit']`）。
   */
  readonly access?: CustomRouteAccessConfig | string | readonly string[] | false;
}

export function canAccessKey(accessMap: AccessMap | undefined, key: string): boolean {
  return Boolean(accessMap?.[key]);
}

export function canAccessAll(accessMap: AccessMap | undefined, keys: readonly string[]): boolean {
  return keys.every((key) => Boolean(accessMap?.[key]));
}

export function canAccessAny(accessMap: AccessMap | undefined, keys: readonly string[]): boolean {
  return keys.some((key) => Boolean(accessMap?.[key]));
}

export function evaluateSyncAccess(
  accessMap: AccessMap | undefined,
  requirement: SyncAccessRequirement | undefined,
): boolean {
  if (!requirement) return true;
  if (requirement.access !== undefined) {
    if (typeof requirement.access === 'string') {
      if (!canAccessKey(accessMap, requirement.access)) return false;
    } else if (!canAccessAll(accessMap, requirement.access)) {
      return false;
    }
  }
  if (requirement.accessAll && requirement.accessAll.length > 0 && !canAccessAll(accessMap, requirement.accessAll)) {
    return false;
  }
  if (requirement.accessAny && requirement.accessAny.length > 0 && !canAccessAny(accessMap, requirement.accessAny)) {
    return false;
  }
  return true;
}

interface MenuItemAccessFields {
  readonly access?: string | readonly string[];
  readonly accessAll?: readonly string[];
  readonly accessAny?: readonly string[];
}

export function extractMenuSyncAccess(item: MenuItem): SyncAccessRequirement | undefined {
  const top = item as MenuItem & MenuItemAccessFields;
  const meta = item.meta as (MenuItem['meta'] & MenuItemAccessFields) | undefined;
  const access = top.access ?? meta?.access;
  const accessAll = top.accessAll ?? meta?.accessAll;
  const accessAny = top.accessAny ?? meta?.accessAny;
  if (access === undefined && !accessAll?.length && !accessAny?.length) return undefined;
  return {
    ...(access !== undefined ? { access } : {}),
    ...(accessAll && accessAll.length > 0 ? { accessAll } : {}),
    ...(accessAny && accessAny.length > 0 ? { accessAny } : {}),
  };
}

export function normalizeNavPath(value: string | undefined): string {
  if (!value) return '';
  const path = value.replace(/^#/, '').split(/[?#]/)[0] || '/';
  if (path === '/') return '/';
  const withSlash = path.startsWith('/') ? path : `/${path}`;
  return withSlash.replace(/\/+$/, '');
}

interface ScoredMenuItem {
  score: number;
  item: MenuItem;
}

function consider(item: MenuItem, current: string, best: ScoredMenuItem | undefined): ScoredMenuItem | undefined {
  const href = normalizeNavPath(item.href);
  if (href) {
    const exact = href === current;
    const prefix = href !== '/' && current.startsWith(`${href}/`);
    if (exact || prefix) {
      const score = (exact ? 1_000_000 : 0) + href.length;
      if (!best || score > best.score) best = { score, item };
    }
  }
  for (const child of item.children ?? []) best = consider(child, current, best);
  return best;
}

function inheritedMenuAccess(menu: readonly MenuItem[] | undefined, pathname: string): CustomRouteAccess | undefined {
  const current = normalizeNavPath(pathname);
  if (!current) return undefined;
  let best: ScoredMenuItem | undefined;
  for (const item of menu ?? []) best = consider(item, current, best);
  if (!best) return undefined;
  const resource = best.item.meta?.resource;
  const syncAccess = extractMenuSyncAccess(best.item);
  if (!resource && !syncAccess) return undefined;
  const action = best.item.meta?.action;
  return {
    ...(resource ? { resource, action: action && action.length > 0 ? action : 'list' } : {}),
    ...(syncAccess ?? {}),
  };
}

/**
 * 自定义路由的直接 URL 权限。
 * 显式 `access` 优先；否则继承当前 URL 上最具体的菜单项。
 * 更具体的菜单项没有 `meta.resource` 或 `access` 时视为公开，不回退到父级。
 */
export function resolveCustomRouteAccess(
  route: CustomRouteAccessSource,
  pathname: string,
  menu: readonly MenuItem[] | undefined,
  params: Record<string, string | undefined> = {},
): CustomRouteAccess | undefined {
  if (route.access === false) return undefined;
  if (typeof route.access === 'string' || Array.isArray(route.access)) {
    return { access: route.access };
  }
  if (route.access && typeof route.access === 'object') {
    const config = route.access as CustomRouteAccessConfig;
    const action = config.action && config.action.length > 0 ? config.action : 'list';
    const paramId = config.idParam ? params[config.idParam] : undefined;
    const id = config.id !== undefined ? config.id : paramId;
    return {
      ...(config.resource ? { resource: config.resource, action } : {}),
      ...(id !== undefined && id !== '' ? { id } : {}),
      ...(config.access !== undefined ? { access: config.access } : {}),
      ...(config.accessAll?.length ? { accessAll: config.accessAll } : {}),
      ...(config.accessAny?.length ? { accessAny: config.accessAny } : {}),
    };
  }
  return inheritedMenuAccess(menu, pathname);
}
