/**
 * Convert untrusted display values to text. Callers must render the result with
 * normal Svelte interpolation so the framework escapes markup characters.
 */
export function toSafeText(value: unknown, fallback = ''): string {
  return value === null || value === undefined ? fallback : String(value);
}

const URI_SCHEME = /^([a-z][a-z\d+.-]*):/iu;
const SAFE_HREF_SCHEMES = new Set(['http', 'https', 'mailto', 'tel']);
const SAFE_DATA_IMAGE_URI =
  /^data:image\/(?:png|gif|jpe?g|webp|avif|bmp|x-icon|vnd\.microsoft\.icon);base64,[a-z0-9+/=]+$/iu;
const RELATIVE_RESOLUTION_BASE = 'https://svadmin.invalid/base/page';

export interface SafeHrefOptions {
  /** 仅在显式用于栅格图片 `src` 时允许安全的 base64 `data:image/*`（始终拒绝 `image/svg+xml`） */
  readonly allowDataImage?: boolean;
}

function hasUnsafeHrefCharacters(value: string): boolean {
  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0;
    if (
      codePoint <= 0x1f
      || (codePoint >= 0x7f && codePoint <= 0x9f)
      || (codePoint >= 0x200b && codePoint <= 0x200f)
      || (codePoint >= 0x2028 && codePoint <= 0x202e)
      || codePoint === 0x2060
      || codePoint === 0xfeff
    ) {
      return true;
    }
  }
  return false;
}

function hasBackslashBeforeQueryOrHash(href: string): boolean {
  const boundary = href.search(/[?#]/u);
  const head = boundary === -1 ? href : href.slice(0, boundary);
  return head.includes('\\');
}

/**
 * Convert an untrusted value into a navigation-safe href.
 *
 * Same-origin relative references are preserved, while protocol-relative (`//`, `/\`, `\\`)
 * and backslash-confused paths fail closed. Absolute references are limited to
 * http(s), mailto, tel, and browser-created http(s) blob URLs (plus opt-in raster
 * `data:image/*` when `allowDataImage` is explicitly enabled).
 */
export function toSafeHref(value: unknown, options?: SafeHrefOptions): string | undefined {
  if (value === null || value === undefined) return undefined;

  const href = String(value).trim();
  if (!href || hasUnsafeHrefCharacters(href)) return undefined;

  // 拒绝协议相对路径（如 //attacker.tld、/\attacker.tld、/%5Cattacker.tld）及路径段中的反斜杠混淆
  if (
    /^[/\\]{2}/u.test(href)
    || /^(?:\/|%2f|%5c)(?:\/|\\|%2f|%5c)/iu.test(href)
    || href.startsWith('\\')
    || hasBackslashBeforeQueryOrHash(href)
  ) {
    return undefined;
  }

  const scheme = URI_SCHEME.exec(href)?.[1]?.toLowerCase();
  if (!scheme) {
    try {
      const resolved = new URL(href, RELATIVE_RESOLUTION_BASE);
      return resolved.origin === 'https://svadmin.invalid' && resolved.protocol === 'https:'
        ? href
        : undefined;
    } catch {
      return undefined;
    }
  }

  if (scheme === 'data') {
    const allowDataImage =
      typeof options === 'object' && options !== null && options.allowDataImage === true;
    return allowDataImage && SAFE_DATA_IMAGE_URI.test(href) ? href : undefined;
  }

  if (scheme === 'blob') {
    try {
      const blobUrl = new URL(href);
      const innerUrl = new URL(blobUrl.pathname);
      return (innerUrl.protocol === 'http:' || innerUrl.protocol === 'https:')
        && Boolean(innerUrl.hostname)
        ? href
        : undefined;
    } catch {
      return undefined;
    }
  }

  if (!SAFE_HREF_SCHEMES.has(scheme)) return undefined;

  if (scheme === 'http' || scheme === 'https') {
    // 要求显式 `http(s)://<host>`，拒绝 `http:attacker.tld` 或 `https:///attacker.tld`
    if (!/^https?:\/\/[^/\\\s]/iu.test(href)) return undefined;
    try {
      const parsed = new URL(href);
      return parsed.protocol === `${scheme}:` && Boolean(parsed.hostname) ? href : undefined;
    } catch {
      return undefined;
    }
  }

  try {
    return new URL(href).protocol === `${scheme}:` ? href : undefined;
  } catch {
    return undefined;
  }
}
