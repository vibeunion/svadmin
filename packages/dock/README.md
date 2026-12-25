# `@svadmin/dock`

Zero-`<style>` pure-Tailwind CSS v4 IDE split-pane and dockable workspace components (`SplitPane`, `DockLayout`, `DockWorkspace`) for Svelte 5 admin consoles.

## Install & Tailwind CSS v4 Entry

```bash
bun add @svadmin/dock
```

```css
/* src/app.css */
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/dock/tailwind.css";
```

## Usage

```svelte
<script lang="ts">
  import { SplitPane, DockWorkspace } from '@svadmin/dock';
</script>

<SplitPane panes={[{ id: 'inspector', defaultSize: 28 }, { id: 'canvas', defaultSize: 72 }]}>
  {#snippet children(pane)}
    <div class="h-full p-3">{pane.id}</div>
  {/snippet}
</SplitPane>
```

License: MIT
