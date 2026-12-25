---
title: 快速开始
description: 5 分钟上手 svadmin、Tailwind CSS v4 单入口样式架构与 TypeBox 1.x 资源契约
---

## 使用脚手架初始化项目（推荐）

```bash
bunx @svadmin/create init my-admin --preset enterprise --framework sveltekit
cd my-admin
bun install
bun run dev
```

CLI 会自动配置 Vite + Tailwind CSS v4、Zero-FOUC 主题水合、TypeBox 1.x 资源契约以及编码智能体规范文件（`DESIGN.md`、`PRODUCT.md`、`AGENTS.md`）。

## 手动接入

### 1. 安装核心依赖

```bash
bun add @svadmin/core @svadmin/ui @svadmin/simple-rest @tanstack/svelte-query typebox
bun add -D tailwindcss @tailwindcss/vite
```

### 2. 配置 Vite 与 Tailwind CSS v4 单一入口

在 `vite.config.ts` 中将 `@tailwindcss/vite` 放在 `svelte()` / `sveltekit()` 之前：

```ts
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [tailwindcss(), sveltekit()],
});
```

在全局 `src/app.css` 中按顺序引入 `tailwindcss` 与 `@svadmin/ui/tailwind.css`：

```css
/* src/app.css */
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
```

### 3. 使用 TypeBox 1.x 定义闭合资源契约

```ts
// src/lib/resources.ts
import { Type } from 'typebox';
import { defineResource, type ResourceDefinition } from '@svadmin/core';

export const postContract = defineResource({
  name: 'posts',
  idField: 'id',
  record: Type.Object({
    id: Type.Number(),
    title: Type.String({ minLength: 1 }),
    status: Type.Union([Type.Literal('draft'), Type.Literal('published')]),
    body: Type.Optional(Type.String()),
  }),
});

export const resources: ResourceDefinition[] = [
  {
    name: 'posts',
    label: '文章管理',
    fields: [
      { key: 'id', label: 'ID', type: 'number', showInForm: false },
      { key: 'title', label: '标题', type: 'text', required: true, searchable: true },
      {
        key: 'status',
        label: '状态',
        type: 'select',
        options: [
          { label: '草稿', value: 'draft' },
          { label: '已发布', value: 'published' },
        ],
      },
      { key: 'body', label: '正文', type: 'textarea' },
    ],
  },
];
```

### 4. 挂载 `AdminApp`

`AdminApp` 内部已内置 `QueryClientProvider`、`ConfigProvider`、主题令牌注入与 `ConfirmDialogHost`：

```svelte
<script lang="ts">
  import '../app.css';
  import { AdminApp } from '@svadmin/ui';
  import { createSimpleRestDataProvider } from '@svadmin/simple-rest';
  import { resources } from '$lib/resources';

  const dataProvider = createSimpleRestDataProvider({
    apiUrl: 'https://jsonplaceholder.typicode.com',
  });
</script>

<AdminApp {dataProvider} {resources} title="企业管理后台" defaultTheme="system" />
```

运行 `bun run dev` 并访问 `http://localhost:5173` 即可体验。

## 按需引入可选扩展包样式入口

当项目挂载可选扩展包时，在 `src/app.css` 的 `@svadmin/ui/tailwind.css` 下方追加对应包的自包含 `./tailwind.css` 入口即可：

```css
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/ui-enterprise/tailwind.css"; /* 审批中心、看板、甘特图、透视表 */
@import "@svadmin/ai-elements/tailwind.css";   /* CopilotPanel、ChatDialog、人机协同卡片 */
@import "@svadmin/surface/tailwind.css";       /* SurfaceRenderer、OpenUI 生成式组件 */
@import "@svadmin/editor/tailwind.css";        /* Tiptap 富文本编辑器 */
@import "@svadmin/flow/tailwind.css";          /* FlowCanvas 与 FlowPalette */
@import "@svadmin/dock/tailwind.css";          /* SplitPane 与 DockWorkspace */
```

### 注册可选富文本编辑器

```bash
bun add @svadmin/editor
```

```ts
// 在根 +layout.svelte 或 App.svelte 中注册
import { setRichTextEditor } from '@svadmin/ui';
import { Editor } from '@svadmin/editor';

setRichTextEditor(Editor);
```

### SvelteKit 未保存表单离开拦截

```ts
// 在根 +layout.svelte 中注册
import { beforeNavigate } from '$app/navigation';
import { initUnsavedChangesNotifier } from '@svadmin/core';

initUnsavedChangesNotifier({ beforeNavigate });
```

## 接入认证与 AI 编码工具链

向 `<AdminApp>` 传入 `authProvider` 即可启用登录鉴权（详见 [认证 Provider](/zh-cn/providers/auth/)），并可随时生成 IDE 编码智能体技能包与执行项目体检：

```bash
bunx @svadmin/create setup-agent --target all --mode both --write
bunx @svadmin/create doctor
```
