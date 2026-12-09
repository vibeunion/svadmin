import type { AccessControlProvider, AccessMap, Action, MenuItem } from '@svadmin/core';
import { evaluateSyncAccess, extractMenuSyncAccess } from './custom-route-access.js';

async function canAccessMenuItem(
  provider: AccessControlProvider | null | undefined,
  item: MenuItem,
  accessMap?: AccessMap | null,
): Promise<boolean> {
  const syncRequirement = extractMenuSyncAccess(item);
  if (syncRequirement && !evaluateSyncAccess(accessMap ?? undefined, syncRequirement)) {
    return false;
  }
  if (!provider) return true;
  const meta = item.meta as { resource?: string; action?: Action } | undefined;
  const resource = typeof meta?.resource === 'string' && meta.resource.trim().length > 0 ? meta.resource : undefined;
  if (!resource) return true;
  const action: Action = meta?.action ?? 'list';
  try {
    const res = await provider.can({ resource, action });
    return Array.isArray(res) ? (res[0]?.can ?? false) : res.can;
  } catch {
    return false;
  }
}

/** 递归过滤动态加载的菜单树，结合 AccessControlProvider 与 useAccess() 权限映射裁剪无权限项。 */
export async function filterAccessibleMenuTree(
  items: readonly MenuItem[],
  accessControlProvider?: AccessControlProvider | null,
  accessMap?: AccessMap | null,
): Promise<MenuItem[]> {
  const result: MenuItem[] = [];
  for (const item of items) {
    const allowed = await canAccessMenuItem(accessControlProvider, item, accessMap);
    if (!allowed) continue;
    if (item.children?.length) {
      const visibleChildren = await filterAccessibleMenuTree(item.children, accessControlProvider, accessMap);
      if (visibleChildren.length > 0 || item.href) {
        result.push({ ...item, children: visibleChildren });
      }
    } else {
      result.push(item);
    }
  }
  return result;
}
