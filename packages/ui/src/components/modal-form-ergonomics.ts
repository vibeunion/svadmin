export interface TableActionRefLike {
  reload?: (() => Promise<void> | void) | undefined;
}

export function resolveErgonomicTriggerText(
  triggerText: string | undefined,
  triggerLabel: string | undefined,
  fallback: string,
): string {
  const resolved = triggerText ?? triggerLabel ?? fallback;
  return resolved === '' ? fallback : resolved;
}

export async function reloadTableActionRef(ref: TableActionRefLike | undefined): Promise<void> {
  if (!ref?.reload) return;
  try {
    await ref.reload();
  } catch {
    /* 提交已成功，刷新失败不回滚关闭状态 */
  }
}

export function isSchemaQuickFieldList(value: unknown): value is readonly Record<string, unknown>[] {
  return Array.isArray(value)
    && value.length > 0
    && value.every((entry) => typeof entry === 'object' && entry !== null
      && typeof (entry as Record<string, unknown>)['key'] === 'string');
}
