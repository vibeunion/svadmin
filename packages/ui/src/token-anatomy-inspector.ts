import {
  COMPONENT_TOKEN_REGISTRY,
  normalizeComponentTokenVar,
  type ComponentTokenGroup,
  type ComponentTokenSpec,
} from './component-tokens.js';
import type { SemanticComponentName } from './semantic-anatomy.js';
import { exportFullComponentTokensDTCG } from './theme-token-export.js';

/**
 * 28 个核心组件语义槽位运行时清单（与 `SemanticSlotMapRegistry` 一一对应），
 * 供可视化主题工作台与 DOM Hover Anatomy 检查器实时提示可用 `classNames` / `styles` 键名。
 */
export const SEMANTIC_SLOT_CATALOG: Readonly<Record<SemanticComponentName, readonly string[]>> = Object.freeze({
  Button: ['root', 'icon', 'restriction'],
  Badge: ['root', 'dot'],
  Input: ['wrapper', 'input', 'prefix', 'suffix', 'addonBefore', 'addonAfter', 'count'],
  Textarea: ['root', 'textarea', 'count'],
  Select: ['root', 'trigger', 'dropdown', 'listbox', 'option', 'tag', 'header', 'footer'],
  Table: ['root', 'header', 'headerCell', 'viewport', 'body', 'row', 'cell', 'footer'],
  Form: ['root', 'body', 'footer'],
  FormItem: ['root', 'label', 'control', 'help', 'error'],
  Card: ['root', 'cover', 'header', 'title', 'action', 'body', 'loading'],
  Tabs: ['root', 'bar', 'list', 'trigger', 'content'],
  Menu: ['root', 'list', 'item', 'icon', 'label', 'submenu'],
  Modal: ['overlay', 'content', 'header', 'body', 'footer', 'loading', 'fullscreen', 'close'],
  Drawer: ['overlay', 'panel', 'header', 'content', 'footer', 'resizeHandle', 'loading', 'close'],
  Alert: ['root', 'icon', 'title', 'description', 'action'],
  Tag: ['root', 'icon', 'close'],
  Pagination: ['root', 'item', 'prev', 'next', 'jumper', 'summary'],
  DatePicker: ['root', 'trigger', 'panel', 'cell', 'footer'],
  Cascader: ['root', 'trigger', 'display', 'tag', 'panel', 'option'],
  Tree: ['root', 'row', 'indent', 'switcher', 'item', 'label', 'empty'],
  Transfer: ['root', 'panel', 'header', 'search', 'list', 'item', 'operations'],
  Steps: ['root', 'item', 'action', 'indicator', 'title', 'description', 'connector'],
  Collapse: ['root', 'item', 'header', 'trigger', 'icon', 'content', 'body'],
  Timeline: ['root', 'item', 'dot', 'content', 'time', 'title', 'description'],
  Tooltip: ['trigger', 'content', 'arrow'],
  Popover: ['trigger', 'content', 'header', 'body', 'arrow'],
  Dropdown: ['trigger', 'content', 'item', 'separator'],
  Upload: ['root', 'dropzone', 'list', 'item', 'preview'],
  Descriptions: ['root', 'header', 'title', 'extra', 'table', 'row', 'label', 'content'],
});

export type TokenOverrideMap = Readonly<Record<string, Readonly<Record<string, string>>>>;

export type WcagContrastLevel = 'AAA' | 'AA' | 'AA-Large' | 'Fail' | 'Unknown';

export interface WcagContrastReport {
  readonly ratio: number | null;
  readonly level: WcagContrastLevel;
}

export interface InspectedDomAnatomy {
  readonly tagName: string;
  readonly componentName: string | null;
  readonly slotAttr: string | null;
  readonly availableSemanticSlots: readonly string[];
  readonly foregroundColor: string;
  readonly backgroundColor: string;
  readonly contrast: WcagContrastReport;
}

export function listComponentTokenGroups(): readonly ComponentTokenGroup[] {
  const seen = new Set<ComponentTokenGroup>();
  for (const entry of COMPONENT_TOKEN_REGISTRY) {
    seen.add(entry.component);
  }
  return [...seen];
}

export function filterComponentTokenSpecs(options: {
  readonly group?: ComponentTokenGroup | 'ALL';
  readonly query?: string;
}): readonly ComponentTokenSpec[] {
  const group = options.group ?? 'ALL';
  const q = (options.query ?? '').trim().toLowerCase();
  return COMPONENT_TOKEN_REGISTRY.filter((item) => {
    if (group !== 'ALL' && item.component !== group) return false;
    if (!q) return true;
    return (
      item.component.toLowerCase().includes(q) ||
      item.token.toLowerCase().includes(q) ||
      item.cssVar.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.descriptionZh.toLowerCase().includes(q)
    );
  });
}

function parseRgbChannels(rawColor: string): readonly [number, number, number, number] | null {
  const trimmed = rawColor.trim();
  const hex3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/iu.exec(trimmed);
  if (hex3) {
    return [
      Number.parseInt(`${hex3[1]}${hex3[1]}`, 16),
      Number.parseInt(`${hex3[2]}${hex3[2]}`, 16),
      Number.parseInt(`${hex3[3]}${hex3[3]}`, 16),
      1,
    ];
  }
  const hex6 = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/iu.exec(trimmed);
  if (hex6) {
    return [
      Number.parseInt(hex6[1] ?? '00', 16),
      Number.parseInt(hex6[2] ?? '00', 16),
      Number.parseInt(hex6[3] ?? '00', 16),
      1,
    ];
  }
  const rgbMatch = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/iu.exec(trimmed);
  if (rgbMatch) {
    const r = Math.max(0, Math.min(255, Number(rgbMatch[1])));
    const g = Math.max(0, Math.min(255, Number(rgbMatch[2])));
    const b = Math.max(0, Math.min(255, Number(rgbMatch[3])));
    const a = rgbMatch[4] !== undefined ? Math.max(0, Math.min(1, Number(rgbMatch[4]))) : 1;
    if ([r, g, b, a].every(Number.isFinite)) {
      return [r, g, b, a];
    }
  }
  return null;
}

function relativeLuminance(r: number, g: number, b: number): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function computeWcagContrastRatio(
  foregroundColor: string,
  backgroundColor: string,
): number | null {
  const fg = parseRgbChannels(foregroundColor);
  const bg = parseRgbChannels(backgroundColor);
  if (!fg || !bg || bg[3] === 0) return null;
  const l1 = relativeLuminance(fg[0], fg[1], fg[2]);
  const l2 = relativeLuminance(bg[0], bg[1], bg[2]);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export function evaluateWcagContrastBadge(ratio: number | null): WcagContrastReport {
  if (ratio === null || !Number.isFinite(ratio)) {
    return { ratio: null, level: 'Unknown' };
  }
  if (ratio >= 7) return { ratio, level: 'AAA' };
  if (ratio >= 4.5) return { ratio, level: 'AA' };
  if (ratio >= 3) return { ratio, level: 'AA-Large' };
  return { ratio, level: 'Fail' };
}

function normalizeComponentNameToSemantic(raw: string | null): SemanticComponentName | null {
  if (!raw) return null;
  const cleaned = raw.trim();
  const keys = Object.keys(SEMANTIC_SLOT_CATALOG) as SemanticComponentName[];
  const direct = keys.find((k) => k.toLowerCase() === cleaned.toLowerCase());
  if (direct) return direct;
  if (cleaned === 'AutoTable' || cleaned === 'VirtualTable') return 'Table';
  if (cleaned === 'RichSelect') return 'Select';
  if (cleaned === 'FileUpload') return 'Upload';
  if (cleaned === 'ProDescriptions') return 'Descriptions';
  if (cleaned === 'ProCard') return 'Card';
  if (cleaned === 'ListPagination') return 'Pagination';
  if (cleaned === 'CascaderPanel') return 'Cascader';
  return null;
}

export function inspectDomElementAnatomy(element: Element): InspectedDomAnatomy {
  const slotEl = element.closest('[data-slot]');
  const compEl = element.closest('[data-svadmin-component]:not([data-svadmin-component="TokenAnatomyInspector"])');
  const slotAttr = element.getAttribute('data-slot') ?? slotEl?.getAttribute('data-slot') ?? null;
  const slotDerivedComp = slotAttr ? slotAttr.split('-')[0] ?? null : null;
  const explicitComp =
    element.getAttribute('data-svadmin-component') ??
    (compEl && (!slotEl || slotEl.contains(compEl)) ? compEl.getAttribute('data-svadmin-component') : null);
  const rawComp =
    (explicitComp && explicitComp !== 'TokenAnatomyInspector' ? explicitComp : null) ??
    slotDerivedComp ??
    (compEl?.getAttribute('data-svadmin-component') ?? null);
  const semanticName = normalizeComponentNameToSemantic(rawComp) ?? normalizeComponentNameToSemantic(slotDerivedComp);

  let fg = '#1d2129';
  let bg = '#ffffff';
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    fg = window.getComputedStyle(element).color || fg;
    let cursor: Element | null = element;
    while (cursor) {
      const candidateBg = window.getComputedStyle(cursor).backgroundColor;
      const parsed = candidateBg ? parseRgbChannels(candidateBg) : null;
      if (parsed && parsed[3] > 0.05) {
        bg = candidateBg;
        break;
      }
      cursor = cursor.parentElement;
    }
  }

  const ratio = computeWcagContrastRatio(fg, bg);
  return {
    tagName: element.tagName.toLowerCase(),
    componentName: semanticName ?? rawComp,
    slotAttr,
    availableSemanticSlots: semanticName ? SEMANTIC_SLOT_CATALOG[semanticName] : [],
    foregroundColor: fg,
    backgroundColor: bg,
    contrast: evaluateWcagContrastBadge(ratio),
  };
}

export function buildInlineTokenStyleString(overrides: TokenOverrideMap): string {
  const pairs: string[] = [];
  for (const [comp, tokens] of Object.entries(overrides)) {
    for (const [tokenKey, val] of Object.entries(tokens)) {
      const trimmed = val.trim();
      if (!trimmed) continue;
      pairs.push(`${normalizeComponentTokenVar(comp, tokenKey)}: ${trimmed}`);
    }
  }
  return pairs.join('; ');
}

export function generateConfigProviderThemeCode(overrides: TokenOverrideMap): string {
  const cleaned: Record<string, Record<string, string>> = {};
  for (const [comp, tokens] of Object.entries(overrides)) {
    const validEntries = Object.entries(tokens).filter(([, v]) => v.trim().length > 0);
    if (validEntries.length > 0) {
      cleaned[comp] = Object.fromEntries(validEntries.map(([k, v]) => [k, v.trim()]));
    }
  }
  const serialized = JSON.stringify({ components: cleaned }, null, 2);
  return `<ConfigProvider themeConfig={${serialized}}>\n  {@render children?.()}\n</ConfigProvider>`;
}

export function generateThemeCssCode(overrides: TokenOverrideMap): string {
  const lines: string[] = [':root, .svadmin-theme {'];
  for (const [comp, tokens] of Object.entries(overrides)) {
    for (const [tokenKey, val] of Object.entries(tokens)) {
      const trimmed = val.trim();
      if (!trimmed) continue;
      lines.push(`  ${normalizeComponentTokenVar(comp, tokenKey)}: ${trimmed};`);
    }
  }
  lines.push('}');
  return lines.join('\n');
}

export function generateTokenInspectorDtcgCode(overrides: TokenOverrideMap): string {
  const cleaned: Partial<Record<ComponentTokenGroup, Record<string, string>>> = {};
  for (const [comp, tokens] of Object.entries(overrides)) {
    const entries = Object.entries(tokens).filter(([, v]) => v.trim().length > 0);
    if (entries.length > 0) {
      cleaned[comp as ComponentTokenGroup] = Object.fromEntries(entries);
    }
  }
  return exportFullComponentTokensDTCG({
    customBrandColor: '#165DFF',
    borderRadiusPx: 6,
    fontSizePx: 14,
    densityPreset: 'default',
    fontFamilyPreset: 'sans',
    componentRegistryOverrides: cleaned,
  });
}
