<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type {
    CarouselDeckWidgetProps,
    CodeBlockWidgetProps,
    ImageGalleryWidgetProps,
    MarkdownBlockWidgetProps,
  } from '../chat-media-definitions.js';
  import {
    parseSafeMarkdownBlocks,
    resolveSafeGalleryUrl,
    type MarkdownInlineSegment,
  } from '../chat-media-utils.js';

  let { widgetId, widgetType = 'markdown-block', props }: SurfaceWidgetRendererProps = $props();
  const effectiveType = $derived(widgetType);

  const carousel = $derived(props as unknown as CarouselDeckWidgetProps);
  const codeBlock = $derived(props as unknown as CodeBlockWidgetProps);
  const markdown = $derived(props as unknown as MarkdownBlockWidgetProps);
  const gallery = $derived(props as unknown as ImageGalleryWidgetProps);

  let activeSlide = $state(0);
  let copied = $state(false);
  let activeImageIndex = $state<number | null>(null);

  const carouselItems = $derived(carousel.items ?? []);
  const markdownBlocks = $derived(parseSafeMarkdownBlocks(markdown.content ?? ''));
  const codeLines = $derived((codeBlock.code ?? '').split('\n'));
  const codeNewline = '\n';
  const galleryImages = $derived.by(() => {
    const list = gallery.images ?? [];
    return list.map((image, index) => {
      const safeUrl = resolveSafeGalleryUrl(image as unknown as Record<string, unknown>);
      const rawRatio = image.aspectRatio;
      const ratioText = typeof rawRatio === 'number'
        ? String(rawRatio)
        : typeof rawRatio === 'string' && /^\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?$/u.test(rawRatio.trim())
          ? rawRatio.trim()
          : undefined;
      return {
        index,
        alt: image.alt,
        caption: image.caption,
        placeholderTone: image.placeholderTone ?? 'neutral',
        safeUrl,
        ratioText,
      };
    });
  });
  const activeImage = $derived(
    activeImageIndex === null ? null : galleryImages[activeImageIndex] ?? null,
  );

  function goPrev(): void {
    activeSlide = Math.max(0, activeSlide - 1);
  }

  function goNext(): void {
    activeSlide = Math.min(Math.max(0, carouselItems.length - 1), activeSlide + 1);
  }

  async function copyCode(): Promise<void> {
    const text = codeBlock.code ?? '';
    try {
      await globalThis.navigator?.clipboard?.writeText(text);
    } catch {
      // Clipboard unavailable in headless/SSR contexts; still acknowledge the copy action.
    }
    copied = true;
  }
</script>

{#snippet inlineSegments(segments: readonly MarkdownInlineSegment[])}
  {#each segments as segment, idx (`${segment.kind}:${idx}`)}
    {#if segment.kind === 'code'}
      <code class="svadmin-chat-media__inline-code" data-slot="surface-markdown-code">{segment.text}</code>
    {:else if segment.kind === 'strong'}
      <strong>{segment.text}</strong>
    {:else}
      {segment.text}
    {/if}
  {/each}
{/snippet}

{#if effectiveType === 'carousel-deck'}
  <section class="svadmin-chat-media svadmin-chat-media__carousel" data-surface-widget="carousel-deck" data-widget-id={widgetId} data-testid="surface-carousel-deck">
    <header class="svadmin-chat-media__head">
      <h3 class="svadmin-chat-media__title">{carousel.title}</h3>
      <div class="svadmin-chat-media__nav">
        <button type="button" class="svadmin-chat-media__nav-btn" aria-label="Previous slide" data-testid="surface-carousel-prev" onclick={goPrev} disabled={activeSlide <= 0}>‹</button>
        <span class="svadmin-chat-media__count" data-testid="surface-carousel-count">{activeSlide + 1}/{Math.max(1, carouselItems.length)}</span>
        <button type="button" class="svadmin-chat-media__nav-btn" aria-label="Next slide" data-testid="surface-carousel-next" onclick={goNext} disabled={activeSlide >= carouselItems.length - 1}>›</button>
      </div>
    </header>
    <div class="svadmin-chat-media__viewport" role="region" aria-roledescription="carousel" aria-label={carousel.title}>
      <div class="svadmin-chat-media__track" style="transform:translateX(-{activeSlide * 100}%);">
        {#each carouselItems as item, idx (`${item.id ?? item.title}:${idx}`)}
          <article class="svadmin-chat-media__card" class:is-active={idx === activeSlide} data-testid="surface-carousel-card" aria-hidden={idx !== activeSlide}>
            <div class="svadmin-chat-media__card-head">
              <strong class="svadmin-chat-media__card-title">{item.title}</strong>
              {#if item.badge}
                <span class="svadmin-chat-media__badge">{item.badge}</span>
              {/if}
            </div>
            {#if item.subtitle}
              <p class="svadmin-chat-media__card-sub">{item.subtitle}</p>
            {/if}
            {#if item.meta || item.actionLabel}
              <div class="svadmin-chat-media__card-foot">
                {#if item.meta}<span class="svadmin-chat-media__meta">{item.meta}</span>{/if}
                {#if item.actionLabel}
                  <button type="button" class="svadmin-chat-media__action">{item.actionLabel}</button>
                {/if}
              </div>
            {/if}
          </article>
        {/each}
      </div>
    </div>
  </section>
{:else if effectiveType === 'code-block'}
  <section class="svadmin-chat-media svadmin-chat-media__code" data-surface-widget="code-block" data-widget-id={widgetId} data-testid="surface-code-block">
    <header class="svadmin-chat-media__head">
      <div class="svadmin-chat-media__code-meta">
        <h3 class="svadmin-chat-media__title">{codeBlock.title ?? codeBlock.filename ?? codeBlock.language}</h3>
        <span class="svadmin-chat-media__badge" data-testid="surface-code-language">{codeBlock.language}</span>
        {#if codeBlock.filename && codeBlock.title}
          <span class="svadmin-chat-media__meta">{codeBlock.filename}</span>
        {/if}
      </div>
      <button type="button" class="svadmin-chat-media__copy-btn" data-slot="surface-code-copy" data-testid="surface-code-copy" onclick={() => void copyCode()}>
        {copied ? 'Copied' : 'Copy'}
      </button>
    </header>
    <pre class="svadmin-chat-media__pre" data-testid="surface-code-pre"><code data-language={codeBlock.language}>{#each codeLines as line, idx (`ln:${idx}`)}{#if codeBlock.showLineNumbers}<span class="svadmin-chat-media__line-no" aria-hidden="true">{idx + 1}</span>{/if}<span class="svadmin-chat-media__code-line">{line}</span>{#if idx < codeLines.length - 1}{codeNewline}{/if}{/each}</code></pre>
  </section>
{:else if effectiveType === 'image-gallery'}
  <section class="svadmin-chat-media svadmin-chat-media__gallery" data-surface-widget="image-gallery" data-widget-id={widgetId} data-testid="surface-image-gallery">
    {#if gallery.title}
      <header class="svadmin-chat-media__head">
        <h3 class="svadmin-chat-media__title">{gallery.title}</h3>
      </header>
    {/if}
    <div class="svadmin-chat-media__grid">
      {#each galleryImages as image (`img:${image.index}`)}
        <button
          type="button"
          class="svadmin-chat-media__thumb"
          class:is-active={activeImageIndex === image.index}
          data-testid="surface-gallery-thumb"
          style={image.ratioText ? `aspect-ratio:${image.ratioText};` : undefined}
          aria-label={`Open image: ${image.alt}`}
          onclick={() => { activeImageIndex = image.index; }}
        >
          {#if image.safeUrl}
            <img class="svadmin-chat-media__img" src={image.safeUrl} alt={image.alt} loading="lazy" />
          {:else}
            <span class="svadmin-chat-media__placeholder tone-{image.placeholderTone}" data-testid="surface-gallery-placeholder">
              <span>{image.alt}</span>
            </span>
          {/if}
          {#if image.caption}
            <span class="svadmin-chat-media__caption">{image.caption}</span>
          {/if}
        </button>
      {/each}
    </div>
    {#if activeImage}
      <div class="svadmin-chat-media__lightbox" role="dialog" aria-modal="true" aria-label={activeImage.alt} data-testid="surface-gallery-lightbox">
        <div class="svadmin-chat-media__lightbox-panel">
          <header class="svadmin-chat-media__head">
            <strong class="svadmin-chat-media__card-title">{activeImage.alt}</strong>
            <button type="button" class="svadmin-chat-media__nav-btn" aria-label="Close image preview" data-testid="surface-gallery-close" onclick={() => { activeImageIndex = null; }}>×</button>
          </header>
          {#if activeImage.safeUrl}
            <img class="svadmin-chat-media__lightbox-img" src={activeImage.safeUrl} alt={activeImage.alt} />
          {:else}
            <div class="svadmin-chat-media__lightbox-placeholder tone-{activeImage.placeholderTone}">{activeImage.alt}</div>
          {/if}
          {#if activeImage.caption}
            <p class="svadmin-chat-media__card-sub">{activeImage.caption}</p>
          {/if}
        </div>
      </div>
    {/if}
  </section>
{:else}
  <section class="svadmin-chat-media svadmin-chat-media__markdown" data-surface-widget="markdown-block" data-widget-id={widgetId} data-testid="surface-markdown-block">
    {#if markdown.title}
      <h3 class="svadmin-chat-media__title">{markdown.title}</h3>
    {/if}
    <div class="svadmin-chat-media__prose">
      {#each markdownBlocks as block, bIdx (`block:${bIdx}:${block.kind}`)}
        {#if block.kind === 'heading'}
          <svelte:element this={`h${Math.min(3, Math.max(2, block.level))}`} class="svadmin-chat-media__prose-heading">
            {@render inlineSegments(block.segments)}
          </svelte:element>
        {:else if block.kind === 'list'}
          {#if block.ordered}
            <ol class="svadmin-chat-media__prose-list">
              {#each block.items as item, iIdx (`item:${iIdx}`)}
                <li>{@render inlineSegments(item)}</li>
              {/each}
            </ol>
          {:else}
            <ul class="svadmin-chat-media__prose-list">
              {#each block.items as item, iIdx (`item:${iIdx}`)}
                <li>{@render inlineSegments(item)}</li>
              {/each}
            </ul>
          {/if}
        {:else if block.kind === 'code'}
          <pre class="svadmin-chat-media__pre"><code data-language={block.language}>{block.code}</code></pre>
        {:else}
          <p class="svadmin-chat-media__prose-p">{@render inlineSegments(block.segments)}</p>
        {/if}
      {/each}
    </div>
  </section>
{/if}

<style>
  .svadmin-chat-media { display: flex; flex-direction: column; gap: 0.625rem; padding: 1rem; border: 1px solid var(--border); border-radius: 0.75rem; background: var(--card); color: var(--foreground); min-width: 0; }
  .svadmin-chat-media__head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .svadmin-chat-media__title { margin: 0; font-size: 0.9375rem; font-weight: 600; color: var(--foreground); }
  .svadmin-chat-media__nav { display: inline-flex; align-items: center; gap: 0.375rem; }
  .svadmin-chat-media__nav-btn { width: 1.75rem; height: 1.75rem; border: 1px solid var(--border); border-radius: 999px; background: var(--background); color: var(--foreground); cursor: pointer; }
  .svadmin-chat-media__nav-btn:disabled { opacity: 0.45; cursor: default; }
  .svadmin-chat-media__count { font-size: 0.6875rem; color: var(--muted-foreground); font-variant-numeric: tabular-nums; }
  .svadmin-chat-media__viewport { overflow: hidden; }
  .svadmin-chat-media__track { display: flex; transition: transform 180ms ease; }
  .svadmin-chat-media__card { flex: 0 0 100%; display: flex; flex-direction: column; gap: 0.375rem; padding: 0.75rem; border: 1px solid var(--border); border-radius: 0.5rem; background: var(--background); box-sizing: border-box; }
  .svadmin-chat-media__card.is-active { border-color: var(--primary); }
  .svadmin-chat-media__card-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .svadmin-chat-media__card-title { font-size: 0.875rem; color: var(--foreground); }
  .svadmin-chat-media__card-sub { margin: 0; font-size: 0.75rem; color: var(--muted-foreground); }
  .svadmin-chat-media__card-foot { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .svadmin-chat-media__badge { padding: 0.125rem 0.5rem; border-radius: 999px; background: var(--muted); color: var(--muted-foreground); font-size: 0.6875rem; font-family: ui-monospace, monospace; }
  .svadmin-chat-media__meta { font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-chat-media__action, .svadmin-chat-media__copy-btn { padding: 0.25rem 0.625rem; border: 1px solid var(--border); border-radius: 0.375rem; background: var(--background); color: var(--foreground); font-size: 0.75rem; cursor: pointer; }
  .svadmin-chat-media__action:hover, .svadmin-chat-media__copy-btn:hover { border-color: var(--primary); color: var(--primary); }
  .svadmin-chat-media__code-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .svadmin-chat-media__pre { margin: 0; padding: 0.75rem; border-radius: 0.5rem; background: var(--muted); color: var(--foreground); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.75rem; overflow-x: auto; }
  .svadmin-chat-media__line-no { display: inline-block; min-width: 1.5rem; margin-right: 0.5rem; color: var(--muted-foreground); user-select: none; text-align: end; }
  .svadmin-chat-media__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: 0.5rem; }
  .svadmin-chat-media__thumb { position: relative; display: flex; flex-direction: column; padding: 0; overflow: hidden; border: 1px solid var(--border); border-radius: 0.5rem; background: var(--background); color: inherit; cursor: pointer; text-align: start; }
  .svadmin-chat-media__thumb.is-active { border-color: var(--primary); }
  .svadmin-chat-media__img, .svadmin-chat-media__placeholder { width: 100%; height: 100%; min-height: 5rem; object-fit: cover; display: flex; align-items: center; justify-content: center; }
  .svadmin-chat-media__placeholder { padding: 0.5rem; background: var(--muted); color: var(--muted-foreground); font-size: 0.75rem; text-align: center; }
  .svadmin-chat-media__caption { padding: 0.25rem 0.5rem; font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-chat-media__lightbox { position: fixed; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center; padding: 1rem; background: color-mix(in oklch, var(--foreground) 55%, transparent); }
  .svadmin-chat-media__lightbox-panel { display: flex; flex-direction: column; gap: 0.5rem; max-width: 32rem; width: 100%; padding: 0.75rem; border: 1px solid var(--border); border-radius: 0.75rem; background: var(--card); }
  .svadmin-chat-media__lightbox-img, .svadmin-chat-media__lightbox-placeholder { width: 100%; max-height: 20rem; object-fit: contain; border-radius: 0.5rem; }
  .svadmin-chat-media__lightbox-placeholder { display: flex; align-items: center; justify-content: center; padding: 2rem 1rem; background: var(--muted); color: var(--muted-foreground); }
  .svadmin-chat-media__prose { display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.8125rem; line-height: 1.5; color: var(--foreground); }
  .svadmin-chat-media__prose-heading { margin: 0; font-weight: 600; color: var(--foreground); }
  .svadmin-chat-media__prose-p { margin: 0; }
  .svadmin-chat-media__prose-list { margin: 0; padding-inline-start: 1.25rem; }
  .svadmin-chat-media__inline-code { padding: 0.05rem 0.3rem; border-radius: 0.25rem; background: var(--muted); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.75rem; }
</style>
