/**
 * 基础控件文案扩展点。
 *
 * 解析顺序：组件 `locale` 属性 > ConfigProvider.locale（仅当树中存在 Provider）> i18n.locale > `en`。
 * 词条先走 i18n key；宿主没有该 key 时，回退到本目录的中文 / 英文表。
 * 新的基础控件不要再写死 Previous、Clear 等英文，改为调用 `componentText`，并在下面的目录补一条词条。
 */

export const componentMessageCatalog = {
  'datePicker.previous': { en: 'Previous', zh: '上一个' },
  'datePicker.next': { en: 'Next', zh: '下一个' },
  'datePicker.clear': { en: 'Clear', zh: '清除' },
  'datePicker.selectDate': { en: 'Select date', zh: '选择日期' },
  'datePicker.previousMonth': { en: 'Previous month', zh: '上个月' },
  'datePicker.nextMonth': { en: 'Next month', zh: '下个月' },
  'datePicker.previousYear': { en: 'Previous year', zh: '上一年' },
  'datePicker.nextYear': { en: 'Next year', zh: '下一年' },
  'datePicker.calendarDates': { en: 'Calendar dates', zh: '日历日期' },
  'datePicker.week': { en: 'Wk', zh: '周' },
  'datePicker.selectDateRange': { en: 'Select date range', zh: '选择日期范围' },
  'datePicker.startDate': { en: 'Start date', zh: '开始日期' },
  'datePicker.endDate': { en: 'End date', zh: '结束日期' },
  'datePicker.presets': { en: 'Presets', zh: '快捷范围' },
  'datePicker.confirm': { en: 'Confirm', zh: '确定' },
  'datePicker.startTime': { en: 'Start time', zh: '开始时间' },
  'datePicker.endTime': { en: 'End time', zh: '结束时间' },
  'qrCode.expired': { en: 'QR code expired', zh: '二维码已失效' },
  'qrCode.refresh': { en: 'Refresh', zh: '点击刷新' },
  'qrCode.refreshLabel': { en: 'Refresh QR code', zh: '刷新二维码' },
  'qrCode.scanned': { en: 'Scanned', zh: '已扫描' },
  'qrCode.empty': { en: 'No QR content.', zh: '没有二维码内容。' },
  'table.pinLeft': { en: 'Pin left', zh: '固定在左侧' },
  'table.pinRight': { en: 'Pin right', zh: '固定在右侧' },
  'table.unpin': { en: 'Unpin', zh: '取消固定' },
  'table.resetWidths': { en: 'Reset column widths', zh: '重置列宽' },
  'table.resizeColumn': { en: 'Resize column', zh: '调整列宽' },
  'table.moveColumnUp': { en: 'Move column up', zh: '上移一列' },
  'table.moveColumnDown': { en: 'Move column down', zh: '下移一列' },
  'table.viewTable': { en: 'Table view', zh: '表格视图' },
  'table.viewCard': { en: 'Card view', zh: '卡片视图' },
  'common.download': { en: 'Download', zh: '下载' },
  'chart.exportSvg': { en: 'Export SVG', zh: '导出 SVG' },
  'chart.exportCsv': { en: 'Export CSV', zh: '导出 CSV' },
  'chart.viewData': { en: 'Data table', zh: '数据表' },
  'common.confirm': { en: 'Confirm', zh: '确定' },
  'common.cancel': { en: 'Cancel', zh: '取消' },
  'common.submit': { en: 'Submit', zh: '提交' },
  'common.save': { en: 'Save', zh: '保存' },
  'common.edit': { en: 'Edit', zh: '编辑' },
  'common.close': { en: 'Close', zh: '关闭' },
  'common.delete': { en: 'Delete', zh: '删除' },
  'common.error': { en: 'Operation failed', zh: '操作失败' },
  'common.refresh': { en: 'Refresh', zh: '刷新' },
  'common.loading': { en: 'Loading…', zh: '加载中…' },
  'common.noData': { en: 'No data', zh: '暂无数据' },
  'common.yes': { en: 'Yes', zh: '是' },
  'common.no': { en: 'No', zh: '否' },
  'common.copy': { en: 'Copy', zh: '复制' },
  'common.copied': { en: 'Copied', zh: '已复制' },
  'common.next': { en: 'Next', zh: '下一步' },
  'common.previous': { en: 'Previous', zh: '上一步' },
  'common.finish': { en: 'Done', zh: '完成' },
  'common.skip': { en: 'Skip', zh: '跳过' },
  'stepForm.next': { en: 'Next Step', zh: '下一步' },
  'typography.editText': { en: 'Edit text', zh: '编辑文本' },
  'queryFilter.search': { en: 'Query', zh: '查询' },
  'queryFilter.reset': { en: 'Reset', zh: '重置' },
  'queryFilter.expand': { en: 'Expand', zh: '展开' },
  'queryFilter.collapse': { en: 'Collapse', zh: '收起' },
  'themeSettings.customBrandColor': { en: 'Custom Brand Color', zh: '自定义品牌色' },
  'themeSettings.fixedHeader': { en: 'Fixed Header', zh: '固定顶栏' },
  'themeSettings.fixedHeaderDesc': { en: 'Keep header anchored while scrolling', zh: '滚动时保持顶部栏吸顶' },
  'themeSettings.fixSiderbar': { en: 'Fixed Sidebar', zh: '固定侧边栏' },
  'themeSettings.fixSiderbarDesc': { en: 'Keep sidebar anchored while scrolling', zh: '滚动时固定左侧导航栏' },
  'themeSettings.showBreadcrumbs': { en: 'Breadcrumbs', zh: '显示面包屑' },
  'themeSettings.showBreadcrumbsDesc': { en: 'Show breadcrumb navigation in header', zh: '在顶部栏显示页面面包屑' },
  'themeSettings.showFooter': { en: 'Show Footer', zh: '显示页脚' },
  'themeSettings.showFooterDesc': { en: 'Display layout footer bar', zh: '显示应用底部栏与工具入口' },
  'themeSettings.showTabs': { en: 'Multi-Tabs Bar', zh: '多页签栏' },
  'themeSettings.showTabsDesc': { en: 'Keep visited route tabs below header', zh: '在顶部栏下方展示已访问路由页签' },
  'themeSettings.showWatermark': { en: 'Watermark Overlay', zh: '页面水印' },
  'themeSettings.showWatermarkDesc': { en: 'Display anti-screenshot watermark overlay', zh: '在内容工作区叠加防截屏水印' },
  'themeSettings.sidebarAccordion': { en: 'Sidebar Accordion', zh: '侧边栏手风琴模式' },
  'themeSettings.sidebarAccordionDesc': { en: 'Keep at most one menu group expanded', zh: '同一时间仅保持一个导航分组展开' },
  'themeSettings.copyConfig': { en: 'Copy Config', zh: '复制配置' },
  'themeSettings.copied': { en: 'Copied', zh: '已复制' },
  'sidebar.searchPlaceholder': { en: 'Filter menu...', zh: '搜索菜单...' },
  'sidebar.loadingMenu': { en: 'Loading menu…', zh: '正在加载菜单…' },
  'lock.warningNotice': { en: 'Session will lock soon due to inactivity.', zh: '长时间未操作，系统即将自动锁屏。' },
  'lock.extendSession': { en: 'Stay active', zh: '保持登录' },
  'tabs.actions': { en: 'Tab actions', zh: '标签页操作' },
  'tabs.refresh': { en: 'Refresh', zh: '刷新' },
  'tabs.pin': { en: 'Pin tab', zh: '固定标签' },
  'tabs.unpin': { en: 'Unpin tab', zh: '取消固定' },
  'tabs.close': { en: 'Close', zh: '关闭' },
  'tabs.closeOthers': { en: 'Close others', zh: '关闭其他' },
  'tabs.closeLeft': { en: 'Close left', zh: '关闭左侧' },
  'tabs.closeRight': { en: 'Close right', zh: '关闭右侧' },
  'tabs.closeAll': { en: 'Close all', zh: '关闭全部' },
  'upload.preview': { en: 'Preview', zh: '预览' },
  'upload.crop': { en: 'Crop', zh: '裁切' },
  'timePicker.now': { en: 'Now', zh: '此刻' },
  'timePicker.placeholder': { en: 'Select time', zh: '选择时间' },
  'timePicker.startPlaceholder': { en: 'Start time', zh: '开始时间' },
  'timePicker.endPlaceholder': { en: 'End time', zh: '结束时间' },
  'colorPicker.clear': { en: 'Clear', zh: '清空' },
  'colorPicker.placeholder': { en: 'Select color', zh: '选择颜色' },
  'colorPicker.solid': { en: 'Solid', zh: '纯色' },
  'colorPicker.gradient': { en: 'Gradient', zh: '渐变' },
  'colorPicker.presets': { en: 'Preset colors', zh: '预设颜色' },
  'colorPicker.history': { en: 'Recent colors', zh: '最近使用' },
  'dialog.fullscreen': { en: 'Fullscreen', zh: '全屏' },
  'dialog.exitFullscreen': { en: 'Exit fullscreen', zh: '退出全屏' },
  'sheet.resizeDrawer': { en: 'Resize drawer', zh: '调整抽屉尺寸' },
  'imagePreview.rotateLeft': { en: 'Rotate left', zh: '逆时针旋转' },
  'imagePreview.rotateRight': { en: 'Rotate right', zh: '顺时针旋转' },
  'imagePreview.flipX': { en: 'Flip horizontal', zh: '水平镜像' },
  'imagePreview.flipY': { en: 'Flip vertical', zh: '垂直镜像' },
  'imagePreview.reset': { en: 'Reset 1:1', zh: '还原 1:1' },
  'login.accountTab': { en: 'Account', zh: '账号登录' },
  'login.phoneTab': { en: 'Phone OTP', zh: '验证码登录' },
  'login.qrTab': { en: 'QR Code', zh: '扫码登录' },
  'login.phoneLabel': { en: 'Phone number', zh: '手机号' },
  'login.phonePlaceholder': { en: 'Enter phone number', zh: '请输入手机号' },
  'login.codeLabel': { en: 'Verification code', zh: '验证码' },
  'login.codePlaceholder': { en: 'Enter 6-digit code', zh: '请输入验证码' },
  'login.sendCode': { en: 'Send code', zh: '获取验证码' },
  'login.resendAfter': { en: 'Resend ({seconds}s)', zh: '{seconds}s 后重发' },
  'login.rememberMe': { en: 'Remember me', zh: '记住登录状态' },
  'login.forgotPassword': { en: 'Forgot password?', zh: '忘记密码？' },
  'login.register': { en: 'Create account', zh: '注册账号' },
  'login.qrHint': { en: 'Scan with mobile app to sign in', zh: '使用移动端扫码快速登录' },
  'themeSettings.borderRadius': { en: 'Border Radius', zh: '圆角大小' },
  'themeSettings.fontSize': { en: 'Base Font Size', zh: '基准字号' },
  'themeSettings.grayMode': { en: 'Grayscale Mode', zh: '灰色悼念模式' },
  'themeSettings.grayModeDesc': { en: 'Apply grayscale filter across pages', zh: '全局启用低饱和灰白滤镜' },
  'themeSettings.highContrast': { en: 'High Contrast', zh: '高对比度主题' },
  'themeSettings.highContrastDesc': { en: 'Strengthen foreground and border contrast', zh: '增强文字、边框与焦点对比度' },
  'themeSettings.fontFamily': { en: 'Font Family', zh: '字体族预设' },
  'themeSettings.semanticColors': { en: 'Semantic Colors', zh: '语义功能色' },
  'themeSettings.exportFormat': { en: 'Export Tokens', zh: '导出主题格式' },
  'themeSettings.importConfig': { en: 'Import Config / DTCG', zh: '导入配置 / DTCG' },
  'themeSettings.importSuccess': { en: 'Theme configuration applied', zh: '已导入并应用主题配置' },
  'themeSettings.importInvalid': { en: 'Invalid theme JSON / DTCG payload', zh: '无效的主题 JSON 或 DTCG 配置' },
  'themeSettings.densityPreset': { en: 'Density Algorithm', zh: '间距算法预设' },
  'themeSettings.densityCompact': { en: 'Compact', zh: '紧凑' },
  'themeSettings.densityDefault': { en: 'Default', zh: '默认' },
  'themeSettings.densityComfortable': { en: 'Comfortable', zh: '宽松' },
  'form.saveAndContinue': { en: 'Save & Add Another', zh: '保存并继续新建' },
} as const;

export type ComponentMessageKey = keyof typeof componentMessageCatalog;

export interface ComponentMessageSource {
  t: (key: string) => string;
}

export function resolveComponentLocale(input: {
  // 省略、null、undefined 都表示这一级没有 locale。
  // Svelte 可选属性读出来是 undefined，不能只接受 null。
  explicit?: string | null | undefined;
  configLocale?: string | null | undefined;
  i18nLocale?: string | null | undefined;
}): string {
  const explicit = input.explicit?.trim();
  if (explicit) return explicit;
  const configLocale = input.configLocale?.trim();
  if (configLocale) return configLocale;
  const i18nLocale = input.i18nLocale?.trim();
  if (i18nLocale) return i18nLocale;
  return 'en';
}

/** 宿主翻译或 ConfigProvider 覆盖优先；缺失时按已解析 locale 选择内置中文或英文。 */
export function componentText(
  i18n: ComponentMessageSource,
  locale: string,
  key: ComponentMessageKey,
  overrides?: Readonly<Record<string, string>>,
): string {
  const overridden = overrides?.[key];
  if (overridden !== undefined) return overridden;
  const translated = i18n.t(key);
  if (translated !== key) return translated;
  const entry = componentMessageCatalog[key];
  return locale.toLowerCase().startsWith('zh') ? entry.zh : entry.en;
}

/** 星期一为一周起点的短星期标签，供日期面板使用。 */
export function weekdayLabels(locale: string): string[] {
  const format = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  // 2024-01-01 是星期一。取正午，避免时区把日期拨到前一天。
  return Array.from({ length: 7 }, (_, index) => format.format(new Date(2024, 0, 1 + index, 12)));
}

export function monthLabel(locale: string, year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat(locale, { month: 'short' }).format(new Date(year, monthIndex, 1, 12));
}
