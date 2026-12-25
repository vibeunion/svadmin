/**
 * scripts/check-parity.ts
 *
 * Scans @svadmin/ui and @svadmin/lite components to compute parity metrics,
 * generate packages/lite/PARITY.md and packages/lite/parity.json,
 * and provide an executable CLI dashboard.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  ECOSYSTEM_MATRIX_END,
  ECOSYSTEM_MATRIX_START,
  ecosystemDrift,
  renderEcosystemSection,
} from './ecosystem-parity';

export type ParityStatus = 'exact' | 'fallback' | 'spa_only' | 'missing';

export interface ParityItem {
  name: string;
  uiComponent: string;
  liteComponent?: string;
  category: 'fields' | 'buttons' | 'pages' | 'layout' | 'widgets' | 'advanced' | 'compatibility';
  status: ParityStatus;
  strategy: string;
  note?: string;
}

export interface ParityCategorySummary {
  category: string;
  total: number;
  adapted: number;
  fallback: number;
  spaOnly: number;
  missing: number;
  percentage: number;
  /** Share of entries that are 1:1 counterparts, not fallbacks. */
  exactRate: number;
  /** Share of entries that degrade to a server-rendered fallback. */
  fallbackRate: number;
  /** Mapped Lite components referenced from a behavior test file. */
  behaviorVerified: number;
  /** Referenced components whose importing test file carries a real assertion budget. */
  behaviorAsserted: number;
}

export interface ParityReport {
  timestamp: string;
  totalComponents: number;
  adaptedCount: number;
  fallbackCount: number;
  spaOnlyCount: number;
  missingCount: number;
  overallCoveragePercentage: number;
  /** 1:1 counterpart rate; the primary progress metric. */
  exactPercentage: number;
  /** Semantic-fallback rate; the debt metric. */
  fallbackPercentage: number;
  /** Entries whose mapped Lite component appears in a behavior test. */
  behaviorVerifiedCount: number;
  behaviorVerifiedPercentage: number;
  /** Referenced entries whose test file asserts at least twice per imported component. */
  behaviorAssertedCount: number;
  behaviorAssertedPercentage: number;
  categories: Record<string, ParityCategorySummary>;
  items: ParityItem[];
}

/**
 * Classification criteria (applies to every entry below, no per-entry exceptions).
 *
 * `exact` — the reference capability is preserved with server HTML and native
 * form semantics. Only client-side enhancements may be missing (clipboard copy,
 * animation, drag handle, scroll listener, popover positioning, optimistic
 * preview), and the submitted/rendered data contract stays the same.
 *
 * `fallback` — the reference capability depends on client state that changes
 * what is visible or computed (virtualization, recursive filter editing, drag
 * reorder with rollback, pivot recomputation, tree indeterminate selection,
 * canvas/spreadsheet engines, chart interaction) or on an interaction model with
 * no native equivalent. The Lite component must state the server-owned boundary.
 *
 * `spa_only` — the capability is meaningless without the client runtime and is not
 * part of the SSR contract at all.
 *
 * When an entry is ambiguous, keep `fallback` until the boundary is proven and
 * recorded; do not upgrade an entry because it "looks close".
 */
const CLASSIFICATION_CRITERIA_SUMMARY = [
  'exact = 服务端 HTML 与原生表单可完整保留能力，仅缺少客户端增强（复制、动画、拖拽手柄、滚动监听、弹层定位、乐观预览），数据契约不变。',
  'fallback = 能力依赖客户端状态（虚拟滚动、递归筛选编辑、拖拽回滚、透视重算、树半选、画布/表格引擎、图表交互）或无原生等价交互，需在策略中写明服务端边界。',
  'spa_only = 脱离客户端运行时无意义，不属于 SSR 契约。',
  '存在争议时保持 fallback，直到边界被证明并记录；不得因"看起来接近"而升级。',
];

const PARITY_ITEMS: ParityItem[] = [
  { name: 'AutoTable', uiComponent: 'AutoTable.svelte', liteComponent: 'pages/LiteListPage.svelte', category: 'pages', status: 'fallback', strategy: 'Lite 使用服务端分页原生表格；筛选、批量命令和导出由宿主页面承接' },
  { name: 'AutoForm', uiComponent: 'AutoForm.svelte', liteComponent: 'LiteForm.svelte', category: 'pages', status: 'fallback', strategy: 'Lite 使用原生 POST 表单；字段契约和服务端错误回显由宿主承接' },
  { name: 'ErrorSummary', uiComponent: 'ErrorSummary.svelte', liteComponent: 'LiteErrorSummary.svelte', category: 'advanced', status: 'exact', strategy: '错误汇总区域、字段锚点跳转与可访问标题，错误映射由服务端返回' },
  { name: 'ResourceOperationsPage', uiComponent: 'ResourceOperationsPage.svelte', liteComponent: 'pages/LiteListPage.svelte', category: 'pages', status: 'fallback', strategy: 'Lite 组合原生列表、操作链接和服务端表单，不提供 SPA 抽屉状态' },
  { name: 'RecordDetailDrawer', uiComponent: 'RecordDetailDrawer.svelte', liteComponent: 'pages/LiteShowPage.svelte', category: 'pages', status: 'fallback', strategy: 'Lite 使用独立详情页；宿主通过链接保留资源和记录上下文' },
  { name: 'DashboardView', uiComponent: 'DashboardView.svelte', liteComponent: 'LiteMetricStrip.svelte', category: 'widgets', status: 'fallback', strategy: 'Lite 使用服务端指标条和原生链接；查询、聚合和权限由宿主承接' },
  { name: 'ApprovalCenter', uiComponent: 'ApprovalCenter.svelte', liteComponent: 'LiteApprovalActionCard.svelte', category: 'advanced', status: 'fallback', strategy: '单条审批卡片：状态、意见与 approve/reject 原生 POST；审批列表、历史、动态允许动作与事务由宿主承接' },
  { name: 'PivotExportButton', uiComponent: 'PivotExportButton.svelte', liteComponent: 'LitePivotTable.svelte', category: 'advanced', status: 'fallback', strategy: 'Lite 使用服务端导出链接；任务回执和下载授权由宿主承接' },
  { name: 'RelationPicker', uiComponent: 'RelationPicker.svelte', liteComponent: 'fields/LiteRelationField.svelte', category: 'fields', status: 'fallback', strategy: 'Lite 使用原生关联选择或详情链接；服务端负责查询和授权' },
  { name: 'FilterCollectionInput', uiComponent: 'FilterCollectionInput.svelte', liteComponent: 'LiteFilterBuilder.svelte', category: 'advanced', status: 'fallback', strategy: 'Lite 使用原生筛选表单；完整递归交互由服务端回显承接' },
  { name: 'SegmentedControl', uiComponent: 'SegmentedControl.svelte', liteComponent: 'LiteTabs.svelte', category: 'layout', status: 'exact', strategy: 'URL 驱动的分段选择链接：当前项 aria-current、可访问分组名称与禁用项不可激活' },
  { name: 'FileUpload', uiComponent: 'FileUpload.svelte', liteComponent: 'LiteFileUpload.svelte', category: 'fields', status: 'exact', strategy: '原生 <input type="file">（accept/multiple/required 透传）+ multipart POST，服务端校验；进度、取消与重试属客户端增强' },
  // ─── Fields ─────────────────────────────────────────────────────────────
  { name: 'TextField', uiComponent: 'TextField.svelte', liteComponent: 'LiteTextField.svelte', category: 'fields', status: 'exact', strategy: '按值域选择原生 input（text/time/datetime-local/color/email/url/tel）；非 hex 颜色回退 text' },
  { name: 'NumberField', uiComponent: 'NumberField.svelte', liteComponent: 'LiteNumberField.svelte', category: 'fields', status: 'exact', strategy: '原生 <input type="number">' },
  { name: 'BooleanField', uiComponent: 'BooleanField.svelte', liteComponent: 'LiteBooleanField.svelte', category: 'fields', status: 'exact', strategy: '原生 <input type="checkbox">' },
  { name: 'DateField', uiComponent: 'DateField.svelte', liteComponent: 'LiteDateField.svelte', category: 'fields', status: 'exact', strategy: '原生 <input type="date">（datetime 字段用 datetime-local），透传 dateInput 的 min/max/step 且不做 UTC 平移' },
  { name: 'DateRangeField', uiComponent: 'DateRangeField.svelte', liteComponent: 'LiteDateRangeField.svelte', category: 'fields', status: 'exact', strategy: '区间展示与双 date 输入' },
  { name: 'SelectField', uiComponent: 'SelectField.svelte', liteComponent: 'LiteSelectField.svelte', category: 'fields', status: 'exact', strategy: '原生 <select>' },
  { name: 'MultiSelectField', uiComponent: 'MultiSelectField.svelte', liteComponent: 'LiteMultiSelectField.svelte', category: 'fields', status: 'exact', strategy: '原生 <select multiple>' },
  { name: 'RelationField', uiComponent: 'RelationField.svelte', liteComponent: 'LiteRelationField.svelte', category: 'fields', status: 'exact', strategy: '原生 <select> 或外键关联跳转' },
  { name: 'TagField', uiComponent: 'TagField.svelte', liteComponent: 'LiteTagField.svelte', category: 'fields', status: 'exact', strategy: '每个标签一个同名原生输入（服务端 getAll 解析为数组，兼容历史逗号值）与徽章展示' },
  { name: 'EmailField', uiComponent: 'EmailField.svelte', liteComponent: 'LiteEmailField.svelte', category: 'fields', status: 'exact', strategy: '原生 mailto 链接与 text 输入' },
  { name: 'UrlField', uiComponent: 'UrlField.svelte', liteComponent: 'LiteUrlField.svelte', category: 'fields', status: 'exact', strategy: '原生 <a> 链接与 text 输入' },
  { name: 'PhoneField', uiComponent: 'PhoneField.svelte', liteComponent: 'LitePhoneField.svelte', category: 'fields', status: 'exact', strategy: '原生 tel 链接与 tel 输入' },
  { name: 'CurrencyField', uiComponent: 'CurrencyField.svelte', liteComponent: 'LiteCurrencyField.svelte', category: 'fields', status: 'exact', strategy: 'Intl 格式化与数值输入' },
  { name: 'PercentField', uiComponent: 'PercentField.svelte', liteComponent: 'LitePercentField.svelte', category: 'fields', status: 'exact', strategy: '百分比格式化与纯 CSS 进度条' },
  { name: 'RatingField', uiComponent: 'RatingField.svelte', liteComponent: 'LiteRatingField.svelte', category: 'fields', status: 'exact', strategy: 'Unicode 星级字符与数值输入' },
  { name: 'AvatarField', uiComponent: 'AvatarField.svelte', liteComponent: 'LiteAvatarField.svelte', category: 'fields', status: 'exact', strategy: '纯 CSS 头像、首字母占位与在线状态点' },
  { name: 'FileField', uiComponent: 'FileField.svelte', liteComponent: 'LiteFileField.svelte', category: 'fields', status: 'exact', strategy: '原生 <input type="file">' },
  { name: 'ImageField', uiComponent: 'ImageField.svelte', liteComponent: 'LiteImageField.svelte', category: 'fields', status: 'exact', strategy: '媒体缩略图与 URL 输入' },
  { name: 'ArrayField', uiComponent: 'ArrayField.svelte', liteComponent: 'LiteArrayField.svelte', category: 'fields', status: 'exact', strategy: '嵌套表格/Fieldset 与服务端索引解析' },
  { name: 'JsonField', uiComponent: 'JsonField.svelte', liteComponent: 'LiteJsonField.svelte', category: 'fields', status: 'exact', strategy: 'JSON 格式化与原生 Textarea' },
  { name: 'CopyField', uiComponent: 'CopyField.svelte', liteComponent: 'LiteCopyField.svelte', category: 'fields', status: 'exact', strategy: '可选中等宽文本展示' },
  { name: 'CodeField', uiComponent: 'CodeField.svelte', liteComponent: 'LiteCodeField.svelte', category: 'fields', status: 'exact', strategy: '服务端 <pre><code> 展示（含语言徽标与 maxHeight）与原生 Textarea 编辑；剪贴板复制为客户端增强，数据契约一致' },
  { name: 'MarkdownField', uiComponent: 'MarkdownField.svelte', liteComponent: 'LiteMarkdownField.svelte', category: 'fields', status: 'exact', strategy: '原生 Textarea 编辑 + 服务端渲染 Markdown 预览（标题/列表/引用/代码/强调/安全链接）；工具栏与分屏属客户端增强' },
  { name: 'RichTextField', uiComponent: 'RichTextField.svelte', liteComponent: 'LiteRichTextField.svelte', category: 'fields', status: 'fallback', strategy: '服务端白名单渲染只读富文本 + Textarea 编辑源码；WYSIWYG 工具栏与所见即所得编辑由 SPA 承接' },
  { name: 'TreeSelect', uiComponent: 'TreeSelect.svelte', liteComponent: 'fields/LiteTreeSelect.svelte', category: 'fields', status: 'exact', strategy: '原生层级缩进 <select> 与单选/多选' },
  { name: 'Cascader', uiComponent: 'Cascader.svelte', liteComponent: 'fields/LiteCascader.svelte', category: 'fields', status: 'exact', strategy: '路径展开原生 <select> 与格式化展示' },
  { name: 'Transfer', uiComponent: 'Transfer.svelte', liteComponent: 'LiteTransfer.svelte', category: 'fields', status: 'exact', strategy: '双列复选框/列表与左右转移 POST 表单' },
  { name: 'DynamicFormList', uiComponent: 'DynamicFormList.svelte', liteComponent: 'LiteDynamicFormList.svelte', category: 'fields', status: 'exact', strategy: '子表单卡片/表格与服务端索引数组解析' },
  { name: 'DatePicker', uiComponent: 'DatePicker.svelte', liteComponent: 'fields/LiteDateField.svelte', category: 'fields', status: 'exact', strategy: '原生 <input type="date"> 保留日期值域与 min/max/step；弹层日历与快捷预设属客户端增强' },
  { name: 'DateRangePicker', uiComponent: 'DateRangePicker.svelte', liteComponent: 'fields/LiteDateRangeField.svelte', category: 'fields', status: 'exact', strategy: '双原生 <input type="date"> 保留区间数据契约；区间顺序与时区由宿主校验，弹层日历属客户端增强' },
  { name: 'TimePicker', uiComponent: 'TimePicker.svelte', liteComponent: 'fields/LiteTextField.svelte', category: 'fields', status: 'exact', strategy: '原生 <input type="time"> 保留时间值域；时区解释与业务步进由宿主承接' },
  { name: 'DateTimePicker', uiComponent: 'DateTimePicker.svelte', liteComponent: 'fields/LiteTextField.svelte', category: 'fields', status: 'exact', strategy: '原生 <input type="datetime-local"> 保留本地时刻值域；时区与消歧规则由宿主承接' },
  { name: 'RadioGroup', uiComponent: 'RadioGroup.svelte', liteComponent: 'LiteSelectField.svelte', category: 'fields', status: 'exact', strategy: '原生 <select> 承载同一枚举互斥值，服务端按资源契约校验枚举；单选按钮呈现属客户端增强' },
  { name: 'TagsInput', uiComponent: 'TagsInput.svelte', liteComponent: 'fields/LiteTagField.svelte', category: 'fields', status: 'exact', strategy: '每个标签一个同名原生输入、留空即删除，服务端解析为数组；数量与取值校验由宿主承接' },
  { name: 'Slider', uiComponent: 'Slider.svelte', liteComponent: 'fields/LiteNumberField.svelte', category: 'fields', status: 'exact', strategy: '原生 <input type="number"> 保留 min/max/step 数值契约；拖动滑杆属客户端增强' },
  { name: 'RangeSlider', uiComponent: 'RangeSlider.svelte', liteComponent: 'fields/LiteNumberField.svelte', category: 'fields', status: 'exact', strategy: '两个原生 number 输入保留上下界与 step 契约；区间完整性由宿主校验，拖动属客户端增强' },
  { name: 'ColorPicker', uiComponent: 'ColorPicker.svelte', liteComponent: 'fields/LiteTextField.svelte', category: 'fields', status: 'exact', strategy: '原生 <input type="color">（非 hex 存量值回退 text）；品牌白名单与透明度由宿主承接' },
  { name: 'Rate', uiComponent: 'Rate.svelte', liteComponent: 'fields/LiteRatingField.svelte', category: 'fields', status: 'exact', strategy: '原生 number 输入（min/max/step）+ 星级展示，保留评分契约；星标点选属客户端增强' },

  // ─── Buttons ────────────────────────────────────────────────────────────
  { name: 'ListButton', uiComponent: 'buttons/ListButton.svelte', liteComponent: 'buttons/LiteListButton.svelte', category: 'buttons', status: 'exact', strategy: '原生 <a> 链接' },
  { name: 'CreateButton', uiComponent: 'buttons/CreateButton.svelte', liteComponent: 'buttons/LiteCreateButton.svelte', category: 'buttons', status: 'exact', strategy: '原生 <a> 链接' },
  { name: 'EditButton', uiComponent: 'buttons/EditButton.svelte', liteComponent: 'buttons/LiteEditButton.svelte', category: 'buttons', status: 'exact', strategy: '原生 <a> 链接' },
  { name: 'ShowButton', uiComponent: 'buttons/ShowButton.svelte', liteComponent: 'buttons/LiteShowButton.svelte', category: 'buttons', status: 'exact', strategy: '原生 <a> 链接' },
  { name: 'DeleteButton', uiComponent: 'buttons/DeleteButton.svelte', liteComponent: 'buttons/LiteDeleteButton.svelte', category: 'buttons', status: 'exact', strategy: '锚点确认弹窗与 POST Form' },
  { name: 'CloneButton', uiComponent: 'buttons/CloneButton.svelte', liteComponent: 'buttons/LiteCloneButton.svelte', category: 'buttons', status: 'exact', strategy: '原生 <a> 链接' },
  { name: 'RefreshButton', uiComponent: 'buttons/RefreshButton.svelte', liteComponent: 'buttons/LiteRefreshButton.svelte', category: 'buttons', status: 'exact', strategy: '原生 <a> 重载链接' },
  { name: 'SaveButton', uiComponent: 'buttons/SaveButton.svelte', liteComponent: 'buttons/LiteSaveButton.svelte', category: 'buttons', status: 'exact', strategy: '原生 <button type="submit">' },
  { name: 'ExportButton', uiComponent: 'buttons/ExportButton.svelte', liteComponent: 'buttons/LiteExportButton.svelte', category: 'buttons', status: 'exact', strategy: '服务端 CSV/Excel 导出链接' },
  { name: 'ImportButton', uiComponent: 'buttons/ImportButton.svelte', liteComponent: 'buttons/LiteImportButton.svelte', category: 'buttons', status: 'exact', strategy: '原生文件上传表单' },

  // ─── Pages ──────────────────────────────────────────────────────────────
  { name: 'ListPage', uiComponent: 'ListPage.svelte', liteComponent: 'pages/LiteListPage.svelte', category: 'pages', status: 'exact', strategy: '服务端分页、排序、搜索与原生表格' },
  { name: 'CreatePage', uiComponent: 'CreatePage.svelte', liteComponent: 'pages/LiteCreatePage.svelte', category: 'pages', status: 'exact', strategy: '服务端校验与 POST 表单' },
  { name: 'EditPage', uiComponent: 'EditPage.svelte', liteComponent: 'pages/LiteEditPage.svelte', category: 'pages', status: 'exact', strategy: '服务端加载与 POST 表单' },
  { name: 'ShowPage', uiComponent: 'ShowPage.svelte', liteComponent: 'pages/LiteShowPage.svelte', category: 'pages', status: 'exact', strategy: '键值明细卡片与操作栏' },
  { name: 'LoginPage', uiComponent: 'LoginPage.svelte', liteComponent: 'LiteLogin.svelte', category: 'pages', status: 'exact', strategy: '原生认证 POST 表单' },
  { name: 'RegisterPage', uiComponent: 'RegisterPage.svelte', liteComponent: 'pages/LiteRegisterPage.svelte', category: 'pages', status: 'exact', strategy: '原生注册 POST 表单' },
  { name: 'ForgotPasswordPage', uiComponent: 'ForgotPasswordPage.svelte', liteComponent: 'pages/LiteForgotPasswordPage.svelte', category: 'pages', status: 'exact', strategy: '找回密码原生表单' },
  { name: 'UpdatePasswordPage', uiComponent: 'UpdatePasswordPage.svelte', liteComponent: 'pages/LiteUpdatePasswordPage.svelte', category: 'pages', status: 'exact', strategy: '修改密码原生表单' },
  { name: 'ProfilePage', uiComponent: 'ProfilePage.svelte', liteComponent: 'pages/LiteProfilePage.svelte', category: 'pages', status: 'exact', strategy: '个人资料与安全选项卡' },

  // ─── Layout & Navigation ────────────────────────────────────────────────
  { name: 'Layout', uiComponent: 'Layout.svelte', liteComponent: 'LiteLayout.svelte', category: 'layout', status: 'exact', strategy: '侧边栏与主工作区 Flex 布局' },
  { name: 'Sidebar', uiComponent: 'Sidebar.svelte', liteComponent: 'layout/LiteSidebar.svelte', category: 'layout', status: 'exact', strategy: '多级常开导航与权限裁剪' },
  { name: 'Header', uiComponent: 'Header.svelte', liteComponent: 'layout/LiteHeader.svelte', category: 'layout', status: 'exact', strategy: '顶栏面包屑与用户菜单' },
  { name: 'Breadcrumbs', uiComponent: 'Breadcrumbs.svelte', liteComponent: 'LiteBreadcrumbs.svelte', category: 'layout', status: 'exact', strategy: '语义化面包屑路径链接' },
  { name: 'CanAccess', uiComponent: 'CanAccess.svelte', liteComponent: 'layout/LiteCanAccess.svelte', category: 'layout', status: 'exact', strategy: '服务端同步权限判定容器' },
  { name: 'ErrorBoundary', uiComponent: 'ErrorBoundary.svelte', liteComponent: 'layout/LiteErrorBoundary.svelte', category: 'layout', status: 'exact', strategy: '受限环境错误提示面板' },

  // ─── Widgets & Charts ───────────────────────────────────────────────────
  { name: 'StatsCard', uiComponent: 'StatsCard.svelte', liteComponent: 'LiteStatsCard.svelte', category: 'widgets', status: 'exact', strategy: '指标卡片与趋势徽章' },
  { name: 'MetricStrip', uiComponent: 'MetricStrip.svelte', liteComponent: 'LiteMetricStrip.svelte', category: 'widgets', status: 'exact', strategy: '服务端指标条、趋势与原生链接' },
  { name: 'AnomalyBadge', uiComponent: 'AnomalyBadge.svelte', liteComponent: 'widgets/LiteAnomalyBadge.svelte', category: 'widgets', status: 'exact', strategy: '异常状态高亮徽章' },
  { name: 'Badge', uiComponent: 'ui/badge/badge.svelte', liteComponent: 'LiteBadge.svelte', category: 'widgets', status: 'exact', strategy: '语义状态徽章与原生链接承接' },
  { name: 'Tag', uiComponent: 'Tag.svelte', liteComponent: 'LiteTag.svelte', category: 'widgets', status: 'fallback', strategy: 'Lite 使用服务端渲染标签与可选删除链接；可选中交互由宿主表单承接' },
  { name: 'BarChart', uiComponent: 'charts/BarChart.svelte', liteComponent: 'widgets/LiteBarChart.svelte', category: 'widgets', status: 'fallback', strategy: '降级为 CSS 柱状图或数据明细表格' },
  { name: 'LineChart', uiComponent: 'charts/LineChart.svelte', liteComponent: 'widgets/LiteLineChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接' },
  { name: 'PieChart', uiComponent: 'charts/PieChart.svelte', liteComponent: 'widgets/LitePieChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接' },

  // ─── Advanced & Interactivity Fallbacks ─────────────────────────────────
  { name: 'ConfirmDialog', uiComponent: 'ConfirmDialog.svelte', liteComponent: 'LiteConfirmDialog.svelte', category: 'advanced', status: 'exact', strategy: 'CSS :target 锚点模态框' },
  { name: 'FilterBuilder', uiComponent: 'FilterBuilder.svelte', liteComponent: 'LiteFilterBuilder.svelte', category: 'advanced', status: 'exact', strategy: '可视化多条件原生筛选表单与 CRUD 运算符解析' },
  { name: 'DrawerForm', uiComponent: 'DrawerForm.svelte', liteComponent: 'LiteDrawerForm.svelte', category: 'advanced', status: 'exact', strategy: '原生独立编辑抽屉卡片表单' },
  { name: 'ModalForm', uiComponent: 'ModalForm.svelte', liteComponent: 'LiteModalForm.svelte', category: 'advanced', status: 'exact', strategy: '原生独立模态弹窗表单' },
  { name: 'VirtualTable', uiComponent: 'VirtualTable.svelte', liteComponent: 'LiteVirtualTable.svelte', category: 'advanced', status: 'fallback', strategy: 'SPA 固定高度虚拟窗口；Lite 使用完整原生表格，需由服务端分页或限制数据量' },
  { name: 'Table', uiComponent: 'ui/table/table.svelte', liteComponent: 'LiteTable.svelte', category: 'advanced', status: 'exact', strategy: '原生表格、横向滚动与可选固定边缘列' },
  { name: 'InlineEdit', uiComponent: 'InlineEdit.svelte', liteComponent: 'advanced/LiteInlineEdit.svelte', category: 'advanced', status: 'fallback', strategy: '降级为行内单独提交按钮或跳转编辑' },
  { name: 'AutoSaveIndicator', uiComponent: 'AutoSaveIndicator.svelte', liteComponent: 'advanced/LiteAutoSaveIndicator.svelte', category: 'advanced', status: 'exact', strategy: '保存状态四态（idle/loading/success/error）、error 详情与 role=status/aria-live 语义' },
  { name: 'Toast', uiComponent: 'Toast.svelte', liteComponent: 'advanced/LiteToast.svelte', category: 'advanced', status: 'fallback', strategy: '降级为页面顶部 Alert 通知条' },
  { name: 'UndoableNotification', uiComponent: 'UndoableNotification.svelte', liteComponent: 'advanced/LiteUndoableNotification.svelte', category: 'advanced', status: 'fallback', strategy: '通知消息与撤销链接；到期结果、托管边界与动画由宿主承接' },
  { name: 'Watermark', uiComponent: 'Watermark.svelte', liteComponent: 'LiteWatermark.svelte', category: 'advanced', status: 'exact', strategy: '纯 CSS / SVG 矢量背景水印' },
  { name: 'ColumnSettings', uiComponent: 'ColumnSettings.svelte', liteComponent: 'LiteColumnSettings.svelte', category: 'advanced', status: 'exact', strategy: '原生多选表单与查询参数列过滤' },
  { name: 'ImportWizard', uiComponent: 'ImportWizard.svelte', liteComponent: 'LiteImportWizard.svelte', category: 'advanced', status: 'exact', strategy: '原生 Multipart 文件上传与映射提示' },
  { name: 'ColumnHeaderFilter', uiComponent: 'ColumnHeaderFilter.svelte', liteComponent: 'LiteColumnHeaderFilter.svelte', category: 'advanced', status: 'exact', strategy: '原生 GET 查询参数列过滤链接' },
  { name: 'TreeTable', uiComponent: 'TreeTable.svelte', liteComponent: 'LiteTreeTable.svelte', category: 'advanced', status: 'fallback', strategy: '完整原生层级表格；展开、半选及键盘树导航由 SPA 提供，服务端负责裁剪和校验' },
  { name: 'SensitiveDataMask', uiComponent: 'SensitiveDataMask.svelte', liteComponent: 'LiteSensitiveDataMask.svelte', category: 'advanced', status: 'exact', strategy: '服务端掩码字符展示' },
  { name: 'ApprovalActionCard', uiComponent: 'ApprovalActionCard.svelte', liteComponent: 'LiteApprovalActionCard.svelte', category: 'advanced', status: 'exact', strategy: '原生审批 POST 表单与意见输入' },
  { name: 'StepForm', uiComponent: 'StepForm.svelte', liteComponent: 'LiteStepForm.svelte', category: 'advanced', status: 'exact', strategy: '分步向导与原生 POST 步骤表单' },
  { name: 'TableSummary', uiComponent: 'TableSummary.svelte', liteComponent: 'LiteTableSummary.svelte', category: 'advanced', status: 'exact', strategy: '表格底部统计聚合行' },
  { name: 'VersionDiffViewer', uiComponent: 'VersionDiffViewer.svelte', liteComponent: 'LiteVersionDiffViewer.svelte', category: 'advanced', status: 'exact', strategy: '版本字段变更对比表格' },
  { name: 'EditableTable', uiComponent: 'EditableTable.svelte', liteComponent: 'LiteEditableTable.svelte', category: 'advanced', status: 'exact', strategy: '行内与单元格批量编辑表格表单' },
  { name: 'DraggableRowTable', uiComponent: 'DraggableRowTable.svelte', liteComponent: 'LiteDraggableRowTable.svelte', category: 'advanced', status: 'exact', strategy: '行顺序数值表单与上下移动' },
  { name: 'SplitPaneLayout', uiComponent: 'SplitPaneLayout.svelte', liteComponent: 'LiteSplitPaneLayout.svelte', category: 'layout', status: 'exact', strategy: '双栏弹性比例分屏布局' },
  { name: 'MasterDetailView', uiComponent: 'MasterDetailView.svelte', liteComponent: 'LiteMasterDetailView.svelte', category: 'pages', status: 'exact', strategy: '主从数据联动视图与 URL 同步' },
  { name: 'MediaLibraryModal', uiComponent: 'MediaLibraryModal.svelte', liteComponent: 'LiteMediaLibraryModal.svelte', category: 'advanced', status: 'exact', strategy: '媒体库文件选择与上传表单' },
  { name: 'ImageCropper', uiComponent: 'ImageCropper.svelte', liteComponent: 'LiteImageCropper.svelte', category: 'fields', status: 'exact', strategy: '图片缩放与裁剪参数表单' },
  { name: 'ActivityFeed', uiComponent: 'ActivityFeed.svelte', liteComponent: 'LiteActivityFeed.svelte', category: 'advanced', status: 'exact', strategy: '时间线动态与评论流' },
  { name: 'PresenceAvatarGroup', uiComponent: 'PresenceAvatarGroup.svelte', liteComponent: 'LitePresenceAvatarGroup.svelte', category: 'widgets', status: 'exact', strategy: '服务端头像栈、在线/编辑/空闲状态、+N 溢出与可选头像；点击回调由 SPA 承接' },
  { name: 'PrintableBill', uiComponent: 'PrintableBill.svelte', liteComponent: 'LitePrintableBill.svelte', category: 'pages', status: 'exact', strategy: '受控单据凭证 A4 打印排版' },
  { name: 'JsonSchemaForm', uiComponent: 'JsonSchemaForm.svelte', liteComponent: 'LiteJsonSchemaForm.svelte', category: 'fields', status: 'exact', strategy: 'JSON Schema 动态表单生成' },
  { name: 'MentionsInput', uiComponent: 'MentionsInput.svelte', liteComponent: 'LiteMentionsInput.svelte', category: 'fields', status: 'exact', strategy: '@与#智能提及输入框' },
  { name: 'KanbanBoard', uiComponent: 'KanbanBoard.svelte', liteComponent: 'LiteKanbanBoard.svelte', category: 'advanced', status: 'fallback', strategy: 'SPA 受控权限、乐观预览与回执回滚；Lite 仅提供原生新增表单，不提供客户端移动与回滚' },
  { name: 'PivotTable', uiComponent: 'PivotTable.svelte', liteComponent: 'LitePivotTable.svelte', category: 'advanced', status: 'fallback', strategy: '共享有界聚合与类型化维度；Lite 原生链接重试、导出和安全钻取链接，SPA 支持回调钻取；不含服务端全量分析引擎' },
  { name: 'MultiTabKeepAlive', uiComponent: 'MultiTabKeepAlive.svelte', liteComponent: 'LiteMultiTabKeepAlive.svelte', category: 'layout', status: 'exact', strategy: '工作台多标签页导航' },
  { name: 'GanttChart', uiComponent: 'GanttChart.svelte', liteComponent: 'LiteGanttChart.svelte', category: 'widgets', status: 'fallback', strategy: '共享有界时间线校验；Lite 原生表格与链接恢复，SPA 交互选择与回调，不含依赖/工作日历/自动排程引擎' },
  { name: 'CanvasAnnotation', uiComponent: 'CanvasAnnotation.svelte', liteComponent: 'LiteCanvasAnnotation.svelte', category: 'advanced', status: 'exact', strategy: '底图展示与交互式标注画板' },
  { name: 'SignaturePad', uiComponent: 'SignaturePad.svelte', liteComponent: 'LiteSignaturePad.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 承接已签署图片的上传、替换与预览；canvas 手写、撤销、清空及 PNG/SVG 导出由 SPA 承接' },
  { name: 'PdfDocumentViewer', uiComponent: 'PdfDocumentViewer.svelte', liteComponent: 'LitePdfDocumentViewer.svelte', category: 'pages', status: 'exact', strategy: '嵌入式 PDF 文档与电子盖章批注' },
  { name: 'SpreadsheetView', uiComponent: 'SpreadsheetView.svelte', liteComponent: 'LiteSpreadsheetView.svelte', category: 'advanced', status: 'fallback', strategy: '有界原生单表 POST，提交 sheetId 与原始公式；计算、切表及导出由服务端承接，无客户端公式引擎' },
  { name: 'DecisionTable', uiComponent: 'DecisionTable.svelte', liteComponent: 'LiteDecisionTable.svelte', category: 'advanced', status: 'exact', strategy: '业务决策表与规则执行矩阵' },
  { name: 'OfflineSyncBanner', uiComponent: 'OfflineSyncBanner.svelte', liteComponent: 'LiteOfflineSyncBanner.svelte', category: 'widgets', status: 'exact', strategy: '离线状态感知与变更队列同步栏' },

  // ─── Modern UI surfaces added after the original parity inventory ───────
  { name: 'Image', uiComponent: 'Image.svelte', liteComponent: 'LiteImage.svelte', category: 'widgets', status: 'fallback', strategy: '原生 img、链接与无图占位；图片加载失败回退由服务端或浏览器承接' },
  { name: 'ImagePreview', uiComponent: 'ImagePreview.svelte', liteComponent: 'LiteImagePreview.svelte', category: 'widgets', status: 'fallback', strategy: '静态缩略图与下载链接；缩放、旋转和弹窗由 SPA 提供' },
  { name: 'VideoPlayer', uiComponent: 'VideoPlayer.svelte', liteComponent: 'LiteVideoPlayer.svelte', category: 'widgets', status: 'fallback', strategy: '原生 video/audio controls、字幕轨与下载链接；不加载 Vidstack 客户端播放器' },
  { name: 'QRCode', uiComponent: 'QRCode.svelte', liteComponent: 'LiteQRCode.svelte', category: 'widgets', status: 'exact', strategy: '服务端 SVG 二维码，与 UI 共用 qrcode 编码器' },
  { name: 'Calendar', uiComponent: 'Calendar.svelte', liteComponent: 'LiteCalendar.svelte', category: 'widgets', status: 'fallback', strategy: '服务端月份快照、日期链接与事件列表；无客户端月切换' },
  { name: 'Carousel', uiComponent: 'Carousel.svelte', liteComponent: 'LiteCarousel.svelte', category: 'widgets', status: 'exact', strategy: 'CSS scroll-snap 轮播：当前幻灯片由 index 服务端标记（data-current/aria-current），编号链接用于切换；自动播放与手势由宿主承接' },
  { name: 'Anchor', uiComponent: 'Anchor.svelte', liteComponent: 'LiteAnchor.svelte', category: 'layout', status: 'exact', strategy: '语义化页内锚点导航' },
  { name: 'Affix', uiComponent: 'Affix.svelte', liteComponent: 'LiteAffix.svelte', category: 'layout', status: 'exact', strategy: 'CSS position: sticky 容器，保留 top/bottom 偏移与层级；吸顶阴影观察由宿主承接' },
  { name: 'Collapse', uiComponent: 'Collapse.svelte', liteComponent: 'LiteCollapse.svelte', category: 'layout', status: 'fallback', strategy: '锚点展开的分组面板与初始 open 态；互斥手风琴、懒加载与关闭回调由宿主承接' },
  { name: 'CommentThread', uiComponent: 'CommentThread.svelte', liteComponent: 'LiteCommentThread.svelte', category: 'advanced', status: 'fallback', strategy: '服务端评论列表、回复与 POST 评论表单；即时提交由宿主承接' },
  { name: 'FloatButton', uiComponent: 'FloatButton.svelte', liteComponent: 'LiteFloatButton.svelte', category: 'layout', status: 'exact', strategy: '固定位置链接或状态按钮' },
  { name: 'Steps', uiComponent: 'Steps.svelte', liteComponent: 'LiteSteps.svelte', category: 'layout', status: 'exact', strategy: '有序步骤与完成/处理中/错误状态' },
  { name: 'Timeline', uiComponent: 'Timeline.svelte', liteComponent: 'LiteTimeline.svelte', category: 'widgets', status: 'exact', strategy: '服务端时间线列表与语义色标记' },
  { name: 'Statistic', uiComponent: 'Statistic.svelte', liteComponent: 'LiteStatistic.svelte', category: 'widgets', status: 'exact', strategy: '服务端数字格式化、前后缀与趋势' },
  { name: 'Countdown', uiComponent: 'Countdown.svelte', liteComponent: 'LiteCountdown.svelte', category: 'widgets', status: 'fallback', strategy: '服务端剩余时间快照与截止时间；实时倒计时由 SPA 承接' },
  { name: 'Tour', uiComponent: 'Tour.svelte', liteComponent: 'LiteTour.svelte', category: 'advanced', status: 'fallback', strategy: '静态引导步骤、当前步骤与关闭链接；target/placement 定位、聚光灯、完成记忆由 SPA 承接' },
  { name: 'Menu', uiComponent: 'Menu.svelte', liteComponent: 'LiteMenu.svelte', category: 'layout', status: 'exact', strategy: '递归菜单、选中态与徽章，无客户端展开状态' },
  { name: 'Space', uiComponent: 'Space.svelte', liteComponent: 'LiteSpace.svelte', category: 'layout', status: 'exact', strategy: 'Flex 间距容器' },
  { name: 'Grid', uiComponent: 'Grid.svelte', liteComponent: 'LiteGrid.svelte', category: 'layout', status: 'exact', strategy: 'CSS Grid 列布局，窄屏降为单列' },
  { name: 'Link', uiComponent: 'Link.svelte', liteComponent: 'LiteLink.svelte', category: 'layout', status: 'exact', strategy: '原生链接与禁用态' },
  { name: 'PageHeader', uiComponent: 'PageHeader.svelte', liteComponent: 'LitePageHeader.svelte', category: 'layout', status: 'exact', strategy: '标题、说明、eyebrow 与操作区' },
  { name: 'ContentPageHeader', uiComponent: 'ContentPageHeader.svelte', liteComponent: 'LitePageHeader.svelte', category: 'layout', status: 'exact', strategy: '复用 LitePageHeader 的标题与操作插槽' },
  { name: 'StatusBadge', uiComponent: 'StatusBadge.svelte', liteComponent: 'LiteStatusBadge.svelte', category: 'widgets', status: 'exact', strategy: '状态到语义徽章的映射' },
  { name: 'StatusTabs', uiComponent: 'StatusTabs.svelte', liteComponent: 'LiteStatusTabs.svelte', category: 'layout', status: 'exact', strategy: '状态筛选链接与计数徽章' },
  { name: 'NotificationCenter', uiComponent: 'NotificationCenter.svelte', liteComponent: 'LiteNotificationCenter.svelte', category: 'advanced', status: 'fallback', strategy: '服务端通知列表、已读态与全部已读链接；筛选和实时更新由宿主承接' },
  { name: 'OtpInput', uiComponent: 'OtpInput.svelte', liteComponent: 'LiteOtpInput.svelte', category: 'fields', status: 'exact', strategy: '原生一次性验证码输入与长度约束' },
  { name: 'TwoFactorStepper', uiComponent: 'TwoFactorStepper.svelte', liteComponent: 'LiteTwoFactorStepper.svelte', category: 'advanced', status: 'exact', strategy: '服务端有序步骤，保留自定义步骤、当前索引与列表 class；附原生验证码提交表单' },
  { name: 'Popconfirm', uiComponent: 'Popconfirm.svelte', liteComponent: 'LitePopconfirm.svelte', category: 'advanced', status: 'exact', strategy: '锚点确认面板（dialog 语义）与原生 POST 表单/链接的确认与取消' },
  { name: 'DetailDrawer', uiComponent: 'DetailDrawer.svelte', liteComponent: 'LiteDetailDrawer.svelte', category: 'advanced', status: 'exact', strategy: '锚点驱动的详情侧栏与关闭链接，缺省闭合不影响页面其余内容' },
  { name: 'RowActions', uiComponent: 'RowActions.svelte', liteComponent: 'LiteRowActions.svelte', category: 'advanced', status: 'exact', strategy: '行内链接或原生 POST 动作' },
  { name: 'ItemList', uiComponent: 'ItemList.svelte', liteComponent: 'LiteItemList.svelte', category: 'widgets', status: 'exact', strategy: '语义列表、说明与右侧元信息' },
  { name: 'BackTop', uiComponent: 'BackTop.svelte', liteComponent: 'LiteBackTop.svelte', category: 'layout', status: 'exact', strategy: '固定回顶锚点' },
  { name: 'ResizeBox', uiComponent: 'ResizeBox.svelte', liteComponent: 'LiteResizeBox.svelte', category: 'layout', status: 'fallback', strategy: 'CSS resize 容器；尺寸持久化由宿主承接' },
  { name: 'AutoComplete', uiComponent: 'AutoComplete.svelte', liteComponent: 'LiteAutoComplete.svelte', category: 'fields', status: 'fallback', strategy: '原生 input + datalist 建议；异步查询和键盘弹层由 SPA 承接' },
  { name: 'Result', uiComponent: 'Result.svelte', liteComponent: 'LiteResult.svelte', category: 'advanced', status: 'exact', strategy: '成功、失败、警告与异常状态页' },
  { name: 'Skeleton', uiComponent: 'ui/skeleton/skeleton.svelte', liteComponent: 'LiteSkeleton.svelte', category: 'widgets', status: 'exact', strategy: '静态占位骨架与加载语义' },
  { name: 'PageSkeleton', uiComponent: 'PageSkeleton.svelte', liteComponent: 'LiteSkeleton.svelte', category: 'pages', status: 'exact', strategy: '由 props 决定的页面骨架结构（list/show/form + rows），服务端直接生成' },
  { name: 'Spin', uiComponent: 'Spin.svelte', liteComponent: 'LiteSpin.svelte', category: 'widgets', status: 'exact', strategy: 'CSS 加载指示器与 aria-busy' },
  { name: 'Progress', uiComponent: 'ui/progress/progress.svelte', liteComponent: 'LiteProgress.svelte', category: 'widgets', status: 'exact', strategy: '原生 progress 与语义色' },
  { name: 'Tree', uiComponent: 'Tree.svelte', liteComponent: 'LiteTree.svelte', category: 'advanced', status: 'fallback', strategy: '静态层级树（缩进 + 节点链接/选中态）；展开、复选半选与键盘树导航由 SPA 承接' },
  { name: 'MediaThumbnail', uiComponent: 'MediaThumbnail.svelte', liteComponent: 'LiteMediaThumbnail.svelte', category: 'widgets', status: 'exact', strategy: '媒体缩略图与访问性标签' },
  { name: 'ListPagination', uiComponent: 'ListPagination.svelte', liteComponent: 'LitePagination.svelte', category: 'pages', status: 'exact', strategy: 'URL 驱动分页；页码窗口由服务端输出' },
  { name: 'Pagination', uiComponent: 'ui/pagination/pagination.svelte', liteComponent: 'LitePagination.svelte', category: 'layout', status: 'exact', strategy: '原生分页链接与当前页' },
  { name: 'LiveIndicator', uiComponent: 'LiveIndicator.svelte', liteComponent: 'LiteRealtimeStatus.svelte', category: 'widgets', status: 'exact', strategy: '连接状态徽章（connected/connecting/disconnected）、资源与最近事件详情、可选刷新链接' },
  { name: 'AreaChart', uiComponent: 'AreaChart.svelte', liteComponent: 'LiteAreaChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接' },
  { name: 'ScatterChart', uiComponent: 'ScatterChart.svelte', liteComponent: 'LiteScatterChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接' },
  { name: 'RadarChart', uiComponent: 'RadarChart.svelte', liteComponent: 'LiteRadarChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接' },
  { name: 'GaugeChart', uiComponent: 'GaugeChart.svelte', liteComponent: 'LiteGaugeChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端渲染当前值、范围、目标与阈值数据表；半圆/速度表弧线、指针与动画由 SPA 承接' },
  { name: 'FunnelChart', uiComponent: 'FunnelChart.svelte', liteComponent: 'LiteFunnelChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接' },
  { name: 'HeatmapChart', uiComponent: 'HeatmapChart.svelte', liteComponent: 'LiteHeatmapChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接' },
  { name: 'WaterfallChart', uiComponent: 'WaterfallChart.svelte', liteComponent: 'LiteWaterfallChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接' },
  { name: 'RoseChart', uiComponent: 'RoseChart.svelte', liteComponent: 'LiteRoseChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接' },
  { name: 'DonutChart', uiComponent: 'DonutChart.svelte', liteComponent: 'LiteDonutChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接' },

  // ─── Enterprise surfaces added in the 2026-11 release train ─────────────
  { name: 'AuditLogDrawer', uiComponent: 'AuditLogDrawer.svelte', liteComponent: 'LiteAuditLog.svelte', category: 'advanced', status: 'fallback', strategy: '服务端审计表、分页、操作人/IP 与字段 diff；抽屉、搜索、筛选和加载器由 SPA 承接' },
  { name: 'AuditTimeline', uiComponent: 'content/AuditTimeline.svelte', liteComponent: 'LiteAuditLog.svelte', category: 'advanced', status: 'fallback', strategy: '服务端时间线/表格与字段 diff；动作筛选、搜索与交互式展开由 SPA 承接' },
  { name: 'SafeDeleteConfirm', uiComponent: 'SafeDeleteConfirm.svelte', liteComponent: 'LiteSafeDeleteConfirm.svelte', category: 'advanced', status: 'exact', strategy: '服务端影响清单、输入确认与原生 POST 删除表单；二次点击动画由 SPA 承接' },
  { name: 'SliderCaptcha', uiComponent: 'SliderCaptcha.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端滑动轨迹验证)', note: '服务端不能完成滑块交互，必须使用服务端 rate limit 或等效挑战' },
  { name: 'TrendIndicator', uiComponent: 'TrendIndicator.svelte', liteComponent: 'LiteTrendIndicator.svelte', category: 'widgets', status: 'exact', strategy: '服务端计算涨跌幅、方向、前缀/后缀与反向语义色；无客户端状态' },
  { name: 'MetricGrid', uiComponent: 'MetricGrid.svelte', liteComponent: 'LiteMetricGrid.svelte', category: 'widgets', status: 'fallback', strategy: '服务端网格、标题、加载骨架、空态与指标卡；自定义操作插槽和任意子组件由宿主服务端渲染' },
  { name: 'OrgChart', uiComponent: 'OrgChart.svelte', liteComponent: 'LiteOrgChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端层级表格与部门/职位信息；节点点击、缩放和图形连线由 SPA 承接' },
  { name: 'CronExpressionBuilder', uiComponent: 'CronExpressionBuilder.svelte', liteComponent: 'LiteCronExpressionBuilder.svelte', category: 'fields', status: 'fallback', strategy: '服务端 cron 文本、预设与原生 POST；可视化分段编辑和实时回显由 SPA 承接' },
  { name: 'VirtualTreeSelect', uiComponent: 'VirtualTreeSelect.svelte', liteComponent: 'LiteVirtualTreeSelect.svelte', category: 'fields', status: 'fallback', strategy: '原生层级 select 保留选项与单选/多选值；虚拟滚动、搜索和异步展开由 SPA 承接' },
  { name: 'ConcurrentConflictModal', uiComponent: 'ConcurrentConflictModal.svelte', liteComponent: 'LiteConcurrentConflictModal.svelte', category: 'advanced', status: 'fallback', strategy: '服务端冲突字段对比与逐字段本地/服务端选择 POST；并发检测、强制覆盖和合并回调由 SPA 承接' },
  { name: 'TaskCenter', uiComponent: 'TaskCenter.svelte', liteComponent: 'LiteTaskCenter.svelte', category: 'advanced', status: 'fallback', strategy: '服务端任务表、进度、错误、下载/重试/取消/清理 POST；轮询、抽屉和实时角标由 SPA 承接' },
  { name: 'MicroAppFrame', uiComponent: 'MicroAppFrame.svelte', liteComponent: 'LiteMicroAppFrame.svelte', category: 'advanced', status: 'fallback', strategy: '服务端 iframe、sandbox/allow/referrerpolicy 与新窗口链接；postMessage、主题同步、自动高度和全屏由 SPA 承接' },
  { name: 'OfflineGuard', uiComponent: 'OfflineGuard.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端网络守卫)', note: 'Lite 继续使用 LiteOfflineSyncBanner 渲染离线状态；提交拦截必须由宿主服务端校验' },
  { name: 'useNetworkStatus', uiComponent: 'useNetworkStatus.svelte.ts', category: 'advanced', status: 'spa_only', strategy: '免适配 (浏览器 Network Information 钩子)', note: 'SSR 不读取 navigator；离线快照由服务端或宿主注入' },

  // ─── Enterprise suites added in late-2026-11 release trains ─────────────
  { name: 'KpiCard', uiComponent: 'KpiCard.svelte', liteComponent: 'LiteKpiCard.svelte', category: 'widgets', status: 'fallback', strategy: '服务端静态指标数值、同环比胶囊、SVG 迷你走势与目标进度条；骨架过渡与动态动画由 SPA 承接' },
  { name: 'JsonViewer', uiComponent: 'JsonViewer.svelte', liteComponent: 'LiteJsonViewer.svelte', category: 'advanced', status: 'fallback', strategy: '服务端 JSON 结构化折叠树与格式化代码块；关键词实时搜索高亮由 SPA 承接' },
  { name: 'ResultPage', uiComponent: 'ResultPage.svelte', liteComponent: 'LiteResultPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端 7 大结果与异常状态语义图标、标题及操作按钮组；微光粒子与动态插槽由 SPA 承接' },
  { name: 'WatermarkContainer', uiComponent: 'WatermarkContainer.svelte', liteComponent: 'LiteWatermarkContainer.svelte', category: 'advanced', status: 'fallback', strategy: '服务端 CSS 重复平铺 SVG 水印背景与文本遮罩；DOM 监听防篡改自愈由 SPA 承接' },
  { name: 'ContextMenu', uiComponent: 'ContextMenu.svelte', liteComponent: 'LiteContextMenu.svelte', category: 'advanced', status: 'fallback', strategy: '服务端语义化操作列表与快捷键提示；视口边缘碰撞自适应翻转由 SPA 承接' },
  { name: 'UnsavedChangesGuard', uiComponent: 'UnsavedChangesGuard.svelte', liteComponent: 'LiteUnsavedChangesGuard.svelte', category: 'advanced', status: 'fallback', strategy: '服务端未保存变更状态横幅与确认表单；浏览器 beforeunload 阻拦由 SPA 承接' },
  { name: 'AnnouncementBanner', uiComponent: 'AnnouncementBanner.svelte', liteComponent: 'LiteAnnouncementBanner.svelte', category: 'advanced', status: 'fallback', strategy: '服务端全站广播通知横幅、语义状态色调与倒计时展示；跑马灯多条轮播由 SPA 承接' },
  { name: 'TextDiffViewer', uiComponent: 'TextDiffViewer.svelte', liteComponent: 'LiteTextDiffViewer.svelte', category: 'advanced', status: 'fallback', strategy: '服务端预渲染文本行差异对比、新增/删除行高亮与行号；动态折叠与双栏切换由 SPA 承接' },
  { name: 'AsyncExportModal', uiComponent: 'AsyncExportModal.svelte', liteComponent: 'LiteAsyncExportModal.svelte', category: 'advanced', status: 'fallback', strategy: '服务端异步导出表单、范围选择、格式单选与列复选框提交；动态进度轮询由 SPA 承接' },
  // ─── Enterprise suites added in late-2026-11 wave 2 ────────────────────
  { name: 'StepWizard', uiComponent: 'StepWizard.svelte', liteComponent: 'LiteStepWizard.svelte', category: 'advanced', status: 'fallback', strategy: '服务端分步向导容器与原生链接步骤跳转；动态分支校验与草稿断点续填由 SPA 承接' },
  { name: 'WorkflowStepper', uiComponent: 'WorkflowStepper.svelte', liteComponent: 'LiteWorkflowStepper.svelte', category: 'advanced', status: 'fallback', strategy: '服务端任务时间线节点与状态徽章展示；单步交互重试由 SPA 承接' },
  { name: 'ColumnVisibilityDrawer', uiComponent: 'ColumnVisibilityDrawer.svelte', liteComponent: 'LiteColumnSettings.svelte', category: 'advanced', status: 'fallback', strategy: '原生多选表单与查询参数列过滤；拖拽排序与本地持久化由 SPA 承接' },
  { name: 'ColumnFilterBuilder', uiComponent: 'ColumnFilterBuilder.svelte', liteComponent: 'LiteFilterBuilder.svelte', category: 'advanced', status: 'exact', strategy: '可视化多条件原生筛选表单与 CRUD 运算符解析' },
  { name: 'KeyboardShortcutsModal', uiComponent: 'KeyboardShortcutsModal.svelte', liteComponent: 'LiteKeyboardShortcutsModal.svelte', category: 'advanced', status: 'fallback', strategy: '服务端静态快捷键分类矩阵展示；全局事件监听与实时检索由 SPA 承接' },
  { name: 'DualApprovalGate', uiComponent: 'DualApprovalGate.svelte', liteComponent: 'LiteDualApprovalGate.svelte', category: 'advanced', status: 'fallback', strategy: '服务端双人复核表单与二次口令验证；二维码动态轮询由 SPA 承接' },
  { name: 'useHotkeys', uiComponent: 'useHotkeys.svelte.ts', category: 'advanced', status: 'spa_only', strategy: '免适配 (浏览器热键监听钩子)', note: 'SSR 不读取 window/keyboard 事件' },
  { name: 'SessionTimeoutGuard', uiComponent: 'SessionTimeoutGuard.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (浏览器会话空闲守卫)', note: 'SSR 不处理 DOM 空闲监听与倒计时' },
  { name: 'useSessionTimeout', uiComponent: 'useSessionTimeout.svelte.ts', category: 'advanced', status: 'spa_only', strategy: '免适配 (浏览器会话空闲钩子)', note: 'SSR 不支持 BroadcastChannel' },
  { name: 'TableClipboardManager', uiComponent: 'TableClipboardManager.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端剪贴板与矩阵回写)', note: 'SSR 不读取系统剪贴板' },
  { name: 'useTableClipboard', uiComponent: 'useTableClipboard.svelte.ts', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端剪贴板解析钩子)' },
  { name: 'AudioFeedbackProvider', uiComponent: 'AudioFeedbackProvider.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (Web Audio 业务声效)', note: 'SSR 不支持 AudioContext' },
  { name: 'useAudioAlert', uiComponent: 'useAudioAlert.svelte.ts', category: 'advanced', status: 'spa_only', strategy: '免适配 (Web Audio 声效钩子)' },
  // ─── Enterprise suites wave 4 ──────────────────────────────────────────
  { name: 'FormulaField', uiComponent: 'FormulaField.svelte', liteComponent: 'LiteFormulaField.svelte', category: 'fields', status: 'fallback', strategy: '服务端公式计算结果与标签展示；沙箱动态表达式推算与手动覆盖由 SPA 承接' },
  { name: 'useFormulaEngine', uiComponent: 'useFormulaEngine.svelte.ts', category: 'fields', status: 'spa_only', strategy: '免适配 (客户端公式求值引擎)' },
  { name: 'DataScreenContainer', uiComponent: 'DataScreenContainer.svelte', liteComponent: 'LiteDataScreenContainer.svelte', category: 'layout', status: 'fallback', strategy: '服务端大屏外层容器与暗黑科技布局；全屏 API 与 Scale-to-Fit 自适应缩放由 SPA 承接' },
  { name: 'ThreadedCommentDrawer', uiComponent: 'ThreadedCommentDrawer.svelte', liteComponent: 'LiteThreadedCommentDrawer.svelte', category: 'advanced', status: 'fallback', strategy: '服务端记录批注列表与原生 POST 回复表单；树形盖楼展开、表情反馈与 @联想由 SPA 承接' },
  { name: 'PrintableReportLayout', uiComponent: 'PrintableReportLayout.svelte', liteComponent: 'LitePrintableReportLayout.svelte', category: 'advanced', status: 'fallback', strategy: '服务端 A4 报表排版、单据元数据与签名栏；window.print 打印驱动由 SPA 承接' },
  { name: 'usePrintExport', uiComponent: 'usePrintExport.svelte.ts', category: 'advanced', status: 'spa_only', strategy: '免适配 (浏览器打印与 PDF 导出钩子)' },
  { name: 'ConversionFunnel', uiComponent: 'ConversionFunnel.svelte', liteComponent: 'LiteConversionFunnel.svelte', category: 'widgets', status: 'fallback', strategy: '服务端业务漏斗转化各阶段数值与留存率统计；动态流向动效由 SPA 承接' },
  { name: 'SankeyChart', uiComponent: 'SankeyChart.svelte', liteComponent: 'LiteSankeyChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端节点来源与去向列表权重展示；SVG 贝塞尔流向图由 SPA 承接' },
  { name: 'SchemaVisualModeler', uiComponent: 'SchemaVisualModeler.svelte', liteComponent: 'LiteSchemaVisualModeler.svelte', category: 'advanced', status: 'fallback', strategy: '服务端字段结构表格展示；交互式拖拽增删与 JSON 逆向推导由 SPA 承接' },
  { name: 'MicroAppBridge', uiComponent: 'MicroAppBridge.svelte', liteComponent: 'LiteMicroAppBridge.svelte', category: 'advanced', status: 'fallback', strategy: '服务端微应用基础容器；跨域 postMessage 消息总线由 SPA 承接' },
  { name: 'useMicroAppEvent', uiComponent: 'useMicroAppEvent.svelte.ts', category: 'advanced', status: 'spa_only', strategy: '免适配 (跨域 postMessage 事件总线钩子)' },
  { name: 'RuleExpressionBuilder', uiComponent: 'RuleExpressionBuilder.svelte', liteComponent: 'LiteRuleExpressionBuilder.svelte', category: 'advanced', status: 'fallback', strategy: '服务端规则树与自然语言表达式展示；动态嵌套编排与 AST 编译由 SPA 承接' },
  { name: 'ClusterTopologyGraph', uiComponent: 'ClusterTopologyGraph.svelte', liteComponent: 'LiteClusterTopologyGraph.svelte', category: 'widgets', status: 'fallback', strategy: '服务端三层集群微服务节点矩阵展示；SVG 连线动效与交互下钻由 SPA 承接' },
  { name: 'SnapshotTimelineReplay', uiComponent: 'SnapshotTimelineReplay.svelte', liteComponent: 'LiteSnapshotTimelineReplay.svelte', category: 'advanced', status: 'fallback', strategy: '服务端历史版本快照列表与属性变动对比；时间旅行滑块拖动由 SPA 承接' },
  { name: 'ActionPalette', uiComponent: 'ActionPalette.svelte', liteComponent: 'LiteActionPalette.svelte', category: 'advanced', status: 'fallback', strategy: '服务端操作列表与快捷键提示；全键盘拼音检索与参数内联输入由 SPA 承接' },
  { name: 'I18nLanguagePackEditor', uiComponent: 'I18nLanguagePackEditor.svelte', liteComponent: 'LiteI18nLanguagePackEditor.svelte', category: 'advanced', status: 'fallback', strategy: '服务端多语言词条表格展示；在线热修编辑与增量发布由 SPA 承接' },
  { name: 'useDynamicLocale', uiComponent: 'useDynamicLocale.svelte.ts', category: 'advanced', status: 'spa_only', strategy: '免适配 (动态语言补丁加载钩子)' },

  // ─── Enterprise suites wave 5 (Developer Sandbox & SaaS Billing) ───────
  { name: 'WebhookSimulator', uiComponent: 'WebhookSimulator.svelte', liteComponent: 'LiteWebhookSimulator.svelte', category: 'advanced', status: 'fallback', strategy: '服务端 Webhook 事件模拟面板、端点与只读载荷展示；真实 HTTP 发送与响应交互由 SPA 承接' },
  { name: 'HmacSignatureCalculator', uiComponent: 'HmacSignatureCalculator.svelte', liteComponent: 'LiteHmacSignatureCalculator.svelte', category: 'advanced', status: 'fallback', strategy: '服务端预计算签名、算法标识与签名头展示；Web Crypto 现场验签比对由 SPA 承接' },
  { name: 'ApiPlayground', uiComponent: 'ApiPlayground.svelte', liteComponent: 'LiteApiPlayground.svelte', category: 'advanced', status: 'fallback', strategy: '服务端 cURL 命令生成、URL 探针与预估状态展示；交互式 HTTP 请求发起由 SPA 承接' },
  { name: 'PlanUsageQuotaBar', uiComponent: 'PlanUsageQuotaBar.svelte', liteComponent: 'LitePlanUsageQuotaBar.svelte', category: 'widgets', status: 'fallback', strategy: '服务端多配额用量进度条、重置周期与超额状态提示；升级套餐引导由 SPA 承接' },
  { name: 'TierFeatureComparison', uiComponent: 'TierFeatureComparison.svelte', liteComponent: 'LiteTierFeatureComparison.svelte', category: 'advanced', status: 'fallback', strategy: '服务端 SaaS 多版本套餐权益对比矩阵静态表格；交互式套餐升级选型由 SPA 承接' },
  { name: 'BillingInvoiceDrawer', uiComponent: 'BillingInvoiceDrawer.svelte', liteComponent: 'LiteBillingInvoiceDrawer.svelte', category: 'advanced', status: 'fallback', strategy: '服务端月度对账结算明细、项目清单与电子发票下载链接；抽屉动效与开票申请由 SPA 承接' },

  // ─── Enterprise suites wave 6 (Data Ingestion, Security Audit, SQL & Governance) ───
  { name: 'TreeTransferSelect', uiComponent: 'TreeTransferSelect.svelte', liteComponent: 'LiteTreeSelect.svelte', category: 'advanced', status: 'fallback', strategy: '服务端树形穿梭分配列表降级为原生 TreeSelect 树形多选；双向穿梭动效由 SPA 承接' },
  { name: 'VirtualCardGrid', uiComponent: 'VirtualCardGrid.svelte', liteComponent: 'LiteGrid.svelte', category: 'layout', status: 'fallback', strategy: '服务端卡片网格静态分页布局；窗口虚拟滚动由 SPA 承接' },
  { name: 'ApprovalChainBuilder', uiComponent: 'ApprovalChainBuilder.svelte', liteComponent: 'LiteApprovalChainBuilder.svelte', category: 'advanced', status: 'fallback', strategy: '服务端多级审批节点状态与或签/会签流向展示；拖拽节点重排由 SPA 承接' },
  { name: 'PeriodComparisonCard', uiComponent: 'PeriodComparisonCard.svelte', liteComponent: 'LitePeriodComparisonCard.svelte', category: 'widgets', status: 'fallback', strategy: '服务端指标数值与环比/同比变动幅度胶囊展示；动态图表下钻由 SPA 承接' },
  { name: 'useStorageCache', uiComponent: 'useStorageCache.svelte.ts', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端 KV 缓存适配器钩子)' },
  { name: 'RecordCompareModal', uiComponent: 'RecordCompareModal.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端双实体参数差异比对模态弹窗)' },
  { name: 'SqlConsole', uiComponent: 'SqlConsole.svelte', liteComponent: 'LiteSqlConsole.svelte', category: 'advanced', status: 'fallback', strategy: '服务端只读 SQL 语句与执行结果快照表格展示；交互式执行与自动补全由 SPA 承接' },
  { name: 'EnvVariableEditor', uiComponent: 'EnvVariableEditor.svelte', liteComponent: 'LiteEnvVariableEditor.svelte', category: 'advanced', status: 'fallback', strategy: '服务端环境变量键值与机密掩码展示；敏感凭据解密与在线保存由 SPA 承接' },
  { name: 'FeatureAnnouncementModal', uiComponent: 'FeatureAnnouncementModal.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端产品更新发版公告模态框)' },
  { name: 'MasterSubTableDrawer', uiComponent: 'MasterSubTableDrawer.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端嵌套子表抽屉探针)' },
  { name: 'ScheduledJobManager', uiComponent: 'ScheduledJobManager.svelte', liteComponent: 'LiteScheduledJobManager.svelte', category: 'advanced', status: 'fallback', strategy: '服务端 Cron 计划任务列表、执行周期与状态展示；手动触发与即时修改由 SPA 承接' },
  { name: 'SecureDataExporter', uiComponent: 'SecureDataExporter.svelte', liteComponent: 'LiteSecureDataExporter.svelte', category: 'advanced', status: 'fallback', strategy: '服务端数字隐形防伪指纹、审计信息与下载提示；客户端脱敏二次拦截由 SPA 承接' },
  { name: 'RolePermissionComparator', uiComponent: 'RolePermissionComparator.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端角色权限前后差异比对与高危越权警示)' },
  { name: 'TenantQuotasMatrix', uiComponent: 'TenantQuotasMatrix.svelte', liteComponent: 'LiteTenantQuotasMatrix.svelte', category: 'widgets', status: 'fallback', strategy: '服务端多租户各资源配额水位进度条；配额申请与升级由 SPA 承接' },
  { name: 'TableAggregationFooter', uiComponent: 'TableAggregationFooter.svelte', liteComponent: 'LiteTableAggregationFooter.svelte', category: 'layout', status: 'fallback', strategy: '服务端全表合计与选中小计汇总栏静态排版；多选行动态即时计算由 SPA 承接' },
  { name: 'IncidentWarRoomDrawer', uiComponent: 'IncidentWarRoomDrawer.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端突发高危故障应急协同战情室抽屉)' },
  { name: 'DataImportDropzone', uiComponent: 'DataImportDropzone.svelte', liteComponent: 'LiteDataImportDropzone.svelte', category: 'advanced', status: 'fallback', strategy: '服务端批量文件上传框与标准模板下载；客户端拖拽与大文件分片由 SPA 承接' },
  { name: 'ColumnMappingTable', uiComponent: 'ColumnMappingTable.svelte', liteComponent: 'LiteColumnMappingTable.svelte', category: 'advanced', status: 'fallback', strategy: '服务端源列到目标字段映射关系表格展示；智能自动匹配与类型转换由 SPA 承接' },
  { name: 'ImportPreviewValidator', uiComponent: 'ImportPreviewValidator.svelte', liteComponent: 'LiteImportPreviewValidator.svelte', category: 'advanced', status: 'fallback', strategy: '服务端数据校验统计与错误明细表格展示；客户端只看错误行过滤与单元格修补由 SPA 承接' },

  // ─── Enterprise suites wave 7 (BI Pivot, Geo Distribution, Mask Policy & Diagnostics) ───
  { name: 'PivotMatrix', uiComponent: 'PivotMatrix.svelte', liteComponent: 'LitePivotMatrix.svelte', category: 'widgets', status: 'fallback', strategy: '服务端多维交叉聚合矩阵静态表格；动态拖拽切片与热力色阶由 SPA 承接' },
  { name: 'GeoScatterMap', uiComponent: 'GeoScatterMap.svelte', liteComponent: 'LiteGeoScatterMap.svelte', category: 'widgets', status: 'fallback', strategy: '服务端大区分布散点卡片矩阵与排行榜；SVG 交互下钻由 SPA 承接' },
  { name: 'DataMaskPolicyEngine', uiComponent: 'DataMaskPolicyEngine.svelte', liteComponent: 'LiteDataMaskPolicyEngine.svelte', category: 'advanced', status: 'fallback', strategy: '服务端脱敏策略基线表格与豁免角色列表；实时沙箱算法推演由 SPA 承接' },
  { name: 'MockDataInterceptor', uiComponent: 'MockDataInterceptor.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端网络拦截与离线 Mock 控制台)' },
  { name: 'SystemHealthCheckDashboard', uiComponent: 'SystemHealthCheckDashboard.svelte', liteComponent: 'LiteSystemHealthCheckDashboard.svelte', category: 'advanced', status: 'fallback', strategy: '服务端服务组件健康指标与往返延时静态列表；一键全量巡检轮询由 SPA 承接' },

  // ─── Enterprise suites wave 8 (Admin Copilot & AI Query Explainer) ───────
  { name: 'AdminCopilotWidget', uiComponent: 'AdminCopilotWidget.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端 AI 智能悬浮助手与筛选建议卡片)' },
  { name: 'QueryAiExplainer', uiComponent: 'QueryAiExplainer.svelte', liteComponent: 'LiteQueryAiExplainer.svelte', category: 'advanced', status: 'fallback', strategy: '服务端复杂查询表达式与只读语义口径解释卡片；重新触发解析由 SPA 承接' },

  // ─── Enterprise suites wave 9 (Workflow BPMN, Execution Tracker & Data Scope ABAC) ───
  { name: 'WorkflowGraphDesigner', uiComponent: 'WorkflowGraphDesigner.svelte', liteComponent: 'LiteApprovalChainBuilder.svelte', category: 'advanced', status: 'fallback', strategy: '服务端工作流节点步骤列表与审批人静态展示；交互式拖拽连线与条件编排由 SPA 承接' },
  { name: 'WorkflowExecutionTracker', uiComponent: 'WorkflowExecutionTracker.svelte', liteComponent: 'LiteApprovalChainBuilder.svelte', category: 'advanced', status: 'fallback', strategy: '服务端工作流实例流转历史时间线与耗时展示；动态实时轮询由 SPA 承接' },
  { name: 'DataScopeRuleEditor', uiComponent: 'DataScopeRuleEditor.svelte', liteComponent: 'LiteDataMaskPolicyEngine.svelte', category: 'advanced', status: 'fallback', strategy: '服务端行级数据权限范围与角色策略表格展示；动态条件组嵌套配置由 SPA 承接' },

  // ─── Enterprise suites wave 10 (AntiLeak Watermark, Lineage DAG, Live Logs, Electronic Seal & Capacity Predictor) ───
  { name: 'ScreenAntiLeakGuard', uiComponent: 'ScreenAntiLeakGuard.svelte', liteComponent: 'LiteScreenAntiLeakGuard.svelte', category: 'advanced', status: 'fallback', strategy: '服务端静态平铺防泄密水印背景；客户端 DOM 防篡改自愈由 SPA 承接' },
  { name: 'DataLineageGraph', uiComponent: 'DataLineageGraph.svelte', liteComponent: 'LiteDataLineageGraph.svelte', category: 'advanced', status: 'fallback', strategy: '服务端数据血缘上下游节点列表与转换关系展示；SVG 动态高亮连线由 SPA 承接' },
  { name: 'LiveStreamLogViewer', uiComponent: 'LiveStreamLogViewer.svelte', liteComponent: 'LiteLiveStreamLogViewer.svelte', category: 'advanced', status: 'fallback', strategy: '服务端静态日志行快照与等级色彩展示；客户端长连接实时流式推送与自动吸底由 SPA 承接' },
  { name: 'ElectronicSealStamp', uiComponent: 'ElectronicSealStamp.svelte', liteComponent: 'LiteElectronicSealStamp.svelte', category: 'widgets', status: 'fallback', strategy: '服务端企业防伪电子印章矢量展示与审核标记；动态签署由 SPA 承接' },
  { name: 'SystemCapacityForecastCard', uiComponent: 'SystemCapacityForecastCard.svelte', liteComponent: 'LiteSystemCapacityForecastCard.svelte', category: 'widgets', status: 'fallback', strategy: '服务端资源容量耗尽倒计时与用量进度条展示；客户端趋势线性拟合折线图由 SPA 承接' },

  // ─── Enterprise suites wave 11 (Tenant Switcher, Omnibar Palette & Audit Trail) ───
  { name: 'TenantContextSwitcher', uiComponent: 'TenantContextSwitcher.svelte', liteComponent: 'LiteTenantContextSwitcher.svelte', category: 'layout', status: 'fallback', strategy: '服务端多租户与工作区切换下拉表单；客户端即时切换与持久化由 SPA 承接' },
  { name: 'OmnibarCommandPalette', uiComponent: 'OmnibarCommandPalette.svelte', liteComponent: 'LiteOmnibarCommandPalette.svelte', category: 'advanced', status: 'fallback', strategy: '服务端全局命令与资源检索静态索引列表；客户端 ⌘K 键盘快捷呼出与拼音检索由 SPA 承接' },
  { name: 'AuditTrailInspector', uiComponent: 'AuditTrailInspector.svelte', liteComponent: 'LiteAuditTrailInspector.svelte', category: 'advanced', status: 'fallback', strategy: '服务端操作审计流转记录与字段变更差异静态列表；抽屉交互与实时轮询由 SPA 承接' },

  // ─── Enterprise suites wave 12 (Dashboard Grid Layout, Storage & Chart Annotation) ───
  { name: 'DashboardGridLayout', uiComponent: 'DashboardGridLayout.svelte', liteComponent: 'LiteDashboardGridLayout.svelte', category: 'widgets', status: 'fallback', strategy: '服务端 12 栅格自适应小部件排版；客户端自由拖拽、伸缩与吸附由 SPA 承接' },
  { name: 'DashboardLayoutStorage', uiComponent: 'DashboardLayoutStorage.svelte', liteComponent: 'LiteDashboardLayoutStorage.svelte', category: 'widgets', status: 'fallback', strategy: '服务端大屏排版预设方案卡片与角色列表；客户端另存与 JSON 导入导出由 SPA 承接' },
  { name: 'ChartAnnotationOverlay', uiComponent: 'ChartAnnotationOverlay.svelte', liteComponent: 'LiteChartAnnotationOverlay.svelte', category: 'widgets', status: 'fallback', strategy: '服务端大促/故障/发布大事件时间线列表；客户端图表绝对定位垂直标记线与图钉交互由 SPA 承接' },

  // ─── Enterprise suites wave 13 (ABAC Policy Matrix, Permission Simulator & Workflow Node Inspector) ───
  { name: 'AbacPolicyMatrix', uiComponent: 'AbacPolicyMatrix.svelte', liteComponent: 'LiteAbacPolicyMatrix.svelte', category: 'advanced', status: 'fallback', strategy: '服务端属性权限控制规则表格与状态指示；动态规则编辑与条件联动由 SPA 承接' },
  { name: 'PermissionSimulator', uiComponent: 'PermissionSimulator.svelte', liteComponent: 'LitePermissionSimulator.svelte', category: 'advanced', status: 'fallback', strategy: '服务端模拟用户角色身份与数据范围列表；客户端多维权限推演与上下文切换由 SPA 承接' },
  { name: 'WorkflowNodeInspector', uiComponent: 'WorkflowNodeInspector.svelte', liteComponent: 'LiteWorkflowNodeInspector.svelte', category: 'advanced', status: 'fallback', strategy: '服务端审批节点属性与模式配置静态呈现；客户端滑出抽屉与会签比例由 SPA 承接' },

  // ─── Enterprise suites wave 14 (MicroApp Sandbox, State Bus & Route Sync) ───
  { name: 'MicroAppSandbox', uiComponent: 'MicroAppSandbox.svelte', liteComponent: 'LiteMicroAppSandbox.svelte', category: 'advanced', status: 'fallback', strategy: '服务端子应用占位骨架与安全元数据展示；客户端无损沙箱运行时与崩溃自愈由 SPA 承接' },
  { name: 'MicroAppStateBusIndicator', uiComponent: 'MicroAppStateBusIndicator.svelte', liteComponent: 'LiteMicroAppStateBusIndicator.svelte', category: 'advanced', status: 'fallback', strategy: '服务端跨端状态总线频道与策略说明展示；客户端双向 BroadcastChannel 事件广播由 SPA 承接' },
  { name: 'MicroAppRouteSync', uiComponent: 'MicroAppRouteSync.svelte', liteComponent: 'LiteMicroAppRouteSync.svelte', category: 'advanced', status: 'fallback', strategy: '服务端内部路由与宿主映射静态对照；客户端双向 PopState 路由无感同步由 SPA 承接' },
  { name: 'CheckboxGroup', uiComponent: 'CheckboxGroup.svelte', liteComponent: 'LiteCheckboxGroup.svelte', category: 'fields', status: 'exact', strategy: '原生 <fieldset> + 同名 <input type="checkbox"> 提交多选数组，服务端 getAll 解析；全选快捷逻辑属客户端增强' },
  { name: 'ProCard', uiComponent: 'ProCard.svelte', liteComponent: 'LiteStatsCard.svelte', category: 'layout', status: 'fallback', strategy: '服务端静态卡片容器与指标呈现；折叠、选项卡切换与 24 栅格跨度排版由 SPA 承接' },
  { name: 'ProCardGroup', uiComponent: 'ProCardGroup.svelte', liteComponent: 'LiteMetricGrid.svelte', category: 'layout', status: 'fallback', strategy: '服务端响应式多卡片网格容器与间隙布局；24 栅格流由 SPA 承接' },
  { name: 'PageContainer', uiComponent: 'PageContainer.svelte', liteComponent: 'LiteLayout.svelte', category: 'layout', status: 'fallback', strategy: '服务端页面外壳与面包屑/标题排版；粘性底栏、内置水印与骨架加载由 SPA 承接' },
  { name: 'ProDescriptions', uiComponent: 'ProDescriptions.svelte', liteComponent: 'LiteShow.svelte', category: 'pages', status: 'fallback', strategy: '服务端键值详情定义列表与格式化展示；行内编辑回写由 SPA 承接' },
  { name: 'ProSkeleton', uiComponent: 'ProSkeleton.svelte', liteComponent: 'LiteSkeleton.svelte', category: 'widgets', status: 'exact', strategy: '服务端结构化占位骨架（list/show/form/text）与 aria-busy 加载语义' },
  { name: 'LightFilter', uiComponent: 'LightFilter.svelte', liteComponent: 'LiteSearch.svelte', category: 'advanced', status: 'fallback', strategy: '服务端原生 GET 查询表单；轻量化弹出收起过滤面板由 SPA 承接' },
  { name: 'QueryFilter', uiComponent: 'QueryFilter.svelte', liteComponent: 'LiteFilterBuilder.svelte', category: 'advanced', status: 'fallback', strategy: '服务端原生条件筛选提交表单；多行折叠展开开关与客户端字段联动由 SPA 承接' },
  { name: 'ProFormGroup', uiComponent: 'ProFormGroup.svelte', liteComponent: 'LiteProFormGroup.svelte', category: 'layout', status: 'exact', strategy: '原生 <fieldset> / <legend> 多列分组表单区块' },
  { name: 'ProFormCaptcha', uiComponent: 'ProFormCaptcha.svelte', liteComponent: 'LiteForm.svelte', category: 'fields', status: 'fallback', strategy: '服务端原生验证码文本输入与表单提交，客户端倒计时重发由 SPA 承接' },
  { name: 'BasicProfileTemplate', uiComponent: 'templates/BasicProfileTemplate.svelte', liteComponent: 'pages/LiteShowPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端个人资料与身份摘要展示页' },
  { name: 'AdvancedProfileTemplate', uiComponent: 'templates/AdvancedProfileTemplate.svelte', liteComponent: 'pages/LiteShowPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端多区块个人中心与审批清单页' },
  { name: 'ValueEnumDisplay', uiComponent: 'AutoTableCellDisplay.svelte', liteComponent: 'LiteValueEnumBadge.svelte', category: 'fields', status: 'exact', strategy: '服务端状态圆点徽章与语义文本映射（valueEnum）' },
  { name: 'BulletChart', uiComponent: 'BulletChart.svelte', liteComponent: 'widgets/LiteBulletChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 子弹目标图 + 可访问数据表' },
  { name: 'DualAxesChart', uiComponent: 'DualAxesChart.svelte', liteComponent: 'widgets/LiteDualAxesChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 双轴柱折混合图 + 可访问数据表' },
  { name: 'RadialBarChart', uiComponent: 'RadialBarChart.svelte', liteComponent: 'widgets/LiteRadialBarChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 同心圆环图 + 可访问数据表' },
  { name: 'LiquidChart', uiComponent: 'LiquidChart.svelte', liteComponent: 'widgets/LiteLiquidChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 水波填充进度图' },
  { name: 'BoxPlotChart', uiComponent: 'BoxPlotChart.svelte', liteComponent: 'widgets/LiteBoxPlotChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端五数概括箱线图与可访问数据表；tooltip、异常点筛选与缩放由 SPA 承接' },
  { name: 'BubbleChart', uiComponent: 'BubbleChart.svelte', liteComponent: 'widgets/LiteBubbleChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端气泡散点图与可访问数据表；tooltip、图例切换与缩放由 SPA 承接' },
  { name: 'CalendarHeatmapChart', uiComponent: 'CalendarHeatmapChart.svelte', liteComponent: 'widgets/LiteCalendarHeatmapChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端日历热力格子与可访问数据表；周切换、月份导航与 tooltip 由 SPA 承接' },
  { name: 'CandlestickChart', uiComponent: 'CandlestickChart.svelte', liteComponent: 'widgets/LiteCandlestickChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端 K 线蜡烛图与可访问数据表；十字光标、缩放与区间选择由 SPA 承接' },
  { name: 'ChordChart', uiComponent: 'ChordChart.svelte', liteComponent: 'widgets/LiteChordChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端节点占比与流向关系表；SVG 弦图弧线与悬停高亮由 SPA 承接' },
  { name: 'GraphChart', uiComponent: 'GraphChart.svelte', liteComponent: 'widgets/LiteGraphChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端节点清单与边关系表；力导向布局、拖拽与点击下钻由 SPA 承接' },
  { name: 'HistogramChart', uiComponent: 'HistogramChart.svelte', liteComponent: 'widgets/LiteHistogramChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端分箱计数柱状图与可访问数据表；分箱数交互调整与 tooltip 由 SPA 承接' },
  { name: 'SunburstChart', uiComponent: 'SunburstChart.svelte', liteComponent: 'widgets/LiteSunburstChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端层级占比缩进列表与可访问数据表；环形下钻与悬停高亮由 SPA 承接' },
  { name: 'TreemapChart', uiComponent: 'TreemapChart.svelte', liteComponent: 'widgets/LiteTreemapChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端比例矩形与可访问数据表；矩形下钻、缩放与 tooltip 由 SPA 承接' },
  { name: 'WordCloudChart', uiComponent: 'WordCloudChart.svelte', liteComponent: 'widgets/LiteWordCloudChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端词频字号排布与可访问数据表；碰撞布局动画与 tooltip 由 SPA 承接' },
  { name: 'ChartInteractiveOverlay', uiComponent: 'ChartInteractiveOverlay.svelte', category: 'widgets', status: 'spa_only', strategy: '免适配 (客户端悬停十字准星与平移缩放控制器)', note: 'Lite 通过 SSR 静态 SVG 与可访问数据表呈现图表数据' },
  { name: 'GeoMapChart', uiComponent: 'GeoMapChart.svelte', liteComponent: 'widgets/LiteChartTable.svelte', category: 'widgets', status: 'fallback', strategy: '服务端地区指标数据表降级；矢量地图缩放与区域高亮由 SPA 承接' },
  { name: 'StockChart', uiComponent: 'StockChart.svelte', liteComponent: 'widgets/LiteCandlestickChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端 K 线与成交量表格快照；交互式缩放与 MA 指标线由 SPA 承接' },
  { name: 'TinySparkline', uiComponent: 'TinySparkline.svelte', liteComponent: 'widgets/LiteLineChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端内联迷你趋势图与摘要数值' },
  { name: 'TinyLine', uiComponent: 'TinyLine.svelte', liteComponent: 'widgets/LiteLineChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端内联迷你折线图与摘要数值' },
  { name: 'TinyArea', uiComponent: 'TinyArea.svelte', liteComponent: 'widgets/LiteAreaChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端内联迷你面积图与摘要数值' },
  { name: 'TinyColumn', uiComponent: 'TinyColumn.svelte', liteComponent: 'widgets/LiteBarChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端内联迷你柱状图与摘要数值' },
  { name: 'RingProgress', uiComponent: 'RingProgress.svelte', liteComponent: 'widgets/LiteRadialBarChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 内联 SVG 环形进度条' },
  { name: 'BidirectionalBarChart', uiComponent: 'BidirectionalBarChart.svelte', liteComponent: 'widgets/LiteBarChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端正负对比柱状数据表与对称条形降级' },
  { name: 'ViolinChart', uiComponent: 'ViolinChart.svelte', liteComponent: 'widgets/LiteBoxPlotChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端分位数摘要箱线表格降级；核密度轮廓曲线由 SPA 承接' },
  { name: 'MarimekkoChart', uiComponent: 'MarimekkoChart.svelte', liteComponent: 'widgets/LiteBarChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端二维占比汇总表格降级；等面积嵌块由 SPA 承接' },
  { name: 'DecompositionTreeChart', uiComponent: 'DecompositionTreeChart.svelte', liteComponent: 'widgets/LiteGraphChart.svelte', category: 'widgets', status: 'fallback', strategy: '服务端层级拆解节点表格降级；路径展开交互由 SPA 承接' },
  { name: 'FacetChart', uiComponent: 'FacetChart.svelte', liteComponent: 'widgets/LiteChartTable.svelte', category: 'widgets', status: 'fallback', strategy: '服务端分组分面明细数据表降级；多视图联动画布由 SPA 承接' },

  // ─── Enterprise suites wave 15 (Audit, pricing, SSO, quotas & ops) ─────
  { name: 'AccessRevocationMatrix', uiComponent: 'AccessRevocationMatrix.svelte', liteComponent: 'LiteAccessRevocationMatrix.svelte', category: 'advanced', status: 'fallback', strategy: '服务端离职人员系统授权矩阵表格；批量撤销动作与二次确认由宿主表单承接' },
  { name: 'ApprovalTimeline', uiComponent: 'ApprovalTimeline.svelte', liteComponent: 'LiteApprovalTimeline.svelte', category: 'advanced', status: 'exact', strategy: '服务端有序审批步骤、当前节点与审批人信息；展开动效由宿主样式承接' },
  { name: 'AuditSnapshotCapture', uiComponent: 'AuditSnapshotCapture.svelte', liteComponent: 'LiteAuditSnapshotCapture.svelte', category: 'advanced', status: 'exact', strategy: '服务端审计快照元数据、哈希校验状态与字段 diff 表格' },
  { name: 'CannedResponsePicker', uiComponent: 'CannedResponsePicker.svelte', liteComponent: 'LiteCannedResponsePicker.svelte', category: 'advanced', status: 'fallback', strategy: '服务端话术模板、分类与快捷码表格；选择插入与变量实时替换由 SPA 承接' },
  { name: 'ContentModerationCenter', uiComponent: 'ContentModerationCenter.svelte', liteComponent: 'LiteContentModerationCenter.svelte', category: 'advanced', status: 'fallback', strategy: '服务端审核工单、风险分与状态表格；通过/驳回/打码动作与筛选由 SPA 承接' },
  { name: 'ContractClauseDiffViewer', uiComponent: 'ContractClauseDiffViewer.svelte', liteComponent: 'LiteContractClauseDiffViewer.svelte', category: 'advanced', status: 'fallback', strategy: '服务端条款变更、风险等级与原/修订文本对照表；批注折叠与批量决策由 SPA 承接' },
  { name: 'DataFreshnessIndicator', uiComponent: 'DataFreshnessIndicator.svelte', liteComponent: 'LiteDataFreshnessIndicator.svelte', category: 'advanced', status: 'fallback', strategy: '服务端最后更新时间、状态与轮询间隔快照；实时轮询与立即同步由 SPA 承接' },
  { name: 'DataImportPipeline', uiComponent: 'DataImportPipeline.svelte', liteComponent: 'LiteDataImportPipeline.svelte', category: 'advanced', status: 'fallback', strategy: '服务端目标字段规范与导入预览表格；分步校验、错误修正与提交由 SPA 承接' },
  { name: 'DataRetentionPolicyEditor', uiComponent: 'DataRetentionPolicyEditor.svelte', liteComponent: 'LiteDataRetentionPolicyEditor.svelte', category: 'advanced', status: 'fallback', strategy: '服务端保留策略、资源与执行周期表格；策略编辑与手动归档由 SPA 承接' },
  { name: 'ElectronicSealInspector', uiComponent: 'ElectronicSealInspector.svelte', liteComponent: 'LiteElectronicSealInspector.svelte', category: 'advanced', status: 'fallback', strategy: '服务端印章主体、证书与验签状态摘要；重新验真与报告导出由 SPA 承接' },
  { name: 'ExcelExportButton', uiComponent: 'ExcelExportButton.svelte', liteComponent: 'LiteExcelExportButton.svelte', category: 'advanced', status: 'fallback', strategy: '服务端导出列、文件名、格式与行数摘要；浏览器端生成与下载由 SPA 承接' },
  { name: 'FieldMappingBuilder', uiComponent: 'FieldMappingBuilder.svelte', liteComponent: 'LiteFieldMappingBuilder.svelte', category: 'advanced', status: 'fallback', strategy: '服务端源字段到目标字段的映射规则表格；智能匹配与映射编辑由 SPA 承接' },
  { name: 'HotkeysHelpModal', uiComponent: 'HotkeysHelpModal.svelte', liteComponent: 'LiteHotkeysHelpModal.svelte', category: 'advanced', status: 'exact', strategy: '服务端快捷键分类矩阵与 kbd 键位渲染；全局热键监听由 SPA 承接' },
  { name: 'IpAccessRuleEditor', uiComponent: 'IpAccessRuleEditor.svelte', liteComponent: 'LiteIpAccessRuleEditor.svelte', category: 'advanced', status: 'fallback', strategy: '服务端 IP 规则类型、动作与有效期表格；规则增删与模式切换由 SPA 承接' },
  { name: 'IpWhitelistDrawer', uiComponent: 'IpWhitelistDrawer.svelte', liteComponent: 'LiteIpAccessRuleEditor.svelte', category: 'advanced', status: 'fallback', strategy: '复用服务端 IP 规则表格；抽屉形态与保存动作由宿主页面承接' },
  { name: 'MediaAuthenticityAuditCard', uiComponent: 'MediaAuthenticityAuditCard.svelte', liteComponent: 'LiteMediaAuthenticityAuditCard.svelte', category: 'advanced', status: 'exact', strategy: '服务端 EXIF、GPS、隐形水印与篡改风险摘要展示' },
  { name: 'MediaGallery', uiComponent: 'MediaGallery.svelte', liteComponent: 'LiteMediaGallery.svelte', category: 'advanced', status: 'fallback', strategy: '服务端缩略图与文件链接列表；缩放、旋转、下载与水印交互由 SPA 承接' },
  { name: 'NumberRoll', uiComponent: 'NumberRoll.svelte', liteComponent: 'LiteNumberRoll.svelte', category: 'widgets', status: 'exact', strategy: '服务端数字千分位、小数位与前后缀静态格式化；滚动动画由 SPA 承接' },
  { name: 'OrgTreePicker', uiComponent: 'OrgTreePicker.svelte', liteComponent: 'LiteOrgTreePicker.svelte', category: 'advanced', status: 'fallback', strategy: '服务端部门层级列表与成员表格；搜索、展开与多选回填由 SPA 承接' },
  { name: 'PricingCard', uiComponent: 'PricingCard.svelte', liteComponent: 'LitePricingCard.svelte', category: 'advanced', status: 'exact', strategy: '服务端套餐价格、周期、徽标与权益清单；购买动作由宿主承接' },
  { name: 'PricingTable', uiComponent: 'PricingTable.svelte', liteComponent: 'LitePricingTable.svelte', category: 'advanced', status: 'exact', strategy: '服务端多套餐价格与权益对比表；月/年切换交互由 SPA 承接' },
  { name: 'PrintPreviewModal', uiComponent: 'PrintPreviewModal.svelte', liteComponent: 'LitePrintPreviewModal.svelte', category: 'advanced', status: 'fallback', strategy: '服务端单据头信息与明细表格预览；浏览器打印与弹窗开合由 SPA 承接' },
  { name: 'PrintTemplateDesigner', uiComponent: 'PrintTemplateDesigner.svelte', liteComponent: 'LitePrintTemplateDesigner.svelte', category: 'advanced', status: 'fallback', strategy: '服务端模板名称、纸张与条码/水印配置摘要；拖拽排版与实时预览由 SPA 承接' },
  { name: 'QuotaProgressBar', uiComponent: 'QuotaProgressBar.svelte', liteComponent: 'LiteQuotaProgressBar.svelte', category: 'widgets', status: 'exact', strategy: '服务端用量、总量、百分比与阈值状态进度条，保留原生 progressbar 语义' },
  { name: 'RateLimitPolicyPanel', uiComponent: 'RateLimitPolicyPanel.svelte', liteComponent: 'LiteRateLimitPolicyPanel.svelte', category: 'advanced', status: 'fallback', strategy: '服务端限流 QPS、熔断阈值与降级策略摘要；策略编辑与保存由 SPA 承接' },
  { name: 'RoleSwitcher', uiComponent: 'RoleSwitcher.svelte', liteComponent: 'LiteRoleSwitcher.svelte', category: 'advanced', status: 'fallback', strategy: '服务端角色清单、当前角色与权限摘要；即时切换与持久化由 SPA 承接' },
  { name: 'SensitiveWordAuditor', uiComponent: 'SensitiveWordAuditor.svelte', liteComponent: 'LiteSensitiveWordAuditor.svelte', category: 'advanced', status: 'fallback', strategy: '服务端敏感词、分类与严重级别表格；词库编辑与保存由 SPA 承接' },
  { name: 'ServerStatusGrid', uiComponent: 'ServerStatusGrid.svelte', liteComponent: 'LiteServerStatusGrid.svelte', category: 'advanced', status: 'exact', strategy: '服务端节点健康、延迟与资源占用表格；节点下钻由宿主链接承接' },
  { name: 'ServiceDeskTicketCard', uiComponent: 'ServiceDeskTicketCard.svelte', liteComponent: 'LiteServiceDeskTicketCard.svelte', category: 'advanced', status: 'fallback', strategy: '服务端工单编号、优先级、SLA 与处理人摘要；流转动作由宿主表单承接' },
  { name: 'ShiftScheduler', uiComponent: 'ShiftScheduler.svelte', liteComponent: 'LiteShiftScheduler.svelte', category: 'advanced', status: 'fallback', strategy: '服务端班次定义与排班分配表格；拖拽排班、冲突提示与保存由 SPA 承接' },
  { name: 'SslCertificateMonitorCard', uiComponent: 'SslCertificateMonitorCard.svelte', liteComponent: 'LiteSslCertificateMonitorCard.svelte', category: 'advanced', status: 'fallback', strategy: '服务端证书有效期、剩余天数、算法与链状态摘要；自动续期与重扫由 SPA 承接' },
  { name: 'SsoConnectionStudio', uiComponent: 'SsoConnectionStudio.svelte', liteComponent: 'LiteSsoConnectionStudio.svelte', category: 'advanced', status: 'fallback', strategy: '服务端 SSO 连接协议、状态与域名表格；连接测试与配置保存由 SPA 承接' },
  { name: 'SsoSpMetadataPanel', uiComponent: 'SsoSpMetadataPanel.svelte', liteComponent: 'LiteSsoSpMetadataPanel.svelte', category: 'advanced', status: 'exact', strategy: '服务端 SP Entity ID 与 ACS URL 参数展示；一键复制由 SPA 承接' },
  { name: 'TreeTransfer', uiComponent: 'TreeTransfer.svelte', liteComponent: 'LiteTreeTransfer.svelte', category: 'advanced', status: 'fallback', strategy: '服务端树形节点与选中态表格；双向穿梭、搜索与展开由 SPA 承接' },
  { name: 'UsageCard', uiComponent: 'UsageCard.svelte', liteComponent: 'LiteUsageCard.svelte', category: 'widgets', status: 'exact', strategy: '服务端套餐、续费日期与各项用量百分比表格' },
  { name: 'WidgetContainer', uiComponent: 'WidgetContainer.svelte', liteComponent: 'LiteWidgetContainer.svelte', category: 'layout', status: 'exact', strategy: '服务端小部件外壳、更新时间、加载与错误态；刷新与全屏由 SPA 承接' },
  { name: 'WorkflowProcessCard', uiComponent: 'WorkflowProcessCard.svelte', liteComponent: 'LiteWorkflowProcessCard.svelte', category: 'advanced', status: 'fallback', strategy: '服务端流程编号、发起人、整体状态与步骤表格；流转操作由宿主承接' },

  // ─── Enterprise wave 15 SPA-only surfaces ──────────────────────────────
  { name: 'StepUpAuthModal', uiComponent: 'StepUpAuthModal.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (二次身份验证挑战弹窗)', note: '验证挑战与令牌必须由服务端认证流程签发和校验' },

  // ─── Core primitives wave 16 (layout, typography, toolbars) ────────────
  { name: 'ButtonGroup', uiComponent: 'ButtonGroup.svelte', liteComponent: 'LiteButtonGroup.svelte', category: 'buttons', status: 'exact', strategy: '服务端 role=group 容器与横/纵排列，子按钮由宿主渲染' },
  { name: 'CheckCard', uiComponent: 'CheckCard.svelte', liteComponent: 'LiteCheckCard.svelte', category: 'fields', status: 'exact', strategy: '服务端卡片式勾选项，原生 checkbox 提交与禁用态' },
  { name: 'CheckCardGroup', uiComponent: 'CheckCardGroup.svelte', liteComponent: 'LiteCheckCardGroup.svelte', category: 'fields', status: 'exact', strategy: '服务端 fieldset 分组与同名 checkbox 多选，服务端 getAll 解析' },
  { name: 'Divider', uiComponent: 'Divider.svelte', liteComponent: 'LiteDivider.svelte', category: 'layout', status: 'exact', strategy: '服务端分隔线、可选标题与 role=separator 语义' },
  { name: 'Col', uiComponent: 'Col.svelte', liteComponent: 'LiteCol.svelte', category: 'layout', status: 'exact', strategy: '24 栅格列宽与偏移，服务端百分比宽度' },
  { name: 'Row', uiComponent: 'Row.svelte', liteComponent: 'LiteRow.svelte', category: 'layout', status: 'exact', strategy: '服务端 Flex 行容器、对齐与 gutter 负边距' },
  { name: 'Flex', uiComponent: 'Flex.svelte', liteComponent: 'LiteFlex.svelte', category: 'layout', status: 'exact', strategy: '服务端 Flex 方向、对齐与间距容器' },
  { name: 'FloatButtonGroup', uiComponent: 'FloatButtonGroup.svelte', liteComponent: 'LiteFloatButtonGroup.svelte', category: 'layout', status: 'exact', strategy: '服务端浮动按钮组容器与可访问分组名称' },
  { name: 'LayoutContent', uiComponent: 'LayoutContent.svelte', liteComponent: 'LiteLayoutContent.svelte', category: 'layout', status: 'exact', strategy: '服务端 main 内容区容器' },
  { name: 'LayoutFooter', uiComponent: 'LayoutFooter.svelte', liteComponent: 'LiteLayoutFooter.svelte', category: 'layout', status: 'exact', strategy: '服务端 footer 页脚容器' },
  { name: 'DescriptionList', uiComponent: 'DescriptionList.svelte', liteComponent: 'LiteDescriptionList.svelte', category: 'layout', status: 'exact', strategy: '服务端 dl/dt/dd 键值定义列表与空态' },
  { name: 'SectionHeader', uiComponent: 'SectionHeader.svelte', liteComponent: 'LiteSectionHeader.svelte', category: 'layout', status: 'exact', strategy: '服务端区块标题、说明与标题层级' },
  { name: 'PageSection', uiComponent: 'PageSection.svelte', liteComponent: 'LitePageSection.svelte', category: 'layout', status: 'exact', strategy: '服务端页面区块卡片外壳与标题说明' },
  { name: 'PageToolbar', uiComponent: 'PageToolbar.svelte', liteComponent: 'LitePageToolbar.svelte', category: 'layout', status: 'exact', strategy: '服务端页头工具栏、标题说明与操作区容器' },
  { name: 'StatisticCardGroup', uiComponent: 'StatisticCardGroup.svelte', liteComponent: 'LiteStatisticCardGroup.svelte', category: 'widgets', status: 'exact', strategy: '服务端指标卡分组容器与列数标记' },
  { name: 'Typography', uiComponent: 'Typography.svelte', liteComponent: 'LiteTypography.svelte', category: 'layout', status: 'exact', strategy: '服务端标题/正文/次要文本/省略样式映射' },
  { name: 'Ribbon', uiComponent: 'Ribbon.svelte', liteComponent: 'LiteRibbon.svelte', category: 'layout', status: 'exact', strategy: '服务端角标文本与语义色徽章' },
  { name: 'InputGroup', uiComponent: 'InputGroup.svelte', liteComponent: 'LiteInputGroup.svelte', category: 'fields', status: 'exact', strategy: '服务端输入组容器与可访问分组名称' },
  { name: 'Marquee', uiComponent: 'Marquee.svelte', liteComponent: 'LiteMarquee.svelte', category: 'widgets', status: 'fallback', strategy: '服务端滚动内容列表；动画播放与暂停由 SPA 承接' },
  { name: 'TableToolbar', uiComponent: 'TableToolbar.svelte', liteComponent: 'LiteTableToolbar.svelte', category: 'layout', status: 'exact', strategy: '服务端表格工具栏、标题与已选计数' },
  { name: 'FilterTagBar', uiComponent: 'FilterTagBar.svelte', liteComponent: 'LiteFilterTagBar.svelte', category: 'layout', status: 'exact', strategy: '服务端筛选条件徽章与移除/清空链接' },
  { name: 'TooltipButton', uiComponent: 'TooltipButton.svelte', liteComponent: 'LiteTooltipButton.svelte', category: 'buttons', status: 'exact', strategy: '服务端按钮或链接与 title 提示文本' },
  { name: 'CopyableText', uiComponent: 'CopyableText.svelte', liteComponent: 'LiteCopyableText.svelte', category: 'layout', status: 'fallback', strategy: '服务端只读代码文本与打开链接；剪贴板复制由 SPA 承接' },
  { name: 'DropdownButton', uiComponent: 'DropdownButton.svelte', liteComponent: 'LiteDropdownButton.svelte', category: 'buttons', status: 'fallback', strategy: '服务端操作链接列表；弹层展开与键盘导航由 SPA 承接' },
  { name: 'DirectoryTree', uiComponent: 'DirectoryTree.svelte', liteComponent: 'LiteDirectoryTree.svelte', category: 'advanced', status: 'fallback', strategy: '服务端静态目录层级与链接；展开折叠、重命名与拖拽由 SPA 承接' },

  // ─── Core primitives mapped to existing Lite counterparts ─────────────
  { name: 'EmptyState', uiComponent: 'EmptyState.svelte', liteComponent: 'LiteEmptyState.svelte', category: 'widgets', status: 'exact', strategy: '服务端空态图标/文案与可选操作链接' },
  { name: 'StatusIllustration', uiComponent: 'StatusIllustration.svelte', liteComponent: 'LiteEmptyState.svelte', category: 'widgets', status: 'fallback', strategy: '服务端空态/结果页由 LiteEmptyState 与 LiteResult 渲染文案或静态图片链接' },
  { name: 'CheckableTag', uiComponent: 'CheckableTag.svelte', liteComponent: 'LiteTag.svelte', category: 'widgets', status: 'fallback', strategy: '服务端标签与删除链接；可选中切换由宿主原生表单承接' },
  { name: 'FloatButtonBackTop', uiComponent: 'FloatButtonBackTop.svelte', liteComponent: 'LiteBackTop.svelte', category: 'layout', status: 'exact', strategy: '固定回顶锚点' },
  { name: 'LayoutHeader', uiComponent: 'LayoutHeader.svelte', liteComponent: 'LiteHeader.svelte', category: 'layout', status: 'exact', strategy: '服务端顶栏容器、面包屑与用户菜单' },
  { name: 'LayoutSider', uiComponent: 'LayoutSider.svelte', liteComponent: 'LiteSidebar.svelte', category: 'layout', status: 'exact', strategy: '服务端侧边导航容器与权限裁剪' },
  { name: 'SpaceCompact', uiComponent: 'SpaceCompact.svelte', liteComponent: 'LiteSpace.svelte', category: 'layout', status: 'exact', strategy: '服务端紧凑间距容器' },
  { name: 'GridCell', uiComponent: 'GridCell.svelte', liteComponent: 'LiteGrid.svelte', category: 'layout', status: 'exact', strategy: '服务端网格单元布局' },
  { name: 'StatisticCard', uiComponent: 'StatisticCard.svelte', liteComponent: 'LiteStatsCard.svelte', category: 'widgets', status: 'exact', strategy: '服务端指标卡、趋势与说明文本' },
  { name: 'StatusPill', uiComponent: 'StatusPill.svelte', liteComponent: 'LiteStatusBadge.svelte', category: 'widgets', status: 'exact', strategy: '服务端状态到语义徽章的映射' },
  { name: 'TypographyText', uiComponent: 'TypographyText.svelte', liteComponent: 'LiteTypography.svelte', category: 'layout', status: 'exact', strategy: '复用服务端文本排版映射' },
  { name: 'TypographyParagraph', uiComponent: 'TypographyParagraph.svelte', liteComponent: 'LiteTypography.svelte', category: 'layout', status: 'exact', strategy: '复用服务端段落排版映射' },
  { name: 'TypographyEllipsis', uiComponent: 'TypographyEllipsis.svelte', liteComponent: 'LiteTypography.svelte', category: 'layout', status: 'exact', strategy: '复用服务端单行省略排版' },
  { name: 'Text', uiComponent: 'Text.svelte', liteComponent: 'LiteTypography.svelte', category: 'layout', status: 'exact', strategy: '复用服务端文本排版映射' },
  { name: 'InputSearch', uiComponent: 'InputSearch.svelte', liteComponent: 'LiteSearch.svelte', category: 'fields', status: 'fallback', strategy: '服务端原生 GET 搜索表单；输入联想与即时提交由 SPA 承接' },
  { name: 'ProCardDivider', uiComponent: 'ProCardDivider.svelte', liteComponent: 'LiteDivider.svelte', category: 'layout', status: 'exact', strategy: '复用服务端分隔线与标题' },
  { name: 'ProCardTabPane', uiComponent: 'ProCardTabPane.svelte', liteComponent: 'LiteTabs.svelte', category: 'layout', status: 'exact', strategy: '复用 URL 驱动的服务端选项卡' },
  { name: 'MetricBlock', uiComponent: 'MetricBlock.svelte', liteComponent: 'LiteStatsCard.svelte', category: 'widgets', status: 'exact', strategy: '复用服务端指标卡、趋势与说明' },
  { name: 'ChartContainer', uiComponent: 'content/ChartContainer.svelte', liteComponent: 'LiteWidgetContainer.svelte', category: 'widgets', status: 'exact', strategy: '复用服务端图表外壳、更新时间与加载/错误态' },
  { name: 'ScrollableTable', uiComponent: 'ScrollableTable.svelte', liteComponent: 'LiteTable.svelte', category: 'advanced', status: 'exact', strategy: '服务端可横向滚动原生表格' },
  { name: 'GroupedTable', uiComponent: 'GroupedTable.svelte', liteComponent: 'LiteTable.svelte', category: 'advanced', status: 'fallback', strategy: '服务端原生表格与分组标题行；分组折叠与虚拟滚动由 SPA 承接' },

  // ─── Core primitives wave 16b (mapped to existing Lite counterparts) ──
  { name: 'ActivityTimeline', uiComponent: 'ActivityTimeline.svelte', liteComponent: 'LiteActivityFeed.svelte', category: 'advanced', status: 'fallback', strategy: '服务端动态时间线与评论列表；实时插入与筛选由 SPA 承接' },
  { name: 'AuditSection', uiComponent: 'AuditSection.svelte', liteComponent: 'LiteAuditLog.svelte', category: 'advanced', status: 'fallback', strategy: '服务端审计记录表与字段 diff；搜索、筛选与展开由 SPA 承接' },
  { name: 'StatisticTimer', uiComponent: 'StatisticTimer.svelte', liteComponent: 'LiteStatistic.svelte', category: 'widgets', status: 'exact', strategy: '服务端静态统计值与前后缀；实时计时刷新由 SPA 承接' },
  { name: 'UploadField', uiComponent: 'UploadField.svelte', liteComponent: 'LiteFileUpload.svelte', category: 'fields', status: 'exact', strategy: '原生 file input 与 multipart POST，accept/multiple 透传' },
  { name: 'NotificationDrawer', uiComponent: 'NotificationDrawer.svelte', liteComponent: 'LiteNotificationCenter.svelte', category: 'advanced', status: 'fallback', strategy: '服务端通知列表与已读链接；抽屉开合与实时角标由 SPA 承接' },
  { name: 'ViewModeToggle', uiComponent: 'ViewModeToggle.svelte', liteComponent: 'LiteTabs.svelte', category: 'layout', status: 'exact', strategy: 'URL 驱动的视图切换链接与当前项标记' },
  { name: 'EllipsisText', uiComponent: 'EllipsisText.svelte', liteComponent: 'LiteTypography.svelte', category: 'layout', status: 'exact', strategy: '服务端单行省略排版与 title 提示' },
  { name: 'CopyButton', uiComponent: 'CopyButton.svelte', liteComponent: 'LiteCopyableText.svelte', category: 'buttons', status: 'fallback', strategy: '服务端只读代码文本与打开链接；剪贴板复制由 SPA 承接' },
  { name: 'FullscreenButton', uiComponent: 'FullscreenButton.svelte', liteComponent: 'LiteTooltipButton.svelte', category: 'buttons', status: 'fallback', strategy: '服务端按钮或链接；Fullscreen API 由 SPA 承接' },
  { name: 'KeyboardShortcuts', uiComponent: 'KeyboardShortcuts.svelte', liteComponent: 'LiteHotkeysHelpModal.svelte', category: 'advanced', status: 'exact', strategy: '服务端快捷键矩阵与 kbd 键位；全局监听由 SPA 承接' },
  { name: 'ModalStepsForm', uiComponent: 'ModalStepsForm.svelte', liteComponent: 'LiteStepForm.svelte', category: 'advanced', status: 'fallback', strategy: '服务端分步表单与 POST 步骤；弹窗开合与草稿由 SPA 承接' },
  { name: 'StepsForm', uiComponent: 'StepsForm.svelte', liteComponent: 'LiteStepForm.svelte', category: 'advanced', status: 'fallback', strategy: '服务端分步表单与 POST 步骤；动态校验与草稿由 SPA 承接' },

  // ─── Core form input wave 17 (native input primitives) ────────────────
  { name: 'PasswordInput', uiComponent: 'PasswordInput.svelte', liteComponent: 'LitePasswordInput.svelte', category: 'fields', status: 'exact', strategy: '服务端原生 password input 与错误回显；可见性切换由 SPA 承接' },
  { name: 'MoneyInput', uiComponent: 'MoneyInput.svelte', liteComponent: 'LiteMoneyInput.svelte', category: 'fields', status: 'exact', strategy: '服务端 number input、币种前缀、min/max/step 透传' },
  { name: 'NumberInput', uiComponent: 'NumberInput.svelte', liteComponent: 'LiteNumberInput.svelte', category: 'fields', status: 'exact', strategy: '服务端原生 number input 与 min/max/step 约束' },
  { name: 'NumericInput', uiComponent: 'NumericInput.svelte', liteComponent: 'LiteNumberInput.svelte', category: 'fields', status: 'exact', strategy: '复用服务端原生 number input' },
  { name: 'PercentInput', uiComponent: 'PercentInput.svelte', liteComponent: 'LitePercentInput.svelte', category: 'fields', status: 'exact', strategy: '服务端 0-100 number input 与百分号后缀' },
  { name: 'PhoneInput', uiComponent: 'PhoneInput.svelte', liteComponent: 'LitePhoneInput.svelte', category: 'fields', status: 'exact', strategy: '服务端原生 tel input 与 tel 自动填充提示' },
  { name: 'DigitRangeInput', uiComponent: 'DigitRangeInput.svelte', liteComponent: 'LiteDigitRangeInput.svelte', category: 'fields', status: 'exact', strategy: '服务端双 number input 数值区间与各自 name 提交' },
  { name: 'DigitRangeField', uiComponent: 'DigitRangeField.svelte', liteComponent: 'LiteDigitRangeInput.svelte', category: 'fields', status: 'exact', strategy: '复用服务端双 number input 数值区间' },
  { name: 'DateRangeInput', uiComponent: 'DateRangeInput.svelte', liteComponent: 'LiteDateRangeInput.svelte', category: 'fields', status: 'exact', strategy: '服务端双 date input 区间与 min/max 透传' },
  { name: 'DateTimeInput', uiComponent: 'DateTimeInput.svelte', liteComponent: 'LiteDateTimeInput.svelte', category: 'fields', status: 'exact', strategy: '服务端原生 datetime-local input' },
  { name: 'TimePickerPanel', uiComponent: 'TimePickerPanel.svelte', liteComponent: 'LiteTimeInput.svelte', category: 'fields', status: 'fallback', strategy: '服务端原生 time input；弹层选择面板与 12/24 小时切换由 SPA 承接' },
  { name: 'TimeRangePicker', uiComponent: 'TimeRangePicker.svelte', liteComponent: 'LiteTimeRangePicker.svelte', category: 'fields', status: 'exact', strategy: '服务端双 time input 时间区间与各自 name 提交' },
  { name: 'ComboboxField', uiComponent: 'ComboboxField.svelte', liteComponent: 'LiteComboboxInput.svelte', category: 'fields', status: 'fallback', strategy: '服务端 input + datalist 建议；异步查询、远程分页与键盘弹层由 SPA 承接' },
  { name: 'RichSelect', uiComponent: 'RichSelect.svelte', liteComponent: 'LiteComboboxInput.svelte', category: 'fields', status: 'fallback', strategy: '服务端 input + datalist 建议；富选项渲染与远程加载由 SPA 承接' },
  { name: 'RadioItem', uiComponent: 'RadioItem.svelte', liteComponent: 'LiteRadioItem.svelte', category: 'fields', status: 'exact', strategy: '服务端原生 radio input、名称分组与禁用态' },
  { name: 'ImportDropzone', uiComponent: 'ImportDropzone.svelte', liteComponent: 'LiteImportDropzone.svelte', category: 'fields', status: 'fallback', strategy: '服务端原生 file input、accept/multiple 透传与模板下载；拖拽与大文件分片由 SPA 承接' },
  { name: 'FileList', uiComponent: 'FileList.svelte', liteComponent: 'LiteFileList.svelte', category: 'widgets', status: 'exact', strategy: '服务端文件名、类型、大小、更新时间与下载链接表格' },
  { name: 'FileBrowser', uiComponent: 'FileBrowser.svelte', liteComponent: 'LiteFileList.svelte', category: 'advanced', status: 'fallback', strategy: '服务端文件列表与链接；目录导航、预览与上传交互由 SPA 承接' },

  // ─── Core form inputs mapped to existing Lite counterparts ────────────
  { name: 'ImagePreviewGroup', uiComponent: 'ImagePreviewGroup.svelte', liteComponent: 'LiteImagePreview.svelte', category: 'widgets', status: 'fallback', strategy: '服务端缩略图与下载链接；缩放、旋转与画廊切换由 SPA 承接' },
  { name: 'FilterDropdown', uiComponent: 'FilterDropdown.svelte', liteComponent: 'LiteSearch.svelte', category: 'layout', status: 'fallback', strategy: '服务端原生 GET 查询表单；下拉面板与即时筛选由 SPA 承接' },
  { name: 'UnsavedChangesPrompt', uiComponent: 'UnsavedChangesPrompt.svelte', liteComponent: 'LiteUnsavedChangesGuard.svelte', category: 'advanced', status: 'fallback', strategy: '服务端未保存变更横幅与确认表单；beforeunload 阻拦由 SPA 承接' },
  { name: 'CommandPalette', uiComponent: 'CommandPalette.svelte', liteComponent: 'LiteOmnibarCommandPalette.svelte', category: 'advanced', status: 'fallback', strategy: '服务端命令与资源检索静态索引列表；⌘K 呼出与拼音检索由 SPA 承接' },

  // ─── Table/form composition wave 18 ───────────────────────────────────
  { name: 'DateTimeRangePicker', uiComponent: 'DateTimeRangePicker.svelte', liteComponent: 'LiteDateTimeRangePicker.svelte', category: 'fields', status: 'exact', strategy: '服务端双 datetime-local input 区间与各自 name 提交' },
  { name: 'BatchActionBar', uiComponent: 'BatchActionBar.svelte', liteComponent: 'LiteBatchActionBar.svelte', category: 'advanced', status: 'fallback', strategy: '服务端已选计数与原生 POST 批量动作表单；浮动吸底与动效由 SPA 承接' },
  { name: 'BatchEditModal', uiComponent: 'BatchEditModal.svelte', liteComponent: 'LiteBatchEditModal.svelte', category: 'advanced', status: 'fallback', strategy: '服务端批量字段表单与原生提交；弹窗开合、差异预览与校验由 SPA 承接' },
  { name: 'CursorListFooter', uiComponent: 'CursorListFooter.svelte', liteComponent: 'LiteCursorListFooter.svelte', category: 'advanced', status: 'exact', strategy: '服务端游标分页页码、已加载数量与上一页/下一页链接' },
  { name: 'DataState', uiComponent: 'DataState.svelte', liteComponent: 'LiteDataState.svelte', category: 'advanced', status: 'exact', strategy: '服务端 loading/empty/error/ready 四态与 role=status 语义' },
  { name: 'DataTableShell', uiComponent: 'DataTableShell.svelte', liteComponent: 'LiteDataTableShell.svelte', category: 'advanced', status: 'exact', strategy: '服务端表格外壳、标题、计数、正文与页脚插槽' },
  { name: 'FilterToolbar', uiComponent: 'FilterToolbar.svelte', liteComponent: 'LiteFilterToolbar.svelte', category: 'layout', status: 'exact', strategy: '服务端原生 GET/POST 筛选表单与提交按钮' },
  { name: 'FooterToolbar', uiComponent: 'FooterToolbar.svelte', liteComponent: 'LiteFooterToolbar.svelte', category: 'layout', status: 'exact', strategy: '服务端页脚操作区与字段错误摘要；固定吸底由 SPA 承接' },
  { name: 'FormItem', uiComponent: 'FormItem.svelte', liteComponent: 'LiteFormItem.svelte', category: 'fields', status: 'exact', strategy: '服务端标签、必填标记、帮助文本与错误回显容器' },
  { name: 'Overflow', uiComponent: 'Overflow.svelte', liteComponent: 'LiteOverflow.svelte', category: 'layout', status: 'fallback', strategy: '服务端截断列表与剩余计数徽章；按容器宽度动态溢出计算由 SPA 承接' },
  { name: 'ProFormFieldSet', uiComponent: 'ProFormFieldSet.svelte', liteComponent: 'LiteProFormFieldSet.svelte', category: 'fields', status: 'exact', strategy: '服务端 fieldset/legend 字段分组与水平/垂直排列' },
  { name: 'ProForm', uiComponent: 'pro-form/ProForm.svelte', liteComponent: 'LiteForm.svelte', category: 'fields', status: 'fallback', strategy: '服务端原生 POST 表单容器；响应式栅格、syncToUrl 与只读描述视图由 SPA 承接' },
  { name: 'ProFormFieldShell', uiComponent: 'pro-form/ProFormFieldShell.svelte', liteComponent: 'LiteFormItem.svelte', category: 'fields', status: 'exact', strategy: '服务端表单字段标签、校验错误回显与宽度容器' },
  { name: 'ProFormText', uiComponent: 'pro-form/ProFormText.svelte', liteComponent: 'fields/LiteTextField.svelte', category: 'fields', status: 'exact', strategy: '服务端文本输入框' },
  { name: 'ProFormPassword', uiComponent: 'pro-form/ProFormPassword.svelte', liteComponent: 'LitePasswordInput.svelte', category: 'fields', status: 'exact', strategy: '服务端密码输入框' },
  { name: 'ProFormTextArea', uiComponent: 'pro-form/ProFormTextArea.svelte', liteComponent: 'fields/LiteTextField.svelte', category: 'fields', status: 'fallback', strategy: '服务端文本域与多行文本回退' },
  { name: 'ProFormDigit', uiComponent: 'pro-form/ProFormDigit.svelte', liteComponent: 'fields/LiteNumberField.svelte', category: 'fields', status: 'exact', strategy: '服务端数字输入框' },
  { name: 'ProFormDigitRange', uiComponent: 'pro-form/ProFormDigitRange.svelte', liteComponent: 'LiteDigitRangeInput.svelte', category: 'fields', status: 'exact', strategy: '服务端数字区间双输入框' },
  { name: 'ProFormMoney', uiComponent: 'pro-form/ProFormMoney.svelte', liteComponent: 'fields/LiteCurrencyField.svelte', category: 'fields', status: 'exact', strategy: '服务端金额输入与币种显示' },
  { name: 'ProFormSelect', uiComponent: 'pro-form/ProFormSelect.svelte', liteComponent: 'fields/LiteSelectField.svelte', category: 'fields', status: 'fallback', strategy: '服务端下拉选择器；远程字典检索与标签多选由 SPA 承接' },
  { name: 'ProFormTreeSelect', uiComponent: 'pro-form/ProFormTreeSelect.svelte', liteComponent: 'fields/LiteTreeSelect.svelte', category: 'fields', status: 'fallback', strategy: '服务端扁平/层级缩进树选择；异步树展开由 SPA 承接' },
  { name: 'ProFormCascader', uiComponent: 'pro-form/ProFormCascader.svelte', liteComponent: 'fields/LiteCascader.svelte', category: 'fields', status: 'fallback', strategy: '服务端路径分隔级联下拉；多栏联级面板由 SPA 承接' },
  { name: 'ProFormRadio', uiComponent: 'pro-form/ProFormRadio.svelte', liteComponent: 'fields/LiteSelectField.svelte', category: 'fields', status: 'exact', strategy: '服务端原生互斥选择器（兼容 Radio 枚举值域）' },
  { name: 'ProFormCheckbox', uiComponent: 'pro-form/ProFormCheckbox.svelte', liteComponent: 'LiteCheckboxGroup.svelte', category: 'fields', status: 'exact', strategy: '服务端原生复选框组' },
  { name: 'ProFormSwitch', uiComponent: 'pro-form/ProFormSwitch.svelte', liteComponent: 'fields/LiteBooleanField.svelte', category: 'fields', status: 'exact', strategy: '服务端布尔开关控件' },
  { name: 'ProFormDatePicker', uiComponent: 'pro-form/ProFormDatePicker.svelte', liteComponent: 'fields/LiteDateField.svelte', category: 'fields', status: 'fallback', strategy: '服务端原生日期输入框；周/季/年面板由 SPA 承接' },
  { name: 'ProFormDateTimePicker', uiComponent: 'pro-form/ProFormDateTimePicker.svelte', liteComponent: 'LiteDateTimeInput.svelte', category: 'fields', status: 'exact', strategy: '服务端日期时间输入' },
  { name: 'ProFormDateRangePicker', uiComponent: 'pro-form/ProFormDateRangePicker.svelte', liteComponent: 'fields/LiteDateRangeField.svelte', category: 'fields', status: 'exact', strategy: '服务端起止日期范围输入' },
  { name: 'ProFormTimePicker', uiComponent: 'pro-form/ProFormTimePicker.svelte', liteComponent: 'LiteTimeInput.svelte', category: 'fields', status: 'exact', strategy: '服务端时间输入' },
  { name: 'ProFormUploadButton', uiComponent: 'pro-form/ProFormUploadButton.svelte', liteComponent: 'LiteFileUpload.svelte', category: 'fields', status: 'fallback', strategy: '服务端原生文件上传 input；分片进度与预览列表由 SPA 承接' },
  { name: 'ProFormUploadDragger', uiComponent: 'pro-form/ProFormUploadDragger.svelte', liteComponent: 'LiteFileUpload.svelte', category: 'fields', status: 'fallback', strategy: '服务端原生文件上传；拖拽区与异步队列由 SPA 承接' },
  { name: 'ProFormSlider', uiComponent: 'pro-form/ProFormSlider.svelte', liteComponent: 'fields/LiteNumberField.svelte', category: 'fields', status: 'exact', strategy: '服务端原生 min/max/step 数值输入' },
  { name: 'ProFormRate', uiComponent: 'pro-form/ProFormRate.svelte', liteComponent: 'fields/LiteRatingField.svelte', category: 'fields', status: 'exact', strategy: '服务端评分控件' },
  { name: 'ProFormColorPicker', uiComponent: 'pro-form/ProFormColorPicker.svelte', liteComponent: 'fields/LiteTextField.svelte', category: 'fields', status: 'exact', strategy: '服务端原生颜色选择器' },
  { name: 'ProFormSegmented', uiComponent: 'pro-form/ProFormSegmented.svelte', liteComponent: 'LiteTabs.svelte', category: 'fields', status: 'exact', strategy: '服务端分段控制器' },
  { name: 'ProFormOtp', uiComponent: 'pro-form/ProFormOtp.svelte', liteComponent: 'LiteOtpInput.svelte', category: 'fields', status: 'fallback', strategy: '服务端一次性验证码输入；ProForm 上下文校验由 SPA 承接' },
  { name: 'ProFormTags', uiComponent: 'pro-form/ProFormTags.svelte', liteComponent: 'fields/LiteTagField.svelte', category: 'fields', status: 'fallback', strategy: '服务端标签字段复用原生同名输入；ProForm 上下文与拖拽排序由 SPA 承接' },
  { name: 'ProFormTransfer', uiComponent: 'pro-form/ProFormTransfer.svelte', liteComponent: 'LiteTransfer.svelte', category: 'fields', status: 'fallback', strategy: '服务端双列转移表单；ProForm 上下文与过滤分页由 SPA 承接' },
  { name: 'ProFormDependency', uiComponent: 'pro-form/ProFormDependency.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (ProForm 字段联动容器)', note: 'SSR 不持有动态字段联动；服务端校验独立执行' },
  { name: 'SavedViewsMenu', uiComponent: 'SavedViewsMenu.svelte', liteComponent: 'LiteSavedViewsMenu.svelte', category: 'layout', status: 'exact', strategy: '服务端已保存视图链接、当前项标记与空态' },
  { name: 'SecurityEventTable', uiComponent: 'SecurityEventTable.svelte', liteComponent: 'LiteSecurityEventTable.svelte', category: 'advanced', status: 'exact', strategy: '服务端安全事件时间、级别、操作者、动作与结果表格' },
  { name: 'SplitNavigationRail', uiComponent: 'SplitNavigationRail.svelte', liteComponent: 'LiteSplitNavigationRail.svelte', category: 'layout', status: 'exact', strategy: '服务端分区导航栏、当前分区 aria-current 与徽章' },

  // ─── Composition pieces mapped to existing Lite counterparts ──────────
  { name: 'DataPanel', uiComponent: 'DataPanel.svelte', liteComponent: 'LiteWidgetContainer.svelte', category: 'layout', status: 'exact', strategy: '复用服务端面板外壳、更新时间与加载/错误态' },
  { name: 'EditableTabs', uiComponent: 'EditableTabs.svelte', liteComponent: 'LiteTabs.svelte', category: 'layout', status: 'exact', strategy: '复用 URL 驱动的服务端选项卡' },
  { name: 'FieldRenderer', uiComponent: 'FieldRenderer.svelte', liteComponent: 'LiteShowField.svelte', category: 'fields', status: 'fallback', strategy: '服务端只读字段值渲染；行内编辑与动态控件切换由 SPA 承接' },
  { name: 'Form', uiComponent: 'Form.svelte', liteComponent: 'LiteForm.svelte', category: 'fields', status: 'exact', strategy: '复用服务端原生 POST 表单、字段契约与服务端错误回显' },
  { name: 'ListFooter', uiComponent: 'ListFooter.svelte', liteComponent: 'LitePagination.svelte', category: 'layout', status: 'exact', strategy: '复用 URL 驱动的服务端分页链接' },
  { name: 'OverflowList', uiComponent: 'OverflowList.svelte', liteComponent: 'LiteOverflow.svelte', category: 'layout', status: 'fallback', strategy: '复用服务端截断列表与剩余计数；动态溢出计算由 SPA 承接' },
  { name: 'PagePattern', uiComponent: 'PagePattern.svelte', liteComponent: 'LitePageSection.svelte', category: 'layout', status: 'fallback', strategy: '服务端页面区块外壳、标题与说明；指标/次级区插槽与密度切换由宿主承接' },
  { name: 'QueryBuilder', uiComponent: 'QueryBuilder.svelte', liteComponent: 'LiteFilterBuilder.svelte', category: 'advanced', status: 'fallback', strategy: '服务端多条件筛选表单；嵌套分组编辑与运算符联动由 SPA 承接' },
  { name: 'Splitter', uiComponent: 'Splitter.svelte', liteComponent: 'LiteSplitPaneLayout.svelte', category: 'layout', status: 'fallback', strategy: '服务端双栏弹性分屏；拖拽尺寸与持久化由 SPA 承接' },
  { name: 'SplitterPanel', uiComponent: 'SplitterPanel.svelte', liteComponent: 'LiteSplitPaneLayout.svelte', category: 'layout', status: 'fallback', strategy: '复用服务端双栏分屏布局' },

  // ─── Composition wave 18 SPA-only surfaces ───────────────────────────
  { name: 'DraggableHeader', uiComponent: 'DraggableHeader.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (表头拖拽排序与列宽调整)', note: '排序结果必须由服务端保存并校验' },
  { name: 'FormDependency', uiComponent: 'FormDependency.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (表单字段联动求值与条件显隐)', note: 'SSR 不持有字段依赖图；服务端校验必须独立执行' },
  { name: 'FormProvider', uiComponent: 'FormProvider.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (多表单命名协同与跨表单联动上下文)', note: '包裹多个命名 Form 提供 onFormChange 与 onFormFinish 跨表单编排。' },
  { name: 'Access', uiComponent: 'Access.svelte', category: 'layout', status: 'spa_only', strategy: '免适配 (前端条件权限渲染容器；真实鉴权必须在服务端路由与接口层强制校验)', note: 'SSR 请直接按服务端会话权限裁剪渲染子树' },
  { name: 'VirtualList', uiComponent: 'VirtualList.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (窗口虚拟滚动列表)', note: 'SSR 请使用分页表格或限制数据量' },

  // ─── Final catalog sweep (settings, shell, snapshots) ────────────────
  { name: 'AudioVisualInspector', uiComponent: 'AudioVisualInspector.svelte', liteComponent: 'LiteAudioVisualInspector.svelte', category: 'advanced', status: 'fallback', strategy: '服务端媒体元数据、违规标记时间点与扣分表格；播放、拖拽定位与截图由 SPA 承接' },
  { name: 'EmployeeOffboardingAuditor', uiComponent: 'EmployeeOffboardingAuditor.svelte', liteComponent: 'LiteEmployeeOffboardingAuditor.svelte', category: 'advanced', status: 'fallback', strategy: '服务端离职交接清单、状态与责任人表格；协同勾选与会签由宿主工作流承接' },
  { name: 'ExcelImportWizard', uiComponent: 'ExcelImportWizard.svelte', liteComponent: 'LiteExcelImportWizard.svelte', category: 'advanced', status: 'fallback', strategy: '服务端导入字段规范、模板下载与 multipart 上传表单；浏览器端解析与逐行校验由 SPA 承接' },
  { name: 'FeatureFlagStudio', uiComponent: 'FeatureFlagStudio.svelte', liteComponent: 'LiteFeatureFlagStudio.svelte', category: 'advanced', status: 'fallback', strategy: '服务端开关清单、环境与灰度比例表格；模拟推演与一键熔断由 SPA 承接' },
  { name: 'GatewayRouteEditor', uiComponent: 'GatewayRouteEditor.svelte', liteComponent: 'LiteGatewayRouteEditor.svelte', category: 'advanced', status: 'fallback', strategy: '服务端路由路径、方法、上游与启用状态表格；规则编辑与灰度发布由 SPA 承接' },
  { name: 'I18nStudio', uiComponent: 'I18nStudio.svelte', liteComponent: 'LiteI18nStudio.svelte', category: 'advanced', status: 'fallback', strategy: '服务端词条键名与源/目标语言对照表；在线热修与增量发布由 SPA 承接' },
  { name: 'PivotDrilldownModal', uiComponent: 'PivotDrilldownModal.svelte', liteComponent: 'LitePivotDrilldown.svelte', category: 'advanced', status: 'fallback', strategy: '服务端下钻过滤条件与明细表格；弹窗开合与导出由 SPA 承接' },
  { name: 'RealtimeMonitorView', uiComponent: 'RealtimeMonitorView.svelte', liteComponent: 'LiteRealtimeMonitorView.svelte', category: 'advanced', status: 'fallback', strategy: '服务端监控指标与日志快照；实时流、码率刷新与日志吸底由 SPA 承接' },
  { name: 'TrafficTopologyInspector', uiComponent: 'TrafficTopologyInspector.svelte', liteComponent: 'LiteTrafficTopologyInspector.svelte', category: 'advanced', status: 'fallback', strategy: '服务端节点与边关系表格；SVG 拓扑、交互下钻与高亮由 SPA 承接' },
  { name: 'WorkflowDesigner', uiComponent: 'WorkflowDesigner.svelte', liteComponent: 'LiteWorkflowDesigner.svelte', category: 'advanced', status: 'fallback', strategy: '服务端流程节点有序列表与表格；拖拽编排、连线与条件配置由 SPA 承接' },
  { name: 'ResizableSplitter', uiComponent: 'ResizableSplitter.svelte', liteComponent: 'LiteSplitPaneLayout.svelte', category: 'layout', status: 'fallback', strategy: '服务端双栏弹性分屏；拖拽尺寸、折叠与持久化由 SPA 承接' },
  { name: 'App', uiComponent: 'App.svelte', liteComponent: 'LiteLayout.svelte', category: 'layout', status: 'fallback', strategy: '服务端应用外壳与导航布局；路由切换与客户端运行时由宿主承接' },
  { name: 'AdminApp', uiComponent: 'AdminApp.svelte', liteComponent: 'LiteLayout.svelte', category: 'layout', status: 'fallback', strategy: '服务端管理后台外壳；路由表、懒加载与客户端 Provider 由宿主承接' },
  { name: 'AppShellPage', uiComponent: 'AppShellPage.svelte', liteComponent: 'LiteLayout.svelte', category: 'layout', status: 'fallback', strategy: '服务端应用页壳与导航；侧栏折叠与快捷键由 SPA 承接' },
  { name: 'AuthPageShell', uiComponent: 'AuthPageShell.svelte', liteComponent: 'LiteLayout.svelte', category: 'layout', status: 'fallback', strategy: '服务端认证页外壳与品牌区；表单交互由原生 POST 承接' },
  { name: 'ContentPageShell', uiComponent: 'ContentPageShell.svelte', liteComponent: 'LiteLayout.svelte', category: 'layout', status: 'fallback', strategy: '服务端内容页外壳、面包屑与标题区' },
  { name: 'WorkspaceLayout', uiComponent: 'WorkspaceLayout.svelte', liteComponent: 'LiteLayout.svelte', category: 'layout', status: 'fallback', strategy: '服务端工作区三栏布局；面板拖拽与状态恢复由 SPA 承接' },
  { name: 'WorkspaceSplitPane', uiComponent: 'WorkspaceSplitPane.svelte', liteComponent: 'LiteSplitPaneLayout.svelte', category: 'layout', status: 'fallback', strategy: '服务端工作区分屏布局；尺寸拖拽由 SPA 承接' },
  { name: 'AppFooter', uiComponent: 'AppFooter.svelte', liteComponent: 'LiteLayoutFooter.svelte', category: 'layout', status: 'exact', strategy: '服务端页脚容器与版权信息' },
  { name: 'WorkspaceActionBar', uiComponent: 'WorkspaceActionBar.svelte', liteComponent: 'LitePageToolbar.svelte', category: 'layout', status: 'exact', strategy: '服务端工作区操作栏、标题与按钮容器' },
  { name: 'WorkspaceInspector', uiComponent: 'WorkspaceInspector.svelte', liteComponent: 'LiteDetailDrawer.svelte', category: 'layout', status: 'fallback', strategy: '服务端检查器详情面板；抽屉开合与联动选中由 SPA 承接' },
  { name: 'WorkspaceStageStepper', uiComponent: 'WorkspaceStageStepper.svelte', liteComponent: 'LiteSteps.svelte', category: 'layout', status: 'exact', strategy: '服务端阶段步骤条与当前状态' },
  { name: 'WorkspaceTabBar', uiComponent: 'WorkspaceTabBar.svelte', liteComponent: 'LiteMultiTabKeepAlive.svelte', category: 'layout', status: 'fallback', strategy: '服务端工作区标签栏；标签激活、关闭与缓存由 SPA 承接' },
  { name: 'LayoutTabBar', uiComponent: 'LayoutTabBar.svelte', liteComponent: 'LiteMultiTabKeepAlive.svelte', category: 'layout', status: 'fallback', strategy: '服务端布局标签栏；标签状态与路由缓存由 SPA 承接' },
  { name: 'LayoutKeepAliveViewport', uiComponent: 'LayoutKeepAliveViewport.svelte', liteComponent: 'LiteMultiTabKeepAlive.svelte', category: 'layout', status: 'fallback', strategy: '服务端多标签视图容器；keep-alive 缓存由 SPA 承接' },
  { name: 'Authenticated', uiComponent: 'Authenticated.svelte', liteComponent: 'LiteCanAccess.svelte', category: 'layout', status: 'exact', strategy: '服务端同步认证门控容器' },
  { name: 'RouteAccessGuard', uiComponent: 'RouteAccessGuard.svelte', liteComponent: 'LiteCanAccess.svelte', category: 'layout', status: 'exact', strategy: '服务端路由权限门控与拒绝提示' },
  { name: 'ResourceAccessGuard', uiComponent: 'ResourceAccessGuard.svelte', liteComponent: 'LiteCanAccess.svelte', category: 'layout', status: 'exact', strategy: '服务端资源权限门控与拒绝提示' },
  { name: 'CatchAllNavigate', uiComponent: 'CatchAllNavigate.svelte', liteComponent: 'LiteLink.svelte', category: 'layout', status: 'fallback', strategy: '服务端兜底跳转链接；客户端路由重定向由宿主承接' },
  { name: 'NavigateToResource', uiComponent: 'NavigateToResource.svelte', liteComponent: 'LiteLink.svelte', category: 'layout', status: 'fallback', strategy: '服务端资源跳转链接；客户端导航由宿主承接' },
  { name: 'ConfirmDialogHost', uiComponent: 'ConfirmDialogHost.svelte', liteComponent: 'LiteConfirmDialog.svelte', category: 'advanced', status: 'fallback', strategy: '服务端锚点确认对话框；命令式弹窗队列由 SPA 承接' },
  { name: 'NotificationHost', uiComponent: 'NotificationHost.svelte', liteComponent: 'LiteNotificationCenter.svelte', category: 'advanced', status: 'fallback', strategy: '服务端通知列表与已读链接；命令式弹出队列由 SPA 承接' },
  { name: 'ErrorComponent', uiComponent: 'ErrorComponent.svelte', liteComponent: 'LiteResultPage.svelte', category: 'pages', status: 'exact', strategy: '服务端错误状态页与重试链接' },
  { name: 'ErrorPage', uiComponent: 'ErrorPage.svelte', liteComponent: 'LiteResultPage.svelte', category: 'pages', status: 'exact', strategy: '服务端错误页与返回入口' },
  { name: 'SystemErrorState', uiComponent: 'SystemErrorState.svelte', liteComponent: 'LiteResultPage.svelte', category: 'pages', status: 'exact', strategy: '服务端系统异常状态与操作按钮' },
  { name: 'ConfigErrorScreen', uiComponent: 'ConfigErrorScreen.svelte', liteComponent: 'LiteResultPage.svelte', category: 'pages', status: 'exact', strategy: '服务端配置错误提示与排查说明' },
  { name: 'LockScreen', uiComponent: 'LockScreen.svelte', liteComponent: 'LiteLogin.svelte', category: 'pages', status: 'fallback', strategy: '服务端锁屏提示与重新认证表单；自动锁定计时由 SPA 承接' },
  { name: 'TwoFactorAuthPage', uiComponent: 'TwoFactorAuthPage.svelte', liteComponent: 'LiteTwoFactorStepper.svelte', category: 'pages', status: 'fallback', strategy: '服务端两步验证步骤与验证码表单；扫码轮询由 SPA 承接' },
  { name: 'GlobalShortcuts', uiComponent: 'GlobalShortcuts.svelte', liteComponent: 'LiteHotkeysHelpModal.svelte', category: 'advanced', status: 'exact', strategy: '服务端快捷键矩阵；全局事件监听由 SPA 承接' },
  { name: 'TopProgressBar', uiComponent: 'TopProgressBar.svelte', liteComponent: 'LiteProgress.svelte', category: 'widgets', status: 'exact', strategy: '服务端路由进度条快照' },
  { name: 'ThemedTitle', uiComponent: 'ThemedTitle.svelte', liteComponent: 'LitePageHeader.svelte', category: 'layout', status: 'exact', strategy: '服务端品牌标题与说明区' },
  { name: 'SvadminLogo', uiComponent: 'SvadminLogo.svelte', liteComponent: 'LiteTypography.svelte', category: 'layout', status: 'fallback', strategy: '服务端品牌文字或内联 SVG 由宿主承接' },
  { name: 'Icon', uiComponent: 'Icon.svelte', liteComponent: 'LiteIcon.svelte', category: 'layout', status: 'exact', strategy: '服务端图标容器与可访问名称；图标源由宿主注册' },
  { name: 'AboutSettings', uiComponent: 'AboutSettings.svelte', liteComponent: 'LiteSettingsPanel.svelte', category: 'pages', status: 'fallback', strategy: '服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接' },
  { name: 'ApiSettings', uiComponent: 'ApiSettings.svelte', liteComponent: 'LiteSettingsPanel.svelte', category: 'pages', status: 'fallback', strategy: '服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接' },
  { name: 'AppearanceSettings', uiComponent: 'AppearanceSettings.svelte', liteComponent: 'LiteSettingsPanel.svelte', category: 'pages', status: 'fallback', strategy: '服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接' },
  { name: 'IntegrationsSettings', uiComponent: 'IntegrationsSettings.svelte', liteComponent: 'LiteSettingsPanel.svelte', category: 'pages', status: 'fallback', strategy: '服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接' },
  { name: 'NotificationsSettings', uiComponent: 'NotificationsSettings.svelte', liteComponent: 'LiteSettingsPanel.svelte', category: 'pages', status: 'fallback', strategy: '服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接' },
  { name: 'SecuritySettings', uiComponent: 'SecuritySettings.svelte', liteComponent: 'LiteSettingsPanel.svelte', category: 'pages', status: 'fallback', strategy: '服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接' },
  { name: 'SettingsEnterprisePage', uiComponent: 'SettingsEnterprisePage.svelte', liteComponent: 'LiteSettingsPanel.svelte', category: 'pages', status: 'fallback', strategy: '服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接' },
  { name: 'SettingsPage', uiComponent: 'SettingsPage.svelte', liteComponent: 'LiteSettingsPanel.svelte', category: 'pages', status: 'fallback', strategy: '服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接' },
  { name: 'SettingsPlainPage', uiComponent: 'SettingsPlainPage.svelte', liteComponent: 'LiteSettingsPanel.svelte', category: 'pages', status: 'fallback', strategy: '服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接' },
  { name: 'SettingsSidebarPage', uiComponent: 'SettingsSidebarPage.svelte', liteComponent: 'LiteSettingsPanel.svelte', category: 'pages', status: 'fallback', strategy: '服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接' },
  { name: 'ConfigurationPage', uiComponent: 'ConfigurationPage.svelte', liteComponent: 'LiteSettingsPanel.svelte', category: 'pages', status: 'fallback', strategy: '服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接' },
  { name: 'ThemeSettingsDrawer', uiComponent: 'ThemeSettingsDrawer.svelte', liteComponent: 'LiteSettingsPanel.svelte', category: 'pages', status: 'fallback', strategy: '服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接' },
  { name: 'SettingsFieldRow', uiComponent: 'SettingsFieldRow.svelte', liteComponent: 'LiteFormItem.svelte', category: 'fields', status: 'exact', strategy: '服务端设置字段行、标签与帮助文本' },
  { name: 'SettingsGroup', uiComponent: 'SettingsGroup.svelte', liteComponent: 'LitePageSection.svelte', category: 'layout', status: 'exact', strategy: '服务端设置分组区块与说明' },
  { name: 'ApiKeyList', uiComponent: 'ApiKeyList.svelte', liteComponent: 'LiteSecurityEventTable.svelte', category: 'advanced', status: 'fallback', strategy: '服务端密钥名称、权限与过期时间表格；复制、吊销与新建由 SPA 承接' },
  { name: 'DashboardPage', uiComponent: 'DashboardPage.svelte', liteComponent: 'LiteDashboardGridLayout.svelte', category: 'pages', status: 'fallback', strategy: '服务端 12 栅格仪表盘排版；拖拽与自适应由 SPA 承接' },
  { name: 'CoverageMatrix', uiComponent: 'CoverageMatrix.svelte', liteComponent: 'LiteTable.svelte', category: 'advanced', status: 'fallback', strategy: '服务端覆盖矩阵表格；筛选与导出由宿主承接' },
  { name: 'EvidenceCard', uiComponent: 'EvidenceCard.svelte', liteComponent: 'LiteStatsCard.svelte', category: 'widgets', status: 'exact', strategy: '服务端证据摘要卡与指标' },
  { name: 'FeedbackNotice', uiComponent: 'FeedbackNotice.svelte', liteComponent: 'LiteAlert.svelte', category: 'advanced', status: 'exact', strategy: '服务端反馈通知条与语义状态' },
  { name: 'HighlightText', uiComponent: 'HighlightText.svelte', liteComponent: 'LiteTypography.svelte', category: 'layout', status: 'exact', strategy: '服务端高亮文本排版' },
  { name: 'ProfileCard', uiComponent: 'ProfileCard.svelte', liteComponent: 'LiteShowPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端个人资料卡与身份摘要；编辑入口由宿主承接' },
  { name: 'ProfileVariantSections', uiComponent: 'ProfileVariantSections.svelte', liteComponent: 'LiteShowPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端多区块个人资料页；选项卡切换由 SPA 承接' },
  { name: 'UserProfilePage', uiComponent: 'UserProfilePage.svelte', liteComponent: 'LiteShowPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端用户资料页与安全区块' },
  { name: 'CompanyProfilePage', uiComponent: 'CompanyProfilePage.svelte', liteComponent: 'LiteShowPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端企业资料页与工商信息' },
  { name: 'PublicProfilePage', uiComponent: 'PublicProfilePage.svelte', liteComponent: 'LiteShowPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端公开资料页与身份摘要' },
  { name: 'TeamCard', uiComponent: 'TeamCard.svelte', liteComponent: 'LiteStatsCard.svelte', category: 'widgets', status: 'exact', strategy: '服务端团队摘要卡与成员指标' },
  { name: 'IntegrationCard', uiComponent: 'IntegrationCard.svelte', liteComponent: 'LiteStatsCard.svelte', category: 'widgets', status: 'exact', strategy: '服务端集成摘要卡与状态' },
  { name: 'ProjectCard', uiComponent: 'ProjectCard.svelte', liteComponent: 'LiteStatsCard.svelte', category: 'widgets', status: 'exact', strategy: '服务端项目摘要卡与进度' },
  { name: 'NetworkUserCard', uiComponent: 'NetworkUserCard.svelte', liteComponent: 'LiteStatsCard.svelte', category: 'widgets', status: 'exact', strategy: '服务端用户摘要卡与关系状态' },
  { name: 'MemberList', uiComponent: 'MemberList.svelte', liteComponent: 'LiteListPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端成员列表与分页；批量操作与邀请由宿主承接' },
  { name: 'NetworkTable', uiComponent: 'NetworkTable.svelte', liteComponent: 'LiteListPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端人脉网络列表与分页' },
  { name: 'TeamMembersPage', uiComponent: 'TeamMembersPage.svelte', liteComponent: 'LiteListPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端团队成员列表与角色列' },
  { name: 'TeamCrewTablePage', uiComponent: 'TeamCrewTablePage.svelte', liteComponent: 'LiteListPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端团队排班表与成员信息' },
  { name: 'ImportMembersPage', uiComponent: 'ImportMembersPage.svelte', liteComponent: 'LiteListPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端成员导入预览与结果列表' },
  { name: 'SecurityLogPage', uiComponent: 'SecurityLogPage.svelte', liteComponent: 'LiteListPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端安全日志列表与分页；筛选与导出由 SPA 承接' },
  { name: 'MembersStarterPage', uiComponent: 'MembersStarterPage.svelte', liteComponent: 'LiteResultPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端成员引导页与操作入口' },
  { name: 'GetStartedPage', uiComponent: 'GetStartedPage.svelte', liteComponent: 'LiteResultPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端上手引导页与步骤入口' },
  { name: 'TeamsShowcase', uiComponent: 'TeamsShowcase.svelte', liteComponent: 'LiteResultPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端团队展示页与说明' },
  { name: 'UserCardsNFTPage', uiComponent: 'UserCardsNFTPage.svelte', liteComponent: 'LiteResultPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端用户卡展示页与操作入口' },
  { name: 'ResourceOverview', uiComponent: 'ResourceOverview.svelte', liteComponent: 'LiteResultPage.svelte', category: 'pages', status: 'fallback', strategy: '服务端资源概览与统计入口' },
  { name: 'MediaPlayer', uiComponent: 'MediaPlayer.svelte', liteComponent: 'LiteVideoPlayer.svelte', category: 'widgets', status: 'fallback', strategy: '服务端原生 video/audio controls 与字幕轨；播放器功能由浏览器承接' },
  { name: 'AnimatedCounter', uiComponent: 'AnimatedCounter.svelte', liteComponent: 'LiteStatistic.svelte', category: 'widgets', status: 'exact', strategy: '服务端静态统计值；数字滚动动画由 SPA 承接' },

  { name: 'ProjectsGrid', uiComponent: 'ProjectsGrid.svelte', liteComponent: 'LiteGrid.svelte', category: 'layout', status: 'fallback', strategy: '服务端项目卡片网格与筛选结果；拖拽排序与懒加载由 SPA 承接' },
  // ─── Final catalog sweep SPA-only surfaces ──────────────────────────
  { name: 'CreateInferencer', uiComponent: 'CreateInferencer.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (从数据源生成 ResourceDefinition 的脚手架)', note: '生成器不渲染界面；请使用 CLI 或服务端 schema 生成' },
  { name: 'EditInferencer', uiComponent: 'EditInferencer.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (从数据源生成 ResourceDefinition 的脚手架)', note: '生成器不渲染界面；请使用 CLI 或服务端 schema 生成' },
  { name: 'ListInferencer', uiComponent: 'ListInferencer.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (从数据源生成 ResourceDefinition 的脚手架)', note: '生成器不渲染界面；请使用 CLI 或服务端 schema 生成' },
  { name: 'ShowInferencer', uiComponent: 'ShowInferencer.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (从数据源生成 ResourceDefinition 的脚手架)', note: '生成器不渲染界面；请使用 CLI 或服务端 schema 生成' },
  { name: 'ResourceInferencer', uiComponent: 'ResourceInferencer.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (从数据源生成 ResourceDefinition 的脚手架)', note: '生成器不渲染界面；请使用 CLI 或服务端 schema 生成' },
  { name: 'InferencerPanel', uiComponent: 'InferencerPanel.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (数据源推断面板与实时预览)', note: '推断结果应由服务端生成并审计' },
  { name: 'ConfigProvider', uiComponent: 'ConfigProvider.svelte', category: 'layout', status: 'spa_only', strategy: '免适配 (客户端运行时配置与主题注入器)', note: 'SSR 由宿主在服务端注入配置与样式' },
  { name: 'DevframePanel', uiComponent: 'DevframePanel.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (前端调试悬浮面板)', note: '生产 SSR 不加载开发调试器' },
  { name: 'AdminLockController', uiComponent: 'AdminLockController.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端空闲锁定与倒计时控制器)', note: '锁屏状态必须由服务端会话校验' },
  { name: 'Masonry', uiComponent: 'Masonry.svelte', category: 'layout', status: 'spa_only', strategy: '免适配 (瀑布流测量与重排)', note: 'SSR 请使用固定网格或 LiteGrid' },
  { name: 'ResizableGrid', uiComponent: 'ResizableGrid.svelte', category: 'layout', status: 'spa_only', strategy: '免适配 (可拖拽缩放网格)', note: 'SSR 请使用 LiteGrid 或 LiteDashboardGridLayout' },
  { name: 'DraggableGrid', uiComponent: 'DraggableGrid.svelte', category: 'layout', status: 'spa_only', strategy: '免适配 (可拖拽重排网格)', note: '排序结果必须由服务端保存并校验；SSR 请使用 LiteGrid' },
  { name: 'InfiniteList', uiComponent: 'InfiniteList.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (无限滚动列表)', note: 'SSR 请使用分页表格或 LiteListPage' },

  // ─── SPA Only (No SSR counterpart needed) ───────────────────────────────
  { name: 'ChartTooltip', uiComponent: 'charts/ChartTooltip.svelte', category: 'widgets', status: 'spa_only', strategy: '免适配 (鼠标悬浮提示属客户端交互)', note: 'Lite SSR 图表直接附带无 JS 可访问数据表' },
  { name: 'DevTools', uiComponent: 'DevTools.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (SPA 调试器)', note: '受限环境不需要客户端 DevTools 悬浮球' },
  { name: 'Trigger', uiComponent: 'Trigger.svelte', category: 'layout', status: 'spa_only', strategy: '免适配 (客户端浮动弹层触发器原语)', note: 'Lite 使用原生 <details> 与服务端表单提交' },
  { name: 'ListItem', uiComponent: 'ListItem.svelte', liteComponent: 'LiteItemList.svelte', category: 'widgets', status: 'exact', strategy: '组合式列表项，共享 LiteItemList 语义列表行结构' },
  { name: 'ListItemMeta', uiComponent: 'ListItemMeta.svelte', liteComponent: 'LiteItemList.svelte', category: 'widgets', status: 'exact', strategy: '列表项标题、头像与描述元信息区' },
  { name: 'TableTransfer', uiComponent: 'TableTransfer.svelte', liteComponent: 'LiteTransfer.svelte', category: 'fields', status: 'fallback', strategy: '表格穿梭框复用双列转移表单，表格过滤与排序由客户端承接' },
  { name: 'TableDropdown', uiComponent: 'TableDropdown.svelte', liteComponent: 'LiteRowActions.svelte', category: 'advanced', status: 'fallback', strategy: '服务端行操作列表；溢出菜单弹层、键盘漫游与复制由 SPA 承接' },
  { name: 'FileUploadCropDialog', uiComponent: 'FileUploadCropDialog.svelte', liteComponent: 'LiteImageCropper.svelte', category: 'fields', status: 'spa_only', strategy: '免适配 (Upload 内置图片裁剪弹窗属客户端增强)', note: 'Lite 通过原生裁剪参数表单提交到服务端处理' },

  // ─── R3 Wave Components & Extended Charts ──────────────────────────────
  { name: 'VennChart', uiComponent: 'charts/VennChart.svelte', liteComponent: 'widgets/LitePieChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 使用数据摘要与无 JS 数据表；集合交叠 SVG 视图与交互由 SPA 承接' },
  { name: 'TinyProgress', uiComponent: 'charts/TinyProgress.svelte', liteComponent: 'LiteProgress.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 降级为原生 <progress> 迷你进度条；动态主题颜色与 Tooltip 由 SPA 承接' },
  { name: 'ParallelChart', uiComponent: 'charts/ParallelChart.svelte', liteComponent: 'LiteTable.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 降级为多维指标表格；平行坐标多轴刷选交互由 SPA 承接' },
  { name: 'OrganizationGraph', uiComponent: 'charts/OrganizationGraph.svelte', liteComponent: 'LiteTable.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 降级为组织层级列表；交互式缩放折叠组织图由 SPA 承接' },
  { name: 'ComboChart', uiComponent: 'charts/ComboChart.svelte', liteComponent: 'widgets/LiteBarChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 使用柱线摘要表；双轴柱线组合视图与缩放刷选由 SPA 承接' },
  { name: 'InputPair', uiComponent: 'InputPair.svelte', liteComponent: 'LiteDigitRangeInput.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用成对文本/数字输入框；一体包裹态由 SPA 承接' },
  { name: 'DataTable', uiComponent: 'DataTable.svelte', liteComponent: 'LiteTable.svelte', category: 'pages', status: 'fallback', strategy: 'SSR 使用原生分页表格；客户端排序/筛选与展开行由 SPA 承接' },
  { name: 'CascaderPanel', uiComponent: 'CascaderPanel.svelte', liteComponent: 'fields/LiteCascader.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用原生级联 <select>；多栏联级勾选面板由 SPA 承接' },
  { name: 'MenuItem', uiComponent: 'MenuItem.svelte', liteComponent: 'LiteMenu.svelte', category: 'layout', status: 'fallback', strategy: 'SSR 使用原生菜单链接列表；声明式上下文菜单项由 SPA 承接' },
  { name: 'SubMenu', uiComponent: 'SubMenu.svelte', liteComponent: 'LiteMenu.svelte', category: 'layout', status: 'fallback', strategy: 'SSR 使用原生嵌套菜单列表；声明式折叠子菜单由 SPA 承接' },
  { name: 'MenuItemGroup', uiComponent: 'MenuItemGroup.svelte', liteComponent: 'LiteMenu.svelte', category: 'layout', status: 'fallback', strategy: 'SSR 使用语义分组列表；声明式菜单分组由 SPA 承接' },
  { name: 'CollapseItem', uiComponent: 'CollapseItem.svelte', liteComponent: 'LiteCollapse.svelte', category: 'layout', status: 'fallback', strategy: 'SSR 复用锚点展开的分组面板项；声明式手风琴上下文项由 SPA 承接' },
  { name: 'TimelineItem', uiComponent: 'TimelineItem.svelte', liteComponent: 'LiteAuditLog.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 使用语义有序时间线列表；声明式节点上下文由 SPA 承接' },
  { name: 'AnchorLink', uiComponent: 'AnchorLink.svelte', liteComponent: 'LiteAnchor.svelte', category: 'layout', status: 'fallback', strategy: 'SSR 使用原生页内锚点链接；滚动高亮由 SPA 承接' },
  { name: 'SkeletonImage', uiComponent: 'SkeletonImage.svelte', liteComponent: 'LiteMediaThumbnail.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 直接渲染服务端占位容器；脉冲骨架由 SPA 承接' },
  { name: 'SkeletonNode', uiComponent: 'SkeletonNode.svelte', liteComponent: 'LiteDataState.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 直接渲染服务端占位容器；脉冲节点由 SPA 承接' },
  { name: 'ProFormList', uiComponent: 'pro-form/ProFormList.svelte', liteComponent: 'LiteDynamicFormList.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用动态条目表单行；客户端拷贝与规则联动由 SPA 承接' },
  { name: 'ProFormDateTimeRangePicker', uiComponent: 'pro-form/ProFormDateTimeRangePicker.svelte', liteComponent: 'LiteDateTimeRangePicker.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用起止日期时间输入；双面板联选由 SPA 承接' },
  { name: 'ProFormTimeRangePicker', uiComponent: 'pro-form/ProFormTimeRangePicker.svelte', liteComponent: 'LiteTimeRangePicker.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用起止时间输入；时间滚轮范围联选由 SPA 承接' },
  { name: 'LoginForm', uiComponent: 'LoginForm.svelte', liteComponent: 'LiteLogin.svelte', category: 'pages', status: 'fallback', strategy: 'SSR 使用原生 POST 登录表单；验证码倒计时与多标签切换由 SPA 承接' },
  { name: 'LoginFormPage', uiComponent: 'LoginFormPage.svelte', liteComponent: 'LiteLogin.svelte', category: 'pages', status: 'fallback', strategy: 'SSR 使用居中认证页表单；分栏活动展示卡由 SPA 承接' },
  { name: 'LoginTemplate', uiComponent: 'templates/LoginTemplate.svelte', liteComponent: 'LiteLogin.svelte', category: 'pages', status: 'fallback', strategy: 'SSR 使用原生认证模板页；客户端动态验证码与偏好联动由 SPA 承接' },

  // ─── R4 Wave Components & Charts Adapters ──────────────────────────────
  { name: 'ChartTooltipContent', uiComponent: 'charts/ChartTooltipContent.svelte', category: 'widgets', status: 'spa_only', strategy: '免适配 (鼠标悬浮图表提示内容插槽属客户端交互)', note: 'Lite SSR 图表直接附带无 JS 可访问数据表' },
  { name: 'ChartLegendContent', uiComponent: 'charts/ChartLegendContent.svelte', category: 'widgets', status: 'spa_only', strategy: '免适配 (图表图例交互切换插槽属客户端增强)', note: 'Lite SSR 图表直接附带静态图例与数据表' },
  { name: 'LayerChartContainer', uiComponent: 'charts/layerchart/LayerChartContainer.svelte', category: 'widgets', status: 'spa_only', strategy: '免适配 (可选 LayerChart v2 生态图表容器适配层)' },
  { name: 'LayerChartTooltip', uiComponent: 'charts/layerchart/LayerChartTooltip.svelte', category: 'widgets', status: 'spa_only', strategy: '免适配 (可选 LayerChart v2 悬浮提示适配层)' },
  { name: 'EChart', uiComponent: 'charts/echarts/EChart.svelte', category: 'widgets', status: 'spa_only', strategy: '免适配 (可选 ECharts 客户端渲染引擎适配组件)' },
  { name: 'Modal', uiComponent: 'Modal.svelte', liteComponent: 'LiteModalForm.svelte', category: 'advanced', status: 'fallback', strategy: 'SSR 使用服务端模态表单容器；客户端拖拽、关闭销毁与动画由 SPA 承接' },
  { name: 'WeekPicker', uiComponent: 'WeekPicker.svelte', liteComponent: 'fields/LiteDateField.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用原生日期字段；周选择弹层面板由 SPA 承接' },
  { name: 'MonthPicker', uiComponent: 'MonthPicker.svelte', liteComponent: 'fields/LiteDateField.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用原生日期字段；月选择弹层面板由 SPA 承接' },
  { name: 'QuarterPicker', uiComponent: 'QuarterPicker.svelte', liteComponent: 'fields/LiteDateField.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用原生日期字段；季度选择弹层面板由 SPA 承接' },
  { name: 'YearPicker', uiComponent: 'YearPicker.svelte', liteComponent: 'fields/LiteDateField.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用原生日期字段；年份选择弹层面板由 SPA 承接' },
  { name: 'RangePicker', uiComponent: 'RangePicker.svelte', liteComponent: 'fields/LiteDateRangeField.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用起止日期范围字段；双面板联选与快捷预设由 SPA 承接' },
  { name: 'FormList', uiComponent: 'FormList.svelte', liteComponent: 'LiteDynamicFormList.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用动态子表单行；客户端动态增删与校验联动由 SPA 承接' },
  { name: 'InputPassword', uiComponent: 'InputPassword.svelte', liteComponent: 'LitePasswordInput.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用原生密码输入框；明暗文切换与强度提示由 SPA 承接' },
  { name: 'InputTextArea', uiComponent: 'InputTextArea.svelte', liteComponent: 'LiteFormItem.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用原生多行文本表单项；自适应高度与字数统计由 SPA 承接' },
  { name: 'BetaSchemaForm', uiComponent: 'BetaSchemaForm.svelte', liteComponent: 'LiteJsonSchemaForm.svelte', category: 'pages', status: 'fallback', strategy: 'SSR 使用声明式 JSON Schema 表单；多布局模式与动态列依赖由 SPA 承接' },
  { name: 'ProField', uiComponent: 'ProField.svelte', liteComponent: 'LiteShowField.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用只读字段展示器；读写态切换与远程选项加载由 SPA 承接' },
  { name: 'RegisterResultPage', uiComponent: 'RegisterResultPage.svelte', liteComponent: 'LiteResultPage.svelte', category: 'pages', status: 'fallback', strategy: 'SSR 使用服务端结果页容器；邮箱引导跳转与倒计时由 SPA 承接' },
  { name: 'TagSelect', uiComponent: 'TagSelect.svelte', liteComponent: 'LiteFilterTagBar.svelte', category: 'fields', status: 'fallback', strategy: 'SSR 使用静态筛选标签栏；全选折叠展开与交互多选由 SPA 承接' },
  { name: 'AccountCenterTemplate', uiComponent: 'templates/AccountCenterTemplate.svelte', liteComponent: 'pages/LiteShowPage.svelte', category: 'pages', status: 'fallback', strategy: 'SSR 使用服务端个人详情页；标签增删与多标签页切换由 SPA 承接' },
  { name: 'AppListSwitcher', uiComponent: 'AppListSwitcher.svelte', liteComponent: 'LiteMenu.svelte', category: 'layout', status: 'fallback', strategy: 'SSR 使用静态跨应用导航链接；浮层应用面板由 SPA 承接' },
  { name: 'PictorialBarChart', uiComponent: 'charts/PictorialBarChart.svelte', liteComponent: 'widgets/LiteBarChart.svelte', category: 'widgets', status: 'fallback', strategy: 'SSR 降级为柱状摘要表；象形符号 SVG 重复裁切渲染由 SPA 承接' },
  { name: 'LayerScatterChart', uiComponent: 'charts/layerchart/LayerScatterChart.svelte', category: 'widgets', status: 'spa_only', strategy: '免适配 (可选 LayerChart v2 散点图容器适配层)' },
  { name: 'LayerRadarChart', uiComponent: 'charts/layerchart/LayerRadarChart.svelte', category: 'widgets', status: 'spa_only', strategy: '免适配 (可选 LayerChart v2 雷达图容器适配层)' },
  { name: 'LayerDualAxesChart', uiComponent: 'charts/layerchart/LayerDualAxesChart.svelte', category: 'widgets', status: 'spa_only', strategy: '免适配 (可选 LayerChart v2 双轴图容器适配层)' },
  { name: 'MicroApp', uiComponent: 'MicroApp.svelte', liteComponent: 'LiteMicroAppFrame.svelte', category: 'advanced', status: 'fallback', strategy: 'SSR 降级为微应用宿主框；远程 HTML/ESM 沙箱挂载与生命周期卸载由 SPA 承接' },
  // ─── V6 Wave Components (Unified Chart, OKLCH ThemeStudio, OpenUI base-select & Form Dirty Diff) ───
  { name: 'Chart', uiComponent: 'Chart.svelte', liteComponent: 'widgets/LiteChartTable.svelte', category: 'widgets', status: 'fallback', strategy: '统一多图型分发容器；SSR 降级为可访问数据摘要表，客户端按 type 无损路由至 7 类 SVG 图表组件' },
  { name: 'ThemeStudio', uiComponent: 'ThemeStudio.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端实时 OKLCH 感知调色、WCAG 对比度自愈预览与令牌导出工作台)' },
  { name: 'ThemeDesignLabPanel', uiComponent: 'ThemeDesignLabPanel.svelte', category: 'advanced', status: 'spa_only', strategy: '免适配 (客户端主题设计实验室：五态矩阵、语义令牌导入预览与浏览器主题包导出)' },
  { name: 'NativeCustomizableSelect', uiComponent: 'NativeCustomizableSelect.svelte', liteComponent: 'LiteSelectField.svelte', category: 'fields', status: 'exact', strategy: '原生 <select> + <option>（支持端启用 base-select 富文本槽位，不支持端与 SSR 无损回退标准原生下拉）' },
  { name: 'FormDirtyDiffModal', uiComponent: 'FormDirtyDiffModal.svelte', liteComponent: 'LiteVersionDiffViewer.svelte', category: 'advanced', status: 'fallback', strategy: 'SSR 使用字段变更前后对比表；提交前弹窗开合与单字段即时回滚由 SPA 承接' },
];

export function parityOutputPaths(repositoryRoot = resolve(import.meta.dir, '..')): {
  markdownPath: string;
  jsonPath: string;
} {
  return {
    markdownPath: resolve(repositoryRoot, 'packages/lite/PARITY.md'),
    jsonPath: resolve(repositoryRoot, 'packages/lite/parity.json'),
  };
}

function rate(part: number, total: number): number {
  return total === 0 ? 0 : Number(((part / total) * 100).toFixed(1));
}

/** Map a parity target path (for example `widgets/LiteChartTable.svelte`) to its file name. */
function liteComponentFile(liteComponent: string): string {
  return liteComponent.split('/').at(-1) ?? liteComponent;
}

function listFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = resolve(directory, entry.name);
    return entry.isDirectory() ? listFiles(entryPath) : [entryPath];
  });
}

/** Assertions per imported component a test file must reach to count as behavior proof. */
const ASSERTION_BUDGET_PER_COMPONENT = 2;

/**
 * Scan `*.test.svelte.ts` files and attribute an assertion budget to every Lite
 * component they import. Budget = `expect()` calls in the file divided by the
 * number of Lite components the file imports, so a file that imports twenty
 * components but asserts twice cannot claim twenty verified behaviors.
 */
export function collectBehaviorAssertionBudgets(
  repositoryRoot = resolve(import.meta.dir, '..'),
): Map<string, number> {
  const testFiles = listFiles(resolve(repositoryRoot, 'packages/lite/src')).filter((file) =>
    /\.test\.svelte\.ts$/u.test(file),
  );
  const budgets = new Map<string, number>();
  for (const file of testFiles) {
    const source = readFileSync(file, 'utf8');
    const components = new Set<string>();
    for (const match of source.matchAll(/['"]([^'"]*\b(Lite[A-Za-z0-9]+\.svelte))['"]/gu)) {
      const componentFile = match[2];
      if (componentFile) components.add(componentFile);
    }
    if (components.size === 0) continue;
    const assertions = source.match(/\bexpect\(/gu)?.length ?? 0;
    const budget = Math.floor(assertions / components.size);
    for (const componentFile of components) {
      budgets.set(componentFile, Math.max(budgets.get(componentFile) ?? 0, budget));
    }
  }
  return budgets;
}

/** Components that any behavior test imports, regardless of assertion density. */
export function collectBehaviorTestedComponents(
  repositoryRoot = resolve(import.meta.dir, '..'),
): Set<string> {
  return new Set(collectBehaviorAssertionBudgets(repositoryRoot).keys());
}

export function buildParityReport(): ParityReport {
  const categories: Record<string, ParityCategorySummary> = {};

  for (const item of PARITY_ITEMS) {
    if (!categories[item.category]) {
      categories[item.category] = {
        category: item.category,
        total: 0,
        adapted: 0,
        fallback: 0,
        spaOnly: 0,
        missing: 0,
        percentage: 0,
        exactRate: 0,
        fallbackRate: 0,
        behaviorVerified: 0,
        behaviorAsserted: 0,
      };
    }
    const cat = categories[item.category];
    cat.total += 1;
    if (item.status === 'exact') cat.adapted += 1;
    else if (item.status === 'fallback') cat.fallback += 1;
    else if (item.status === 'spa_only') cat.spaOnly += 1;
    else cat.missing += 1;
  }

  for (const cat of Object.values(categories)) {
    const covered = cat.adapted + cat.fallback + cat.spaOnly;
    cat.percentage = rate(covered, cat.total);
    cat.exactRate = rate(cat.adapted, cat.total);
    cat.fallbackRate = rate(cat.fallback, cat.total);
  }

  const total = PARITY_ITEMS.length;
  const exactCount = PARITY_ITEMS.filter((i) => i.status === 'exact').length;
  const fallbackCount = PARITY_ITEMS.filter((i) => i.status === 'fallback').length;
  const spaOnlyCount = PARITY_ITEMS.filter((i) => i.status === 'spa_only').length;
  const missingCount = PARITY_ITEMS.filter((i) => i.status === 'missing').length;
  const overallCoverage = rate(exactCount + fallbackCount + spaOnlyCount, total);

  const assertionBudgets = collectBehaviorAssertionBudgets();
  const budget = (liteComponent?: string): number =>
    liteComponent ? assertionBudgets.get(liteComponentFile(liteComponent)) ?? 0 : 0;
  const behaviorVerifiedCount = PARITY_ITEMS.filter((item) => budget(item.liteComponent) >= 1).length;
  const behaviorAssertedCount = PARITY_ITEMS.filter(
    (item) => budget(item.liteComponent) >= ASSERTION_BUDGET_PER_COMPONENT,
  ).length;
  for (const item of PARITY_ITEMS) {
    const itemBudget = budget(item.liteComponent);
    if (itemBudget >= 1) categories[item.category].behaviorVerified += 1;
    if (itemBudget >= ASSERTION_BUDGET_PER_COMPONENT) categories[item.category].behaviorAsserted += 1;
  }

  return {
    timestamp: new Date().toISOString(),
    totalComponents: total,
    adaptedCount: exactCount,
    fallbackCount: fallbackCount,
    spaOnlyCount: spaOnlyCount,
    missingCount: missingCount,
    overallCoveragePercentage: overallCoverage,
    exactPercentage: rate(exactCount, total),
    fallbackPercentage: rate(fallbackCount, total),
    behaviorVerifiedCount,
    behaviorVerifiedPercentage: rate(behaviorVerifiedCount, total),
    behaviorAssertedCount,
    behaviorAssertedPercentage: rate(behaviorAssertedCount, total),
    categories,
    items: PARITY_ITEMS,
  };
}

export function generateMarkdownReport(report: ParityReport): string {
  const statusEmoji: Record<ParityStatus, string> = {
    exact: '✅ 1:1 对齐',
    fallback: '⚡ 语义降级',
    spa_only: '🚫 免适配',
    missing: '⏳ 待补齐',
  };

  let md = `# @svadmin/ui ↔ @svadmin/lite 组件对齐矩阵

> 自动生成时间：\`${report.timestamp}\`
> 清单映射覆盖率：**${report.overallCoveragePercentage}%**（${report.adaptedCount + report.fallbackCount + report.spaOnlyCount}/${report.totalComponents} 组件）
> 1:1 对齐率 (Exact)：**${report.exactPercentage}%**（${report.adaptedCount}）· 语义降级率 (Fallback)：**${report.fallbackPercentage}%**（${report.fallbackCount}）
> 行为验证覆盖：**${report.behaviorAssertedPercentage}%**（${report.behaviorAssertedCount}/${report.totalComponents} 映射组件具备断言预算）· 仅被引用：${report.behaviorVerifiedCount - report.behaviorAssertedCount}
>
> 映射覆盖率包含语义降级与免适配，不能单独作为发布口径。推进目标看后两项：1:1 对齐率与行为断言覆盖。
> 行为断言覆盖按"测试文件断言数 ÷ 该文件引入的 Lite 组件数 ≥ ${ASSERTION_BUDGET_PER_COMPONENT}"估算，是文件级预算，不等价于逐组件深度验收。

## 进度总览

| 模块分类 | 组件总数 | 1:1 对齐 (Exact) | 语义降级 (Fallback) | 免适配 (SPA Only) | 待补齐 (Missing) | 1:1 对齐率 | 行为断言 | 仅引用 |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
`;

  for (const [name, cat] of Object.entries(report.categories)) {
    md += `| **${name}** | ${cat.total} | ${cat.adapted} | ${cat.fallback} | ${cat.spaOnly} | ${cat.missing} | **${cat.exactRate}%** | ${cat.behaviorAsserted}/${cat.total} | ${cat.behaviorVerified - cat.behaviorAsserted} |\n`;
  }

  md += `\n> 样式钩子（\`class\`）覆盖是独立指标，见 [CLASS-HOOKS.md](./CLASS-HOOKS.md)，不影响本表状态。\n`;
  md += `\n---\n\n## 判定标准\n\n`;
  for (const rule of CLASSIFICATION_CRITERIA_SUMMARY) {
    md += `- ${rule}\n`;
  }
  md += `\n---\n\n## 详细对齐清单\n\n`;

  const categoryNames = Object.keys(report.categories);
  for (const catName of categoryNames) {
    md += `### ${catName.toUpperCase()}\n\n`;
    md += `| UI 组件 (SPA) | Lite 对应组件 (SSR) | 对齐状态 | 降级策略 / 承接方案 |\n`;
    md += `|---|---|:---:|---|\n`;

    const items = report.items.filter((i) => i.category === catName);
    for (const item of items) {
      const liteComp = item.liteComponent ? `\`${item.liteComponent}\`` : '—';
      md += `| \`${item.name}\` | ${liteComp} | ${statusEmoji[item.status]} | ${item.strategy} |\n`;
    }
    md += '\n';
  }

  return md;
}

export function printCliDashboard(report: ParityReport): void {
  console.info('\n===============================================================');
  console.info('       @svadmin/ui ↔ @svadmin/lite 组件对齐进度看板');
  console.info('===============================================================');

  for (const [name, cat] of Object.entries(report.categories)) {
    const barWidth = 14;
    const filled = Math.round((cat.percentage / 100) * barWidth);
    const bar = '█'.repeat(filled) + '░'.repeat(Math.max(0, barWidth - filled));
    const padName = `[${name}]`.padEnd(14, ' ');
    const countStr = `${cat.adapted + cat.fallback + cat.spaOnly}/${cat.total}`.padStart(6, ' ');
    console.info(`  ${padName} ${countStr} (${cat.percentage.toFixed(1).padStart(5, ' ')}%)  [${bar}]`);
  }

  console.info('---------------------------------------------------------------');
  console.info(`  清单映射覆盖率: ${report.overallCoveragePercentage}% (${report.adaptedCount + report.fallbackCount + report.spaOnlyCount}/${report.totalComponents})`);
  console.info(`  - 1:1 对齐: ${report.adaptedCount} (${report.exactPercentage}%)`);
  console.info(`  - 语义降级: ${report.fallbackCount} (${report.fallbackPercentage}%)`);
  console.info(`  - 免适配(SPA): ${report.spaOnlyCount}`);
  console.info(`  - 待补齐: ${report.missingCount}`);
  console.info(`  行为断言覆盖: ${report.behaviorAssertedCount}/${report.totalComponents} (${report.behaviorAssertedPercentage}%)`);
  console.info(`  仅被测试引用: ${report.behaviorVerifiedCount - report.behaviorAssertedCount} (无足够断言预算)`);
  console.info('===============================================================\n');
}

/**
 * Detect artifacts that no longer match the generator output. Timestamps are
 * normalized away so a stale matrix is reported for content reasons only.
 */
export function parityArtifactDrift(
  repositoryRoot = resolve(import.meta.dir, '..'),
): string[] {
  const report = buildParityReport();
  const { markdownPath, jsonPath } = parityOutputPaths(repositoryRoot);
  const drift: string[] = [];

  const stripMarkdownTimestamp = (value: string): string =>
    value.replace(/^> .*自动生成时间[^\n]*$/mu, '> <timestamp>').trimEnd();
  const stripJsonTimestamp = (value: string): string => {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    delete parsed['timestamp'];
    return JSON.stringify(parsed);
  };

  const expectedMarkdown = stripMarkdownTimestamp(generateMarkdownReport(report));
  const expectedJson = stripJsonTimestamp(JSON.stringify(report));
  const expected: Array<[string, string, (value: string) => string]> = [
    [markdownPath, expectedMarkdown, stripMarkdownTimestamp],
    [jsonPath, expectedJson, stripJsonTimestamp],
  ];

  for (const [path, expectedValue, normalize] of expected) {
    if (!existsSync(path)) {
      drift.push(`${path} (missing)`);
      continue;
    }
    let current: string;
    try {
      current = normalize(readFileSync(path, 'utf8'));
    } catch {
      drift.push(`${path} (unparsable)`);
      continue;
    }
    if (current !== expectedValue) drift.push(`${path} (out of date)`);
  }
  return drift;
}

/**
 * Reference surfaces that intentionally stay outside the parity matrix.
 *
 * The audit treats every public `.svelte` export from `@svadmin/ui`,
 * `@svadmin/ui-enterprise` and `@svadmin/charts` as a reference component. A new
 * export must either gain a mapping or be added here with a reason, so the matrix
 * cannot silently fall behind the shipped catalog again.
 */
export const PARITY_REFERENCE_EXCLUSIONS: ReadonlyArray<{ pattern: RegExp; reason: string }> = [];

/** Public reference component files exported from the three UI packages. */
export function collectPublicReferenceComponents(
  repositoryRoot = resolve(import.meta.dir, '..'),
): string[] {
  const files = new Set<string>();
  for (const entry of [
    'packages/ui/src/index.ts',
    'packages/ui/src/v6-exports.ts',
    'packages/ui-enterprise/src/index.ts',
    'packages/charts/src/index.ts',
  ]) {
    const path = resolve(repositoryRoot, entry);
    if (!existsSync(path)) continue;
    const baseDirectory = resolve(path, '..');
    for (const match of readFileSync(path, 'utf8').matchAll(/from\s*['"]([^'"]+\.svelte)['"]/gu)) {
      const specifier = match[1];
      if (!specifier) continue;
      // Only real `.svelte` files are render surfaces; `.svelte.ts` modules are not.
      if (!existsSync(resolve(baseDirectory, specifier))) continue;
      files.add(specifier.split('/').at(-1) as string);
    }
  }
  return [...files].sort();
}

/**
 * Public reference components that are neither mapped nor documented as an
 * exclusion. The guard fails CI when a shipped component silently escapes the
 * matrix again.
 */
export function referenceCatalogDrift(
  repositoryRoot = resolve(import.meta.dir, '..'),
): string[] {
  const report = buildParityReport();
  const mapped = new Set<string>();
  for (const item of report.items) {
    if (item.uiComponent) mapped.add(item.uiComponent.split('/').at(-1) ?? item.uiComponent);
    mapped.add(`${item.name}.svelte`);
  }
  const drift: string[] = [];
  for (const file of collectPublicReferenceComponents(repositoryRoot)) {
    if (mapped.has(file)) continue;
    const name = file.replace(/\.svelte$/u, '');
    if (PARITY_REFERENCE_EXCLUSIONS.some((entry) => entry.pattern.test(name))) continue;
    drift.push(file);
  }
  return drift;
}

// ─── Styling hook audit (separate metric, never a status) ────────────────────

/**
 * A component exposes a caller styling hook when it declares `class?: string` or
 * destructures `class: className`. Both shapes are used across `@svadmin/ui` and
 * `@svadmin/lite`, so the audit must not prefer one.
 */
const CLASS_PROP = /class\??\s*:\s*string|class\s*:\s*[A-Za-z_$][\w$]*/u;

export interface ClassHookMiss {
  name: string;
  category: ParityCategory;
  liteComponent: string;
}

export interface ClassHookAudit {
  /** `exact` entries whose reference and Lite components both resolve to files. */
  reviewedCount: number;
  /**
   * Entries the audit could not resolve to exactly one component file (missing or
   * duplicate basename). Reported instead of silently picking one, because
   * `LiteModalForm` and friends exist both at the root and under a category dir.
   */
  unresolved: Array<{ name: string; liteComponent: string; reason: string }>;
  /** Reviewed entries whose reference exposes a `class` hook. */
  referenceHookCount: number;
  /** Of those, entries where Lite also accepts `class`. */
  preservedCount: number;
  coveragePercentage: number;
  missing: ClassHookMiss[];
  timestamp: string;
}

/** Index every component file by basename, keeping duplicates visible. */
function componentIndex(directory: string): Map<string, string[]> {
  const index = new Map<string, string[]>();
  for (const file of listFiles(directory)) {
    const name = file.split('/').at(-1) ?? file;
    const paths = index.get(name) ?? [];
    paths.push(file);
    index.set(name, paths);
  }
  return index;
}

/** Resolve one mapped component path, preferring its exact relative path. */
function resolveComponent(
  directory: string,
  mappedPath: string,
  index: Map<string, string[]>,
): { path?: string; reason?: string } {
  const direct = resolve(directory, mappedPath);
  if (existsSync(direct)) return { path: direct };
  const candidates = index.get(liteComponentFile(mappedPath)) ?? [];
  if (candidates.length === 1) return { path: candidates[0] };
  if (candidates.length === 0) return { reason: 'not found' };
  return { reason: `ambiguous (${candidates.length} files share the basename)` };
}

/**
 * Compare the styling-hook surface of every `exact` entry.
 *
 * A missing `class` hook is styling debt, not a capability regression: Lite ships
 * its own stylesheet and hosts can wrap the component. It is reported on its own
 * artifact so the parity ratio cannot be nudged by adding trivial pass-throughs,
 * and so the debt does not silently disappear either.
 */
export function buildClassHookAudit(
  repositoryRoot = resolve(import.meta.dir, '..'),
): ClassHookAudit {
  const liteDirectory = resolve(repositoryRoot, 'packages/lite/src/components');
  const uiDirectory = resolve(repositoryRoot, 'packages/ui/src/components');
  const enterpriseDirectory = resolve(repositoryRoot, 'packages/ui-enterprise/src/components');
  const chartsDirectory = resolve(repositoryRoot, 'packages/charts/src/components');
  const liteIndex = componentIndex(liteDirectory);
  const uiIndex = new Map<string, string[]>();
  for (const dir of [uiDirectory, enterpriseDirectory, chartsDirectory]) {
    if (!existsSync(dir)) continue;
    for (const [basenameKey, paths] of componentIndex(dir)) {
      const merged = uiIndex.get(basenameKey) ?? [];
      merged.push(...paths);
      uiIndex.set(basenameKey, merged);
    }
  }

  let reviewedCount = 0;
  let referenceHookCount = 0;
  let preservedCount = 0;
  const missing: ClassHookMiss[] = [];
  const unresolved: ClassHookAudit['unresolved'] = [];

  for (const item of PARITY_ITEMS) {
    if (item.status !== 'exact') continue;
    const liteResolution = resolveComponent(liteDirectory, item.liteComponent, liteIndex);
    const uiResolution = resolveComponent(uiDirectory, item.uiComponent, uiIndex);
    if (!liteResolution.path || !uiResolution.path) {
      const reason = liteResolution.reason ?? uiResolution.reason ?? 'not found';
      unresolved.push({ name: item.name, liteComponent: item.liteComponent, reason });
      continue;
    }
    const litePath = liteResolution.path;
    const uiPath = uiResolution.path;
    reviewedCount += 1;
    const referenceExposesHook = CLASS_PROP.test(readFileSync(uiPath, 'utf8'));
    if (!referenceExposesHook) continue;
    referenceHookCount += 1;
    if (CLASS_PROP.test(readFileSync(litePath, 'utf8'))) {
      preservedCount += 1;
      continue;
    }
    missing.push({
      name: item.name,
      category: item.category,
      liteComponent: liteComponentFile(item.liteComponent),
    });
  }

  missing.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

  unresolved.sort((a, b) => a.name.localeCompare(b.name));

  return {
    reviewedCount,
    unresolved,
    referenceHookCount,
    preservedCount,
    coveragePercentage: rate(preservedCount, referenceHookCount),
    missing,
    timestamp: new Date().toISOString(),
  };
}

export function classHookOutputPaths(repositoryRoot = resolve(import.meta.dir, '..')): {
  markdownPath: string;
  jsonPath: string;
} {
  return {
    markdownPath: resolve(repositoryRoot, 'packages/lite/CLASS-HOOKS.md'),
    jsonPath: resolve(repositoryRoot, 'packages/lite/class-hooks.json'),
  };
}

export function generateClassHookMarkdown(audit: ClassHookAudit): string {
  const rows = audit.missing.map(
    (item) => `| \`${item.name}\` | ${item.category} | \`${item.liteComponent}\` |`,
  );
  const unresolvedRows = audit.unresolved.length
    ? audit.unresolved.map(
        (item) => `| \`${item.name}\` | \`${item.liteComponent}\` | ${item.reason} |`,
      )
    : ['| — | — | 全部可唯一定位 |'];
  return `# Lite styling hook coverage (\`class\`)

> 自动生成时间: ${audit.timestamp}
> 重新生成: \`bun scripts/check-parity.ts --write\`

## 这是什么指标

参考组件若声明了 \`class\` 属性，调用方就多一个样式入口。Lite 是否也接受
\`class\`，属于**样式钩子覆盖**，与 \`exact\` / \`fallback\` 的能力判定相互独立：

- Lite 自带 \`lite.css\` 基线，宿主也可以用外层容器收口样式；
- 因此缺少 \`class\` 不计为能力缺口，也不改变任何条目的 status；
- 但把它显式统计出来，避免"补一个 class 就把数字抬高"或者"债务悄无声息消失"。

## 现状

- 参与统计的 \`exact\` 条目: **${audit.reviewedCount}**
- 无法唯一定位（需人工确认）: **${audit.unresolved.length}**
- 参考组件暴露 \`class\` 的条目: **${audit.referenceHookCount}**
- Lite 同时接受 \`class\` 的条目: **${audit.preservedCount}**（**${audit.coveragePercentage}%**）
- 仍缺样式钩子的条目: **${audit.missing.length}**

## 待补齐清单

| 组件 | 分类 | Lite 实现 |
| --- | --- | --- |
${rows.join('\n')}

## 未能唯一定位

同名文件同时存在于根目录与分类目录（例如 \`LiteModalForm\`），审计不会猜一个文件，
而是列在这里等待人工确认映射路径：

| 组件 | 映射路径 | 原因 |
| --- | --- | --- |
${unresolvedRows.join('\n')}
`;
}

/** Drift check for the styling hook artifacts, mirroring the parity artifacts. */
export function classHookArtifactDrift(
  repositoryRoot = resolve(import.meta.dir, '..'),
): string[] {
  const { markdownPath, jsonPath } = classHookOutputPaths(repositoryRoot);
  const audit = buildClassHookAudit(repositoryRoot);
  const drift: string[] = [];

  const stripMarkdownTimestamp = (value: string): string =>
    value.replace(/^> .*自动生成时间[^\n]*$/mu, '> <timestamp>').trimEnd();
  const stripJsonTimestamp = (value: string): string => {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    delete parsed['timestamp'];
    return JSON.stringify(parsed);
  };

  const expected: Array<[string, string, (value: string) => string]> = [
    [markdownPath, stripMarkdownTimestamp(generateClassHookMarkdown(audit)), stripMarkdownTimestamp],
    [jsonPath, stripJsonTimestamp(JSON.stringify(audit)), stripJsonTimestamp],
  ];

  for (const [path, expectedValue, normalize] of expected) {
    if (!existsSync(path)) {
      drift.push(`${path} (missing)`);
      continue;
    }
    let current: string;
    try {
      current = normalize(readFileSync(path, 'utf8'));
    } catch {
      drift.push(`${path} (unparsable)`);
      continue;
    }
    if (current !== expectedValue) drift.push(`${path} (out of date)`);
  }

  return drift;
}

export const ECOSYSTEM_DOC_PATH = 'docs/components/parity.md';

/**
 * Rewrite only the delimited ecosystem block. Everything outside the markers is
 * hand-written and must survive `--write` untouched.
 */
export function writeEcosystemSection(
  repositoryRoot = resolve(import.meta.dir, '..'),
): string {
  const documentPath = resolve(repositoryRoot, ECOSYSTEM_DOC_PATH);
  const current = existsSync(documentPath) ? readFileSync(documentPath, 'utf8') : '';
  const section = renderEcosystemSection();
  const start = current.indexOf(ECOSYSTEM_MATRIX_START);
  const end = current.indexOf(ECOSYSTEM_MATRIX_END);
  let next: string;
  if (start !== -1 && end > start) {
    next = `${current.slice(0, start)}${section}${current.slice(end + ECOSYSTEM_MATRIX_END.length)}`;
  } else {
    const anchor = current.indexOf('## Refine alignment');
    next = anchor === -1
      ? `${current.trimEnd()}\n\n${section}\n`
      : `${current.slice(0, anchor)}${section}\n\n${current.slice(anchor)}`;
  }
  writeFileSync(documentPath, next, 'utf8');
  return documentPath;
}

// ─── Main Execution ──────────────────────────────────────────────────────────
if (import.meta.main) {
  const report = buildParityReport();
  const isWrite = process.argv.includes('--write');
  const isJson = process.argv.includes('--json');
  const isCheck = process.argv.includes('--check');

  if (isJson) {
    console.info(JSON.stringify(report, null, 2));
  } else {
    printCliDashboard(report);
  }

  if (isWrite) {
    const mdContent = generateMarkdownReport(report);
    const { markdownPath: mdPath, jsonPath } = parityOutputPaths();
    writeFileSync(mdPath, `${mdContent.trimEnd()}\n`, 'utf8');
    writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf8');
    const audit = buildClassHookAudit();
    const { markdownPath: hooksPath, jsonPath: hooksJsonPath } = classHookOutputPaths();
    writeFileSync(hooksPath, `${generateClassHookMarkdown(audit).trimEnd()}\n`, 'utf8');
    writeFileSync(hooksJsonPath, JSON.stringify(audit, null, 2), 'utf8');
    const ecosystemDoc = writeEcosystemSection();
    console.info(`[OK] Generated ${mdPath}, ${jsonPath}, ${hooksPath}, ${hooksJsonPath} and ${ecosystemDoc}`);
    console.info(
      `[OK] Styling hook coverage: ${audit.preservedCount}/${audit.referenceHookCount} (${audit.coveragePercentage}%), ${audit.missing.length} pending`,
    );
  }

  if (isCheck && report.missingCount > 0) {
    console.error(`[FAIL] Found ${report.missingCount} missing component mappings!`);
    process.exit(1);
  }

  if (isCheck) {
    const catalogDrift = referenceCatalogDrift();
    if (catalogDrift.length > 0) {
      console.error('[FAIL] Public components are missing from the parity matrix:');
      for (const entry of catalogDrift) console.error(`  - ${entry}`);
      console.error('Map them in scripts/check-parity.ts or document a PARITY_REFERENCE_EXCLUSIONS reason.');
      process.exit(1);
    }
    const drift = [...parityArtifactDrift(), ...classHookArtifactDrift(), ...ecosystemDrift()];
    if (drift.length > 0) {
      console.error('[FAIL] Parity artifacts are out of date:');
      for (const entry of drift) console.error(`  - ${entry}`);
      console.error('Run `bun run check:parity` and commit the regenerated artifacts.');
      process.exit(1);
    }
    console.info('[OK] Parity artifacts match the generator output.');
  }
}
