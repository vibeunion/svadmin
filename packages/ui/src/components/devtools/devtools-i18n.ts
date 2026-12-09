/**
 * Full 17-locale UI dictionary for SVAdmin DevTools.
 * Aligns with the 17 locales defined in `@svadmin/core/locales`.
 */

export interface DevtoolsMessages {
  readonly title: string;
  readonly inspectStart: string;
  readonly inspectStop: string;
  readonly inspectHint: string;
  readonly inspectCopied: string;
  readonly tabState: string;
  readonly tabProviders: string;
  readonly tabCache: string;
  readonly tabAccess: string;
  readonly tabTokens: string;
  readonly tabNetwork: string;
  readonly tabRoute: string;
  readonly tabInferencer: string;
  readonly tabSelfHealing: string;
  readonly router: string;
  readonly path: string;
  readonly theme: string;
  readonly mode: string;
  readonly color: string;
  readonly i18n: string;
  readonly locale: string;
  readonly resources: string;
  readonly fields: string;
  readonly accessMap: string;
  readonly accessMapEmpty: string;
  readonly initialState: string;
  readonly initialStateEmpty: string;
  readonly modelInspector: string;
  readonly modelPlaceholder: string;
  readonly inspectBtn: string;
  readonly refresh: string;
  readonly loading: string;
  readonly sseStream: string;
  readonly sseConnect: string;
  readonly sseDisconnect: string;
  readonly sseConnected: string;
  readonly sseDisconnected: string;
  readonly sensitiveHidden: string;
  readonly dataProviders: string;
  readonly frameworkProviders: string;
  readonly configured: string;
  readonly fallback: string;
  readonly endpointHidden: string;
  readonly accessTitle: string;
  readonly copyCall: string;
  readonly copied: string;
  readonly evaluateCan: string;
  readonly checking: string;
  readonly allowed: string;
  readonly denied: string;
  readonly clearHistory: string;
  readonly filterHistory: string;
  readonly tokenTitle: string;
  readonly tokenFilter: string;
  readonly tokenAll: string;
  readonly tokenColor: string;
  readonly tokenLayout: string;
  readonly tokenResetAll: string;
  readonly tokenEdited: string;
  readonly copyCss: string;
  readonly networkTitle: string;
  readonly httpTitle: string;
  readonly httpEmpty: string;
  readonly dataEmpty: string;
  readonly copySummary: string;
  readonly clear: string;
  readonly routeTitle: string;
  readonly copySnapshot: string;
  readonly activeRoute: string;
  readonly activeLocale: string;
  readonly registeredResources: string;
  readonly reactiveUpdates: string;
  readonly selfHealingTitle: string;
  readonly selfHealingSubtitle: string;
  readonly retryFailed: string;
  readonly clearStale: string;
  readonly resetErrors: string;
  readonly copyJson: string;
  readonly copyPrompt: string;
}

const EN: DevtoolsMessages = {
  title: 'svadmin DevTools',
  inspectStart: 'Vibe Inspect (Ctrl+Shift+X)',
  inspectStop: 'Exit Inspect',
  inspectHint: '(Click to copy AI Prompt)',
  inspectCopied: 'Copied AI Prompt & Writeback Patch!',
  tabState: 'State',
  tabProviders: 'Providers',
  tabCache: 'Cache',
  tabAccess: 'Access',
  tabTokens: 'Tokens',
  tabNetwork: 'Network',
  tabRoute: 'Route',
  tabInferencer: 'Inferencer',
  tabSelfHealing: 'Self-Healing',
  router: 'Router',
  path: 'Path',
  theme: 'Theme',
  mode: 'Mode',
  color: 'Color',
  i18n: 'i18n',
  locale: 'Locale',
  resources: 'Resources',
  fields: 'fields',
  accessMap: 'Live Access (useAccess)',
  accessMapEmpty: 'No synchronous access rules active in context.',
  initialState: 'Initial State (@@initialState)',
  initialStateEmpty: 'No initialState loaded yet.',
  modelInspector: 'Model Inspector (useModel)',
  modelPlaceholder: 'Model namespace (e.g. user, settings)',
  inspectBtn: 'Inspect',
  refresh: 'Refresh',
  loading: 'Loading…',
  sseStream: 'SSE Telemetry Stream',
  sseConnect: 'Connect',
  sseDisconnect: 'Disconnect',
  sseConnected: 'Connected',
  sseDisconnected: 'Idle',
  sensitiveHidden: 'Sensitive values are hidden: endpoints, credentials, record data, and payloads.',
  dataProviders: 'Data providers',
  frameworkProviders: 'Framework providers',
  configured: 'configured',
  fallback: 'fallback',
  endpointHidden: 'Endpoint hidden',
  accessTitle: 'RBAC / Access Tester',
  copyCall: 'Copy Call',
  copied: 'Copied',
  evaluateCan: 'Evaluate accessControlProvider.can()',
  checking: 'Checking…',
  allowed: 'ALLOWED',
  denied: 'DENIED',
  clearHistory: 'Clear history',
  filterHistory: 'Filter check history…',
  tokenTitle: 'Live Design Token Editor',
  tokenFilter: 'Filter token name or value…',
  tokenAll: 'All',
  tokenColor: 'Colors',
  tokenLayout: 'Layout',
  tokenResetAll: 'Reset All',
  tokenEdited: 'edited',
  copyCss: 'Copy CSS',
  networkTitle: 'DataProvider Waterfall',
  httpTitle: 'Native HTTP / Fetch Requests',
  httpEmpty: 'No native fetch requests recorded yet.',
  dataEmpty: 'No DataProvider operations recorded in cache yet.',
  copySummary: 'Copy Summary',
  clear: 'Clear',
  routeTitle: 'Route & Render Profiler',
  copySnapshot: 'Copy Snapshot',
  activeRoute: 'Active Route Path',
  activeLocale: 'Active Locale',
  registeredResources: 'Registered Resources',
  reactiveUpdates: 'Reactive Updates Captured',
  selfHealingTitle: 'Runtime Self-Healing',
  selfHealingSubtitle: 'Live runtime errors, Query/Mutation cache failures, and 1-click remediation',
  retryFailed: 'Retry Failed',
  clearStale: 'Clear Stale Cache',
  resetErrors: 'Reset Errors',
  copyJson: 'Copy JSON',
  copyPrompt: 'Copy AI Prompt',
};

const OVERRIDES: Readonly<Record<string, Partial<DevtoolsMessages>>> = {
  'zh-CN': {
    inspectStart: '点选检查 / Vibe Inspect (Ctrl+Shift+X)',
    inspectStop: '退出点选检查',
    inspectHint: '（点击复制 AI Prompt）',
    inspectCopied: '已复制 AI Prompt 与 Writeback Patch！',
    tabState: '状态',
    tabProviders: '服务',
    tabCache: '缓存',
    tabAccess: '权限',
    tabTokens: '令牌',
    tabNetwork: '网络',
    tabRoute: '路由',
    tabInferencer: '推导',
    tabSelfHealing: '自愈 Self-Healing',
    router: '路由',
    path: '路径',
    theme: '主题',
    mode: '模式',
    color: '配色',
    resources: '资源',
    fields: '字段',
    accessMap: '实时权限映射 (useAccess)',
    accessMapEmpty: '当前上下文暂无同步权限规则。',
    initialState: '全局初始状态 (@@initialState)',
    initialStateEmpty: '尚未加载 initialState。',
    modelInspector: '共享模型检查器 (useModel)',
    modelPlaceholder: '输入模型命名空间（如 user、settings）',
    inspectBtn: '检查',
    refresh: '刷新',
    loading: '加载中…',
    sseStream: 'SSE 遥测事件流',
    sseConnect: '连接',
    sseDisconnect: '断开',
    sseConnected: '已连接',
    sseDisconnected: '未连接',
    sensitiveHidden: '已自动脱敏隐藏：接口地址、凭据、记录内容与敏感载荷。',
    dataProviders: '数据提供者',
    frameworkProviders: '框架能力提供者',
    configured: '已配置',
    fallback: '默认回退',
    endpointHidden: '地址已隐藏',
    accessTitle: 'RBAC / 权限诊断',
    copyCall: '复制调用',
    copied: '已复制',
    evaluateCan: '执行 accessControlProvider.can()',
    checking: '检查中…',
    clearHistory: '清空历史',
    filterHistory: '筛选检查记录…',
    tokenTitle: '实时设计令牌检查与编辑器',
    tokenFilter: '搜索变量名或计算值…',
    tokenAll: '全部',
    tokenColor: '色彩',
    tokenLayout: '尺寸/圆角',
    tokenResetAll: '重置全部',
    tokenEdited: '已修改',
    copyCss: '复制 CSS',
    networkTitle: 'DataProvider 请求瀑布',
    httpTitle: '原生 HTTP / Fetch 请求监视',
    httpEmpty: '暂未捕获原生 fetch 请求。',
    dataEmpty: '缓存中尚无 DataProvider 请求记录。',
    copySummary: '导出摘要',
    clear: '清空',
    routeTitle: '路由与渲染剖析器',
    copySnapshot: '复制快照',
    activeRoute: '当前路由路径',
    activeLocale: '当前语言环境',
    registeredResources: '已注册资源数',
    reactiveUpdates: '捕获的响应式更新',
    selfHealingTitle: '运行时诊断与自愈',
    selfHealingSubtitle: '实时捕获 Window / Promise / QueryCache 异常与一键恢复动作',
    retryFailed: '重试失败查询',
    clearStale: '清理过期缓存',
    resetErrors: '重置错误状态',
    copyJson: '复制诊断 JSON',
    copyPrompt: '复制自愈 Prompt',
  },
  'zh-TW': {
    tabState: '狀態', tabProviders: '服務', tabCache: '快取', tabAccess: '權限',
    tabTokens: '權杖', tabNetwork: '網路', tabRoute: '路由', tabInferencer: '推導',
    tabSelfHealing: '自癒 Self-Healing', router: '路由', path: '路徑', theme: '主題',
    resources: '資源', fields: '欄位', accessTitle: 'RBAC / 權限診斷', copyCall: '複製呼叫',
    copied: '已複製', refresh: '重新整理', tokenTitle: '即時設計權杖編輯器',
    tokenAll: '全部', tokenColor: '色彩', tokenLayout: '版面', tokenResetAll: '重設全部',
    copyCss: '複製 CSS', networkTitle: 'DataProvider 請求瀑布', httpTitle: '原生 HTTP / Fetch 請求',
    clear: '清除', routeTitle: '路由與渲染剖析器', selfHealingTitle: '執行期診斷與自癒',
  },
  'ja-JP': {
    tabState: '状態', tabProviders: 'プロバイダ', tabCache: 'キャッシュ', tabAccess: '権限',
    tabTokens: 'トークン', tabNetwork: '通信', tabRoute: 'ルート', tabInferencer: '推論',
    tabSelfHealing: '自己修復 Self-Healing', router: 'ルーター', path: 'パス', theme: 'テーマ',
    resources: 'リソース', fields: '項目', accessTitle: 'RBAC / 権限テスト', copyCall: 'コピー',
    copied: 'コピー済み', refresh: '更新', tokenTitle: 'ライブトークン編集',
    tokenAll: 'すべて', tokenColor: 'カラー', tokenLayout: 'レイアウト', tokenResetAll: 'リセット',
    copyCss: 'CSS コピー', networkTitle: 'DataProvider 通信', httpTitle: 'HTTP / Fetch リクエスト',
    clear: 'クリア', routeTitle: 'ルートと描画分析', selfHealingTitle: 'ランタイム自己修復',
  },
  'ko-KR': {
    tabState: '상태', tabProviders: '프로바이더', tabCache: '캐시', tabAccess: '권한',
    tabTokens: '토큰', tabNetwork: '네트워크', tabRoute: '라우트', tabInferencer: '추론',
    tabSelfHealing: '자가 복구 Self-Healing', router: '라우터', path: '경로', theme: '테마',
    resources: '리소스', fields: '필드', accessTitle: 'RBAC / 권한 테스터', copyCall: '호출 복사',
    copied: '복사됨', refresh: '새로고침', tokenTitle: '실시간 디자인 토큰 편집기',
    tokenAll: '전체', tokenColor: '색상', tokenLayout: '레이아웃', tokenResetAll: '초기화',
    copyCss: 'CSS 복사', networkTitle: 'DataProvider 워터폴', httpTitle: 'HTTP / Fetch 요청',
    clear: '지우기', routeTitle: '라우트 & 렌더 프로파일러', selfHealingTitle: '런타임 자가 복구',
  },
  'ar-EG': {
    tabState: 'الحالة', tabProviders: 'المزودون', tabCache: 'الذاكرة', tabAccess: 'الصلاحيات',
    tabTokens: 'الرموز', tabNetwork: 'الشبكة', tabRoute: 'المسار', tabInferencer: 'الاستنتاج',
    tabSelfHealing: 'الإصلاح الذاتي Self-Healing', router: 'الموجه', path: 'المسار', theme: 'المظهر',
    resources: 'الموارد', fields: 'حقول', accessTitle: 'فحص الصلاحيات RBAC', copyCall: 'نسخ الاستدعاء',
    copied: 'تم النسخ', refresh: 'تحديث', tokenTitle: 'محرر رموز التصميم المباشر',
    tokenAll: 'الكل', tokenColor: 'الألوان', tokenLayout: 'التخطيط', tokenResetAll: 'إعادة ضبط',
    copyCss: 'نسخ CSS', networkTitle: 'طلبات DataProvider', httpTitle: 'طلبات HTTP / Fetch',
    clear: 'مسح', routeTitle: 'محلل المسار والعرض', selfHealingTitle: 'التشخيص والإصلاح الذاتي',
  },
  'he-IL': {
    tabState: 'מצב', tabProviders: 'ספקים', tabCache: 'מטמון', tabAccess: 'הרשאות',
    tabTokens: 'אסימונים', tabNetwork: 'רשת', tabRoute: 'ניתוב', tabInferencer: 'הסקה',
    tabSelfHealing: 'תיקון עצמי Self-Healing', router: 'נתב', path: 'נתיב', theme: 'ערכת נושא',
    resources: 'משאבים', fields: 'שדות', accessTitle: 'בודק הרשאות RBAC', copyCall: 'העתק קריאה',
    copied: 'הועתק', refresh: 'רענן', tokenTitle: 'עורך אסימוני עיצוב חי',
    tokenAll: 'הכל', tokenColor: 'צבעים', tokenLayout: 'פריסה', tokenResetAll: 'איפוס',
    copyCss: 'העתק CSS', networkTitle: 'מפל DataProvider', httpTitle: 'בקשות HTTP / Fetch',
    clear: 'נקה', routeTitle: 'פרופילר ניתוב ורינדור', selfHealingTitle: 'אבחון ותיקון עצמי',
  },
  'de-DE': {
    tabState: 'Status', tabProviders: 'Provider', tabCache: 'Cache', tabAccess: 'Zugriff',
    tabTokens: 'Tokens', tabNetwork: 'Netzwerk', tabRoute: 'Route', tabInferencer: 'Inferenz',
    tabSelfHealing: 'Selbstheilung Self-Healing', refresh: 'Aktualisieren',
    tokenTitle: 'Live Design-Token-Editor', tokenAll: 'Alle', tokenColor: 'Farben',
    tokenResetAll: 'Zurücksetzen', copyCss: 'CSS kopieren', httpTitle: 'HTTP / Fetch-Anfragen',
    clear: 'Leeren', copied: 'Kopiert',
  },
  'fr-FR': {
    tabState: 'État', tabProviders: 'Fournisseurs', tabCache: 'Cache', tabAccess: 'Accès',
    tabTokens: 'Jetons', tabNetwork: 'Réseau', tabRoute: 'Route', tabInferencer: 'Inférence',
    tabSelfHealing: 'Auto-réparation Self-Healing', refresh: 'Actualiser',
    tokenTitle: 'Éditeur de jetons en direct', tokenAll: 'Tous', tokenColor: 'Couleurs',
    tokenResetAll: 'Réinitialiser', copyCss: 'Copier CSS', httpTitle: 'Requêtes HTTP / Fetch',
    clear: 'Effacer', copied: 'Copié',
  },
  'es-ES': {
    tabState: 'Estado', tabProviders: 'Proveedores', tabCache: 'Caché', tabAccess: 'Acceso',
    tabTokens: 'Tokens', tabNetwork: 'Red', tabRoute: 'Ruta', tabInferencer: 'Inferencia',
    tabSelfHealing: 'Autocuración Self-Healing', refresh: 'Actualizar',
    tokenTitle: 'Editor de tokens en vivo', tokenAll: 'Todos', tokenColor: 'Colores',
    tokenResetAll: 'Restablecer', copyCss: 'Copiar CSS', httpTitle: 'Peticiones HTTP / Fetch',
    clear: 'Limpiar', copied: 'Copiado',
  },
  'pt-BR': {
    tabState: 'Estado', tabProviders: 'Provedores', tabCache: 'Cache', tabAccess: 'Acesso',
    tabTokens: 'Tokens', tabNetwork: 'Rede', tabRoute: 'Rota', tabInferencer: 'Inferência',
    tabSelfHealing: 'Autocorreção Self-Healing', refresh: 'Atualizar',
    tokenTitle: 'Editor de Tokens ao Vivo', tokenAll: 'Todos', tokenColor: 'Cores',
    tokenResetAll: 'Redefinir', copyCss: 'Copiar CSS', httpTitle: 'Requisições HTTP / Fetch',
    clear: 'Limpar', copied: 'Copiado',
  },
  'ru-RU': {
    tabState: 'Состояние', tabProviders: 'Провайдеры', tabCache: 'Кэш', tabAccess: 'Доступ',
    tabTokens: 'Токены', tabNetwork: 'Сеть', tabRoute: 'Маршрут', tabInferencer: 'Вывод',
    tabSelfHealing: 'Самовосстановление Self-Healing', refresh: 'Обновить',
    tokenTitle: 'Редактор дизайн-токенов', tokenAll: 'Все', tokenColor: 'Цвета',
    tokenResetAll: 'Сбросить', copyCss: 'Копировать CSS', httpTitle: 'Запросы HTTP / Fetch',
    clear: 'Очистить', copied: 'Скопировано',
  },
  'it-IT': {
    tabState: 'Stato', tabProviders: 'Provider', tabCache: 'Cache', tabAccess: 'Accesso',
    tabTokens: 'Token', tabNetwork: 'Rete', tabRoute: 'Percorso', tabInferencer: 'Inferenza',
    tabSelfHealing: 'Auto-riparazione Self-Healing', refresh: 'Aggiorna',
    tokenTitle: 'Editor Token Live', tokenAll: 'Tutti', tokenColor: 'Colori',
    tokenResetAll: 'Ripristina', copyCss: 'Copia CSS', httpTitle: 'Richieste HTTP / Fetch',
    clear: 'Pulisci', copied: 'Copiato',
  },
  'nl-NL': {
    tabState: 'Status', tabProviders: 'Providers', tabCache: 'Cache', tabAccess: 'Toegang',
    tabTokens: 'Tokens', tabNetwork: 'Netwerk', tabRoute: 'Route', tabInferencer: 'Afleiding',
    tabSelfHealing: 'Zelfherstel Self-Healing', refresh: 'Vernieuwen',
    tokenTitle: 'Live Token Editor', tokenAll: 'Alle', tokenColor: 'Kleuren',
    tokenResetAll: 'Herstellen', copyCss: 'Kopieer CSS', httpTitle: 'HTTP / Fetch-verzoeken',
    clear: 'Wissen', copied: 'Gekopieerd',
  },
  'vi-VN': {
    tabState: 'Trạng thái', tabProviders: 'Nhà cung cấp', tabCache: 'Bộ nhớ đệm', tabAccess: 'Quyền',
    tabTokens: 'Token', tabNetwork: 'Mạng', tabRoute: 'Định tuyến', tabInferencer: 'Suy luận',
    tabSelfHealing: 'Tự phục hồi Self-Healing', refresh: 'Làm mới',
    tokenTitle: 'Trình chỉnh sửa Token trực tiếp', tokenAll: 'Tất cả', tokenColor: 'Màu sắc',
    tokenResetAll: 'Đặt lại', copyCss: 'Sao chép CSS', httpTitle: 'Yêu cầu HTTP / Fetch',
    clear: 'Xóa', copied: 'Đã sao chép',
  },
  'th-TH': {
    tabState: 'สถานะ', tabProviders: 'ผู้ให้บริการ', tabCache: 'แคช', tabAccess: 'สิทธิ์',
    tabTokens: 'โทเคน', tabNetwork: 'เครือข่าย', tabRoute: 'เส้นทาง', tabInferencer: 'การอนุมาน',
    tabSelfHealing: 'ซ่อมแซมอัตโนมัติ Self-Healing', refresh: 'รีเฟรช',
    tokenTitle: 'ตัวแก้ไขโทเคนแบบเรียลไทม์', tokenAll: 'ทั้งหมด', tokenColor: 'สี',
    tokenResetAll: 'รีเซ็ต', copyCss: 'คัดลอก CSS', httpTitle: 'คำขอ HTTP / Fetch',
    clear: 'ล้าง', copied: 'คัดลอกแล้ว',
  },
  'id-ID': {
    tabState: 'Status', tabProviders: 'Penyedia', tabCache: 'Cache', tabAccess: 'Akses',
    tabTokens: 'Token', tabNetwork: 'Jaringan', tabRoute: 'Rute', tabInferencer: 'Inferensi',
    tabSelfHealing: 'Pemulihan Mandiri Self-Healing', refresh: 'Muat ulang',
    tokenTitle: 'Editor Token Langsung', tokenAll: 'Semua', tokenColor: 'Warna',
    tokenResetAll: 'Setel ulang', copyCss: 'Salin CSS', httpTitle: 'Permintaan HTTP / Fetch',
    clear: 'Bersihkan', copied: 'Disalin',
  },
};

export const DEVTOOLS_SUPPORTED_LOCALES = ['en', ...Object.keys(OVERRIDES)] as const;

export function resolveDevtoolsLocaleKey(locale: string): string {
  const normalized = locale.trim();
  if (!normalized) return 'en';
  if (normalized === 'en' || normalized in OVERRIDES) return normalized;
  const lower = normalized.toLowerCase();
  const match = Object.keys(OVERRIDES).find((k) => k.toLowerCase() === lower);
  if (match) return match;
  const base = lower.split('-')[0] ?? 'en';
  if (base === 'zh') return 'zh-CN';
  const baseMatch = Object.keys(OVERRIDES).find((k) => k.toLowerCase().startsWith(`${base}-`));
  return baseMatch ?? 'en';
}

export function isDevtoolsRtl(locale: string): boolean {
  const lower = locale.trim().toLowerCase();
  return lower.startsWith('ar') || lower.startsWith('he') || lower.startsWith('fa') || lower.startsWith('ur');
}

export function getDevtoolsMessages(locale: string): DevtoolsMessages {
  const key = resolveDevtoolsLocaleKey(locale);
  const patch = OVERRIDES[key];
  return patch ? { ...EN, ...patch } : EN;
}
