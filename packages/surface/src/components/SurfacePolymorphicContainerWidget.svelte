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

  const containerShellClass = 'flex min-w-0 flex-col gap-3 rounded-[4px] border border-border bg-card px-4 py-3.5';
</script>

{#if widgetType === 'stack-container'}
  {@const dir = stackProps.direction ?? 'column'}
  {@const gap = stackProps.gap ?? 'md'}
  {@const gapClass = gap === 'sm' ? 'gap-2' : gap === 'lg' ? 'gap-5' : 'gap-3.5'}
  {@const minW = stackProps.minChildWidth}
  <div
    class="svadmin-surface-stack svadmin-surface-stack--{gap} {containerShellClass}"
    data-surface-widget="stack-container"
    data-widget-id={widgetId}
    data-direction={dir}
  >
    {#if stackProps.title}
      <h3 class="svadmin-surface-container__title m-0 text-[15px] font-semibold text-foreground">{stackProps.title}</h3>
    {/if}
    {#if renderChildWidgets && stackProps.widgetIds.length > 0}
      <div
        class="svadmin-surface-stack__body {gapClass} [&_.surface-grid]:contents"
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
  <div class="svadmin-surface-accordion {containerShellClass}" data-surface-widget="accordion-container" data-widget-id={widgetId}>
    {#if accordionProps.title}
      <h3 class="svadmin-surface-container__title m-0 text-[15px] font-semibold text-foreground">{accordionProps.title}</h3>
    {/if}
    {#each items as item (item.key)}
      {@const isOpen = openAccordionKeys.includes(item.key)}
      <div class="svadmin-surface-accordion__item overflow-hidden rounded-[4px] border border-border" data-accordion-item={item.key} data-open={isOpen ? 'true' : 'false'}>
        <button
          type="button"
          class="svadmin-surface-accordion__trigger flex w-full cursor-pointer items-center justify-between border-0 bg-[var(--svadmin-fill-1,var(--muted))] px-3.5 py-2.5 text-start text-[13px] text-foreground hover:bg-muted"
          id="{widgetId}-acc-btn-{item.key}"
          aria-expanded={isOpen}
          aria-controls="{widgetId}-acc-panel-{item.key}"
          onclick={() => toggleAccordion(item.key)}
        >
          <span class="svadmin-surface-accordion__heading flex flex-col gap-0.5">
            <strong>{item.title}</strong>
            {#if item.subtitle}
              <small class="text-xs text-muted-foreground">{item.subtitle}</small>
            {/if}
          </span>
          <span aria-hidden="true">{isOpen ? '−' : '+'}</span>
        </button>
        {#if isOpen}
          <div
            role="region"
            id="{widgetId}-acc-panel-{item.key}"
            aria-labelledby="{widgetId}-acc-btn-{item.key}"
            class="svadmin-surface-accordion__panel p-3"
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
  <div class="svadmin-surface-steps {containerShellClass}" data-surface-widget="steps-container" data-widget-id={widgetId}>
    {#if stepsProps.title}
      <h3 class="svadmin-surface-container__title m-0 text-[15px] font-semibold text-foreground">{stepsProps.title}</h3>
    {/if}
    <div class="svadmin-surface-steps__rail flex flex-wrap gap-2 border-b border-border pb-2.5" role="tablist" aria-label={stepsProps.title ?? 'Workflow steps'}>
      {#each steps as step, idx (step.key)}
        {@const active = idx === safeIdx}
        <button
          type="button"
          role="tab"
          aria-selected={active}
          data-step-key={step.key}
          class="svadmin-surface-steps__btn inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs transition-colors {active ? 'border-primary font-semibold text-primary' : 'border-border bg-transparent text-muted-foreground hover:text-foreground'}"
          data-active={active ? 'true' : undefined}
          onclick={() => selectStep(idx)}
        >
          <span class="svadmin-surface-steps__index inline-flex size-5 items-center justify-center rounded-full bg-muted text-[11px]">{idx + 1}</span>
          <span>{step.title}</span>
        </button>
      {/each}
    </div>
    {#if currentStep}
      <div class="svadmin-surface-steps__body flex flex-col gap-2" role="tabpanel" data-active-step={currentStep.key}>
        {#if currentStep.description}
          <p class="svadmin-surface-container__caption m-0 text-[13px] text-muted-foreground">{currentStep.description}</p>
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
    class="svadmin-surface-carousel {containerShellClass}"
    data-surface-widget="carousel-container"
    data-widget-id={widgetId}
    role="region"
    aria-roledescription="carousel"
    aria-label={carouselProps.title ?? 'Surface carousel'}
    tabindex="0"
    onkeydown={handleCarouselKeydown}
  >
    <div class="svadmin-surface-carousel__head flex items-center justify-between gap-2">
      {#if carouselProps.title}
        <h3 class="svadmin-surface-container__title m-0 text-[15px] font-semibold text-foreground">{carouselProps.title}</h3>
      {/if}
      {#if slides.length > 1}
        <div class="svadmin-surface-carousel__controls inline-flex items-center gap-1.5 text-xs">
          <button type="button" class="size-[26px] cursor-pointer rounded-[2px] border border-border bg-background text-foreground hover:bg-muted" aria-label="Previous slide" onclick={() => selectSlide(safeSlideIdx - 1)}>‹</button>
          <span class="svadmin-surface-carousel__counter tabular-nums text-muted-foreground">{safeSlideIdx + 1} / {slides.length}</span>
          <button type="button" class="size-[26px] cursor-pointer rounded-[2px] border border-border bg-background text-foreground hover:bg-muted" aria-label="Next slide" onclick={() => selectSlide(safeSlideIdx + 1)}>›</button>
        </div>
      {/if}
    </div>
    {#if activeSlide}
      <div class="svadmin-surface-carousel__slide flex flex-col gap-2.5" data-slide-key={activeSlide.key}>
        {#if activeSlide.title}
          <strong class="svadmin-surface-carousel__slide-title text-sm text-foreground">{activeSlide.title}</strong>
        {/if}
        {#if activeSlide.caption}
          <p class="svadmin-surface-container__caption m-0 text-[13px] text-muted-foreground">{activeSlide.caption}</p>
        {/if}
        {#if renderChildWidgets && activeSlide.widgetIds.length > 0}
          {@render renderChildWidgets(activeSlide.widgetIds)}
        {/if}
      </div>
    {/if}
  </div>
{/if}
