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
    'svadmin-space-compact items-stretch [&>*:hover]:relative [&>*:hover]:z-10 [&>*:focus-within]:relative [&>*:focus-within]:z-20 [&>*:focus-visible]:relative [&>*:focus-visible]:z-20',
    block ? 'svadmin-space-compact--block flex w-full' : 'inline-flex',
    direction === 'vertical'
      ? 'svadmin-space-compact--vertical flex-col [&>*:not(:first-child)]:-mt-px [&>*:not(:first-child):not(:last-child)]:rounded-none [&>*:not(:first-child):not(:last-child)_:is(input,select,button,[data-slot=input],[data-slot=input-wrapper],[data-slot=select-trigger],[data-slot=button])]:rounded-none [&>*:first-child:not(:last-child)]:rounded-b-none [&>*:first-child:not(:last-child)_:is(input,select,button,[data-slot=input],[data-slot=input-wrapper],[data-slot=select-trigger],[data-slot=button])]:rounded-b-none [&>*:last-child:not(:first-child)]:rounded-t-none [&>*:last-child:not(:first-child)_:is(input,select,button,[data-slot=input],[data-slot=input-wrapper],[data-slot=select-trigger],[data-slot=button])]:rounded-t-none'
      : 'svadmin-space-compact--horizontal [&>*]:min-w-0 [&>*:not(:first-child)]:-ms-px [&>*:not(:first-child):not(:last-child)]:rounded-none [&>*:not(:first-child):not(:last-child)_:is(input,select,button,[data-slot=input],[data-slot=input-wrapper],[data-slot=select-trigger],[data-slot=button])]:rounded-none [&>*:first-child:not(:last-child)]:rounded-e-none [&>*:first-child:not(:last-child)_:is(input,select,button,[data-slot=input],[data-slot=input-wrapper],[data-slot=select-trigger],[data-slot=button])]:rounded-e-none [&>*:last-child:not(:first-child)]:rounded-s-none [&>*:last-child:not(:first-child)_:is(input,select,button,[data-slot=input],[data-slot=input-wrapper],[data-slot=select-trigger],[data-slot=button])]:rounded-s-none',
    slotMap.classes.root,
    className,
  )}
  style={slotMap.styles.root}
>
  {@render children?.()}
</div>
