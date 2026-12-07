import { clsx, type ClassValue } from 'clsx';

export type { ClassValue } from 'clsx';

/** 类名合并工具函数（与 @svadmin/ui 对齐）。 */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
