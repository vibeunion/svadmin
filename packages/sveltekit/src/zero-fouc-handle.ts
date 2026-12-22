/**
 * Zero-FOUC Synchronous SSR Theme Hydration Hook for SvelteKit (`@svadmin/sveltekit/server`).
 *
 * Injects a synchronous blocking `<script data-svadmin-zero-fouc="true">` tag before `</head>`
 * via SvelteKit's `resolve(event, { transformPageChunk })` hook so `.dark`, `data-color-scheme`,
 * `data-theme`, `data-svadmin-density`, `--svadmin-brand-seed`, and `--radius` are restored
 * before first paint with zero flicker and zero XSS surface.
 */

import type { SvelteKitCookieReader, SvelteKitResolveOptionsLike } from './ssr-helpers';

export interface SvelteKitZeroFoucOptions {
  readonly storageKey?: string;
  readonly cookieName?: string;
  readonly themeCookieName?: string;
  readonly densityCookieName?: string;
  readonly defaultColorScheme?: 'system' | 'light' | 'dark';
  readonly defaultTheme?: string;
  readonly defaultDensity?: 'compact' | 'default' | 'comfortable';
  readonly nonce?: string;
}

export interface ZeroFoucEventLike {
  readonly cookies: SvelteKitCookieReader;
}

const SAFE_IDENT_RE = /^[A-Za-z0-9_:-]{1,64}$/u;

function cleanIdent(raw: string | undefined, fallback: string): string {
  return raw && SAFE_IDENT_RE.test(raw) ? raw : fallback;
}

export function buildSvelteKitZeroFoucScript(options: SvelteKitZeroFoucOptions = {}): string {
  const storageKey = cleanIdent(options.storageKey, 'svadmin:ui-preferences');
  const cookieName = cleanIdent(options.cookieName, 'svadmin_theme');
  const defaultScheme =
    options.defaultColorScheme === 'dark' || options.defaultColorScheme === 'light'
      ? options.defaultColorScheme
      : 'system';
  const defaultTheme = cleanIdent(options.defaultTheme, 'default');
  const defaultDensity =
    options.defaultDensity === 'compact' || options.defaultDensity === 'comfortable'
      ? options.defaultDensity
      : 'default';

  return [
    '(function(){try{',
    'var d=document.documentElement;',
    `var sk=${JSON.stringify(storageKey)},ck=${JSON.stringify(cookieName)};`,
    `var mode=${JSON.stringify(defaultScheme)},theme=${JSON.stringify(defaultTheme)},dens=${JSON.stringify(defaultDensity)},brand="",rad=0;`,
    'var cm=document.cookie.match(new RegExp("(?:^|;\\\\s*)"+ck+"=([^;]+)"));',
    'if(cm&&cm[1]){var cv=decodeURIComponent(cm[1]);if(cv==="dark"||cv==="light"||cv==="system")mode=cv;}',
    'var raw=window.localStorage?window.localStorage.getItem(sk):null;',
    'if(raw){var p=JSON.parse(raw);if(p&&typeof p==="object"){',
    'if(p.colorScheme==="dark"||p.colorScheme==="light"||p.colorScheme==="system")mode=p.colorScheme;',
    'else if(typeof p.darkMode==="boolean")mode=p.darkMode?"dark":"light";',
    'if(typeof p.colorPreset==="string"&&/^[A-Za-z0-9_-]{1,32}$/.test(p.colorPreset))theme=p.colorPreset;',
    'if(typeof p.densityPreset==="string"&&/^(compact|default|comfortable)$/.test(p.densityPreset))dens=p.densityPreset;',
    'if(typeof p.customBrandColor==="string"&&/^#[0-9a-fA-F]{6}$/.test(p.customBrandColor))brand=p.customBrandColor;',
    'if(typeof p.borderRadiusPx==="number"&&p.borderRadiusPx>=0&&p.borderRadiusPx<=32)rad=p.borderRadiusPx;',
    '}}',
    'var isDark=mode==="dark"||(mode==="system"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);',
    'var resolved=isDark?"dark":"light";',
    'd.classList.toggle("dark",isDark);',
    'd.setAttribute("data-color-scheme",resolved);',
    'd.setAttribute("data-theme",theme);',
    'd.setAttribute("data-svadmin-density",dens);',
    'd.style.colorScheme=resolved;',
    'if(brand)d.style.setProperty("--svadmin-brand-seed",brand);',
    'if(rad>0)d.style.setProperty("--radius",rad+"px");',
    '}catch(_e){}})();',
  ].join('');
}

export function injectSvelteKitZeroFoucHtml(
  html: string,
  options: SvelteKitZeroFoucOptions = {},
): string {
  if (html.includes('data-svadmin-zero-fouc')) return html;
  const nonceAttr =
    options.nonce && SAFE_IDENT_RE.test(options.nonce) ? ` nonce="${options.nonce}"` : '';
  const tag = `<script data-svadmin-zero-fouc="true"${nonceAttr}>${buildSvelteKitZeroFoucScript(options)}</script>`;
  const idx = html.indexOf('</head>');
  return idx >= 0 ? `${html.slice(0, idx)}${tag}${html.slice(idx)}` : `${tag}${html}`;
}

export function createZeroFoucThemeHandle(options: SvelteKitZeroFoucOptions = {}) {
  return async <TEvent extends ZeroFoucEventLike>({
    event,
    resolve,
  }: {
    event: TEvent;
    resolve: (event: TEvent, opts?: SvelteKitResolveOptionsLike) => Promise<Response> | Response;
  }): Promise<Response> => {
    const schemeCookie =
      event.cookies.get(cleanIdent(options.cookieName, 'svadmin_theme')) ??
      event.cookies.get('svadmin-color-scheme');
    const themeCookie = event.cookies.get(cleanIdent(options.themeCookieName, 'svadmin-theme'));
    const densityCookie = event.cookies.get(cleanIdent(options.densityCookieName, 'svadmin-density'));

    const effectiveOptions: SvelteKitZeroFoucOptions = {
      ...options,
      ...(schemeCookie === 'dark' || schemeCookie === 'light' || schemeCookie === 'system'
        ? { defaultColorScheme: schemeCookie }
        : {}),
      ...(themeCookie && SAFE_IDENT_RE.test(themeCookie)
        ? { defaultTheme: themeCookie }
        : {}),
      ...(densityCookie === 'compact' || densityCookie === 'default' || densityCookie === 'comfortable'
        ? { defaultDensity: densityCookie }
        : {}),
    };
    return await resolve(event, {
      transformPageChunk: ({ html }: { html: string }) =>
        injectSvelteKitZeroFoucHtml(html, effectiveOptions),
    });
  };
}
