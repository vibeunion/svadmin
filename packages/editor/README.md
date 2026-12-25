# `@svadmin/editor`

Pure-Tailwind CSS v4 Tiptap-based rich-text editor for Svelte 5 (`11/11` zero-`<style>` `.svelte` components) with modular toolbars and layered ProseMirror `.tiptap` document typography.

## Install & Tailwind CSS v4 Entry

```bash
bun add @svadmin/editor
```

```css
/* src/app.css */
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/editor/tailwind.css";
```

## Usage

```svelte
<script lang="ts">
  import { Editor, fullPreset } from '@svadmin/editor';
  let content = $state('<p>Hello World</p>');
</script>

<Editor bind:value={content} extensions={fullPreset()} placeholder="Start writing..." />
```

To enable `type: 'richtext'` fields inside `AutoForm` / `ShowPage`, register `Editor` once at app startup:

```ts
import { setRichTextEditor } from '@svadmin/ui';
import { Editor } from '@svadmin/editor';

setRichTextEditor(Editor);
```

Exports include `Editor`, `Toolbar`, `ToolbarButton`, `ToolbarGroup`, `ToolbarSelect`, `BubbleMenu`, `FloatingMenu`, `ColorPicker`, `LinkPopover`, `TableMenu`, `ImageUpload`, and presets `fullPreset`, `minimalPreset`, and `prosePreset`.

License: MIT
