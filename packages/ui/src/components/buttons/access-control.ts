import type { AccessMap } from '@svadmin/core';

export interface ButtonAccessControl {
  enabled?: boolean;
  hideIfUnauthorized?: boolean;
  accessKey?: string;
  params?: Record<string, unknown>;
  meta?: Record<string, unknown>;
}

export function withRecordId(params: Record<string, unknown> | undefined, recordItemId: string | number | undefined) {
  return recordItemId === undefined
    ? params
    : { id: recordItemId, ...params };
}

function capitalizeSegment(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : '';
}

/** 同步读取 useAccess() 权限映射：若存在显式资源/动作规则，则参与按钮显隐与禁用判断。 */
export function isActionAllowedBySyncAccess(
  accessMap: AccessMap | undefined,
  resource: string,
  action: string,
  explicitKey?: string,
): boolean {
  if (!accessMap) return true;
  if (explicitKey && explicitKey in accessMap) {
    return Boolean(accessMap[explicitKey]);
  }
  const camelResource = resource
    .split(/[-_./:\s]+/)
    .filter(Boolean)
    .map(capitalizeSegment)
    .join('');
  const candidates = [
    `${resource}.${action}`,
    `${resource}:${action}`,
    `${action}:${resource}`,
    `can${capitalizeSegment(action)}${camelResource}`,
  ];
  for (const key of candidates) {
    if (key in accessMap) {
      return Boolean(accessMap[key]);
    }
  }
  return true;
}
