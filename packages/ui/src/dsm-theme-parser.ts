import { generatePerceptualRamp } from './theme-token-algorithm.js';

export type RawTokenMap = Record<string, string>;
export interface RawCssResult { light: RawTokenMap; dark: RawTokenMap }

const DARK_SELECTOR_RE = /(?:\.dark\b|\.svadmin-theme-dark\b|\[data-color-scheme\s*=\s*["']?dark["']?\]|\[data-theme\s*=\s*["']?dark["']?\]|prefers-color-scheme\s*:\s*dark)/iu;
const COLOR_KEY_RE = /^--(?:color-|primary(?:-\d+|$)|success(?:-\d+|$)|warning(?:-\d+|$)|danger(?:-\d+|$)|destructive(?:-|$)|info(?:-\d+|$)|brand(?:-\d+|$)|brandblue(?:-\d+|$)|accent(?:-|$)|background(?:-|$)|foreground(?:-|$)|card(?:-|$)|popover(?:-|$)|muted(?:-|$)|border(?:-\d+|$)|input(?:-|$)|ring(?:-|$)|sidebar(?:-|$)|link(?:-\d+|$)|chart(?:-\d+|$)|svadmin-(?:fill|bg)-\d|svadmin-text-[1-5])/iu;
const TRIPLET_RE = /^\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*$/u;
const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/iu;
const RGB_FN_RE = /^rgba?\(\s*([0-9.]+%?)[\s,]+([0-9.]+%?)[\s,]+([0-9.]+%?)(?:[\s,/]+([0-9.]+%?))?\s*\)$/iu;

function clampChannel(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function channelToNumber(raw: string): number {
  return raw.endsWith('%') ? (Number.parseFloat(raw) / 100) * 255 : Number.parseFloat(raw);
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((n) => clampChannel(n).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

export function normalizeColorValue(rawValue: string): string | undefined {
  const value = rawValue.trim();
  if (!value) return undefined;
  const hex = value.match(HEX_RE);
  if (hex?.[1]) {
    const digits = hex[1].toUpperCase();
    if (digits.length === 3 || digits.length === 4) {
      return `#${digits.split('').map((d) => `${d}${d}`).join('')}`;
    }
    return `#${digits}`;
  }
  const triplet = value.match(TRIPLET_RE);
  if (triplet) return rgbToHex(Number(triplet[1]), Number(triplet[2]), Number(triplet[3]));
  const rgb = value.match(RGB_FN_RE);
  if (rgb) {
    const r = channelToNumber(rgb[1] ?? '0');
    const g = channelToNumber(rgb[2] ?? '0');
    const b = channelToNumber(rgb[3] ?? '0');
    const alphaRaw = rgb[4];
    if (alphaRaw) {
      const rawAlpha = alphaRaw.endsWith('%') ? Number.parseFloat(alphaRaw) / 100 : Number.parseFloat(alphaRaw);
      const a = Math.max(0, Math.min(1, Number.isFinite(rawAlpha) ? rawAlpha : 1));
      if (a < 1) return `rgba(${clampChannel(r)}, ${clampChannel(g)}, ${clampChannel(b)}, ${Number(a.toFixed(3))})`;
    }
    return rgbToHex(r, g, b);
  }
  return undefined;
}

export function parsePx(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const match = value.trim().match(/^(-?[0-9.]+)\s*(px|rem|em)?$/iu);
  if (!match?.[1]) return undefined;
  const num = Number.parseFloat(match[1]);
  if (!Number.isFinite(num)) return undefined;
  const unit = (match[2] ?? 'px').toLowerCase();
  return unit === 'rem' || unit === 'em' ? Math.round(num * 16 * 100) / 100 : Math.round(num * 100) / 100;
}

function resolveAliases(tokens: RawTokenMap): RawTokenMap {
  const out: RawTokenMap = { ...tokens };
  for (let pass = 0; pass < 6; pass += 1) {
    let changed = false;
    for (const [key, value] of Object.entries(out)) {
      const next = value.replace(/var\(\s*(--[a-z0-9-]+)\s*\)/giu, (whole, ref: string) => out[ref] ?? whole);
      if (next !== value) {
        out[key] = next;
        changed = true;
      }
    }
    if (!changed) break;
  }
  return out;
}

function normalizeTokenMap(raw: RawTokenMap, warnings: string[], source: string): RawTokenMap {
  const resolved = resolveAliases(raw);
  const out: RawTokenMap = {};
  for (const [key, value] of Object.entries(resolved)) {
    const trimmed = value.trim();
    if (!trimmed || !key.startsWith('--')) continue;
    if (COLOR_KEY_RE.test(key) || TRIPLET_RE.test(trimmed) || HEX_RE.test(trimmed) || RGB_FN_RE.test(trimmed)) {
      const color = normalizeColorValue(trimmed);
      if (color) {
        out[key] = color;
        continue;
      }
      if (COLOR_KEY_RE.test(key) && !/^(?:var|color-mix|oklch|oklab|hsl)\(/iu.test(trimmed)) {
        warnings.push(`${source}: unable to normalize color value for ${key}: ${trimmed}`);
      }
    }
    out[key] = trimmed;
  }
  return out;
}

function recordDeclaration(decl: string, dark: boolean, light: RawTokenMap, darkMap: RawTokenMap): void {
  if (!decl.startsWith('--')) return;
  const split = decl.indexOf(':');
  if (split <= 2) return;
  const name = decl.slice(0, split).trim();
  const value = decl.slice(split + 1).trim();
  (dark ? darkMap : light)[name] = value;
}

function extractCssTokens(cssText: string, warnings: string[]): RawCssResult {
  const light: RawTokenMap = {};
  const dark: RawTokenMap = {};
  const source = cssText.replace(/\/\*[\s\S]*?\*\//gu, '');
  const stack: Array<{ header: string; dark: boolean }> = [];
  let segment = '';
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === '{') {
      const header = segment.trim();
      const parentDark = stack.length > 0 && stack[stack.length - 1]?.dark === true;
      const isAtRule = header.startsWith('@');
      const isDark = parentDark || (isAtRule && header.includes('prefers-color-scheme') && DARK_SELECTOR_RE.test(header)) || (!isAtRule && DARK_SELECTOR_RE.test(header));
      stack.push({ header, dark: isDark });
      segment = '';
    } else if (ch === '}' || ch === ';') {
      const top = stack[stack.length - 1];
      if (top && !top.header.startsWith('@')) recordDeclaration(segment.trim(), top.dark, light, dark);
      if (ch === '}') stack.pop();
      segment = '';
    } else {
      segment += ch;
    }
  }
  for (const key of Object.keys(light)) {
    if (!key.startsWith('--')) warnings.push(`Ignored invalid CSS custom property: ${key}`);
  }
  return { light, dark };
}

function collectJsonTokens(
  input: Record<string, unknown>,
  target: RawTokenMap,
  prefix: string,
  warnings: string[],
): void {
  for (const [key, raw] of Object.entries(input)) {
    if (key === 'light' || key === 'dark' || key === '$mode' || key === '$type' || key === '$description') continue;
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      const obj = raw as Record<string, unknown>;
      if ('$value' in obj) {
        const tokenValue = obj['$value'];
        if (typeof tokenValue === 'string' || typeof tokenValue === 'number') {
          const tokenName = key.startsWith('--') ? key : `--${prefix ? `${prefix}-` : ''}${key}`.replace(/[-_]+/gu, '-');
          target[tokenName] = String(tokenValue);
        }
        continue;
      }
      const nextPrefix = key.startsWith('--') ? key.slice(2) : `${prefix ? `${prefix}-` : ''}${key}`;
      collectJsonTokens(obj, target, nextPrefix, warnings);
      continue;
    }
    if (typeof raw !== 'string' && typeof raw !== 'number') {
      warnings.push(`Ignored unsupported JSON theme value for ${key}`);
      continue;
    }
    const tokenName = key.startsWith('--') ? key : `--${prefix ? `${prefix}-` : ''}${key}`.replace(/[-_]+/gu, '-');
    target[tokenName] = String(raw);
  }
}

function parseObject(input: Record<string, unknown>, warnings: string[]): RawCssResult {
  const light: RawTokenMap = {};
  const dark: RawTokenMap = {};
  const nestedLight = input['light'];
  const nestedDark = input['dark'];
  if (nestedLight && typeof nestedLight === 'object' && !Array.isArray(nestedLight)) {
    collectJsonTokens(nestedLight as Record<string, unknown>, light, '', warnings);
  }
  if (nestedDark && typeof nestedDark === 'object' && !Array.isArray(nestedDark)) {
    collectJsonTokens(nestedDark as Record<string, unknown>, dark, '', warnings);
  }
  const containers = new Set(['tokens', 'variables', 'cssVariables', 'theme', 'colors', 'color']);
  for (const containerKey of containers) {
    const nested = input[containerKey];
    if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
      const prefix = containerKey === 'color' || containerKey === 'colors' ? 'color' : '';
      collectJsonTokens(nested as Record<string, unknown>, light, prefix, warnings);
    }
  }
  const rest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (key === 'light' || key === 'dark' || containers.has(key)) continue;
    rest[key] = value;
  }
  collectJsonTokens(rest, light, '', warnings);
  return { light, dark };
}

function parseJsonInput(input: string | Readonly<Record<string, unknown>>, warnings: string[]): RawCssResult {
  if (typeof input !== 'string') return parseObject(input as Record<string, unknown>, warnings);
  try {
    const parsed: unknown = JSON.parse(input);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      warnings.push('JSON theme input must be an object.');
      return { light: {}, dark: {} };
    }
    return parseObject(parsed as Record<string, unknown>, warnings);
  } catch {
    warnings.push('Invalid JSON theme input; treating input as CSS.');
    return extractCssTokens(input, warnings);
  }
}

export function parseRawCssTheme(cssText: string, warnings: string[]): RawCssResult {
  return extractCssTokens(cssText, warnings);
}

export function parseRawJsonTheme(
  input: string | Readonly<Record<string, unknown>>,
  warnings: string[],
): RawCssResult {
  return parseJsonInput(input, warnings);
}

export function normalizeModeTokens(rawInput: RawTokenMap, warnings: string[], source: string): RawTokenMap {
  return normalizeTokenMap(rawInput, warnings, source);
}

export function findToken(tokens: RawTokenMap, names: readonly string[]): string | undefined {
  for (const name of names) {
    const value = tokens[name];
    if (value && normalizeColorValue(value)) return normalizeColorValue(value);
  }
  return undefined;
}

export function readRamp(tokens: RawTokenMap, prefixes: readonly string[]): string[] | undefined {
  for (const prefix of prefixes) {
    const found: string[] = [];
    let any = false;
    for (let step = 1; step <= 10; step += 1) {
      const raw = tokens[`--${prefix}-${step}`] ?? tokens[`--color-${prefix}-${step}`];
      if (raw) {
        any = true;
        found.push(normalizeColorValue(raw) ?? raw);
      } else {
        found.push('');
      }
    }
    if (any) return found;
  }
  return undefined;
}

export function completeRamp(steps: string[], seed: string | undefined, dark: boolean): string[] {
  const base = steps[5] || seed;
  const normalizedBase = base ? normalizeColorValue(base) : undefined;
  if (!normalizedBase) return steps;
  const derived = generatePerceptualRamp(normalizedBase, dark);
  if (steps.length === 0) return [...derived];
  return steps.map((value, idx) => value || derived[idx] || normalizedBase);
}
