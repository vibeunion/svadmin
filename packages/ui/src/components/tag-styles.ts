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
  | 'arcoblue'
  | 'purple'
  | 'pinkpurple'
  | 'magenta'
  | 'gray'
  | string;

export type TagSize = 'mini' | 'small' | 'default' | 'large' | 'compact';
export type TagShape = 'square' | 'round';

function preset(name: string, fgShade = 6): { readonly fill: string; readonly border: string } {
  return {
    fill: `bg-[var(--svadmin-palette-${name}-1)] text-[var(--svadmin-palette-${name}-${fgShade})] dark:bg-[color-mix(in_srgb,var(--svadmin-palette-${name}-6)_20%,transparent)]`,
    border: `border-[var(--svadmin-palette-${name}-3)]`,
  };
}

export const PRESET_TAG_COLOR_CLASSES: Readonly<Record<string, { readonly fill: string; readonly border: string }>> = {
  red: preset('red'),
  orangered: preset('orangered'),
  orange: preset('orange'),
  gold: preset('gold', 7),
  yellow: preset('yellow', 7),
  lime: preset('lime', 7),
  green: preset('green'),
  cyan: preset('cyan', 7),
  blue: preset('blue'),
  brandblue: preset('brandblue'),
  arcoblue: preset('brandblue'),
  purple: preset('purple'),
  pinkpurple: preset('pinkpurple'),
  magenta: preset('magenta'),
  gray: {
    fill: 'bg-[var(--svadmin-fill-2,var(--muted))] text-foreground dark:bg-[color-mix(in_srgb,var(--svadmin-palette-gray-6)_20%,transparent)]',
    border: 'border-border',
  },
};

export function resolveTagSizeClass(size: TagSize): string {
  if (size === 'mini' || size === 'compact') return 'min-h-5 px-1.5 text-xs';
  if (size === 'small') return 'min-h-[22px] px-2 text-xs';
  if (size === 'large') return 'min-h-8 px-2.5 text-sm';
  return 'min-h-6 px-2 text-xs';
}
