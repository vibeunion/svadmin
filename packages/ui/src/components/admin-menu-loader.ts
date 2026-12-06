import type { AccessControlProvider, Action, MenuItem } from '@svadmin/core';

async function canAccessMenuItem(
  provider: AccessControlProvider | null | undefined,
  item: MenuItem,
): Promise<boolean> {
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

/** 递归过滤动态加载的菜单树，结合 AccessControlProvider 裁剪无权限项。 */
export async function filterAccessibleMenuTree(
  items: readonly MenuItem[],
  accessControlProvider?: AccessControlProvider | null,
): Promise<MenuItem[]> {
  const result: MenuItem[] = [];
  for (const item of items) {
    const allowed = await canAccessMenuItem(accessControlProvider, item);
    if (!allowed) continue;
    if (item.children?.length) {
      const visibleChildren = await filterAccessibleMenuTree(item.children, accessControlProvider);
      if (visibleChildren.length > 0 || item.href) {
        result.push({ ...item, children: visibleChildren });
      }
    } else {
      result.push(item);
    }
  }
  return result;
}
