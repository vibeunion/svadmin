/**
 * Browser-Side Theme Package Bundler & Interactive 5-State Pseudo-State Token Matrix
 * (`@svadmin/ui`).
 *
 * Powers the DesignLab workspace inside `ThemeSettingsDrawer`:
 * 1. Computes side-by-side `default` / `hover` / `active` / `focus-visible` / `disabled`
 *    component state tokens plus 5-tier light/dark surface elevation (`bg-1` .. `bg-5`);
 * 2. Generates a complete publishable `@svadmin-themes/<slug>` npm package file map
 *    (`package.json`, `theme.css`, `tokens.dtcg.json`, `figma-variables.json`, `index.js`,
 *    `index.d.ts`, `README.md`) directly in the browser without requiring a Node CLI.
 */

import {
  exportFigmaVariablesDualMode,
  renderDualModeThemeCss,
  type FigmaVariablesDocument,
} from './figma-variables-bridge.js';
import {
  DEFAULT_SEMANTIC_COLORS,
  exportFullComponentTokensDTCG,
  type ThemeTokenExportInput,
} from './theme-token-export.js';
import { deriveThemeTokens, type ThemeSeedInput } from './theme-token-algorithm.js';

export type ComponentPseudoStateName =
  | 'default'
  | 'hover'
  | 'active'
  | 'focus-visible'
  | 'disabled';

export interface PseudoStatePreviewSpec {
  readonly state: ComponentPseudoStateName;
  readonly label: string;
  readonly buttonBg: string;
  readonly buttonColor: string;
  readonly buttonBorder: string;
  readonly buttonRing: string;
  readonly inputBg: string;
  readonly inputBorder: string;
  readonly opacity: number;
}

export interface SurfaceElevationLayerSpec {
  readonly tier: 'bg-1' | 'bg-2' | 'bg-3' | 'bg-4' | 'bg-5';
  readonly role: string;
  readonly lightHex: string;
  readonly darkHex: string;
}

export interface FiveStateThemeMatrix {
  readonly brandColor: string;
  readonly states: readonly PseudoStatePreviewSpec[];
  readonly elevations: readonly SurfaceElevationLayerSpec[];
}

export function computeFiveStatePreviewMatrix(
  brandColorHex = '#2563eb',
  darkMode = false,
): FiveStateThemeMatrix {
  const rawSeed = typeof brandColorHex === 'string' ? brandColorHex.trim() : '';
  const cleanSeed = /^#[0-9a-fA-F]{6}$/u.test(rawSeed)
    ? rawSeed
    : '#2563eb';
  const derived = deriveThemeTokens(
    { colorPrimary: cleanSeed },
    { algorithms: [darkMode ? 'dark' : 'default'] },
  );
  const vars = derived.cssVariables;
  const primary = vars['--primary'] ?? cleanSeed;
  const hoverBg = vars['--primary-hover'] ?? vars['--svadmin-palette-primary-5'] ?? primary;
  const activeBg = vars['--primary-active'] ?? vars['--svadmin-palette-primary-7'] ?? primary;
  const subtleBg = vars['--primary-subtle'] ?? vars['--svadmin-palette-primary-1'] ?? '#eff6ff';
  const baseSurface = darkMode ? '#17171a' : '#ffffff';
  const inputBg = darkMode ? '#232324' : '#f7f8fa';
  const baseBorder = darkMode ? '#373739' : '#d9dce3';

  const states: readonly PseudoStatePreviewSpec[] = [
    {
      state: 'default',
      label: 'Default',
      buttonBg: primary,
      buttonColor: '#ffffff',
      buttonBorder: primary,
      buttonRing: 'transparent',
      inputBg,
      inputBorder: baseBorder,
      opacity: 1,
    },
    {
      state: 'hover',
      label: 'Hover',
      buttonBg: hoverBg,
      buttonColor: '#ffffff',
      buttonBorder: hoverBg,
      buttonRing: 'transparent',
      inputBg: baseSurface,
      inputBorder: hoverBg,
      opacity: 1,
    },
    {
      state: 'active',
      label: 'Active',
      buttonBg: activeBg,
      buttonColor: '#ffffff',
      buttonBorder: activeBg,
      buttonRing: 'transparent',
      inputBg: baseSurface,
      inputBorder: activeBg,
      opacity: 1,
    },
    {
      state: 'focus-visible',
      label: 'Focus',
      buttonBg: primary,
      buttonColor: '#ffffff',
      buttonBorder: primary,
      buttonRing: subtleBg,
      inputBg: baseSurface,
      inputBorder: primary,
      opacity: 1,
    },
    {
      state: 'disabled',
      label: 'Disabled',
      buttonBg: primary,
      buttonColor: '#ffffff',
      buttonBorder: baseBorder,
      buttonRing: 'transparent',
      inputBg,
      inputBorder: baseBorder,
      opacity: 0.45,
    },
  ];

  const elevations: readonly SurfaceElevationLayerSpec[] = [
    { tier: 'bg-1', role: 'Page Canvas', lightHex: '#f7f8fa', darkHex: '#17171a' },
    { tier: 'bg-2', role: 'Container L1', lightHex: '#ffffff', darkHex: '#232324' },
    { tier: 'bg-3', role: 'Elevated L2', lightHex: '#ffffff', darkHex: '#2a2a2b' },
    { tier: 'bg-4', role: 'Nested Card L3', lightHex: '#f2f3f5', darkHex: '#313132' },
    { tier: 'bg-5', role: 'Floating Popup', lightHex: '#ffffff', darkHex: '#373739' },
  ];

  return {
    brandColor: cleanSeed,
    states,
    elevations,
  };
}

export interface BrowserThemePackageBundle {
  readonly packageName: string;
  readonly version: string;
  readonly files: Readonly<Record<string, string>>;
  readonly figmaVariables: FigmaVariablesDocument;
}

function sanitizePackageSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/gu, '-')
    .replace(/^-+|-+$/gu, '');
  return cleaned || 'enterprise-custom';
}

/**
 * Generates an in-memory publishable `@svadmin-themes/<slug>` package file map containing
 * Dual-Mode Light/Dark CSS custom properties, 184-token W3C DTCG JSON, and Figma Variables JSON.
 */
export function buildBrowserThemePackageFiles(
  input: ThemeTokenExportInput,
  options: { readonly slug?: string; readonly version?: string } = {},
): BrowserThemePackageBundle {
  const slug = sanitizePackageSlug(options.slug ?? 'custom-brand');
  const packageName = `@svadmin-themes/${slug}`;
  const version = options.version ?? '0.1.0';

  const seed: ThemeSeedInput = {
    colorPrimary: input.customBrandColor ?? '#2563eb',
    colorSuccess: input.semanticSuccessColor ?? DEFAULT_SEMANTIC_COLORS.success,
    colorWarning: input.semanticWarningColor ?? DEFAULT_SEMANTIC_COLORS.warning,
    colorDestructive: input.semanticDestructiveColor ?? DEFAULT_SEMANTIC_COLORS.destructive,
    colorInfo: input.semanticInfoColor ?? DEFAULT_SEMANTIC_COLORS.info,
    borderRadiusPx: input.borderRadiusPx ?? 8,
    fontSizePx: input.fontSizePx ?? 14,
  };

  const light = deriveThemeTokens(seed, { algorithms: ['default'] });
  const dark = deriveThemeTokens(seed, { algorithms: ['dark'] });
  const themeCss = renderDualModeThemeCss(light.cssVariables, dark.cssVariables);
  const dtcgJson = exportFullComponentTokensDTCG(input);
  const figmaVariables = exportFigmaVariablesDualMode(input, {
    collectionName: `SVAdmin Theme (${slug})`,
  });
  const figmaJson = JSON.stringify(figmaVariables, null, 2);

  const packageJson = JSON.stringify(
    {
      name: packageName,
      version,
      type: 'module',
      sideEffects: ['./theme.css'],
      exports: {
        '.': { types: './index.d.ts', default: './index.js' },
        './theme.css': './theme.css',
        './tokens.dtcg.json': './tokens.dtcg.json',
        './figma-variables.json': './figma-variables.json',
      },
      files: [
        'theme.css',
        'tokens.dtcg.json',
        'figma-variables.json',
        'index.js',
        'index.d.ts',
        'README.md',
      ],
    },
    null,
    2,
  );

  const indexJs = [
    `export const themePackageName = ${JSON.stringify(packageName)};`,
    `export const themeSeedColor = ${JSON.stringify(seed.colorPrimary ?? '#2563eb')};`,
    `export const themeBorderRadiusPx = ${seed.borderRadiusPx ?? 8};`,
    '',
  ].join('\n');

  const indexDts = [
    'export declare const themePackageName: string;',
    'export declare const themeSeedColor: string;',
    'export declare const themeBorderRadiusPx: number;',
    '',
  ].join('\n');

  const readmeMd = [
    `# ${packageName}`,
    '',
    'Generated zero-runtime CSS & W3C DTCG / Figma Variables Dual-Mode theme package for SVAdmin.',
    '',
    '## Usage',
    '',
    '```ts',
    `import '${packageName}/theme.css';`,
    '```',
    '',
  ].join('\n');

  return {
    packageName,
    version,
    figmaVariables,
    files: {
      'package.json': packageJson,
      'theme.css': themeCss,
      'tokens.dtcg.json': dtcgJson,
      'figma-variables.json': figmaJson,
      'index.js': indexJs,
      'index.d.ts': indexDts,
      'README.md': readmeMd,
    },
  };
}
