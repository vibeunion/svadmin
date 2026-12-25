---
title: Flow Canvas (@svadmin/flow)
description: Add an optional pure-Tailwind CSS v4 draggable node canvas without coupling @xyflow/svelte to svadmin core
---

`@svadmin/flow` is an optional browser package for Svelte 5 graph and workflow editors. It wraps `@xyflow/svelte` with a two-way-bound `FlowCanvas` and a zero-`<style>` pure-Tailwind CSS v4 `FlowPalette`, keeping graph persistence, authorization, and execution semantics in the host application.

```bash
bun add @svadmin/flow svelte
```

## Stylesheet Integration

In Tailwind CSS v4 applications (recommended), add `@svadmin/flow/tailwind.css` once in `src/app.css` — it registers the package's `@source` directives alongside the layered Svelte Flow canvas bridge rules:

```css
/* src/app.css */
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/flow/tailwind.css";
```

For standalone hosts without `@tailwindcss/vite`, `@svadmin/flow/flow.css` remains exported for the base canvas container bridge.

## Build a Draggable Graph Editor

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
    { id: 'start', type: 'input', position: { x: 80, y: 80 }, data: { label: 'Start' } },
  ]);
  let edges = $state<FlowEdge[]>([]);
  let seq = 0;

  const palette: FlowPaletteItem[] = [
    { id: 'review', type: 'default', label: 'Human Review', data: { label: 'Human Review' } },
    { id: 'finish', type: 'output', label: 'Complete', data: { label: 'Complete' } },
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

`FlowPalette` encodes a typed `FLOW_PALETTE_MIME_TYPE` drag payload and supports keyboard click-to-insert accessibility. When dropped onto `FlowCanvas`, `onitemdrop` receives the template item and projected flow-space coordinates so the host controls ID allocation and domain validation.

## Public API

| Export | Purpose |
| --- | --- |
| `FlowCanvas` | Zero-`<style>` two-way-bound graph canvas with background, controls, minimap, and palette drop target |
| `FlowPalette` | Pure-Tailwind CSS v4 keyboard-accessible node template palette supporting drag and click insertion |
| `FlowNode`, `FlowEdge`, `FlowCanvasApi` | Typed Svelte Flow node, edge, and imperative viewport handle types |
| `FlowPaletteItem`, `FlowItemDropDetail` | Host-owned palette item and projected drop coordinate contracts |
| `encodeFlowPaletteItem`, `decodeFlowPaletteItem`, `readFlowPaletteItem`, `FLOW_PALETTE_MIME_TYPE` | Drag-and-drop payload serialization helpers for custom palettes |
