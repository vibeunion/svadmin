<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { GetPopupContainer } from './component-config.js';

  export type TriggerAction = 'hover' | 'click' | 'focus' | 'contextMenu';
  export type TriggerPopoverMode = 'auto' | 'hint' | 'manual';
  const triggerRegistry = new Map<string, { triggerEl: HTMLElement | null; popupEl: HTMLElement | null; ancestorIds: readonly string[] }>();
  function isNodeInsideTriggerTree(rootId: string, target: Node): boolean {
    for (const [id, entry] of triggerRegistry) {
      if (id !== rootId && !entry.ancestorIds.includes(rootId)) continue;
      if (entry.triggerEl?.contains(target) || entry.popupEl?.contains(target)) return true;
    }
    return false;
  }

  export type TriggerPosition =
    | 'top'
    | 'tl'
    | 'tr'
    | 'bottom'
    | 'bl'
    | 'br'
    | 'left'
    | 'lt'
    | 'lb'
    | 'right'
    | 'rt'
    | 'rb';

  export interface TriggerPopupAlign {
    top?: number | undefined;
    bottom?: number | undefined;
    left?: number | undefined;
    right?: number | undefined;
  }

  export interface TriggerProps {
    trigger?: TriggerAction | TriggerAction[] | undefined;
    popupVisible?: boolean | undefined;
    defaultPopupVisible?: boolean | undefined;
    position?: TriggerPosition | undefined;
    popupAlign?: TriggerPopupAlign | undefined;
    popupOffset?: number | undefined;
    mouseEnterDelay?: number | undefined;
    mouseLeaveDelay?: number | undefined;
    autoFitPopupWidth?: boolean | undefined;
    autoFitPopupMinWidth?: boolean | undefined;
    autoFitPosition?: boolean | undefined;
    alignPoint?: boolean | undefined;
    /** 启用多级浮层光标斜移几何安全三角走廊（默认 `true`）。 */
    safeTriangle?: boolean | undefined;
    unmountOnExit?: boolean | undefined;
    showArrow?: boolean | undefined;
    disabled?: boolean | undefined;
    clickOutsideToClose?: boolean | undefined;
    escToClose?: boolean | undefined;
    getPopupContainer?: GetPopupContainer | undefined;
    zIndex?: number | undefined;
    /** 启用 W3C Open UI 原生 Top-Layer (`popover`) 提升，彻底免疫祖先 `overflow: hidden` 与层级遮挡。 */
    topLayer?: boolean | undefined;
    /** W3C Open UI Popover Top-Layer 模式（'auto' 轻量互斥 | 'hint' 悬停提示层不关闭已有 auto 浮层 | 'manual' 完全受控）。 */
    popoverMode?: TriggerPopoverMode | undefined;
    /** 启用 W3C Open UI Interest Invokers 意图驻留与 Alt+ArrowUp / Escape 无焦点抢夺键盘预览。 */
    interestInvoker?: boolean | undefined;
    interestDelay?: number | undefined;
    loseInterestDelay?: number | undefined;
    /** 启用渐进增强 CSS Anchor Positioning (`anchor-name` / `position-anchor`) 锚点关联。 */
    cssAnchor?: boolean | undefined;
    /** W3C CSS Anchor Positioning 视口碰撞自动翻转栈（默认在 `cssAnchor` 开启时注入 `flip-block, flip-inline`）。 */
    positionTryFallbacks?: boolean | string | undefined;
    /** 锚点滚出滚动容器时是否应用 `position-visibility: no-overflow` 自动隐藏。 */
    hideOnOverflow?: boolean | undefined;
    /** 自定义浮层 DOM ID，可用于关联外部 W3C Invoker Commands `commandfor`。 */
    popupId?: string | undefined;
    onVisibleChange?: ((visible: boolean) => void) | undefined;
    popup?: Snippet | undefined;
    children?: Snippet | undefined;
    class?: string | undefined;
    popupClass?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Trigger'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Trigger'>> | undefined;
  }
</script>

<script lang="ts">
  import { getContext, onDestroy, setContext, untrack } from 'svelte';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import PopupPortal from './ui/popup-portal.svelte';
  import {
    resolvePositionTryFallbacks,
    sanitizeCssAnchorToken,
    supportsCssAnchorPositioning,
    supportsInterestInvoker,
  } from '../anchor-positioning.js';
  import {
    arrow,
    autoUpdate,
    computePosition,
    flip,
    offset,
    shift,
    type Placement,
    type VirtualElement,
  } from '@floating-ui/dom';
  import { createHoverSafeTriangleController } from '../overlay-geometry.js';
  import { computeNextOverlayZIndex, useParentOverlayZIndex } from '../z-index-context.js';
  import { cn } from '../utils.js';
  import { hasComponentConfig, resolvePopupContainer, useComponentConfig } from './component-config.js';

  const POSITION_TO_PLACEMENT: Record<TriggerPosition, Placement> = {
    top: 'top',
    tl: 'top-start',
    tr: 'top-end',
    bottom: 'bottom',
    bl: 'bottom-start',
    br: 'bottom-end',
    left: 'left',
    lt: 'left-start',
    lb: 'left-end',
    right: 'right',
    rt: 'right-start',
    rb: 'right-end',
  };

  const PLACEMENT_TO_POSITION: Record<Placement, TriggerPosition> = {
    top: 'top',
    'top-start': 'tl',
    'top-end': 'tr',
    bottom: 'bottom',
    'bottom-start': 'bl',
    'bottom-end': 'br',
    left: 'left',
    'left-start': 'lt',
    'left-end': 'lb',
    right: 'right',
    'right-start': 'rt',
    'right-end': 'rb',
  };

  let {
    trigger = 'hover',
    popupVisible = $bindable<boolean | undefined>(undefined),
    defaultPopupVisible = false,
    position = 'bottom',
    popupAlign,
    popupOffset,
    mouseEnterDelay = 100,
    mouseLeaveDelay = 100,
    autoFitPopupWidth = false,
    autoFitPopupMinWidth = false,
    autoFitPosition = true,
    alignPoint = false,
    safeTriangle = true,
    unmountOnExit = true,
    showArrow = false,
    disabled: disabledProp,
    clickOutsideToClose = true,
    escToClose = true,
    getPopupContainer,
    zIndex: zIndexProp,
    topLayer = false,
    popoverMode,
    interestInvoker = false,
    interestDelay = 320,
    loseInterestDelay = 200,
    cssAnchor = false,
    positionTryFallbacks = true,
    hideOnOverflow = false,
    popupId,
    onVisibleChange,
    popup,
    children,
    class: className = '',
    popupClass = '',
    classNames,
    styles,
  }: TriggerProps = $props();

  const config = useComponentConfig();
  const configProvided = hasComponentConfig();
  const parentOverlayZIndex = useParentOverlayZIndex();
  const disabled = $derived(disabledProp ?? config.componentDisabled);
  const uid = $props.id();
  const parentTriggerContext = getContext<{ ancestorIds: readonly string[] } | undefined>(Symbol.for('svadmin-trigger-context'));
  const ancestorIds = [...(parentTriggerContext?.ancestorIds ?? []), uid];
  setContext(Symbol.for('svadmin-trigger-context'), { ancestorIds });
  const triggerRegistryEntry = { triggerEl: null as HTMLElement | null, popupEl: null as HTMLElement | null, ancestorIds };
  triggerRegistry.set(uid, triggerRegistryEntry);
  const safeTriangleGuard = createHoverSafeTriangleController();

  let internalVisible = $state(false);
  let initializedDefault = false;
  $effect.pre(() => {
    if (!initializedDefault) {
      initializedDefault = true;
      if (popupVisible === undefined) {
        internalVisible = defaultPopupVisible;
      }
    }
  });

  const isOpen = $derived(!disabled && (popupVisible !== undefined ? popupVisible : internalVisible));
  const triggers = $derived<TriggerAction[]>(Array.isArray(trigger) ? trigger : [trigger]);
  const effectiveZIndex = $derived(
    computeNextOverlayZIndex({
      explicitZIndex: zIndexProp,
      parentZIndex: parentOverlayZIndex,
      configBaseZIndex: configProvided && Number.isFinite(config.zIndex) ? config.zIndex : undefined,
      kind: 'popup',
    }),
  );

  let triggerRef = $state<HTMLElement | null>(null);
  let popupRef = $state<HTMLElement | null>(null);
  let arrowRef = $state<HTMLElement | null>(null);
  let pointAnchor = $state<{ x: number; y: number } | null>(null);
  let resolvedPosition = $state<TriggerPosition>(untrack(() => position));
  let arrowCoords = $state<{ x?: number | undefined; y?: number | undefined; side: 'top' | 'bottom' | 'left' | 'right' }>({
    side: 'top',
  });
  let popupCoords = $state<{ top: number; left: number; width?: number | undefined; minWidth?: number | undefined }>({
    top: 0,
    left: 0,
  });
  let positioned = $state(false);
  let positionGen = 0;

  let enterTimer: ReturnType<typeof setTimeout> | null = null;
  let leaveTimer: ReturnType<typeof setTimeout> | null = null;

  function clearTimers(): void {
    if (enterTimer) {
      clearTimeout(enterTimer);
      enterTimer = null;
    }
    if (leaveTimer) {
      clearTimeout(leaveTimer);
      leaveTimer = null;
    }
  }

  onDestroy(() => {
    clearTimers();
    triggerRegistry.delete(uid);
  });

  $effect(() => {
    triggerRegistryEntry.triggerEl = triggerRef;
    triggerRegistryEntry.popupEl = popupRef;
  });

  function setOpen(next: boolean): void {
    if (disabled && next) return;
    if (popupVisible !== undefined) {
      popupVisible = next;
    } else {
      internalVisible = next;
    }
    onVisibleChange?.(next);
  }

  function hasTrigger(kind: TriggerAction): boolean {
    return triggers.includes(kind);
  }

  function getVirtualAnchor(pt: { x: number; y: number }, contextElement: HTMLElement): VirtualElement {
    return {
      getBoundingClientRect: () => ({
        x: pt.x,
        y: pt.y,
        top: pt.y,
        bottom: pt.y,
        left: pt.x,
        right: pt.x,
        width: 0,
        height: 0,
        toJSON: () => ({}),
      }),
      contextElement,
    };
  }

  $effect(() => {
    const triggerEl = triggerRef;
    const floatingEl = popupRef;
    const currentArrowEl = arrowRef;
    const currentPosition = position;
    const currentPoint = pointAnchor;
    if (!isOpen || typeof window === 'undefined' || !triggerEl || !floatingEl) {
      positioned = false;
      return;
    }

    let active = true;
    const anchor: HTMLElement | VirtualElement =
      alignPoint && currentPoint ? getVirtualAnchor(currentPoint, triggerEl) : triggerEl;

    const updatePosition = async () => {
      const gen = ++positionGen;
      const gap = popupOffset ?? (showArrow ? 10 : 6);
      const middleware = [
        offset(gap),
        ...(autoFitPosition ? [flip({ padding: 8 }), shift({ padding: 8 })] : []),
        ...(showArrow && currentArrowEl ? [arrow({ element: currentArrowEl, padding: 6 })] : []),
      ];
      const result = await computePosition(anchor, floatingEl, {
        placement: POSITION_TO_PLACEMENT[currentPosition],
        strategy: 'fixed',
        middleware,
      });
      if (!active || gen !== positionGen || !isOpen || popupRef !== floatingEl) return;

      let top = result.y;
      let left = result.x;
      if (popupAlign) {
        if (popupAlign.top !== undefined) top += popupAlign.top;
        if (popupAlign.bottom !== undefined) top -= popupAlign.bottom;
        if (popupAlign.left !== undefined) left += popupAlign.left;
        if (popupAlign.right !== undefined) left -= popupAlign.right;
      }

      const rect = triggerEl.getBoundingClientRect();
      resolvedPosition = PLACEMENT_TO_POSITION[result.placement] ?? currentPosition;
      const side = result.placement.split('-')[0] as 'top' | 'bottom' | 'left' | 'right';
      const staticSide = ({ top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const)[side];
      arrowCoords = {
        x: result.middlewareData.arrow?.x,
        y: result.middlewareData.arrow?.y,
        side: staticSide,
      };
      popupCoords = {
        top,
        left,
        width: autoFitPopupWidth ? rect.width : undefined,
        minWidth: !autoFitPopupWidth && autoFitPopupMinWidth ? rect.width : undefined,
      };
      positioned = true;
    };

    const stopAutoUpdate = autoUpdate(anchor, floatingEl, () => {
      void updatePosition();
    });

    const handlePointerDown = (event: PointerEvent) => {
      if (!clickOutsideToClose) return;
      const target = event.target as Node | null;
      if (!target) return;
      if (isNodeInsideTriggerTree(uid, target)) return;
      setOpen(false);
    };
    const handleKeydown = (event: KeyboardEvent) => {
      if (escToClose && event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeydown, true);
    return () => {
      active = false;
      positionGen += 1;
      stopAutoUpdate();
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeydown, true);
    };
  });

  function supportsPopoverHint(): boolean {
    if (typeof document === 'undefined') return false;
    const probe = document.createElement('div') as HTMLElement & { popover?: string | null };
    probe.setAttribute('popover', 'hint');
    return probe.popover === 'hint';
  }

  const effectiveTopLayer = $derived(Boolean(topLayer || popoverMode !== undefined || interestInvoker));
  const semanticPopoverMode = $derived<TriggerPopoverMode | undefined>(
    effectiveTopLayer ? (popoverMode ?? (interestInvoker ? 'hint' : 'manual')) : undefined,
  );
  const domPopoverAttr = $derived<'auto' | 'hint' | 'manual' | undefined>(
    semanticPopoverMode === undefined
      ? undefined
      : semanticPopoverMode === 'hint' && !supportsPopoverHint()
        ? 'manual'
        : semanticPopoverMode,
  );

  const anchorToken = $derived(sanitizeCssAnchorToken(uid));
  const cssAnchorActive = $derived(Boolean(cssAnchor && supportsCssAnchorPositioning()));
  const nativeInterestSupported = $derived(supportsInterestInvoker());
  $effect(() => {
    if (!triggerRef) return;
    if (interestInvoker && nativeInterestSupported) {
      triggerRef.setAttribute('interestfor', `svadmin-trigger-popup-${uid}`);
    } else {
      triggerRef.removeAttribute('interestfor');
    }
  });

  $effect(() => {
    const el = popupRef as (HTMLElement & { showPopover?: () => void; hidePopover?: () => void }) | null;
    if (!effectiveTopLayer || !el) return;
    try {
      if (isOpen) el.showPopover?.();
      else el.hidePopover?.();
    } catch {
      // 非浏览器测试宿主可能未实现完整 Top-Layer 状态机
    }
  });

  const portalTarget = $derived.by(() => {
    if (typeof document === 'undefined') return undefined;
    const containerResolver = getPopupContainer ?? config.getPopupContainer;
    return resolvePopupContainer(containerResolver, triggerRef ?? undefined) ?? document.body;
  });

  const arrowSide = $derived(
    resolvedPosition.startsWith('t')
      ? 'bottom'
      : resolvedPosition.startsWith('b')
        ? 'top'
        : resolvedPosition.startsWith('l')
          ? 'right'
          : 'left',
  );
  const arrowStyle = $derived.by(() => {
    const side = arrowCoords.side ?? arrowSide;
    const parts = [`${side}: -5px`];
    if (arrowCoords.x !== undefined) parts.push(`left: ${arrowCoords.x}px`);
    else if (side === 'top' || side === 'bottom') parts.push('inset-inline-start: calc(50% - 4px)');
    if (arrowCoords.y !== undefined) parts.push(`top: ${arrowCoords.y}px`);
    else if (side === 'left' || side === 'right') parts.push('top: calc(50% - 4px)');
    return parts.join('; ');
  });

  const effectiveEnterDelay = $derived(interestInvoker ? interestDelay : mouseEnterDelay);
  const effectiveLeaveDelay = $derived(interestInvoker ? loseInterestDelay : mouseLeaveDelay);

  function scheduleOpen(): void {
    clearTimers();
    if (effectiveEnterDelay <= 0) {
      setOpen(true);
      return;
    }
    enterTimer = setTimeout(() => setOpen(true), effectiveEnterDelay);
  }

  let lastPointer = { clientX: 0, clientY: 0 };
  function scheduleClose(): void {
    clearTimers();
    if (effectiveLeaveDelay <= 0) {
      setOpen(false);
      return;
    }
    const attemptClose = () => {
      if (safeTriangle && popupRef) {
        const r = popupRef.getBoundingClientRect();
        if (safeTriangleGuard.shouldHoldOpen(lastPointer, { top: r.top, left: r.left, width: r.width, height: r.height })) {
          leaveTimer = setTimeout(attemptClose, Math.max(60, effectiveLeaveDelay));
          return;
        }
      }
      safeTriangleGuard.reset();
      setOpen(false);
    };
    leaveTimer = setTimeout(attemptClose, effectiveLeaveDelay);
  }

  function handleMouseEnter(event: MouseEvent): void {
    if (!hasTrigger('hover') && !interestInvoker) return;
    safeTriangleGuard.reset();
    if (alignPoint) pointAnchor = { x: event.clientX, y: event.clientY };
    scheduleOpen();
  }

  function handleMouseLeave(event: MouseEvent): void {
    if (!hasTrigger('hover') && !interestInvoker) return;
    lastPointer = { clientX: event.clientX, clientY: event.clientY };
    if (safeTriangle) safeTriangleGuard.recordExitPoint(lastPointer);
    scheduleClose();
  }

  function handleClick(event: MouseEvent): void {
    if (!hasTrigger('click')) return;
    if (alignPoint) pointAnchor = { x: event.clientX, y: event.clientY };
    setOpen(!isOpen);
  }

  function handleContextMenu(event: MouseEvent): void {
    if (!hasTrigger('contextMenu')) return;
    event.preventDefault();
    pointAnchor = { x: event.clientX, y: event.clientY };
    setOpen(true);
  }

  function handleFocusIn(): void {
    if (!hasTrigger('focus')) return;
    clearTimers();
    setOpen(true);
  }

  function handleFocusOut(event: FocusEvent): void {
    if (!hasTrigger('focus') && !interestInvoker) return;
    const next = event.relatedTarget as Node | null;
    if (next && (triggerRef?.contains(next) || popupRef?.contains(next))) return;
    setOpen(false);
  }

  const anatomy = $derived(resolveSemanticAnatomy({
    component: 'Trigger',
    props: { disabled, open: isOpen, position: resolvedPosition, alignPoint, showArrow },
    baseClasses: {
      root: cn('svadmin-trigger-wrapper inline-flex', className),
      popup: cn(
        'svadmin-trigger-popup',
        effectiveTopLayer && 'svadmin-trigger-popup--top-layer',
        !isOpen && 'svadmin-trigger-popup--hidden',
        popupClass,
      ),
      arrow: 'svadmin-trigger-arrow',
    },
    baseStyles: { root: cssAnchor ? `anchor-name:${anchorToken};` : undefined },
    configClassNames: config.semanticClassNames,
    configStyles: config.semanticStyles,
    classNames,
    styles,
  }));
  const popupStyle = $derived.by(() => {
    const parts = ['position: fixed'];
    if (cssAnchor) {
      parts.push(`position-anchor: ${anchorToken}`);
      parts.push(`position-try-fallbacks: ${resolvePositionTryFallbacks(resolvedPosition, positionTryFallbacks)}`);
      parts.push(`position-visibility: ${hideOnOverflow ? 'no-overflow' : 'anchors-valid'}`);
    }
    parts.push(`top: ${popupCoords.top}px`, `left: ${popupCoords.left}px`);
    if (popupCoords.width !== undefined) parts.push(`width: ${popupCoords.width}px`);
    if (popupCoords.minWidth !== undefined) parts.push(`min-width: ${popupCoords.minWidth}px`);
    parts.push(`z-index: ${effectiveZIndex}`);
    if (isOpen && !positioned) parts.push('visibility: hidden');
    const custom = anatomy.styles.popup?.replace(/;+\s*$/u, '');
    if (custom) parts.push(custom);
    return parts.join('; ');
  });
  const arrowStyleWithSlot = $derived([arrowStyle, anatomy.styles.arrow?.replace(/;+\s*$/u, '')].filter(Boolean).join('; '));
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<span
  bind:this={triggerRef}
  class={cn(anatomy.classes.root, anatomy.classes.trigger)}
  data-svadmin-component="Trigger"
  data-state={isOpen ? 'open' : 'closed'}
  data-interest-invoker={interestInvoker ? 'true' : undefined}
  data-css-anchor={cssAnchor ? anchorToken : undefined}
  style={anatomy.styles.root}
  aria-controls={isOpen ? `svadmin-trigger-popup-${uid}` : undefined}
  onmouseenter={handleMouseEnter}
  onmousemove={(e) => { lastPointer = { clientX: e.clientX, clientY: e.clientY }; }}
  onmouseleave={handleMouseLeave}
  onclick={handleClick}
  onkeydown={(e) => {
    if (interestInvoker) {
      if (e.altKey && e.key === 'ArrowUp') {
        e.preventDefault();
        clearTimers();
        setOpen(true);
        return;
      }
      if ((e.altKey && e.key === 'ArrowDown') || (isOpen && e.key === 'Escape')) {
        e.preventDefault();
        clearTimers();
        setOpen(false);
        return;
      }
    }
    if (!hasTrigger('click') || (e.key !== 'Enter' && e.key !== ' ')) return;
    const target = e.target as HTMLElement | null;
    if (target && target !== triggerRef && target.closest('input, textarea, select, button, a[href], [contenteditable="true"]')) return;
    e.preventDefault();
    setOpen(!isOpen);
  }}
  oncontextmenu={handleContextMenu}
  onfocusin={handleFocusIn}
  onfocusout={handleFocusOut}
>
  {@render children?.()}
</span>

{#if popup && (isOpen || !unmountOnExit)}
  <PopupPortal anchor={triggerRef} {...(getPopupContainer && portalTarget ? { to: portalTarget } : {})}>
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      bind:this={popupRef}
      id={popupId ?? `svadmin-trigger-popup-${uid}`}
      popover={domPopoverAttr}
      ontoggle={(e) => {
        const nextState = (e as Event & { newState?: string }).newState;
        if (nextState === 'closed' && isOpen) setOpen(false);
      }}
      class={anatomy.classes.popup}
      data-svadmin-popup="Trigger"
      data-top-layer={effectiveTopLayer ? 'true' : undefined}
      data-popover-mode={semanticPopoverMode}
      data-interest-popup={interestInvoker ? 'true' : undefined}
      data-css-anchor-active={cssAnchorActive ? 'true' : undefined}
      data-position-try={cssAnchor ? resolvePositionTryFallbacks(resolvedPosition, positionTryFallbacks) : undefined}
      data-position={resolvedPosition}
      data-state={isOpen ? 'open' : 'closed'}
      style={popupStyle}
      onmouseenter={() => { if (hasTrigger('hover')) { safeTriangleGuard.reset(); clearTimers(); } }}
      onmouseleave={handleMouseLeave}
    >
      {#if showArrow}
        <span
          bind:this={arrowRef}
          class={anatomy.classes.arrow}
          data-arrow-side={arrowCoords.side ?? arrowSide}
          style={arrowStyleWithSlot}
          aria-hidden="true"
        ></span>
      {/if}
      {@render popup()}
    </div>
  </PopupPortal>
{/if}

<style>
  .svadmin-trigger-popup {
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: var(--popover);
    color: var(--popover-foreground);
    box-shadow: var(--svadmin-shadow-overlay);
    padding: var(--svadmin-space-2);
    transition:
      opacity var(--svadmin-motion-fast) var(--svadmin-motion-easing),
      transform var(--svadmin-motion-fast) var(--svadmin-motion-easing);
  }

  .svadmin-trigger-popup--top-layer {
    margin: 0;
    inset: auto;
    transition:
      opacity var(--svadmin-motion-fast, 140ms) var(--svadmin-motion-easing, ease),
      transform var(--svadmin-motion-fast, 140ms) var(--svadmin-motion-easing, ease),
      overlay var(--svadmin-motion-fast, 140ms) allow-discrete,
      display var(--svadmin-motion-fast, 140ms) allow-discrete;
  }

  .svadmin-trigger-popup--top-layer:popover-open {
    opacity: 1;
    transform: translateY(0) scale(1);
  }

  @starting-style {
    .svadmin-trigger-popup--top-layer:popover-open {
      opacity: 0;
      transform: translateY(4px) scale(0.98);
    }
  }

  .svadmin-trigger-popup--hidden {
    display: none;
  }

  .svadmin-trigger-arrow {
    position: absolute;
    width: 8px;
    height: 8px;
    background: var(--popover);
    border-inline-start: 1px solid var(--border);
    border-block-start: 1px solid var(--border);
    transform: rotate(45deg);
    pointer-events: none;
  }

  .svadmin-trigger-arrow[data-arrow-side='top'] {
    transform: rotate(45deg);
  }

  .svadmin-trigger-arrow[data-arrow-side='bottom'] {
    transform: rotate(225deg);
  }

  .svadmin-trigger-arrow[data-arrow-side='left'] {
    transform: rotate(-45deg);
  }

  .svadmin-trigger-arrow[data-arrow-side='right'] {
    transform: rotate(135deg);
  }

  :global([dir='rtl']) .svadmin-trigger-arrow[data-arrow-side='top'] {
    transform: rotate(-45deg);
  }

  :global([dir='rtl']) .svadmin-trigger-arrow[data-arrow-side='bottom'] {
    transform: rotate(135deg);
  }

  :global([dir='rtl']) .svadmin-trigger-arrow[data-arrow-side='left'] {
    transform: rotate(225deg);
  }

  :global([dir='rtl']) .svadmin-trigger-arrow[data-arrow-side='right'] {
    transform: rotate(45deg);
  }
</style>
