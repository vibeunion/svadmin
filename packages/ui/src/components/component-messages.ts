/**
 * 基础控件文案扩展点。
 *
 * 解析顺序：组件 `locale` 属性 > ConfigProvider.locale（仅当树中存在 Provider）> i18n.locale > `en`。
 * 词条先走 i18n key；宿主没有该 key 时，回退到本目录的中文 / 英文表。
 * 新的基础控件不要再写死 Previous、Clear 等英文，改为调用 `componentText`，并在下面的目录补一条词条。
 */

import { translateForLocale } from '@svadmin/core/i18n';
import { lookupRegisteredLocaleMessage } from '../locales/runtime-registry.js';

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
  'common.back': { en: 'Back', zh: '返回' },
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
  'colorPicker.colorMode': { en: 'Color mode', zh: '颜色模式' },
  'colorPicker.gradientAngle': { en: 'Gradient angle', zh: '渐变角度' },
  'colorPicker.addStop': { en: 'Add gradient stop', zh: '添加色标' },
  'colorPicker.removeStop': { en: 'Remove gradient stop', zh: '删除色标' },
  'colorPicker.stopPercent': { en: 'Stop position percent', zh: '色标位置百分比' },
  'colorPicker.saturationAndBrightness': { en: 'Saturation and brightness', zh: '饱和度与明度' },
  'colorPicker.hue': { en: 'Hue', zh: '色相' },
  'colorPicker.alpha': { en: 'Alpha', zh: '透明度' },
  'colorPicker.colorFormat': { en: 'Color format', zh: '颜色格式' },
  'colorPicker.eyedropper': { en: 'Pick color from screen', zh: '屏幕取色' },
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
  'login.title': { en: 'Welcome back', zh: '欢迎回来' },
  'login.subtitle': { en: 'Sign in to continue to your workspace', zh: '登录以继续访问您的工作台' },
  'login.identifierLabel': { en: 'Account / Email', zh: '账号 / 邮箱' },
  'login.identifierPlaceholder': { en: 'Enter username or email', zh: '请输入用户名或邮箱' },
  'login.passwordLabel': { en: 'Password', zh: '密码' },
  'login.passwordPlaceholder': { en: 'Enter password', zh: '请输入密码' },
  'login.submit': { en: 'Sign in', zh: '登录' },
  'login.submitting': { en: 'Signing in…', zh: '正在登录…' },
  'login.demoHintTitle': { en: 'Demo Credentials', zh: '演示账号' },
  'login.fillDemo': { en: 'Fill demo', zh: '一键填充' },
  'login.identifierRequired': { en: 'Please enter your username or email', zh: '请输入用户名或邮箱' },
  'login.passwordRequired': { en: 'Please enter your password', zh: '请输入密码' },
  'login.phoneRequired': { en: 'Please enter your phone number', zh: '请输入手机号' },
  'login.codeRequired': { en: 'Please enter the verification code', zh: '请输入验证码' },
  'login.captchaRequired': { en: 'Please complete verification first', zh: '请先完成安全验证' },
  'login.orContinueWith': { en: 'Or continue with', zh: '或通过以下方式登录' },
  'login.noAccount': { en: "Don't have an account?", zh: '还没有账号？' },
  'exception.403.title': { en: 'Access denied', zh: '暂无访问权限' },
  'exception.403.subtitle': { en: 'You do not have permission to view this page.', zh: '您没有权限查看当前页面。' },
  'exception.404.title': { en: 'Page not found', zh: '页面不存在' },
  'exception.404.subtitle': { en: 'The page may have moved or no longer exists.', zh: '您访问的页面可能已移动或已被删除。' },
  'exception.500.title': { en: 'Service unavailable', zh: '服务暂不可用' },
  'exception.500.subtitle': { en: 'Try again or contact your administrator.', zh: '请稍后重试，或联系系统管理员。' },
  'notificationDrawer.closeLabel': { en: 'Close notification drawer', zh: '关闭通知抽屉' },
  'notificationDrawer.ariaLabel': { en: 'Notification Center Drawer', zh: '通知中心抽屉' },
  'notificationDrawer.title': { en: 'Notification Center', zh: '通知中心' },
  'notificationDrawer.unreadSingle': { en: '{count} unread notification', zh: '{count} 条未读通知' },
  'notificationDrawer.unreadPlural': { en: '{count} unread notifications', zh: '{count} 条未读通知' },
  'notificationDrawer.dndTitle': { en: 'Quiet mode preference', zh: '勿扰模式偏好' },
  'notificationDrawer.dndOn': { en: 'DND On', zh: '勿扰已开启' },
  'notificationDrawer.dndOff': { en: 'DND', zh: '勿扰' },
  'notificationDrawer.quietStatus': { en: 'Quiet mode is on. Security alerts remain visible.', zh: '勿扰模式已开启，安全告警仍会展示。' },
  'notificationDrawer.categoriesAria': { en: 'Notification categories', zh: '通知分类' },
  'notificationDrawer.tabAll': { en: 'All', zh: '全部' },
  'notificationDrawer.tabUnread': { en: 'Unread', zh: '未读' },
  'notificationDrawer.tabTasks': { en: 'Tasks', zh: '任务' },
  'notificationDrawer.tabAnnouncements': { en: 'Notices', zh: '公告' },
  'notificationDrawer.tabSecurity': { en: 'Security', zh: '安全' },
  'notificationDrawer.itemSingle': { en: '{count} item', zh: '{count} 条' },
  'notificationDrawer.itemPlural': { en: '{count} items', zh: '共 {count} 条' },
  'notificationDrawer.markAllRead': { en: 'Mark all as read', zh: '全部标为已读' },
  'notificationDrawer.emptyCategory': { en: 'No notifications in this category', zh: '该分类下暂无通知' },
  'notificationDrawer.working': { en: 'Working…', zh: '处理中…' },
  'notificationDrawer.operationFailed': { en: 'The notification operation failed. Please try again.', zh: '通知操作失败，请重试。' },
  'tabs.scrollLeft': { en: 'Scroll tabs left', zh: '向左滚动标签页' },
  'tabs.scrollRight': { en: 'Scroll tabs right', zh: '向右滚动标签页' },
  'tabs.maximize': { en: 'Maximize content', zh: '最大化内容区' },
  'tabs.restore': { en: 'Restore layout', zh: '还原布局' },
  'sider.resizeLeft': { en: 'Resize left', zh: '调整左侧宽度' },
  'sider.resizeRight': { en: 'Resize right', zh: '调整右侧宽度' },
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
  'themeSettings.pageTransitionPreset': { en: 'Page Transition Preset', zh: '页面切换动效预设' },
  'themeSettings.searchableSidebar': { en: 'Sidebar Quick Filter', zh: '侧栏快速搜索' },
  'themeSettings.searchableSidebarDesc': { en: 'Display quick filter input above menu tree', zh: '在侧边导航上方显示菜单关键字过滤框' },
  'notificationCenter.clear': { en: 'Clear read', zh: '清空已读' },
  'form.saveAndContinue': { en: 'Save & Add Another', zh: '保存并继续新建' },
  'form.minValue': { en: 'Minimum value is {min}', zh: '最小值为 {min}' },
  'form.maxValue': { en: 'Maximum value is {max}', zh: '最大值为 {max}' },
  'form.validationFailed': { en: 'Validation failed', zh: '校验失败' },
  'userSettings.tabBasic': { en: 'Basic info', zh: '基础信息' },
  'userSettings.tabSecurity': { en: 'Security', zh: '安全设置' },
  'userSettings.tabVerification': { en: 'Verification', zh: '实名认证' },
  'userSettings.certTitle': { en: 'Enterprise & Real-Name Certification', zh: '企业与实名认证' },
  'userSettings.certType': { en: 'Entity Type', zh: '认证主体类型' },
  'userSettings.certTypePersonal': { en: 'Personal Real-Name', zh: '个人实名' },
  'userSettings.certTypeEnterprise': { en: 'Enterprise Legal Entity', zh: '企业主体认证' },
  'userSettings.certName': { en: 'Legal Name / Organization', zh: '姓名或企业名称' },
  'userSettings.certId': { en: 'Tax / Registration ID', zh: '统一社会信用代码 / 证件号' },
  'userSettings.certSubmit': { en: 'Submit Certification', zh: '提交认证审核' },
  'userSettings.certSubmitted': { en: 'Certification packet submitted for review', zh: '认证资料已提交，等待审核' },
  'notifications.missingProvider': { en: 'Notification preference storage is not configured. Settings cannot be saved.', zh: '未配置通知偏好存储服务，设置不可保存。' },
  'api.copySecretFailed': { en: 'Copy failed. Save the secret manually.', zh: '复制失败，请手动保存密钥。' },
  'api.missingProviderWarning': { en: 'CredentialProvider is not configured. This page does not generate simulated browser credentials or webhooks.', zh: '未配置 CredentialProvider。页面不会在浏览器内生成假密钥或假 Webhook。' },
  'api.configureProviderKeys': { en: 'Configure CredentialProvider to manage real credentials.', zh: '配置 CredentialProvider 后可管理真实凭据。' },
  'api.configureProviderWebhooks': { en: 'Configure CredentialProvider to manage real webhooks.', zh: '配置 CredentialProvider 后可管理真实 Webhook。' },
  'api.confirmDangerMessage': { en: 'Services using this credential or webhook will be affected. Continue?', zh: '撤销或删除后，使用此凭据或 Webhook 的服务将受影响。确认继续？' },
  'schemaForm.addItem': { en: 'Add item', zh: '添加项目' },
  'schemaForm.removeItem': { en: 'Remove item', zh: '删除' },
  'schemaForm.emptyItems': { en: 'No items', zh: '暂无项目' },
  'schemaForm.submitFailed': { en: 'Submission did not complete. Check its status before retrying.', zh: '提交未完成，请检查状态后重试。' },
  'schemaForm.invalidInput': { en: 'Check the form input.', zh: '请检查表单输入。' },
  'table.selectionAndOrder': { en: 'Selection and column order', zh: '表格选择与列顺序' },
  'svarGrid.label': { en: 'Data grid', zh: '数据表格' },
  'svarGrid.empty': { en: 'No records', zh: '暂无记录' },
  'svarGrid.loading': { en: 'Loading', zh: '加载中…' },
  'svarGrid.disabled': { en: 'Grid is disabled', zh: '表格已禁用' },
  'svarGrid.fallback': { en: 'Static preview (up to 20 rows)', zh: '静态预览（最多 20 行）' },
  'svarGrid.invalidConfig': { en: 'The grid configuration is invalid; check it and retry', zh: '表格配置无效，请检查后重试' },
  'svarGrid.invalidData': { en: 'The grid data is invalid; refresh and retry', zh: '表格数据无效，请刷新后重试' },
  'svarGrid.invalidWindow': { en: 'Invalid grid window', zh: '表格窗口无效' },
  'svarGrid.windowLoadFailed': { en: 'Window load failed; retry', zh: '窗口加载失败，请重试' },
  'svarGrid.childLoadFailed': { en: 'Child loading failed', zh: '子节点加载失败' },
  'svarGrid.loadMoreFailed': { en: 'Loading more rows failed; retry', zh: '追加加载失败，请重试' },
  'svarGrid.saveFailed': { en: 'Save failed; refresh before retrying', zh: '保存失败，请刷新确认后重试' },
  'svarGrid.retryWindow': { en: 'Retry window', zh: '重试窗口' },
  'svarGrid.saving': { en: 'Saving', zh: '正在保存' },
  'svarGrid.loadingChildren': { en: 'Loading children', zh: '正在加载子节点' },
  'svarGrid.retryChildren': { en: 'Retry children', zh: '重试' },
  'svarGrid.scrollableColumns': { en: 'Scrollable columns', zh: '可滚动列' },
  'svarGrid.frozenRightColumns': { en: 'Frozen right columns', zh: '右侧冻结列' },
  'svarGrid.loadingMore': { en: 'Loading more', zh: '正在加载' },
  'svarGrid.loadMore': { en: 'Load more', zh: '加载更多' },
  'editableTable.title': { en: 'Editable Grid', zh: '可编辑表格' },
  'editableTable.records': { en: '{count} records', zh: '{count} 条记录' },
  'editableTable.saveAll': { en: 'Save All', zh: '全部保存' },
  'editableTable.retry': { en: 'Retry', zh: '重试' },
  'editableTable.action': { en: 'Action', zh: '操作' },
  'editableTable.addRow': { en: 'Add Row', zh: '添加一行' },
  'editableTable.emptyHint': { en: 'No rows. Click "{text}" to create the first record.', zh: '暂无数据，点击“{text}”添加首条记录。' },
  'editableTable.required': { en: '{label} is required', zh: '{label} 不能为空' },
  'editableTable.saveFailed': { en: 'Save failed', zh: '保存失败' },
  'editableTable.deleteFailed': { en: 'Delete failed', zh: '删除失败' },
  'descriptions.empty': { en: '-', zh: '-' },
  'pageContainer.home': { en: 'Home', zh: '首页' },
  'common.moreActions': { en: 'More actions', zh: '更多操作' },
  'anchor.onThisPage': { en: 'On this page', zh: '本页导航' },
  'calendar.year': { en: 'Year', zh: '年份' },
  'calendar.month': { en: 'Month', zh: '月份' },
  'floatButton.backToTop': { en: 'Back to top', zh: '回到顶部' },
  'tour.guideLabel': { en: 'Product tour', zh: '功能引导' },
  'tour.stepProgress': { en: 'Step {current} of {total}', zh: '第 {current} / {total} 步' },
  'rangeSlider.minLabel': { en: 'Minimum', zh: '最小值' },
  'rangeSlider.maxLabel': { en: 'Maximum', zh: '最大值' },
  'notificationHost.regionLabel': { en: 'Notifications', zh: '通知列表' },
  'breadcrumbs.showHidden': { en: 'Show hidden breadcrumbs', zh: '展开折叠面包屑' },
  'comment.like': { en: 'Like', zh: '点赞' },
  'comment.reply': { en: 'Reply', zh: '回复' },
  'comment.replyPlaceholder': { en: 'Write a reply…', zh: '输入回复…' },
  'comment.submitReply': { en: 'Send', zh: '发送' },
  'comment.title': { en: 'Comments', zh: '评论列表' },
  'comment.placeholder': { en: 'Write a comment…', zh: '写下评论…' },
  'comment.submit': { en: 'Comment', zh: '发表评论' },
  'comment.sending': { en: 'Sending…', zh: '发送中…' },
  'comment.empty': { en: 'No comments yet', zh: '暂无评论' },
  'timePicker.hours': { en: 'Hours', zh: '时' },
  'timePicker.minutes': { en: 'Minutes', zh: '分' },
  'timePicker.seconds': { en: 'Seconds', zh: '秒' },
  'timePicker.period': { en: 'Period', zh: '时段' },
  'rangeSlider.minInput': { en: 'Minimum number', zh: '最小值输入' },
  'rangeSlider.maxInput': { en: 'Maximum number', zh: '最大值输入' },
  'slider.input': { en: 'Slider input', zh: '滑块输入' },
  'floatButton.menuLabel': { en: 'Floating Action Menu', zh: '悬浮操作菜单' },
  'floatButton.action': { en: 'Float button', zh: '悬浮按钮' },
  'modal.error': { en: 'Error', zh: '错误' },
  'modal.warning': { en: 'Warning', zh: '警告' },
  'modal.info': { en: 'Info', zh: '提示' },
  'modal.success': { en: 'Success', zh: '成功' },
  'common.confirmAction': { en: 'Confirm', zh: '确认操作' },
  'avatar.action': { en: 'Avatar action', zh: '头像操作' },
  'alert.dismiss': { en: 'Dismiss alert', zh: '关闭提示' },
  'input.clear': { en: 'Clear input', zh: '清空输入' },
  'scrollArea.vertical': { en: 'Vertical scrollbar', zh: '垂直滚动条' },
  'scrollArea.horizontal': { en: 'Horizontal scrollbar', zh: '水平滚动条' },
  'tabs.more': { en: 'More tabs', zh: '更多标签页' },
  'tabs.add': { en: 'Add tab', zh: '新增标签页' },
  'pagination.previous': { en: 'Go to previous page', zh: '上一页' },
  'pagination.next': { en: 'Go to next page', zh: '下一页' },
  'pagination.navLabel': { en: 'Pagination', zh: '分页导航' },
  'pagination.morePages': { en: 'More pages', zh: '更多页码' },
  'breadcrumb.navLabel': { en: 'Breadcrumb', zh: '面包屑导航' },
  'contextMenu.containerAria': { en: 'Context menu container', zh: '右键菜单区域' },
  'textarea.clear': { en: 'Clear textarea', zh: '清空输入' },
  'steps.ariaLabel': { en: 'Steps', zh: '步骤条' },
  'steps.label': { en: 'Steps', zh: '步骤条' },
  'rate.ariaLabel': { en: 'Rating', zh: '评分' },
  'rate.label': { en: 'Rating', zh: '评分' },
  'rate.valueOf': { en: '{value} of {count}', zh: '{value} / {count}' },
  'rate.starLabel': { en: '{rating} of {total}', zh: '第 {rating} / {total} 颗星' },
  'otpInput.groupAria': { en: 'Verification code input', zh: '验证码输入' },
  'otpInput.groupLabel': { en: 'OTP verification code input', zh: '验证码输入' },
  'otpInput.digitOf': { en: 'Digit {index} of {total}', zh: '第 {index} / {total} 位' },
  'otpInput.digitLabel': { en: 'Digit {index} of {total}', zh: '第 {index} 位（共 {total} 位）' },
  'checkboxGroup.selectAll': { en: 'Select all', zh: '全选' },
  'image.unavailable': { en: 'Image unavailable', zh: '图片暂不可用' },
  'image.loading': { en: 'Loading image', zh: '图片加载中' },
  'image.preview': { en: 'Preview image', zh: '预览图片' },
  'image.previewWithAlt': { en: 'Preview {alt}', zh: '预览 {alt}' },
  'chart.rangeBrush': { en: 'Time range selection', zh: '时间范围刷选' },
  'stepsForm.progressAria': { en: 'Form steps', zh: '分步表单进度' },
  'microApp.loading': { en: 'Loading micro-app…', zh: '正在加载微应用…' },
  'microApp.error': { en: 'Failed to load micro-app', zh: '微应用加载失败' },
  'command.menuLabel': { en: 'Command menu', zh: '命令菜单' },
  'command.menuDescription': { en: 'Search for a command to run.', zh: '搜索要执行的命令。' },
  'formItem.help': { en: 'Help', zh: '帮助说明' },
  'countdown.finished': { en: 'Countdown finished', zh: '倒计时结束' },
  'presence.userFallback': { en: 'User {index}', zh: '用户 {index}' },
  'presence.moreUsers': { en: '+{count} more users', zh: '还有 {count} 位用户' },
  'presence.statusOnline': { en: 'online', zh: '在线' },
  'presence.statusViewing': { en: 'viewing', zh: '查看中' },
  'presence.statusEditing': { en: 'editing', zh: '编辑中' },
  'presence.statusIdle': { en: 'idle', zh: '空闲' },
  'virtualTreeSelect.placeholder': { en: 'Please select…', zh: '请选择…' },
  'virtualTreeSelect.clearSelection': { en: 'Clear selection', zh: '清除选择' },
  'virtualTreeSelect.searchPlaceholder': { en: 'Search nodes…', zh: '搜索节点…' },
  'virtualTreeSelect.noMatchingNodes': { en: 'No matching nodes', zh: '无匹配节点' },
  'tree.expand': { en: 'Expand', zh: '展开' },
  'tree.collapse': { en: 'Collapse', zh: '收起' },
  'splitter.expandPanel': { en: 'Expand panel', zh: '展开面板' },
  'splitter.collapsePanel': { en: 'Collapse panel', zh: '折叠面板' },
  'carousel.ariaLabel': { en: 'Carousel', zh: '轮播图' },
  'carousel.previousSlide': { en: 'Previous slide', zh: '上一张' },
  'carousel.nextSlide': { en: 'Next slide', zh: '下一张' },
  'carousel.slides': { en: 'Slides', zh: '幻灯片列表' },
  'carousel.goToSlide': { en: 'Go to slide {index}', zh: '跳转到第 {index} 张' },
  'transfer.selectAll': { en: 'Select all', zh: '全选' },
  'transfer.selectInvert': { en: 'Invert selection', zh: '反选' },
  'transfer.selectNone': { en: 'Select none', zh: '取消全选' },
  'transfer.selectionMenu': { en: 'Selection options', zh: '选择操作' },
  'chart.exportXlsx': { en: 'Export XLSX', zh: '导出 XLSX' },
  'chart.exportPdf': { en: 'Export PDF', zh: '导出 PDF' },
} as const;

export type ComponentMessageKey = keyof typeof componentMessageCatalog;

export interface ComponentMessageSource {
  t: (key: string) => string;
  locale?: string;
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

/** 宿主翻译或 ConfigProvider 覆盖优先；缺失时按已解析 locale 选择对应语种或内置中英文。 */
export function componentText(
  i18n: ComponentMessageSource,
  locale: string,
  key: ComponentMessageKey,
  overrides?: Readonly<Record<string, string>>,
): string {
  const overridden = overrides?.[key];
  if (overridden !== undefined) return overridden;
  const normalizedTarget = locale.trim().toLowerCase();
  const normalizedCurrent = i18n.locale?.trim().toLowerCase();
  const useDirectScope = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
  const translated = useDirectScope ? i18n.t(key) : translateForLocale(locale, key);
  const entry = componentMessageCatalog[key];
  if (translated !== key) {
    const isSimplifiedZh =
      normalizedTarget === 'zh' || normalizedTarget === 'zh-cn' || normalizedTarget === 'zh-hans';
    if (
      (!normalizedTarget.startsWith('en') && translated === entry.en) ||
      (!isSimplifiedZh && translated === entry.zh)
    ) {
      const packOverride = lookupRegisteredLocaleMessage(locale, key);
      if (packOverride !== undefined) return packOverride;
      if (normalizedTarget.startsWith('zh') && entry.zh) return entry.zh;
    }
    return translated;
  }
  if (!useDirectScope) {
    const scopeFallback = i18n.t(key);
    if (scopeFallback !== key && !(!normalizedTarget.startsWith('en') && scopeFallback === entry.en)) {
      return scopeFallback;
    }
  }
  const builtinPackHit = lookupRegisteredLocaleMessage(locale, key);
  if (builtinPackHit !== undefined) return builtinPackHit;
  return normalizedTarget.startsWith('zh') ? entry.zh : entry.en;
}

/** 解析 i18n key 的译文，缺失时按 locale 回退到内置中英文。 */
export function componentLocaleFallbackText(
  i18n: ComponentMessageSource,
  locale: string,
  key: string,
  zhFallback: string,
  enFallback: string,
): string {
  const normalizedTarget = locale.trim().toLowerCase();
  const normalizedCurrent = i18n.locale?.trim().toLowerCase();
  const useDirectScope = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
  const translated = useDirectScope ? i18n.t(key) : translateForLocale(locale, key);
  if (translated && translated !== key) return translated;
  return normalizedTarget.startsWith('zh') ? zhFallback : enFallback;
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
