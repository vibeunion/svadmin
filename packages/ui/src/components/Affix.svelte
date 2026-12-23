<script lang="ts">
  import type { Snippet } from 'svelte';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { useComponentConfig } from './component-config.js';
  import { cn } from '../utils.js';

  interface Props {
    top?: number | undefined;
    offsetTop?: number | undefined;
    bottom?: number | undefined;
    offsetBottom?: number | undefined;
    target?: string | (() => HTMLElement | Window | null | undefined) | undefined;
    /** Outer scroll container when nested inside a Drawer, Modal, or Splitter pane (`target !== window`). */
    targetContainer?: string | (() => HTMLElement | Window | null | undefined) | undefined;
    children: Snippet;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Affix'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Affix'>> | undefined;
    class?: string | undefined;
    style?: string | undefined;
    onchange?: ((stuck: boolean) => void) | undefined;
    onChange?: ((stuck: boolean) => void) | undefined;
  }

  let {
    top,
    offsetTop,
    bottom,
    offsetBottom,
    target = 'window',
    targetContainer,
    children,
    classNames,
    styles,
    class: className = '',
    style,
    onchange,
    onChange,
  }: Props = $props();
  const config = useComponentConfig();
  const effectiveBottom = $derived(offsetBottom ?? bottom);
  const effectiveTop = $derived(offsetTop ?? top ?? (effectiveBottom === undefined ? 0 : undefined));
  let stuck = $state(false);
  let useFixedFallback = $state(false);
  let fixedLeft = $state(0);
  let fixedWidth = $state(0);
  let placeholderHeight = $state(0);
  let affixEl: HTMLDivElement | undefined;
  let topSentinel: HTMLDivElement | undefined;
  let bottomSentinel: HTMLDivElement | undefined;

  function resolveContainerSelector(
    spec: string | (() => HTMLElement | Window | null | undefined) | undefined,
  ): HTMLElement | null {
    if (typeof document === 'undefined' || !spec || spec === 'window') return null;
    if (typeof spec === 'function') {
      const resolved = spec();
      if (!resolved || (typeof Window !== 'undefined' && resolved instanceof Window)) return null;
      return resolved instanceof HTMLElement ? resolved : null;
    }
    return document.querySelector<HTMLElement>(spec);
  }

  function resolveTargetElement(): HTMLElement | null {
    return resolveContainerSelector(target);
  }

  function hasStickyBlockingAncestor(el: HTMLElement | undefined, rootEl: HTMLElement | null): boolean {
    if (!el || typeof window === 'undefined' || typeof getComputedStyle !== 'function') return false;
    let parent = el.parentElement;
    while (
      parent &&
      parent !== rootEl &&
      parent !== document.body &&
      parent !== document.documentElement
    ) {
      const cs = getComputedStyle(parent);
      const overflows = [cs.overflow, cs.overflowX, cs.overflowY];
      if (
        overflows.some(
          (val) => val === 'hidden' || val === 'auto' || val === 'scroll' || val === 'clip',
        )
      ) {
        return true;
      }
      parent = parent.parentElement;
    }
    return false;
  }

  function setStuck(nextStuck: boolean) {
    if (stuck !== nextStuck) {
      stuck = nextStuck;
      if (nextStuck && affixEl) {
        const rect = affixEl.getBoundingClientRect();
        fixedLeft = rect.left;
        fixedWidth = rect.width;
        placeholderHeight = rect.height;
      }
      onchange?.(nextStuck);
      onChange?.(nextStuck);
    }
  }

  function updateStickyFromRects(rootEl: HTMLElement | null) {
    if (typeof window === 'undefined') return;
    useFixedFallback = hasStickyBlockingAncestor(affixEl, rootEl);
    if (stuck && useFixedFallback && affixEl) {
      const rect = topSentinel?.getBoundingClientRect() ?? affixEl.getBoundingClientRect();
      fixedLeft = rect.left;
      if (rect.width > 0) fixedWidth = rect.width;
    }
    const rootRect = rootEl
      ? rootEl.getBoundingClientRect()
      : { top: 0, bottom: window.innerHeight };
    if (effectiveBottom !== undefined && effectiveTop === undefined) {
      if (!bottomSentinel) return;
      const sentinelRect = bottomSentinel.getBoundingClientRect();
      setStuck(sentinelRect.bottom > rootRect.bottom - effectiveBottom);
      return;
    }
    if (!topSentinel || effectiveTop === undefined) return;
    const sentinelRect = topSentinel.getBoundingClientRect();
    setStuck(sentinelRect.top < rootRect.top + effectiveTop);
  }

  $effect(() => {
    const modeBottom = effectiveBottom !== undefined && effectiveTop === undefined;
    const sentinel = modeBottom ? bottomSentinel : topSentinel;
    if (!sentinel) return;
    const rootEl = resolveTargetElement();
    const scrollHost: HTMLElement | Window = rootEl ?? window;
    useFixedFallback = hasStickyBlockingAncestor(affixEl, rootEl);

    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      const rootMargin = modeBottom
        ? `0px 0px -${effectiveBottom}px 0px`
        : `-${effectiveTop ?? 0}px 0px 0px 0px`;
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry) return;
          useFixedFallback = hasStickyBlockingAncestor(affixEl, rootEl);
          if (modeBottom) {
            const rootBottom =
              entry.rootBounds?.bottom ??
              (rootEl ? rootEl.getBoundingClientRect().bottom : window.innerHeight);
            setStuck(
              !entry.isIntersecting &&
                entry.boundingClientRect.bottom >= rootBottom - (effectiveBottom ?? 0),
            );
          } else {
            const rootTop =
              entry.rootBounds?.top ?? (rootEl ? rootEl.getBoundingClientRect().top : 0);
            setStuck(
              !entry.isIntersecting &&
                entry.boundingClientRect.top <= rootTop + (effectiveTop ?? 0),
            );
          }
        },
        { root: rootEl, rootMargin, threshold: [0] },
      );
      observer.observe(sentinel);
    }

    const outerContainer: HTMLElement | Window | null = targetContainer
      ? (resolveContainerSelector(targetContainer) ?? window)
      : null;
    const onScroll = () => updateStickyFromRects(rootEl);
    scrollHost.addEventListener('scroll', onScroll, { passive: true });
    if (outerContainer && outerContainer !== scrollHost) {
      outerContainer.addEventListener('scroll', onScroll, { passive: true });
    }
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      observer?.disconnect();
      scrollHost.removeEventListener('scroll', onScroll);
      if (outerContainer && outerContainer !== scrollHost) {
        outerContainer.removeEventListener('scroll', onScroll);
      }
      window.removeEventListener('resize', onScroll);
    };
  });

  const isFixedActive = $derived(stuck && useFixedFallback);
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'Affix',
      props: { stuck, fixed: isFixedActive },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
  const affixStyle = $derived.by(() => {
    const parts: string[] = [];
    if (isFixedActive) {
      parts.push('position: fixed;', `left: ${fixedLeft}px;`);
      if (fixedWidth > 0) parts.push(`width: ${fixedWidth}px;`);
      if (slotMap.styles.fixed) parts.push(slotMap.styles.fixed);
    }
    if (effectiveTop !== undefined) parts.push(`top: ${effectiveTop}px;`);
    if (effectiveBottom !== undefined) parts.push(`bottom: ${effectiveBottom}px;`);
    if (stuck && config.zIndex !== undefined) parts.push(`z-index: ${config.zIndex};`);
    if (slotMap.styles.root) parts.push(slotMap.styles.root);
    return parts.join(' ') || undefined;
  });
</script>

<div bind:this={topSentinel} aria-hidden="true" class="svadmin-affix__sentinel h-px"></div>
{#if isFixedActive && placeholderHeight > 0}
  <div
    aria-hidden="true"
    class={cn('svadmin-affix__placeholder', slotMap.classes.placeholder)}
    style={slotMap.styles.placeholder}
    style:height={`${placeholderHeight}px`}
  ></div>
{/if}
<div
  bind:this={affixEl}
  class={cn(
    'svadmin-affix sticky z-10',
    stuck && 'is-stuck',
    isFixedActive && slotMap.classes.fixed,
    slotMap.classes.root,
    className,
  )}
  data-affix-mode={isFixedActive ? 'fixed' : 'sticky'}
  style={affixStyle}
>
  {@render children()}
</div>
<div bind:this={bottomSentinel} aria-hidden="true" class="svadmin-affix__sentinel h-px"></div>
