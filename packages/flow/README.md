# `@svadmin/flow`

Optional pure-Tailwind CSS v4 Svelte 5 node-canvas package wrapping `@xyflow/svelte` with a two-way-bound `FlowCanvas` and a zero-`<style>` keyboard-accessible `FlowPalette`, keeping `@xyflow/svelte` decoupled from `@svadmin/core` and `@svadmin/ui`.

## Install & Tailwind CSS v4 Entry

```bash
bun add @svadmin/flow svelte
```

```css
/* src/app.css */
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/flow/tailwind.css";
```

(Standalone non-Tailwind hosts can still import `@svadmin/flow/flow.css`.)

## Minimal Draggable Canvas

```svelte
<script lang="ts">
  import { FlowCanvas, FlowPalette, type FlowEdge, type FlowItemDropDetail, type FlowNode } from '@svadmin/flow';

  let nodes = $state<FlowNode[]>([
    { id: 'start', type: 'input', position: { x: 80, y: 80 }, data: { label: 'Start' } },
  ]);
  let edges = $state<FlowEdge[]>([]);
  let seq = 0;

  const items = [
    { id: 'review', type: 'default', label: 'Review', data: { label: 'Review' } },
    { id: 'done', type: 'output', label: 'Done', data: { label: 'Done' } },
  ];

  function handleDrop({ item, position }: FlowItemDropDetail) {
    seq += 1;
    nodes = [...nodes, { id: `${item.id}-${seq}`, type: item.type ?? 'default', position, data: item.data ?? { label: item.label } }];
  }
</script>

<div class="grid h-[520px] grid-cols-[220px_minmax(0,1fr)] gap-3">
  <FlowPalette {items} />
  <FlowCanvas bind:nodes bind:edges onitemdrop={handleDrop} showMiniMap />
</div>
```

License: MIT
