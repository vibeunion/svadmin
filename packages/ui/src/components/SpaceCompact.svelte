<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { focusgroup } from '../focusgroup.js';
  import { cn } from '../utils.js';

  export interface SpaceCompactProps extends HTMLAttributes<HTMLDivElement> {
    direction?: 'horizontal' | 'vertical';
    block?: boolean;
    size?: 'mini' | 'small' | 'default' | 'large';
    focusGroup?: boolean;
    class?: string;
    children?: Snippet;
  }

  let {
    direction = 'horizontal',
    block = false,
    size = 'default',
    focusGroup = true,
    class: className = '',
    children,
    ...restProps
  }: SpaceCompactProps = $props();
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
    className,
  )}
>
  {@render children?.()}
</div>
