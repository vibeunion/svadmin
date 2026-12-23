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
      const ratioText =
        typeof rawRatio === 'number'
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
    activeImageIndex === null ? null : (galleryImages[activeImageIndex] ?? null),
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
      <code
        class="svadmin-chat-media__inline-code rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1 py-0.5 font-mono text-xs"
        data-slot="surface-markdown-code"
      >{segment.text}</code>
    {:else if segment.kind === 'strong'}
      <strong>{segment.text}</strong>
    {:else}
      {segment.text}
    {/if}
  {/each}
{/snippet}

{#if effectiveType === 'carousel-deck'}
  <section
    class="svadmin-chat-media svadmin-chat-media__carousel flex min-w-0 flex-col gap-2.5 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="carousel-deck"
    data-widget-id={widgetId}
    data-testid="surface-carousel-deck"
  >
    <header class="svadmin-chat-media__head flex items-center justify-between gap-2">
      <h3 class="svadmin-chat-media__title m-0 text-[15px] font-semibold text-foreground">{carousel.title}</h3>
      <div class="svadmin-chat-media__nav inline-flex items-center gap-1.5">
        <button
          type="button"
          class="svadmin-chat-media__nav-btn size-7 cursor-pointer rounded-full border border-border bg-background text-foreground disabled:cursor-default disabled:opacity-45"
          aria-label="Previous slide"
          data-testid="surface-carousel-prev"
          onclick={goPrev}
          disabled={activeSlide <= 0}
        >‹</button>
        <span class="svadmin-chat-media__count text-[11px] tabular-nums text-muted-foreground" data-testid="surface-carousel-count">
          {activeSlide + 1}/{Math.max(1, carouselItems.length)}
        </span>
        <button
          type="button"
          class="svadmin-chat-media__nav-btn size-7 cursor-pointer rounded-full border border-border bg-background text-foreground disabled:cursor-default disabled:opacity-45"
          aria-label="Next slide"
          data-testid="surface-carousel-next"
          onclick={goNext}
          disabled={activeSlide >= carouselItems.length - 1}
        >›</button>
      </div>
    </header>
    <div class="svadmin-chat-media__viewport overflow-hidden" role="region" aria-roledescription="carousel" aria-label={carousel.title}>
      <div class="svadmin-chat-media__track flex transition-transform duration-180" style="transform:translateX(-{activeSlide * 100}%);">
        {#each carouselItems as item, idx (`${item.id ?? item.title}:${idx}`)}
          <article
            class="svadmin-chat-media__card box-border flex shrink-0 basis-full flex-col gap-1.5 rounded-[4px] border bg-background p-3 {idx === activeSlide
              ? 'is-active border-primary'
              : 'border-border'}"
            data-testid="surface-carousel-card"
            aria-hidden={idx !== activeSlide}
          >
            <div class="svadmin-chat-media__card-head flex items-center justify-between gap-2">
              <strong class="svadmin-chat-media__card-title text-sm text-foreground">{item.title}</strong>
              {#if item.badge}
                <span class="svadmin-chat-media__badge rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {item.badge}
                </span>
              {/if}
            </div>
            {#if item.subtitle}
              <p class="svadmin-chat-media__card-sub m-0 text-xs text-muted-foreground">{item.subtitle}</p>
            {/if}
            {#if item.meta || item.actionLabel}
              <div class="svadmin-chat-media__card-foot flex items-center justify-between gap-2">
                {#if item.meta}<span class="svadmin-chat-media__meta text-[11px] text-muted-foreground">{item.meta}</span>{/if}
                {#if item.actionLabel}
                  <button
                    type="button"
                    class="svadmin-chat-media__action cursor-pointer rounded-[2px] border border-border bg-background px-2.5 py-1 text-xs text-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    {item.actionLabel}
                  </button>
                {/if}
              </div>
            {/if}
          </article>
        {/each}
      </div>
    </div>
  </section>
{:else if effectiveType === 'code-block'}
  <section
    class="svadmin-chat-media svadmin-chat-media__code flex min-w-0 flex-col gap-2.5 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="code-block"
    data-widget-id={widgetId}
    data-testid="surface-code-block"
  >
    <header class="svadmin-chat-media__head flex items-center justify-between gap-2">
      <div class="svadmin-chat-media__code-meta flex flex-wrap items-center gap-2">
        <h3 class="svadmin-chat-media__title m-0 text-[15px] font-semibold text-foreground">
          {codeBlock.title ?? codeBlock.filename ?? codeBlock.language}
        </h3>
        <span
          class="svadmin-chat-media__badge rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
          data-testid="surface-code-language"
        >
          {codeBlock.language}
        </span>
        {#if codeBlock.filename && codeBlock.title}
          <span class="svadmin-chat-media__meta text-[11px] text-muted-foreground">{codeBlock.filename}</span>
        {/if}
      </div>
      <button
        type="button"
        class="svadmin-chat-media__copy-btn cursor-pointer rounded-[2px] border border-border bg-background px-2.5 py-1 text-xs text-foreground transition-colors hover:border-primary hover:text-primary"
        data-slot="surface-code-copy"
        data-testid="surface-code-copy"
        onclick={() => void copyCode()}
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </header>
    <pre
      class="svadmin-chat-media__pre m-0 overflow-x-auto rounded-[4px] bg-[var(--svadmin-fill-2,var(--muted))] p-3 font-mono text-xs text-foreground"
      data-testid="surface-code-pre"
    ><code data-language={codeBlock.language}>{#each codeLines as line, idx (`ln:${idx}`)}{#if codeBlock.showLineNumbers}<span class="svadmin-chat-media__line-no me-2 inline-block min-w-6 select-none text-end tabular-nums text-muted-foreground" aria-hidden="true">{idx + 1}</span>{/if}<span class="svadmin-chat-media__code-line">{line}</span>{#if idx < codeLines.length - 1}{codeNewline}{/if}{/each}</code></pre>
  </section>
{:else if effectiveType === 'image-gallery'}
  <section
    class="svadmin-chat-media svadmin-chat-media__gallery flex min-w-0 flex-col gap-2.5 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="image-gallery"
    data-widget-id={widgetId}
    data-testid="surface-image-gallery"
  >
    {#if gallery.title}
      <header class="svadmin-chat-media__head flex items-center justify-between gap-2">
        <h3 class="svadmin-chat-media__title m-0 text-[15px] font-semibold text-foreground">{gallery.title}</h3>
      </header>
    {/if}
    <div class="svadmin-chat-media__grid grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2">
      {#each galleryImages as image (`img:${image.index}`)}
        <button
          type="button"
          class="svadmin-chat-media__thumb relative flex cursor-pointer flex-col overflow-hidden rounded-[4px] border bg-background p-0 text-start text-inherit {activeImageIndex === image.index
            ? 'is-active border-primary'
            : 'border-border'}"
          data-testid="surface-gallery-thumb"
          style={image.ratioText ? `aspect-ratio:${image.ratioText};` : undefined}
          aria-label={`Open image: ${image.alt}`}
          onclick={() => {
            activeImageIndex = image.index;
          }}
        >
          {#if image.safeUrl}
            <img class="svadmin-chat-media__img min-h-20 size-full object-cover" src={image.safeUrl} alt={image.alt} loading="lazy" />
          {:else}
            <span
              class="svadmin-chat-media__placeholder tone-{image.placeholderTone} flex min-h-20 size-full items-center justify-center bg-[var(--svadmin-fill-2,var(--muted))] p-2 text-center text-xs text-muted-foreground"
              data-testid="surface-gallery-placeholder"
            >
              <span>{image.alt}</span>
            </span>
          {/if}
          {#if image.caption}
            <span class="svadmin-chat-media__caption px-2 py-1 text-[11px] text-muted-foreground">{image.caption}</span>
          {/if}
        </button>
      {/each}
    </div>
    {#if activeImage}
      <div
        class="svadmin-chat-media__lightbox fixed inset-0 z-50 flex items-center justify-center bg-foreground/55 p-4"
        role="dialog"
        aria-modal="true"
        aria-label={activeImage.alt}
        data-testid="surface-gallery-lightbox"
      >
        <div class="svadmin-chat-media__lightbox-panel flex w-full max-w-lg flex-col gap-2 rounded-[4px] border border-border bg-card p-3">
          <header class="svadmin-chat-media__head flex items-center justify-between gap-2">
            <strong class="svadmin-chat-media__card-title text-sm text-foreground">{activeImage.alt}</strong>
            <button
              type="button"
              class="svadmin-chat-media__nav-btn size-7 cursor-pointer rounded-full border border-border bg-background text-foreground"
              aria-label="Close image preview"
              data-testid="surface-gallery-close"
              onclick={() => {
                activeImageIndex = null;
              }}
            >×</button>
          </header>
          {#if activeImage.safeUrl}
            <img class="svadmin-chat-media__lightbox-img max-h-80 w-full rounded-[4px] object-contain" src={activeImage.safeUrl} alt={activeImage.alt} />
          {:else}
            <div class="svadmin-chat-media__lightbox-placeholder tone-{activeImage.placeholderTone} flex max-h-80 w-full items-center justify-center rounded-[4px] bg-[var(--svadmin-fill-2,var(--muted))] px-4 py-8 text-muted-foreground">
              {activeImage.alt}
            </div>
          {/if}
          {#if activeImage.caption}
            <p class="svadmin-chat-media__card-sub m-0 text-xs text-muted-foreground">{activeImage.caption}</p>
          {/if}
        </div>
      </div>
    {/if}
  </section>
{:else}
  <section
    class="svadmin-chat-media svadmin-chat-media__markdown flex min-w-0 flex-col gap-2.5 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="markdown-block"
    data-widget-id={widgetId}
    data-testid="surface-markdown-block"
  >
    {#if markdown.title}
      <h3 class="svadmin-chat-media__title m-0 text-[15px] font-semibold text-foreground">{markdown.title}</h3>
    {/if}
    <div class="svadmin-chat-media__prose flex flex-col gap-2 text-[13px] leading-normal text-foreground">
      {#each markdownBlocks as block, bIdx (`block:${bIdx}:${block.kind}`)}
        {#if block.kind === 'heading'}
          <svelte:element this={`h${Math.min(3, Math.max(2, block.level))}`} class="svadmin-chat-media__prose-heading m-0 font-semibold text-foreground">
            {@render inlineSegments(block.segments)}
          </svelte:element>
        {:else if block.kind === 'list'}
          {#if block.ordered}
            <ol class="svadmin-chat-media__prose-list m-0 ps-5">
              {#each block.items as item, iIdx (`item:${iIdx}`)}
                <li>{@render inlineSegments(item)}</li>
              {/each}
            </ol>
          {:else}
            <ul class="svadmin-chat-media__prose-list m-0 ps-5">
              {#each block.items as item, iIdx (`item:${iIdx}`)}
                <li>{@render inlineSegments(item)}</li>
              {/each}
            </ul>
          {/if}
        {:else if block.kind === 'code'}
          <pre class="svadmin-chat-media__pre m-0 overflow-x-auto rounded-[4px] bg-[var(--svadmin-fill-2,var(--muted))] p-3 font-mono text-xs text-foreground"><code data-language={block.language}>{block.code}</code></pre>
        {:else}
          <p class="svadmin-chat-media__prose-p m-0">{@render inlineSegments(block.segments)}</p>
        {/if}
      {/each}
    </div>
  </section>
{/if}
