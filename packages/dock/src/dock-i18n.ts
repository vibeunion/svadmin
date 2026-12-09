export interface DockLabels {
  ariaLabel: string;
  workspaceTitle: string;
  workspaceDescription: string;
}

const EN_DOCK_LABELS: DockLabels = {
  ariaLabel: 'Dock workspace',
  workspaceTitle: 'Workspace',
  workspaceDescription: 'Panels are restored automatically on your next visit.',
};

const DOCK_LABELS: Record<string, DockLabels> = {
  en: EN_DOCK_LABELS,
  zh: {
    ariaLabel: '停靠工作区',
    workspaceTitle: '工作区',
    workspaceDescription: '面板布局将在下次访问时自动恢复。',
  },
  ja: {
    ariaLabel: 'ドックワークスペース',
    workspaceTitle: 'ワークスペース',
    workspaceDescription: '次回のアクセス時にパネル配置が自動的に復元されます。',
  },
  ko: {
    ariaLabel: '도킹 작업 공간',
    workspaceTitle: '작업 공간',
    workspaceDescription: '다음 방문 시 패널 레이아웃이 자동으로 복원됩니다.',
  },
  ar: {
    ariaLabel: 'مساحة عمل قابلة للإرساء',
    workspaceTitle: 'مساحة العمل',
    workspaceDescription: 'تتم استعادة اللوحات تلقائياً في زيارتك القادمة.',
  },
  he: {
    ariaLabel: 'סביבת עבודה מעוגנת',
    workspaceTitle: 'סביבת עבודה',
    workspaceDescription: 'החלוניות ישוחזרו אוטומטית בביקור הבא.',
  },
  de: {
    ariaLabel: 'Dock-Arbeitsbereich',
    workspaceTitle: 'Arbeitsbereich',
    workspaceDescription: 'Panels werden beim nächsten Besuch automatisch wiederhergestellt.',
  },
  fr: {
    ariaLabel: 'Espace ancrable',
    workspaceTitle: 'Espace de travail',
    workspaceDescription: 'Les panneaux sont restaurés automatiquement lors de votre prochaine visite.',
  },
  es: {
    ariaLabel: 'Área acoplable',
    workspaceTitle: 'Espacio de trabajo',
    workspaceDescription: 'Los paneles se restauran automáticamente en tu próxima visita.',
  },
};

export function resolveDockLabels(locale?: string): DockLabels {
  const raw = locale?.trim()
    || (typeof document !== 'undefined' ? document.documentElement.lang : '')
    || 'en';
  const lang = raw.toLowerCase().split('-')[0] || 'en';
  return DOCK_LABELS[lang] ?? EN_DOCK_LABELS;
}
