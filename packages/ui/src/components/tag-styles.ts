export type TagColor =
  | 'red'
  | 'orangered'
  | 'orange'
  | 'gold'
  | 'yellow'
  | 'lime'
  | 'green'
  | 'cyan'
  | 'blue'
  | 'brandblue'
  | 'purple'
  | 'pinkpurple'
  | 'magenta'
  | 'gray'
  | string;

export type TagSize = 'mini' | 'small' | 'default' | 'large' | 'compact';
export type TagShape = 'square' | 'round';

export const PRESET_TAG_COLOR_CLASSES: Readonly<Record<string, { readonly fill: string; readonly border: string }>> = {
  red: {
    fill: 'bg-[var(--color-red-1)] text-[var(--color-red-6)]',
    border: 'border-[var(--color-red-3)]',
  },
  orangered: {
    fill: 'bg-[var(--color-orangered-1)] text-[var(--color-orangered-6)]',
    border: 'border-[var(--color-orangered-3)]',
  },
  orange: {
    fill: 'bg-[var(--color-orange-1)] text-[var(--color-orange-6)]',
    border: 'border-[var(--color-orange-3)]',
  },
  gold: {
    fill: 'bg-[var(--color-gold-1)] text-[var(--color-gold-7)]',
    border: 'border-[var(--color-gold-3)]',
  },
  yellow: {
    fill: 'bg-[var(--color-yellow-1)] text-[var(--color-yellow-7)]',
    border: 'border-[var(--color-yellow-3)]',
  },
  lime: {
    fill: 'bg-[var(--color-lime-1)] text-[var(--color-lime-7)]',
    border: 'border-[var(--color-lime-3)]',
  },
  green: {
    fill: 'bg-[var(--color-green-1)] text-[var(--color-green-6)]',
    border: 'border-[var(--color-green-3)]',
  },
  cyan: {
    fill: 'bg-[var(--color-cyan-1)] text-[var(--color-cyan-7)]',
    border: 'border-[var(--color-cyan-3)]',
  },
  blue: {
    fill: 'bg-[var(--color-blue-1)] text-[var(--color-blue-6)]',
    border: 'border-[var(--color-blue-3)]',
  },
  brandblue: {
    fill: 'bg-[var(--color-brandblue-1)] text-[var(--color-brandblue-6)]',
    border: 'border-[var(--color-brandblue-3)]',
  },
  purple: {
    fill: 'bg-[var(--color-purple-1)] text-[var(--color-purple-6)]',
    border: 'border-[var(--color-purple-3)]',
  },
  pinkpurple: {
    fill: 'bg-[var(--color-pinkpurple-1)] text-[var(--color-pinkpurple-6)]',
    border: 'border-[var(--color-pinkpurple-3)]',
  },
  magenta: {
    fill: 'bg-[var(--color-magenta-1)] text-[var(--color-magenta-6)]',
    border: 'border-[var(--color-magenta-3)]',
  },
  gray: {
    fill: 'bg-[var(--svadmin-fill-2,var(--muted))] text-foreground',
    border: 'border-border',
  },
};

export function resolveTagSizeClass(size: TagSize): string {
  if (size === 'mini' || size === 'compact') return 'min-h-5 px-1.5 text-xs';
  if (size === 'small') return 'min-h-[22px] px-2 text-xs';
  if (size === 'large') return 'min-h-8 px-2.5 text-sm';
  return 'min-h-6 px-2 text-xs';
}
