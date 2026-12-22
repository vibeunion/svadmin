<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type {
    AccordionContainerWidgetProps,
    CarouselContainerWidgetProps,
    StackContainerWidgetProps,
    StepsContainerWidgetProps,
  } from '../openui-nested-containers.js';

  let { widgetId, widgetType, props, onSelectRecord, renderChildWidgets }: SurfaceWidgetRendererProps =
    $props();

  const stackProps = $derived(props as unknown as StackContainerWidgetProps);
  const accordionProps = $derived(props as unknown as AccordionContainerWidgetProps);
  const stepsProps = $derived(props as unknown as StepsContainerWidgetProps);
  const carouselProps = $derived(props as unknown as CarouselContainerWidgetProps);

  let openAccordionKeys = $state<string[]>(
    untrack(() => {
      const items = (props as unknown as AccordionContainerWidgetProps).items ?? [];
      const defaults = items.filter((item) => item.defaultOpen).map((item) => item.key);
      return defaults.length > 0 ? defaults : (items[0] ? [items[0].key] : []);
    }),
  );

  let activeStepIndex = $state<number>(
    untrack(() => Math.max(0, (props as unknown as StepsContainerWidgetProps).initialStep ?? 0)),
  );

  let activeSlideIndex = $state<number>(
    untrack(() => Math.max(0, (props as unknown as CarouselContainerWidgetProps).initialSlide ?? 0)),
  );

  function toggleAccordion(key: string): void {
    const allowMultiple = Boolean(accordionProps.multiple);
    if (openAccordionKeys.includes(key)) {
      openAccordionKeys = openAccordionKeys.filter((k) => k !== key);
    } else {
      openAccordionKeys = allowMultiple ? [...openAccordionKeys, key] : [key];
    }
    onSelectRecord?.({ sectionKey: key, open: openAccordionKeys.includes(key) });
  }

  function selectStep(idx: number): void {
    const list = stepsProps.steps ?? [];
    if (idx < 0 || idx >= list.length) return;
    activeStepIndex = idx;
    const step = list[idx];
    if (step) onSelectRecord?.({ stepIndex: idx, stepKey: step.key });
  }

  function selectSlide(idx: number): void {
    const slides = carouselProps.slides ?? [];
    if (slides.length === 0) return;
    const wrapped = ((idx % slides.length) + slides.length) % slides.length;
    activeSlideIndex = wrapped;
    const slide = slides[wrapped];
    if (slide) onSelectRecord?.({ slideIndex: wrapped, slideKey: slide.key });
  }

  function handleCarouselKeydown(event: KeyboardEvent): void {
    const slides = carouselProps.slides ?? [];
    if (slides.length <= 1) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectSlide(activeSlideIndex + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectSlide(activeSlideIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectSlide(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectSlide(slides.length - 1);
    }
  }
</script>

{#if widgetType === 'stack-container'}
  {@const dir = stackProps.direction ?? 'column'}
  {@const gap = stackProps.gap ?? 'md'}
  {@const minW = stackProps.minChildWidth}
  <div
    class="svadmin-surface-stack svadmin-surface-stack--{gap}"
    data-surface-widget="stack-container"
    data-widget-id={widgetId}
    data-direction={dir}
  >
    {#if stackProps.title}
      <h3 class="svadmin-surface-container__title">{stackProps.title}</h3>
    {/if}
    {#if renderChildWidgets && stackProps.widgetIds.length > 0}
      <div
        class="svadmin-surface-stack__body"
        data-auto-grid={dir === 'row' && minW ? 'true' : undefined}
        style={dir === 'row' && minW
          ? `display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,${minW}px),1fr));`
          : `display:flex;flex-direction:${dir};flex-wrap:${stackProps.wrap !== false ? 'wrap' : 'nowrap'};align-items:${stackProps.align ?? 'stretch'};`}
      >
        {@render renderChildWidgets(stackProps.widgetIds)}
      </div>
    {/if}
  </div>
{:else if widgetType === 'accordion-container'}
  {@const items = accordionProps.items ?? []}
  <div class="svadmin-surface-accordion" data-surface-widget="accordion-container" data-widget-id={widgetId}>
    {#if accordionProps.title}
      <h3 class="svadmin-surface-container__title">{accordionProps.title}</h3>
    {/if}
    {#each items as item (item.key)}
      {@const isOpen = openAccordionKeys.includes(item.key)}
      <div class="svadmin-surface-accordion__item" data-accordion-item={item.key} data-open={isOpen ? 'true' : 'false'}>
        <button
          type="button"
          class="svadmin-surface-accordion__trigger"
          id="{widgetId}-acc-btn-{item.key}"
          aria-expanded={isOpen}
          aria-controls="{widgetId}-acc-panel-{item.key}"
          onclick={() => toggleAccordion(item.key)}
        >
          <span class="svadmin-surface-accordion__heading">
            <strong>{item.title}</strong>
            {#if item.subtitle}
              <small>{item.subtitle}</small>
            {/if}
          </span>
          <span aria-hidden="true">{isOpen ? '−' : '+'}</span>
        </button>
        {#if isOpen}
          <div
            role="region"
            id="{widgetId}-acc-panel-{item.key}"
            aria-labelledby="{widgetId}-acc-btn-{item.key}"
            class="svadmin-surface-accordion__panel"
          >
            {#if renderChildWidgets && item.widgetIds && item.widgetIds.length > 0}
              {@render renderChildWidgets(item.widgetIds)}
            {/if}
          </div>
        {/if}
      </div>
    {/each}
  </div>
{:else if widgetType === 'steps-container'}
  {@const steps = stepsProps.steps ?? []}
  {@const safeIdx = Math.min(Math.max(0, activeStepIndex), Math.max(0, steps.length - 1))}
  {@const currentStep = steps[safeIdx]}
  <div class="svadmin-surface-steps" data-surface-widget="steps-container" data-widget-id={widgetId}>
    {#if stepsProps.title}
      <h3 class="svadmin-surface-container__title">{stepsProps.title}</h3>
    {/if}
    <div class="svadmin-surface-steps__rail" role="tablist" aria-label={stepsProps.title ?? 'Workflow steps'}>
      {#each steps as step, idx (step.key)}
        <button
          type="button"
          role="tab"
          aria-selected={idx === safeIdx}
          data-step-key={step.key}
          class="svadmin-surface-steps__btn"
          data-active={idx === safeIdx ? 'true' : undefined}
          onclick={() => selectStep(idx)}
        >
          <span class="svadmin-surface-steps__index">{idx + 1}</span>
          <span>{step.title}</span>
        </button>
      {/each}
    </div>
    {#if currentStep}
      <div class="svadmin-surface-steps__body" role="tabpanel" data-active-step={currentStep.key}>
        {#if currentStep.description}
          <p class="svadmin-surface-container__caption">{currentStep.description}</p>
        {/if}
        {#if renderChildWidgets && currentStep.widgetIds && currentStep.widgetIds.length > 0}
          {@render renderChildWidgets(currentStep.widgetIds)}
        {/if}
      </div>
    {/if}
  </div>
{:else if widgetType === 'carousel-container'}
  {@const slides = carouselProps.slides ?? []}
  {@const safeSlideIdx = Math.min(Math.max(0, activeSlideIndex), Math.max(0, slides.length - 1))}
  {@const activeSlide = slides[safeSlideIdx]}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div
    class="svadmin-surface-carousel"
    data-surface-widget="carousel-container"
    data-widget-id={widgetId}
    role="region"
    aria-roledescription="carousel"
    aria-label={carouselProps.title ?? 'Surface carousel'}
    tabindex="0"
    onkeydown={handleCarouselKeydown}
  >
    <div class="svadmin-surface-carousel__head">
      {#if carouselProps.title}
        <h3 class="svadmin-surface-container__title">{carouselProps.title}</h3>
      {/if}
      {#if slides.length > 1}
        <div class="svadmin-surface-carousel__controls">
          <button type="button" aria-label="Previous slide" onclick={() => selectSlide(safeSlideIdx - 1)}>‹</button>
          <span class="svadmin-surface-carousel__counter">{safeSlideIdx + 1} / {slides.length}</span>
          <button type="button" aria-label="Next slide" onclick={() => selectSlide(safeSlideIdx + 1)}>›</button>
        </div>
      {/if}
    </div>
    {#if activeSlide}
      <div class="svadmin-surface-carousel__slide" data-slide-key={activeSlide.key}>
        {#if activeSlide.title}
          <strong class="svadmin-surface-carousel__slide-title">{activeSlide.title}</strong>
        {/if}
        {#if activeSlide.caption}
          <p class="svadmin-surface-container__caption">{activeSlide.caption}</p>
        {/if}
        {#if renderChildWidgets && activeSlide.widgetIds.length > 0}
          {@render renderChildWidgets(activeSlide.widgetIds)}
        {/if}
      </div>
    {/if}
  </div>
{/if}

<style>
  .svadmin-surface-stack,
  .svadmin-surface-accordion,
  .svadmin-surface-steps,
  .svadmin-surface-carousel {
    padding: 0.875rem 1rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: var(--card);
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    min-width: 0;
  }
  .svadmin-surface-container__title {
    margin: 0;
    color: var(--foreground);
    font-size: 0.9375rem;
    font-weight: 600;
  }
  .svadmin-surface-container__caption {
    margin: 0;
    color: var(--muted-foreground);
    font-size: 0.8125rem;
  }
  .svadmin-surface-stack--sm .svadmin-surface-stack__body { gap: 0.5rem; }
  .svadmin-surface-stack--md .svadmin-surface-stack__body { gap: 0.875rem; }
  .svadmin-surface-stack--lg .svadmin-surface-stack__body { gap: 1.25rem; }
  .svadmin-surface-stack__body :global(.surface-grid) {
    display: contents;
  }
  .svadmin-surface-accordion__item {
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    overflow: hidden;
  }
  .svadmin-surface-accordion__trigger {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.625rem 0.875rem;
    border: 0;
    background: var(--muted);
    color: var(--foreground);
    font-size: 0.8125rem;
    cursor: pointer;
    text-align: start;
  }
  .svadmin-surface-accordion__heading {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }
  .svadmin-surface-accordion__heading small {
    color: var(--muted-foreground);
    font-size: 0.75rem;
  }
  .svadmin-surface-accordion__panel {
    padding: 0.75rem;
  }
  .svadmin-surface-steps__rail {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    border-bottom: 1px solid var(--border);
    padding-bottom: 0.625rem;
  }
  .svadmin-surface-steps__btn {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.375rem 0.625rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: transparent;
    color: var(--muted-foreground);
    font-size: 0.75rem;
    cursor: pointer;
  }
  .svadmin-surface-steps__btn[data-active='true'] {
    border-color: var(--primary);
    color: var(--primary);
    font-weight: 600;
  }
  .svadmin-surface-steps__index {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.25rem;
    height: 1.25rem;
    border-radius: 999px;
    background: var(--muted);
    font-size: 0.6875rem;
  }
  .svadmin-surface-carousel__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .svadmin-surface-carousel__controls {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    font-size: 0.75rem;
  }
  .svadmin-surface-carousel__controls button {
    width: 1.625rem;
    height: 1.625rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--background);
    color: var(--foreground);
    cursor: pointer;
  }
  .svadmin-surface-carousel__slide {
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }
  .svadmin-surface-carousel__slide-title {
    font-size: 0.875rem;
    color: var(--foreground);
  }
</style>
