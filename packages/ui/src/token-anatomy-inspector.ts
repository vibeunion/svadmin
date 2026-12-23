import {
  COMPONENT_TOKEN_REGISTRY,
  normalizeComponentTokenVar,
  type ComponentTokenGroup,
  type ComponentTokenSpec,
} from './component-tokens.js';
import type { SemanticComponentName } from './semantic-anatomy.js';
import { exportFullComponentTokensDTCG } from './theme-token-export.js';

/**
 * 86 个核心组件语义槽位运行时清单（与 `SemanticSlotMapRegistry` 一一对应），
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
  Trigger: ['root', 'trigger', 'popup', 'arrow'],
  Tooltip: ['trigger', 'content', 'arrow'],
  Popover: ['trigger', 'content', 'header', 'body', 'arrow'],
  Dropdown: ['trigger', 'content', 'item', 'separator'],
  Upload: ['root', 'dropzone', 'list', 'item', 'preview'],
  Descriptions: ['root', 'header', 'title', 'extra', 'table', 'row', 'label', 'content'],
  Watermark: ['root', 'content', 'overlay'],
  Tour: ['mask', 'spotlight', 'popover', 'header', 'body', 'footer', 'indicators'],
  Splitter: ['root', 'panel', 'bar', 'collapseTrigger'],
  QRCode: ['root', 'canvas', 'overlay', 'status'],
  Checkbox: ['root', 'indicator', 'label'],
  Radio: ['root', 'item', 'indicator', 'label'],
  Switch: ['root', 'thumb', 'text'],
  Slider: ['root', 'track', 'range', 'thumb', 'mark'],
  Rate: ['root', 'item', 'icon'],
  ColorPicker: ['root', 'trigger', 'swatch', 'panel', 'gradientBar', 'presets'],
  AutoComplete: ['root', 'input', 'dropdown', 'option', 'empty'],
  TreeSelect: ['root', 'trigger', 'tag', 'dropdown', 'tree', 'node'],
  Mentions: ['root', 'textarea', 'dropdown', 'option'],
  OtpInput: ['root', 'cell', 'separator'],
  TagsInput: ['root', 'tag', 'tagRemove', 'overflow', 'input'],
  NumberInput: ['root', 'input', 'stepper', 'increment', 'decrement'],
  TimePicker: ['root', 'trigger', 'panel', 'column', 'cell', 'footer'],
  SegmentedControl: ['root', 'thumb', 'item', 'icon', 'label'],
  SpaceCompact: ['root', 'item'],
  Avatar: ['root', 'image', 'fallback', 'group'],
  Empty: ['root', 'image', 'title', 'description', 'footer'],
  Result: ['root', 'icon', 'title', 'subtitle', 'extra', 'content'],
  Skeleton: ['root', 'image', 'text', 'line'],
  Progress: ['root', 'track', 'indicator', 'label'],
  Spin: ['root', 'indicator', 'tip', 'content'],
  Statistic: ['root', 'title', 'value', 'prefix', 'suffix'],
  Image: ['root', 'img', 'placeholder', 'overlay'],
  ImagePreview: ['trigger', 'stage', 'img', 'toolbar', 'thumbs', 'close'],
  Masonry: ['root', 'column', 'item'],
  FloatButton: ['anchor', 'root', 'icon', 'text', 'badge'],
  ResizeBox: ['root', 'content', 'edge', 'handle'],
  Breadcrumb: ['root', 'list', 'item', 'link', 'separator'],
  Anchor: ['root', 'ink', 'link', 'title'],
  Affix: ['root', 'placeholder', 'fixed'],
  BackTop: ['root', 'icon'],
  PageHeader: ['root', 'heading', 'title', 'subtitle', 'extra', 'content', 'footer'],
  AppShell: ['root', 'header', 'sidebar', 'main', 'footer'],
  Sidebar: ['root', 'header', 'nav', 'item', 'footer', 'rail'],
  MultiTab: ['root', 'list', 'tab', 'close', 'extra'],
  Command: ['root', 'input', 'list', 'group', 'item', 'empty', 'shortcut'],
  ContextMenu: ['trigger', 'content', 'item', 'separator', 'subTrigger'],
  AlertDialog: ['overlay', 'content', 'header', 'title', 'description', 'footer'],
  HoverCard: ['trigger', 'content', 'arrow'],
  ScrollArea: ['root', 'viewport', 'scrollbar', 'thumb'],
  Separator: ['root', 'label'],
  Calendar: ['root', 'header', 'grid', 'row', 'cell', 'day'],
  Carousel: ['root', 'viewport', 'container', 'slide', 'prev', 'next', 'dots'],
  Typography: ['root', 'content', 'expand', 'copy', 'edit'],
  Notification: ['root', 'icon', 'title', 'description', 'actions', 'progress', 'close'],
  Toast: ['root', 'icon', 'title', 'description', 'action', 'close'],
  Popconfirm: ['trigger', 'content', 'icon', 'title', 'description', 'actions'],
  EditableTable: ['root', 'header', 'row', 'cell', 'editor', 'creator'],
  ProList: ['root', 'toolbar', 'search', 'alert', 'list', 'item', 'avatar', 'header', 'title', 'description', 'content', 'actions', 'footer'],
  QueryFilter: ['root', 'fields', 'item', 'actions', 'collapseTrigger'],
  StepsForm: ['root', 'steps', 'step', 'body', 'submitter'],
  CopilotPanel: ['root', 'header', 'contextBar', 'thread', 'composer'],
  ThoughtChain: ['root', 'item', 'icon', 'header', 'content', 'footer'],
  PromptInput: ['root', 'header', 'textarea', 'toolbar', 'submit'],
  Bubble: ['root', 'avatar', 'header', 'content', 'footer', 'extra'],
  SplitGroup: ['root', 'pane', 'resizer', 'handle'],
  TreeTable: ['root', 'toolbar', 'header', 'row', 'cell', 'indent', 'switcher', 'empty'],
  CheckCard: ['root', 'header', 'avatar', 'title', 'description', 'extra', 'indicator'],
  LightFilter: ['root', 'item', 'trigger', 'clear', 'dropdown', 'footer'],
  KpiCard: ['root', 'header', 'title', 'value', 'trend', 'sparkline', 'footer'],
  Divider: ['root', 'line', 'text'],
  Countdown: ['root', 'label', 'value', 'separator', 'suffix'],
  TooltipSingleton: ['root', 'floater', 'content', 'arrow'],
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

export interface DualModeContrastPairResult {
  readonly id: string;
  readonly component: string;
  readonly label: string;
  readonly lightFg: string;
  readonly lightBg: string;
  readonly lightRatio: number | null;
  readonly lightLevel: WcagContrastLevel;
  readonly darkFg: string;
  readonly darkBg: string;
  readonly darkRatio: number | null;
  readonly darkLevel: WcagContrastLevel;
  readonly passed: boolean;
}

export interface DualModeContrastAuditReport {
  readonly brandColor: string;
  readonly lightRamp: readonly string[];
  readonly darkRamp: readonly string[];
  readonly pairs: readonly DualModeContrastPairResult[];
  readonly passedCount: number;
  readonly failedCount: number;
  readonly passRatePct: number;
}

function mixRgbHex(baseHex: string, targetHex: string, weight: number): string {
  const c1 = parseRgbChannels(baseHex) ?? [22, 93, 255, 1];
  const c2 = parseRgbChannels(targetHex) ?? [255, 255, 255, 1];
  const w = Math.max(0, Math.min(1, weight));
  const r = Math.round(c1[0] * (1 - w) + c2[0] * w);
  const g = Math.round(c1[1] * (1 - w) + c2[1] * w);
  const b = Math.round(c1[2] * (1 - w) + c2[2] * w);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function auditDualModeTokenContrast(options?: {
  readonly brandColor?: string;
  readonly overrides?: TokenOverrideMap;
  readonly minRatio?: number;
}): DualModeContrastAuditReport {
  const rawBrand = options?.brandColor?.trim() || '#165DFF';
  const brandColor = parseRgbChannels(rawBrand) ? rawBrand : '#165DFF';
  const minRatio = options?.minRatio ?? 4.5;
  const overrides = options?.overrides ?? {};

  const lightWeights = [0.9, 0.76, 0.58, 0.4, 0.2, 0, -0.14, -0.28, -0.44, -0.6];
  const lightRamp = lightWeights.map((w) =>
    w >= 0 ? mixRgbHex(brandColor, '#ffffff', w) : mixRgbHex(brandColor, '#000000', Math.abs(w)),
  );
  const darkRamp = [...lightRamp].reverse();

  const btnPrimaryBg = overrides['Button']?.['primaryBg']?.trim() || brandColor;
  const btnPrimaryColor = overrides['Button']?.['primaryColor']?.trim() || '#ffffff';
  const tableHeaderBgLight = overrides['Table']?.['headerBg']?.trim() || '#f2f3f5';
  const tableHeaderColorLight = overrides['Table']?.['headerColor']?.trim() || '#1d2129';
  const inputBgLight = overrides['Input']?.['bg']?.trim() || '#f2f3f5';
  const inputColorLight = overrides['Input']?.['color']?.trim() || '#1d2129';

  const rawPairs: Array<{
    id: string;
    component: string;
    label: string;
    lightFg: string;
    lightBg: string;
    darkFg: string;
    darkBg: string;
  }> = [
    {
      id: 'canvas-body',
      component: 'Canvas',
      label: 'Primary Text on Card Surface',
      lightFg: '#1d2129',
      lightBg: '#ffffff',
      darkFg: '#e6e6e6',
      darkBg: '#232324',
    },
    {
      id: 'canvas-muted',
      component: 'Canvas',
      label: 'Muted Text on Muted Fill',
      lightFg: '#4e5969',
      lightBg: '#f7f8fa',
      darkFg: '#b3b3b3',
      darkBg: '#17171a',
    },
    {
      id: 'button-primary',
      component: 'Button',
      label: 'Button Primary Foreground / Background',
      lightFg: btnPrimaryColor,
      lightBg: btnPrimaryBg,
      darkFg: btnPrimaryColor,
      darkBg: btnPrimaryBg,
    },
    {
      id: 'table-header',
      component: 'Table',
      label: 'Table Header Text / Header Fill',
      lightFg: tableHeaderColorLight,
      lightBg: tableHeaderBgLight,
      darkFg: '#e6e6e6',
      darkBg: '#2a2a2b',
    },
    {
      id: 'input-control',
      component: 'Input',
      label: 'Input Text / Filled Control Background',
      lightFg: inputColorLight,
      lightBg: inputBgLight,
      darkFg: '#e6e6e6',
      darkBg: '#2a2a2b',
    },
    {
      id: 'badge-brand',
      component: 'Tag',
      label: 'Brand Step-7 Text on Step-1 Tinted Tag',
      lightFg: lightRamp[7] ?? '#0e42d2',
      lightBg: lightRamp[0] ?? '#e8f3ff',
      darkFg: darkRamp[8] ?? '#e8f3ff',
      darkBg: darkRamp[1] ?? '#1b2b4a',
    },
  ];

  for (const [comp, map] of Object.entries(overrides)) {
    if (['Button', 'Table', 'Input'].includes(comp)) continue;
    const fgCandidate = map['color']?.trim() || map['textColor']?.trim();
    const bgCandidate = map['bg']?.trim() || map['background']?.trim();
    if (fgCandidate && bgCandidate && parseRgbChannels(fgCandidate) && parseRgbChannels(bgCandidate)) {
      rawPairs.push({
        id: `custom-${comp}`,
        component: comp,
        label: `${comp} Custom Override Pair`,
        lightFg: fgCandidate,
        lightBg: bgCandidate,
        darkFg: fgCandidate,
        darkBg: bgCandidate,
      });
    }
  }

  const pairs: DualModeContrastPairResult[] = rawPairs.map((pair) => {
    const lRatio = computeWcagContrastRatio(pair.lightFg, pair.lightBg);
    const dRatio = computeWcagContrastRatio(pair.darkFg, pair.darkBg);
    const lEval = evaluateWcagContrastBadge(lRatio);
    const dEval = evaluateWcagContrastBadge(dRatio);
    const passed = (lRatio !== null ? lRatio >= minRatio : false) && (dRatio !== null ? dRatio >= minRatio : false);
    return {
      ...pair,
      lightRatio: lRatio,
      lightLevel: lEval.level,
      darkRatio: dRatio,
      darkLevel: dEval.level,
      passed,
    };
  });

  const passedCount = pairs.filter((p) => p.passed).length;
  const failedCount = pairs.length - passedCount;
  const passRatePct = pairs.length > 0 ? Math.round((passedCount / pairs.length) * 100) : 100;

  return {
    brandColor,
    lightRamp,
    darkRamp,
    pairs,
    passedCount,
    failedCount,
    passRatePct,
  };
}
