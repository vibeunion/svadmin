# @svadmin/ui ↔ @svadmin/lite 组件对齐矩阵

> 自动生成时间：`2026-12-25T23:26:55.440Z`
> 清单映射覆盖率：**100%**（656/656 组件）
> 1:1 对齐率 (Exact)：**40.4%**（265）· 语义降级率 (Fallback)：**50.9%**（334）
> 行为验证覆盖：**91.5%**（600/656 映射组件具备断言预算）· 仅被引用：0
>
> 映射覆盖率包含语义降级与免适配，不能单独作为发布口径。推进目标看后两项：1:1 对齐率与行为断言覆盖。
> 行为断言覆盖按"测试文件断言数 ÷ 该文件引入的 Lite 组件数 ≥ 2"估算，是文件级预算，不等价于逐组件深度验收。

## 进度总览

| 模块分类 | 组件总数 | 1:1 对齐 (Exact) | 语义降级 (Fallback) | 免适配 (SPA Only) | 待补齐 (Missing) | 1:1 对齐率 | 行为断言 | 仅引用 |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **pages** | 64 | 18 | 46 | 0 | 0 | **28.1%** | 64/64 | 0 |
| **advanced** | 213 | 45 | 129 | 39 | 0 | **21.1%** | 174/213 | 0 |
| **widgets** | 126 | 39 | 77 | 10 | 0 | **31%** | 116/126 | 0 |
| **fields** | 125 | 82 | 41 | 2 | 0 | **65.6%** | 124/125 | 0 |
| **layout** | 113 | 69 | 38 | 6 | 0 | **61.1%** | 107/113 | 0 |
| **buttons** | 15 | 12 | 3 | 0 | 0 | **80%** | 15/15 | 0 |

> 样式钩子（`class`）覆盖是独立指标，见 [CLASS-HOOKS.md](./CLASS-HOOKS.md)，不影响本表状态。

---

## 判定标准

- exact = 服务端 HTML 与原生表单可完整保留能力，仅缺少客户端增强（复制、动画、拖拽手柄、滚动监听、弹层定位、乐观预览），数据契约不变。
- fallback = 能力依赖客户端状态（虚拟滚动、递归筛选编辑、拖拽回滚、透视重算、树半选、画布/表格引擎、图表交互）或无原生等价交互，需在策略中写明服务端边界。
- spa_only = 脱离客户端运行时无意义，不属于 SSR 契约。
- 存在争议时保持 fallback，直到边界被证明并记录；不得因"看起来接近"而升级。

---

## 详细对齐清单

### PAGES

| UI 组件 (SPA) | Lite 对应组件 (SSR) | 对齐状态 | 降级策略 / 承接方案 |
|---|---|:---:|---|
| `AutoTable` | `pages/LiteListPage.svelte` | ⚡ 语义降级 | Lite 使用服务端分页原生表格；筛选、批量命令和导出由宿主页面承接 |
| `AutoForm` | `LiteForm.svelte` | ⚡ 语义降级 | Lite 使用原生 POST 表单；字段契约和服务端错误回显由宿主承接 |
| `ResourceOperationsPage` | `pages/LiteListPage.svelte` | ⚡ 语义降级 | Lite 组合原生列表、操作链接和服务端表单，不提供 SPA 抽屉状态 |
| `RecordDetailDrawer` | `pages/LiteShowPage.svelte` | ⚡ 语义降级 | Lite 使用独立详情页；宿主通过链接保留资源和记录上下文 |
| `ListPage` | `pages/LiteListPage.svelte` | ✅ 1:1 对齐 | 服务端分页、排序、搜索与原生表格 |
| `CreatePage` | `pages/LiteCreatePage.svelte` | ✅ 1:1 对齐 | 服务端校验与 POST 表单 |
| `EditPage` | `pages/LiteEditPage.svelte` | ✅ 1:1 对齐 | 服务端加载与 POST 表单 |
| `ShowPage` | `pages/LiteShowPage.svelte` | ✅ 1:1 对齐 | 键值明细卡片与操作栏 |
| `LoginPage` | `LiteLogin.svelte` | ✅ 1:1 对齐 | 原生认证 POST 表单 |
| `RegisterPage` | `pages/LiteRegisterPage.svelte` | ✅ 1:1 对齐 | 原生注册 POST 表单 |
| `ForgotPasswordPage` | `pages/LiteForgotPasswordPage.svelte` | ✅ 1:1 对齐 | 找回密码原生表单 |
| `UpdatePasswordPage` | `pages/LiteUpdatePasswordPage.svelte` | ✅ 1:1 对齐 | 修改密码原生表单 |
| `ProfilePage` | `pages/LiteProfilePage.svelte` | ✅ 1:1 对齐 | 个人资料与安全选项卡 |
| `MasterDetailView` | `LiteMasterDetailView.svelte` | ✅ 1:1 对齐 | 主从数据联动视图与 URL 同步 |
| `PrintableBill` | `LitePrintableBill.svelte` | ✅ 1:1 对齐 | 受控单据凭证 A4 打印排版 |
| `PdfDocumentViewer` | `LitePdfDocumentViewer.svelte` | ✅ 1:1 对齐 | 嵌入式 PDF 文档与电子盖章批注 |
| `PageSkeleton` | `LiteSkeleton.svelte` | ✅ 1:1 对齐 | 由 props 决定的页面骨架结构（list/show/form + rows），服务端直接生成 |
| `ListPagination` | `LitePagination.svelte` | ✅ 1:1 对齐 | URL 驱动分页；页码窗口由服务端输出 |
| `ResultPage` | `LiteResultPage.svelte` | ⚡ 语义降级 | 服务端 7 大结果与异常状态语义图标、标题及操作按钮组；微光粒子与动态插槽由 SPA 承接 |
| `ProDescriptions` | `LiteShow.svelte` | ⚡ 语义降级 | 服务端键值详情定义列表与格式化展示；行内编辑回写由 SPA 承接 |
| `BasicProfileTemplate` | `pages/LiteShowPage.svelte` | ⚡ 语义降级 | 服务端个人资料与身份摘要展示页 |
| `AdvancedProfileTemplate` | `pages/LiteShowPage.svelte` | ⚡ 语义降级 | 服务端多区块个人中心与审批清单页 |
| `ErrorComponent` | `LiteResultPage.svelte` | ✅ 1:1 对齐 | 服务端错误状态页与重试链接 |
| `ErrorPage` | `LiteResultPage.svelte` | ✅ 1:1 对齐 | 服务端错误页与返回入口 |
| `SystemErrorState` | `LiteResultPage.svelte` | ✅ 1:1 对齐 | 服务端系统异常状态与操作按钮 |
| `ConfigErrorScreen` | `LiteResultPage.svelte` | ✅ 1:1 对齐 | 服务端配置错误提示与排查说明 |
| `LockScreen` | `LiteLogin.svelte` | ⚡ 语义降级 | 服务端锁屏提示与重新认证表单；自动锁定计时由 SPA 承接 |
| `TwoFactorAuthPage` | `LiteTwoFactorStepper.svelte` | ⚡ 语义降级 | 服务端两步验证步骤与验证码表单；扫码轮询由 SPA 承接 |
| `AboutSettings` | `LiteSettingsPanel.svelte` | ⚡ 语义降级 | 服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接 |
| `ApiSettings` | `LiteSettingsPanel.svelte` | ⚡ 语义降级 | 服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接 |
| `AppearanceSettings` | `LiteSettingsPanel.svelte` | ⚡ 语义降级 | 服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接 |
| `IntegrationsSettings` | `LiteSettingsPanel.svelte` | ⚡ 语义降级 | 服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接 |
| `NotificationsSettings` | `LiteSettingsPanel.svelte` | ⚡ 语义降级 | 服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接 |
| `SecuritySettings` | `LiteSettingsPanel.svelte` | ⚡ 语义降级 | 服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接 |
| `SettingsEnterprisePage` | `LiteSettingsPanel.svelte` | ⚡ 语义降级 | 服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接 |
| `SettingsPage` | `LiteSettingsPanel.svelte` | ⚡ 语义降级 | 服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接 |
| `SettingsPlainPage` | `LiteSettingsPanel.svelte` | ⚡ 语义降级 | 服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接 |
| `SettingsSidebarPage` | `LiteSettingsPanel.svelte` | ⚡ 语义降级 | 服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接 |
| `ConfigurationPage` | `LiteSettingsPanel.svelte` | ⚡ 语义降级 | 服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接 |
| `ThemeSettingsDrawer` | `LiteSettingsPanel.svelte` | ⚡ 语义降级 | 服务端设置分区标题与字段容器；保存、主题即时切换与抽屉由 SPA 承接 |
| `DashboardPage` | `LiteDashboardGridLayout.svelte` | ⚡ 语义降级 | 服务端 12 栅格仪表盘排版；拖拽与自适应由 SPA 承接 |
| `ProfileCard` | `LiteShowPage.svelte` | ⚡ 语义降级 | 服务端个人资料卡与身份摘要；编辑入口由宿主承接 |
| `ProfileVariantSections` | `LiteShowPage.svelte` | ⚡ 语义降级 | 服务端多区块个人资料页；选项卡切换由 SPA 承接 |
| `UserProfilePage` | `LiteShowPage.svelte` | ⚡ 语义降级 | 服务端用户资料页与安全区块 |
| `CompanyProfilePage` | `LiteShowPage.svelte` | ⚡ 语义降级 | 服务端企业资料页与工商信息 |
| `PublicProfilePage` | `LiteShowPage.svelte` | ⚡ 语义降级 | 服务端公开资料页与身份摘要 |
| `MemberList` | `LiteListPage.svelte` | ⚡ 语义降级 | 服务端成员列表与分页；批量操作与邀请由宿主承接 |
| `NetworkTable` | `LiteListPage.svelte` | ⚡ 语义降级 | 服务端人脉网络列表与分页 |
| `TeamMembersPage` | `LiteListPage.svelte` | ⚡ 语义降级 | 服务端团队成员列表与角色列 |
| `TeamCrewTablePage` | `LiteListPage.svelte` | ⚡ 语义降级 | 服务端团队排班表与成员信息 |
| `ImportMembersPage` | `LiteListPage.svelte` | ⚡ 语义降级 | 服务端成员导入预览与结果列表 |
| `SecurityLogPage` | `LiteListPage.svelte` | ⚡ 语义降级 | 服务端安全日志列表与分页；筛选与导出由 SPA 承接 |
| `MembersStarterPage` | `LiteResultPage.svelte` | ⚡ 语义降级 | 服务端成员引导页与操作入口 |
| `GetStartedPage` | `LiteResultPage.svelte` | ⚡ 语义降级 | 服务端上手引导页与步骤入口 |
| `TeamsShowcase` | `LiteResultPage.svelte` | ⚡ 语义降级 | 服务端团队展示页与说明 |
| `UserCardsNFTPage` | `LiteResultPage.svelte` | ⚡ 语义降级 | 服务端用户卡展示页与操作入口 |
| `ResourceOverview` | `LiteResultPage.svelte` | ⚡ 语义降级 | 服务端资源概览与统计入口 |
| `DataTable` | `LiteTable.svelte` | ⚡ 语义降级 | SSR 使用原生分页表格；客户端排序/筛选与展开行由 SPA 承接 |
| `LoginForm` | `LiteLogin.svelte` | ⚡ 语义降级 | SSR 使用原生 POST 登录表单；验证码倒计时与多标签切换由 SPA 承接 |
| `LoginFormPage` | `LiteLogin.svelte` | ⚡ 语义降级 | SSR 使用居中认证页表单；分栏活动展示卡由 SPA 承接 |
| `LoginTemplate` | `LiteLogin.svelte` | ⚡ 语义降级 | SSR 使用原生认证模板页；客户端动态验证码与偏好联动由 SPA 承接 |
| `BetaSchemaForm` | `LiteJsonSchemaForm.svelte` | ⚡ 语义降级 | SSR 使用声明式 JSON Schema 表单；多布局模式与动态列依赖由 SPA 承接 |
| `RegisterResultPage` | `LiteResultPage.svelte` | ⚡ 语义降级 | SSR 使用服务端结果页容器；邮箱引导跳转与倒计时由 SPA 承接 |
| `AccountCenterTemplate` | `pages/LiteShowPage.svelte` | ⚡ 语义降级 | SSR 使用服务端个人详情页；标签增删与多标签页切换由 SPA 承接 |

### ADVANCED

| UI 组件 (SPA) | Lite 对应组件 (SSR) | 对齐状态 | 降级策略 / 承接方案 |
|---|---|:---:|---|
| `ErrorSummary` | `LiteErrorSummary.svelte` | ✅ 1:1 对齐 | 错误汇总区域、字段锚点跳转与可访问标题，错误映射由服务端返回 |
| `ApprovalCenter` | `LiteApprovalActionCard.svelte` | ⚡ 语义降级 | 单条审批卡片：状态、意见与 approve/reject 原生 POST；审批列表、历史、动态允许动作与事务由宿主承接 |
| `PivotExportButton` | `LitePivotTable.svelte` | ⚡ 语义降级 | Lite 使用服务端导出链接；任务回执和下载授权由宿主承接 |
| `FilterCollectionInput` | `LiteFilterBuilder.svelte` | ⚡ 语义降级 | Lite 使用原生筛选表单；完整递归交互由服务端回显承接 |
| `ConfirmDialog` | `LiteConfirmDialog.svelte` | ✅ 1:1 对齐 | CSS :target 锚点模态框 |
| `FilterBuilder` | `LiteFilterBuilder.svelte` | ✅ 1:1 对齐 | 可视化多条件原生筛选表单与 CRUD 运算符解析 |
| `DrawerForm` | `LiteDrawerForm.svelte` | ✅ 1:1 对齐 | 原生独立编辑抽屉卡片表单 |
| `ModalForm` | `LiteModalForm.svelte` | ✅ 1:1 对齐 | 原生独立模态弹窗表单 |
| `VirtualTable` | `LiteVirtualTable.svelte` | ⚡ 语义降级 | SPA 固定高度虚拟窗口；Lite 使用完整原生表格，需由服务端分页或限制数据量 |
| `Table` | `LiteTable.svelte` | ✅ 1:1 对齐 | 原生表格、横向滚动与可选固定边缘列 |
| `InlineEdit` | `advanced/LiteInlineEdit.svelte` | ⚡ 语义降级 | 降级为行内单独提交按钮或跳转编辑 |
| `AutoSaveIndicator` | `advanced/LiteAutoSaveIndicator.svelte` | ✅ 1:1 对齐 | 保存状态四态（idle/loading/success/error）、error 详情与 role=status/aria-live 语义 |
| `Toast` | `advanced/LiteToast.svelte` | ⚡ 语义降级 | 降级为页面顶部 Alert 通知条 |
| `UndoableNotification` | `advanced/LiteUndoableNotification.svelte` | ⚡ 语义降级 | 通知消息与撤销链接；到期结果、托管边界与动画由宿主承接 |
| `Watermark` | `LiteWatermark.svelte` | ✅ 1:1 对齐 | 纯 CSS / SVG 矢量背景水印 |
| `ColumnSettings` | `LiteColumnSettings.svelte` | ✅ 1:1 对齐 | 原生多选表单与查询参数列过滤 |
| `ImportWizard` | `LiteImportWizard.svelte` | ✅ 1:1 对齐 | 原生 Multipart 文件上传与映射提示 |
| `ColumnHeaderFilter` | `LiteColumnHeaderFilter.svelte` | ✅ 1:1 对齐 | 原生 GET 查询参数列过滤链接 |
| `TreeTable` | `LiteTreeTable.svelte` | ⚡ 语义降级 | 完整原生层级表格；展开、半选及键盘树导航由 SPA 提供，服务端负责裁剪和校验 |
| `SensitiveDataMask` | `LiteSensitiveDataMask.svelte` | ✅ 1:1 对齐 | 服务端掩码字符展示 |
| `ApprovalActionCard` | `LiteApprovalActionCard.svelte` | ✅ 1:1 对齐 | 原生审批 POST 表单与意见输入 |
| `StepForm` | `LiteStepForm.svelte` | ✅ 1:1 对齐 | 分步向导与原生 POST 步骤表单 |
| `TableSummary` | `LiteTableSummary.svelte` | ✅ 1:1 对齐 | 表格底部统计聚合行 |
| `VersionDiffViewer` | `LiteVersionDiffViewer.svelte` | ✅ 1:1 对齐 | 版本字段变更对比表格 |
| `EditableTable` | `LiteEditableTable.svelte` | ✅ 1:1 对齐 | 行内与单元格批量编辑表格表单 |
| `DraggableRowTable` | `LiteDraggableRowTable.svelte` | ✅ 1:1 对齐 | 行顺序数值表单与上下移动 |
| `MediaLibraryModal` | `LiteMediaLibraryModal.svelte` | ✅ 1:1 对齐 | 媒体库文件选择与上传表单 |
| `ActivityFeed` | `LiteActivityFeed.svelte` | ✅ 1:1 对齐 | 时间线动态与评论流 |
| `KanbanBoard` | `LiteKanbanBoard.svelte` | ⚡ 语义降级 | SPA 受控权限、乐观预览与回执回滚；Lite 仅提供原生新增表单，不提供客户端移动与回滚 |
| `PivotTable` | `LitePivotTable.svelte` | ⚡ 语义降级 | 共享有界聚合与类型化维度；Lite 原生链接重试、导出和安全钻取链接，SPA 支持回调钻取；不含服务端全量分析引擎 |
| `CanvasAnnotation` | `LiteCanvasAnnotation.svelte` | ✅ 1:1 对齐 | 底图展示与交互式标注画板 |
| `SpreadsheetView` | `LiteSpreadsheetView.svelte` | ⚡ 语义降级 | 有界原生单表 POST，提交 sheetId 与原始公式；计算、切表及导出由服务端承接，无客户端公式引擎 |
| `DecisionTable` | `LiteDecisionTable.svelte` | ✅ 1:1 对齐 | 业务决策表与规则执行矩阵 |
| `CommentThread` | `LiteCommentThread.svelte` | ⚡ 语义降级 | 服务端评论列表、回复与 POST 评论表单；即时提交由宿主承接 |
| `Tour` | `LiteTour.svelte` | ⚡ 语义降级 | 静态引导步骤、当前步骤与关闭链接；target/placement 定位、聚光灯、完成记忆由 SPA 承接 |
| `NotificationCenter` | `LiteNotificationCenter.svelte` | ⚡ 语义降级 | 服务端通知列表、已读态与全部已读链接；筛选和实时更新由宿主承接 |
| `TwoFactorStepper` | `LiteTwoFactorStepper.svelte` | ✅ 1:1 对齐 | 服务端有序步骤，保留自定义步骤、当前索引与列表 class；附原生验证码提交表单 |
| `Popconfirm` | `LitePopconfirm.svelte` | ✅ 1:1 对齐 | 锚点确认面板（dialog 语义）与原生 POST 表单/链接的确认与取消 |
| `DetailDrawer` | `LiteDetailDrawer.svelte` | ✅ 1:1 对齐 | 锚点驱动的详情侧栏与关闭链接，缺省闭合不影响页面其余内容 |
| `RowActions` | `LiteRowActions.svelte` | ✅ 1:1 对齐 | 行内链接或原生 POST 动作 |
| `Result` | `LiteResult.svelte` | ✅ 1:1 对齐 | 成功、失败、警告与异常状态页 |
| `Tree` | `LiteTree.svelte` | ⚡ 语义降级 | 静态层级树（缩进 + 节点链接/选中态）；展开、复选半选与键盘树导航由 SPA 承接 |
| `AuditLogDrawer` | `LiteAuditLog.svelte` | ⚡ 语义降级 | 服务端审计表、分页、操作人/IP 与字段 diff；抽屉、搜索、筛选和加载器由 SPA 承接 |
| `AuditTimeline` | `LiteAuditLog.svelte` | ⚡ 语义降级 | 服务端时间线/表格与字段 diff；动作筛选、搜索与交互式展开由 SPA 承接 |
| `SafeDeleteConfirm` | `LiteSafeDeleteConfirm.svelte` | ✅ 1:1 对齐 | 服务端影响清单、输入确认与原生 POST 删除表单；二次点击动画由 SPA 承接 |
| `SliderCaptcha` | — | 🚫 免适配 | 免适配 (客户端滑动轨迹验证) |
| `ConcurrentConflictModal` | `LiteConcurrentConflictModal.svelte` | ⚡ 语义降级 | 服务端冲突字段对比与逐字段本地/服务端选择 POST；并发检测、强制覆盖和合并回调由 SPA 承接 |
| `TaskCenter` | `LiteTaskCenter.svelte` | ⚡ 语义降级 | 服务端任务表、进度、错误、下载/重试/取消/清理 POST；轮询、抽屉和实时角标由 SPA 承接 |
| `MicroAppFrame` | `LiteMicroAppFrame.svelte` | ⚡ 语义降级 | 服务端 iframe、sandbox/allow/referrerpolicy 与新窗口链接；postMessage、主题同步、自动高度和全屏由 SPA 承接 |
| `OfflineGuard` | — | 🚫 免适配 | 免适配 (客户端网络守卫) |
| `useNetworkStatus` | — | 🚫 免适配 | 免适配 (浏览器 Network Information 钩子) |
| `JsonViewer` | `LiteJsonViewer.svelte` | ⚡ 语义降级 | 服务端 JSON 结构化折叠树与格式化代码块；关键词实时搜索高亮由 SPA 承接 |
| `WatermarkContainer` | `LiteWatermarkContainer.svelte` | ⚡ 语义降级 | 服务端 CSS 重复平铺 SVG 水印背景与文本遮罩；DOM 监听防篡改自愈由 SPA 承接 |
| `ContextMenu` | `LiteContextMenu.svelte` | ⚡ 语义降级 | 服务端语义化操作列表与快捷键提示；视口边缘碰撞自适应翻转由 SPA 承接 |
| `UnsavedChangesGuard` | `LiteUnsavedChangesGuard.svelte` | ⚡ 语义降级 | 服务端未保存变更状态横幅与确认表单；浏览器 beforeunload 阻拦由 SPA 承接 |
| `AnnouncementBanner` | `LiteAnnouncementBanner.svelte` | ⚡ 语义降级 | 服务端全站广播通知横幅、语义状态色调与倒计时展示；跑马灯多条轮播由 SPA 承接 |
| `TextDiffViewer` | `LiteTextDiffViewer.svelte` | ⚡ 语义降级 | 服务端预渲染文本行差异对比、新增/删除行高亮与行号；动态折叠与双栏切换由 SPA 承接 |
| `AsyncExportModal` | `LiteAsyncExportModal.svelte` | ⚡ 语义降级 | 服务端异步导出表单、范围选择、格式单选与列复选框提交；动态进度轮询由 SPA 承接 |
| `StepWizard` | `LiteStepWizard.svelte` | ⚡ 语义降级 | 服务端分步向导容器与原生链接步骤跳转；动态分支校验与草稿断点续填由 SPA 承接 |
| `WorkflowStepper` | `LiteWorkflowStepper.svelte` | ⚡ 语义降级 | 服务端任务时间线节点与状态徽章展示；单步交互重试由 SPA 承接 |
| `ColumnVisibilityDrawer` | `LiteColumnSettings.svelte` | ⚡ 语义降级 | 原生多选表单与查询参数列过滤；拖拽排序与本地持久化由 SPA 承接 |
| `ColumnFilterBuilder` | `LiteFilterBuilder.svelte` | ✅ 1:1 对齐 | 可视化多条件原生筛选表单与 CRUD 运算符解析 |
| `KeyboardShortcutsModal` | `LiteKeyboardShortcutsModal.svelte` | ⚡ 语义降级 | 服务端静态快捷键分类矩阵展示；全局事件监听与实时检索由 SPA 承接 |
| `DualApprovalGate` | `LiteDualApprovalGate.svelte` | ⚡ 语义降级 | 服务端双人复核表单与二次口令验证；二维码动态轮询由 SPA 承接 |
| `useHotkeys` | — | 🚫 免适配 | 免适配 (浏览器热键监听钩子) |
| `SessionTimeoutGuard` | — | 🚫 免适配 | 免适配 (浏览器会话空闲守卫) |
| `useSessionTimeout` | — | 🚫 免适配 | 免适配 (浏览器会话空闲钩子) |
| `TableClipboardManager` | — | 🚫 免适配 | 免适配 (客户端剪贴板与矩阵回写) |
| `useTableClipboard` | — | 🚫 免适配 | 免适配 (客户端剪贴板解析钩子) |
| `AudioFeedbackProvider` | — | 🚫 免适配 | 免适配 (Web Audio 业务声效) |
| `useAudioAlert` | — | 🚫 免适配 | 免适配 (Web Audio 声效钩子) |
| `ThreadedCommentDrawer` | `LiteThreadedCommentDrawer.svelte` | ⚡ 语义降级 | 服务端记录批注列表与原生 POST 回复表单；树形盖楼展开、表情反馈与 @联想由 SPA 承接 |
| `PrintableReportLayout` | `LitePrintableReportLayout.svelte` | ⚡ 语义降级 | 服务端 A4 报表排版、单据元数据与签名栏；window.print 打印驱动由 SPA 承接 |
| `usePrintExport` | — | 🚫 免适配 | 免适配 (浏览器打印与 PDF 导出钩子) |
| `SchemaVisualModeler` | `LiteSchemaVisualModeler.svelte` | ⚡ 语义降级 | 服务端字段结构表格展示；交互式拖拽增删与 JSON 逆向推导由 SPA 承接 |
| `MicroAppBridge` | `LiteMicroAppBridge.svelte` | ⚡ 语义降级 | 服务端微应用基础容器；跨域 postMessage 消息总线由 SPA 承接 |
| `useMicroAppEvent` | — | 🚫 免适配 | 免适配 (跨域 postMessage 事件总线钩子) |
| `RuleExpressionBuilder` | `LiteRuleExpressionBuilder.svelte` | ⚡ 语义降级 | 服务端规则树与自然语言表达式展示；动态嵌套编排与 AST 编译由 SPA 承接 |
| `SnapshotTimelineReplay` | `LiteSnapshotTimelineReplay.svelte` | ⚡ 语义降级 | 服务端历史版本快照列表与属性变动对比；时间旅行滑块拖动由 SPA 承接 |
| `ActionPalette` | `LiteActionPalette.svelte` | ⚡ 语义降级 | 服务端操作列表与快捷键提示；全键盘拼音检索与参数内联输入由 SPA 承接 |
| `I18nLanguagePackEditor` | `LiteI18nLanguagePackEditor.svelte` | ⚡ 语义降级 | 服务端多语言词条表格展示；在线热修编辑与增量发布由 SPA 承接 |
| `useDynamicLocale` | — | 🚫 免适配 | 免适配 (动态语言补丁加载钩子) |
| `WebhookSimulator` | `LiteWebhookSimulator.svelte` | ⚡ 语义降级 | 服务端 Webhook 事件模拟面板、端点与只读载荷展示；真实 HTTP 发送与响应交互由 SPA 承接 |
| `HmacSignatureCalculator` | `LiteHmacSignatureCalculator.svelte` | ⚡ 语义降级 | 服务端预计算签名、算法标识与签名头展示；Web Crypto 现场验签比对由 SPA 承接 |
| `ApiPlayground` | `LiteApiPlayground.svelte` | ⚡ 语义降级 | 服务端 cURL 命令生成、URL 探针与预估状态展示；交互式 HTTP 请求发起由 SPA 承接 |
| `TierFeatureComparison` | `LiteTierFeatureComparison.svelte` | ⚡ 语义降级 | 服务端 SaaS 多版本套餐权益对比矩阵静态表格；交互式套餐升级选型由 SPA 承接 |
| `BillingInvoiceDrawer` | `LiteBillingInvoiceDrawer.svelte` | ⚡ 语义降级 | 服务端月度对账结算明细、项目清单与电子发票下载链接；抽屉动效与开票申请由 SPA 承接 |
| `TreeTransferSelect` | `LiteTreeSelect.svelte` | ⚡ 语义降级 | 服务端树形穿梭分配列表降级为原生 TreeSelect 树形多选；双向穿梭动效由 SPA 承接 |
| `ApprovalChainBuilder` | `LiteApprovalChainBuilder.svelte` | ⚡ 语义降级 | 服务端多级审批节点状态与或签/会签流向展示；拖拽节点重排由 SPA 承接 |
| `useStorageCache` | — | 🚫 免适配 | 免适配 (客户端 KV 缓存适配器钩子) |
| `RecordCompareModal` | — | 🚫 免适配 | 免适配 (客户端双实体参数差异比对模态弹窗) |
| `SqlConsole` | `LiteSqlConsole.svelte` | ⚡ 语义降级 | 服务端只读 SQL 语句与执行结果快照表格展示；交互式执行与自动补全由 SPA 承接 |
| `EnvVariableEditor` | `LiteEnvVariableEditor.svelte` | ⚡ 语义降级 | 服务端环境变量键值与机密掩码展示；敏感凭据解密与在线保存由 SPA 承接 |
| `FeatureAnnouncementModal` | — | 🚫 免适配 | 免适配 (客户端产品更新发版公告模态框) |
| `MasterSubTableDrawer` | — | 🚫 免适配 | 免适配 (客户端嵌套子表抽屉探针) |
| `ScheduledJobManager` | `LiteScheduledJobManager.svelte` | ⚡ 语义降级 | 服务端 Cron 计划任务列表、执行周期与状态展示；手动触发与即时修改由 SPA 承接 |
| `SecureDataExporter` | `LiteSecureDataExporter.svelte` | ⚡ 语义降级 | 服务端数字隐形防伪指纹、审计信息与下载提示；客户端脱敏二次拦截由 SPA 承接 |
| `RolePermissionComparator` | — | 🚫 免适配 | 免适配 (客户端角色权限前后差异比对与高危越权警示) |
| `IncidentWarRoomDrawer` | — | 🚫 免适配 | 免适配 (客户端突发高危故障应急协同战情室抽屉) |
| `DataImportDropzone` | `LiteDataImportDropzone.svelte` | ⚡ 语义降级 | 服务端批量文件上传框与标准模板下载；客户端拖拽与大文件分片由 SPA 承接 |
| `ColumnMappingTable` | `LiteColumnMappingTable.svelte` | ⚡ 语义降级 | 服务端源列到目标字段映射关系表格展示；智能自动匹配与类型转换由 SPA 承接 |
| `ImportPreviewValidator` | `LiteImportPreviewValidator.svelte` | ⚡ 语义降级 | 服务端数据校验统计与错误明细表格展示；客户端只看错误行过滤与单元格修补由 SPA 承接 |
| `DataMaskPolicyEngine` | `LiteDataMaskPolicyEngine.svelte` | ⚡ 语义降级 | 服务端脱敏策略基线表格与豁免角色列表；实时沙箱算法推演由 SPA 承接 |
| `MockDataInterceptor` | — | 🚫 免适配 | 免适配 (客户端网络拦截与离线 Mock 控制台) |
| `SystemHealthCheckDashboard` | `LiteSystemHealthCheckDashboard.svelte` | ⚡ 语义降级 | 服务端服务组件健康指标与往返延时静态列表；一键全量巡检轮询由 SPA 承接 |
| `AdminCopilotWidget` | — | 🚫 免适配 | 免适配 (客户端 AI 智能悬浮助手与筛选建议卡片) |
| `QueryAiExplainer` | `LiteQueryAiExplainer.svelte` | ⚡ 语义降级 | 服务端复杂查询表达式与只读语义口径解释卡片；重新触发解析由 SPA 承接 |
| `WorkflowGraphDesigner` | `LiteApprovalChainBuilder.svelte` | ⚡ 语义降级 | 服务端工作流节点步骤列表与审批人静态展示；交互式拖拽连线与条件编排由 SPA 承接 |
| `WorkflowExecutionTracker` | `LiteApprovalChainBuilder.svelte` | ⚡ 语义降级 | 服务端工作流实例流转历史时间线与耗时展示；动态实时轮询由 SPA 承接 |
| `DataScopeRuleEditor` | `LiteDataMaskPolicyEngine.svelte` | ⚡ 语义降级 | 服务端行级数据权限范围与角色策略表格展示；动态条件组嵌套配置由 SPA 承接 |
| `ScreenAntiLeakGuard` | `LiteScreenAntiLeakGuard.svelte` | ⚡ 语义降级 | 服务端静态平铺防泄密水印背景；客户端 DOM 防篡改自愈由 SPA 承接 |
| `DataLineageGraph` | `LiteDataLineageGraph.svelte` | ⚡ 语义降级 | 服务端数据血缘上下游节点列表与转换关系展示；SVG 动态高亮连线由 SPA 承接 |
| `LiveStreamLogViewer` | `LiteLiveStreamLogViewer.svelte` | ⚡ 语义降级 | 服务端静态日志行快照与等级色彩展示；客户端长连接实时流式推送与自动吸底由 SPA 承接 |
| `OmnibarCommandPalette` | `LiteOmnibarCommandPalette.svelte` | ⚡ 语义降级 | 服务端全局命令与资源检索静态索引列表；客户端 ⌘K 键盘快捷呼出与拼音检索由 SPA 承接 |
| `AuditTrailInspector` | `LiteAuditTrailInspector.svelte` | ⚡ 语义降级 | 服务端操作审计流转记录与字段变更差异静态列表；抽屉交互与实时轮询由 SPA 承接 |
| `AbacPolicyMatrix` | `LiteAbacPolicyMatrix.svelte` | ⚡ 语义降级 | 服务端属性权限控制规则表格与状态指示；动态规则编辑与条件联动由 SPA 承接 |
| `PermissionSimulator` | `LitePermissionSimulator.svelte` | ⚡ 语义降级 | 服务端模拟用户角色身份与数据范围列表；客户端多维权限推演与上下文切换由 SPA 承接 |
| `WorkflowNodeInspector` | `LiteWorkflowNodeInspector.svelte` | ⚡ 语义降级 | 服务端审批节点属性与模式配置静态呈现；客户端滑出抽屉与会签比例由 SPA 承接 |
| `MicroAppSandbox` | `LiteMicroAppSandbox.svelte` | ⚡ 语义降级 | 服务端子应用占位骨架与安全元数据展示；客户端无损沙箱运行时与崩溃自愈由 SPA 承接 |
| `MicroAppStateBusIndicator` | `LiteMicroAppStateBusIndicator.svelte` | ⚡ 语义降级 | 服务端跨端状态总线频道与策略说明展示；客户端双向 BroadcastChannel 事件广播由 SPA 承接 |
| `MicroAppRouteSync` | `LiteMicroAppRouteSync.svelte` | ⚡ 语义降级 | 服务端内部路由与宿主映射静态对照；客户端双向 PopState 路由无感同步由 SPA 承接 |
| `LightFilter` | `LiteSearch.svelte` | ⚡ 语义降级 | 服务端原生 GET 查询表单；轻量化弹出收起过滤面板由 SPA 承接 |
| `QueryFilter` | `LiteFilterBuilder.svelte` | ⚡ 语义降级 | 服务端原生条件筛选提交表单；多行折叠展开开关与客户端字段联动由 SPA 承接 |
| `AccessRevocationMatrix` | `LiteAccessRevocationMatrix.svelte` | ⚡ 语义降级 | 服务端离职人员系统授权矩阵表格；批量撤销动作与二次确认由宿主表单承接 |
| `ApprovalTimeline` | `LiteApprovalTimeline.svelte` | ✅ 1:1 对齐 | 服务端有序审批步骤、当前节点与审批人信息；展开动效由宿主样式承接 |
| `AuditSnapshotCapture` | `LiteAuditSnapshotCapture.svelte` | ✅ 1:1 对齐 | 服务端审计快照元数据、哈希校验状态与字段 diff 表格 |
| `CannedResponsePicker` | `LiteCannedResponsePicker.svelte` | ⚡ 语义降级 | 服务端话术模板、分类与快捷码表格；选择插入与变量实时替换由 SPA 承接 |
| `ContentModerationCenter` | `LiteContentModerationCenter.svelte` | ⚡ 语义降级 | 服务端审核工单、风险分与状态表格；通过/驳回/打码动作与筛选由 SPA 承接 |
| `ContractClauseDiffViewer` | `LiteContractClauseDiffViewer.svelte` | ⚡ 语义降级 | 服务端条款变更、风险等级与原/修订文本对照表；批注折叠与批量决策由 SPA 承接 |
| `DataFreshnessIndicator` | `LiteDataFreshnessIndicator.svelte` | ⚡ 语义降级 | 服务端最后更新时间、状态与轮询间隔快照；实时轮询与立即同步由 SPA 承接 |
| `DataImportPipeline` | `LiteDataImportPipeline.svelte` | ⚡ 语义降级 | 服务端目标字段规范与导入预览表格；分步校验、错误修正与提交由 SPA 承接 |
| `DataRetentionPolicyEditor` | `LiteDataRetentionPolicyEditor.svelte` | ⚡ 语义降级 | 服务端保留策略、资源与执行周期表格；策略编辑与手动归档由 SPA 承接 |
| `ElectronicSealInspector` | `LiteElectronicSealInspector.svelte` | ⚡ 语义降级 | 服务端印章主体、证书与验签状态摘要；重新验真与报告导出由 SPA 承接 |
| `ExcelExportButton` | `LiteExcelExportButton.svelte` | ⚡ 语义降级 | 服务端导出列、文件名、格式与行数摘要；浏览器端生成与下载由 SPA 承接 |
| `FieldMappingBuilder` | `LiteFieldMappingBuilder.svelte` | ⚡ 语义降级 | 服务端源字段到目标字段的映射规则表格；智能匹配与映射编辑由 SPA 承接 |
| `HotkeysHelpModal` | `LiteHotkeysHelpModal.svelte` | ✅ 1:1 对齐 | 服务端快捷键分类矩阵与 kbd 键位渲染；全局热键监听由 SPA 承接 |
| `IpAccessRuleEditor` | `LiteIpAccessRuleEditor.svelte` | ⚡ 语义降级 | 服务端 IP 规则类型、动作与有效期表格；规则增删与模式切换由 SPA 承接 |
| `IpWhitelistDrawer` | `LiteIpAccessRuleEditor.svelte` | ⚡ 语义降级 | 复用服务端 IP 规则表格；抽屉形态与保存动作由宿主页面承接 |
| `MediaAuthenticityAuditCard` | `LiteMediaAuthenticityAuditCard.svelte` | ✅ 1:1 对齐 | 服务端 EXIF、GPS、隐形水印与篡改风险摘要展示 |
| `MediaGallery` | `LiteMediaGallery.svelte` | ⚡ 语义降级 | 服务端缩略图与文件链接列表；缩放、旋转、下载与水印交互由 SPA 承接 |
| `OrgTreePicker` | `LiteOrgTreePicker.svelte` | ⚡ 语义降级 | 服务端部门层级列表与成员表格；搜索、展开与多选回填由 SPA 承接 |
| `PricingCard` | `LitePricingCard.svelte` | ✅ 1:1 对齐 | 服务端套餐价格、周期、徽标与权益清单；购买动作由宿主承接 |
| `PricingTable` | `LitePricingTable.svelte` | ✅ 1:1 对齐 | 服务端多套餐价格与权益对比表；月/年切换交互由 SPA 承接 |
| `PrintPreviewModal` | `LitePrintPreviewModal.svelte` | ⚡ 语义降级 | 服务端单据头信息与明细表格预览；浏览器打印与弹窗开合由 SPA 承接 |
| `PrintTemplateDesigner` | `LitePrintTemplateDesigner.svelte` | ⚡ 语义降级 | 服务端模板名称、纸张与条码/水印配置摘要；拖拽排版与实时预览由 SPA 承接 |
| `RateLimitPolicyPanel` | `LiteRateLimitPolicyPanel.svelte` | ⚡ 语义降级 | 服务端限流 QPS、熔断阈值与降级策略摘要；策略编辑与保存由 SPA 承接 |
| `RoleSwitcher` | `LiteRoleSwitcher.svelte` | ⚡ 语义降级 | 服务端角色清单、当前角色与权限摘要；即时切换与持久化由 SPA 承接 |
| `SensitiveWordAuditor` | `LiteSensitiveWordAuditor.svelte` | ⚡ 语义降级 | 服务端敏感词、分类与严重级别表格；词库编辑与保存由 SPA 承接 |
| `ServerStatusGrid` | `LiteServerStatusGrid.svelte` | ✅ 1:1 对齐 | 服务端节点健康、延迟与资源占用表格；节点下钻由宿主链接承接 |
| `ServiceDeskTicketCard` | `LiteServiceDeskTicketCard.svelte` | ⚡ 语义降级 | 服务端工单编号、优先级、SLA 与处理人摘要；流转动作由宿主表单承接 |
| `ShiftScheduler` | `LiteShiftScheduler.svelte` | ⚡ 语义降级 | 服务端班次定义与排班分配表格；拖拽排班、冲突提示与保存由 SPA 承接 |
| `SslCertificateMonitorCard` | `LiteSslCertificateMonitorCard.svelte` | ⚡ 语义降级 | 服务端证书有效期、剩余天数、算法与链状态摘要；自动续期与重扫由 SPA 承接 |
| `SsoConnectionStudio` | `LiteSsoConnectionStudio.svelte` | ⚡ 语义降级 | 服务端 SSO 连接协议、状态与域名表格；连接测试与配置保存由 SPA 承接 |
| `SsoSpMetadataPanel` | `LiteSsoSpMetadataPanel.svelte` | ✅ 1:1 对齐 | 服务端 SP Entity ID 与 ACS URL 参数展示；一键复制由 SPA 承接 |
| `TreeTransfer` | `LiteTreeTransfer.svelte` | ⚡ 语义降级 | 服务端树形节点与选中态表格；双向穿梭、搜索与展开由 SPA 承接 |
| `WorkflowProcessCard` | `LiteWorkflowProcessCard.svelte` | ⚡ 语义降级 | 服务端流程编号、发起人、整体状态与步骤表格；流转操作由宿主承接 |
| `StepUpAuthModal` | — | 🚫 免适配 | 免适配 (二次身份验证挑战弹窗) |
| `DirectoryTree` | `LiteDirectoryTree.svelte` | ⚡ 语义降级 | 服务端静态目录层级与链接；展开折叠、重命名与拖拽由 SPA 承接 |
| `ScrollableTable` | `LiteTable.svelte` | ✅ 1:1 对齐 | 服务端可横向滚动原生表格 |
| `GroupedTable` | `LiteTable.svelte` | ⚡ 语义降级 | 服务端原生表格与分组标题行；分组折叠与虚拟滚动由 SPA 承接 |
| `ActivityTimeline` | `LiteActivityFeed.svelte` | ⚡ 语义降级 | 服务端动态时间线与评论列表；实时插入与筛选由 SPA 承接 |
| `AuditSection` | `LiteAuditLog.svelte` | ⚡ 语义降级 | 服务端审计记录表与字段 diff；搜索、筛选与展开由 SPA 承接 |
| `NotificationDrawer` | `LiteNotificationCenter.svelte` | ⚡ 语义降级 | 服务端通知列表与已读链接；抽屉开合与实时角标由 SPA 承接 |
| `KeyboardShortcuts` | `LiteHotkeysHelpModal.svelte` | ✅ 1:1 对齐 | 服务端快捷键矩阵与 kbd 键位；全局监听由 SPA 承接 |
| `ModalStepsForm` | `LiteStepForm.svelte` | ⚡ 语义降级 | 服务端分步表单与 POST 步骤；弹窗开合与草稿由 SPA 承接 |
| `StepsForm` | `LiteStepForm.svelte` | ⚡ 语义降级 | 服务端分步表单与 POST 步骤；动态校验与草稿由 SPA 承接 |
| `FileBrowser` | `LiteFileList.svelte` | ⚡ 语义降级 | 服务端文件列表与链接；目录导航、预览与上传交互由 SPA 承接 |
| `UnsavedChangesPrompt` | `LiteUnsavedChangesGuard.svelte` | ⚡ 语义降级 | 服务端未保存变更横幅与确认表单；beforeunload 阻拦由 SPA 承接 |
| `CommandPalette` | `LiteOmnibarCommandPalette.svelte` | ⚡ 语义降级 | 服务端命令与资源检索静态索引列表；⌘K 呼出与拼音检索由 SPA 承接 |
| `BatchActionBar` | `LiteBatchActionBar.svelte` | ⚡ 语义降级 | 服务端已选计数与原生 POST 批量动作表单；浮动吸底与动效由 SPA 承接 |
| `BatchEditModal` | `LiteBatchEditModal.svelte` | ⚡ 语义降级 | 服务端批量字段表单与原生提交；弹窗开合、差异预览与校验由 SPA 承接 |
| `CursorListFooter` | `LiteCursorListFooter.svelte` | ✅ 1:1 对齐 | 服务端游标分页页码、已加载数量与上一页/下一页链接 |
| `DataState` | `LiteDataState.svelte` | ✅ 1:1 对齐 | 服务端 loading/empty/error/ready 四态与 role=status 语义 |
| `DataTableShell` | `LiteDataTableShell.svelte` | ✅ 1:1 对齐 | 服务端表格外壳、标题、计数、正文与页脚插槽 |
| `ProFormDependency` | — | 🚫 免适配 | 免适配 (ProForm 字段联动容器) |
| `SecurityEventTable` | `LiteSecurityEventTable.svelte` | ✅ 1:1 对齐 | 服务端安全事件时间、级别、操作者、动作与结果表格 |
| `QueryBuilder` | `LiteFilterBuilder.svelte` | ⚡ 语义降级 | 服务端多条件筛选表单；嵌套分组编辑与运算符联动由 SPA 承接 |
| `DraggableHeader` | — | 🚫 免适配 | 免适配 (表头拖拽排序与列宽调整) |
| `FormDependency` | — | 🚫 免适配 | 免适配 (表单字段联动求值与条件显隐) |
| `FormProvider` | — | 🚫 免适配 | 免适配 (多表单命名协同与跨表单联动上下文) |
| `VirtualList` | — | 🚫 免适配 | 免适配 (窗口虚拟滚动列表) |
| `AudioVisualInspector` | `LiteAudioVisualInspector.svelte` | ⚡ 语义降级 | 服务端媒体元数据、违规标记时间点与扣分表格；播放、拖拽定位与截图由 SPA 承接 |
| `EmployeeOffboardingAuditor` | `LiteEmployeeOffboardingAuditor.svelte` | ⚡ 语义降级 | 服务端离职交接清单、状态与责任人表格；协同勾选与会签由宿主工作流承接 |
| `ExcelImportWizard` | `LiteExcelImportWizard.svelte` | ⚡ 语义降级 | 服务端导入字段规范、模板下载与 multipart 上传表单；浏览器端解析与逐行校验由 SPA 承接 |
| `FeatureFlagStudio` | `LiteFeatureFlagStudio.svelte` | ⚡ 语义降级 | 服务端开关清单、环境与灰度比例表格；模拟推演与一键熔断由 SPA 承接 |
| `GatewayRouteEditor` | `LiteGatewayRouteEditor.svelte` | ⚡ 语义降级 | 服务端路由路径、方法、上游与启用状态表格；规则编辑与灰度发布由 SPA 承接 |
| `I18nStudio` | `LiteI18nStudio.svelte` | ⚡ 语义降级 | 服务端词条键名与源/目标语言对照表；在线热修与增量发布由 SPA 承接 |
| `PivotDrilldownModal` | `LitePivotDrilldown.svelte` | ⚡ 语义降级 | 服务端下钻过滤条件与明细表格；弹窗开合与导出由 SPA 承接 |
| `RealtimeMonitorView` | `LiteRealtimeMonitorView.svelte` | ⚡ 语义降级 | 服务端监控指标与日志快照；实时流、码率刷新与日志吸底由 SPA 承接 |
| `TrafficTopologyInspector` | `LiteTrafficTopologyInspector.svelte` | ⚡ 语义降级 | 服务端节点与边关系表格；SVG 拓扑、交互下钻与高亮由 SPA 承接 |
| `WorkflowDesigner` | `LiteWorkflowDesigner.svelte` | ⚡ 语义降级 | 服务端流程节点有序列表与表格；拖拽编排、连线与条件配置由 SPA 承接 |
| `ConfirmDialogHost` | `LiteConfirmDialog.svelte` | ⚡ 语义降级 | 服务端锚点确认对话框；命令式弹窗队列由 SPA 承接 |
| `NotificationHost` | `LiteNotificationCenter.svelte` | ⚡ 语义降级 | 服务端通知列表与已读链接；命令式弹出队列由 SPA 承接 |
| `GlobalShortcuts` | `LiteHotkeysHelpModal.svelte` | ✅ 1:1 对齐 | 服务端快捷键矩阵；全局事件监听由 SPA 承接 |
| `ApiKeyList` | `LiteSecurityEventTable.svelte` | ⚡ 语义降级 | 服务端密钥名称、权限与过期时间表格；复制、吊销与新建由 SPA 承接 |
| `CoverageMatrix` | `LiteTable.svelte` | ⚡ 语义降级 | 服务端覆盖矩阵表格；筛选与导出由宿主承接 |
| `FeedbackNotice` | `LiteAlert.svelte` | ✅ 1:1 对齐 | 服务端反馈通知条与语义状态 |
| `CreateInferencer` | — | 🚫 免适配 | 免适配 (从数据源生成 ResourceDefinition 的脚手架) |
| `EditInferencer` | — | 🚫 免适配 | 免适配 (从数据源生成 ResourceDefinition 的脚手架) |
| `ListInferencer` | — | 🚫 免适配 | 免适配 (从数据源生成 ResourceDefinition 的脚手架) |
| `ShowInferencer` | — | 🚫 免适配 | 免适配 (从数据源生成 ResourceDefinition 的脚手架) |
| `ResourceInferencer` | — | 🚫 免适配 | 免适配 (从数据源生成 ResourceDefinition 的脚手架) |
| `InferencerPanel` | — | 🚫 免适配 | 免适配 (数据源推断面板与实时预览) |
| `DevframePanel` | — | 🚫 免适配 | 免适配 (前端调试悬浮面板) |
| `AdminLockController` | — | 🚫 免适配 | 免适配 (客户端空闲锁定与倒计时控制器) |
| `InfiniteList` | — | 🚫 免适配 | 免适配 (无限滚动列表) |
| `DevTools` | — | 🚫 免适配 | 免适配 (SPA 调试器) |
| `TableDropdown` | `LiteRowActions.svelte` | ⚡ 语义降级 | 服务端行操作列表；溢出菜单弹层、键盘漫游与复制由 SPA 承接 |
| `Modal` | `LiteModalForm.svelte` | ⚡ 语义降级 | SSR 使用服务端模态表单容器；客户端拖拽、关闭销毁与动画由 SPA 承接 |
| `MicroApp` | `LiteMicroAppFrame.svelte` | ⚡ 语义降级 | SSR 降级为微应用宿主框；远程 HTML/ESM 沙箱挂载与生命周期卸载由 SPA 承接 |
| `ThemeStudio` | — | 🚫 免适配 | 免适配 (客户端实时 OKLCH 感知调色、WCAG 对比度自愈预览与令牌导出工作台) |
| `ThemeDesignLabPanel` | — | 🚫 免适配 | 免适配 (客户端主题设计实验室：五态矩阵、语义令牌导入预览与浏览器主题包导出) |
| `FormDirtyDiffModal` | `LiteVersionDiffViewer.svelte` | ⚡ 语义降级 | SSR 使用字段变更前后对比表；提交前弹窗开合与单字段即时回滚由 SPA 承接 |

### WIDGETS

| UI 组件 (SPA) | Lite 对应组件 (SSR) | 对齐状态 | 降级策略 / 承接方案 |
|---|---|:---:|---|
| `DashboardView` | `LiteMetricStrip.svelte` | ⚡ 语义降级 | Lite 使用服务端指标条和原生链接；查询、聚合和权限由宿主承接 |
| `StatsCard` | `LiteStatsCard.svelte` | ✅ 1:1 对齐 | 指标卡片与趋势徽章 |
| `MetricStrip` | `LiteMetricStrip.svelte` | ✅ 1:1 对齐 | 服务端指标条、趋势与原生链接 |
| `AnomalyBadge` | `widgets/LiteAnomalyBadge.svelte` | ✅ 1:1 对齐 | 异常状态高亮徽章 |
| `Badge` | `LiteBadge.svelte` | ✅ 1:1 对齐 | 语义状态徽章与原生链接承接 |
| `Tag` | `LiteTag.svelte` | ⚡ 语义降级 | Lite 使用服务端渲染标签与可选删除链接；可选中交互由宿主表单承接 |
| `BarChart` | `widgets/LiteBarChart.svelte` | ⚡ 语义降级 | 降级为 CSS 柱状图或数据明细表格 |
| `LineChart` | `widgets/LiteLineChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接 |
| `PieChart` | `widgets/LitePieChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接 |
| `PresenceAvatarGroup` | `LitePresenceAvatarGroup.svelte` | ✅ 1:1 对齐 | 服务端头像栈、在线/编辑/空闲状态、+N 溢出与可选头像；点击回调由 SPA 承接 |
| `GanttChart` | `LiteGanttChart.svelte` | ⚡ 语义降级 | 共享有界时间线校验；Lite 原生表格与链接恢复，SPA 交互选择与回调，不含依赖/工作日历/自动排程引擎 |
| `OfflineSyncBanner` | `LiteOfflineSyncBanner.svelte` | ✅ 1:1 对齐 | 离线状态感知与变更队列同步栏 |
| `Image` | `LiteImage.svelte` | ⚡ 语义降级 | 原生 img、链接与无图占位；图片加载失败回退由服务端或浏览器承接 |
| `ImagePreview` | `LiteImagePreview.svelte` | ⚡ 语义降级 | 静态缩略图与下载链接；缩放、旋转和弹窗由 SPA 提供 |
| `VideoPlayer` | `LiteVideoPlayer.svelte` | ⚡ 语义降级 | 原生 video/audio controls、字幕轨与下载链接；不加载 Vidstack 客户端播放器 |
| `QRCode` | `LiteQRCode.svelte` | ✅ 1:1 对齐 | 服务端 SVG 二维码，与 UI 共用 qrcode 编码器 |
| `Calendar` | `LiteCalendar.svelte` | ⚡ 语义降级 | 服务端月份快照、日期链接与事件列表；无客户端月切换 |
| `Carousel` | `LiteCarousel.svelte` | ✅ 1:1 对齐 | CSS scroll-snap 轮播：当前幻灯片由 index 服务端标记（data-current/aria-current），编号链接用于切换；自动播放与手势由宿主承接 |
| `Timeline` | `LiteTimeline.svelte` | ✅ 1:1 对齐 | 服务端时间线列表与语义色标记 |
| `Statistic` | `LiteStatistic.svelte` | ✅ 1:1 对齐 | 服务端数字格式化、前后缀与趋势 |
| `Countdown` | `LiteCountdown.svelte` | ⚡ 语义降级 | 服务端剩余时间快照与截止时间；实时倒计时由 SPA 承接 |
| `StatusBadge` | `LiteStatusBadge.svelte` | ✅ 1:1 对齐 | 状态到语义徽章的映射 |
| `ItemList` | `LiteItemList.svelte` | ✅ 1:1 对齐 | 语义列表、说明与右侧元信息 |
| `Skeleton` | `LiteSkeleton.svelte` | ✅ 1:1 对齐 | 静态占位骨架与加载语义 |
| `Spin` | `LiteSpin.svelte` | ✅ 1:1 对齐 | CSS 加载指示器与 aria-busy |
| `Progress` | `LiteProgress.svelte` | ✅ 1:1 对齐 | 原生 progress 与语义色 |
| `MediaThumbnail` | `LiteMediaThumbnail.svelte` | ✅ 1:1 对齐 | 媒体缩略图与访问性标签 |
| `LiveIndicator` | `LiteRealtimeStatus.svelte` | ✅ 1:1 对齐 | 连接状态徽章（connected/connecting/disconnected）、资源与最近事件详情、可选刷新链接 |
| `AreaChart` | `LiteAreaChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接 |
| `ScatterChart` | `LiteScatterChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接 |
| `RadarChart` | `LiteRadarChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接 |
| `GaugeChart` | `LiteGaugeChart.svelte` | ⚡ 语义降级 | 服务端渲染当前值、范围、目标与阈值数据表；半圆/速度表弧线、指针与动画由 SPA 承接 |
| `FunnelChart` | `LiteFunnelChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接 |
| `HeatmapChart` | `LiteHeatmapChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接 |
| `WaterfallChart` | `LiteWaterfallChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接 |
| `RoseChart` | `LiteRoseChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接 |
| `DonutChart` | `LiteDonutChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 图形 + 可访问数据表；tooltip/缩放/图例切换等交互由 SPA 承接 |
| `TrendIndicator` | `LiteTrendIndicator.svelte` | ✅ 1:1 对齐 | 服务端计算涨跌幅、方向、前缀/后缀与反向语义色；无客户端状态 |
| `MetricGrid` | `LiteMetricGrid.svelte` | ⚡ 语义降级 | 服务端网格、标题、加载骨架、空态与指标卡；自定义操作插槽和任意子组件由宿主服务端渲染 |
| `OrgChart` | `LiteOrgChart.svelte` | ⚡ 语义降级 | 服务端层级表格与部门/职位信息；节点点击、缩放和图形连线由 SPA 承接 |
| `KpiCard` | `LiteKpiCard.svelte` | ⚡ 语义降级 | 服务端静态指标数值、同环比胶囊、SVG 迷你走势与目标进度条；骨架过渡与动态动画由 SPA 承接 |
| `ConversionFunnel` | `LiteConversionFunnel.svelte` | ⚡ 语义降级 | 服务端业务漏斗转化各阶段数值与留存率统计；动态流向动效由 SPA 承接 |
| `SankeyChart` | `LiteSankeyChart.svelte` | ⚡ 语义降级 | 服务端节点来源与去向列表权重展示；SVG 贝塞尔流向图由 SPA 承接 |
| `ClusterTopologyGraph` | `LiteClusterTopologyGraph.svelte` | ⚡ 语义降级 | 服务端三层集群微服务节点矩阵展示；SVG 连线动效与交互下钻由 SPA 承接 |
| `PlanUsageQuotaBar` | `LitePlanUsageQuotaBar.svelte` | ⚡ 语义降级 | 服务端多配额用量进度条、重置周期与超额状态提示；升级套餐引导由 SPA 承接 |
| `PeriodComparisonCard` | `LitePeriodComparisonCard.svelte` | ⚡ 语义降级 | 服务端指标数值与环比/同比变动幅度胶囊展示；动态图表下钻由 SPA 承接 |
| `TenantQuotasMatrix` | `LiteTenantQuotasMatrix.svelte` | ⚡ 语义降级 | 服务端多租户各资源配额水位进度条；配额申请与升级由 SPA 承接 |
| `PivotMatrix` | `LitePivotMatrix.svelte` | ⚡ 语义降级 | 服务端多维交叉聚合矩阵静态表格；动态拖拽切片与热力色阶由 SPA 承接 |
| `GeoScatterMap` | `LiteGeoScatterMap.svelte` | ⚡ 语义降级 | 服务端大区分布散点卡片矩阵与排行榜；SVG 交互下钻由 SPA 承接 |
| `ElectronicSealStamp` | `LiteElectronicSealStamp.svelte` | ⚡ 语义降级 | 服务端企业防伪电子印章矢量展示与审核标记；动态签署由 SPA 承接 |
| `SystemCapacityForecastCard` | `LiteSystemCapacityForecastCard.svelte` | ⚡ 语义降级 | 服务端资源容量耗尽倒计时与用量进度条展示；客户端趋势线性拟合折线图由 SPA 承接 |
| `DashboardGridLayout` | `LiteDashboardGridLayout.svelte` | ⚡ 语义降级 | 服务端 12 栅格自适应小部件排版；客户端自由拖拽、伸缩与吸附由 SPA 承接 |
| `DashboardLayoutStorage` | `LiteDashboardLayoutStorage.svelte` | ⚡ 语义降级 | 服务端大屏排版预设方案卡片与角色列表；客户端另存与 JSON 导入导出由 SPA 承接 |
| `ChartAnnotationOverlay` | `LiteChartAnnotationOverlay.svelte` | ⚡ 语义降级 | 服务端大促/故障/发布大事件时间线列表；客户端图表绝对定位垂直标记线与图钉交互由 SPA 承接 |
| `ProSkeleton` | `LiteSkeleton.svelte` | ✅ 1:1 对齐 | 服务端结构化占位骨架（list/show/form/text）与 aria-busy 加载语义 |
| `BulletChart` | `widgets/LiteBulletChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 子弹目标图 + 可访问数据表 |
| `DualAxesChart` | `widgets/LiteDualAxesChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 双轴柱折混合图 + 可访问数据表 |
| `RadialBarChart` | `widgets/LiteRadialBarChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 同心圆环图 + 可访问数据表 |
| `LiquidChart` | `widgets/LiteLiquidChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 水波填充进度图 |
| `BoxPlotChart` | `widgets/LiteBoxPlotChart.svelte` | ⚡ 语义降级 | 服务端五数概括箱线图与可访问数据表；tooltip、异常点筛选与缩放由 SPA 承接 |
| `BubbleChart` | `widgets/LiteBubbleChart.svelte` | ⚡ 语义降级 | 服务端气泡散点图与可访问数据表；tooltip、图例切换与缩放由 SPA 承接 |
| `CalendarHeatmapChart` | `widgets/LiteCalendarHeatmapChart.svelte` | ⚡ 语义降级 | 服务端日历热力格子与可访问数据表；周切换、月份导航与 tooltip 由 SPA 承接 |
| `CandlestickChart` | `widgets/LiteCandlestickChart.svelte` | ⚡ 语义降级 | 服务端 K 线蜡烛图与可访问数据表；十字光标、缩放与区间选择由 SPA 承接 |
| `ChordChart` | `widgets/LiteChordChart.svelte` | ⚡ 语义降级 | 服务端节点占比与流向关系表；SVG 弦图弧线与悬停高亮由 SPA 承接 |
| `GraphChart` | `widgets/LiteGraphChart.svelte` | ⚡ 语义降级 | 服务端节点清单与边关系表；力导向布局、拖拽与点击下钻由 SPA 承接 |
| `HistogramChart` | `widgets/LiteHistogramChart.svelte` | ⚡ 语义降级 | 服务端分箱计数柱状图与可访问数据表；分箱数交互调整与 tooltip 由 SPA 承接 |
| `SunburstChart` | `widgets/LiteSunburstChart.svelte` | ⚡ 语义降级 | 服务端层级占比缩进列表与可访问数据表；环形下钻与悬停高亮由 SPA 承接 |
| `TreemapChart` | `widgets/LiteTreemapChart.svelte` | ⚡ 语义降级 | 服务端比例矩形与可访问数据表；矩形下钻、缩放与 tooltip 由 SPA 承接 |
| `WordCloudChart` | `widgets/LiteWordCloudChart.svelte` | ⚡ 语义降级 | 服务端词频字号排布与可访问数据表；碰撞布局动画与 tooltip 由 SPA 承接 |
| `ChartInteractiveOverlay` | — | 🚫 免适配 | 免适配 (客户端悬停十字准星与平移缩放控制器) |
| `GeoMapChart` | `widgets/LiteChartTable.svelte` | ⚡ 语义降级 | 服务端地区指标数据表降级；矢量地图缩放与区域高亮由 SPA 承接 |
| `StockChart` | `widgets/LiteCandlestickChart.svelte` | ⚡ 语义降级 | 服务端 K 线与成交量表格快照；交互式缩放与 MA 指标线由 SPA 承接 |
| `TinySparkline` | `widgets/LiteLineChart.svelte` | ⚡ 语义降级 | 服务端内联迷你趋势图与摘要数值 |
| `TinyLine` | `widgets/LiteLineChart.svelte` | ⚡ 语义降级 | 服务端内联迷你折线图与摘要数值 |
| `TinyArea` | `widgets/LiteAreaChart.svelte` | ⚡ 语义降级 | 服务端内联迷你面积图与摘要数值 |
| `TinyColumn` | `widgets/LiteBarChart.svelte` | ⚡ 语义降级 | 服务端内联迷你柱状图与摘要数值 |
| `RingProgress` | `widgets/LiteRadialBarChart.svelte` | ⚡ 语义降级 | SSR 内联 SVG 环形进度条 |
| `BidirectionalBarChart` | `widgets/LiteBarChart.svelte` | ⚡ 语义降级 | 服务端正负对比柱状数据表与对称条形降级 |
| `ViolinChart` | `widgets/LiteBoxPlotChart.svelte` | ⚡ 语义降级 | 服务端分位数摘要箱线表格降级；核密度轮廓曲线由 SPA 承接 |
| `MarimekkoChart` | `widgets/LiteBarChart.svelte` | ⚡ 语义降级 | 服务端二维占比汇总表格降级；等面积嵌块由 SPA 承接 |
| `DecompositionTreeChart` | `widgets/LiteGraphChart.svelte` | ⚡ 语义降级 | 服务端层级拆解节点表格降级；路径展开交互由 SPA 承接 |
| `FacetChart` | `widgets/LiteChartTable.svelte` | ⚡ 语义降级 | 服务端分组分面明细数据表降级；多视图联动画布由 SPA 承接 |
| `NumberRoll` | `LiteNumberRoll.svelte` | ✅ 1:1 对齐 | 服务端数字千分位、小数位与前后缀静态格式化；滚动动画由 SPA 承接 |
| `QuotaProgressBar` | `LiteQuotaProgressBar.svelte` | ✅ 1:1 对齐 | 服务端用量、总量、百分比与阈值状态进度条，保留原生 progressbar 语义 |
| `UsageCard` | `LiteUsageCard.svelte` | ✅ 1:1 对齐 | 服务端套餐、续费日期与各项用量百分比表格 |
| `StatisticCardGroup` | `LiteStatisticCardGroup.svelte` | ✅ 1:1 对齐 | 服务端指标卡分组容器与列数标记 |
| `Marquee` | `LiteMarquee.svelte` | ⚡ 语义降级 | 服务端滚动内容列表；动画播放与暂停由 SPA 承接 |
| `EmptyState` | `LiteEmptyState.svelte` | ✅ 1:1 对齐 | 服务端空态图标/文案与可选操作链接 |
| `StatusIllustration` | `LiteEmptyState.svelte` | ⚡ 语义降级 | 服务端空态/结果页由 LiteEmptyState 与 LiteResult 渲染文案或静态图片链接 |
| `CheckableTag` | `LiteTag.svelte` | ⚡ 语义降级 | 服务端标签与删除链接；可选中切换由宿主原生表单承接 |
| `StatisticCard` | `LiteStatsCard.svelte` | ✅ 1:1 对齐 | 服务端指标卡、趋势与说明文本 |
| `StatusPill` | `LiteStatusBadge.svelte` | ✅ 1:1 对齐 | 服务端状态到语义徽章的映射 |
| `MetricBlock` | `LiteStatsCard.svelte` | ✅ 1:1 对齐 | 复用服务端指标卡、趋势与说明 |
| `ChartContainer` | `LiteWidgetContainer.svelte` | ✅ 1:1 对齐 | 复用服务端图表外壳、更新时间与加载/错误态 |
| `StatisticTimer` | `LiteStatistic.svelte` | ✅ 1:1 对齐 | 服务端静态统计值与前后缀；实时计时刷新由 SPA 承接 |
| `FileList` | `LiteFileList.svelte` | ✅ 1:1 对齐 | 服务端文件名、类型、大小、更新时间与下载链接表格 |
| `ImagePreviewGroup` | `LiteImagePreview.svelte` | ⚡ 语义降级 | 服务端缩略图与下载链接；缩放、旋转与画廊切换由 SPA 承接 |
| `TopProgressBar` | `LiteProgress.svelte` | ✅ 1:1 对齐 | 服务端路由进度条快照 |
| `EvidenceCard` | `LiteStatsCard.svelte` | ✅ 1:1 对齐 | 服务端证据摘要卡与指标 |
| `TeamCard` | `LiteStatsCard.svelte` | ✅ 1:1 对齐 | 服务端团队摘要卡与成员指标 |
| `IntegrationCard` | `LiteStatsCard.svelte` | ✅ 1:1 对齐 | 服务端集成摘要卡与状态 |
| `ProjectCard` | `LiteStatsCard.svelte` | ✅ 1:1 对齐 | 服务端项目摘要卡与进度 |
| `NetworkUserCard` | `LiteStatsCard.svelte` | ✅ 1:1 对齐 | 服务端用户摘要卡与关系状态 |
| `MediaPlayer` | `LiteVideoPlayer.svelte` | ⚡ 语义降级 | 服务端原生 video/audio controls 与字幕轨；播放器功能由浏览器承接 |
| `AnimatedCounter` | `LiteStatistic.svelte` | ✅ 1:1 对齐 | 服务端静态统计值；数字滚动动画由 SPA 承接 |
| `ChartTooltip` | — | 🚫 免适配 | 免适配 (鼠标悬浮提示属客户端交互) |
| `ListItem` | `LiteItemList.svelte` | ✅ 1:1 对齐 | 组合式列表项，共享 LiteItemList 语义列表行结构 |
| `ListItemMeta` | `LiteItemList.svelte` | ✅ 1:1 对齐 | 列表项标题、头像与描述元信息区 |
| `VennChart` | `widgets/LitePieChart.svelte` | ⚡ 语义降级 | SSR 使用数据摘要与无 JS 数据表；集合交叠 SVG 视图与交互由 SPA 承接 |
| `TinyProgress` | `LiteProgress.svelte` | ⚡ 语义降级 | SSR 降级为原生 <progress> 迷你进度条；动态主题颜色与 Tooltip 由 SPA 承接 |
| `ParallelChart` | `LiteTable.svelte` | ⚡ 语义降级 | SSR 降级为多维指标表格；平行坐标多轴刷选交互由 SPA 承接 |
| `OrganizationGraph` | `LiteTable.svelte` | ⚡ 语义降级 | SSR 降级为组织层级列表；交互式缩放折叠组织图由 SPA 承接 |
| `ComboChart` | `widgets/LiteBarChart.svelte` | ⚡ 语义降级 | SSR 使用柱线摘要表；双轴柱线组合视图与缩放刷选由 SPA 承接 |
| `TimelineItem` | `LiteAuditLog.svelte` | ⚡ 语义降级 | SSR 使用语义有序时间线列表；声明式节点上下文由 SPA 承接 |
| `SkeletonImage` | `LiteMediaThumbnail.svelte` | ⚡ 语义降级 | SSR 直接渲染服务端占位容器；脉冲骨架由 SPA 承接 |
| `SkeletonNode` | `LiteDataState.svelte` | ⚡ 语义降级 | SSR 直接渲染服务端占位容器；脉冲节点由 SPA 承接 |
| `ChartTooltipContent` | — | 🚫 免适配 | 免适配 (鼠标悬浮图表提示内容插槽属客户端交互) |
| `ChartLegendContent` | — | 🚫 免适配 | 免适配 (图表图例交互切换插槽属客户端增强) |
| `LayerChartContainer` | — | 🚫 免适配 | 免适配 (可选 LayerChart v2 生态图表容器适配层) |
| `LayerChartTooltip` | — | 🚫 免适配 | 免适配 (可选 LayerChart v2 悬浮提示适配层) |
| `EChart` | — | 🚫 免适配 | 免适配 (可选 ECharts 客户端渲染引擎适配组件) |
| `PictorialBarChart` | `widgets/LiteBarChart.svelte` | ⚡ 语义降级 | SSR 降级为柱状摘要表；象形符号 SVG 重复裁切渲染由 SPA 承接 |
| `LayerScatterChart` | — | 🚫 免适配 | 免适配 (可选 LayerChart v2 散点图容器适配层) |
| `LayerRadarChart` | — | 🚫 免适配 | 免适配 (可选 LayerChart v2 雷达图容器适配层) |
| `LayerDualAxesChart` | — | 🚫 免适配 | 免适配 (可选 LayerChart v2 双轴图容器适配层) |
| `Chart` | `widgets/LiteChartTable.svelte` | ⚡ 语义降级 | 统一多图型分发容器；SSR 降级为可访问数据摘要表，客户端按 type 无损路由至 7 类 SVG 图表组件 |

### FIELDS

| UI 组件 (SPA) | Lite 对应组件 (SSR) | 对齐状态 | 降级策略 / 承接方案 |
|---|---|:---:|---|
| `RelationPicker` | `fields/LiteRelationField.svelte` | ⚡ 语义降级 | Lite 使用原生关联选择或详情链接；服务端负责查询和授权 |
| `FileUpload` | `LiteFileUpload.svelte` | ✅ 1:1 对齐 | 原生 <input type="file">（accept/multiple/required 透传）+ multipart POST，服务端校验；进度、取消与重试属客户端增强 |
| `TextField` | `LiteTextField.svelte` | ✅ 1:1 对齐 | 按值域选择原生 input（text/time/datetime-local/color/email/url/tel）；非 hex 颜色回退 text |
| `NumberField` | `LiteNumberField.svelte` | ✅ 1:1 对齐 | 原生 <input type="number"> |
| `BooleanField` | `LiteBooleanField.svelte` | ✅ 1:1 对齐 | 原生 <input type="checkbox"> |
| `DateField` | `LiteDateField.svelte` | ✅ 1:1 对齐 | 原生 <input type="date">（datetime 字段用 datetime-local），透传 dateInput 的 min/max/step 且不做 UTC 平移 |
| `DateRangeField` | `LiteDateRangeField.svelte` | ✅ 1:1 对齐 | 区间展示与双 date 输入 |
| `SelectField` | `LiteSelectField.svelte` | ✅ 1:1 对齐 | 原生 <select> |
| `MultiSelectField` | `LiteMultiSelectField.svelte` | ✅ 1:1 对齐 | 原生 <select multiple> |
| `RelationField` | `LiteRelationField.svelte` | ✅ 1:1 对齐 | 原生 <select> 或外键关联跳转 |
| `TagField` | `LiteTagField.svelte` | ✅ 1:1 对齐 | 每个标签一个同名原生输入（服务端 getAll 解析为数组，兼容历史逗号值）与徽章展示 |
| `EmailField` | `LiteEmailField.svelte` | ✅ 1:1 对齐 | 原生 mailto 链接与 text 输入 |
| `UrlField` | `LiteUrlField.svelte` | ✅ 1:1 对齐 | 原生 <a> 链接与 text 输入 |
| `PhoneField` | `LitePhoneField.svelte` | ✅ 1:1 对齐 | 原生 tel 链接与 tel 输入 |
| `CurrencyField` | `LiteCurrencyField.svelte` | ✅ 1:1 对齐 | Intl 格式化与数值输入 |
| `PercentField` | `LitePercentField.svelte` | ✅ 1:1 对齐 | 百分比格式化与纯 CSS 进度条 |
| `RatingField` | `LiteRatingField.svelte` | ✅ 1:1 对齐 | Unicode 星级字符与数值输入 |
| `AvatarField` | `LiteAvatarField.svelte` | ✅ 1:1 对齐 | 纯 CSS 头像、首字母占位与在线状态点 |
| `FileField` | `LiteFileField.svelte` | ✅ 1:1 对齐 | 原生 <input type="file"> |
| `ImageField` | `LiteImageField.svelte` | ✅ 1:1 对齐 | 媒体缩略图与 URL 输入 |
| `ArrayField` | `LiteArrayField.svelte` | ✅ 1:1 对齐 | 嵌套表格/Fieldset 与服务端索引解析 |
| `JsonField` | `LiteJsonField.svelte` | ✅ 1:1 对齐 | JSON 格式化与原生 Textarea |
| `CopyField` | `LiteCopyField.svelte` | ✅ 1:1 对齐 | 可选中等宽文本展示 |
| `CodeField` | `LiteCodeField.svelte` | ✅ 1:1 对齐 | 服务端 <pre><code> 展示（含语言徽标与 maxHeight）与原生 Textarea 编辑；剪贴板复制为客户端增强，数据契约一致 |
| `MarkdownField` | `LiteMarkdownField.svelte` | ✅ 1:1 对齐 | 原生 Textarea 编辑 + 服务端渲染 Markdown 预览（标题/列表/引用/代码/强调/安全链接）；工具栏与分屏属客户端增强 |
| `RichTextField` | `LiteRichTextField.svelte` | ⚡ 语义降级 | 服务端白名单渲染只读富文本 + Textarea 编辑源码；WYSIWYG 工具栏与所见即所得编辑由 SPA 承接 |
| `TreeSelect` | `fields/LiteTreeSelect.svelte` | ✅ 1:1 对齐 | 原生层级缩进 <select> 与单选/多选 |
| `Cascader` | `fields/LiteCascader.svelte` | ✅ 1:1 对齐 | 路径展开原生 <select> 与格式化展示 |
| `Transfer` | `LiteTransfer.svelte` | ✅ 1:1 对齐 | 双列复选框/列表与左右转移 POST 表单 |
| `DynamicFormList` | `LiteDynamicFormList.svelte` | ✅ 1:1 对齐 | 子表单卡片/表格与服务端索引数组解析 |
| `DatePicker` | `fields/LiteDateField.svelte` | ✅ 1:1 对齐 | 原生 <input type="date"> 保留日期值域与 min/max/step；弹层日历与快捷预设属客户端增强 |
| `DateRangePicker` | `fields/LiteDateRangeField.svelte` | ✅ 1:1 对齐 | 双原生 <input type="date"> 保留区间数据契约；区间顺序与时区由宿主校验，弹层日历属客户端增强 |
| `TimePicker` | `fields/LiteTextField.svelte` | ✅ 1:1 对齐 | 原生 <input type="time"> 保留时间值域；时区解释与业务步进由宿主承接 |
| `DateTimePicker` | `fields/LiteTextField.svelte` | ✅ 1:1 对齐 | 原生 <input type="datetime-local"> 保留本地时刻值域；时区与消歧规则由宿主承接 |
| `RadioGroup` | `LiteSelectField.svelte` | ✅ 1:1 对齐 | 原生 <select> 承载同一枚举互斥值，服务端按资源契约校验枚举；单选按钮呈现属客户端增强 |
| `TagsInput` | `fields/LiteTagField.svelte` | ✅ 1:1 对齐 | 每个标签一个同名原生输入、留空即删除，服务端解析为数组；数量与取值校验由宿主承接 |
| `Slider` | `fields/LiteNumberField.svelte` | ✅ 1:1 对齐 | 原生 <input type="number"> 保留 min/max/step 数值契约；拖动滑杆属客户端增强 |
| `RangeSlider` | `fields/LiteNumberField.svelte` | ✅ 1:1 对齐 | 两个原生 number 输入保留上下界与 step 契约；区间完整性由宿主校验，拖动属客户端增强 |
| `ColorPicker` | `fields/LiteTextField.svelte` | ✅ 1:1 对齐 | 原生 <input type="color">（非 hex 存量值回退 text）；品牌白名单与透明度由宿主承接 |
| `Rate` | `fields/LiteRatingField.svelte` | ✅ 1:1 对齐 | 原生 number 输入（min/max/step）+ 星级展示，保留评分契约；星标点选属客户端增强 |
| `ImageCropper` | `LiteImageCropper.svelte` | ✅ 1:1 对齐 | 图片缩放与裁剪参数表单 |
| `JsonSchemaForm` | `LiteJsonSchemaForm.svelte` | ✅ 1:1 对齐 | JSON Schema 动态表单生成 |
| `MentionsInput` | `LiteMentionsInput.svelte` | ✅ 1:1 对齐 | @与#智能提及输入框 |
| `SignaturePad` | `LiteSignaturePad.svelte` | ⚡ 语义降级 | SSR 承接已签署图片的上传、替换与预览；canvas 手写、撤销、清空及 PNG/SVG 导出由 SPA 承接 |
| `OtpInput` | `LiteOtpInput.svelte` | ✅ 1:1 对齐 | 原生一次性验证码输入与长度约束 |
| `AutoComplete` | `LiteAutoComplete.svelte` | ⚡ 语义降级 | 原生 input + datalist 建议；异步查询和键盘弹层由 SPA 承接 |
| `CronExpressionBuilder` | `LiteCronExpressionBuilder.svelte` | ⚡ 语义降级 | 服务端 cron 文本、预设与原生 POST；可视化分段编辑和实时回显由 SPA 承接 |
| `VirtualTreeSelect` | `LiteVirtualTreeSelect.svelte` | ⚡ 语义降级 | 原生层级 select 保留选项与单选/多选值；虚拟滚动、搜索和异步展开由 SPA 承接 |
| `FormulaField` | `LiteFormulaField.svelte` | ⚡ 语义降级 | 服务端公式计算结果与标签展示；沙箱动态表达式推算与手动覆盖由 SPA 承接 |
| `useFormulaEngine` | — | 🚫 免适配 | 免适配 (客户端公式求值引擎) |
| `CheckboxGroup` | `LiteCheckboxGroup.svelte` | ✅ 1:1 对齐 | 原生 <fieldset> + 同名 <input type="checkbox"> 提交多选数组，服务端 getAll 解析；全选快捷逻辑属客户端增强 |
| `ProFormCaptcha` | `LiteForm.svelte` | ⚡ 语义降级 | 服务端原生验证码文本输入与表单提交，客户端倒计时重发由 SPA 承接 |
| `ValueEnumDisplay` | `LiteValueEnumBadge.svelte` | ✅ 1:1 对齐 | 服务端状态圆点徽章与语义文本映射（valueEnum） |
| `CheckCard` | `LiteCheckCard.svelte` | ✅ 1:1 对齐 | 服务端卡片式勾选项，原生 checkbox 提交与禁用态 |
| `CheckCardGroup` | `LiteCheckCardGroup.svelte` | ✅ 1:1 对齐 | 服务端 fieldset 分组与同名 checkbox 多选，服务端 getAll 解析 |
| `InputGroup` | `LiteInputGroup.svelte` | ✅ 1:1 对齐 | 服务端输入组容器与可访问分组名称 |
| `InputSearch` | `LiteSearch.svelte` | ⚡ 语义降级 | 服务端原生 GET 搜索表单；输入联想与即时提交由 SPA 承接 |
| `UploadField` | `LiteFileUpload.svelte` | ✅ 1:1 对齐 | 原生 file input 与 multipart POST，accept/multiple 透传 |
| `PasswordInput` | `LitePasswordInput.svelte` | ✅ 1:1 对齐 | 服务端原生 password input 与错误回显；可见性切换由 SPA 承接 |
| `MoneyInput` | `LiteMoneyInput.svelte` | ✅ 1:1 对齐 | 服务端 number input、币种前缀、min/max/step 透传 |
| `NumberInput` | `LiteNumberInput.svelte` | ✅ 1:1 对齐 | 服务端原生 number input 与 min/max/step 约束 |
| `NumericInput` | `LiteNumberInput.svelte` | ✅ 1:1 对齐 | 复用服务端原生 number input |
| `PercentInput` | `LitePercentInput.svelte` | ✅ 1:1 对齐 | 服务端 0-100 number input 与百分号后缀 |
| `PhoneInput` | `LitePhoneInput.svelte` | ✅ 1:1 对齐 | 服务端原生 tel input 与 tel 自动填充提示 |
| `DigitRangeInput` | `LiteDigitRangeInput.svelte` | ✅ 1:1 对齐 | 服务端双 number input 数值区间与各自 name 提交 |
| `DigitRangeField` | `LiteDigitRangeInput.svelte` | ✅ 1:1 对齐 | 复用服务端双 number input 数值区间 |
| `DateRangeInput` | `LiteDateRangeInput.svelte` | ✅ 1:1 对齐 | 服务端双 date input 区间与 min/max 透传 |
| `DateTimeInput` | `LiteDateTimeInput.svelte` | ✅ 1:1 对齐 | 服务端原生 datetime-local input |
| `TimePickerPanel` | `LiteTimeInput.svelte` | ⚡ 语义降级 | 服务端原生 time input；弹层选择面板与 12/24 小时切换由 SPA 承接 |
| `TimeRangePicker` | `LiteTimeRangePicker.svelte` | ✅ 1:1 对齐 | 服务端双 time input 时间区间与各自 name 提交 |
| `ComboboxField` | `LiteComboboxInput.svelte` | ⚡ 语义降级 | 服务端 input + datalist 建议；异步查询、远程分页与键盘弹层由 SPA 承接 |
| `RichSelect` | `LiteComboboxInput.svelte` | ⚡ 语义降级 | 服务端 input + datalist 建议；富选项渲染与远程加载由 SPA 承接 |
| `RadioItem` | `LiteRadioItem.svelte` | ✅ 1:1 对齐 | 服务端原生 radio input、名称分组与禁用态 |
| `ImportDropzone` | `LiteImportDropzone.svelte` | ⚡ 语义降级 | 服务端原生 file input、accept/multiple 透传与模板下载；拖拽与大文件分片由 SPA 承接 |
| `DateTimeRangePicker` | `LiteDateTimeRangePicker.svelte` | ✅ 1:1 对齐 | 服务端双 datetime-local input 区间与各自 name 提交 |
| `FormItem` | `LiteFormItem.svelte` | ✅ 1:1 对齐 | 服务端标签、必填标记、帮助文本与错误回显容器 |
| `ProFormFieldSet` | `LiteProFormFieldSet.svelte` | ✅ 1:1 对齐 | 服务端 fieldset/legend 字段分组与水平/垂直排列 |
| `ProForm` | `LiteForm.svelte` | ⚡ 语义降级 | 服务端原生 POST 表单容器；响应式栅格、syncToUrl 与只读描述视图由 SPA 承接 |
| `ProFormFieldShell` | `LiteFormItem.svelte` | ✅ 1:1 对齐 | 服务端表单字段标签、校验错误回显与宽度容器 |
| `ProFormText` | `fields/LiteTextField.svelte` | ✅ 1:1 对齐 | 服务端文本输入框 |
| `ProFormPassword` | `LitePasswordInput.svelte` | ✅ 1:1 对齐 | 服务端密码输入框 |
| `ProFormTextArea` | `fields/LiteTextField.svelte` | ⚡ 语义降级 | 服务端文本域与多行文本回退 |
| `ProFormDigit` | `fields/LiteNumberField.svelte` | ✅ 1:1 对齐 | 服务端数字输入框 |
| `ProFormDigitRange` | `LiteDigitRangeInput.svelte` | ✅ 1:1 对齐 | 服务端数字区间双输入框 |
| `ProFormMoney` | `fields/LiteCurrencyField.svelte` | ✅ 1:1 对齐 | 服务端金额输入与币种显示 |
| `ProFormSelect` | `fields/LiteSelectField.svelte` | ⚡ 语义降级 | 服务端下拉选择器；远程字典检索与标签多选由 SPA 承接 |
| `ProFormTreeSelect` | `fields/LiteTreeSelect.svelte` | ⚡ 语义降级 | 服务端扁平/层级缩进树选择；异步树展开由 SPA 承接 |
| `ProFormCascader` | `fields/LiteCascader.svelte` | ⚡ 语义降级 | 服务端路径分隔级联下拉；多栏联级面板由 SPA 承接 |
| `ProFormRadio` | `fields/LiteSelectField.svelte` | ✅ 1:1 对齐 | 服务端原生互斥选择器（兼容 Radio 枚举值域） |
| `ProFormCheckbox` | `LiteCheckboxGroup.svelte` | ✅ 1:1 对齐 | 服务端原生复选框组 |
| `ProFormSwitch` | `fields/LiteBooleanField.svelte` | ✅ 1:1 对齐 | 服务端布尔开关控件 |
| `ProFormDatePicker` | `fields/LiteDateField.svelte` | ⚡ 语义降级 | 服务端原生日期输入框；周/季/年面板由 SPA 承接 |
| `ProFormDateTimePicker` | `LiteDateTimeInput.svelte` | ✅ 1:1 对齐 | 服务端日期时间输入 |
| `ProFormDateRangePicker` | `fields/LiteDateRangeField.svelte` | ✅ 1:1 对齐 | 服务端起止日期范围输入 |
| `ProFormTimePicker` | `LiteTimeInput.svelte` | ✅ 1:1 对齐 | 服务端时间输入 |
| `ProFormUploadButton` | `LiteFileUpload.svelte` | ⚡ 语义降级 | 服务端原生文件上传 input；分片进度与预览列表由 SPA 承接 |
| `ProFormUploadDragger` | `LiteFileUpload.svelte` | ⚡ 语义降级 | 服务端原生文件上传；拖拽区与异步队列由 SPA 承接 |
| `ProFormSlider` | `fields/LiteNumberField.svelte` | ✅ 1:1 对齐 | 服务端原生 min/max/step 数值输入 |
| `ProFormRate` | `fields/LiteRatingField.svelte` | ✅ 1:1 对齐 | 服务端评分控件 |
| `ProFormColorPicker` | `fields/LiteTextField.svelte` | ✅ 1:1 对齐 | 服务端原生颜色选择器 |
| `ProFormSegmented` | `LiteTabs.svelte` | ✅ 1:1 对齐 | 服务端分段控制器 |
| `ProFormOtp` | `LiteOtpInput.svelte` | ⚡ 语义降级 | 服务端一次性验证码输入；ProForm 上下文校验由 SPA 承接 |
| `ProFormTags` | `fields/LiteTagField.svelte` | ⚡ 语义降级 | 服务端标签字段复用原生同名输入；ProForm 上下文与拖拽排序由 SPA 承接 |
| `ProFormTransfer` | `LiteTransfer.svelte` | ⚡ 语义降级 | 服务端双列转移表单；ProForm 上下文与过滤分页由 SPA 承接 |
| `FieldRenderer` | `LiteShowField.svelte` | ⚡ 语义降级 | 服务端只读字段值渲染；行内编辑与动态控件切换由 SPA 承接 |
| `Form` | `LiteForm.svelte` | ✅ 1:1 对齐 | 复用服务端原生 POST 表单、字段契约与服务端错误回显 |
| `SettingsFieldRow` | `LiteFormItem.svelte` | ✅ 1:1 对齐 | 服务端设置字段行、标签与帮助文本 |
| `TableTransfer` | `LiteTransfer.svelte` | ⚡ 语义降级 | 表格穿梭框复用双列转移表单，表格过滤与排序由客户端承接 |
| `FileUploadCropDialog` | `LiteImageCropper.svelte` | 🚫 免适配 | 免适配 (Upload 内置图片裁剪弹窗属客户端增强) |
| `InputPair` | `LiteDigitRangeInput.svelte` | ⚡ 语义降级 | SSR 使用成对文本/数字输入框；一体包裹态由 SPA 承接 |
| `CascaderPanel` | `fields/LiteCascader.svelte` | ⚡ 语义降级 | SSR 使用原生级联 <select>；多栏联级勾选面板由 SPA 承接 |
| `ProFormList` | `LiteDynamicFormList.svelte` | ⚡ 语义降级 | SSR 使用动态条目表单行；客户端拷贝与规则联动由 SPA 承接 |
| `ProFormDateTimeRangePicker` | `LiteDateTimeRangePicker.svelte` | ⚡ 语义降级 | SSR 使用起止日期时间输入；双面板联选由 SPA 承接 |
| `ProFormTimeRangePicker` | `LiteTimeRangePicker.svelte` | ⚡ 语义降级 | SSR 使用起止时间输入；时间滚轮范围联选由 SPA 承接 |
| `WeekPicker` | `fields/LiteDateField.svelte` | ⚡ 语义降级 | SSR 使用原生日期字段；周选择弹层面板由 SPA 承接 |
| `MonthPicker` | `fields/LiteDateField.svelte` | ⚡ 语义降级 | SSR 使用原生日期字段；月选择弹层面板由 SPA 承接 |
| `QuarterPicker` | `fields/LiteDateField.svelte` | ⚡ 语义降级 | SSR 使用原生日期字段；季度选择弹层面板由 SPA 承接 |
| `YearPicker` | `fields/LiteDateField.svelte` | ⚡ 语义降级 | SSR 使用原生日期字段；年份选择弹层面板由 SPA 承接 |
| `RangePicker` | `fields/LiteDateRangeField.svelte` | ⚡ 语义降级 | SSR 使用起止日期范围字段；双面板联选与快捷预设由 SPA 承接 |
| `FormList` | `LiteDynamicFormList.svelte` | ⚡ 语义降级 | SSR 使用动态子表单行；客户端动态增删与校验联动由 SPA 承接 |
| `InputPassword` | `LitePasswordInput.svelte` | ⚡ 语义降级 | SSR 使用原生密码输入框；明暗文切换与强度提示由 SPA 承接 |
| `InputTextArea` | `LiteFormItem.svelte` | ⚡ 语义降级 | SSR 使用原生多行文本表单项；自适应高度与字数统计由 SPA 承接 |
| `ProField` | `LiteShowField.svelte` | ⚡ 语义降级 | SSR 使用只读字段展示器；读写态切换与远程选项加载由 SPA 承接 |
| `TagSelect` | `LiteFilterTagBar.svelte` | ⚡ 语义降级 | SSR 使用静态筛选标签栏；全选折叠展开与交互多选由 SPA 承接 |
| `NativeCustomizableSelect` | `LiteSelectField.svelte` | ✅ 1:1 对齐 | 原生 <select> + <option>（支持端启用 base-select 富文本槽位，不支持端与 SSR 无损回退标准原生下拉） |

### LAYOUT

| UI 组件 (SPA) | Lite 对应组件 (SSR) | 对齐状态 | 降级策略 / 承接方案 |
|---|---|:---:|---|
| `SegmentedControl` | `LiteTabs.svelte` | ✅ 1:1 对齐 | URL 驱动的分段选择链接：当前项 aria-current、可访问分组名称与禁用项不可激活 |
| `Layout` | `LiteLayout.svelte` | ✅ 1:1 对齐 | 侧边栏与主工作区 Flex 布局 |
| `Sidebar` | `layout/LiteSidebar.svelte` | ✅ 1:1 对齐 | 多级常开导航与权限裁剪 |
| `Header` | `layout/LiteHeader.svelte` | ✅ 1:1 对齐 | 顶栏面包屑与用户菜单 |
| `Breadcrumbs` | `LiteBreadcrumbs.svelte` | ✅ 1:1 对齐 | 语义化面包屑路径链接 |
| `CanAccess` | `layout/LiteCanAccess.svelte` | ✅ 1:1 对齐 | 服务端同步权限判定容器 |
| `ErrorBoundary` | `layout/LiteErrorBoundary.svelte` | ✅ 1:1 对齐 | 受限环境错误提示面板 |
| `SplitPaneLayout` | `LiteSplitPaneLayout.svelte` | ✅ 1:1 对齐 | 双栏弹性比例分屏布局 |
| `MultiTabKeepAlive` | `LiteMultiTabKeepAlive.svelte` | ✅ 1:1 对齐 | 工作台多标签页导航 |
| `Anchor` | `LiteAnchor.svelte` | ✅ 1:1 对齐 | 语义化页内锚点导航 |
| `Affix` | `LiteAffix.svelte` | ✅ 1:1 对齐 | CSS position: sticky 容器，保留 top/bottom 偏移与层级；吸顶阴影观察由宿主承接 |
| `Collapse` | `LiteCollapse.svelte` | ⚡ 语义降级 | 锚点展开的分组面板与初始 open 态；互斥手风琴、懒加载与关闭回调由宿主承接 |
| `FloatButton` | `LiteFloatButton.svelte` | ✅ 1:1 对齐 | 固定位置链接或状态按钮 |
| `Steps` | `LiteSteps.svelte` | ✅ 1:1 对齐 | 有序步骤与完成/处理中/错误状态 |
| `Menu` | `LiteMenu.svelte` | ✅ 1:1 对齐 | 递归菜单、选中态与徽章，无客户端展开状态 |
| `Space` | `LiteSpace.svelte` | ✅ 1:1 对齐 | Flex 间距容器 |
| `Grid` | `LiteGrid.svelte` | ✅ 1:1 对齐 | CSS Grid 列布局，窄屏降为单列 |
| `Link` | `LiteLink.svelte` | ✅ 1:1 对齐 | 原生链接与禁用态 |
| `PageHeader` | `LitePageHeader.svelte` | ✅ 1:1 对齐 | 标题、说明、eyebrow 与操作区 |
| `ContentPageHeader` | `LitePageHeader.svelte` | ✅ 1:1 对齐 | 复用 LitePageHeader 的标题与操作插槽 |
| `StatusTabs` | `LiteStatusTabs.svelte` | ✅ 1:1 对齐 | 状态筛选链接与计数徽章 |
| `BackTop` | `LiteBackTop.svelte` | ✅ 1:1 对齐 | 固定回顶锚点 |
| `ResizeBox` | `LiteResizeBox.svelte` | ⚡ 语义降级 | CSS resize 容器；尺寸持久化由宿主承接 |
| `Pagination` | `LitePagination.svelte` | ✅ 1:1 对齐 | 原生分页链接与当前页 |
| `DataScreenContainer` | `LiteDataScreenContainer.svelte` | ⚡ 语义降级 | 服务端大屏外层容器与暗黑科技布局；全屏 API 与 Scale-to-Fit 自适应缩放由 SPA 承接 |
| `VirtualCardGrid` | `LiteGrid.svelte` | ⚡ 语义降级 | 服务端卡片网格静态分页布局；窗口虚拟滚动由 SPA 承接 |
| `TableAggregationFooter` | `LiteTableAggregationFooter.svelte` | ⚡ 语义降级 | 服务端全表合计与选中小计汇总栏静态排版；多选行动态即时计算由 SPA 承接 |
| `TenantContextSwitcher` | `LiteTenantContextSwitcher.svelte` | ⚡ 语义降级 | 服务端多租户与工作区切换下拉表单；客户端即时切换与持久化由 SPA 承接 |
| `ProCard` | `LiteStatsCard.svelte` | ⚡ 语义降级 | 服务端静态卡片容器与指标呈现；折叠、选项卡切换与 24 栅格跨度排版由 SPA 承接 |
| `ProCardGroup` | `LiteMetricGrid.svelte` | ⚡ 语义降级 | 服务端响应式多卡片网格容器与间隙布局；24 栅格流由 SPA 承接 |
| `PageContainer` | `LiteLayout.svelte` | ⚡ 语义降级 | 服务端页面外壳与面包屑/标题排版；粘性底栏、内置水印与骨架加载由 SPA 承接 |
| `ProFormGroup` | `LiteProFormGroup.svelte` | ✅ 1:1 对齐 | 原生 <fieldset> / <legend> 多列分组表单区块 |
| `WidgetContainer` | `LiteWidgetContainer.svelte` | ✅ 1:1 对齐 | 服务端小部件外壳、更新时间、加载与错误态；刷新与全屏由 SPA 承接 |
| `Divider` | `LiteDivider.svelte` | ✅ 1:1 对齐 | 服务端分隔线、可选标题与 role=separator 语义 |
| `Col` | `LiteCol.svelte` | ✅ 1:1 对齐 | 24 栅格列宽与偏移，服务端百分比宽度 |
| `Row` | `LiteRow.svelte` | ✅ 1:1 对齐 | 服务端 Flex 行容器、对齐与 gutter 负边距 |
| `Flex` | `LiteFlex.svelte` | ✅ 1:1 对齐 | 服务端 Flex 方向、对齐与间距容器 |
| `FloatButtonGroup` | `LiteFloatButtonGroup.svelte` | ✅ 1:1 对齐 | 服务端浮动按钮组容器与可访问分组名称 |
| `LayoutContent` | `LiteLayoutContent.svelte` | ✅ 1:1 对齐 | 服务端 main 内容区容器 |
| `LayoutFooter` | `LiteLayoutFooter.svelte` | ✅ 1:1 对齐 | 服务端 footer 页脚容器 |
| `DescriptionList` | `LiteDescriptionList.svelte` | ✅ 1:1 对齐 | 服务端 dl/dt/dd 键值定义列表与空态 |
| `SectionHeader` | `LiteSectionHeader.svelte` | ✅ 1:1 对齐 | 服务端区块标题、说明与标题层级 |
| `PageSection` | `LitePageSection.svelte` | ✅ 1:1 对齐 | 服务端页面区块卡片外壳与标题说明 |
| `PageToolbar` | `LitePageToolbar.svelte` | ✅ 1:1 对齐 | 服务端页头工具栏、标题说明与操作区容器 |
| `Typography` | `LiteTypography.svelte` | ✅ 1:1 对齐 | 服务端标题/正文/次要文本/省略样式映射 |
| `Ribbon` | `LiteRibbon.svelte` | ✅ 1:1 对齐 | 服务端角标文本与语义色徽章 |
| `TableToolbar` | `LiteTableToolbar.svelte` | ✅ 1:1 对齐 | 服务端表格工具栏、标题与已选计数 |
| `FilterTagBar` | `LiteFilterTagBar.svelte` | ✅ 1:1 对齐 | 服务端筛选条件徽章与移除/清空链接 |
| `CopyableText` | `LiteCopyableText.svelte` | ⚡ 语义降级 | 服务端只读代码文本与打开链接；剪贴板复制由 SPA 承接 |
| `FloatButtonBackTop` | `LiteBackTop.svelte` | ✅ 1:1 对齐 | 固定回顶锚点 |
| `LayoutHeader` | `LiteHeader.svelte` | ✅ 1:1 对齐 | 服务端顶栏容器、面包屑与用户菜单 |
| `LayoutSider` | `LiteSidebar.svelte` | ✅ 1:1 对齐 | 服务端侧边导航容器与权限裁剪 |
| `SpaceCompact` | `LiteSpace.svelte` | ✅ 1:1 对齐 | 服务端紧凑间距容器 |
| `GridCell` | `LiteGrid.svelte` | ✅ 1:1 对齐 | 服务端网格单元布局 |
| `TypographyText` | `LiteTypography.svelte` | ✅ 1:1 对齐 | 复用服务端文本排版映射 |
| `TypographyParagraph` | `LiteTypography.svelte` | ✅ 1:1 对齐 | 复用服务端段落排版映射 |
| `TypographyEllipsis` | `LiteTypography.svelte` | ✅ 1:1 对齐 | 复用服务端单行省略排版 |
| `Text` | `LiteTypography.svelte` | ✅ 1:1 对齐 | 复用服务端文本排版映射 |
| `ProCardDivider` | `LiteDivider.svelte` | ✅ 1:1 对齐 | 复用服务端分隔线与标题 |
| `ProCardTabPane` | `LiteTabs.svelte` | ✅ 1:1 对齐 | 复用 URL 驱动的服务端选项卡 |
| `ViewModeToggle` | `LiteTabs.svelte` | ✅ 1:1 对齐 | URL 驱动的视图切换链接与当前项标记 |
| `EllipsisText` | `LiteTypography.svelte` | ✅ 1:1 对齐 | 服务端单行省略排版与 title 提示 |
| `FilterDropdown` | `LiteSearch.svelte` | ⚡ 语义降级 | 服务端原生 GET 查询表单；下拉面板与即时筛选由 SPA 承接 |
| `FilterToolbar` | `LiteFilterToolbar.svelte` | ✅ 1:1 对齐 | 服务端原生 GET/POST 筛选表单与提交按钮 |
| `FooterToolbar` | `LiteFooterToolbar.svelte` | ✅ 1:1 对齐 | 服务端页脚操作区与字段错误摘要；固定吸底由 SPA 承接 |
| `Overflow` | `LiteOverflow.svelte` | ⚡ 语义降级 | 服务端截断列表与剩余计数徽章；按容器宽度动态溢出计算由 SPA 承接 |
| `SavedViewsMenu` | `LiteSavedViewsMenu.svelte` | ✅ 1:1 对齐 | 服务端已保存视图链接、当前项标记与空态 |
| `SplitNavigationRail` | `LiteSplitNavigationRail.svelte` | ✅ 1:1 对齐 | 服务端分区导航栏、当前分区 aria-current 与徽章 |
| `DataPanel` | `LiteWidgetContainer.svelte` | ✅ 1:1 对齐 | 复用服务端面板外壳、更新时间与加载/错误态 |
| `EditableTabs` | `LiteTabs.svelte` | ✅ 1:1 对齐 | 复用 URL 驱动的服务端选项卡 |
| `ListFooter` | `LitePagination.svelte` | ✅ 1:1 对齐 | 复用 URL 驱动的服务端分页链接 |
| `OverflowList` | `LiteOverflow.svelte` | ⚡ 语义降级 | 复用服务端截断列表与剩余计数；动态溢出计算由 SPA 承接 |
| `PagePattern` | `LitePageSection.svelte` | ⚡ 语义降级 | 服务端页面区块外壳、标题与说明；指标/次级区插槽与密度切换由宿主承接 |
| `Splitter` | `LiteSplitPaneLayout.svelte` | ⚡ 语义降级 | 服务端双栏弹性分屏；拖拽尺寸与持久化由 SPA 承接 |
| `SplitterPanel` | `LiteSplitPaneLayout.svelte` | ⚡ 语义降级 | 复用服务端双栏分屏布局 |
| `Access` | — | 🚫 免适配 | 免适配 (前端条件权限渲染容器；真实鉴权必须在服务端路由与接口层强制校验) |
| `ResizableSplitter` | `LiteSplitPaneLayout.svelte` | ⚡ 语义降级 | 服务端双栏弹性分屏；拖拽尺寸、折叠与持久化由 SPA 承接 |
| `App` | `LiteLayout.svelte` | ⚡ 语义降级 | 服务端应用外壳与导航布局；路由切换与客户端运行时由宿主承接 |
| `AdminApp` | `LiteLayout.svelte` | ⚡ 语义降级 | 服务端管理后台外壳；路由表、懒加载与客户端 Provider 由宿主承接 |
| `AppShellPage` | `LiteLayout.svelte` | ⚡ 语义降级 | 服务端应用页壳与导航；侧栏折叠与快捷键由 SPA 承接 |
| `AuthPageShell` | `LiteLayout.svelte` | ⚡ 语义降级 | 服务端认证页外壳与品牌区；表单交互由原生 POST 承接 |
| `ContentPageShell` | `LiteLayout.svelte` | ⚡ 语义降级 | 服务端内容页外壳、面包屑与标题区 |
| `WorkspaceLayout` | `LiteLayout.svelte` | ⚡ 语义降级 | 服务端工作区三栏布局；面板拖拽与状态恢复由 SPA 承接 |
| `WorkspaceSplitPane` | `LiteSplitPaneLayout.svelte` | ⚡ 语义降级 | 服务端工作区分屏布局；尺寸拖拽由 SPA 承接 |
| `AppFooter` | `LiteLayoutFooter.svelte` | ✅ 1:1 对齐 | 服务端页脚容器与版权信息 |
| `WorkspaceActionBar` | `LitePageToolbar.svelte` | ✅ 1:1 对齐 | 服务端工作区操作栏、标题与按钮容器 |
| `WorkspaceInspector` | `LiteDetailDrawer.svelte` | ⚡ 语义降级 | 服务端检查器详情面板；抽屉开合与联动选中由 SPA 承接 |
| `WorkspaceStageStepper` | `LiteSteps.svelte` | ✅ 1:1 对齐 | 服务端阶段步骤条与当前状态 |
| `WorkspaceTabBar` | `LiteMultiTabKeepAlive.svelte` | ⚡ 语义降级 | 服务端工作区标签栏；标签激活、关闭与缓存由 SPA 承接 |
| `LayoutTabBar` | `LiteMultiTabKeepAlive.svelte` | ⚡ 语义降级 | 服务端布局标签栏；标签状态与路由缓存由 SPA 承接 |
| `LayoutKeepAliveViewport` | `LiteMultiTabKeepAlive.svelte` | ⚡ 语义降级 | 服务端多标签视图容器；keep-alive 缓存由 SPA 承接 |
| `Authenticated` | `LiteCanAccess.svelte` | ✅ 1:1 对齐 | 服务端同步认证门控容器 |
| `RouteAccessGuard` | `LiteCanAccess.svelte` | ✅ 1:1 对齐 | 服务端路由权限门控与拒绝提示 |
| `ResourceAccessGuard` | `LiteCanAccess.svelte` | ✅ 1:1 对齐 | 服务端资源权限门控与拒绝提示 |
| `CatchAllNavigate` | `LiteLink.svelte` | ⚡ 语义降级 | 服务端兜底跳转链接；客户端路由重定向由宿主承接 |
| `NavigateToResource` | `LiteLink.svelte` | ⚡ 语义降级 | 服务端资源跳转链接；客户端导航由宿主承接 |
| `ThemedTitle` | `LitePageHeader.svelte` | ✅ 1:1 对齐 | 服务端品牌标题与说明区 |
| `SvadminLogo` | `LiteTypography.svelte` | ⚡ 语义降级 | 服务端品牌文字或内联 SVG 由宿主承接 |
| `Icon` | `LiteIcon.svelte` | ✅ 1:1 对齐 | 服务端图标容器与可访问名称；图标源由宿主注册 |
| `SettingsGroup` | `LitePageSection.svelte` | ✅ 1:1 对齐 | 服务端设置分组区块与说明 |
| `HighlightText` | `LiteTypography.svelte` | ✅ 1:1 对齐 | 服务端高亮文本排版 |
| `ProjectsGrid` | `LiteGrid.svelte` | ⚡ 语义降级 | 服务端项目卡片网格与筛选结果；拖拽排序与懒加载由 SPA 承接 |
| `ConfigProvider` | — | 🚫 免适配 | 免适配 (客户端运行时配置与主题注入器) |
| `Masonry` | — | 🚫 免适配 | 免适配 (瀑布流测量与重排) |
| `ResizableGrid` | — | 🚫 免适配 | 免适配 (可拖拽缩放网格) |
| `DraggableGrid` | — | 🚫 免适配 | 免适配 (可拖拽重排网格) |
| `Trigger` | — | 🚫 免适配 | 免适配 (客户端浮动弹层触发器原语) |
| `MenuItem` | `LiteMenu.svelte` | ⚡ 语义降级 | SSR 使用原生菜单链接列表；声明式上下文菜单项由 SPA 承接 |
| `SubMenu` | `LiteMenu.svelte` | ⚡ 语义降级 | SSR 使用原生嵌套菜单列表；声明式折叠子菜单由 SPA 承接 |
| `MenuItemGroup` | `LiteMenu.svelte` | ⚡ 语义降级 | SSR 使用语义分组列表；声明式菜单分组由 SPA 承接 |
| `CollapseItem` | `LiteCollapse.svelte` | ⚡ 语义降级 | SSR 复用锚点展开的分组面板项；声明式手风琴上下文项由 SPA 承接 |
| `AnchorLink` | `LiteAnchor.svelte` | ⚡ 语义降级 | SSR 使用原生页内锚点链接；滚动高亮由 SPA 承接 |
| `AppListSwitcher` | `LiteMenu.svelte` | ⚡ 语义降级 | SSR 使用静态跨应用导航链接；浮层应用面板由 SPA 承接 |

### BUTTONS

| UI 组件 (SPA) | Lite 对应组件 (SSR) | 对齐状态 | 降级策略 / 承接方案 |
|---|---|:---:|---|
| `ListButton` | `buttons/LiteListButton.svelte` | ✅ 1:1 对齐 | 原生 <a> 链接 |
| `CreateButton` | `buttons/LiteCreateButton.svelte` | ✅ 1:1 对齐 | 原生 <a> 链接 |
| `EditButton` | `buttons/LiteEditButton.svelte` | ✅ 1:1 对齐 | 原生 <a> 链接 |
| `ShowButton` | `buttons/LiteShowButton.svelte` | ✅ 1:1 对齐 | 原生 <a> 链接 |
| `DeleteButton` | `buttons/LiteDeleteButton.svelte` | ✅ 1:1 对齐 | 锚点确认弹窗与 POST Form |
| `CloneButton` | `buttons/LiteCloneButton.svelte` | ✅ 1:1 对齐 | 原生 <a> 链接 |
| `RefreshButton` | `buttons/LiteRefreshButton.svelte` | ✅ 1:1 对齐 | 原生 <a> 重载链接 |
| `SaveButton` | `buttons/LiteSaveButton.svelte` | ✅ 1:1 对齐 | 原生 <button type="submit"> |
| `ExportButton` | `buttons/LiteExportButton.svelte` | ✅ 1:1 对齐 | 服务端 CSV/Excel 导出链接 |
| `ImportButton` | `buttons/LiteImportButton.svelte` | ✅ 1:1 对齐 | 原生文件上传表单 |
| `ButtonGroup` | `LiteButtonGroup.svelte` | ✅ 1:1 对齐 | 服务端 role=group 容器与横/纵排列，子按钮由宿主渲染 |
| `TooltipButton` | `LiteTooltipButton.svelte` | ✅ 1:1 对齐 | 服务端按钮或链接与 title 提示文本 |
| `DropdownButton` | `LiteDropdownButton.svelte` | ⚡ 语义降级 | 服务端操作链接列表；弹层展开与键盘导航由 SPA 承接 |
| `CopyButton` | `LiteCopyableText.svelte` | ⚡ 语义降级 | 服务端只读代码文本与打开链接；剪贴板复制由 SPA 承接 |
| `FullscreenButton` | `LiteTooltipButton.svelte` | ⚡ 语义降级 | 服务端按钮或链接；Fullscreen API 由 SPA 承接 |
