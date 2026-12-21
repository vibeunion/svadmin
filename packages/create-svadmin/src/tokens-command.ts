/**
 * `@svadmin/create` — `tokens sync` & `tokens pack` CLI subcommands.
 *
 * Bridges Figma Variables (Light/Dark Dual-Mode JSON) <-> W3C DTCG `.tokens.json` <-> CSS custom properties,
 * and scaffolds standalone publishable `@org/svadmin-theme-*` npm theme packages.
 */

import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';

export interface FigmaRgba {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a?: number;
}

export interface ParsedThemeBundle {
  readonly brandPrimary: string;
  readonly semanticColors: {
    readonly success: string;
    readonly warning: string;
    readonly destructive: string;
    readonly info: string;
  };
  readonly borderRadiusPx: number;
  readonly fontSizePx: number;
  readonly lightVars: Readonly<Record<string, string>>;
  readonly darkVars: Readonly<Record<string, string>>;
  readonly dtcgDocument: Record<string, unknown>;
  readonly figmaDocument: Record<string, unknown>;
}

const DEFAULT_COLORS = {
  primary: '#2563eb',
  success: '#16a34a',
  warning: '#d97706',
  destructive: '#dc2626',
  info: '#0284c7',
} as const;

function hexToRgba(hex: string): FigmaRgba | null {
  const m = /^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/u.exec(hex.trim());
  if (!m?.[1]) return null;
  const r = Number((Number.parseInt(m[1].slice(0, 2), 16) / 255).toFixed(4));
  const g = Number((Number.parseInt(m[1].slice(2, 4), 16) / 255).toFixed(4));
  const b = Number((Number.parseInt(m[1].slice(4, 6), 16) / 255).toFixed(4));
  const a = m[2] ? Number((Number.parseInt(m[2], 16) / 255).toFixed(4)) : 1;
  return { r, g, b, a };
}

function rgbaToCss(val: FigmaRgba): string {
  const byte = (n: number): number => Math.round(Math.max(0, Math.min(1, n)) * 255);
  const r = byte(val.r);
  const g = byte(val.g);
  const b = byte(val.b);
  const a = typeof val.a === 'number' ? Math.max(0, Math.min(1, val.a)) : 1;
  if (a >= 0.999) {
    return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
  }
  return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(3))})`;
}

function toKebab(s: string): string {
  return s
    .trim()
    .replace(/([a-z0-9])([A-Z])/gu, '$1-$2')
    .replace(/[./_]+/gu, '-')
    .toLowerCase();
}

function isRgbaObject(v: unknown): v is FigmaRgba {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const r = v as Record<string, unknown>;
  return typeof r['r'] === 'number' && typeof r['g'] === 'number' && typeof r['b'] === 'number';
}

function parseDtcgNodes(
  node: unknown,
  prefix: readonly string[],
  out: Map<string, { value: string; cssVar?: string }>,
): void {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return;
  const rec = node as Record<string, unknown>;
  if ('$value' in rec && (typeof rec['$value'] === 'string' || typeof rec['$value'] === 'number')) {
    const dot = prefix.join('.');
    const ext = rec['$extensions'];
    const cssVar =
      ext && typeof ext === 'object' && typeof (ext as Record<string, unknown>)['svadmin.cssVar'] === 'string'
        ? ((ext as Record<string, unknown>)['svadmin.cssVar'] as string)
        : undefined;
    out.set(dot, { value: String(rec['$value']), ...(cssVar ? { cssVar } : {}) });
    return;
  }
  for (const [k, v] of Object.entries(rec)) {
    if (k.startsWith('$')) continue;
    parseDtcgNodes(v, [...prefix, k], out);
  }
}

function resolveAlias(
  key: string,
  map: ReadonlyMap<string, { value: string; cssVar?: string }>,
  seen = new Set<string>(),
): string {
  const hit = map.get(key);
  if (!hit) return '';
  const m = /^\{([A-Za-z0-9_.-]+)\}$/u.exec(hit.value.trim());
  if (!m?.[1]) return hit.value;
  if (seen.has(m[1])) return hit.value;
  seen.add(key);
  return resolveAlias(m[1], map, seen);
}

export function normalizeThemeSource(
  rawObj?: Record<string, unknown>,
  brandOverride?: string,
): ParsedThemeBundle {
  const lightVars: Record<string, string> = {};
  const darkVars: Record<string, string> = {};
  let primary: string = brandOverride ?? DEFAULT_COLORS.primary;
  let success: string = DEFAULT_COLORS.success;
  let warning: string = DEFAULT_COLORS.warning;
  let destructive: string = DEFAULT_COLORS.destructive;
  let info: string = DEFAULT_COLORS.info;
  let borderRadiusPx = 8;
  let fontSizePx = 14;
  const componentGroups: Record<string, Record<string, Record<string, unknown>>> = {};

  if (rawObj && Array.isArray(rawObj['collections'])) {
    // Figma Variables Dual-Mode JSON
    const collections = rawObj['collections'] as Array<Record<string, unknown>>;
    const byId = new Map<string, Record<string, unknown>>();
    for (const col of collections) {
      const vars = Array.isArray(col['variables']) ? (col['variables'] as Array<Record<string, unknown>>) : [];
      for (const v of vars) {
        if (typeof v['id'] === 'string') byId.set(v['id'], v);
      }
    }

    const readModeVal = (
      entry: Record<string, unknown>,
      modeId: string,
      fallbackId: string,
      visiting = new Set<string>(),
    ): string => {
      const byMode = (entry['valuesByMode'] ?? {}) as Record<string, unknown>;
      const raw = byMode[modeId] ?? byMode[fallbackId];
      if (raw === undefined) return '';
      if (raw && typeof raw === 'object' && (raw as Record<string, unknown>)['type'] === 'VARIABLE_ALIAS') {
        const targetId = String((raw as Record<string, unknown>)['id'] ?? '');
        if (!targetId || visiting.has(targetId)) return '';
        const target = byId.get(targetId);
        if (!target) return '';
        visiting.add(String(entry['id'] ?? ''));
        return readModeVal(target, modeId, fallbackId, visiting);
      }
      if (isRgbaObject(raw)) return rgbaToCss(raw);
      if (typeof raw === 'number') return `${raw}px`;
      return String(raw);
    };

    for (const col of collections) {
      const modes = Array.isArray(col['modes']) ? (col['modes'] as Array<Record<string, unknown>>) : [];
      const lightId =
        String(modes.find((m) => /light|default/iu.test(String(m['name'] ?? '')))?.['modeId'] ?? col['defaultModeId'] ?? 'mode-light');
      const darkId =
        String(modes.find((m) => /dark/iu.test(String(m['name'] ?? '')))?.['modeId'] ?? lightId);
      const vars = Array.isArray(col['variables']) ? (col['variables'] as Array<Record<string, unknown>>) : [];

      for (const v of vars) {
        const name = String(v['name'] ?? '').replace(/\./gu, '/');
        const syntax = (v['codeSyntax'] as Record<string, unknown> | undefined)?.['WEB'];
        const syntaxMatch = typeof syntax === 'string' ? /^var\(\s*(--[A-Za-z0-9_-]+)\s*\)$/u.exec(syntax.trim()) : null;
        const cssVar = syntaxMatch?.[1] ?? (name.startsWith('component/') ? `--svadmin-${toKebab(name.slice('component/'.length))}` : undefined);
        const lVal = readModeVal(v, lightId, lightId);
        const dVal = readModeVal(v, darkId, lightId);

        if (lVal) {
          if (cssVar) lightVars[cssVar] = lVal;
          if (name === 'color/primary' && !brandOverride) primary = lVal;
          if (name === 'color/success') success = lVal;
          if (name === 'color/warning') warning = lVal;
          if (name === 'color/destructive') destructive = lVal;
          if (name === 'color/info') info = lVal;
          if (name === 'radius/base') borderRadiusPx = Number.parseFloat(lVal) || 8;
          if (name === 'typography/baseSize') fontSizePx = Number.parseFloat(lVal) || 14;
          if (name.startsWith('component/')) {
            const parts = name.split('/');
            const comp = parts[1];
            const tok = parts.slice(2).join('.');
            if (comp && tok) {
              const g = componentGroups[comp] ?? {};
              g[tok] = {
                $type: lVal.startsWith('#') || lVal.startsWith('rgb') ? 'color' : lVal.endsWith('px') ? 'dimension' : 'string',
                $value: lVal,
                ...(cssVar ? { $extensions: { 'svadmin.cssVar': cssVar } } : {}),
              };
              componentGroups[comp] = g;
            }
          }
        }
        if (dVal && cssVar) darkVars[cssVar] = dVal;
      }
    }
  } else if (rawObj) {
    // W3C DTCG `.tokens.json`
    const flat = new Map<string, { value: string; cssVar?: string }>();
    parseDtcgNodes(rawObj, [], flat);
    for (const [dot, item] of flat.entries()) {
      const val = resolveAlias(dot, flat);
      if (!val) continue;
      if (item.cssVar) lightVars[item.cssVar] = val;
      if ((dot === 'color.primary' || dot === 'color.brand.primary') && !brandOverride) primary = val;
      if (dot === 'color.success') success = val;
      if (dot === 'color.warning') warning = val;
      if (dot === 'color.destructive' || dot === 'color.error') destructive = val;
      if (dot === 'color.info') info = val;
      if (dot === 'radius.base') borderRadiusPx = Number.parseFloat(val) || 8;
      if (dot === 'typography.baseSize' || dot === 'typography.fontSizeBase') fontSizePx = Number.parseFloat(val) || 14;
      if (dot.startsWith('componentRegistry.')) {
        const segs = dot.split('.');
        const comp = segs[1];
        const tok = segs.slice(2).join('.');
        if (comp && tok) {
          const cssVar = item.cssVar ?? `--svadmin-${toKebab(comp)}-${toKebab(tok)}`;
          lightVars[cssVar] = val;
          const g = componentGroups[comp] ?? {};
          g[tok] = {
            $type: val.startsWith('#') || val.startsWith('rgb') ? 'color' : val.endsWith('px') ? 'dimension' : 'string',
            $value: val,
            $extensions: { 'svadmin.cssVar': cssVar },
          };
          componentGroups[comp] = g;
        }
      }
    }
  }

  lightVars['--primary'] = primary;
  lightVars['--success'] = success;
  lightVars['--warning'] = warning;
  lightVars['--destructive'] = destructive;
  lightVars['--info'] = info;
  lightVars['--radius'] = `${borderRadiusPx}px`;
  lightVars['--svadmin-font-size-base'] = `${fontSizePx}px`;
  if (!lightVars['--background']) lightVars['--background'] = '#ffffff';
  if (!lightVars['--foreground']) lightVars['--foreground'] = '#0f172a';

  if (!darkVars['--primary']) darkVars['--primary'] = primary;
  if (!darkVars['--background']) darkVars['--background'] = '#0b0f19';
  if (!darkVars['--foreground']) darkVars['--foreground'] = '#f8fafc';
  if (!darkVars['--card']) darkVars['--card'] = '#111827';
  if (!darkVars['--border']) darkVars['--border'] = '#1e293b';

  const dtcgDocument: Record<string, unknown> = {
    $schemaVersion: 'svadmin/dtcg-tokens-v1',
    color: {
      primary: { $type: 'color', $value: primary },
      success: { $type: 'color', $value: success },
      warning: { $type: 'color', $value: warning },
      destructive: { $type: 'color', $value: destructive },
      info: { $type: 'color', $value: info },
    },
    radius: {
      base: { $type: 'dimension', $value: `${borderRadiusPx}px` },
    },
    typography: {
      baseSize: { $type: 'dimension', $value: `${fontSizePx}px` },
    },
    ...(Object.keys(componentGroups).length > 0 ? { componentRegistry: componentGroups } : {}),
  };

  const figmaVars: Array<Record<string, unknown>> = [
    {
      id: 'var:color/primary',
      name: 'color/primary',
      resolvedType: 'COLOR',
      valuesByMode: {
        'mode-light': hexToRgba(primary) ?? primary,
        'mode-dark': hexToRgba(darkVars['--primary'] ?? primary) ?? primary,
      },
      codeSyntax: { WEB: 'var(--primary)' },
    },
    {
      id: 'var:surface/background',
      name: 'surface/background',
      resolvedType: 'COLOR',
      valuesByMode: {
        'mode-light': hexToRgba(lightVars['--background']) ?? lightVars['--background'],
        'mode-dark': hexToRgba(darkVars['--background']) ?? darkVars['--background'],
      },
      codeSyntax: { WEB: 'var(--background)' },
    },
    {
      id: 'var:radius/base',
      name: 'radius/base',
      resolvedType: 'FLOAT',
      valuesByMode: { 'mode-light': borderRadiusPx, 'mode-dark': borderRadiusPx },
      codeSyntax: { WEB: 'var(--radius)' },
    },
    {
      id: 'var:typography/baseSize',
      name: 'typography/baseSize',
      resolvedType: 'FLOAT',
      valuesByMode: { 'mode-light': fontSizePx, 'mode-dark': fontSizePx },
      codeSyntax: { WEB: 'var(--svadmin-font-size-base)' },
    },
  ];

  const figmaDocument: Record<string, unknown> = {
    schemaVersion: 'svadmin/figma-variables-v1',
    collections: [
      {
        id: 'col-svadmin-tokens',
        name: 'SVAdmin Design Tokens',
        defaultModeId: 'mode-light',
        modes: [
          { modeId: 'mode-light', name: 'Light' },
          { modeId: 'mode-dark', name: 'Dark' },
        ],
        variables: figmaVars,
      },
    ],
  };

  return {
    brandPrimary: primary,
    semanticColors: { success, warning, destructive, info },
    borderRadiusPx,
    fontSizePx,
    lightVars,
    darkVars,
    dtcgDocument,
    figmaDocument,
  };
}

export function renderThemeStylesheet(bundle: ParsedThemeBundle): string {
  const formatSelector = (selector: string, map: Readonly<Record<string, string>>): string => {
    const lines = Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `  ${k}: ${v};`);
    return `${selector} {\n${lines.join('\n')}\n}`;
  };

  return [
    '/* Auto-generated SVAdmin Dual-Mode Theme Variables */',
    formatSelector(':root', bundle.lightVars),
    formatSelector('.dark, [data-theme="dark"]', bundle.darkVars),
    '',
  ].join('\n\n');
}

export interface ScaffoldThemePackageOptions {
  readonly packageName: string;
  readonly outDir: string;
  readonly bundle: ParsedThemeBundle;
}

export function scaffoldPublishableThemePackage(options: ScaffoldThemePackageOptions): readonly string[] {
  const { packageName, outDir, bundle } = options;
  fs.mkdirSync(outDir, { recursive: true });

  const pkgJson = {
    name: packageName,
    version: '0.1.0',
    description: `Publishable SVAdmin design token & dual-mode theme package (${packageName})`,
    type: 'module',
    sideEffects: ['*.css'],
    exports: {
      '.': './index.ts',
      './theme.css': './theme.css',
      './tokens.dtcg.json': './tokens.dtcg.json',
      './figma-variables.json': './figma-variables.json',
    },
    files: ['index.ts', 'theme.css', 'tokens.dtcg.json', 'figma-variables.json', 'README.md'],
    keywords: ['svadmin', 'svadmin-theme', 'design-tokens', 'dtcg', 'oklch'],
    license: 'MIT',
  };

  const indexTs = [
    `// ${packageName} — SVAdmin Theme Preset`,
    'export const themePreset = {',
    `  name: ${JSON.stringify(packageName)},`,
    '  seed: {',
    `    colorPrimary: ${JSON.stringify(bundle.brandPrimary)},`,
    `    colorSuccess: ${JSON.stringify(bundle.semanticColors.success)},`,
    `    colorWarning: ${JSON.stringify(bundle.semanticColors.warning)},`,
    `    colorDestructive: ${JSON.stringify(bundle.semanticColors.destructive)},`,
    `    colorInfo: ${JSON.stringify(bundle.semanticColors.info)},`,
    `    borderRadiusPx: ${bundle.borderRadiusPx},`,
    `    fontSizePx: ${bundle.fontSizePx},`,
    '  },',
    `  lightVariables: ${JSON.stringify(bundle.lightVars, null, 2)},`,
    `  darkVariables: ${JSON.stringify(bundle.darkVars, null, 2)},`,
    '} as const;',
    '',
    'export default themePreset;',
    '',
  ].join('\n');

  const readme = [
    `# ${packageName}`,
    '',
    'Standalone SVAdmin theme package generated via `create-svadmin tokens pack`.',
    '',
    '## Usage',
    '',
    '```css',
    '@import "tailwindcss";',
    '@import "@svadmin/ui/tailwind.css";',
    `@import "${packageName}/theme.css";`,
    '```',
    '',
    'Or bind dynamically via `<ConfigProvider themeConfig={{ seed: themePreset.seed }}>`.',
    '',
  ].join('\n');

  const files: Array<[string, string]> = [
    ['package.json', `${JSON.stringify(pkgJson, null, 2)}\n`],
    ['theme.css', renderThemeStylesheet(bundle)],
    ['tokens.dtcg.json', `${JSON.stringify(bundle.dtcgDocument, null, 2)}\n`],
    ['figma-variables.json', `${JSON.stringify(bundle.figmaDocument, null, 2)}\n`],
    ['index.ts', indexTs],
    ['README.md', readme],
  ];

  const written: string[] = [];
  for (const [rel, content] of files) {
    const abs = path.join(outDir, rel);
    fs.writeFileSync(abs, content, 'utf8');
    written.push(abs);
  }
  return written;
}

function readFlag(args: readonly string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx >= 0 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  return undefined;
}

export function tokensCommand(args: string[]): void {
  const [action, ...rest] = args;
  if (action === 'sync') {
    const fromFile = readFlag(rest, '--from');
    if (!fromFile) {
      throw new Error(
        'Usage: create-svadmin tokens sync --from <input.json> [--out-dtcg <tokens.dtcg.json>] [--out-figma <figma.json>] [--out-css <theme.css>]',
      );
    }
    const absFrom = path.resolve(process.cwd(), fromFile);
    const parsedJson = JSON.parse(fs.readFileSync(absFrom, 'utf8')) as Record<string, unknown>;
    const bundle = normalizeThemeSource(parsedJson, readFlag(rest, '--brand'));

    const outDtcg = readFlag(rest, '--out-dtcg');
    const outFigma = readFlag(rest, '--out-figma');
    const outCss = readFlag(rest, '--out-css');

    if (outDtcg) {
      const target = path.resolve(process.cwd(), outDtcg);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, `${JSON.stringify(bundle.dtcgDocument, null, 2)}\n`, 'utf8');
      console.log(pc.green('  ✔') + ` Wrote W3C DTCG tokens → ${target}`);
    }
    if (outFigma) {
      const target = path.resolve(process.cwd(), outFigma);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, `${JSON.stringify(bundle.figmaDocument, null, 2)}\n`, 'utf8');
      console.log(pc.green('  ✔') + ` Wrote Dual-Mode Figma Variables → ${target}`);
    }
    if (outCss) {
      const target = path.resolve(process.cwd(), outCss);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, renderThemeStylesheet(bundle), 'utf8');
      console.log(pc.green('  ✔') + ` Wrote Dual-Mode CSS variables → ${target}`);
    }
    return;
  }

  if (action === 'pack') {
    const positional = rest.filter((item, idx) => {
      if (item.startsWith('--')) return false;
      const prev = idx > 0 ? rest[idx - 1] : undefined;
      return prev !== '--from' && prev !== '--out' && prev !== '--brand';
    });
    const packageName = positional[0];
    if (!packageName) {
      throw new Error(
        'Usage: create-svadmin tokens pack <package-name> [--from <tokens.json>] [--brand <#hex>] [--out <dir>]',
      );
    }
    const fromFile = readFlag(rest, '--from');
    const parsedJson = fromFile
      ? (JSON.parse(fs.readFileSync(path.resolve(process.cwd(), fromFile), 'utf8')) as Record<string, unknown>)
      : undefined;
    const bundle = normalizeThemeSource(parsedJson, readFlag(rest, '--brand'));
    const defaultSlug = packageName.replace(/^@[^/]+\//u, '');
    const outDir = path.resolve(process.cwd(), readFlag(rest, '--out') ?? defaultSlug);
    const written = scaffoldPublishableThemePackage({ packageName, outDir, bundle });
    console.log(pc.green(`  ✔ Packed theme package ${packageName} (${written.length} files) → ${outDir}`));
    return;
  }

  throw new Error(
    'Usage: create-svadmin tokens <sync|pack> ...',
  );
}
