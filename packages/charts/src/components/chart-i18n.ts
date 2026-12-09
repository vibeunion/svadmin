export type ChartLocaleMessages = {
  empty: string;
  loading: string;
  error: string;
  zoomIn: string;
  zoomOut: string;
  resetZoom: string;
  panLeft: string;
  panRight: string;
  actual: string;
  target: string;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
  median: string;
  mean: string;
  density: string;
  total: string;
  share: string;
  expandNode: string;
  collapseNode: string;
  exportPng: string;
  exportSvg: string;
  exportCsv: string;
  increase: string;
  decrease: string;
  less: string;
  more: string;
  value: string;
  category: string;
  series: string;
  bar: string;
  line: string;
  rate: string;
  fill: string;
  ratio: string;
  normal: string;
  warning: string;
  critical: string;
  world: string;
  china: string;
  range: string;
  dataTable: string;
  count: string;
  overlap: string;
};

const CATALOG: Record<'en' | 'zh' | 'ja' | 'ko' | 'fr' | 'de' | 'es' | 'ar', ChartLocaleMessages> = {
  en: {
    empty: 'No chart data',
    loading: 'Loading chart…',
    error: 'Failed to load chart',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    resetZoom: 'Reset view',
    panLeft: 'Pan earlier',
    panRight: 'Pan later',
    actual: 'Actual',
    target: 'Target',
    open: 'Open',
    high: 'High',
    low: 'Low',
    close: 'Close',
    volume: 'Volume',
    median: 'Median',
    mean: 'Mean',
    density: 'Density',
    total: 'Total',
    share: 'Share',
    expandNode: 'Expand breakdown',
    collapseNode: 'Collapse breakdown',
    exportPng: 'PNG',
    exportSvg: 'SVG',
    exportCsv: 'CSV',
    increase: 'Increase',
    decrease: 'Decrease',
    less: 'Less',
    more: 'More',
    value: 'Value',
    category: 'Category',
    series: 'Series',
    bar: 'Bar',
    line: 'Line',
    rate: 'Rate',
    fill: 'Fill',
    ratio: 'Ratio',
    normal: 'Normal',
    warning: 'Warning',
    critical: 'Critical',
    world: 'World',
    china: 'China',
    range: 'Range',
    dataTable: 'Chart data',
    count: 'Count',
    overlap: 'Overlap',
  },
  zh: {
    empty: '暂无图表数据',
    loading: '图表加载中…',
    error: '图表加载失败',
    zoomIn: '放大',
    zoomOut: '缩小',
    resetZoom: '重置视图',
    panLeft: '向左平移',
    panRight: '向右平移',
    actual: '实际值',
    target: '目标值',
    open: '开盘',
    high: '最高',
    low: '最低',
    close: '收盘',
    volume: '成交量',
    median: '中位数',
    mean: '均值',
    density: '密度',
    total: '合计',
    share: '占比',
    expandNode: '展开下钻',
    collapseNode: '收起下钻',
    exportPng: '导出 PNG',
    exportSvg: '导出 SVG',
    exportCsv: '导出 CSV',
    increase: '增加',
    decrease: '减少',
    less: '较少',
    more: '较多',
    value: '数值',
    category: '类别',
    series: '系列',
    bar: '柱状',
    line: '折线',
    rate: '比率',
    fill: '填充',
    ratio: '占比',
    normal: '正常',
    warning: '预警',
    critical: '告警',
    world: '世界地图',
    china: '中国地图',
    range: '区间',
    dataTable: '图表数据',
    count: '数量',
    overlap: '交集',
  },
  ja: {
    empty: 'データなし',
    loading: '読み込み中…',
    error: '読み込みエラー',
    zoomIn: '拡大',
    zoomOut: '縮小',
    resetZoom: 'リセット',
    panLeft: '左へ移動',
    panRight: '右へ移動',
    actual: '実績',
    target: '目標',
    open: '始値',
    high: '高値',
    low: '安値',
    close: '終値',
    volume: '出来高',
    median: '中央値',
    mean: '平均',
    density: '密度',
    total: '合計',
    share: '構成比',
    expandNode: '展開',
    collapseNode: '折りたたむ',
    exportPng: 'PNG',
    exportSvg: 'SVG',
    exportCsv: 'CSV',
    increase: '増加',
    decrease: '減少',
    less: '少',
    more: '多',
    value: '値',
    category: 'カテゴリ',
    series: '系列',
    bar: '棒',
    line: '線',
    rate: '率',
    fill: '充填',
    ratio: '比率',
    normal: '正常',
    warning: '警告',
    critical: '危険',
    world: '世界',
    china: '中国',
    range: '範囲',
    dataTable: 'チャートデータ',
    count: '件数',
    overlap: '重複',
  },
  ko: {
    empty: '데이터 없음',
    loading: '불러오는 중…',
    error: '로드 실패',
    zoomIn: '확대',
    zoomOut: '축소',
    resetZoom: '초기화',
    panLeft: '왼쪽 이동',
    panRight: '오른쪽 이동',
    actual: '실제',
    target: '목표',
    open: '시가',
    high: '고가',
    low: '저가',
    close: '종가',
    volume: '거래량',
    median: '중앙값',
    mean: '평균',
    density: '밀도',
    total: '합계',
    share: '비중',
    expandNode: '펼치기',
    collapseNode: '접기',
    exportPng: 'PNG',
    exportSvg: 'SVG',
    exportCsv: 'CSV',
    increase: '증가',
    decrease: '감소',
    less: '적음',
    more: '많음',
    value: '값',
    category: '범주',
    series: '시리즈',
    bar: '막대',
    line: '선',
    rate: '비율',
    fill: '채우기',
    ratio: '비율',
    normal: '정상',
    warning: '경고',
    critical: '위험',
    world: '세계',
    china: '중국',
    range: '범위',
    dataTable: '차트 데이터',
    count: '수량',
    overlap: '교집합',
  },
  fr: {
    empty: 'Aucune donnée',
    loading: 'Chargement…',
    error: 'Erreur de chargement',
    zoomIn: 'Zoomer',
    zoomOut: 'Dézoomer',
    resetZoom: 'Réinitialiser',
    panLeft: 'Précédent',
    panRight: 'Suivant',
    actual: 'Réel',
    target: 'Cible',
    open: 'Ouv.',
    high: 'Haut',
    low: 'Bas',
    close: 'Clôt.',
    volume: 'Volume',
    median: 'Médiane',
    mean: 'Moyenne',
    density: 'Densité',
    total: 'Total',
    share: 'Part',
    expandNode: 'Développer',
    collapseNode: 'Réduire',
    exportPng: 'PNG',
    exportSvg: 'SVG',
    exportCsv: 'CSV',
    increase: 'Hausse',
    decrease: 'Baisse',
    less: 'Moins',
    more: 'Plus',
    value: 'Valeur',
    category: 'Catégorie',
    series: 'Série',
    bar: 'Barre',
    line: 'Ligne',
    rate: 'Taux',
    fill: 'Remplissage',
    ratio: 'Ratio',
    normal: 'Normal',
    warning: 'Alerte',
    critical: 'Critique',
    world: 'Monde',
    china: 'Chine',
    range: 'Plage',
    dataTable: 'Données du graphique',
    count: 'Nombre',
    overlap: 'Intersection',
  },
  de: {
    empty: 'Keine Daten',
    loading: 'Wird geladen…',
    error: 'Fehler beim Laden',
    zoomIn: 'Vergrößern',
    zoomOut: 'Verkleinern',
    resetZoom: 'Zurücksetzen',
    panLeft: 'Zurück',
    panRight: 'Weiter',
    actual: 'Ist',
    target: 'Ziel',
    open: 'Eröffnung',
    high: 'Hoch',
    low: 'Tief',
    close: 'Schluss',
    volume: 'Volumen',
    median: 'Median',
    mean: 'Mittelwert',
    density: 'Dichte',
    total: 'Gesamt',
    share: 'Anteil',
    expandNode: 'Aufklappen',
    collapseNode: 'Einklappen',
    exportPng: 'PNG',
    exportSvg: 'SVG',
    exportCsv: 'CSV',
    increase: 'Anstieg',
    decrease: 'Rückgang',
    less: 'Weniger',
    more: 'Mehr',
    value: 'Wert',
    category: 'Kategorie',
    series: 'Reihe',
    bar: 'Balken',
    line: 'Linie',
    rate: 'Quote',
    fill: 'Füllung',
    ratio: 'Anteil',
    normal: 'Normal',
    warning: 'Warnung',
    critical: 'Kritisch',
    world: 'Welt',
    china: 'China',
    range: 'Bereich',
    dataTable: 'Diagrammdaten',
    count: 'Anzahl',
    overlap: 'Überschneidung',
  },
  es: {
    empty: 'Sin datos',
    loading: 'Cargando…',
    error: 'Error al cargar',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    resetZoom: 'Restablecer',
    panLeft: 'Anterior',
    panRight: 'Siguiente',
    actual: 'Real',
    target: 'Objetivo',
    open: 'Apertura',
    high: 'Máximo',
    low: 'Mínimo',
    close: 'Cierre',
    volume: 'Volumen',
    median: 'Mediana',
    mean: 'Media',
    density: 'Densidad',
    total: 'Total',
    share: 'Cuota',
    expandNode: 'Expandir',
    collapseNode: 'Contraer',
    exportPng: 'PNG',
    exportSvg: 'SVG',
    exportCsv: 'CSV',
    increase: 'Aumento',
    decrease: 'Descenso',
    less: 'Menos',
    more: 'Más',
    value: 'Valor',
    category: 'Categoría',
    series: 'Serie',
    bar: 'Barra',
    line: 'Línea',
    rate: 'Tasa',
    fill: 'Relleno',
    ratio: 'Proporción',
    normal: 'Normal',
    warning: 'Alerta',
    critical: 'Crítico',
    world: 'Mundo',
    china: 'China',
    range: 'Rango',
    dataTable: 'Datos del gráfico',
    count: 'Cantidad',
    overlap: 'Intersección',
  },
  ar: {
    empty: 'لا توجد بيانات',
    loading: 'جارٍ التحميل…',
    error: 'فشل التحميل',
    zoomIn: 'تكبير',
    zoomOut: 'تصغير',
    resetZoom: 'إعادة تعيين',
    panLeft: 'السابق',
    panRight: 'التالي',
    actual: 'الفعلي',
    target: 'المستهدف',
    open: 'الافتتاح',
    high: 'الأعلى',
    low: 'الأدنى',
    close: 'الإغلاق',
    volume: 'الحجم',
    median: 'الوسيط',
    mean: 'المتوسط',
    density: 'الكثافة',
    total: 'الإجمالي',
    share: 'الحصة',
    expandNode: 'توسيع',
    collapseNode: 'طي',
    exportPng: 'PNG',
    exportSvg: 'SVG',
    exportCsv: 'CSV',
    increase: 'زيادة',
    decrease: 'نقصان',
    less: 'أقل',
    more: 'أكثر',
    value: 'القيمة',
    category: 'الفئة',
    series: 'السلسلة',
    bar: 'شريط',
    line: 'خط',
    rate: 'المعدل',
    fill: 'تعبئة',
    ratio: 'النسبة',
    normal: 'طبيعي',
    warning: 'تحذير',
    critical: 'حرج',
    world: 'العالم',
    china: 'الصين',
    range: 'النطاق',
    dataTable: 'بيانات المخطط',
    count: 'العدد',
    overlap: 'تداخل',
  },
};

export function resolveChartLocale(): string {
  if (typeof document !== 'undefined' && document.documentElement?.lang) {
    return document.documentElement.lang;
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    return navigator.language;
  }
  return 'en';
}

export function chartMessages(locale?: string): ChartLocaleMessages {
  const code = (locale ?? resolveChartLocale()).toLowerCase().split('-')[0] ?? 'en';
  if (code in CATALOG) {
    return CATALOG[code as keyof typeof CATALOG];
  }
  return CATALOG.en;
}

export function formatChartNumberLocale(value: number, locale?: string, notation: 'standard' | 'compact' = 'standard'): string {
  if (!Number.isFinite(value)) return '—';
  const targetLocale = locale ?? resolveChartLocale();
  try {
    return new Intl.NumberFormat(targetLocale, {
      notation,
      maximumFractionDigits: notation === 'compact' ? 1 : 2,
    }).format(value);
  } catch {
    return String(value);
  }
}

export function formatChartPercentLocale(ratio: number, locale?: string): string {
  if (!Number.isFinite(ratio)) return '—';
  const targetLocale = locale ?? resolveChartLocale();
  try {
    return new Intl.NumberFormat(targetLocale, {
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(ratio);
  } catch {
    return `${(ratio * 100).toFixed(1)}%`;
  }
}

export function formatChartDateLabel(value: string | number | Date, locale?: string): string {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    try {
      return new Intl.DateTimeFormat(locale ?? resolveChartLocale(), { month: 'short', day: 'numeric' }).format(value);
    } catch {
      return value.toISOString().slice(0, 10);
    }
  }
  return String(value);
}
