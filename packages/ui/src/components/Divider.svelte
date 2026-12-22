<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import { useComponentConfig } from './component-config.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';

  export interface DividerProps {
    /** Direction of the divider */
    type?: 'horizontal' | 'vertical';
    /** Direction of the divider (orientation alias) */
    direction?: 'horizontal' | 'vertical';
    /** Alignment of the text title inside the horizontal divider */
    orientation?: 'left' | 'center' | 'right' | 'start' | 'end';
    /** Margin between text and closest edge when orientation is left/right */
    orientationMargin?: number | string;
    /** Whether the divider line is dashed */
    dashed?: boolean;
    /** Whether to use plain style text without extra bolding */
    plain?: boolean;
    /** Custom CSS class names */
    class?: string;
    /** Custom inline styles */
    style?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Divider'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Divider'>> | undefined;
    /** Slot for divider text/content */
    children?: Snippet;
    [key: string]: unknown;
  }

  let {
    type,
    direction,
    orientation = 'center',
    orientationMargin,
    dashed = false,
    plain = true,
    class: className = '',
    style,
    classNames,
    styles: slotStyles,
    children,
    ...restProps
  }: DividerProps = $props();
  const componentConfig = useComponentConfig();

  const resolvedType = $derived(type ?? direction ?? 'horizontal');
  const isStart = $derived(orientation === 'left' || orientation === 'start');
  const isEnd = $derived(orientation === 'right' || orientation === 'end');
  const marginStyle = $derived(
    orientationMargin !== undefined
      ? typeof orientationMargin === 'number'
        ? `${orientationMargin}px`
        : String(orientationMargin)
      : undefined
  );
  const anatomy = $derived(resolveSemanticAnatomy({
    component: 'Divider',
    props: { type: resolvedType, orientation, dashed, plain },
    configClassNames: componentConfig.semanticClassNames,
    configStyles: componentConfig.semanticStyles,
    classNames,
    styles: slotStyles,
  }));
</script>

{#if resolvedType === 'vertical'}
  <span
    role="separator"
    aria-orientation="vertical"
    data-svadmin-component="Divider"
    data-svadmin-type="vertical"
    class={cn(
      'inline-block h-3.5 w-[1px] mx-2 align-middle bg-border',
      dashed && 'border-s border-dashed border-border bg-transparent',
      anatomy.classes.root,
      anatomy.classes.line,
      className
    )}
    style={joinInlineStyles(style, anatomy.styles.root, anatomy.styles.line)}
    {...restProps}
  ></span>
{:else if !children}
  <hr
    aria-orientation="horizontal"
    data-svadmin-component="Divider"
    data-svadmin-type="horizontal"
    class={cn(
      'my-5 w-full border-0 border-t border-border',
      dashed && 'border-dashed',
      anatomy.classes.root,
      anatomy.classes.line,
      className
    )}
    style={joinInlineStyles(style, anatomy.styles.root, anatomy.styles.line)}
    {...restProps}
  />
{:else}
  <div
    role="separator"
    aria-orientation="horizontal"
    data-svadmin-component="Divider"
    data-svadmin-type="horizontal"
    data-orientation={orientation}
    class={cn(
      'my-5 flex items-center w-full text-xs text-muted-foreground',
      plain ? 'font-normal' : 'font-semibold text-foreground',
      anatomy.classes.root,
      className
    )}
    style={joinInlineStyles(style, anatomy.styles.root)}
    {...restProps}
  >
    <span
      class={cn(
        'border-t border-border',
        dashed && 'border-dashed',
        anatomy.classes.line,
        isStart ? (marginStyle ? '' : 'w-6') : 'flex-1'
      )}
      style={joinInlineStyles(isStart && marginStyle ? `width: ${marginStyle}` : undefined, anatomy.styles.line)}
    ></span>
    <span class={cn('px-3 whitespace-nowrap', anatomy.classes.text)} style={anatomy.styles.text}>
      {@render children()}
    </span>
    <span
      class={cn(
        'border-t border-border',
        dashed && 'border-dashed',
        anatomy.classes.line,
        isEnd ? (marginStyle ? '' : 'w-6') : 'flex-1'
      )}
      style={joinInlineStyles(isEnd && marginStyle ? `width: ${marginStyle}` : undefined, anatomy.styles.line)}
    ></span>
  </div>
{/if}
