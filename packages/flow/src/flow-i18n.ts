export interface FlowLabels {
  canvasAriaLabel: string;
  paletteAriaLabel: string;
}

const EN_FLOW_LABELS: FlowLabels = {
  canvasAriaLabel: 'Flow canvas',
  paletteAriaLabel: 'Flow node palette',
};

const FLOW_LABELS: Record<string, FlowLabels> = {
  en: EN_FLOW_LABELS,
  zh: { canvasAriaLabel: '流程画布', paletteAriaLabel: '流程节点面板' },
  ja: { canvasAriaLabel: 'フローキャンバス', paletteAriaLabel: 'フローノードパレット' },
  ko: { canvasAriaLabel: '플로우 캔버스', paletteAriaLabel: '플로우 노드 팔레트' },
  ar: { canvasAriaLabel: 'لوحة التدفق', paletteAriaLabel: 'لوحة عقد التدفق' },
  he: { canvasAriaLabel: 'קנבס זרימה', paletteAriaLabel: 'לוח צמתים' },
  de: { canvasAriaLabel: 'Flow-Arbeitsfläche', paletteAriaLabel: 'Flow-Knotenpalette' },
  fr: { canvasAriaLabel: 'Canevas de flux', paletteAriaLabel: 'Palette de nœuds' },
  es: { canvasAriaLabel: 'Lienzo de flujo', paletteAriaLabel: 'Paleta de nodos' },
};

export function resolveFlowLabels(locale?: string): FlowLabels {
  const raw = locale?.trim()
    || (typeof document !== 'undefined' ? document.documentElement.lang : '')
    || 'en';
  const lang = raw.toLowerCase().split('-')[0] || 'en';
  return FLOW_LABELS[lang] ?? EN_FLOW_LABELS;
}
