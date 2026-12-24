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
    "svadmin-carousel relative flex min-w-0 flex-col gap-[var(--svadmin-space-2,0.5rem)]",
    dotPosition === "top" && "svadmin-carousel--dots-top flex-col-reverse",
    dotPosition === "left" && "svadmin-carousel--dots-left flex-row-reverse items-center",
    dotPosition === "right" && "svadmin-carousel--dots-right flex-row items-center",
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
  <div class={cn("svadmin-carousel__viewport group relative min-w-0 flex-auto overflow-hidden rounded-[var(--border-radius-medium,4px)]", slotMap.classes.viewport)} style={slotMap.styles.viewport}>
    <div
      class={cn(
        "svadmin-carousel__track motion-reduce:transition-none",
        effectiveEffect === "fade"
          ? "svadmin-carousel__track--fade relative grid"
          : effectiveEffect === "card"
            ? "svadmin-carousel__track--card relative grid px-[10%]"
            : direction === "vertical"
              ? "svadmin-carousel__track--vertical flex h-full flex-col transition-transform duration-200 [transform:translateY(calc(var(--svadmin-carousel-index,0)*-100%))]"
              : "flex transition-transform duration-200 [--svadmin-carousel-dir:-1] [transform:translateX(calc(var(--svadmin-carousel-index,0)*var(--svadmin-carousel-dir,-1)*100%))] rtl:[--svadmin-carousel-dir:1]",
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
            "svadmin-carousel__slide min-w-0 flex-[0_0_100%] motion-reduce:transition-none",
            active && "is-active",
            effectiveEffect === "fade" &&
              (active
                ? "z-1 col-start-1 row-start-1 pointer-events-auto opacity-100 transition-opacity duration-200"
                : "col-start-1 row-start-1 pointer-events-none opacity-0 transition-opacity duration-200"),
            effectiveEffect === "card" &&
              (active
                ? "z-2 col-start-1 row-start-1 pointer-events-auto translate-x-0 scale-100 opacity-100 transition-[transform,opacity] duration-200"
                : item === prevIdx
                  ? "is-prev z-1 col-start-1 row-start-1 pointer-events-none -translate-x-[16%] scale-90 opacity-[0.72] transition-[transform,opacity] duration-200 rtl:translate-x-[16%]"
                  : item === nextIdx
                    ? "is-next z-1 col-start-1 row-start-1 pointer-events-none translate-x-[16%] scale-90 opacity-[0.72] transition-[transform,opacity] duration-200 rtl:-translate-x-[16%]"
                    : "col-start-1 row-start-1 pointer-events-none scale-[0.86] opacity-45 transition-[transform,opacity] duration-200"),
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
          "svadmin-carousel__prev absolute start-[var(--svadmin-space-2,0.5rem)] top-1/2 z-10 -translate-y-1/2 shadow-md transition-opacity duration-200",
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
          "svadmin-carousel__next absolute end-[var(--svadmin-space-2,0.5rem)] top-1/2 z-10 -translate-y-1/2 shadow-md transition-opacity duration-200",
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
    {@const isVerticalDots = dotPosition === "left" || dotPosition === "right"}
    <div
      class={cn(
        "svadmin-carousel__dots flex items-center justify-center gap-[var(--svadmin-space-1,0.25rem)]",
        indicatorType === "line" && "svadmin-carousel__dots--line",
        indicatorType === "slider" && "svadmin-carousel__dots--slider",
        isVerticalDots && "svadmin-carousel__dots--vertical flex-col",
        indicatorPosition === "inner" &&
          (dotPosition === "top"
            ? "absolute inset-x-0 top-3 bottom-auto z-10"
            : dotPosition === "left"
              ? "absolute inset-y-0 start-3 end-auto z-10"
              : dotPosition === "right"
                ? "absolute inset-y-0 start-auto end-3 z-10"
                : "absolute inset-x-0 bottom-3 z-10"),
        slotMap.classes.dots,
      )}
      style={slotMap.styles.dots}
      role="tablist"
      aria-label={slidesLabel}
    >
      {#each Array.from({ length: count }, (_, item) => item) as item (item)}
        {@const selected = item === index}
        <button
          type="button"
          role="tab"
          aria-selected={selected}
          class={cn(
            "cursor-pointer border-0 p-0 transition-all duration-150",
            indicatorType === "line"
              ? cn("h-[3px] rounded-[1px]", selected ? "w-7" : "w-4")
              : indicatorType === "slider"
                ? cn("h-[3px] max-w-10 flex-1 rounded-[1px]", selected && "w-auto")
                : cn(
                    "rounded-full",
                    isVerticalDots ? (selected ? "h-5 w-2" : "size-2") : selected ? "h-2 w-5" : "size-2",
                  ),
            indicatorPosition === "inner"
              ? selected
                ? "bg-[var(--svadmin-text-white,var(--card))]"
                : "bg-[color-mix(in_srgb,var(--svadmin-text-white,var(--card))_50%,transparent)]"
              : selected
                ? "bg-primary"
                : "bg-border",
          )}
          aria-label={componentText(i18n, activeLocale, 'carousel.goToSlide', config.localeMessages).replace('{index}', String(item + 1))}
          onmouseenter={trigger === "hover" ? () => go(item) : undefined}
          onclick={() => go(item)}
        ></button>
      {/each}
    </div>
  {/if}
</section>
