<script lang="ts">
  import type { Snippet } from "svelte";
  import { ChevronLeft, ChevronRight } from "@lucide/svelte";
  import { onDestroy } from "svelte";
  import { useTranslation } from "@svadmin/core/i18n";
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from "../semantic-anatomy.js";
  import { hasComponentConfig, useComponentConfig } from "./component-config.js";
  import { componentText, resolveComponentLocale } from "./component-messages.js";
  import { Button } from "./ui/button/index.js";
  import { cn } from "../utils.js";

  interface Props {
    count: number;
    index?: number;
    current?: number;
    defaultCurrent?: number;
    initialSlide?: number;
    autoPlay?: boolean | { interval?: number; hoverToPause?: boolean };
    interval?: number;
    moveSpeed?: number;
    timingFunc?: string;
    loop?: boolean;
    arrowType?: "always" | "hover" | "never";
    showArrow?: "always" | "hover" | "never";
    arrows?: boolean;
    draggable?: boolean;
    slidesToShow?: number;
    slidesToScroll?: number;
    adaptiveHeight?: boolean;
    indicatorType?: "dot" | "line" | "slider" | "never";
    indicatorPosition?: "inner" | "outer";
    dotPosition?: "top" | "bottom" | "left" | "right";
    effect?: "scrollx" | "fade";
    animation?: "slide" | "fade" | "card";
    direction?: "horizontal" | "vertical";
    trigger?: "click" | "hover";
    ariaLabel?: string;
    children?: Snippet<[number]>;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<"Carousel">> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<"Carousel">> | undefined;
    style?: string;
    class?: string;
    beforeChange?: (current: number, next: number) => void;
    afterChange?: (current: number) => void;
    onchange?: (index: number) => void;
    onChange?: (index: number) => void;
  }

  let {
    count,
    index = $bindable(0),
    current,
    defaultCurrent,
    initialSlide,
    autoPlay = false,
    interval = 5000,
    moveSpeed = 280,
    timingFunc,
    loop = true,
    arrowType = "hover",
    showArrow,
    arrows,
    draggable = false,
    slidesToShow = 1,
    slidesToScroll = 1,
    adaptiveHeight = false,
    indicatorType = "dot",
    indicatorPosition = "inner",
    dotPosition = "bottom",
    effect: transitionEffect,
    animation,
    direction = "horizontal",
    trigger = "click",
    ariaLabel,
    children,
    classNames,
    styles,
    style,
    class: className = "",
    beforeChange,
    afterChange,
    onchange,
    onChange,
  }: Props = $props();

  const effectiveEffect = $derived<"slide" | "fade" | "card">(
    animation ?? (transitionEffect === "fade" ? "fade" : "slide"),
  );

  let initialCarouselSync = false;
  $effect.pre(() => {
    if (!initialCarouselSync) {
      initialCarouselSync = true;
      const startIdx = defaultCurrent ?? initialSlide;
      if (startIdx !== undefined && current === undefined) {
        index = clamp(startIdx);
      }
    }
  });

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configProvided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: configProvided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const resolvedAriaLabel = $derived(ariaLabel ?? componentText(i18n, activeLocale, 'carousel.ariaLabel', config.localeMessages));
  const prevSlideLabel = $derived(componentText(i18n, activeLocale, 'carousel.previousSlide', config.localeMessages));
  const nextSlideLabel = $derived(componentText(i18n, activeLocale, 'carousel.nextSlide', config.localeMessages));
  const slidesLabel = $derived(componentText(i18n, activeLocale, 'carousel.slides', config.localeMessages));
  const effectiveArrowType = $derived(
    arrows === true ? "always" : arrows === false ? "never" : (showArrow ?? arrowType),
  );
  const slotMap = $derived(resolveSemanticAnatomy({ component: "Carousel", props: { count, index, effect: effectiveEffect, direction, indicatorType, dotPosition }, baseStyles: { root: [`--svadmin-carousel-speed:${moveSpeed}ms`, `--svadmin-carousel-slides:${Math.max(1, slidesToShow)}`, timingFunc ? `--svadmin-carousel-easing:${timingFunc}` : undefined, style].filter(Boolean).join(";") }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));
  let dragStartPos = $state<number | null>(null);
  function handleSwipeStart(e: PointerEvent) {
    if (!draggable) return;
    dragStartPos = direction === "vertical" ? e.clientY : e.clientX;
  }
  function handleSwipeEnd(e: PointerEvent) {
    if (!draggable || dragStartPos === null) return;
    const endPos = direction === "vertical" ? e.clientY : e.clientX;
    const delta = endPos - dragStartPos;
    dragStartPos = null;
    if (Math.abs(delta) < 32) return;
    const isRtl = direction !== "vertical" && typeof getComputedStyle === "function" && getComputedStyle(e.currentTarget as HTMLElement).direction === "rtl";
    const forward = isRtl ? delta > 0 : delta < 0;
    go(index + (forward ? slidesToScroll : -slidesToScroll));
  }
  let paused = $state(false);
  let timer: ReturnType<typeof setInterval> | undefined;

  function clamp(value: number): number {
    if (count <= 0) return 0;
    if (loop) return (value + count) % count;
    return Math.max(0, Math.min(count - 1, value));
  }

  function go(next: number): void {
    const value = clamp(next);
    if (value === index) return;
    beforeChange?.(index, value);
    index = value;
    onchange?.(value);
    onChange?.(value);
    afterChange?.(value);
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (count <= 1) return;
    const isRtl = direction !== "vertical" && typeof getComputedStyle === "function" && getComputedStyle(event.currentTarget as HTMLElement).direction === "rtl";
    const prevKey = direction === "vertical" ? "ArrowUp" : (isRtl ? "ArrowRight" : "ArrowLeft");
    const nextKey = direction === "vertical" ? "ArrowDown" : (isRtl ? "ArrowLeft" : "ArrowRight");
    if (event.key === prevKey) {
      event.preventDefault();
      go(index - 1);
    } else if (event.key === nextKey) {
      event.preventDefault();
      go(index + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      go(0);
    } else if (event.key === "End") {
      event.preventDefault();
      go(count - 1);
    }
  }

  $effect(() => {
    if (current !== undefined && current !== index) {
      index = clamp(current);
    }
  });

  const autoPlayEnabled = $derived(Boolean(autoPlay));
  const autoPlayInterval = $derived(typeof autoPlay === 'object' ? (autoPlay.interval ?? interval) : interval);
  const autoPlayHoverPause = $derived(typeof autoPlay === 'object' ? (autoPlay.hoverToPause ?? true) : true);

  $effect(() => {
    if (timer) clearInterval(timer);
    timer = undefined;
    if (!autoPlayEnabled || (paused && autoPlayHoverPause) || count <= 1 || typeof window === "undefined") return;
    timer = setInterval(() => go(index + 1), autoPlayInterval);
    return () => {
      if (timer) clearInterval(timer);
      timer = undefined;
    };
  });

  onDestroy(() => {
    if (timer) clearInterval(timer);
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section
  class={cn(
    "svadmin-carousel",
    dotPosition === "top" && "svadmin-carousel--dots-top",
    dotPosition === "left" && "svadmin-carousel--dots-left",
    dotPosition === "right" && "svadmin-carousel--dots-right",
    indicatorPosition === "outer" && "svadmin-carousel--outer",
    slotMap.classes.root,
    className,
  )}
  style={slotMap.styles.root}
  data-arrow-type={effectiveArrowType}
  data-adaptive-height={adaptiveHeight ? "true" : undefined}
  data-indicator-type={indicatorType}
  data-indicator-position={indicatorPosition}
  data-dot-position={dotPosition}
  data-effect={effectiveEffect}
  data-direction={direction}
  aria-label={resolvedAriaLabel}
  aria-roledescription="carousel"
  tabindex="0"
  onkeydown={handleKeydown}
  onpointerdown={handleSwipeStart}
  onpointerup={handleSwipeEnd}
  onmouseenter={() => (paused = true)}
  onmouseleave={() => (paused = false)}
  onfocusin={() => (paused = true)}
  onfocusout={() => (paused = false)}
>
  <div class={cn("svadmin-carousel__viewport group", slotMap.classes.viewport)} style={slotMap.styles.viewport}>
    <div
      class={cn(
        "svadmin-carousel__track",
        effectiveEffect === "fade" && "svadmin-carousel__track--fade",
        effectiveEffect === "card" && "svadmin-carousel__track--card",
        direction === "vertical" && effectiveEffect === "slide" && "svadmin-carousel__track--vertical",
        slotMap.classes.container,
      )}
      style={slotMap.styles.container}
      style:--svadmin-carousel-index={effectiveEffect === "slide" ? index : undefined}
    >
      {#each Array.from({ length: count }, (_, item) => item) as item (item)}
        {@const active = item === index}
        {@const prevIdx = (index - 1 + count) % count}
        {@const nextIdx = (index + 1) % count}
        <div
          class={cn(
            "svadmin-carousel__slide",
            active && "is-active",
            effectiveEffect === "card" && (item === prevIdx ? "is-prev" : item === nextIdx ? "is-next" : ""),
            slotMap.classes.slide,
          )}
          style={slotMap.styles.slide}
          role="group"
          aria-roledescription="slide"
          aria-label={`${item + 1} / ${count}`}
          aria-hidden={!active}
        >
          {@render children?.(item)}
        </div>
      {/each}
    </div>
    {#if count > 1 && effectiveArrowType !== "never"}
      <Button
        variant="secondary"
        size="icon-sm"
        class={cn(
          "svadmin-carousel__prev shadow-md transition-opacity duration-200",
          effectiveArrowType === "hover" && "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
          slotMap.classes.prev,
        )}
        style={slotMap.styles.prev}
        aria-label={prevSlideLabel}
        onclick={() => go(index - slidesToScroll)}
      >
        <ChevronLeft size={16} class="rtl:rotate-180" />
      </Button>
      <Button
        variant="secondary"
        size="icon-sm"
        class={cn(
          "svadmin-carousel__next shadow-md transition-opacity duration-200",
          effectiveArrowType === "hover" && "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
          slotMap.classes.next,
        )}
        style={slotMap.styles.next}
        aria-label={nextSlideLabel}
        onclick={() => go(index + slidesToScroll)}
      >
        <ChevronRight size={16} class="rtl:rotate-180" />
      </Button>
    {/if}
  </div>
  {#if count > 1 && indicatorType !== "never"}
    <div
      class={cn(
        "svadmin-carousel__dots",
        indicatorType === "line" && "svadmin-carousel__dots--line",
        indicatorType === "slider" && "svadmin-carousel__dots--slider",
        (dotPosition === "left" || dotPosition === "right") && "svadmin-carousel__dots--vertical",
        slotMap.classes.dots,
      )}
      style={slotMap.styles.dots}
      role="tablist"
      aria-label={slidesLabel}
    >
      {#each Array.from({ length: count }, (_, item) => item) as item (item)}
        <button
          type="button"
          role="tab"
          aria-selected={item === index}
          aria-label={componentText(i18n, activeLocale, 'carousel.goToSlide', config.localeMessages).replace('{index}', String(item + 1))}
          onmouseenter={trigger === "hover" ? () => go(item) : undefined}
          onclick={() => go(item)}
        ></button>
      {/each}
    </div>
  {/if}
</section>

<style>
  .svadmin-carousel { display: flex; flex-direction: column; gap: var(--svadmin-space-2); min-width: 0; position: relative; }
  .svadmin-carousel--dots-top { flex-direction: column-reverse; }
  .svadmin-carousel--dots-left { flex-direction: row-reverse; align-items: center; }
  .svadmin-carousel--dots-right { flex-direction: row; align-items: center; }
  .svadmin-carousel__viewport { position: relative; flex: 1 1 auto; min-width: 0; overflow: hidden; border-radius: var(--border-radius-medium, 4px); }
  .svadmin-carousel__track { --svadmin-carousel-dir: -1; display: flex; transition: transform var(--svadmin-carousel-speed, var(--svadmin-motion-standard)) var(--svadmin-carousel-easing, var(--svadmin-motion-easing)); }
  :global([dir='rtl']) .svadmin-carousel__track { --svadmin-carousel-dir: 1; }
  .svadmin-carousel__track:not(.svadmin-carousel__track--vertical):not(.svadmin-carousel__track--fade):not(.svadmin-carousel__track--card) {
    transform: translateX(calc(var(--svadmin-carousel-index, 0) * var(--svadmin-carousel-dir, -1) * 100%));
  }
  .svadmin-carousel__track--vertical { flex-direction: column; height: 100%; transform: translateY(calc(var(--svadmin-carousel-index, 0) * -100%)); }
  .svadmin-carousel__track--fade { position: relative; display: grid; }
  .svadmin-carousel__track--fade .svadmin-carousel__slide { grid-area: 1 / 1; opacity: 0; pointer-events: none; transition: opacity var(--svadmin-carousel-speed, var(--svadmin-motion-standard)) var(--svadmin-carousel-easing, var(--svadmin-motion-easing)); }
  .svadmin-carousel__track--fade .svadmin-carousel__slide.is-active { opacity: 1; pointer-events: auto; z-index: 1; }
  .svadmin-carousel__track--card { position: relative; display: grid; padding-inline: 10%; }
  .svadmin-carousel__track--card .svadmin-carousel__slide { grid-area: 1 / 1; opacity: 0.45; transform: scale(0.86); transition: transform var(--svadmin-carousel-speed, var(--svadmin-motion-standard)) var(--svadmin-carousel-easing, var(--svadmin-motion-easing)), opacity var(--svadmin-carousel-speed, var(--svadmin-motion-standard)) var(--svadmin-carousel-easing, var(--svadmin-motion-easing)); pointer-events: none; }
  .svadmin-carousel__track--card .svadmin-carousel__slide.is-prev { opacity: 0.72; transform: translateX(-16%) scale(0.9); z-index: 1; }
  .svadmin-carousel__track--card .svadmin-carousel__slide.is-next { opacity: 0.72; transform: translateX(16%) scale(0.9); z-index: 1; }
  :global([dir='rtl']) .svadmin-carousel__track--card .svadmin-carousel__slide.is-prev { transform: translateX(16%) scale(0.9); }
  :global([dir='rtl']) .svadmin-carousel__track--card .svadmin-carousel__slide.is-next { transform: translateX(-16%) scale(0.9); }
  .svadmin-carousel__track--card .svadmin-carousel__slide.is-active { opacity: 1; transform: translateX(0) scale(1); z-index: 2; pointer-events: auto; }
  .svadmin-carousel__slide { flex: 0 0 100%; min-width: 0; }
  .svadmin-carousel__prev, .svadmin-carousel__next { position: absolute; inset-block-start: 50%; transform: translateY(-50%); z-index: 10; }
  .svadmin-carousel__prev { inset-inline-start: var(--svadmin-space-2); }
  .svadmin-carousel__next { inset-inline-end: var(--svadmin-space-2); }
  .svadmin-carousel__dots { display: flex; justify-content: center; align-items: center; gap: var(--svadmin-space-1); }
  .svadmin-carousel[data-indicator-position='inner'] .svadmin-carousel__dots {
    position: absolute;
    inset-block-end: 0.75rem;
    inset-inline: 0;
    z-index: 10;
  }
  .svadmin-carousel[data-indicator-position='inner'][data-dot-position='top'] .svadmin-carousel__dots {
    inset-block-start: 0.75rem;
    inset-block-end: auto;
  }
  .svadmin-carousel[data-indicator-position='inner'][data-dot-position='left'] .svadmin-carousel__dots {
    inset-block: 0;
    inset-inline-start: 0.75rem;
    inset-inline-end: auto;
  }
  .svadmin-carousel[data-indicator-position='inner'][data-dot-position='right'] .svadmin-carousel__dots {
    inset-block: 0;
    inset-inline-start: auto;
    inset-inline-end: 0.75rem;
  }
  .svadmin-carousel[data-indicator-position='inner'] .svadmin-carousel__dots button {
    background: color-mix(in srgb, var(--color-white, white) 50%, transparent);
  }
  .svadmin-carousel[data-indicator-position='inner'] .svadmin-carousel__dots button[aria-selected="true"] {
    background: var(--color-white, white);
  }
  .svadmin-carousel__dots--vertical { flex-direction: column; }
  .svadmin-carousel__dots button { width: 0.5rem; height: 0.5rem; padding: 0; border: 0; border-radius: 999px; background: var(--border); transition: all var(--svadmin-motion-fast) var(--svadmin-motion-easing); cursor: pointer; }
  .svadmin-carousel__dots button[aria-selected="true"] { width: 1.25rem; background: var(--primary); }
  .svadmin-carousel__dots--vertical button[aria-selected="true"] { width: 0.5rem; height: 1.25rem; }
  .svadmin-carousel__dots--line button { width: 1rem; height: 3px; border-radius: 1px; }
  .svadmin-carousel__dots--line button[aria-selected="true"] { width: 1.75rem; }
  .svadmin-carousel__dots--slider button { flex: 1 1 0; max-width: 2.5rem; height: 3px; border-radius: 1px; }
  .svadmin-carousel__dots--slider button[aria-selected="true"] { background: var(--primary); width: auto; }
  @media (prefers-reduced-motion: reduce) { .svadmin-carousel__track, .svadmin-carousel__slide { transition: none; } }
</style>
