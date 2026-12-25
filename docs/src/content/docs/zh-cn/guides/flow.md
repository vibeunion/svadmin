---
title: 流程图画布 (@svadmin/flow)
description: 按需引入纯 Tailwind CSS v4 可拖拽节点画布，不向核心运行时耦合 @xyflow/svelte
---

`@svadmin/flow` 是面向 Svelte 5 拓扑与工作流编辑器的可选浏览器端包。它封装了双向绑定的 `FlowCanvas` 与零 `<style>` 纯 Tailwind CSS v4 实现的 `FlowPalette` 节点面板，同时将图的存储模型、权限校验与执行语义保留给宿主应用控制。

```bash
bun add @svadmin/flow svelte
```

## 样式集成

在 Tailwind CSS v4 项目中（推荐），只需在全局 `src/app.css` 中引入一次 `@svadmin/flow/tailwind.css`，即可自动注册包内组件的 `@source` 扫描路径与 `@layer components` 画布桥接样式：

```css
/* src/app.css */
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/flow/tailwind.css";
```

对于未启用 `@tailwindcss/vite` 的独立宿主，仍可单独引入 `@svadmin/flow/flow.css` 画布基础样式。

## 构建可拖拽流程编辑器

```svelte
<script lang="ts">
  import {
    FlowCanvas,
    FlowPalette,
    type FlowEdge,
    type FlowItemDropDetail,
    type FlowNode,
    type FlowPaletteItem,
  } from '@svadmin/flow';

  let nodes = $state<FlowNode[]>([
    { id: 'start', type: 'input', position: { x: 80, y: 80 }, data: { label: '开始' } },
  ]);
  let edges = $state<FlowEdge[]>([]);
  let seq = 0;

  const palette: FlowPaletteItem[] = [
    { id: 'review', type: 'default', label: '人工复核', data: { label: '人工复核' } },
    { id: 'finish', type: 'output', label: '归档完成', data: { label: '归档完成' } },
  ];

  function addNode({ item, position }: FlowItemDropDetail) {
    seq += 1;
    nodes = [
      ...nodes,
      { id: `${item.id}-${seq}`, type: item.type ?? 'default', position, data: item.data ?? { label: item.label } },
    ];
  }
</script>

<div class="grid h-[560px] grid-cols-[220px_minmax(0,1fr)] gap-3">
  <FlowPalette items={palette} />
  <FlowCanvas bind:nodes bind:edges onitemdrop={addNode} showMiniMap />
</div>
```

`FlowPalette` 使用包级 `FLOW_PALETTE_MIME_TYPE` JSON 载荷传输拖拽模板，并原生支持键盘点击插入无障碍交互。节点落入 `FlowCanvas` 时，`onitemdrop` 回调返回模板项及换算后的画布坐标，由宿主负责分配节点 ID 与校验业务规则。

## 公开 API

| 导出符号 | 用途 |
| --- | --- |
| `FlowCanvas` | 零 `<style>` 双向绑定图画布，内置网格背景、缩放控制器、缩略图与拖放接收区 |
| `FlowPalette` | 纯 Tailwind CSS v4 键盘无障碍节点模板面板，支持拖拽与点击添加 |
| `FlowNode`、`FlowEdge`、`FlowCanvasApi` | 强类型节点、连线与画布视口控制句柄类型 |
| `FlowPaletteItem`、`FlowItemDropDetail` | 面板模板项与落点坐标事件契约 |
| `encodeFlowPaletteItem`、`decodeFlowPaletteItem`、`readFlowPaletteItem`、`FLOW_PALETTE_MIME_TYPE` | 自定义拖拽源/目标的载荷编解码工具函数 |
