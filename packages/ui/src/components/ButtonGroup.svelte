<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setContext } from 'svelte';
  import { cn } from '../utils.js';

  let {
    size = 'default',
    variant = 'outline',
    direction = 'horizontal',
    status = 'normal',
    disabled = false,
    shape,
    class: className = '',
    children,
  }: {
    size?: 'mini' | 'small' | 'sm' | 'default' | 'large' | 'lg';
    variant?: string;
    direction?: 'horizontal' | 'vertical';
    status?: 'normal' | 'warning' | 'danger' | 'success';
    disabled?: boolean;
    shape?: 'square' | 'round' | 'circle';
    class?: string;
    children?: Snippet;
  } = $props();

  setContext('svadmin-button-group', {
    get size() { return size; },
    get variant() { return variant; },
    get status() { return status; },
    get disabled() { return disabled; },
    get shape() { return shape; },
  });
</script>

<div
  role="group"
  data-svadmin-component="ButtonGroup"
  data-size={size}
  data-variant={variant}
  data-direction={direction}
  class={cn(
    'svadmin-button-group inline-flex',
    direction === 'vertical'
      ? 'flex-col items-stretch [&>*:not(:first-child)]:-mt-px [&>*:not(:first-child):not(:last-child)]:rounded-none [&>*:first-child:not(:last-child)]:rounded-b-none [&>*:last-child:not(:first-child)]:rounded-t-none'
      : 'items-center [&>*:not(:first-child)]:-ms-px [&>*:not(:first-child):not(:last-child)]:rounded-none [&>*:first-child:not(:last-child)]:rounded-e-none [&>*:last-child:not(:first-child)]:rounded-s-none',
    className,
  )}
>
  {@render children?.()}
</div>
