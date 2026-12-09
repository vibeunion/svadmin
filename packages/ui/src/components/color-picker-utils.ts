export type ColorFormat = 'hex' | 'rgb' | 'hsb' | 'hsv' | 'hsl';
export type ColorPickerMode = 'single' | 'gradient';

export interface GradientStop {
  color: string;
  percent: number;
}

export interface LinearGradientValue {
  angle: number;
  stops: GradientStop[];
}

export const DEFAULT_COLOR_PICKER_HEX = '#2563EB';
export const DEFAULT_GRADIENT_SECONDARY_HEX = '#722ED1';
export const DEFAULT_GRADIENT_VALUE = `linear-gradient(90deg, ${DEFAULT_COLOR_PICKER_HEX} 0%, ${DEFAULT_GRADIENT_SECONDARY_HEX} 100%)`;

export interface HsvaColor {
  /** Hue 0..360 */
  h: number;
  /** Saturation 0..100 */
  s: number;
  /** Brightness / Value 0..100 */
  v: number;
  /** Alpha 0..1 */
  a: number;
}

export const DEFAULT_COLOR_PICKER_PRESETS: readonly { label: string; colors: readonly string[] }[] = [
  {
    label: 'Recommended',
    colors: ['#165DFF', '#2563EB', '#722ED1', '#00B42A', '#FF7D00', '#F53F3F', '#0FC6C2', '#111827'],
  },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function hsvaToRgba(hsva: HsvaColor): { r: number; g: number; b: number; a: number } {
  const h = ((hsva.h % 360) + 360) % 360;
  const s = clamp(hsva.s, 0, 100) / 100;
  const v = clamp(hsva.v, 0, 100) / 100;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let rp: number;
  let gp: number;
  let bp: number;
  if (h < 60) [rp, gp, bp] = [c, x, 0];
  else if (h < 120) [rp, gp, bp] = [x, c, 0];
  else if (h < 180) [rp, gp, bp] = [0, c, x];
  else if (h < 240) [rp, gp, bp] = [0, x, c];
  else if (h < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
    a: clamp(Number(hsva.a.toFixed(2)), 0, 1),
  };
}

export function rgbaToHsva(r: number, g: number, b: number, a = 1): HsvaColor {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return {
    h,
    s,
    v,
    a: clamp(a, 0, 1),
  };
}

export function hslaToHsva(h: number, sPercent: number, lPercent: number, a = 1): HsvaColor {
  const s = clamp(sPercent, 0, 100) / 100;
  const l = clamp(lPercent, 0, 100) / 100;
  const v = l + s * Math.min(l, 1 - l);
  const sv = v === 0 ? 0 : 2 * (1 - l / v);
  return {
    h: clamp(h, 0, 360),
    s: clamp(sv * 100, 0, 100),
    v: clamp(v * 100, 0, 100),
    a: clamp(a, 0, 1),
  };
}

export function hsvaToHsla(hsva: HsvaColor): { h: number; s: number; l: number; a: number } {
  const s = clamp(hsva.s, 0, 100) / 100;
  const v = clamp(hsva.v, 0, 100) / 100;
  const l = v * (1 - s / 2);
  const sl = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
  return {
    h: Math.round(((hsva.h % 360) + 360) % 360),
    s: Math.round(sl * 100),
    l: Math.round(l * 100),
    a: clamp(Number(hsva.a.toFixed(2)), 0, 1),
  };
}

export function parseColorToHsva(raw: string | undefined): HsvaColor {
  const input = (raw ?? '').trim();
  if (/^#[0-9a-fA-F]{3}$/.test(input)) {
    const r = parseInt((input[1] ?? '0') + (input[1] ?? '0'), 16);
    const g = parseInt((input[2] ?? '0') + (input[2] ?? '0'), 16);
    const b = parseInt((input[3] ?? '0') + (input[3] ?? '0'), 16);
    return rgbaToHsva(r, g, b, 1);
  }
  if (/^#[0-9a-fA-F]{6}$/.test(input)) {
    const r = parseInt(input.slice(1, 3), 16);
    const g = parseInt(input.slice(3, 5), 16);
    const b = parseInt(input.slice(5, 7), 16);
    return rgbaToHsva(r, g, b, 1);
  }
  if (/^#[0-9a-fA-F]{8}$/.test(input)) {
    const r = parseInt(input.slice(1, 3), 16);
    const g = parseInt(input.slice(3, 5), 16);
    const b = parseInt(input.slice(5, 7), 16);
    const a = parseInt(input.slice(7, 9), 16) / 255;
    return rgbaToHsva(r, g, b, a);
  }
  const rgbMatch = input.match(/^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})(?:[\s,/]+([\d.]+%?))?\s*\)$/i);
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    const alphaRaw = rgbMatch[4];
    const a = alphaRaw
      ? alphaRaw.endsWith('%')
        ? parseFloat(alphaRaw) / 100
        : parseFloat(alphaRaw)
      : 1;
    return rgbaToHsva(r, g, b, Number.isFinite(a) ? a : 1);
  }
  const hsbMatch = input.match(/^(?:hsb|hsv)a?\(\s*(\d{1,3})[\s,]+(\d{1,3})%?[\s,]+(\d{1,3})%?(?:[\s,/]+([\d.]+))?\s*\)$/i);
  if (hsbMatch) {
    return {
      h: clamp(Number(hsbMatch[1]), 0, 360),
      s: clamp(Number(hsbMatch[2]), 0, 100),
      v: clamp(Number(hsbMatch[3]), 0, 100),
      a: hsbMatch[4] ? clamp(Number(hsbMatch[4]), 0, 1) : 1,
    };
  }
  const hslMatch = input.match(/^hsla?\(\s*(\d{1,3})[\s,]+(\d{1,3})%?[\s,]+(\d{1,3})%?(?:[\s,/]+([\d.]+%?))?\s*\)$/i);
  if (hslMatch) {
    const alphaRaw = hslMatch[4];
    const a = alphaRaw
      ? alphaRaw.endsWith('%')
        ? parseFloat(alphaRaw) / 100
        : parseFloat(alphaRaw)
      : 1;
    return hslaToHsva(
      Number(hslMatch[1]),
      Number(hslMatch[2]),
      Number(hslMatch[3]),
      Number.isFinite(a) ? a : 1,
    );
  }
  return parseColorToHsva(DEFAULT_COLOR_PICKER_HEX);
}

export function formatColorFromHsva(hsva: HsvaColor, format: ColorFormat, showAlpha = false): string {
  const { r, g, b, a } = hsvaToRgba(hsva);
  if (format === 'rgb') {
    return showAlpha || a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;
  }
  if (format === 'hsb' || format === 'hsv') {
    const h = Math.round(hsva.h);
    const s = Math.round(hsva.s);
    const v = Math.round(hsva.v);
    const prefix = format === 'hsv' ? 'hsv' : 'hsb';
    return showAlpha || a < 1 ? `${prefix}a(${h}, ${s}%, ${v}%, ${a})` : `${prefix}(${h}, ${s}%, ${v}%)`;
  }
  if (format === 'hsl') {
    const hsl = hsvaToHsla(hsva);
    return showAlpha || hsl.a < 1
      ? `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${hsl.a})`
      : `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
  }
  const hex = `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  if (showAlpha && a < 1) {
    const alphaHex = Math.round(a * 255).toString(16).padStart(2, '0').toUpperCase();
    return `${hex}${alphaHex}`;
  }
  return hex;
}

function defaultGradientValue(): LinearGradientValue {
  return {
    angle: 90,
    stops: [
      { color: DEFAULT_COLOR_PICKER_HEX, percent: 0 },
      { color: DEFAULT_GRADIENT_SECONDARY_HEX, percent: 100 },
    ],
  };
}

export function formatLinearGradient(gradient: LinearGradientValue): string {
  const angle = clamp(Math.round(Number.isFinite(gradient.angle) ? gradient.angle : 90), 0, 360);
  const sourceStops = gradient.stops.length >= 2 ? gradient.stops : defaultGradientValue().stops;
  const stops = [...sourceStops]
    .map((stop) => ({
      color: stop.color.trim() || DEFAULT_COLOR_PICKER_HEX,
      percent: clamp(Math.round(Number.isFinite(stop.percent) ? stop.percent : 0), 0, 100),
    }))
    .sort((a, b) => a.percent - b.percent);
  return `linear-gradient(${angle}deg, ${stops.map((stop) => `${stop.color} ${stop.percent}%`).join(', ')})`;
}

export function parseLinearGradient(raw: string | undefined): LinearGradientValue {
  const input = (raw ?? '').trim();
  if (!/^linear-gradient\(/i.test(input) || !input.endsWith(')')) {
    return defaultGradientValue();
  }
  const inner = input.slice(input.indexOf('(') + 1, -1).trim();
  const segments: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of inner) {
    if (ch === '(') depth += 1;
    else if (ch === ')' && depth > 0) depth -= 1;
    if (ch === ',' && depth === 0) {
      segments.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) segments.push(current.trim());
  if (segments.length < 2) return defaultGradientValue();
  let angle = 90;
  let stopStart = 0;
  const angleMatch = segments[0]?.match(/^(-?\d+(?:\.\d+)?)deg$/i);
  if (angleMatch) {
    angle = clamp(Math.round(Number(angleMatch[1])), 0, 360);
    stopStart = 1;
  }
  const rawStops = segments.slice(stopStart);
  if (rawStops.length < 2) return defaultGradientValue();
  const parsedStops: GradientStop[] = [];
  rawStops.forEach((segment, index) => {
    const match = segment.match(/^(.*?)(?:\s+(\d+(?:\.\d+)?)%)?$/);
    const color = (match?.[1] ?? '').trim() || DEFAULT_COLOR_PICKER_HEX;
    const fallbackPct = Math.round((index / Math.max(1, rawStops.length - 1)) * 100);
    const pct = match?.[2] !== undefined ? Number(match[2]) : fallbackPct;
    parsedStops.push({
      color,
      percent: clamp(Math.round(Number.isFinite(pct) ? pct : fallbackPct), 0, 100),
    });
  });
  return { angle, stops: parsedStops };
}
