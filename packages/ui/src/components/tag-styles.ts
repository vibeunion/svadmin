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
    fill: 'bg-[var(--svadmin-palette-red-1)] text-[var(--svadmin-palette-red-6)]',
    border: 'border-[var(--svadmin-palette-red-3)]',
  },
  orangered: {
    fill: 'bg-[var(--svadmin-palette-orangered-1)] text-[var(--svadmin-palette-orangered-6)]',
    border: 'border-[var(--svadmin-palette-orangered-3)]',
  },
  orange: {
    fill: 'bg-[var(--svadmin-palette-orange-1)] text-[var(--svadmin-palette-orange-6)]',
    border: 'border-[var(--svadmin-palette-orange-3)]',
  },
  gold: {
    fill: 'bg-[var(--svadmin-palette-gold-1)] text-[var(--svadmin-palette-gold-7)]',
    border: 'border-[var(--svadmin-palette-gold-3)]',
  },
  yellow: {
    fill: 'bg-[var(--svadmin-palette-yellow-1)] text-[var(--svadmin-palette-yellow-7)]',
    border: 'border-[var(--svadmin-palette-yellow-3)]',
  },
  lime: {
    fill: 'bg-[var(--svadmin-palette-lime-1)] text-[var(--svadmin-palette-lime-7)]',
    border: 'border-[var(--svadmin-palette-lime-3)]',
  },
  green: {
    fill: 'bg-[var(--svadmin-palette-green-1)] text-[var(--svadmin-palette-green-6)]',
    border: 'border-[var(--svadmin-palette-green-3)]',
  },
  cyan: {
    fill: 'bg-[var(--svadmin-palette-cyan-1)] text-[var(--svadmin-palette-cyan-7)]',
    border: 'border-[var(--svadmin-palette-cyan-3)]',
  },
  blue: {
    fill: 'bg-[var(--svadmin-palette-blue-1)] text-[var(--svadmin-palette-blue-6)]',
    border: 'border-[var(--svadmin-palette-blue-3)]',
  },
  brandblue: {
    fill: 'bg-[var(--svadmin-palette-brandblue-1)] text-[var(--svadmin-palette-brandblue-6)]',
    border: 'border-[var(--svadmin-palette-brandblue-3)]',
  },
  purple: {
    fill: 'bg-[var(--svadmin-palette-purple-1)] text-[var(--svadmin-palette-purple-6)]',
    border: 'border-[var(--svadmin-palette-purple-3)]',
  },
  pinkpurple: {
    fill: 'bg-[var(--svadmin-palette-pinkpurple-1)] text-[var(--svadmin-palette-pinkpurple-6)]',
    border: 'border-[var(--svadmin-palette-pinkpurple-3)]',
  },
  magenta: {
    fill: 'bg-[var(--svadmin-palette-magenta-1)] text-[var(--svadmin-palette-magenta-6)]',
    border: 'border-[var(--svadmin-palette-magenta-3)]',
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
