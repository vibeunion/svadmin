<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { ExternalLink, Unlink, Check } from '@lucide/svelte';
  import { t } from '@svadmin/core';
  import { EDITOR_LINK_INPUT_CLASS, EDITOR_TOOLBAR_BTN_CLASS } from './ToolbarButton.svelte';

  let { editor, onclose }: {
    editor: Editor;
    onclose?: () => void;
  } = $props();

  let url = $state('');
  let openInNewTab = $state(true);

  $effect(() => {
    const attrs = editor.getAttributes('link');
    url = (attrs['href'] as string) ?? '';
    openInNewTab = attrs['target'] === '_blank';
  });

  function applyLink() {
    if (!url) {
      editor.chain().focus().unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({
        href: url,
        target: openInNewTab ? '_blank' : null,
      }).run();
    }
    onclose?.();
  }

  function removeLink() {
    editor.chain().focus().unsetLink().run();
    onclose?.();
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyLink();
    }
    if (e.key === 'Escape') {
      onclose?.();
    }
  }
</script>

<div
  class="svadmin-link-popover z-50 flex animate-svadmin-menu-in motion-reduce:animate-none items-center gap-1.5 rounded-lg border border-[var(--editor-border,var(--border))] bg-popover px-2 py-1.5 shadow-popup motion-reduce:animate-none"
>
  <input
    class={EDITOR_LINK_INPUT_CLASS}
    type="url"
    placeholder={t('editor.link.url')}
    bind:value={url}
    onkeydown={handleKeydown}
  />

  <button
    type="button"
    class={EDITOR_TOOLBAR_BTN_CLASS}
    title={t('editor.link.openInNewTab')}
    data-active={openInNewTab}
    onclick={() => { openInNewTab = !openInNewTab; }}
  >
    <ExternalLink />
  </button>

  <button
    type="button"
    class={EDITOR_TOOLBAR_BTN_CLASS}
    title={t('editor.link.apply')}
    onclick={applyLink}
  >
    <Check />
  </button>

  {#if editor.isActive('link')}
    <button
      type="button"
      class={EDITOR_TOOLBAR_BTN_CLASS}
      title={t('editor.link.remove')}
      onclick={removeLink}
    >
      <Unlink />
    </button>
  {/if}
</div>
