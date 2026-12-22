<script module lang="ts">
  import { getContext } from 'svelte';

  const TOOLTIP_SINGLETON_CTX = Symbol.for('svadmin:tooltip-singleton');

  export interface TooltipSingletonTriggerActionParams {
    readonly id: string;
    readonly content: string;
    readonly placement?: 'top' | 'bottom' | 'left' | 'right';
  }

  export interface TooltipSingletonContextValue {
    readonly activateElement: (el: HTMLElement, params: TooltipSingletonTriggerActionParams) => void;
    readonly deactivateId: (id: string) => void;
    readonly trigger: (node: HTMLElement, params: TooltipSingletonTriggerActionParams) => {
      update: (next: TooltipSingletonTriggerActionParams) => void;
      destroy: () => void;
    };
  }

  export function useTooltipSingleton(): TooltipSingletonContextValue | undefined {
    return getContext<TooltipSingletonContextValue | undefined>(TOOLTIP_SINGLETON_CTX);
  }
</script>

<script lang="ts">
  import { onDestroy, setContext, type Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { useComponentConfig } from './component-config.js';
  import {
    createTooltipSingletonController,
    type TooltipSingletonEntry,
  } from './tooltip-singleton.svelte.js';

  interface Props {
    openDelayMs?: number;
    closeDelayMs?: number;
    warmGraceMs?: number;
    offsetPx?: number;
    placement?: 'top' | 'bottom' | 'left' | 'right';
    transitionDurationMs?: number;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'TooltipSingleton'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'TooltipSingleton'>> | undefined;
    class?: string;
    children?: Snippet<[TooltipSingletonContextValue]>;
  }

  let {
    openDelayMs = 180,
    closeDelayMs = 90,
    warmGraceMs = 320,
    offsetPx = 8,
    placement = 'top',
    transitionDurationMs = 160,
    classNames,
    styles,
    class: className = '',
    children,
  }: Props = $props();

  const config = useComponentConfig();
  const controller = createTooltipSingletonController({
    get openDelayMs() { return openDelayMs; },
    get closeDelayMs() { return closeDelayMs; },
    get warmGraceMs() { return warmGraceMs; },
    get offsetPx() { return offsetPx; },
  });

  onDestroy(() => controller.dispose());

  function measureRect(el: HTMLElement): TooltipSingletonEntry['rect'] {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }

  function activateElement(el: HTMLElement, params: TooltipSingletonTriggerActionParams): void {
    if (!params.content) return;
    controller.activate({
      id: params.id,
      content: params.content,
      placement: params.placement ?? placement,
      rect: measureRect(el),
    });
  }

  function triggerAction(node: HTMLElement, initialParams: TooltipSingletonTriggerActionParams) {
    let current = initialParams;
    const onEnter = () => activateElement(node, current);
    const onLeave = () => controller.deactivate(current.id);
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') controller.dismissImmediate();
    };
    node.addEventListener('pointerenter', onEnter);
    node.addEventListener('focus', onEnter);
    node.addEventListener('pointerleave', onLeave);
    node.addEventListener('blur', onLeave);
    node.addEventListener('keydown', onKey);
    return {
      update(next: TooltipSingletonTriggerActionParams) {
        current = next;
      },
      destroy() {
        node.removeEventListener('pointerenter', onEnter);
        node.removeEventListener('focus', onEnter);
        node.removeEventListener('pointerleave', onLeave);
        node.removeEventListener('blur', onLeave);
        node.removeEventListener('keydown', onKey);
      },
    };
  }

  const ctxValue: TooltipSingletonContextValue = {
    activateElement,
    deactivateId: (id) => controller.deactivate(id),
    trigger: triggerAction,
  };
  setContext(TOOLTIP_SINGLETON_CTX, ctxValue);

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'TooltipSingleton',
      props: { open: controller.open, panning: controller.panning, placement },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  const floaterStyle = $derived(
    joinInlineStyles(
      `position:fixed;left:0;top:0;z-index:9999;pointer-events:none;transform:translate3d(${controller.coords.x}px,${controller.coords.y}px,0);` +
        (controller.panning
          ? `transition:transform ${transitionDurationMs}ms cubic-bezier(0.22,1,0.36,1);`
          : ''),
      anatomy.styles.floater,
    ),
  );
</script>

<div
  data-svadmin-component="TooltipSingletonGroup"
  class={cn('contents', anatomy.classes.root, className)}
  style={anatomy.styles.root}
>
  {@render children?.(ctxValue)}

  {#if controller.open && controller.active}
    <div
      role="tooltip"
      data-testid="tooltip-singleton-floater"
      data-active-trigger={controller.active.id}
      data-panning={controller.panning ? 'true' : 'false'}
      class={cn('svadmin-tooltip-singleton__floater', anatomy.classes.floater)}
      style={floaterStyle}
    >
      <div
        data-testid="tooltip-singleton-content"
        class={cn(
          'rounded-md bg-popover px-2.5 py-1 text-xs font-medium text-popover-foreground shadow-md border border-border transition-[width,height] duration-150',
          anatomy.classes.content,
        )}
        style={joinInlineStyles(`transform:${controller.coords.anchorTransform};`, anatomy.styles.content)}
      >
        {controller.active.content}
      </div>
    </div>
  {/if}
</div>
