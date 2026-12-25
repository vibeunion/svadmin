/**
 * Zero-FOUC Synchronous SSR Theme Hydration Script Builder (`@svadmin/ui`).
 *
 * Eliminates white-to-dark flash (FOUC), border-radius jumps, and density/layout shifts
 * on SSR first paint by generating a strictly sanitized, dependency-free synchronous
 * inline `<script>` snippet aligned with `@svadmin/core` (`svadmin-theme`, `svadmin-color-theme`)
 * and `@svadmin/ui` (`svadmin-ui-preferences`).
 */

export const ZERO_FOUC_DEFAULT_STORAGE_KEY = 'svadmin-ui-preferences';
export const ZERO_FOUC_LEGACY_STORAGE_KEY = 'svadmin:ui-preferences';
export const ZERO_FOUC_DEFAULT_THEME_KEY = 'svadmin-theme';
export const ZERO_FOUC_DEFAULT_COLOR_KEY = 'svadmin-color-theme';

export interface ZeroFoucThemeScriptOptions {
  /** `localStorage` key storing serialized UI preferences JSON (defaults to `'svadmin-ui-preferences'`). */
  readonly storageKey?: string;
  /** `localStorage` key storing `@svadmin/core` theme mode (`'light' | 'dark' | 'system'`, defaults to `'svadmin-theme'`). */
  readonly themeModeKey?: string;
  /** `localStorage` key storing `@svadmin/core` color preset slug (defaults to `'svadmin-color-theme'`). */
  readonly colorThemeKey?: string;
  /** Optional cookie name checked prior to `localStorage` for theme/color overrides (defaults to `'svadmin_theme'`). */
  readonly cookieName?: string;
  /** Fallback color scheme when neither storage nor cookie is set (`'system'` | `'light'` | `'dark'`). */
  readonly defaultColorScheme?: 'system' | 'light' | 'dark';
  /** Fallback theme preset token (`'default'` | `'neutral'` | custom slug). */
  readonly defaultTheme?: string;
  /** Fallback density token (`'compact'` | `'default'` | `'comfortable'`). */
  readonly defaultDensity?: 'compact' | 'default' | 'comfortable';
  /** Fallback layout preset (`'clean-flat'` applies `.layout-clean-flat`; `'classic'` / `'default'` opt out). */
  readonly defaultLayoutPreset?: 'clean-flat' | 'classic' | 'default';
  /** Optional CSP nonce attribute value when injecting `<script nonce="...">`. */
  readonly nonce?: string;
}

const SAFE_TOKEN_RE = /^[A-Za-z0-9_:-]{1,64}$/u;

function sanitizeIdentifier(raw: string | undefined, fallback: string): string {
  if (!raw || !SAFE_TOKEN_RE.test(raw)) return fallback;
  return raw;
}

/**
 * Generates the raw JavaScript IIFE string (without `<script>` wrapper tags) suitable
 * for `{@html `<script>${buildZeroFoucThemeScript()}</script>`}` or CSP-hashed head injection.
 */
export function buildZeroFoucThemeScript(options: ZeroFoucThemeScriptOptions = {}): string {
  const storageKey = sanitizeIdentifier(options.storageKey, ZERO_FOUC_DEFAULT_STORAGE_KEY);
  const themeModeKey = sanitizeIdentifier(options.themeModeKey, ZERO_FOUC_DEFAULT_THEME_KEY);
  const colorThemeKey = sanitizeIdentifier(options.colorThemeKey, ZERO_FOUC_DEFAULT_COLOR_KEY);
  const cookieName = sanitizeIdentifier(options.cookieName, 'svadmin_theme');
  const defaultScheme =
    options.defaultColorScheme === 'dark' || options.defaultColorScheme === 'light'
      ? options.defaultColorScheme
      : 'system';
  const defaultTheme = sanitizeIdentifier(options.defaultTheme, 'default');
  const defaultDensity =
    options.defaultDensity === 'compact' || options.defaultDensity === 'comfortable'
      ? options.defaultDensity
      : 'default';
  const cleanFlatLayout =
    options.defaultLayoutPreset !== 'classic' && options.defaultLayoutPreset !== 'default';
  const checkLegacyKey = storageKey === ZERO_FOUC_DEFAULT_STORAGE_KEY;

  return [
    '(function(){try{',
    'var d=document.documentElement,ls=window.localStorage;',
    `var sk=${JSON.stringify(storageKey)},lsk=${JSON.stringify(ZERO_FOUC_LEGACY_STORAGE_KEY)},mk=${JSON.stringify(themeModeKey)},tk=${JSON.stringify(colorThemeKey)},ck=${JSON.stringify(cookieName)};`,
    `var mode=${JSON.stringify(defaultScheme)},theme=${JSON.stringify(defaultTheme)},dens=${JSON.stringify(defaultDensity)},flat=${cleanFlatLayout ? 'true' : 'false'},brand="",rad=-1;`,
    'var rc=function(n){var m=document.cookie.match(new RegExp("(?:^|;\\\\s*)"+n+"=([^;]+)"));return m&&m[1]?decodeURIComponent(m[1]):"";};',
    'var cScheme=rc("svadmin_color_scheme")||rc("svadmin_theme_mode"),cTheme=rc(ck);',
    'if(cScheme==="dark"||cScheme==="light"||cScheme==="system")mode=cScheme;',
    'if(cTheme==="dark"||cTheme==="light"||cTheme==="system"){if(!cScheme)mode=cTheme;}',
    'else if(cTheme&&/^[A-Za-z0-9_-]{1,32}$/.test(cTheme)){theme=cTheme;}',
    'if(ls){',
    'var sm=ls.getItem(mk);if(sm==="dark"||sm==="light"||sm==="system")mode=sm;',
    'var st=ls.getItem(tk);if(st&&/^[A-Za-z0-9_-]{1,32}$/.test(st.trim()))theme=st.trim();',
    `var raw=ls.getItem(sk)${checkLegacyKey ? '||ls.getItem(lsk)' : ''};`,
    'if(raw){var p=JSON.parse(raw);if(p&&typeof p==="object"){',
    'if(!sm){if(p.colorScheme==="dark"||p.colorScheme==="light"||p.colorScheme==="system")mode=p.colorScheme;',
    'else if(typeof p.darkMode==="boolean")mode=p.darkMode?"dark":"light";}',
    'if(!st&&typeof p.colorPreset==="string"&&/^[A-Za-z0-9_-]{1,32}$/.test(p.colorPreset))theme=p.colorPreset;',
    'if(typeof p.densityPreset==="string"&&/^(compact|default|comfortable)$/.test(p.densityPreset))dens=p.densityPreset;',
    'else if(p.compactDensity===true)dens="compact";',
    'if(typeof p.customBrandColor==="string"&&/^#[0-9a-fA-F]{6}$/.test(p.customBrandColor.trim()))brand=p.customBrandColor.trim();',
    'if(typeof p.borderRadiusPx==="number"&&p.borderRadiusPx>=0&&p.borderRadiusPx<=32&&p.borderRadiusPx!==4)rad=p.borderRadiusPx;',
    'if(typeof p.navigation==="string"&&/^(side|top|mix|split)$/.test(p.navigation))d.dataset.svadminNavigation=p.navigation;',
    'if(typeof p.navigationTheme==="string"&&/^(light|dark|dark-sider|system)$/.test(p.navigationTheme))d.dataset.svadminNavigationTheme=p.navigationTheme;',
    'if(typeof p.contentWidth==="string"&&/^(fluid|fixed|wide)$/.test(p.contentWidth))d.dataset.svadminContentWidth=p.contentWidth;',
    'if(typeof p.surfaceStyle==="string"&&/^(flat|carded)$/.test(p.surfaceStyle))d.dataset.svadminSurfaceStyle=p.surfaceStyle;',
    'if(p.highContrast===true)d.dataset.contrast="high";',
    '}}}',
    'var isDark=mode==="dark"||(mode==="system"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);',
    'var resolved=isDark?"dark":"light";',
    'd.classList.toggle("layout-clean-flat",flat);',
    'd.classList.toggle("dark",isDark);',
    'd.classList.toggle("svadmin-theme-dark",isDark);',
    'd.classList.toggle("svadmin-theme-light",!isDark);',
    'd.setAttribute("data-color-scheme",resolved);',
    'd.setAttribute("data-theme-mode",resolved);',
    'd.setAttribute("data-theme",theme);',
    'd.setAttribute("data-svadmin-density",dens);',
    'd.style.colorScheme=resolved;',
    'if(brand)d.style.setProperty("--svadmin-brand-seed",brand);',
    'if(rad>=0)d.style.setProperty("--radius",rad+"px");',
    '}catch(_e){}})();',
  ].join('');
}

/**
 * Wraps `buildZeroFoucThemeScript` in a `<script data-svadmin-zero-fouc>` HTML tag and
 * injects it immediately before `</head>` in an SSR HTML document chunk (idempotent).
 */
export function injectZeroFoucThemeScriptIntoHtml(
  html: string,
  options: ZeroFoucThemeScriptOptions = {},
): string {
  if (html.includes('data-svadmin-zero-fouc')) return html;
  const nonceAttr =
    options.nonce && SAFE_TOKEN_RE.test(options.nonce) ? ` nonce="${options.nonce}"` : '';
  const tag = `<script data-svadmin-zero-fouc="true"${nonceAttr}>${buildZeroFoucThemeScript(options)}</script>`;
  const headCloseIdx = html.indexOf('</head>');
  if (headCloseIdx >= 0) {
    return `${html.slice(0, headCloseIdx)}${tag}${html.slice(headCloseIdx)}`;
  }
  return `${tag}${html}`;
}
