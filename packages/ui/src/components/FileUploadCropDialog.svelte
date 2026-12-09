<script lang="ts">
  import * as Dialog from './ui/dialog/index.js';
  import ImageCropper from './ImageCropper.svelte';
  import { onDestroy } from 'svelte';

  interface Props {
    file: File | null;
    aspectRatio?: number | undefined;
    shape?: 'rect' | 'round' | undefined;
    onConfirm: (cropped: File) => void;
    onCancel: () => void;
  }

  let { file, aspectRatio = 1, shape = 'rect', onConfirm, onCancel }: Props = $props();

  let imageUrl = $state('');
  let prevUrl = '';

  $effect(() => {
    if (prevUrl && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(prevUrl);
      prevUrl = '';
    }
    if (file && typeof URL.createObjectURL === 'function') {
      const nextUrl = URL.createObjectURL(file);
      prevUrl = nextUrl;
      imageUrl = nextUrl;
    } else {
      imageUrl = '';
    }
  });

  onDestroy(() => {
    if (prevUrl && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(prevUrl);
    }
  });

  async function handleCropped(dataUrl: string): Promise<void> {
    if (!file) return;
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      onConfirm(new File([blob], file.name, { type: blob.type || file.type || 'image/png' }));
    } catch {
      onConfirm(file);
    }
  }
</script>

<Dialog.Root open={Boolean(file)} onOpenChange={(next) => { if (!next) onCancel(); }}>
  <Dialog.Content class="max-w-md" data-svadmin-component="FileUploadCropDialog">
    <Dialog.Header>
      <Dialog.Title>Crop Image</Dialog.Title>
    </Dialog.Header>
    {#if imageUrl}
      <div class={shape === 'round' ? '[&_img]:rounded-full [&_canvas]:rounded-full' : ''}>
        <ImageCropper {imageUrl} {aspectRatio} oncrop={(url) => { void handleCropped(url); }} oncancel={onCancel} />
      </div>
    {/if}
  </Dialog.Content>
</Dialog.Root>
