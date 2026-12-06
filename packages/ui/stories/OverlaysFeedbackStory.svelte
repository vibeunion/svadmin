<script lang="ts">
  import Popconfirm from '../src/components/Popconfirm.svelte';
  import * as Sheet from '../src/components/ui/sheet/index.js';
  import * as Dialog from '../src/components/ui/dialog/index.js';
  import Image from '../src/components/Image.svelte';
  import ImagePreviewGroup from '../src/components/ImagePreviewGroup.svelte';
  import Button from '../src/components/ui/button/button.svelte';

  type StoryKind = 'popconfirm-async' | 'sheet-sides' | 'dialog-draggable' | 'image-group';

  let { kind, theme = 'light' }: { kind: StoryKind; theme?: 'light' | 'dark' } = $props();
  let statusText = $state('Idle');
  let sheetOpen = $state(false);
  let nestedSheetOpen = $state(false);
  let dialogOpen = $state(false);
  let dialogFullscreen = $state(false);
  const sampleSrc = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64"><rect width="96" height="64" fill="currentColor"/></svg>';
</script>

<div class="p-6 bg-background text-foreground space-y-4" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'popconfirm-async'}
    <div class="flex items-center gap-3">
      <Popconfirm
        title="Confirm archive action?"
        onConfirm={async () => {
          await new Promise((resolve) => setTimeout(resolve, 150));
          statusText = 'Archived';
        }}
      >
        <Button type="button" size="sm">Archive Item</Button>
      </Popconfirm>
      <span class="text-xs text-muted-foreground">{statusText}</span>
    </div>
  {:else if kind === 'sheet-sides'}
    <div class="flex items-center gap-3">
      <Button type="button" size="sm" onclick={() => { sheetOpen = true; }}>Open Resizable Sheet</Button>
    </div>
    <Sheet.Root bind:open={sheetOpen}>
      <Sheet.Content side="right" resizable push>
        <Sheet.Header>
          <Sheet.Title>Primary Drawer</Sheet.Title>
          <Sheet.Description>Supports left/right/top/bottom, resize handle, and push stacking.</Sheet.Description>
        </Sheet.Header>
        <div class="mt-4">
          <Button type="button" size="sm" variant="outline" onclick={() => { nestedSheetOpen = true; }}>Open Nested Sheet</Button>
        </div>
      </Sheet.Content>
    </Sheet.Root>
    <Sheet.Root bind:open={nestedSheetOpen}>
      <Sheet.Content side="right">
        <Sheet.Header>
          <Sheet.Title>Stacked Drawer</Sheet.Title>
        </Sheet.Header>
      </Sheet.Content>
    </Sheet.Root>
  {:else if kind === 'dialog-draggable'}
    <Button type="button" size="sm" onclick={() => { dialogOpen = true; }}>Open Draggable Dialog</Button>
    <Dialog.Root bind:open={dialogOpen}>
      <Dialog.Content draggable fullscreenable bind:fullscreen={dialogFullscreen}>
        <Dialog.Header>
          <Dialog.Title>Draggable & Fullscreenable Modal</Dialog.Title>
          <Dialog.Description>Drag the header bar or toggle the fullscreen icon button.</Dialog.Description>
        </Dialog.Header>
      </Dialog.Content>
    </Dialog.Root>
  {:else}
    <ImagePreviewGroup>
      <div class="flex gap-3">
        <Image src={sampleSrc} alt="Gallery Item 1" width={96} height={64} preview />
        <Image src={sampleSrc} alt="Gallery Item 2" width={96} height={64} preview />
      </div>
    </ImagePreviewGroup>
  {/if}
</div>
