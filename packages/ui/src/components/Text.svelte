<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import TypographyText from './TypographyText.svelte';
  import { cn } from '../utils.js';

  type Props = Omit<ComponentProps<typeof TypographyText>, 'type'> & {
    type?: 'default' | 'secondary' | 'success' | 'warning' | 'danger' | 'primary';
  };

  let {
    type = 'default',
    text = $bindable(''),
    editing = $bindable(false),
    class: className = '',
    children,
    ...restProps
  }: Props = $props();
</script>

<TypographyText
  {...restProps}
  {type}
  bind:text
  bind:editing
  class={cn('svadmin-text', className)}
>
  {@render children?.()}
</TypographyText>
