---
title: 无障碍与包容性设计
description: WCAG 2.1 对比度门禁、键盘焦点管理、ARIA 契约、全量 RTL 逻辑布局与低动效支持
---

SVAdmin 将无障碍（Accessibility）直接嵌入设计令牌、基础控件与企业工作流中，而非事后补丁。

## 自动化 WCAG 2.1 对比度审计

`@svadmin/core` 中的所有 OKLCH 衍生色阶都会经过 `auditThemeContrast()` 与 CI 脚本 `bun run check:theme-contrast` 验证：

- 正文文本与按钮前景对比度满足 `>= 4.5:1`（AA 级别）。
- 大面积状态徽章与图表色阶满足 `>= 3.0:1`。
- 用户可在 `ThemeSettingsDrawer` 或 `uiPreferences` 中开启 `highContrast`（高对比度）、`colorWeak`（色弱辅助）、`grayMode`（灰度模式）与 `motion: 'reduced'`（减弱动画）。

## 键盘导航与 ARIA 契约

- 浮层类组件（`CommandPalette`、`ContextMenu`、`Modal`、`Drawer`、`Popconfirm`）均实现焦点锁定、`Escape` 关闭与触发元素焦点还原。
- 表单字段、`ProDescriptions` 与 `AutoTable` 自动关联 `aria-describedby`、`aria-invalid` 与本地化 `aria-label`。
- 图表外层容器 `ChartContainer` 内置“切换数据表”无障碍视图，确保屏幕阅读器完整获取数据。

## 全量 RTL 与逻辑 CSS 布局

当 `AdminApp` 或 `ConfigProvider` 使用 `ar-EG`、`he-IL` 等 RTL 语言时，框架会自动推导 `dir="rtl"`、按地区切换 `Calendar` / `DatePicker` 每周起始日，并通过逻辑属性（`ms-*`、`me-*`、`ps-*`、`pe-*`）镜像排版间距。
