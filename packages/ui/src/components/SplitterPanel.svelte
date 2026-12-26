<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, isRtlDirection, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { useSplitterContext, type SplitterCollapsibleConfig } from './splitter-context.js';
  import { joinInlineStyles } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';

  interface Props {
    size?: number | undefined;
    defaultSize?: number;
    min?: number;
    max?: number;
    collapsible?: SplitterCollapsibleConfig;
    resizable?: boolean;
    children?: Snippet;
    class?: string;
    style?: string;
  }

  let {
    size = $bindable(),
    defaultSize,
    min = 10,
    max = 90,
    collapsible = false,
    resizable = true,
    children,
    class: className = '',
    style,
  }: Props = $props();

  const isCollapsible = $derived(
    typeof collapsible === 'object' ? Boolean(collapsible.start ?? collapsible.end ?? true) : Boolean(collapsible),
  );
  const showCollapsibleIcon = $derived<boolean | 'auto'>(
    typeof collapsible === 'object' ? (collapsible.showCollapsibleIcon ?? true) : Boolean(collapsible),
  );

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configProvided = hasComponentConfig();
  const activeLocale = $derived(
    resolveComponentLocale({
      configLocale: configProvided ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const expandPanelLabel = $derived(componentText(i18n, activeLocale, 'splitter.expandPanel', config.localeMessages));
  const collapsePanelLabel = $derived(componentText(i18n, activeLocale, 'splitter.collapsePanel', config.localeMessages));
  const panelId = $props.id();
  const ctx = useSplitterContext();
  if (ctx) {
    untrack(() =>
      ctx.registerPanel({
        id: panelId,
        min,
        max,
        collapsible: isCollapsible,
        showCollapsibleIcon,
        resizable,
        ...(size !== undefined ? { size } : {}),
        ...(defaultSize !== undefined ? { defaultSize } : {}),
      }),
    );
  }

  onDestroy(() => {
    ctx?.unregisterPanel(panelId);
  });

  const panelIndex = $derived(ctx ? Math.max(0, ctx.getPanelIndex(panelId)) : 0);
  const percent = $derived(ctx ? ctx.getPanelSizePercent(panelIndex) : (size ?? defaultSize ?? 50));
  const hasNext = $derived(ctx ? panelIndex < ctx.panelCount() - 1 : false);
  const gutterResizable = $derived(ctx && hasNext ? ctx.isGutterResizable(panelIndex) : false);
  const isHorizontal = $derived(!ctx || ctx.layout === 'horizontal');
  const collapsed = $derived(ctx ? ctx.isPanelCollapsed(panelIndex) : false);
  const nextCollapsible = $derived(ctx && hasNext ? ctx.isPanelCollapsible(panelIndex + 1) : false);
  const nextShowIcon = $derived(ctx && hasNext ? ctx.getPanelShowCollapsibleIcon(panelIndex + 1) : false);
  const nextCollapsed = $derived(ctx && hasNext ? ctx.isPanelCollapsed(panelIndex + 1) : false);

  $effect(() => {
    if (!ctx || size === undefined) return;
    if (Math.abs(percent - size) > 0.2) {
      ctx.setPanelSize(panelId, size);
    }
  });

  $effect(() => {
    if (size !== undefined && Math.abs(size - percent) > 0.2) {
      size = percent;
    }
  });

  function handleGutterKey(e: KeyboardEvent): void {
    if (!ctx || !gutterResizable) return;
    const rtl = isRtlDirection(e.currentTarget as Element, config.direction);
    const step = e.shiftKey ? 15 : 5;
    if ((isHorizontal && e.key === 'ArrowLeft') || (!isHorizontal && e.key === 'ArrowUp')) {
      e.preventDefault();
      ctx.stepResize(panelIndex, isHorizontal && rtl ? step : -step);
    } else if ((isHorizontal && e.key === 'ArrowRight') || (!isHorizontal && e.key === 'ArrowDown')) {
      e.preventDefault();
      ctx.stepResize(panelIndex, isHorizontal && rtl ? -step : step);
    } else if (e.key === 'Home') {
      e.preventDefault();
      ctx.setPanelSize(panelId, min);
    } else if (e.key === 'End') {
      e.preventDefault();
      ctx.setPanelSize(panelId, max);
    } else if (e.key === 'Enter' && isCollapsible) {
      e.preventDefault();
      ctx.toggleCollapse(panelIndex);
    }
  }

  function attachGutterEvents(
    node: HTMLElement,
    resizableState: boolean,
  ): { update(nextResizable: boolean): void; destroy(): void } {
    let activeResizable = resizableState;
    node.tabIndex = activeResizable ? 0 : -1;
    const onPointerDown = (e: PointerEvent): void => {
      if (ctx && activeResizable) ctx.startDrag(panelIndex, e);
    };
    const onDblClick = (e: MouseEvent): void => {
      if (!ctx) return;
      if (isCollapsible && !e.shiftKey) {
        ctx.toggleCollapse(panelIndex);
      } else if (activeResizable) {
        ctx.resetGutterPair(panelIndex);
      }
    };
    node.addEventListener('pointerdown', onPointerDown);
    node.addEventListener('dblclick', onDblClick);
    node.addEventListener('keydown', handleGutterKey);
    return {
      update(nextResizable: boolean) {
        activeResizable = nextResizable;
        node.tabIndex = activeResizable ? 0 : -1;
      },
      destroy() {
        node.removeEventListener('pointerdown', onPointerDown);
        node.removeEventListener('dblclick', onDblClick);
        node.removeEventListener('keydown', handleGutterKey);
      },
    };
  }
</script>

<div
  class={cn('svadmin-splitter-panel min-h-0 min-w-0 overflow-auto', ctx?.getSlotClass?.('panel'), className)}
  data-slot="splitter-panel"
  data-svadmin-splitter-panel={panelIndex}
  data-collapsed={collapsed ? 'true' : undefined}
  style={joinInlineStyles(`flex: 0 0 ${percent}%`, ctx?.getSlotStyle?.('panel'), style)}
>
  {#if children}
    {@render children()}
  {/if}
</div>

{#if ctx && hasNext}
  <div
    use:attachGutterEvents={gutterResizable}
    role="separator"
    aria-orientation={isHorizontal ? 'vertical' : 'horizontal'}
    aria-disabled={!gutterResizable ? 'true' : undefined}
    tabindex={gutterResizable ? 0 : -1}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={Math.round(percent)}
    class={cn(
      'svadmin-splitter-bar group/splitter-bar relative flex shrink-0 basis-[var(--svadmin-splitter-bar-size,4px)] items-center justify-center bg-[var(--svadmin-splitter-bar-bg,var(--border))] hover:bg-[var(--svadmin-splitter-bar-hover-bg,var(--primary))] data-[dragging=true]:bg-[var(--svadmin-splitter-bar-hover-bg,var(--primary))] transition-colors focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none',
      gutterResizable
        ? cn('hover:bg-primary/40', isHorizontal ? 'w-1.5 cursor-col-resize' : 'h-1.5 cursor-row-resize')
        : cn('opacity-70', isHorizontal ? 'w-1 cursor-default' : 'h-1 cursor-default'),
      ctx.getSlotClass?.('bar'),
    )}
    style={ctx.getSlotStyle?.('bar')}
    data-slot="splitter-bar"
    data-svadmin-splitter-bar={panelIndex}
    data-resizable={gutterResizable ? 'true' : 'false'}
  >
    {#if isCollapsible && showCollapsibleIcon !== false}
      <button
        type="button"
        class={cn(
          'z-10 flex h-5 w-4 items-center justify-center rounded-[2px] border border-border bg-card text-muted-foreground shadow-xs transition-opacity hover:text-foreground cursor-pointer',
          showCollapsibleIcon === 'auto' && !collapsed && 'opacity-0 group-hover/splitter-bar:opacity-100 focus-visible:opacity-100',
          ctx.getSlotClass?.('collapseTrigger'),
        )}
        style={ctx.getSlotStyle?.('collapseTrigger')}
        data-slot="splitter-collapse-trigger"
        data-svadmin-splitter-collapse={panelIndex}
        aria-label={collapsed ? expandPanelLabel : collapsePanelLabel}
        onpointerdown={(e) => e.stopPropagation()}
        onclick={() => ctx.toggleCollapse(panelIndex, panelIndex + 1)}
      >
        {#if isHorizontal}
          {#if collapsed}<ChevronRight class="h-3 w-3 rtl:rotate-180" />{:else}<ChevronLeft class="h-3 w-3 rtl:rotate-180" />{/if}
        {:else}
          {#if collapsed}<ChevronDown class="h-3 w-3" />{:else}<ChevronUp class="h-3 w-3" />{/if}
        {/if}
      </button>
    {/if}
    {#if nextCollapsible && nextShowIcon !== false}
      <button
        type="button"
        class={cn(
          'z-10 flex h-5 w-4 items-center justify-center rounded-[2px] border border-border bg-card text-muted-foreground shadow-xs transition-opacity hover:text-foreground cursor-pointer',
          nextShowIcon === 'auto' && !nextCollapsed && 'opacity-0 group-hover/splitter-bar:opacity-100 focus-visible:opacity-100',
          ctx.getSlotClass?.('collapseTrigger'),
        )}
        style={ctx.getSlotStyle?.('collapseTrigger')}
        data-slot="splitter-collapse-trigger"
        data-svadmin-splitter-collapse={panelIndex + 1}
        aria-label={nextCollapsed ? expandPanelLabel : collapsePanelLabel}
        onpointerdown={(e) => e.stopPropagation()}
        onclick={() => ctx.toggleCollapse(panelIndex + 1, panelIndex)}
      >
        {#if isHorizontal}
          {#if nextCollapsed}<ChevronLeft class="h-3 w-3 rtl:rotate-180" />{:else}<ChevronRight class="h-3 w-3 rtl:rotate-180" />{/if}
        {:else}
          {#if nextCollapsed}<ChevronUp class="h-3 w-3" />{:else}<ChevronDown class="h-3 w-3" />{/if}
        {/if}
      </button>
    {/if}
  </div>
{/if}
