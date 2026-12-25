---
title: Quick Start
description: Get up and running with svadmin, Tailwind CSS v4 single-entry styles, and TypeBox 1.x contracts in 5 minutes
---

## Scaffold a New Project (Recommended)

```bash
bunx @svadmin/create init my-admin --preset enterprise --framework sveltekit
cd my-admin
bun install
bun run dev
```

The CLI wires Vite + Tailwind CSS v4, Zero-FOUC theme hydration, TypeBox 1.x resource contracts, and coding-agent guidance (`DESIGN.md`, `PRODUCT.md`, `AGENTS.md`) out of the box.

## Manual Setup

### 1. Install Dependencies

```bash
bun add @svadmin/core @svadmin/ui @svadmin/simple-rest @tanstack/svelte-query typebox
bun add -D tailwindcss @tailwindcss/vite
```

### 2. Configure Vite & Single-Entry Tailwind CSS v4

Register `@tailwindcss/vite` before `svelte()` / `sveltekit()` in `vite.config.ts`:

```ts
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [tailwindcss(), sveltekit()],
});
```

Import `tailwindcss` followed by `@svadmin/ui/tailwind.css` once in your root `src/app.css`:

```css
/* src/app.css */
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
```

### 3. Define Resources with TypeBox 1.x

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
    label: 'Posts',
    fields: [
      { key: 'id', label: 'ID', type: 'number', showInForm: false },
      { key: 'title', label: 'Title', type: 'text', required: true, searchable: true },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { label: 'Draft', value: 'draft' },
          { label: 'Published', value: 'published' },
        ],
      },
      { key: 'body', label: 'Content', type: 'textarea' },
    ],
  },
];
```

### 4. Mount `AdminApp`

`AdminApp` manages its own `QueryClientProvider`, `ConfigProvider`, theme tokens, and `ConfirmDialogHost` internally:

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

<AdminApp {dataProvider} {resources} title="My Admin" defaultTheme="system" />
```

Run `bun run dev` and open `http://localhost:5173`.

## Optional Companion Package Styles

When mounting optional rich packages, add their self-contained `./tailwind.css` entry right below `@svadmin/ui/tailwind.css` in `src/app.css`:

```css
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/ui-enterprise/tailwind.css"; /* ApprovalCenter, Kanban, Gantt, Pivot */
@import "@svadmin/ai-elements/tailwind.css";   /* CopilotPanel, ChatDialog, AI HITL cards */
@import "@svadmin/surface/tailwind.css";       /* SurfaceRenderer, OpenUI widgets */
@import "@svadmin/editor/tailwind.css";        /* Tiptap rich-text Editor */
@import "@svadmin/flow/tailwind.css";          /* FlowCanvas & FlowPalette */
@import "@svadmin/dock/tailwind.css";          /* SplitPane & DockWorkspace */
```

### Registering the Optional Rich Text Editor

```bash
bun add @svadmin/editor
```

```ts
// In your root +layout.svelte or App.svelte
import { setRichTextEditor } from '@svadmin/ui';
import { Editor } from '@svadmin/editor';

setRichTextEditor(Editor);
```

### SvelteKit Unsaved-Changes Navigation Guard

```ts
// In your root +layout.svelte
import { beforeNavigate } from '$app/navigation';
import { initUnsavedChangesNotifier } from '@svadmin/core';

initUnsavedChangesNotifier({ beforeNavigate });
```

## Adding Authentication & Coding-Agent Tooling

Pass an `authProvider` to `<AdminApp>` (see [Auth Provider](/providers/auth/)), and install tiered IDE coding-agent skills + MCP config anytime via:

```bash
bunx @svadmin/create setup-agent --target all --mode both --write
bunx @svadmin/create doctor
```
