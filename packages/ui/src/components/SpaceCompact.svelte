<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { focusgroup } from '../focusgroup.js';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';
  import { useComponentConfig } from './component-config.js';

  export interface SpaceCompactProps extends HTMLAttributes<HTMLDivElement> {
    direction?: 'horizontal' | 'vertical';
    block?: boolean;
    size?: 'mini' | 'small' | 'default' | 'large';
    focusGroup?: boolean;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'SpaceCompact'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'SpaceCompact'>> | undefined;
    class?: string;
    children?: Snippet;
  }

  let {
    direction = 'horizontal',
    block = false,
    size = 'default',
    focusGroup = true,
    classNames,
    styles,
    style,
    class: className = '',
    children,
    ...restProps
  }: SpaceCompactProps = $props();

  const config = useComponentConfig();
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'SpaceCompact',
      props: { direction, block, size, focusGroup },
      baseStyles: { root: typeof style === 'string' ? style : undefined },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
</script>

<div
  {...restProps}
  use:focusgroup={{ orientation: direction, wrap: false, disabled: !focusGroup }}
  data-svadmin-component="SpaceCompact"
  data-direction={direction}
  data-size={size}
  data-block={block ? 'true' : undefined}
  class={cn(
    'svadmin-space-compact',
    direction === 'vertical' ? 'svadmin-space-compact--vertical' : 'svadmin-space-compact--horizontal',
    block && 'svadmin-space-compact--block',
    slotMap.classes.root,
    className,
  )}
  style={slotMap.styles.root}
>
  {@render children?.()}
</div>
