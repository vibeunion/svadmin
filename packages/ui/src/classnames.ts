import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge, type TWMCustomConfig } from 'tailwind-variants/config';

export type { ClassValue };

export const SVADMIN_TW_MERGE_CONFIG = {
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

const twMerge = extendTailwindMerge(SVADMIN_TW_MERGE_CONFIG);

/**
 * Pure finite-map class deduplicator retained for backwards-compatible unit callers.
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
 * Combine conditional class values and resolve Tailwind v4 + SVAdmin semantic token conflicts.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
