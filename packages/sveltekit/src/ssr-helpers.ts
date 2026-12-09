import { definedOptions } from '@svadmin/core/options';
import type { LocaleDirection } from '@svadmin/core/locales/loader';

export type AdminColorScheme = 'light' | 'dark' | 'system';
export type AdminThemeMode = 'light' | 'dark';

export interface SvelteKitCookieReader {
  get: (name: string) => string | undefined;
}

export interface SvelteKitHandleEventLike {
  cookies: SvelteKitCookieReader;
  request: { headers: { get: (name: string) => string | null } };
  url: URL;
  locals: object;
}

export interface SvelteKitResolveOptionsLike {
  transformPageChunk?: (input: { html: string; done: boolean }) => string | undefined | Promise<string | undefined>;
  filterSerializedResponseHeaders?: (name: string, value: string) => boolean;
  preload?: (input: { type: 'font' | 'css' | 'js' | 'asset'; path: string }) => boolean;
}

export type SvelteKitHandle<TEvent extends SvelteKitHandleEventLike = SvelteKitHandleEventLike> = (input: {
  event: TEvent;
  resolve: (event: TEvent, opts?: SvelteKitResolveOptionsLike) => Promise<Response> | Response;
}) => Promise<Response> | Response;

export interface InjectHtmlPageAttributesInput {
  lang: string;
  dir: LocaleDirection;
  theme?: string;
  themeMode?: AdminThemeMode;
  colorScheme: AdminColorScheme;
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function sanitizeJsonValue(value: unknown, seen = new WeakSet<object>()): unknown {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  if (typeof value !== 'object') return undefined;
  if (seen.has(value)) return undefined;
  seen.add(value);

  if (Array.isArray(value)) {
    const items = value
      .map((item) => sanitizeJsonValue(item, seen))
      .map((item) => (item === undefined ? null : item));
    seen.delete(value);
    return items;
  }

  if (!isPlainObject(value)) {
    seen.delete(value);
    return undefined;
  }

  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (entry === undefined || typeof entry === 'function' || typeof entry === 'symbol') continue;
    const sanitized = sanitizeJsonValue(entry, seen);
    if (sanitized !== undefined) {
      out[key] = sanitized;
    }
  }
  seen.delete(value);
  return out;
}

export function sanitizeRecord(value: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  if (!value) return undefined;
  const sanitized = sanitizeJsonValue(value);
  return isPlainObject(sanitized) ? sanitized : undefined;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function setOrReplaceHtmlAttr(attrs: string, name: string, value: string): string {
  const escaped = escapeHtmlAttr(value);
  const pattern = new RegExp(`(\\s)${name}\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s>]+)`, 'i');
  if (pattern.test(attrs)) {
    return attrs.replace(pattern, `$1${name}="${escaped}"`);
  }
  return `${attrs} ${name}="${escaped}"`;
}

function mergeHtmlClassAttr(attrs: string, modeClass: AdminThemeMode): string {
  const pattern = /(\sclass\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i;
  const match = pattern.exec(attrs);
  if (match) {
    const existingRaw = match[2] ?? match[3] ?? match[4] ?? '';
    const tokens = existingRaw
      .split(/\s+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 0 && token !== 'light' && token !== 'dark');
    tokens.push(modeClass);
    return attrs.replace(pattern, `$1"${escapeHtmlAttr(tokens.join(' '))}"`);
  }
  return `${attrs} class="${modeClass}"`;
}

export function injectHtmlPageAttributes(
  html: string,
  attrs: InjectHtmlPageAttributesInput,
): string {
  const resolvedMode: AdminThemeMode = attrs.themeMode ?? (attrs.colorScheme === 'dark' ? 'dark' : 'light');
  return html.replace(/<html\b([^>]*)>/i, (_full, existingAttrs: string) => {
    let next = mergeHtmlClassAttr(existingAttrs, resolvedMode);
    next = setOrReplaceHtmlAttr(next, 'lang', attrs.lang);
    next = setOrReplaceHtmlAttr(next, 'dir', attrs.dir);
    if (attrs.theme) {
      next = setOrReplaceHtmlAttr(next, 'data-theme', attrs.theme);
    }
    next = setOrReplaceHtmlAttr(next, 'data-theme-mode', resolvedMode);
    next = setOrReplaceHtmlAttr(next, 'data-color-scheme', attrs.colorScheme);
    return `<html${next}>`;
  });
}

function mergeResolveOptions(
  outerOpts: SvelteKitResolveOptionsLike | undefined,
  innerOpts: SvelteKitResolveOptionsLike | undefined,
): SvelteKitResolveOptionsLike | undefined {
  if (!outerOpts) return innerOpts;
  if (!innerOpts) return outerOpts;
  return definedOptions({
    transformPageChunk: outerOpts.transformPageChunk && innerOpts.transformPageChunk
      ? async (input: { html: string; done: boolean }) => {
          const innerHtml = await innerOpts.transformPageChunk?.(input);
          return outerOpts.transformPageChunk?.({ html: innerHtml ?? input.html, done: input.done });
        }
      : (outerOpts.transformPageChunk ?? innerOpts.transformPageChunk),
    filterSerializedResponseHeaders: outerOpts.filterSerializedResponseHeaders && innerOpts.filterSerializedResponseHeaders
      ? (name: string, value: string) =>
          Boolean(outerOpts.filterSerializedResponseHeaders?.(name, value)
            || innerOpts.filterSerializedResponseHeaders?.(name, value))
      : (outerOpts.filterSerializedResponseHeaders ?? innerOpts.filterSerializedResponseHeaders),
    preload: outerOpts.preload && innerOpts.preload
      ? (input: { type: 'font' | 'css' | 'js' | 'asset'; path: string }) =>
          Boolean(outerOpts.preload?.(input) && innerOpts.preload?.(input))
      : (outerOpts.preload ?? innerOpts.preload),
  });
}

/** 组合多个 SvelteKit `handle` 钩子，按序执行并合并 `transformPageChunk` 等解析选项。 */
export function composeSvelteKitHandles<TEvent extends SvelteKitHandleEventLike = SvelteKitHandleEventLike>(
  ...handles: ReadonlyArray<SvelteKitHandle<TEvent> | null | undefined>
): SvelteKitHandle<TEvent> {
  const activeHandles = handles.filter((h): h is SvelteKitHandle<TEvent> => typeof h === 'function');

  return async ({ event, resolve }) => {
    const dispatch = async (
      index: number,
      currentEvent: TEvent,
      accumulatedOpts?: SvelteKitResolveOptionsLike,
    ): Promise<Response> => {
      const handle = activeHandles[index];
      if (!handle) {
        return await resolve(currentEvent, accumulatedOpts);
      }
      return await handle({
        event: currentEvent,
        resolve: (nextEvent, nextOpts) =>
          dispatch(index + 1, nextEvent, mergeResolveOptions(accumulatedOpts, nextOpts)),
      });
    };
    return await dispatch(0, event);
  };
}
