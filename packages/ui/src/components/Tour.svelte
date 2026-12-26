<script lang="ts">
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';
  import {
    arrow as floatingArrow,
    autoUpdate,
    computePosition,
    flip,
    offset,
    shift,
    type Placement,
  } from '@floating-ui/dom';
  import { X } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, isRtlDirection, useComponentConfig } from './component-config.js';
  import { componentText } from './component-messages.js';
  import PopupPortal from './ui/popup-portal.svelte';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import {
    acquireBodyScrollLock,
    consumeSuppressedLowerEscape,
    isTopmostOverlayLayer,
    pushOverlayEscapeLayer,
  } from './scroll-lock.js';
  import { observeBatchedResize } from '../raf-resize-batcher.js';
  import { waitForTourStepTarget } from '../tour-async-target.js';
  import { buildWatermarkOverlayStyle, getWatermarkContext } from './watermark-context.js';

  export type TourStepGuard =
    | ((nextIndex: number) => boolean | Promise<boolean>)
    | ((nextIndex: number) => void | Promise<void>);

  export interface TourStep {
    target?: string | (() => HTMLElement | null);
    title: string;
    description?: string;
    placement?: 'top' | 'bottom' | 'left' | 'right' | 'auto';
    type?: 'default' | 'primary';
    cover?: Snippet;
    /** Optional async hook executed before focusing the step (e.g. navigating routes or opening a Drawer). */
    prepare?: () => void | Promise<void>;
    /** Bounded timeout in ms to await a lazy/animated target element via `MutationObserver` (default 1200). */
    waitForTargetMs?: number;
    /** Optional async guard executed before switching to this step; return `false` to cancel. */
    beforeStepChange?: TourStepGuard;
  }

  interface Props {
    steps: TourStep[];
    open?: boolean;
    visible?: boolean;
    defaultVisible?: boolean;
    current?: number;
    defaultCurrent?: number;
    mask?: boolean;
    maskClosable?: boolean;
    closable?: boolean;
    /** Show interactive step-dot indicators in the footer when multiple steps exist. */
    indicators?: boolean;
    type?: 'default' | 'primary';
    title?: string;
    nextText?: string;
    previousText?: string;
    finishText?: string;
    skipText?: string;
    onFinish?: () => void;
    onfinish?: () => void;
    onClose?: () => void;
    onclose?: () => void;
    onChange?: (index: number) => void;
    onstepchange?: (index: number) => void;
    /** Optional async guard executed before committing a step change; return `false` to cancel. */
    beforeStepChange?: TourStepGuard;
    /** Bounded wait in ms for async target DOM mount before measuring spotlight (default 1200). */
    waitForTargetMs?: number;
    storageKey?: string;
    portal?: boolean | HTMLElement | string | undefined;
    arrow?: boolean | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Tour'>>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Tour'>>;
    class?: string;
    style?: string;
    children?: Snippet<[TourStep, number]>;
  }

  let {
    steps,
    open = $bindable(false),
    visible,
    defaultVisible,
    current = $bindable(0),
    defaultCurrent,
    mask = true,
    maskClosable = true,
    closable = false,
    indicators = true,
    type = 'default',
    title: titleProp,
    nextText,
    previousText,
    finishText,
    skipText,
    storageKey,
    portal = true,
    arrow = true,
    onFinish,
    onfinish,
    onClose,
    onclose,
    onChange,
    onstepchange,
    beforeStepChange,
    waitForTargetMs,
    classNames,
    styles,
    class: className = '',
    style,
    children,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const activeLocale = $derived(configActive ? config.locale : i18n.locale);
  const resolvedSkipText = $derived(skipText ?? componentText(i18n, activeLocale, 'common.skip', config.localeMessages));
  const resolvedPrevText = $derived(previousText ?? componentText(i18n, activeLocale, 'common.previous', config.localeMessages));
  const resolvedNextText = $derived(nextText ?? componentText(i18n, activeLocale, 'common.next', config.localeMessages));
  const resolvedFinishText = $derived(finishText ?? componentText(i18n, activeLocale, 'common.finish', config.localeMessages));
  const resolvedCloseText = $derived(componentText(i18n, activeLocale, 'common.close', config.localeMessages));
  const resolvedTourTitle = $derived(
    titleProp ?? componentText(i18n, activeLocale, 'tour.guideLabel', config.localeMessages),
  );

  const emitStepChange = (index: number): void => {
    onstepchange?.(index);
    onChange?.(index);
  };
  const emitClose = (): void => {
    onclose?.();
    onClose?.();
  };
  const emitFinish = (): void => {
    onfinish?.();
    onFinish?.();
  };

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (visible !== undefined) {
        open = visible;
      } else if (defaultVisible !== undefined) {
        open = defaultVisible;
      }
      if (defaultCurrent !== undefined && current === 0) {
        current = defaultCurrent;
      }
    }
  });

  $effect(() => {
    if (visible !== undefined && open !== visible) {
      open = visible;
    }
  });

  const uid = $props.id();
  let panel = $state<HTMLElement | null>(null);
  let arrowEl = $state<HTMLElement | null>(null);
  let rect = $state<{ top: number; left: number; width: number; height: number } | null>(null);
  let resolvedPlacement = $state<'top' | 'bottom' | 'left' | 'right' | null>(null);
  let panelCoords = $state<{ top: number; left: number; width: number } | null>(null);
  let arrowCoords = $state<{ x?: number | undefined; y?: number | undefined; side: 'top' | 'bottom' | 'left' | 'right' }>({
    side: 'top',
  });
  let positionGen = 0;
  const maskId = `svadmin-tour-mask-${uid}`;
  const titleId = `svadmin-tour-title-${uid}`;
  const tourLayerToken = Symbol('svadmin-tour-layer');

  const step = $derived(steps[Math.max(0, Math.min(current, steps.length - 1))]);
  const last = $derived(current >= steps.length - 1);
  const effectiveType = $derived(step?.type ?? type);

  const watermarkGetter = getWatermarkContext();
  const watermarkOverlayStyle = $derived(buildWatermarkOverlayStyle(watermarkGetter?.()));

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Tour',
      props: { current, mask, type: effectiveType, stepCount: steps.length },
      baseStyles: { popover: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  function resolveStepTarget(target: TourStep['target']): HTMLElement | null {
    if (!target) return null;
    if (typeof target === 'function') return target();
    const el = document.querySelector(target);
    return el instanceof HTMLElement ? el : null;
  }

  function measureRect(): HTMLElement | null {
    if (!open || !step?.target) {
      rect = null;
      resolvedPlacement = null;
      panelCoords = null;
      return null;
    }
    const target = resolveStepTarget(step.target);
    if (!target) {
      rect = null;
      resolvedPlacement = null;
      panelCoords = null;
      return null;
    }
    const box = target.getBoundingClientRect();
    rect = { top: box.top, left: box.left, width: box.width, height: box.height };
    return target;
  }

  const activePlacement = $derived.by((): 'top' | 'bottom' | 'left' | 'right' | null => {
    if (!rect) return null;
    if (resolvedPlacement) return resolvedPlacement;
    const p = step?.placement;
    return p && p !== 'auto' ? p : 'bottom';
  });
  const arrowSide = $derived(
    activePlacement === 'top'
      ? 'bottom'
      : activePlacement === 'bottom'
        ? 'top'
        : activePlacement === 'left'
          ? 'right'
          : activePlacement === 'right'
            ? 'left'
            : null,
  );
  const arrowInlineStyle = $derived.by(() => {
    const side = arrowCoords.side ?? arrowSide ?? 'top';
    const parts = [`${side}: -6px`];
    if (arrowCoords.x !== undefined) parts.push(`left: ${arrowCoords.x}px`);
    else if (side === 'top' || side === 'bottom') parts.push('inset-inline-start: 24px');
    if (arrowCoords.y !== undefined) parts.push(`top: ${arrowCoords.y}px`);
    else if (side === 'left' || side === 'right') parts.push('top: 20px');
    return parts.join('; ');
  });

  function panelStyle(): string {
    if (!rect) return '';
    if (panelCoords) {
      return `top:${panelCoords.top}px;left:${panelCoords.left}px;width:${panelCoords.width}px`;
    }
    const width = typeof window !== 'undefined' ? Math.min(320, window.innerWidth - 24) : 320;
    return `top:${Math.max(12, rect.top + rect.height + 12)}px;left:${Math.max(12, rect.left)}px;width:${width}px`;
  }

  function close(): void {
    if (storageKey && typeof localStorage !== 'undefined') {
      try { localStorage.setItem(storageKey, 'true'); } catch { /* ignore */ }
    }
    open = false;
    emitClose();
  }

  let stepChangePending = false;
  function commitStepChange(next: number): void {
    current = next;
    emitStepChange(next);
  }
  function jumpTo(index: number): void {
    const next = Math.max(0, Math.min(index, steps.length - 1));
    if (next === current || stepChangePending) return;
    const hook = steps[next]?.beforeStepChange ?? beforeStepChange;
    if (!hook) {
      commitStepChange(next);
      return;
    }
    let hookResult: unknown;
    try {
      hookResult = hook(next);
    } catch {
      return;
    }
    if (hookResult && typeof (hookResult as Promise<unknown>).then === 'function') {
      stepChangePending = true;
      void (hookResult as Promise<unknown>).then((allowed) => {
        stepChangePending = false;
        if (allowed !== false) commitStepChange(next);
      }).catch(() => {
        stepChangePending = false;
      });
      return;
    }
    if (hookResult !== false) commitStepChange(next);
  }

  function move(delta: number): void {
    jumpTo(current + delta);
  }

  function finish(): void {
    if (storageKey && typeof localStorage !== 'undefined') {
      try { localStorage.setItem(storageKey, 'true'); } catch { /* ignore */ }
    }
    open = false;
    emitFinish();
  }

  function onKeydown(event: KeyboardEvent): void {
    const rtl = isRtlDirection(panel, config.direction);
    if (event.key === 'Escape') {
      if (!isTopmostOverlayLayer(tourLayerToken)) return;
      event.preventDefault();
      event.stopPropagation();
      close();
    }
    else if (event.key === 'ArrowRight') move(rtl ? -1 : 1);
    else if (event.key === 'ArrowLeft') move(rtl ? 1 : -1);
    else if (event.key === 'Tab' && mask && panel) {
      const focusable = [...panel.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]')]
        .filter(element => {
          if (element.tabIndex < 0 || element.closest('[hidden], [inert]') || (element instanceof HTMLInputElement && element.type === 'hidden')) return false;
          if (getComputedStyle(element).visibility === 'hidden') return false;
          for (let node: HTMLElement | null = element; node && node !== panel; node = node.parentElement) {
            if (getComputedStyle(node).display === 'none') return false;
          }
          return true;
        });
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const lastEl = focusable[focusable.length - 1];
      const outsideControls = !focusable.includes(document.activeElement as HTMLElement);
      if (event.shiftKey && (document.activeElement === first || outsideControls)) {
        event.preventDefault();
        lastEl?.focus();
      } else if (!event.shiftKey && (document.activeElement === lastEl || outsideControls)) {
        event.preventDefault();
        first?.focus();
      }
    }
  }

  $effect(() => {
    if (storageKey && typeof localStorage !== 'undefined') {
      try {
        if (localStorage.getItem(storageKey) === 'true') {
          open = false;
          return;
        }
      } catch { /* ignore */ }
    }
  });

  function handleDocumentKeydown(event: KeyboardEvent): void {
    if (!open || event.key !== 'Escape') return;
    if (!isTopmostOverlayLayer(tourLayerToken)) return;
    if (event.defaultPrevented && !consumeSuppressedLowerEscape()) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  }

  $effect(() => {
    if (!open) return;
    const activeTargetSpec = step?.target;
    const stepPlacement = step?.placement;
    const _stepIdx = current;
    const floatingPanel = panel;
    const currentArrowEl = arrowEl;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const releaseScrollLock = mask ? acquireBodyScrollLock() : () => undefined;
    const releaseEscapeLayer = pushOverlayEscapeLayer(tourLayerToken);

    let active = true;
    let stopAutoUpdate: (() => void) | undefined;

    const updateFloating = async (target: HTMLElement) => {
      if (!active || !floatingPanel) return;
      const gen = ++positionGen;
      const box = target.getBoundingClientRect();
      rect = { top: box.top, left: box.left, width: box.width, height: box.height };
      const desired: Placement =
        stepPlacement && stepPlacement !== 'auto' ? stepPlacement : 'bottom';
      const res = await computePosition(target, floatingPanel, {
        placement: desired,
        strategy: 'fixed',
        middleware: [
          offset(12),
          flip({ padding: 12 }),
          shift({ padding: 12 }),
          ...(arrow && currentArrowEl ? [floatingArrow({ element: currentArrowEl, padding: 12 })] : []),
        ],
      });
      if (!active || gen !== positionGen || !open || panel !== floatingPanel) return;
      const side = res.placement.split('-')[0] as 'top' | 'bottom' | 'left' | 'right';
      const staticSide = ({ top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const)[side];
      resolvedPlacement = side;
      panelCoords = {
        top: res.y,
        left: res.x,
        width: Math.min(320, window.innerWidth - 24),
      };
      arrowCoords = {
        x: res.middlewareData.arrow?.x,
        y: res.middlewareData.arrow?.y,
        side: staticSide,
      };
    };

    let stopTargetResize: (() => void) | undefined;

    const bindResolvedTarget = (resolvedTarget: HTMLElement) => {
      stopAutoUpdate?.();
      stopTargetResize?.();
      resolvedTarget.scrollIntoView?.({ block: 'center', inline: 'center', behavior: 'smooth' });
      measureRect();
      panel?.focus();
      stopTargetResize = observeBatchedResize(resolvedTarget, () => {
        const t = measureRect();
        if (t) void updateFloating(t);
      });
      if (floatingPanel) {
        stopAutoUpdate = autoUpdate(resolvedTarget, floatingPanel, () => {
          void updateFloating(resolvedTarget);
        });
      }
    };

    untrack(() => {
      void _stepIdx;
      const activeStepObj = steps[_stepIdx];
      const engageTarget = () => {
        if (!active) return;
        const initial = resolveStepTarget(activeTargetSpec);
        if (initial) {
          bindResolvedTarget(initial);
          return;
        }
        measureRect();
        panel?.focus();
        if (activeTargetSpec) {
          const waitMs = Math.max(100, activeStepObj?.waitForTargetMs ?? waitForTargetMs ?? 1200);
          void waitForTourStepTarget(activeTargetSpec, waitMs).then((lateTarget) => {
            if (!active || !lateTarget) return;
            bindResolvedTarget(lateTarget);
          });
        }
      };
      const prep = activeStepObj?.prepare?.();
      if (prep && typeof (prep as Promise<void>).then === 'function') {
        void (prep as Promise<void>).finally(engageTarget);
      } else {
        engageTarget();
      }
    });

    const handleSync = () => {
      const resolvedTarget = measureRect();
      if (resolvedTarget) void updateFloating(resolvedTarget);
    };
    const rafId = requestAnimationFrame(handleSync);
    const timerA = setTimeout(handleSync, 120);
    window.addEventListener('resize', handleSync);
    window.addEventListener('scroll', handleSync, true);
    return () => {
      active = false;
      positionGen += 1;
      stopAutoUpdate?.();
      stopTargetResize?.();
      cancelAnimationFrame(rafId);
      clearTimeout(timerA);
      releaseEscapeLayer();
      releaseScrollLock();
      window.removeEventListener('resize', handleSync);
      window.removeEventListener('scroll', handleSync, true);
      previous?.focus();
    };
  });
</script>

<svelte:document onkeydown={handleDocumentKeydown} />

{#snippet tourMarkup()}
  <div data-svadmin-component="TourGuide" data-targeted={rect ? 'true' : 'false'} data-mask={mask} data-tour-type={effectiveType} class={cn('svadmin-tour group/tour', className)}>
    {#if mask}
      <button
        type="button"
        tabindex="-1"
        class={cn(
          'svadmin-tour__dismiss fixed inset-0 z-[calc(var(--svadmin-z-index-popup,1001)+7)] cursor-default border-0 bg-transparent group-data-[targeted=false]/tour:bg-[var(--svadmin-tour-mask-color,var(--svadmin-mask,color-mix(in_oklab,CanvasText_45%,transparent)))]',
          anatomy.classes.mask,
        )}
        style={anatomy.styles.mask}
        data-slot="tour-mask"
        aria-label={resolvedSkipText}
        onclick={maskClosable ? close : undefined}
      ></button>
      {#if watermarkOverlayStyle}
        <div
          data-slot="tour-watermark"
          data-svadmin-watermark
          data-svadmin-watermark-overlay="true"
          aria-hidden="true"
          class="pointer-events-none fixed inset-0 select-none"
          style={watermarkOverlayStyle}
        ></div>
      {/if}
    {/if}

    {#if mask && rect}
      <svg class={cn('svadmin-tour__svg-mask pointer-events-none fixed inset-0 z-[calc(var(--svadmin-z-index-popup,1001)+8)] h-full w-full', anatomy.classes.mask)} aria-hidden="true">
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            <rect
              x={rect.left - 6}
              y={rect.top - 6}
              width={rect.width + 12}
              height={rect.height + 12}
              rx="8"
              ry="8"
              fill="black"
            />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="var(--svadmin-mask, color-mix(in oklab, CanvasText 45%, transparent))"
          mask="url(#{maskId})"
        />
      </svg>
      <div
        class={cn(
          'svadmin-tour__spotlight pointer-events-none fixed z-[calc(var(--svadmin-z-index-popup,1001)+9)] rounded-[var(--radius-md)] shadow-[0_0_0_2px_var(--primary),0_0_16px_color-mix(in_srgb,var(--primary)_35%,transparent)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
          anatomy.classes.spotlight,
        )}
        data-slot="tour-spotlight"
        aria-hidden="true"
        style={joinInlineStyles(
          `top: ${rect.top - 6}px; left: ${rect.left - 6}px; width: ${rect.width + 12}px; height: ${rect.height + 12}px`,
          anatomy.styles.spotlight,
        )}
      ></div>
    {/if}

    <div
      bind:this={panel}
      class={cn(
        'svadmin-tour__panel group/tour-panel fixed z-[calc(var(--svadmin-z-index-popup,1001)+10)] grid max-w-[calc(100vw-1.5rem)] gap-[var(--svadmin-space-4)] rounded-[var(--svadmin-tour-radius,var(--radius-lg))] border border-border bg-[var(--svadmin-tour-bg,var(--card))] p-[var(--svadmin-space-4)] text-foreground shadow-[var(--shadow-lg,0_16px_44px_color-mix(in_srgb,var(--foreground)_18%,transparent))] group-data-[targeted=false]/tour:start-1/2 group-data-[targeted=false]/tour:top-1/2 group-data-[targeted=false]/tour:w-[min(24rem,calc(100vw-2rem))] group-data-[targeted=false]/tour:-translate-x-1/2 group-data-[targeted=false]/tour:-translate-y-1/2 data-[tour-type=primary]:border-primary data-[tour-type=primary]:bg-primary data-[tour-type=primary]:text-primary-foreground',
        anatomy.classes.popover,
      )}
      data-slot="tour-popover"
      data-tour-type={effectiveType}
      data-non-modal={!mask ? 'true' : undefined}
      data-placement={activePlacement ?? undefined}
      role="dialog"
      aria-modal={mask ? 'true' : 'false'}
      aria-labelledby={titleId}
      tabindex="-1"
      style={joinInlineStyles(panelStyle(), anatomy.styles.popover)}
      onkeydown={onKeydown}
    >
      {#if arrow && rect && arrowSide}
        <span
          bind:this={arrowEl}
          class="svadmin-tour__arrow pointer-events-none absolute h-[10px] w-[10px] rotate-45 border-s border-t border-border bg-inherit data-[arrow-side=bottom]:rotate-[225deg] data-[arrow-side=left]:-rotate-45 data-[arrow-side=right]:rotate-[135deg] data-[arrow-side=top]:rotate-45 rtl:data-[arrow-side=bottom]:rotate-[135deg] rtl:data-[arrow-side=left]:rotate-[225deg] rtl:data-[arrow-side=right]:rotate-45 rtl:data-[arrow-side=top]:-rotate-45"
          data-arrow-side={arrowCoords.side ?? arrowSide}
          style={arrowInlineStyle}
          aria-hidden="true"
        ></span>
      {/if}
      <header class={cn('svadmin-tour__header', anatomy.classes.header)} style={anatomy.styles.header} data-slot="tour-header">
        <div class="flex items-center justify-between gap-2">
          <p class="svadmin-tour__eyebrow m-0 text-[length:var(--svadmin-text-caption)] text-muted-foreground group-data-[tour-type=primary]/tour-panel:text-primary-foreground/85">{resolvedTourTitle}</p>
          <div class="flex items-center gap-1.5">
            <span class="svadmin-tour__counter rounded-full bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground group-data-[tour-type=primary]/tour-panel:bg-primary-foreground/18 group-data-[tour-type=primary]/tour-panel:text-primary-foreground">
              {current + 1} / {steps.length}
            </span>
            {#if closable}
              <button type="button" class="svadmin-tour__close inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] border-0 bg-transparent p-0 text-muted-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground focus-visible:[outline:var(--svadmin-focus-width)_solid_var(--ring)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] group-data-[tour-type=primary]/tour-panel:text-primary-foreground/85" aria-label={resolvedCloseText} onclick={close}>
                <X size={14} aria-hidden="true" />
              </button>
            {/if}
          </div>
        </div>
        <h2 id={titleId} class="mt-[var(--svadmin-space-1)] mb-0 text-[length:var(--svadmin-text-title)] leading-[var(--svadmin-leading-tight)]">{step?.title}</h2>
        {#if step?.description}<p class="svadmin-tour__description mt-[var(--svadmin-space-2)] mb-0 text-[length:var(--svadmin-text-label)] leading-[var(--svadmin-leading-body)] text-muted-foreground group-data-[tour-type=primary]/tour-panel:text-primary-foreground/85">{step.description}</p>{/if}
      </header>
      {#if step?.cover}
        <div class="svadmin-tour__cover">{@render step.cover()}</div>
      {/if}
      {#if children && step}
        <div class={cn('svadmin-tour__content', anatomy.classes.body)} style={anatomy.styles.body} data-slot="tour-body">
          {@render children(step, current)}
        </div>
      {/if}
      <footer class={cn('svadmin-tour__footer flex items-center justify-between gap-[var(--svadmin-space-2)]', anatomy.classes.footer)} style={anatomy.styles.footer} data-slot="tour-footer">
        <div class="flex items-center gap-2">
          <button type="button" class="svadmin-tour__button min-h-[var(--svadmin-control-h-sm)] cursor-pointer rounded-[var(--radius-sm)] border border-border bg-background px-[var(--svadmin-space-3)] text-[length:var(--svadmin-text-label)] text-foreground focus-visible:[outline:var(--svadmin-focus-width)_solid_var(--ring)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] disabled:cursor-not-allowed disabled:border-border disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 group-data-[tour-type=primary]/tour-panel:border-primary-foreground/35 group-data-[tour-type=primary]/tour-panel:bg-transparent group-data-[tour-type=primary]/tour-panel:text-primary-foreground" onclick={close}>{resolvedSkipText}</button>
          {#if indicators && steps.length > 1}
            <div
              class={cn('svadmin-tour__indicators flex items-center gap-1', anatomy.classes.indicators)}
              style={anatomy.styles.indicators}
              data-slot="tour-indicators"
            >
              {#each steps as stepItem, idx (idx)}
                <button
                  type="button"
                  class={cn(
                    'svadmin-tour__dot h-[0.45rem] w-[0.45rem] cursor-pointer rounded-full border-0 bg-[var(--svadmin-fill-3,var(--border))] p-0 transition-[width,background-color] duration-150 focus-visible:[outline:var(--svadmin-focus-width)_solid_var(--ring)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] group-data-[tour-type=primary]/tour-panel:bg-primary-foreground/40',
                    idx === current && 'is-active w-[0.9rem] bg-primary group-data-[tour-type=primary]/tour-panel:bg-primary-foreground',
                  )}
                  data-tour-indicator={idx}
                  aria-label={`${stepItem.title} (${idx + 1}/${steps.length})`}
                  aria-current={idx === current ? 'step' : undefined}
                  onclick={() => jumpTo(idx)}
                ></button>
              {/each}
            </div>
          {/if}
        </div>
        <div class="svadmin-tour__actions flex gap-[var(--svadmin-space-2)]">
          <button type="button" class="svadmin-tour__button min-h-[var(--svadmin-control-h-sm)] cursor-pointer rounded-[var(--radius-sm)] border border-border bg-background px-[var(--svadmin-space-3)] text-[length:var(--svadmin-text-label)] text-foreground focus-visible:[outline:var(--svadmin-focus-width)_solid_var(--ring)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] disabled:cursor-not-allowed disabled:border-border disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 group-data-[tour-type=primary]/tour-panel:border-primary-foreground/35 group-data-[tour-type=primary]/tour-panel:bg-transparent group-data-[tour-type=primary]/tour-panel:text-primary-foreground" disabled={current === 0} onclick={() => move(-1)}>{resolvedPrevText}</button>
          <button type="button" class="svadmin-tour__button is-primary min-h-[var(--svadmin-control-h-sm)] cursor-pointer rounded-[var(--radius-sm)] border border-primary bg-primary px-[var(--svadmin-space-3)] text-[length:var(--svadmin-text-label)] text-primary-foreground focus-visible:[outline:var(--svadmin-focus-width)_solid_var(--ring)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] disabled:cursor-not-allowed disabled:border-border disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 group-data-[tour-type=primary]/tour-panel:border-primary-foreground group-data-[tour-type=primary]/tour-panel:bg-primary-foreground group-data-[tour-type=primary]/tour-panel:text-primary" onclick={() => (last ? finish() : move(1))}>{last ? resolvedFinishText : resolvedNextText}</button>
        </div>
      </footer>
    </div>
  </div>
{/snippet}

{#if open}
  {#if portal}
    {#if typeof portal === 'boolean'}
      <PopupPortal kind="dialog">
        {@render tourMarkup()}
      </PopupPortal>
    {:else}
      <PopupPortal to={portal} kind="dialog">
        {@render tourMarkup()}
      </PopupPortal>
    {/if}
  {:else}
    {@render tourMarkup()}
  {/if}
{/if}
