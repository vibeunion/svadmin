<script lang="ts">
  import LiteMediaThumbnail from './LiteMediaThumbnail.svelte';

  export interface LiteMediaGalleryItem {
    id: string | number;
    src: string;
    thumbSrc?: string;
    type?: 'image' | 'video' | 'audio' | 'document' | string;
    title?: string;
    description?: string;
    size?: string;
    dimensions?: string;
    uploadDate?: string;
    uploader?: string;
  }

  interface Props {
    title?: string;
    items?: LiteMediaGalleryItem[];
    maxDisplay?: number;
    watermarkText?: string;
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Media gallery',
    items = [],
    maxDisplay = 12,
    watermarkText = '',
    emptyText = 'No media',
    class: className = '',
  }: Props = $props();

  const visible = $derived(items.slice(0, Math.max(0, maxDisplay)));
</script>

<section class="lite-card {className}" aria-label={title} data-kind="media-gallery">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">{items.length} items{watermarkText ? ` · ${watermarkText}` : ''}</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if items.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <ul class="lite-media-gallery">
        {#each visible as item (item.id)}
          <li class="lite-media-gallery__item">
            {#if (item.type ?? 'image') === 'image'}
              <LiteMediaThumbnail src={item.thumbSrc ?? item.src} alt={item.title ?? 'media item'} height={96} />
            {/if}
            <a href={item.src}>{item.title ?? item.src}</a>
            <span class="lite-muted">{item.type ?? 'image'}{item.size ? ` · ${item.size}` : ''}{item.uploadDate ? ` · ${item.uploadDate}` : ''}</span>
          </li>
        {/each}
      </ul>
      {#if items.length > visible.length}
        <p class="lite-muted">Showing {visible.length} of {items.length}</p>
      {/if}
    {/if}
  </div>
</section>