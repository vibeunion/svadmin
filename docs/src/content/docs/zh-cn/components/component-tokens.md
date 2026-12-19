---
title: 组件级设计令牌与选型指引
description: ConfigProvider 组件级 Token 速查表、语义色阶自动派生、Figma Variables / W3C DTCG 导出与组件收口选型指南
---

## 组件级设计令牌（Component Tokens）

通过 `ConfigProvider` 的 `themeConfig.components` 传入驼峰键名，运行时会自动映射为对应 CSS 变量并由 `@svadmin/ui` 样式表直接消费：

```svelte
<ConfigProvider
  themeConfig={{
    token: {
      colorPrimary: '#165DFF',
      colorSuccess: '#00B42A',
    },
    algorithm: 'compact',
    components: {
      Button: { radius: '4px', height: '34px' },
      Input: { bg: 'var(--svadmin-fill-2)', activeBg: 'var(--card)' },
      Table: { headerBg: 'var(--muted)', rowHoverBg: 'var(--svadmin-fill-1)', cellFontSize: '14px' },
      Card: { padding: '20px', radius: '4px' },
      Tabs: { inkBarColor: 'var(--primary)' },
    },
  }}
>
  <App />
</ConfigProvider>
```

代码侧也可以直接从 `@svadmin/ui` 导入 `COMPONENT_TOKEN_REGISTRY`（现已覆盖 **47 类组件分组、共 184 项 CSS 变量令牌**，并与仓库根目录 `design/tokens.dtcg.json` 通过 `bun run tokens:sync` 双向同步）以及 `normalizeComponentTokenVar` 做静态校验或生成主题工具界面。若需针对组件内部具体 DOM 槽位（如 `trigger`、`tag`、`headerCell`、`restriction`）注入类名/样式或基于实时 `props` 动态计算样式，请参阅[组件语义槽位定制 (`classNames` & `styles`)](/zh-cn/components/semantic-slots/)。

### 12 类核心组件 Token 速查表

| 组件 | `themeConfig.components` 键名 | 对应 CSS 变量 | 默认回退值 |
| --- | --- | --- | --- |
| **Button** | `radius` / `height` / `paddingInline` / `fontWeight` / `primaryBg` / `primaryHoverBg` / `primaryActiveBg` | `--svadmin-button-*` | `2px` / `32px` / `15px` / `400` / `var(--primary)` |
| **Input** | `bg` / `hoverBg` / `activeBg` / `borderColor` / `activeBorderColor` / `radius` / `height` | `--svadmin-input-*` | `var(--svadmin-fill-2)` / `var(--svadmin-fill-3)` / `var(--card)` / `transparent` / `var(--ring)` / `2px` / `32px` |
| **Select** | `bg` / `hoverBg` / `radius` / `optionHeight` / `optionHoverBg` / `optionSelectedBg` | `--svadmin-select-*` | `var(--svadmin-fill-2)` / `var(--svadmin-fill-3)` / `2px` / `36px` / `var(--muted)` / `var(--accent)` |
| **Table** | `headerBg` / `headerColor` / `headerHeight` / `rowHeight` / `rowBg` / `rowHoverBg` / `rowSelectedBg` / `borderColor` / `cellFontSize` | `--svadmin-table-*` | `var(--muted)` / `var(--foreground)` / `40px` / `40px` / `var(--card)` / `var(--svadmin-fill-1)` / `var(--accent)` / `var(--border)` / `14px` |
| **Card** | `bg` / `borderColor` / `radius` / `padding` / `shadow` | `--svadmin-card-*` | `var(--card)` / `var(--border)` / `4px` / `16px` / `none` |
| **Tabs** | `inkBarColor` / `itemColor` / `itemActiveColor` / `barBorderColor` / `itemHeight` | `--svadmin-tabs-*` | `var(--primary)` / `var(--muted-foreground)` / `var(--primary)` / `var(--border)` / `32px` |
| **Menu** | `bg` / `itemColor` / `itemHoverBg` / `itemActiveBg` / `itemActiveColor` / `itemHeight` / `itemRadius` | `--svadmin-menu-*` | `var(--sidebar)` / `var(--sidebar-foreground)` / `var(--svadmin-fill-2)` / `var(--svadmin-fill-2)` / `var(--primary)` / `40px` / `2px` |
| **Modal** | `bg` / `radius` / `shadow` | `--svadmin-modal-*` | `var(--color-bg-modal)` / `4px` / `var(--shadow-overlay)` |
| **Drawer** | `bg` / `shadow` | `--svadmin-drawer-*` | `var(--card)` / `var(--shadow-overlay)` |
| **Tag** | `radius` / `height` | `--svadmin-tag-*` | `2px` / `24px` |
| **Pagination** | `itemSize` / `itemRadius` / `itemActiveBg` / `itemActiveColor` | `--svadmin-pagination-*` | `32px` / `2px` / `var(--primary-light-1)` / `var(--primary)` |
| **Form** | `labelColor` / `labelFontSize` | `--svadmin-form-*` | `var(--foreground)` / `14px` |

## 语义色阶自动派生与 `compact` 算法

- 传入 `colorPrimary` / `colorSuccess` / `colorWarning` / `colorError` / `colorInfo` 任一十六进制色值时，`ConfigProvider` 与 `uiPreferences` 会通过 `@svadmin/core` 的 `deriveSemanticColorScale` 自动生成完整 1..10 色阶与 1..4 浅色阶（亮暗双模式自适应）。
- 传入 `algorithm: 'compact'` 时，会自动按比例缩放控件高度（`28px`）、表格行高（`32px`）、间距与字号（`13px`）。

## Figma Variables 与 W3C DTCG 导出工作流

使用 `exportThemeTokens(prefs, format)` 或在[演练场](/zh-cn/guides/playground/)的在线主题工坊中一键导出：

```ts
import { exportThemeTokens, uiPreferences } from '@svadmin/ui';

// 1. 导出 Figma Variables (figma.variables/v1) 供设计团队导入
const figmaJson = exportThemeTokens(uiPreferences, 'figma');

// 2. 导出 W3C Design Tokens (DTCG) 供跨平台设计工具同步
const dtcgJson = exportThemeTokens(uiPreferences, 'dtcg');
```

## 核心组件收口选型指引

为避免历史兼容导出带来的选型困惑，新业务统一推荐以下主推入口：

| 场景 | 推荐主推组件 | 兼容/过渡组件说明 |
| --- | --- | --- |
| **选择器** | `Select`（传 `options`/`multiple`/`showSearch` 自动升级富交互） | `RichSelect` 供直接控制富下拉；`SelectField` / `MultiSelectField` 已标 `@deprecated` |
| **表单** | 资源 CRUD 用 `AutoForm` / `BetaSchemaForm`；自定义表单用 `Form` + `FormItem` + `useForm` + `useWatch` | 单个表单保持单一状态拥有者，不混用 |
| **数据表格** | `AutoTable`（别名 `ProTable`，支持请求、固定列、拖拽、树形、虚拟、行内编辑、汇总） | 专用轻量场景可按需选用 `TreeTable` / `VirtualTable` / `GroupedTable` |
| **多步向导** | `StepsForm` / `ModalStepsForm`（步骤条用 `Steps`） | `StepForm` / `StepWizard` / `WorkflowStepper` 已标 `@deprecated` |
| **指标卡片** | `MetricBlock`（基础指标） / `KpiCard`（趋势与目标） | `StatsCard` 已标 `@deprecated` |
| **页头** | `ContentPageHeader` / `PageContainer` | `PageHeader` 为兼容页头 |
