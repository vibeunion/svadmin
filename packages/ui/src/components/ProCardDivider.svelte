<script lang="ts">
  import { cn } from '../utils.js';

  let {
    type = 'horizontal',
    class: className = '',
  }: {
    type?: 'horizontal' | 'vertical';
    class?: string;
  } = $props();
</script>

<div
  role="separator"
  aria-orientation={type}
  data-svadmin-component="ProCardDivider"
  data-type={type}
  class={cn(
    'border-[var(--svadmin-pro-card-split-color,var(--border))]',
    type === 'vertical'
      ? 'mx-3 w-px self-stretch bg-border/70'
      : 'my-3 h-px w-full bg-border/70',
    className,
  )}
></div>
