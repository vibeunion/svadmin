import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge, type TWMCustomConfig } from 'tailwind-variants/config';

export type { ClassValue } from 'clsx';

export const SVADMIN_AI_TW_MERGE_CONFIG = {
  extend: {
    theme: {
      spacing: ['sv-1', 'sv-2', 'sv-3', 'sv-4', 'sv-5', 'sv-6', 'sv-measure'],
    },
    classGroups: {
      'font-size': [
        { text: ['sv-caption', 'sv-label', 'sv-body', 'sv-section', 'sv-title'] },
      ],
      leading: [{ leading: ['sv-tight', 'sv-snug', 'sv-body'] }],
      'max-w': [{ 'max-w': ['sv-measure'] }],
    },
  },
} satisfies NonNullable<TWMCustomConfig['twMergeConfig']>;

const twMerge = extendTailwindMerge(SVADMIN_AI_TW_MERGE_CONFIG);

/**
 * 保留纯有限集类名去重器以兼容历史单测与自定义原子属性表调用。
 */
export function composeClasses(
  classes: string,
  properties: Readonly<Record<string, readonly number[]>>,
): string {
  const covered = new Set<number>();
  const seen = new Set<string>();
  const kept: string[] = [];
  for (const name of classes.split(/\s+/u).filter(Boolean).reverse()) {
    if (seen.has(name)) continue;
    seen.add(name);
    const declarations = Object.hasOwn(properties, name) ? properties[name] : undefined;
    if (declarations?.length && declarations.every((atom) => covered.has(atom))) continue;
    kept.push(name);
    for (const atom of declarations ?? []) covered.add(atom);
  }
  return kept.reverse().join(' ');
}

/**
 * 合并条件类名并通过统一 Tailwind v4 + SVAdmin 语义配置消解工具类冲突。
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
