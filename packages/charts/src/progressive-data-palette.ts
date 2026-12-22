/**
 * Horizon-14 (`h14-9`): 20-color progressive odd/even categorical data palette.
 *
 * - Steps `1..10` (0-based `0, 2, 4, ..., 18`) are high-contrast base hues.
 * - Steps `11..20` (0-based `1, 3, 5, ..., 19`) are their lighter companion tints.
 * - `<= 10` series pick only odd steps so adjacent series never collide on tints.
 * - `11..20` series expand smoothly across the full ramp; `> 20` cycle cleanly.
 */

/** Official light-mode 20-step categorical ramp aligned with `--color-data-1..20`. */
export const LIGHT_DATA_PALETTE_20: readonly string[] = [
  '#4080FF',
  '#BEDAFF',
  '#55C5FD',
  '#9CDCFC',
  '#FF7D00',
  '#FFCF8B',
  '#4CD263',
  '#AFF0B5',
  '#A871E3',
  '#DDBEF6',
  '#F7BA1E',
  '#FADC6D',
  '#9FDB1D',
  '#C9E968',
  '#F979B7',
  '#FB9DC7',
  '#0FC6C2',
  '#86E8DD',
  '#E865DF',
  '#F7BAEF',
];

/**
 * APCA-balanced dark-mode 20-step ramp lifting luminance against `#17171A` / `#232324`
 * surfaces while preserving the same odd/even hue pairing as the light ramp.
 */
export const DARK_DATA_PALETTE_20: readonly string[] = [
  '#7AA7FF',
  '#B8D4FF',
  '#5FD0FF',
  '#A6E4FF',
  '#FF9A3D',
  '#FFD0A1',
  '#5FE078',
  '#B4F5C0',
  '#C08CFF',
  '#E0C6FF',
  '#FFCC4D',
  '#FFE79A',
  '#B8EE4A',
  '#D8F79A',
  '#FF8DC8',
  '#FFC0E1',
  '#2FE0DB',
  '#A9F3EE',
  '#F27BEA',
  '#FBC9F5',
];

export type DataPaletteMode = 'light' | 'dark';

export interface ProgressiveDataPaletteOptions {
  readonly mode?: DataPaletteMode;
  readonly cssVariables?: Readonly<Record<string, string>>;
  readonly rootElement?: Element | null;
}

const DATA_TOKEN_COUNT = 20;

function safeGetComputedStyle(element: Element | null): CSSStyleDeclaration | null {
  if (!element || typeof globalThis.getComputedStyle !== 'function') return null;
  try {
    return globalThis.getComputedStyle(element);
  } catch {
    return null;
  }
}

function detectDarkMode(rootElement: Element | null): boolean {
  if (!rootElement) return false;
  const classList = rootElement.classList;
  if (classList?.contains('dark')) return true;
  if (rootElement.getAttribute('data-theme') === 'dark') return true;
  if (rootElement.getAttribute('data-color-scheme') === 'dark') return true;
  return false;
}

function readCssOverride(
  token: string,
  options: ProgressiveDataPaletteOptions,
  computed: CSSStyleDeclaration | null,
): string | undefined {
  const direct = options.cssVariables?.[token];
  if (typeof direct === 'string' && direct.trim().length > 0) return direct.trim();
  if (!computed) return undefined;
  const value = computed.getPropertyValue(token);
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

function resolvePalette20(options: ProgressiveDataPaletteOptions): readonly string[] {
  const rootElement =
    options.rootElement ?? (typeof document !== 'undefined' ? document.documentElement : null);
  const mode: DataPaletteMode = options.mode ?? (detectDarkMode(rootElement) ? 'dark' : 'light');
  const fallback = mode === 'dark' ? DARK_DATA_PALETTE_20 : LIGHT_DATA_PALETTE_20;
  const computed = safeGetComputedStyle(rootElement);

  const resolved: string[] = [];
  for (let i = 0; i < DATA_TOKEN_COUNT; i += 1) {
    const token = `--color-data-${i + 1}`;
    resolved.push(readCssOverride(token, options, computed) ?? fallback[i] ?? LIGHT_DATA_PALETTE_20[i] ?? '#4080FF');
  }
  return resolved;
}

/**
 * Resolve the progressive categorical data palette for a series count.
 * Reads live `--color-data-1..20` overrides from `cssVariables` or computed styles.
 */
export function resolveProgressiveDataPalette(
  seriesCount: number,
  options: ProgressiveDataPaletteOptions = {},
): string[] {
  const count = Number.isFinite(seriesCount) ? Math.max(0, Math.floor(seriesCount)) : 0;
  if (count === 0) return [];
  const palette20 = resolvePalette20(options);
  const firstFallback = palette20[0] ?? '#4080FF';

  if (count <= 10) {
    const odds: string[] = [];
    for (let i = 0; i < count; i += 1) {
      odds.push(palette20[i * 2] ?? firstFallback);
    }
    return odds;
  }

  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(palette20[i % DATA_TOKEN_COUNT] ?? firstFallback);
  }
  return out;
}

/** Build the CSS custom property map for `--color-data-1..20` in the requested mode. */
export function buildDataPaletteCssVariables(
  mode: DataPaletteMode = 'light',
): Record<string, string> {
  const ramp = mode === 'dark' ? DARK_DATA_PALETTE_20 : LIGHT_DATA_PALETTE_20;
  const vars: Record<string, string> = {};
  for (let i = 0; i < DATA_TOKEN_COUNT; i += 1) {
    vars[`--color-data-${i + 1}`] = ramp[i] ?? '#4080FF';
  }
  return vars;
}

/**
 * Observe theme changes (class, data-theme, data-color-scheme, style on
 * `document.documentElement`, plus `prefers-color-scheme`). SSR-safe no-op cleanup.
 */
export function observeDataPaletteThemeChanges(
  onChange: (palette20: readonly string[], mode: DataPaletteMode) => void,
  rootElement?: Element | null,
): () => void {
  const root =
    rootElement ?? (typeof document !== 'undefined' ? document.documentElement : null);
  if (!root || typeof MutationObserver === 'undefined') return () => {};

  let disposed = false;
  const emit = (): void => {
    if (disposed) return;
    const mode: DataPaletteMode = detectDarkMode(root) ? 'dark' : 'light';
    const palette20 = resolvePalette20({ rootElement: root });
    onChange(palette20, mode);
  };

  const observer = new MutationObserver(() => emit());
  const attributeFilter = ['class', 'data-theme', 'data-color-scheme', 'style'];
  observer.observe(root, { attributes: true, attributeFilter });

  const docRoot = typeof document !== 'undefined' ? document.documentElement : null;
  if (docRoot && docRoot !== root) {
    observer.observe(docRoot, { attributes: true, attributeFilter });
  }

  let mediaQuery: MediaQueryList | null = null;
  const mediaHandler = (): void => emit();
  if (typeof globalThis.matchMedia === 'function') {
    mediaQuery = globalThis.matchMedia('(prefers-color-scheme: dark)');
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', mediaHandler);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(mediaHandler);
    }
  }

  return () => {
    disposed = true;
    observer.disconnect();
    if (mediaQuery) {
      if (typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', mediaHandler);
      } else if (typeof mediaQuery.removeListener === 'function') {
        mediaQuery.removeListener(mediaHandler);
      }
    }
  };
}
