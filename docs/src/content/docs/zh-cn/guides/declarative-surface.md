---
title: 声明式与 OpenUI 生成式面板 (@svadmin/surface)
description: 使用受策略约束的可信零 <style> Svelte 5 组件渲染 JSON 与 OpenUI 面板（119 Rich / 131 总组件、181 零 eval 标准库、Svelte 5 代码编译与 8 平台 IM 卡片编译器）
---

`@svadmin/surface` 使用可信的零 `<style>` 纯 Tailwind CSS v4 Svelte 5 组件渲染版本化 JSON 规范（`surface/v1`）与流式位置参数 OpenUI Lang 程序。整份规范在发起任何 `DataProvider` 查询或变更前，都会经过严格的 TypeBox 与 `SurfacePolicy` 双重校验。

```bash
bun add @svadmin/surface @svadmin/core @svadmin/ui @tanstack/svelte-query svelte typebox
```

在全局 `src/app.css` 中引入一次自包含的 Tailwind CSS v4 样式入口：

```css
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/surface/tailwind.css";
```

## 分层子路径架构

| 导出入口 | 核心 API | 职责说明 |
| --- | --- | --- |
| `@svadmin/surface` | `validateSurfaceSpec`、`createSurfaceParamController`、`SURFACE_SCHEMA_VERSION`、`SurfacePolicy` | 无 DOM 依赖的规范/策略校验与客户端 `$param` 响应式状态机 |
| `@svadmin/surface/svelte` | `SurfaceRenderer`、`OpenUIDevtools`、`LiveOpenUISurfaceBridge`、`defaultSurfaceCatalog`、`styledSurfaceCatalog` | Svelte 5 浏览器渲染器、DevTools 调试器与可信 Catalog 扩展 |
| `@svadmin/surface/rich` / `./business` / `./charts` | `119` 个 Rich / `131` 个总组件（`110` 个对话安全组件 + `9` 个桌面宽屏组件 + `12` 个基础/业务/图表组件） | 覆盖企业 KPI、API 网关、服务网格 mTLS、向量索引、WORM 审计留存、K8s/CDN/数据血缘/FORCE RLS、设计令牌审计与无障碍对比度矩阵 |
| `@svadmin/surface/openui` / `./eval` | `parseReactiveOpenUISurface`、`buildCompactSurfaceOpenUIMessages`、`ALL_EXTENDED_STDLIB_FUNCTIONS`（`181` 个 `@*` 函数） | 流式紧凑 OpenUI DSL 解析器与原型安全的零 `eval` 表达式求值引擎 |
| `@svadmin/surface/codegen` | `compileSurfaceToSvelte` | 将校验通过的 `SurfaceSpec` 编译导出为零 `<style>` 纯 Tailwind Svelte 5 源码组件 |
| `@svadmin/surface/channels` | 8 渠道 IM 与邮件卡片编译器 | 一键编译为飞书、钉钉、企业微信、Slack Block Kit、Discord、Teams Adaptive Cards、Telegram 与邮件 HTML |
| `@svadmin/surface/web-component` | `registerOpenUISurfaceCustomElement`（`<svadmin-openui-surface>`） | 跨框架微前端标准 Web Component 封装 |
| `@svadmin/surface/server` / `./server/sqlite` | 服务端面板存储与修订历史 | 生成式面板快照持久化与历史版本回滚 |

## 渲染受策略约束的 Surface

```svelte
<script lang="ts">
  import type { SurfacePolicy, SurfaceSpec } from '@svadmin/surface';
  import {
    DEFAULT_SURFACE_CATALOG_VERSION,
    SurfaceRenderer,
  } from '@svadmin/surface/svelte';

  const policy = {
    resources: {
      products: {
        readFields: ['id', 'name', 'stock'],
        filterFields: ['stock', 'name'],
        sortFields: ['stock'],
        maxPageSize: 25,
      },
    },
  } satisfies SurfacePolicy;

  const spec = {
    schemaVersion: 'surface/v1',
    catalogVersion: DEFAULT_SURFACE_CATALOG_VERSION,
    surfaceId: 'inventory',
    title: '库存总览',
    layout: { type: 'grid', columns: 12, gap: 'md' },
    dataSources: [
      { id: 'products', type: 'resource-list', resource: 'products', pageSize: 10 },
    ],
    widgets: [
      {
        id: 'stock',
        type: 'bar-chart',
        props: { title: '商品库存分布', labelField: 'name', valueField: 'stock' },
        binding: { sourceId: 'products', pointer: '/items' },
        placement: { columnSpan: 12 },
      },
    ],
  } satisfies SurfaceSpec;

  let renderer = $state<{ refresh(sourceId?: string): Promise<void> }>();
</script>

<button type="button" onclick={() => renderer?.refresh()}>刷新数据</button>
<SurfaceRenderer bind:this={renderer} {spec} {policy} />
```

## 威胁模型与安全不变量

所有外部 JSON Spec 与 AI 流式生成的 OpenUI DSL 均按不可信输入处理：

1. **默认拒绝（Fail-Closed）策略门禁**：未知组件、未声明属性、危险属性名（`innerHTML`、`style`、`on*`、`__proto__`）、越权资源或未授权字段一律拦截，校验失败时 `DataProvider` 请求数为零。
2. **零 `eval` 闭合 AST 求值**：派生指标、阈值分级与分组聚合统一通过内置 `181` 个原型安全标准库函数（`@ContrastRatio`、`@WcagComplianceGrade`、`@ErrorRatePct`、`@RecallGapPct`、`@CacheHitRatio`、`@PoolSaturation`、`@Fnv1aHash` 等）在闭合 AST 中求值，彻底禁用 `eval` 与 `new Function`。
3. **审批门禁写操作**：交互式面板中的任何写动作必须匹配宿主白名单动作绑定，并通过 `SurfaceMutationApprovalRequest` 人工审批回调后方可执行。

流式 DSL 与客户端零 LLM 往返过滤详见 [响应式 `$params` 面板](/zh-cn/guides/reactive-surface/) 与 [设计系统 MCP 与 OpenUI](/zh-cn/guides/ai-mcp-and-openui/)。
